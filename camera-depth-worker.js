import {
  pipeline,
  env,
  RawImage,
} from "./vendor/transformers/transformers.min.js";

const rootUrl = new URL("./", import.meta.url);

env.allowRemoteModels = false;
env.allowLocalModels = true;
env.localModelPath = new URL("./models/", rootUrl).href;
env.backends.onnx.wasm.wasmPaths = new URL(
  "./vendor/transformers/",
  rootUrl
).href;

let estimator = null;
let activeDevice = "";
let activeDtype = "";
let initPromise = null;

const clamp = (value, min = 0, max = 1) =>
  Math.min(max, Math.max(min, value));

function createEstimator(candidate) {
  return pipeline("depth-estimation", "depth-anything-v2-small", {
    device: candidate.device,
    dtype: candidate.dtype,
    progress_callback: (progress) => {
      self.postMessage({
        type: "progress",
        device: candidate.device,
        dtype: candidate.dtype,
        progress,
      });
    },
  });
}

async function initializeModel() {
  const candidates = [];
  if (navigator.gpu) {
    candidates.push({ device: "webgpu", dtype: "fp16" });
    candidates.push({ device: "webgpu", dtype: "q4f16" });
  }
  candidates.push({ device: "wasm", dtype: "q8" });

  let lastError = null;

  for (let index = 0; index < candidates.length; index += 1) {
    const candidate = candidates[index];
    self.postMessage({
      type: "state",
      state: "trying",
      device: candidate.device,
      dtype: candidate.dtype,
      attempt: index + 1,
      total: candidates.length,
    });

    try {
      const instance = await createEstimator(candidate);
      return {
        instance,
        device: candidate.device,
        dtype: candidate.dtype,
      };
    } catch (error) {
      lastError = error;
      self.postMessage({
        type: "attempt-error",
        device: candidate.device,
        dtype: candidate.dtype,
        message: String(error?.message || error),
      });
    }
  }

  throw lastError || new Error("No depth inference backend is available.");
}

function normalizePredictedDepth(values) {
  const length = values.length;
  const samples = [];
  const stride = Math.max(1, Math.floor(length / 1200));

  for (let index = 0; index < length; index += stride) {
    const value = values[index];
    if (Number.isFinite(value)) samples.push(value);
  }

  if (samples.length < 16) {
    throw new Error("Depth model returned no finite depth values.");
  }

  samples.sort((a, b) => a - b);
  let low = samples[Math.floor((samples.length - 1) * 0.02)];
  let high = samples[Math.floor((samples.length - 1) * 0.98)];
  if (!Number.isFinite(low) || !Number.isFinite(high) || high - low < 1e-5) {
    low = samples[0];
    high = samples[samples.length - 1];
  }
  const span = Math.max(1e-5, high - low);

  const output = new Uint8Array(length);
  for (let index = 0; index < length; index += 1) {
    const normalized = clamp((values[index] - low) / span);
    // Lift the far end so distant surfaces still register as a sparse field.
    const displayValue = 0.18 + 0.82 * Math.pow(normalized, 0.72);
    output[index] = Math.round(clamp(displayValue) * 255);
  }
  return output;
}

self.onmessage = async (event) => {
  const message = event.data;

  if (message.type === "init") {
    const startedAt = performance.now();
    try {
      if (!initPromise) initPromise = initializeModel();
      const result = await initPromise;
      estimator = result.instance;
      activeDevice = result.device;
      activeDtype = result.dtype;
      self.postMessage({
        type: "ready",
        requestId: message.requestId,
        device: activeDevice,
        dtype: activeDtype,
        loadMs: performance.now() - startedAt,
      });
    } catch (error) {
      self.postMessage({
        type: "init-error",
        requestId: message.requestId,
        message: String(error?.message || error),
      });
    }
    return;
  }

  if (message.type === "infer") {
    if (!estimator) {
      self.postMessage({
        type: "infer-error",
        id: message.id,
        message: "Depth model is not initialized.",
      });
      return;
    }

    const startedAt = performance.now();
    try {
      const image = new RawImage(
        new Uint8ClampedArray(message.rgba),
        message.width,
        message.height,
        4
      );
      const output = await estimator(image);
      const normalized = normalizePredictedDepth(output.predicted_depth.data);
      self.postMessage(
        {
          type: "result",
          id: message.id,
          width: message.width,
          height: message.height,
          inferenceMs: performance.now() - startedAt,
          device: activeDevice,
          dtype: activeDtype,
          values: normalized.buffer,
        },
        [normalized.buffer]
      );
    } catch (error) {
      self.postMessage({
        type: "infer-error",
        id: message.id,
        message: String(error?.message || error),
      });
    }
  }
};
