(() => {
  "use strict";

  const GRID_W = 224;
  const GRID_H = 126;
  const CELL_COUNT = GRID_W * GRID_H;
  const CELL_SIZE = 4;
  const FIELD_W = GRID_W * CELL_SIZE;
  const FIELD_H = GRID_H * CELL_SIZE;
  const GLOW_W = FIELD_W / 2;
  const GLOW_H = FIELD_H / 2;
  const ASPECT = FIELD_W / FIELD_H;
  const TIMELINE_FPS = 30;
  const MIN_CANVAS_WIDTH = 672;
  const MAX_CANVAS_WIDTH = 1120;
  const POWER_STORAGE_KEY = "depth-field-power-profile";
  const FULLSCREEN_FIT_STORAGE_KEY = "depth-field-fullscreen-fit";
  const DEMO_DURATION = 55;
  const BAYER_4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

  const POWER_PROFILES = {
    eco: {
      label: "ECO",
      renderFps: 20,
      inferenceFps: 5,
      glowFps: 10,
      maxCanvasWidth: 896,
    },
    balanced: {
      label: "BALANCED",
      renderFps: 24,
      inferenceFps: 8,
      glowFps: 12,
      maxCanvasWidth: MAX_CANVAS_WIDTH,
    },
    smooth: {
      label: "SMOOTH",
      renderFps: 30,
      inferenceFps: 12,
      glowFps: 15,
      maxCanvasWidth: MAX_CANVAS_WIDTH,
    },
  };

  const PALETTES = {
    ice: {
      backdropTop: [3, 10, 12],
      backdropBottom: [1, 5, 7],
      stops: [
        [0.0, [4, 15, 19]],
        [0.2, [7, 35, 41]],
        [0.42, [23, 88, 99]],
        [0.64, [64, 164, 177]],
        [0.82, [136, 226, 235]],
        [1.0, [232, 254, 255]],
      ],
    },
    amber: {
      backdropTop: [12, 8, 4],
      backdropBottom: [6, 4, 2],
      stops: [
        [0.0, [20, 11, 5]],
        [0.2, [47, 26, 9]],
        [0.42, [106, 61, 20]],
        [0.64, [188, 112, 36]],
        [0.82, [240, 178, 86]],
        [1.0, [255, 244, 214]],
      ],
    },
    mono: {
      backdropTop: [8, 10, 11],
      backdropBottom: [4, 5, 6],
      stops: [
        [0.0, [15, 18, 19]],
        [0.2, [34, 40, 41]],
        [0.42, [73, 82, 83]],
        [0.64, [130, 139, 139]],
        [0.82, [201, 205, 201]],
        [1.0, [250, 248, 239]],
      ],
    },
    bw: {
      backdropTop: [7, 7, 7],
      backdropBottom: [2, 2, 2],
      stops: [
        [0.0, [4, 4, 4]],
        [0.18, [18, 18, 18]],
        [0.4, [68, 68, 68]],
        [0.62, [142, 142, 142]],
        [0.82, [218, 218, 218]],
        [1.0, [255, 255, 255]],
      ],
    },
  };

  const GUIDE_COLORS = {
    ice: {
      grid: "rgba(130, 222, 232, 0.11)",
      tick: "rgba(160, 231, 238, 0.46)",
      cross: "rgba(160, 231, 238, 0.28)",
    },
    amber: {
      grid: "rgba(239, 177, 77, 0.12)",
      tick: "rgba(247, 202, 132, 0.5)",
      cross: "rgba(247, 202, 132, 0.3)",
    },
    mono: {
      grid: "rgba(174, 189, 189, 0.11)",
      tick: "rgba(216, 226, 224, 0.48)",
      cross: "rgba(216, 226, 224, 0.28)",
    },
    bw: {
      grid: "rgba(220, 220, 220, 0.14)",
      tick: "rgba(242, 242, 242, 0.56)",
      cross: "rgba(242, 242, 242, 0.32)",
    },
  };

  const STREAM_INFO = {
    depth: { label: "Depth", file: "kinectron_depth.pcv", method: "startDepth" },
    raw: { label: "Raw depth", file: "kinectron_raw_16.pcv", method: "startRawDepth" },
    rgbd: { label: "RGBD alpha", file: "kinectron_rgbd.pcv", method: "startRGBD" },
  };

  const $ = (id) => document.getElementById(id);
  const els = {
    monitorFrame: $("monitorFrame"),
    monitorHead: document.querySelector(".monitor-head"),
    transportBar: document.querySelector(".transport-bar"),
    onScreenTools: document.querySelector(".on-screen-tools"),
    depthCanvas: $("depthCanvas"),
    canvasSurface: $("canvasSurface"),
    cameraVideo: $("cameraVideo"),
    stage: $("stage"),
    recIndicator: $("recIndicator"),
    stageCornerLabel: $("stageCornerLabel"),
    playPauseBtn: $("playPauseBtn"),
    fileLabel: $("fileLabel"),
    clockLabel: $("clockLabel"),
    timelineFill: $("timelineFill"),
    timelineHead: $("timelineHead"),
    fpsValue: $("fpsValue"),
    latencyValue: $("latencyValue"),
    statusChip: $("statusChip"),
    statusLabel: $("statusLabel"),
    signalLabel: $("signalLabel"),
    resolutionLabel: $("resolutionLabel"),
    sourceLabel: $("sourceLabel"),
    signalNote: $("signalNote"),
    pipelineText: $("pipelineText"),
    sourceSegmented: $("sourceSegmented"),
    sourceBadge: $("sourceBadge"),
    powerSegmented: $("powerSegmented"),
    powerBadge: $("powerBadge"),
    aiCapLabel: $("aiCapLabel"),
    renderCapLabel: $("renderCapLabel"),
    cameraFields: $("cameraFields"),
    cameraSelect: $("cameraSelect"),
    cameraLine: $("cameraLine"),
    cameraConnText: $("cameraConnText"),
    cameraConnDetail: $("cameraConnDetail"),
    engineBlock: $("engineBlock"),
    engineTitle: $("engineTitle"),
    enginePercent: $("enginePercent"),
    engineFill: $("engineFill"),
    engineDetail: $("engineDetail"),
    cameraActionBtn: $("cameraActionBtn"),
    kinectFields: $("kinectFields"),
    hostInput: $("hostInput"),
    portInput: $("portInput"),
    streamSelect: $("streamSelect"),
    connectBtn: $("connectBtn"),
    streamBtn: $("streamBtn"),
    connectionLine: $("connectionLine"),
    connText: $("connText"),
    connEndpoint: $("connEndpoint"),
    densityRange: $("densityRange"),
    densityOut: $("densityOut"),
    contrastRange: $("contrastRange"),
    contrastOut: $("contrastOut"),
    dotRange: $("dotRange"),
    dotOut: $("dotOut"),
    invertToggle: $("invertToggle"),
    gridToggle: $("gridToggle"),
    trailToggle: $("trailToggle"),
    driftToggle: $("driftToggle"),
    resetFieldBtn: $("resetFieldBtn"),
    swatches: Array.from(document.querySelectorAll(".swatch")),
    legendRamp: $("legendRamp"),
    snapshotBtnOverlay: $("snapshotBtnOverlay"),
    snapshotBtnSide: $("snapshotBtnSide"),
    recordBtnOverlay: $("recordBtnOverlay"),
    recordBtnSide: $("recordBtnSide"),
    fitModeBtn: $("fitModeBtn"),
    fullscreenBtn: $("fullscreenBtn"),
    recTime: $("recTime"),
    toast: $("toast"),
  };

  const ctx = els.depthCanvas.getContext("2d", {
    alpha: false,
    desynchronized: true,
  });

  const fieldCanvas = document.createElement("canvas");
  fieldCanvas.width = FIELD_W;
  fieldCanvas.height = FIELD_H;
  const fieldCtx = fieldCanvas.getContext("2d", { alpha: false });
  const fieldImage = fieldCtx.createImageData(FIELD_W, FIELD_H);
  const backdrop = new Uint8ClampedArray(fieldImage.data.length);

  const glowCanvas = document.createElement("canvas");
  glowCanvas.width = GLOW_W;
  glowCanvas.height = GLOW_H;
  const glowCtx = glowCanvas.getContext("2d", { alpha: false });

  const sampleCanvas = document.createElement("canvas");
  sampleCanvas.width = GRID_W;
  sampleCanvas.height = GRID_H;
  const sampleCtx = sampleCanvas.getContext("2d", {
    willReadFrequently: true,
  });

  const depthBuffer = new Float32Array(CELL_COUNT);
  depthBuffer.fill(-1);
  const trailBuffer = new Float32Array(CELL_COUNT);
  const paletteLuts = {};

  let paletteName = "ice";
  let sourceMode = "none";
  let paused = false;
  let powerProfileName = chooseInitialPowerProfile();
  let fullscreenFitMode = chooseInitialFullscreenFitMode();
  let density = 68;
  let gain = 1.25;
  let dotWeight = 1;
  let invertDepth = false;
  let showGrid = true;
  let showTrail = true;
  let showDrift = true;

  let demoElapsed = 0;
  let cameraElapsed = 0;
  let kinectElapsed = 0;
  let lastTickAt = performance.now();
  let lastRenderAt = -Infinity;
  let needsRender = true;
  let standbyBackdropReady = false;
  let demoNeedsGenerate = true;
  let glowReady = false;
  let lastGlowAt = -Infinity;
  let canvasResizeObserver = null;
  let canvasSyncQueued = false;
  let pseudoFullscreen = false;
  let fullscreenBarsHidden = false;
  let fullscreenPointerGesture = null;
  let lastFullscreenPointerUpAt = -Infinity;

  let fpsWindowStart = performance.now();
  let fpsFrameCount = 0;
  let latencyAverage = 0;
  let pendingInputLatency = null;

  const camera = {
    stream: null,
    phase: "idle",
    generation: 0,
    worker: null,
    workerRequestId: 0,
    modelState: "idle",
    modelReady: false,
    modelDevice: "",
    modelDtype: "",
    modelPercent: 0,
    modelError: "",
    inferenceBusy: false,
    inferenceId: 0,
    lastInferenceStartedAt: -Infinity,
    aiReady: false,
    aiDepth: new Float32Array(CELL_COUNT),
    aiFrom: new Float32Array(CELL_COUNT),
    aiTo: new Float32Array(CELL_COUNT),
    aiFrameStart: 0,
    aiFrameDuration: 0,
    aiFrameProgress: -1,
    fastDepth: new Float32Array(CELL_COUNT),
    luma: new Float32Array(CELL_COUNT),
    blurA: new Float32Array(CELL_COUNT),
    blurB: new Float32Array(CELL_COUNT),
    selectedDeviceId: "",
    sourceWidth: 0,
    sourceHeight: 0,
    deviceLabel: "SYSTEM CAMERA",
    lastError: "",
    errorCode: "",
    lastResultAt: 0,
    aiWindowStart: 0,
    aiWindowFrames: 0,
    aiFps: 0,
    inferenceErrors: 0,
    lastStatusUpdateAt: 0,
  };

  const kinect = {
    client: null,
    phase: "idle",
    connected: false,
    streaming: false,
    frameReady: false,
    kind: "depth",
    generation: 0,
    timeoutId: 0,
    imageBusy: false,
    imageJob: 0,
    lastDecodeErrorAt: 0,
    lastFrameArrivalAt: 0,
    signalTimedOut: false,
  };

  const recorderState = {
    active: false,
    recorder: null,
    stream: null,
    chunks: [],
    startedAt: 0,
    timerId: 0,
  };

  let toastTimerId = 0;

  const clamp = (value, min = 0, max = 1) =>
    Math.min(max, Math.max(min, value));
  const lerp = (a, b, amount) => a + (b - a) * amount;
  const pad2 = (value) => String(value).padStart(2, "0");

  function getPowerProfile(mode = powerProfileName) {
    return POWER_PROFILES[mode] || POWER_PROFILES.balanced;
  }

  function chooseInitialPowerProfile() {
    try {
      const stored = window.localStorage.getItem(POWER_STORAGE_KEY);
      if (stored && POWER_PROFILES[stored]) return stored;
    } catch {
      // Storage may be disabled in privacy or embedded browsing modes.
    }

    const coarsePointer = window.matchMedia?.("(pointer: coarse)").matches;
    const reducedMotion = window.matchMedia?.(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    const lowMemory = navigator.deviceMemory && navigator.deviceMemory <= 4;
    const lowCores =
      navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4;
    const saveData = Boolean(navigator.connection?.saveData);
    return coarsePointer || reducedMotion || lowMemory || lowCores || saveData
      ? "eco"
      : "balanced";
  }

  function chooseInitialFullscreenFitMode() {
    try {
      const stored = window.localStorage.getItem(FULLSCREEN_FIT_STORAGE_KEY);
      if (stored === "fill" || stored === "contain") return stored;
    } catch {
      // Storage may be disabled in privacy or embedded browsing modes.
    }

    const screenWidth = window.screen?.width || window.innerWidth || 0;
    const screenHeight = window.screen?.height || window.innerHeight || 0;
    return Math.min(screenWidth, screenHeight) >= 600 ? "fill" : "contain";
  }

  function smoothstep(edge0, edge1, value) {
    if (edge0 === edge1) return value < edge0 ? 0 : 1;
    const t = clamp((value - edge0) / (edge1 - edge0));
    return t * t * (3 - 2 * t);
  }

  function hash2(x, y) {
    const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
    return n - Math.floor(n);
  }

  function mixRgb(a, b, amount) {
    return [
      Math.round(lerp(a[0], b[0], amount)),
      Math.round(lerp(a[1], b[1], amount)),
      Math.round(lerp(a[2], b[2], amount)),
    ];
  }

  function buildPalette(name) {
    if (paletteLuts[name]) return paletteLuts[name];

    const palette = PALETTES[name];
    const lut = new Uint8Array(256 * 3);
    let stopIndex = 0;

    for (let i = 0; i < 256; i += 1) {
      const value = i / 255;
      while (
        stopIndex < palette.stops.length - 2 &&
        value > palette.stops[stopIndex + 1][0]
      ) {
        stopIndex += 1;
      }
      const [startAt, startColor] = palette.stops[stopIndex];
      const [endAt, endColor] = palette.stops[stopIndex + 1];
      const amount = smoothstep(startAt, endAt, value);
      const color = mixRgb(startColor, endColor, amount);
      lut[i * 3] = color[0];
      lut[i * 3 + 1] = color[1];
      lut[i * 3 + 2] = color[2];
    }

    paletteLuts[name] = lut;
    return lut;
  }

  function buildBackdrop(name) {
    const palette = PALETTES[name];
    const [topR, topG, topB] = palette.backdropTop;
    const [bottomR, bottomG, bottomB] = palette.backdropBottom;

    for (let y = 0; y < FIELD_H; y += 1) {
      const v = y / (FIELD_H - 1);
      for (let x = 0; x < FIELD_W; x += 1) {
        const u = x / (FIELD_W - 1);
        const dx = (u - 0.5) * 1.15;
        const dy = (v - 0.45) * 0.92;
        const distance = Math.sqrt(dx * dx + dy * dy);
        const vignette = 1 - 0.58 * smoothstep(0.16, 0.78, distance);
        const grain = (hash2(x & 63, y & 63) - 0.5) * 1.4;
        const rowLight = 0.9 + 0.12 * (1 - v);
        const index = (y * FIELD_W + x) * 4;

        backdrop[index] = clamp(
          lerp(topR, bottomR, v) * vignette * rowLight + grain,
          0,
          255
        );
        backdrop[index + 1] = clamp(
          lerp(topG, bottomG, v) * vignette * rowLight + grain,
          0,
          255
        );
        backdrop[index + 2] = clamp(
          lerp(topB, bottomB, v) * vignette * rowLight + grain,
          0,
          255
        );
        backdrop[index + 3] = 255;
      }
    }

    fieldImage.data.set(backdrop);
    fieldCtx.putImageData(fieldImage, 0, 0);
    standbyBackdropReady = true;
    glowReady = false;
    lastGlowAt = -Infinity;
  }

  function activatePalette(name) {
    if (!PALETTES[name]) return;
    paletteName = name;
    buildPalette(name);
    buildBackdrop(name);
    els.monitorFrame.dataset.palette = name;
    els.monitorFrame
      .closest(".viewport-column")
      ?.setAttribute("data-palette", name);
    els.swatches.forEach((button) => {
      const active = button.dataset.palette === name;
      button.classList.toggle("active", active);
      button.setAttribute("aria-checked", String(active));
    });
    requestRender();
  }

  function capsuleSdf(px, py, ax, ay, bx, by, radiusA, radiusB = radiusA) {
    const abx = bx - ax;
    const aby = by - ay;
    const lengthSquared = abx * abx + aby * aby || 1;
    const t = clamp(((px - ax) * abx + (py - ay) * aby) / lengthSquared);
    const cx = ax + abx * t;
    const cy = ay + aby * t;
    const radius = radiusA + (radiusB - radiusA) * t;
    return Math.hypot(px - cx, py - cy) - radius;
  }

  function figureSdf(x, y, figure, time) {
    const sway = Math.sin(time * 0.72 + figure.phase) * 0.012;
    const bob = Math.sin(time * 0.58 + figure.phase * 1.4) * 0.006;
    const localX = (x - figure.x - sway) / figure.scale;
    const localY = (y - figure.headY - bob) / figure.scale;

    if (Math.abs(localX) > 0.42 || localY < -0.16 || localY > 0.82) {
      return 1;
    }

    let sdf = Math.hypot(localX, localY) - 0.088;
    sdf = Math.min(
      sdf,
      capsuleSdf(localX, localY, 0, 0.072, 0, 0.16, 0.037, 0.052)
    );
    sdf = Math.min(
      sdf,
      capsuleSdf(localX, localY, -0.095, 0.166, 0.095, 0.166, 0.074, 0.074)
    );
    sdf = Math.min(
      sdf,
      capsuleSdf(localX, localY, 0, 0.17, 0.006, 0.415, 0.132, 0.104)
    );
    sdf = Math.min(
      sdf,
      capsuleSdf(localX, localY, -0.055, 0.408, 0.055, 0.408, 0.082, 0.082)
    );

    const armMotion =
      Math.sin(time * 0.86 + figure.phase * 1.8) * 0.016 +
      Math.sin(time * 0.39 + figure.phase) * 0.008;

    if (figure.pose === "raise") {
      sdf = Math.min(
        sdf,
        capsuleSdf(
          localX,
          localY,
          -0.102,
          0.176,
          -0.218,
          0.22 + armMotion,
          0.048,
          0.04
        )
      );
      sdf = Math.min(
        sdf,
        capsuleSdf(
          localX,
          localY,
          -0.218,
          0.22 + armMotion,
          -0.252,
          0.105 + armMotion * 0.7,
          0.04,
          0.031
        )
      );
      sdf = Math.min(
        sdf,
        capsuleSdf(
          localX,
          localY,
          0.102,
          0.176,
          0.192 + armMotion,
          0.286,
          0.048,
          0.04
        )
      );
      sdf = Math.min(
        sdf,
        capsuleSdf(
          localX,
          localY,
          0.192 + armMotion,
          0.286,
          0.205 + armMotion * 0.4,
          0.43,
          0.04,
          0.032
        )
      );
    } else {
      sdf = Math.min(
        sdf,
        capsuleSdf(
          localX,
          localY,
          -0.102,
          0.176,
          -0.185 - armMotion,
          0.286,
          0.048,
          0.04
        )
      );
      sdf = Math.min(
        sdf,
        capsuleSdf(
          localX,
          localY,
          -0.185 - armMotion,
          0.286,
          -0.168 - armMotion * 0.45,
          0.432,
          0.04,
          0.032
        )
      );
      sdf = Math.min(
        sdf,
        capsuleSdf(
          localX,
          localY,
          0.102,
          0.176,
          0.19 + armMotion,
          0.278,
          0.048,
          0.04
        )
      );
      sdf = Math.min(
        sdf,
        capsuleSdf(
          localX,
          localY,
          0.19 + armMotion,
          0.278,
          0.222 + armMotion * 0.4,
          0.422,
          0.04,
          0.032
        )
      );
    }

    const stride = Math.sin(time * 0.62 + figure.phase) * 0.007;
    sdf = Math.min(
      sdf,
      capsuleSdf(
        localX,
        localY,
        -0.055,
        0.405,
        -0.068 + stride,
        0.673,
        0.061,
        0.048
      )
    );
    sdf = Math.min(
      sdf,
      capsuleSdf(
        localX,
        localY,
        0.055,
        0.405,
        0.068 - stride,
        0.673,
        0.061,
        0.048
      )
    );
    sdf = Math.min(
      sdf,
      capsuleSdf(
        localX,
        localY,
        -0.07 + stride,
        0.685,
        -0.115 + stride,
        0.7,
        0.043,
        0.034
      )
    );
    sdf = Math.min(
      sdf,
      capsuleSdf(
        localX,
        localY,
        0.07 - stride,
        0.685,
        0.116 - stride,
        0.7,
        0.043,
        0.034
      )
    );

    return sdf;
  }

  function panelSdf(x, y, centerX, centerY, halfWidth, halfHeight) {
    return Math.max(
      Math.abs(x - centerX) - halfWidth,
      Math.abs(y - centerY) - halfHeight
    );
  }

  function generateDemoDepth(time) {
    const midX = ASPECT * 0.5;
    const camX = showDrift ? Math.sin(time * 0.25) * 0.018 : 0;
    const camY = showDrift ? Math.sin(time * 0.19 + 0.8) * 0.006 : 0;
    const zoom = showDrift ? 1 + Math.sin(time * 0.14) * 0.012 : 1;
    const horizon = 0.54 + Math.sin(time * 0.16) * 0.004;

    const figures = [
      {
        x: 0.675,
        headY: 0.285,
        scale: 0.86,
        depth: 0.76,
        pose: "lower",
        phase: 0.6,
      },
      {
        x: 1.075,
        headY: 0.248,
        scale: 0.965,
        depth: 0.91,
        pose: "raise",
        phase: 2.45,
      },
    ];

    for (let y = 0; y < GRID_H; y += 1) {
      const v = y / (GRID_H - 1);
      for (let x = 0; x < GRID_W; x += 1) {
        const u = x / (GRID_W - 1);
        const worldX = (u - 0.5) * ASPECT * zoom + midX + camX;
        const worldY = (v - 0.5) * zoom + 0.5 + camY;
        const isFloor = worldY >= horizon;
        let depth;

        if (isFloor) {
          const floorT = clamp((worldY - horizon) / (1.03 - horizon));
          depth =
            0.105 +
            0.74 * Math.pow(floorT, 0.72) +
            0.016 *
              Math.sin((worldY - horizon) * 26 - time * 0.72 + worldX * 2.4);
          const pathWidth = 0.28 + floorT * 0.38;
          depth +=
            0.05 *
            Math.exp(-Math.pow((worldX - midX) / pathWidth, 2)) *
            smoothstep(0.02, 0.34, floorT);
        } else {
          const lateral = clamp(Math.abs(worldX - midX) / (ASPECT * 0.5));
          depth =
            0.105 +
            0.066 * Math.pow(1 - lateral, 1.25) +
            0.01 * Math.sin(worldX * 6.5 + time * 0.14) * Math.cos(worldY * 9);
        }

        if (worldY < horizon + 0.012) {
          const leftPanel = panelSdf(worldX, worldY, 0.56, 0.285, 0.13, 0.145);
          const rightPanel = panelSdf(worldX, worldY, 1.215, 0.285, 0.13, 0.145);

          if (leftPanel < 0.012) {
            const mask = smoothstep(0.014, -0.009, leftPanel);
            const inner =
              Math.max(
                Math.abs(worldX - 0.56) - 0.112,
                Math.abs(worldY - 0.285) - 0.127
              ) < 0
                ? 1
                : 0;
            const panelDepth = inner
              ? 0.182 +
                0.018 *
                  Math.sin((worldX + worldY) * 64 - time * 0.46) *
                  Math.sin(worldY * 24)
              : 0.265 + 0.015 * Math.sin(worldX * 44 + worldY * 31);
            depth = lerp(depth, panelDepth, mask);
          }

          if (rightPanel < 0.012) {
            const mask = smoothstep(0.014, -0.009, rightPanel);
            const inner =
              Math.max(
                Math.abs(worldX - 1.215) - 0.112,
                Math.abs(worldY - 0.285) - 0.127
              ) < 0
                ? 1
                : 0;
            const panelDepth = inner
              ? 0.187 +
                0.019 *
                  Math.sin((worldX - worldY) * 61 + time * 0.38) *
                  Math.cos(worldY * 22)
              : 0.27 + 0.015 * Math.sin(worldX * 39 - worldY * 36);
            depth = lerp(depth, panelDepth, mask);
          }

          const ringRadius = Math.hypot(worldX - midX, worldY - 0.255);
          const ringSdf = Math.abs(ringRadius - 0.09) - 0.013;
          if (ringSdf < 0.012) {
            const mask = smoothstep(0.014, -0.009, ringSdf);
            const ringDepth =
              0.335 +
              0.035 * Math.cos((ringRadius - 0.09) * 45) -
              0.018 * Math.max(0, 1 - worldY / 0.38);
            depth = lerp(depth, ringDepth, mask);
          }

          const edgeDistance = Math.min(worldX, ASPECT - worldX);
          if (edgeDistance < 0.355 && worldY > 0.075) {
            let sideMask =
              smoothstep(0.355, 0.305, edgeDistance) *
              smoothstep(0.065, 0.115, worldY);
            if (worldY > horizon - 0.015) {
              sideMask *= smoothstep(horizon + 0.025, horizon - 0.005, worldY);
            }
            const shelfRibs = Math.pow(
              Math.abs(Math.sin(worldY * 23.5 - 0.3 + time * 0.08)),
              5
            );
            const sideDepth =
              0.315 +
              0.08 * (1 - edgeDistance / 0.355) +
              0.085 * shelfRibs +
              0.018 * Math.sin(worldY * 63 + worldX * 12);
            depth = lerp(depth, sideDepth, sideMask);
          }
        }

        const props = [
          {
            x: 0.265,
            top: 0.775,
            halfWidth: 0.108,
            sphereY: 0.655,
            radius: 0.112,
            depth: 0.94,
          },
          {
            x: 1.515,
            top: 0.784,
            halfWidth: 0.098,
            sphereY: 0.682,
            radius: 0.097,
            depth: 0.97,
          },
        ];

        for (const prop of props) {
          const pawnY = worldY - prop.top;
          if (pawnY > -0.018 && pawnY < 0.27) {
            const taper = prop.halfWidth * (1 - clamp(pawnY / 0.27) * 0.09);
            const pedestalSdf = Math.max(
              Math.abs(worldX - prop.x) - taper,
              Math.max(-pawnY - 0.012, pawnY - 0.24)
            );
            if (pedestalSdf < 0.012) {
              const mask = smoothstep(0.013, -0.01, pedestalSdf);
              const pedestalDepth =
                prop.depth +
                0.028 * (1 - clamp(Math.abs(worldX - prop.x) / taper)) +
                0.014 *
                  Math.sin((worldY - prop.top) * 48 + time * 1.1 + prop.x * 20);
              depth = lerp(depth, pedestalDepth, mask);
            }
          }

          const sphereRatio =
            Math.hypot(worldX - prop.x, worldY - prop.sphereY) / prop.radius;
          if (sphereRatio < 1.04) {
            const mask = smoothstep(1.04, 0.94, sphereRatio);
            const sphereDepth =
              prop.depth +
              0.036 * Math.sqrt(Math.max(0, 1 - sphereRatio * sphereRatio)) +
              0.014 *
                Math.sin(
                  (worldX - prop.x) * 55 + (worldY - prop.sphereY) * 42 - time
                );
            depth = lerp(depth, sphereDepth, mask);
          }
        }

        for (const figure of figures) {
          const sdf = figureSdf(worldX, worldY, figure, time);
          if (sdf < 0.022) {
            const mask = smoothstep(0.024, -0.012, sdf);
            const inside = clamp(-sdf / 0.11);
            const contour =
              0.017 *
              Math.sin(
                (worldY - figure.headY) * 68 +
                  worldX * 9 -
                  time * 1.25 +
                  figure.phase
              ) *
              (0.35 + inside * 0.65);
            const figureDepth = clamp(
              figure.depth + 0.076 * inside + contour,
              0,
              1
            );
            depth = lerp(depth, figureDepth, mask);
          }
        }

        depth += (hash2(x + 11, y + 37) - 0.5) * 0.014;
        if (showDrift) {
          depth +=
            0.008 *
            Math.sin(worldY * 24 + worldX * 5 - time * 1.02) *
            (0.4 + 0.6 * smoothstep(horizon, horizon + 0.35, worldY));
        }

        depthBuffer[y * GRID_W + x] = clamp(depth);
      }
    }
  }

  function writeLutPixel(data, offset, lut, value) {
    let index = value <= 0 ? 0 : value >= 1 ? 255 : (value * 255) | 0;
    index *= 3;
    data[offset] = lut[index];
    data[offset + 1] = lut[index + 1];
    data[offset + 2] = lut[index + 2];
  }

  function depthEdge(index, x, y) {
    const current = depthBuffer[index];
    if (current < 0) return false;

    const candidates = [];
    if (x + 1 < GRID_W) candidates.push(depthBuffer[index + 1]);
    if (x > 0) candidates.push(depthBuffer[index - 1]);
    if (y + 1 < GRID_H) candidates.push(depthBuffer[index + GRID_W]);
    if (y > 0) candidates.push(depthBuffer[index - GRID_W]);

    for (const neighbor of candidates) {
      if (neighbor < 0) return true;
      if (Math.abs(current - neighbor) > 0.13) return true;
    }
    return false;
  }

  function renderField(deltaSeconds, now = performance.now()) {
    const lut = buildPalette(paletteName);
    const data = fieldImage.data;
    data.set(backdrop);

    const cutoff = 0.04 + ((100 - density) / 100) * 0.42;
    const trailDecay = showTrail ? Math.exp(-deltaSeconds * 4.9) : 0;
    const baseRadius = 0.88 + dotWeight * 0.42;

    for (let y = 0; y < GRID_H; y += 1) {
      for (let x = 0; x < GRID_W; x += 1) {
        const cellIndex = y * GRID_W + x;
        const rawDepth = depthBuffer[cellIndex];
        let signal = 0;
        let edge = false;

        if (rawDepth >= 0) {
          const mappedDepth = invertDepth ? 1 - rawDepth : rawDepth;
          const densityWeight = smoothstep(
            cutoff,
            cutoff + 0.18,
            mappedDepth
          );
          signal =
            Math.pow(clamp(mappedDepth), gain) * densityWeight;
          edge = depthEdge(cellIndex, x, y);
          if (edge) signal = Math.max(signal, 0.72);
        }

        const bay = BAYER_4[(x & 3) + ((y & 3) << 2)];
        const threshold = ((bay + 0.5) / 16) * 0.92 + 0.025;
        const visible = signal > threshold;
        const previousTrail = trailBuffer[cellIndex];
        const nextTrail = showTrail
          ? Math.max(signal, previousTrail * trailDecay)
          : signal;
        trailBuffer[cellIndex] = nextTrail;

        const currentStrength = visible
          ? Math.min(1, 0.28 + 0.78 * Math.pow(clamp(signal), 0.8))
          : 0;
        const trailStrength = showTrail
          ? Math.max(0, nextTrail - 0.035) * 0.42
          : 0;
        const strength = Math.max(currentStrength, trailStrength);

        if (strength < 0.035) continue;

        const radius = Math.min(
          2.15,
          baseRadius + 0.38 * clamp(signal) + (edge ? 0.08 : 0)
        );
        const baseX = x * CELL_SIZE;
        const baseY = y * CELL_SIZE;
        const centerX = baseX + 2;
        const centerY = baseY + 2;
        const haloWidth = radius + 0.68;
        const haloScale = 1 / (2 * haloWidth * haloWidth);

        for (let py = 0; py < CELL_SIZE; py += 1) {
          const dy = baseY + py + 0.5 - centerY;
          for (let px = 0; px < CELL_SIZE; px += 1) {
            const dx = baseX + px + 0.5 - centerX;
            const distance = Math.sqrt(dx * dx + dy * dy);
            const core = clamp((radius - distance) / 0.9 + 0.35);
            const halo =
              Math.exp(-(distance * distance) * haloScale) *
              (0.1 + 0.16 * strength);
            const value = strength * Math.max(core, halo);

            if (value > 0.018) {
              const offset = ((baseY + py) * FIELD_W + baseX + px) * 4;
              writeLutPixel(data, offset, lut, value);
            }
          }
        }
      }
    }

    fieldCtx.putImageData(fieldImage, 0, 0);
    compositeField(now);
  }

  function compositeField(now) {
    const width = els.depthCanvas.width;
    const height = els.depthCanvas.height;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;
    ctx.filter = "none";
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(fieldCanvas, 0, 0, width, height);

    const profile = getPowerProfile();
    const glowInterval = 1000 / profile.glowFps;
    if (!glowReady || now - lastGlowAt >= glowInterval - 0.5) {
      try {
        glowCtx.save();
        glowCtx.globalCompositeOperation = "copy";
        glowCtx.filter = "blur(4px)";
        glowCtx.imageSmoothingEnabled = true;
        glowCtx.drawImage(fieldCanvas, 0, 0, GLOW_W, GLOW_H);
        glowCtx.restore();
        glowReady = true;
        lastGlowAt = now;
      } catch {
        // Canvas filters are optional; the crisp field remains fully usable.
      }
    }

    if (glowReady) {
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = 0.3;
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(glowCanvas, 0, 0, width, height);
    }

    ctx.restore();
    drawCanvasGuides(ctx, width, height);
  }

  function drawCanvasGuides(targetCtx, width, height) {
    if (showGrid) {
      const insetX = width * 0.045;
      const insetY = height * 0.07;
      const right = width - insetX;
      const bottom = height - insetY;
      const guides = GUIDE_COLORS[paletteName] || GUIDE_COLORS.ice;

      targetCtx.save();
      targetCtx.setTransform(1, 0, 0, 1, 0, 0);
      targetCtx.strokeStyle = guides.grid;
      targetCtx.fillStyle = guides.tick;
      targetCtx.lineWidth = 1;

      targetCtx.strokeRect(
        insetX + 0.5,
        insetY + 0.5,
        width - insetX * 2 - 1,
        height - insetY * 2 - 1
      );

      targetCtx.beginPath();
      for (let i = 1; i < 4; i += 1) {
        const x = Math.round(insetX + (right - insetX) * (i / 4)) + 0.5;
        targetCtx.moveTo(x, insetY);
        targetCtx.lineTo(x, bottom);
      }
      for (let i = 1; i < 3; i += 1) {
        const y = Math.round(insetY + (bottom - insetY) * (i / 3)) + 0.5;
        targetCtx.moveTo(insetX, y);
        targetCtx.lineTo(right, y);
      }
      targetCtx.stroke();

      const centerX = Math.round(width / 2) + 0.5;
      const centerY = Math.round(height / 2) + 0.5;
      targetCtx.strokeStyle = guides.cross;
      targetCtx.beginPath();
      targetCtx.moveTo(centerX - 8, centerY);
      targetCtx.lineTo(centerX + 8, centerY);
      targetCtx.moveTo(centerX, centerY - 8);
      targetCtx.lineTo(centerX, centerY + 8);
      targetCtx.stroke();

      const tick = 4;
      targetCtx.beginPath();
      for (let i = 0; i <= 8; i += 1) {
        const x = Math.round(insetX + ((right - insetX) * i) / 8) + 0.5;
        targetCtx.moveTo(x, insetY);
        targetCtx.lineTo(x, insetY + tick);
        targetCtx.moveTo(x, bottom);
        targetCtx.lineTo(x, bottom - tick);
      }
      targetCtx.stroke();
      targetCtx.restore();
    }
  }

  function renderStandby(now) {
    const width = els.depthCanvas.width;
    const height = els.depthCanvas.height;

    if (!standbyBackdropReady) {
      fieldImage.data.set(backdrop);
      fieldCtx.putImageData(fieldImage, 0, 0);
      standbyBackdropReady = true;
    }

    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;
    ctx.filter = "none";
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(fieldCanvas, 0, 0, width, height);
    ctx.restore();

    drawCanvasGuides(ctx, width, height);

    const scanPhase = paused ? 0.42 : (now / 3600) % 1;
    const scanY = height * (0.14 + scanPhase * 0.72);
    const gradient = ctx.createLinearGradient(0, scanY - 26, 0, scanY + 26);
    gradient.addColorStop(0, "rgba(109, 232, 245, 0)");
    gradient.addColorStop(0.5, "rgba(109, 232, 245, 0.12)");
    gradient.addColorStop(1, "rgba(109, 232, 245, 0)");
    ctx.fillStyle = gradient;
    ctx.fillRect(width * 0.045, scanY - 26, width * 0.91, 52);
    ctx.fillStyle = "rgba(164, 243, 250, 0.34)";
    ctx.fillRect(width * 0.045, Math.round(scanY), width * 0.91, 1);

    let title = "AWAITING KINECTRON";
    let subtitle = "CONFIGURE A SERVER IN THE CONTROL PANEL";

    if (sourceMode === "camera") {
      title = "OPENING CAMERA";
      subtitle = "ALLOW CAMERA ACCESS IN YOUR BROWSER";
      if (camera.phase === "error") {
        title =
          camera.errorCode === "not-found"
            ? "NO CAMERA FOUND"
            : "CAMERA ACCESS NEEDED";
        subtitle =
          camera.errorCode === "not-found"
            ? "CONNECT A CAMERA · PRESS RETRY CAMERA"
            : camera.errorCode === "permission"
              ? "ALLOW CAMERA ACCESS · PRESS RETRY CAMERA"
              : "CHECK CAMERA SETTINGS · PRESS RETRY CAMERA";
      } else if (camera.phase === "idle") {
        title = "CAMERA IS OFF";
        subtitle = "PRESS OPEN CAMERA IN THE CONTROL PANEL";
      }
    } else if (kinect.connected && kinect.streaming) {
      title = "WAITING FOR DEPTH SIGNAL";
      subtitle = "KINECTRON STREAM OPEN · CHECK AZURE KINECT";
    } else if (kinect.connected) {
      title = "KINECTRON LINK READY";
      subtitle = "PRESS START TO OPEN THE DEPTH STREAM";
    } else if (kinect.phase === "connecting") {
      title = "NEGOTIATING KINECTRON LINK";
      subtitle = "KEEP THE WINDOWS CAPTURE APP RUNNING";
    } else if (kinect.phase === "error") {
      title = "NO DEPTH SIGNAL";
      subtitle = "CHECK THE SERVER ADDRESS AND TRY AGAIN";
    }

    const pulse = paused ? 0.66 : 0.58 + Math.sin(now * 0.003) * 0.15;
    const displayWidth = els.depthCanvas.clientWidth || els.depthCanvas.width;
    const uiScale = clamp(els.depthCanvas.width / displayWidth, 1, 3.3);
    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = `rgba(188, 244, 248, ${Math.min(0.84, pulse + 0.1)})`;
    ctx.font = `600 ${Math.round(14 * uiScale)}px "SFMono-Regular", Menlo, Consolas, monospace`;
    ctx.fillText(title, width / 2, height / 2 - 8 * uiScale);
    ctx.fillStyle = "rgba(138, 178, 182, 0.82)";
    ctx.font = `500 ${Math.round(9 * uiScale)}px "SFMono-Regular", Menlo, Consolas, monospace`;
    ctx.fillText(subtitle, width / 2, height / 2 + 17 * uiScale);
    ctx.restore();
  }

  function modelBackendLabel(device, dtype) {
    const backend = device === "webgpu" ? "WebGPU" : "WASM";
    return `${backend} ${String(dtype || "").toUpperCase()}`.trim();
  }

  function updateEngineUi() {
    let state = camera.modelState;
    let title = "AI DEPTH ENGINE";
    let value = "IDLE";
    let fill = 0;
    let detail =
      "Opens the local camera and loads Depth Anything V2 Small.";

    if (state === "loading") {
      const percent = Math.round(clamp(camera.modelPercent) * 100);
      state = "loading";
      value = `${percent}%`;
      fill = percent;
      detail = `Loading Depth Anything V2 Small locally · ${modelBackendLabel(
        camera.modelDevice || "webgpu",
        camera.modelDtype || "fp16"
      )}`;
    } else if (state === "ready") {
      value = camera.modelDevice === "webgpu" ? "WEBGPU" : "WASM";
      fill = 100;
      detail = `Depth Anything V2 Small · ${modelBackendLabel(
        camera.modelDevice,
        camera.modelDtype
      )} · local inference · cap ${getPowerProfile().inferenceFps} fps`;
    } else if (state === "fallback") {
      title = "FAST DEPTH PREVIEW";
      value = "FALLBACK";
      fill = 48;
      detail =
        camera.modelError === "file-protocol"
          ? "Open the app at http://127.0.0.1:4173 to load the local AI depth engine."
          : "AI depth engine unavailable. Using fast camera depth preview.";
    }

    els.engineBlock.dataset.state = state;
    els.engineTitle.textContent = title;
    els.enginePercent.textContent = value;
    els.engineFill.style.width = `${fill}%`;
    els.engineDetail.textContent = detail;
  }

  function setCameraConnection(state, label, detail) {
    els.cameraLine.dataset.state = state;
    els.cameraConnText.textContent = label;
    if (typeof detail === "string") {
      els.cameraConnDetail.textContent = detail;
    }
  }

  function drawCameraFrameToSample() {
    const video = els.cameraVideo;
    const sourceWidth = video.videoWidth;
    const sourceHeight = video.videoHeight;
    if (sourceWidth < 2 || sourceHeight < 2 || video.readyState < 2) {
      return null;
    }

    const targetAspect = GRID_W / GRID_H;
    let cropX = 0;
    let cropY = 0;
    let cropWidth = sourceWidth;
    let cropHeight = sourceHeight;
    const sourceAspect = sourceWidth / sourceHeight;

    if (sourceAspect > targetAspect) {
      cropWidth = sourceHeight * targetAspect;
      cropX = (sourceWidth - cropWidth) * 0.5;
    } else {
      cropHeight = sourceWidth / targetAspect;
      cropY = (sourceHeight - cropHeight) * 0.5;
    }

    try {
      sampleCtx.save();
      sampleCtx.setTransform(1, 0, 0, 1, 0, 0);
      sampleCtx.clearRect(0, 0, GRID_W, GRID_H);
      sampleCtx.imageSmoothingEnabled = true;
      sampleCtx.imageSmoothingQuality = "high";
      sampleCtx.translate(GRID_W, 0);
      sampleCtx.scale(-1, 1);
      sampleCtx.drawImage(
        video,
        cropX,
        cropY,
        cropWidth,
        cropHeight,
        0,
        0,
        GRID_W,
        GRID_H
      );
      sampleCtx.restore();
      return sampleCtx.getImageData(0, 0, GRID_W, GRID_H);
    } catch {
      return null;
    }
  }

  function generateFastCameraDepth(pixels, time) {
    const luma = camera.luma;
    const blurA = camera.blurA;
    const blurB = camera.blurB;
    const radius = 3;
    const kernelSize = radius * 2 + 1;

    for (let index = 0; index < CELL_COUNT; index += 1) {
      const offset = index * 4;
      luma[index] =
        (pixels[offset] * 54 +
          pixels[offset + 1] * 183 +
          pixels[offset + 2] * 19) /
        25500;
    }

    for (let y = 0; y < GRID_H; y += 1) {
      const row = y * GRID_W;
      for (let x = 0; x < GRID_W; x += 1) {
        let sum = 0;
        for (let k = -radius; k <= radius; k += 1) {
          const sampleX = Math.min(GRID_W - 1, Math.max(0, x + k));
          sum += luma[row + sampleX];
        }
        blurA[row + x] = sum / kernelSize;
      }
    }

    for (let y = 0; y < GRID_H; y += 1) {
      for (let x = 0; x < GRID_W; x += 1) {
        let sum = 0;
        for (let k = -radius; k <= radius; k += 1) {
          const sampleY = Math.min(GRID_H - 1, Math.max(0, y + k));
          sum += blurA[sampleY * GRID_W + x];
        }
        const index = y * GRID_W + x;
        blurB[index] = sum / kernelSize;
      }
    }

    for (let y = 0; y < GRID_H; y += 1) {
      const v = y / (GRID_H - 1);
      for (let x = 0; x < GRID_W; x += 1) {
        const u = x / (GRID_W - 1);
        const index = y * GRID_W + x;
        const luminance = luma[index];
        const detail = Math.abs(luminance - blurB[index]);
        const center = Math.max(
          0,
          1 -
            Math.hypot((u - 0.5) * 1.12, (v - 0.48) * 0.86) * 1.56
        );
        let depth =
          0.1 +
          Math.pow(luminance, 1.05) * 0.56 +
          Math.min(0.2, detail * 2.6) +
          center * 0.1;
        if (showDrift) {
          depth += 0.012 * Math.sin(u * 11 + v * 8 - time * 1.15);
        }
        camera.fastDepth[index] = clamp(depth);
      }
    }
  }

  function updateCameraDepthBuffer(time, now) {
    let frame = null;
    const profile = getPowerProfile();
    const inferenceInterval = 1000 / profile.inferenceFps;

    if (
      camera.modelReady &&
      camera.worker &&
      !camera.inferenceBusy &&
      now - camera.lastInferenceStartedAt >= inferenceInterval - 0.5
    ) {
      frame = drawCameraFrameToSample();
      if (frame) {
        const copy = new Uint8Array(frame.data);
        camera.lastInferenceStartedAt = now;
        camera.inferenceId += 1;
        camera.inferenceBusy = true;
        camera.worker.postMessage(
          {
            type: "infer",
            id: camera.inferenceId,
            width: GRID_W,
            height: GRID_H,
            rgba: copy.buffer,
          },
          [copy.buffer]
        );
      }
    }

    if (camera.modelReady && camera.aiReady) {
      const driftAmount = showDrift ? 0.006 : 0;
      let eased = 1;
      let applyInterpolation = false;
      if (camera.aiFrameDuration > 0) {
        const progress = clamp(
          (now - camera.aiFrameStart) / camera.aiFrameDuration
        );
        eased = progress * progress * (3 - 2 * progress);
        applyInterpolation = progress !== camera.aiFrameProgress;
        camera.aiFrameProgress = progress;
      }

      for (let y = 0; y < GRID_H; y += 1) {
        const v = y / (GRID_H - 1);
        for (let x = 0; x < GRID_W; x += 1) {
          const u = x / (GRID_W - 1);
          const index = y * GRID_W + x;
          const wave = driftAmount
            ? Math.sin(u * 10 + v * 7 - time * 1.1) * driftAmount
            : 0;
          let depth = camera.aiDepth[index];
          if (applyInterpolation) {
            depth = lerp(camera.aiFrom[index], camera.aiTo[index], eased);
            camera.aiDepth[index] = depth;
          }
          depthBuffer[index] = clamp(depth + wave);
        }
      }
      return true;
    }

    if (!frame) frame = drawCameraFrameToSample();
    if (!frame) return false;
    generateFastCameraDepth(frame.data, time);
    depthBuffer.set(camera.fastDepth);
    return true;
  }

  function failCameraModel(generation, worker, message, notify = true) {
    if (generation !== camera.generation || worker !== camera.worker) return;
    try {
      worker.terminate();
    } catch {
      // Worker may already be terminated after a module load failure.
    }
    camera.worker = null;
    camera.modelReady = false;
    camera.modelState = "fallback";
    camera.modelError = String(message || "Unable to load the depth model.");
    camera.inferenceBusy = false;
    camera.inferenceId = 0;
    camera.aiReady = false;
    updateEngineUi();
    if (sourceMode === "camera") updateCameraStatus();
    if (notify) {
      showToast("AI depth engine unavailable. Using fast live camera preview.");
    }
    requestRender();
  }

  function handleCameraWorkerMessage(event, generation, worker) {
    if (generation !== camera.generation || worker !== camera.worker) return;
    const message = event.data;

    if (message.type === "state") {
      camera.modelState = "loading";
      camera.modelPercent = 0;
      camera.modelDevice = message.device;
      camera.modelDtype = message.dtype;
      updateEngineUi();
      return;
    }

    if (message.type === "progress") {
      const progress = message.progress;
      if (progress?.status === "progress") {
        camera.modelDevice = message.device || camera.modelDevice;
        camera.modelDtype = message.dtype || camera.modelDtype;
        camera.modelPercent = clamp(Number(progress.progress || 0) / 100);
        updateEngineUi();
      } else if (progress?.status === "done") {
        camera.modelPercent = 1;
        updateEngineUi();
      }
      return;
    }

    if (message.type === "attempt-error") return;

    if (message.type === "ready") {
      camera.modelReady = true;
      camera.modelState = "ready";
      camera.modelPercent = 1;
      camera.modelDevice = message.device;
      camera.modelDtype = message.dtype;
      camera.modelError = "";
      camera.inferenceBusy = false;
      camera.lastInferenceStartedAt = -Infinity;
      camera.inferenceErrors = 0;
      camera.aiWindowStart = performance.now();
      camera.aiWindowFrames = 0;
      camera.aiFps = 0;
      updateEngineUi();
      if (sourceMode === "camera") updateCameraStatus();
      showToast(
        `Live AI depth ready · ${modelBackendLabel(
          message.device,
          message.dtype
        )}.`
      );
      requestRender();
      return;
    }

    if (message.type === "result") {
      camera.inferenceBusy = false;
      camera.inferenceId = 0;
      camera.inferenceErrors = 0;
      const values = new Uint8Array(message.values);
      if (values.length !== CELL_COUNT) return;
      const firstResult = !camera.aiReady;
      const now = performance.now();
      const previousResultAt = camera.lastResultAt;

      if (!firstResult) {
        camera.aiFrom.set(camera.aiDepth);
        for (let index = 0; index < CELL_COUNT; index += 1) {
          camera.aiTo[index] = values[index] / 255;
        }
        const cadence = previousResultAt
          ? now - previousResultAt
          : 1000 / getPowerProfile().inferenceFps;
        camera.aiFrameStart = now;
        camera.aiFrameDuration = clamp(cadence, 80, 1200);
        camera.aiFrameProgress = -1;
      } else {
        for (let index = 0; index < CELL_COUNT; index += 1) {
          const value = values[index] / 255;
          camera.aiDepth[index] = value;
          camera.aiFrom[index] = value;
          camera.aiTo[index] = value;
        }
        camera.aiReady = true;
        camera.aiFrameStart = now;
        camera.aiFrameDuration = 0;
        camera.aiFrameProgress = 1;
      }

      camera.lastResultAt = now;
      pendingInputLatency = Number(message.inferenceMs || 0);
      if (firstResult && sourceMode === "camera") {
        updateCameraStatus();
      }
      if (!camera.aiWindowStart) camera.aiWindowStart = now;
      camera.aiWindowFrames += 1;
      const windowMs = now - camera.aiWindowStart;
      if (windowMs >= 500) {
        camera.aiFps = Math.round(
          (camera.aiWindowFrames * 1000) / windowMs
        );
        camera.aiWindowFrames = 0;
        camera.aiWindowStart = now;
        if (sourceMode === "camera") updateCameraStatus();
      }
      return;
    }

    if (message.type === "infer-error") {
      camera.inferenceBusy = false;
      camera.inferenceId = 0;
      camera.inferenceErrors += 1;
      if (camera.inferenceErrors >= 2) {
        failCameraModel(
          generation,
          worker,
          message.message || "Depth inference failed."
        );
      }
      return;
    }

    if (message.type === "init-error") {
      failCameraModel(
        generation,
        worker,
        message.message || "Depth model failed to initialize."
      );
    }
  }

  function initCameraDepthWorker(generation) {
    if (location.protocol === "file:") {
      camera.modelState = "fallback";
      camera.modelReady = false;
      camera.modelError = "file-protocol";
      camera.modelPercent = 0;
      updateEngineUi();
      if (sourceMode === "camera") updateCameraStatus();
      return;
    }

    const prefersWebGpu = Boolean(navigator.gpu);
    camera.modelState = "loading";
    camera.modelReady = false;
    camera.modelPercent = 0;
    camera.modelDevice = prefersWebGpu ? "webgpu" : "wasm";
    camera.modelDtype = prefersWebGpu ? "fp16" : "q8";
    camera.modelError = "";
    updateEngineUi();

    let worker;
    try {
      worker = new Worker("./camera-depth-worker.js", { type: "module" });
    } catch (error) {
      camera.modelState = "fallback";
      camera.modelError = String(error?.message || error);
      updateEngineUi();
      return;
    }

    camera.worker = worker;
    camera.workerRequestId += 1;
    const requestId = camera.workerRequestId;
    worker.onmessage = (event) =>
      handleCameraWorkerMessage(event, generation, worker);
    worker.onerror = (event) => {
      failCameraModel(
        generation,
        worker,
        event.message || "The depth worker failed to load."
      );
    };
    worker.onmessageerror = () => {
      failCameraModel(
        generation,
        worker,
        "The depth worker returned an unreadable message."
      );
    };
    worker.postMessage({ type: "init", requestId });
  }

  function syncPowerUi() {
    const profile = getPowerProfile();
    els.powerBadge.textContent = profile.label;
    els.aiCapLabel.textContent = `${profile.inferenceFps} fps`;
    els.renderCapLabel.textContent = `${profile.renderFps} fps`;
    els.powerSegmented
      .querySelectorAll("button[data-power]")
      .forEach((button) => {
        const active = button.dataset.power === powerProfileName;
        button.classList.toggle("active", active);
        button.setAttribute("aria-checked", String(active));
      });
  }

  function fitCanvasSurface() {
    if (!isFullscreenActive()) {
      els.canvasSurface.style.removeProperty("width");
      els.canvasSurface.style.removeProperty("height");
      return;
    }

    const stageRect = els.stage.getBoundingClientRect();
    if (stageRect.width < 2 || stageRect.height < 2) return;

    if (fullscreenFitMode === "fill") {
      const width = Math.max(1, Math.floor(stageRect.width * 100) / 100);
      const height = Math.max(1, Math.floor(stageRect.height * 100) / 100);
      els.canvasSurface.style.width = `${width}px`;
      els.canvasSurface.style.height = `${height}px`;
      return;
    }

    const scale = Math.min(stageRect.width / 16, stageRect.height / 9);
    const width = Math.max(1, Math.floor(scale * 16 * 100) / 100);
    const height = (width * 9) / 16;
    els.canvasSurface.style.width = `${width}px`;
    els.canvasSurface.style.height = `${height}px`;
  }

  function syncCanvasResolution() {
    const rect = els.canvasSurface.getBoundingClientRect();
    const cssWidth = rect.width || els.stage.clientWidth;
    if (cssWidth < 2 || rect.height < 2) return false;

    const profile = getPowerProfile();
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    const available = cssWidth * pixelRatio;
    const clamped = clamp(
      available,
      MIN_CANVAS_WIDTH,
      Math.min(MAX_CANVAS_WIDTH, profile.maxCanvasWidth)
    );
    const width = Math.max(2, Math.round(clamped / 2) * 2);
    const height = Math.round((width * 9) / 16);
    if (
      width === els.depthCanvas.width &&
      height === els.depthCanvas.height
    ) {
      return false;
    }

    els.depthCanvas.width = width;
    els.depthCanvas.height = height;
    glowReady = false;
    lastGlowAt = -Infinity;
    needsRender = true;
    lastRenderAt = -Infinity;
    return true;
  }

  function syncCanvasLayout() {
    if (isFullscreenActive()) {
      els.monitorFrame.scrollTop = 0;
      els.monitorFrame.scrollLeft = 0;
    }
    fitCanvasSurface();
    syncCanvasResolution();
  }

  function queueCanvasResolutionSync() {
    if (canvasSyncQueued) return;
    canvasSyncQueued = true;
    window.requestAnimationFrame(() => {
      canvasSyncQueued = false;
      syncCanvasLayout();
    });
  }

  function initCanvasResolutionObserver() {
    syncCanvasLayout();
    if ("ResizeObserver" in window) {
      canvasResizeObserver = new ResizeObserver(queueCanvasResolutionSync);
      canvasResizeObserver.observe(els.stage);
    }
    window.addEventListener("resize", queueCanvasResolutionSync);
    window.addEventListener("orientationchange", () => {
      window.setTimeout(queueCanvasResolutionSync, 80);
    });
    window.visualViewport?.addEventListener(
      "resize",
      queueCanvasResolutionSync
    );
    screen.orientation?.addEventListener?.(
      "change",
      queueCanvasResolutionSync
    );
  }

  function setPowerProfile(mode, notify = true) {
    if (!POWER_PROFILES[mode] || mode === powerProfileName) {
      syncPowerUi();
      return;
    }

    powerProfileName = mode;
    try {
      window.localStorage.setItem(POWER_STORAGE_KEY, mode);
    } catch {
      // The selected profile still applies for this session.
    }
    syncPowerUi();
    syncCanvasResolution();
    glowReady = false;
    lastGlowAt = -Infinity;
    camera.lastInferenceStartedAt = -Infinity;
    camera.aiWindowStart = performance.now();
    camera.aiWindowFrames = 0;
    camera.aiFps = 0;
    updateEngineUi();
    if (sourceMode === "camera") updateCameraStatus();
    updateTransportLabels();
    resetFpsWindow();
    requestRender();
    if (notify) {
      const profile = getPowerProfile();
      showToast(
        `${profile.label} power · AI ${profile.inferenceFps} fps · render ${profile.renderFps} fps`
      );
    }
  }

  function requestRender() {
    needsRender = true;
    lastRenderAt = -Infinity;
  }

  function updateRuntimeMetrics(now, renderDuration) {
    fpsFrameCount += 1;
    const elapsed = now - fpsWindowStart;
    if (elapsed >= 500) {
      const fps = Math.round((fpsFrameCount * 1000) / elapsed);
      els.fpsValue.textContent = String(
        Math.min(getPowerProfile().renderFps, Math.max(0, fps))
      );
      fpsFrameCount = 0;
      fpsWindowStart = now;
    }

    const sample =
      renderDuration + (pendingInputLatency === null ? 0 : pendingInputLatency);
    pendingInputLatency = null;
    latencyAverage =
      latencyAverage === 0 ? sample : lerp(latencyAverage, sample, 0.22);
    els.latencyValue.textContent = String(Math.max(1, Math.round(latencyAverage)));
  }

  function resetFpsWindow() {
    fpsWindowStart = performance.now();
    fpsFrameCount = 0;
    latencyAverage = 0;
    pendingInputLatency = null;
    els.fpsValue.textContent = "--";
    els.latencyValue.textContent = "--";
  }

  function updateTransport() {
    const isDemo = sourceMode === "demo";
    const isCamera = sourceMode === "camera";
    const elapsed = isDemo
      ? demoElapsed
      : isCamera
        ? cameraElapsed
        : kinectElapsed;
    const secondsWhole = Math.floor(elapsed);
    const frames = Math.floor((elapsed - secondsWhole) * TIMELINE_FPS);
    const hours = Math.floor(secondsWhole / 3600);
    const minutes = Math.floor((secondsWhole % 3600) / 60);
    const seconds = secondsWhole % 60;
    els.clockLabel.textContent = `${pad2(hours)}:${pad2(minutes)}:${pad2(
      seconds
    )}:${pad2(frames)}`;

    let progress;
    if (isDemo) {
      progress = demoElapsed / DEMO_DURATION;
    } else if (isCamera) {
      progress = camera.phase === "active" ? (cameraElapsed % 60) / 60 : 0;
    } else {
      progress = kinect.connected ? (kinectElapsed % 60) / 60 : 0;
    }
    const percentage = `${(clamp(progress) * 100).toFixed(2)}%`;
    els.timelineFill.style.width = percentage;
    els.timelineHead.style.left = percentage;
  }

  function updateTransportLabels() {
    const profile = getPowerProfile();
    if (sourceMode === "demo") {
      els.fileLabel.textContent = "video_55.pcv";
      els.resolutionLabel.textContent = `${GRID_W} × ${GRID_H}`;
      els.stageCornerLabel.textContent = `${GRID_W}×${GRID_H} · ${profile.renderFps}HZ`;
    } else if (sourceMode === "camera") {
      const live = camera.phase === "active";
      els.fileLabel.textContent = "camera_live.pcv";
      els.resolutionLabel.textContent = live
        ? `${GRID_W} × ${GRID_H}`
        : `STANDBY · ${GRID_W} × ${GRID_H}`;
      els.stageCornerLabel.textContent = live
        ? `LIVE · ${GRID_W}×${GRID_H}`
        : `STANDBY · ${GRID_W}×${GRID_H}`;
    } else {
      const info = STREAM_INFO[kinect.kind] || STREAM_INFO.depth;
      els.fileLabel.textContent = info.file;
      els.resolutionLabel.textContent = kinect.frameReady
        ? `${GRID_W} × ${GRID_H}`
        : `STANDBY · ${GRID_W} × ${GRID_H}`;
      els.stageCornerLabel.textContent = kinect.frameReady
        ? `${GRID_W}×${GRID_H} · ${profile.renderFps}HZ`
        : `STANDBY · ${GRID_W}×${GRID_H}`;
    }
  }

  function setStatus(state, label) {
    els.statusChip.dataset.state = state;
    els.statusLabel.textContent = label;
  }

  function setConnection(state, label, endpoint) {
    els.connectionLine.dataset.state = state;
    els.connText.textContent = label;
    if (typeof endpoint === "string") els.connEndpoint.textContent = endpoint;
  }

  function setButtonContent(button, iconName, label) {
    const labelNode = button.querySelector("span");
    if (labelNode) labelNode.textContent = label;
    const iconNode = button.querySelector("svg, i[data-lucide]");
    if (iconNode) {
      const replacement = document.createElement("i");
      replacement.setAttribute("data-lucide", iconName);
      iconNode.replaceWith(replacement);
      if (window.lucide?.createIcons) window.lucide.createIcons();
    }
  }

  function setButtonIcon(button, iconName) {
    const iconNode = button.querySelector("svg, i[data-lucide]");
    if (iconNode) {
      const replacement = document.createElement("i");
      replacement.setAttribute("data-lucide", iconName);
      iconNode.replaceWith(replacement);
      if (window.lucide?.createIcons) window.lucide.createIcons();
    }
  }

  function showToast(message) {
    if (!els.toast) return;
    els.toast.textContent = message;
    els.toast.classList.add("visible");
    window.clearTimeout(toastTimerId);
    toastTimerId = window.setTimeout(() => {
      els.toast.classList.remove("visible");
    }, 3600);
  }

  function updatePauseUi() {
    if (paused) {
      els.playPauseBtn.title = "Resume preview";
      els.playPauseBtn.setAttribute("aria-label", "Resume preview");
      setButtonIcon(els.playPauseBtn, "play");
      els.playPauseBtn.classList.add("paused");
    } else {
      els.playPauseBtn.title = "Pause preview";
      els.playPauseBtn.setAttribute("aria-label", "Pause preview");
      setButtonIcon(els.playPauseBtn, "pause");
      els.playPauseBtn.classList.remove("paused");
    }
  }

  function applyPausedState() {
    updatePauseUi();
    if (paused) {
      if (sourceMode === "demo") {
        setStatus("ready", "DEMO PAUSED");
      } else if (sourceMode === "camera") {
        updateCameraStatus();
      } else if (sourceMode === "kinectron" && kinect.streaming) {
        setStatus("ready", "STREAM PAUSED");
      }
      if (sourceMode !== "camera") {
        els.signalNote.textContent =
          "Preview paused. Resume to continue the live field.";
      }
    } else if (sourceMode === "demo") {
      setStatus("live", "DEMO LIVE");
      els.signalLabel.textContent = "SIMULATED FEED";
      els.signalNote.textContent =
        "Procedural depth field · gallery installation study";
      els.fpsValue.textContent = "--";
      els.latencyValue.textContent = "--";
      resetFpsWindow();
    } else if (sourceMode === "camera") {
      updateCameraStatus();
      resetFpsWindow();
    } else if (kinect.streaming && kinect.frameReady) {
      const info = STREAM_INFO[kinect.kind] || STREAM_INFO.depth;
      setStatus("live", "KINECTRON LIVE");
      els.signalLabel.textContent = `AZURE KINECT / ${kinect.kind.toUpperCase()}`;
      els.signalNote.textContent = `Azure Kinect ${info.label} stream · real-time field`;
      resetFpsWindow();
    } else if (kinect.connected) {
      setStatus("ready", "CONNECTED");
      els.signalNote.textContent = kinect.streaming
        ? "Stream open · waiting for the first depth frame."
        : "Connected. Select a stream and press Start.";
      resetFpsWindow();
    } else if (kinect.phase === "error") {
      setStatus("error", "LINK ERROR");
      els.signalLabel.textContent = "AZURE KINECT / OFFLINE";
      els.signalNote.textContent =
        "Server unreachable. Check that Kinectron is open and try again.";
      resetFpsWindow();
    } else if (kinect.phase === "connecting") {
      setStatus("connecting", "CONNECTING");
      els.signalLabel.textContent = "KINECTRON LINK";
      els.signalNote.textContent = `Contacting ${getEndpointLabel()}. Keep the Windows capture app running.`;
      resetFpsWindow();
    } else {
      setStatus("ready", "KINECTRON IDLE");
      els.signalLabel.textContent = "AZURE KINECT / OFFLINE";
      els.signalNote.textContent =
        "Enter the Windows Kinectron server address and connect.";
      resetFpsWindow();
    }
    requestRender();
  }

  function clearDepthState() {
    depthBuffer.fill(-1);
    trailBuffer.fill(0);
    kinect.frameReady = false;
    demoNeedsGenerate = true;
    standbyBackdropReady = false;
    glowReady = false;
    lastGlowAt = -Infinity;
    requestRender();
  }

  function resetKinectUiForIdle() {
    els.hostInput.disabled = false;
    els.portInput.disabled = false;
    els.streamSelect.disabled = false;
    els.streamBtn.disabled = true;
    setButtonContent(els.connectBtn, "plug-zap", "Connect");
    setButtonContent(els.streamBtn, "play", "Start");
    setConnection("idle", "DISCONNECTED");
  }

  function updateCameraStatus() {
    if (sourceMode !== "camera") return;

    if (camera.phase === "starting") {
      setStatus("connecting", "CAMERA STARTING");
      els.signalLabel.textContent = "CAMERA / REQUEST";
      els.sourceLabel.textContent = "LOCAL CAMERA";
      els.signalNote.textContent =
        "Allow camera access in your browser to open the live feed.";
      els.pipelineText.textContent = "CAMERA → REQUESTING ACCESS";
    } else if (camera.phase === "active") {
      if (paused) {
        const aiDepthReady = camera.modelReady && camera.aiReady;
        setStatus("ready", "CAMERA PAUSED");
        els.signalLabel.textContent = aiDepthReady
          ? "CAMERA PAUSED / AI DEPTH"
          : "CAMERA / PAUSED";
        els.sourceLabel.textContent = aiDepthReady
          ? "LIVE MONOCULAR DEPTH"
          : "LOCAL CAMERA";
        els.signalNote.textContent =
          "Live camera paused. Resume to continue the depth field.";
        els.pipelineText.textContent = aiDepthReady
          ? "CAMERA → PAUSED · DEPTH ANYTHING V2 → DOT FIELD"
          : "CAMERA → PAUSED";
      } else if (camera.modelReady && camera.aiReady) {
        const frameRate = camera.aiFps
          ? ` · ${camera.aiFps} inference fps`
          : "";
        setStatus("live", "CAMERA LIVE · AI");
        els.signalLabel.textContent = "CAMERA LIVE / AI DEPTH";
        els.sourceLabel.textContent = "LIVE MONOCULAR DEPTH";
        els.signalNote.textContent = `Live depth · Depth Anything V2 Small · ${modelBackendLabel(
          camera.modelDevice,
          camera.modelDtype
        )}${frameRate}`;
        els.pipelineText.textContent =
          "CAMERA → DEPTH ANYTHING V2 → DOT FIELD → CANVAS";
      } else if (camera.modelState === "fallback") {
        setStatus("live", "CAMERA LIVE · FAST");
        els.signalLabel.textContent = "CAMERA LIVE / FAST DEPTH";
        els.sourceLabel.textContent = "LIVE CAMERA EFFECT";
        els.signalNote.textContent =
          camera.modelError === "file-protocol"
            ? "Camera live. Open http://127.0.0.1:4173 for local AI depth."
            : "Camera live. AI depth unavailable; using fast contrast preview.";
        els.pipelineText.textContent =
          "CAMERA → FAST DEPTH PREVIEW → CANVAS";
      } else {
        setStatus("live", "CAMERA LIVE");
        els.signalLabel.textContent = "CAMERA LIVE / PREVIEW";
        els.sourceLabel.textContent = "LIVE CAMERA";
        els.signalNote.textContent =
          "Live camera preview · loading the local AI depth engine...";
        els.pipelineText.textContent =
          "CAMERA → FAST PREVIEW → AI DEPTH LOADING";
      }
    } else if (camera.phase === "error") {
      setStatus(
        "error",
        camera.errorCode === "permission" ? "CAMERA BLOCKED" : "CAMERA ERROR"
      );
      els.signalLabel.textContent = "CAMERA / UNAVAILABLE";
      els.sourceLabel.textContent = "LOCAL CAMERA";
      els.signalNote.textContent = camera.lastError;
      els.pipelineText.textContent = "CAMERA → WAITING FOR ACCESS";
    } else {
      setStatus("ready", "CAMERA OFF");
      els.signalLabel.textContent = "CAMERA / OFF";
      els.sourceLabel.textContent = "LOCAL CAMERA";
      els.signalNote.textContent =
        "Camera stopped. Press Open camera to start the live depth field.";
      els.pipelineText.textContent = "CAMERA → PRESS OPEN CAMERA";
    }

    updateTransportLabels();
  }

  function releaseCameraResources() {
    if (camera.stream) {
      camera.stream.getTracks().forEach((track) => track.stop());
      camera.stream = null;
    }
    if (camera.worker) {
      try {
        camera.worker.terminate();
      } catch {
        // A worker that failed during module loading is already inactive.
      }
      camera.worker = null;
    }
    try {
      els.cameraVideo.pause();
    } catch {
      // The video element may not have started yet.
    }
    els.cameraVideo.srcObject = null;
    camera.workerRequestId += 1;
    camera.modelReady = false;
    camera.inferenceBusy = false;
    camera.inferenceId = 0;
    camera.lastInferenceStartedAt = -Infinity;
    camera.inferenceErrors = 0;
    camera.aiReady = false;
    camera.aiDepth.fill(0.5);
    camera.aiFrom.fill(0.5);
    camera.aiTo.fill(0.5);
    camera.aiFrameStart = 0;
    camera.aiFrameDuration = 0;
    camera.aiFrameProgress = -1;
    camera.fastDepth.fill(0);
    camera.aiWindowStart = 0;
    camera.aiWindowFrames = 0;
    camera.aiFps = 0;
  }

  function updateCameraActionButton() {
    if (camera.phase === "active") {
      setButtonContent(els.cameraActionBtn, "video-off", "Stop camera");
    } else if (camera.phase === "starting") {
      setButtonContent(els.cameraActionBtn, "x", "Cancel");
    } else if (camera.phase === "error") {
      setButtonContent(els.cameraActionBtn, "refresh-cw", "Retry camera");
    } else {
      setButtonContent(els.cameraActionBtn, "video", "Open camera");
    }
  }

  async function refreshCameraDevices() {
    if (!navigator.mediaDevices?.enumerateDevices) return;
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      const inputs = devices.filter((device) => device.kind === "videoinput");
      const selected = camera.selectedDeviceId || els.cameraSelect.value;
      const defaultOption = document.createElement("option");
      defaultOption.value = "";
      defaultOption.textContent = "System default camera";
      const options = [defaultOption];

      inputs.forEach((device, index) => {
        if (!device.deviceId) return;
        const option = document.createElement("option");
        option.value = device.deviceId;
        option.textContent = device.label || `Camera ${index + 1}`;
        options.push(option);
      });

      els.cameraSelect.replaceChildren(...options);
      els.cameraSelect.value = options.some(
        (option) => option.value === selected
      )
        ? selected
        : "";
    } catch {
      // The default option remains usable if device enumeration is blocked.
    }
  }

  function describeCameraError(error) {
    const name = error?.name || "";
    const rawMessage = String(error?.message || name || "Unknown camera error");

    if (name === "NotAllowedError" || name === "PermissionDeniedError" || name === "SecurityError") {
      return {
        code: "permission",
        message:
          location.protocol === "file:"
            ? "Camera access was blocked. Allow camera permission and open the app at http://127.0.0.1:4173 in Chrome."
            : "Camera permission was denied. Allow access in the browser, then press Retry camera.",
      };
    }
    if (name === "NotFoundError" || name === "DevicesNotFoundError") {
      return {
        code: "not-found",
        message:
          "No camera was found on this computer. Connect a webcam and press Retry camera.",
      };
    }
    if (
      name === "NotReadableError" ||
      name === "TrackStartError" ||
      name === "AbortError"
    ) {
      return {
        code: "busy",
        message:
          "The camera is busy or could not be started. Close other camera apps and retry.",
      };
    }
    if (name === "OverconstrainedError" || name === "ConstraintNotSatisfiedError") {
      return {
        code: "constraints",
        message:
          "The selected camera could not satisfy the requested stream. Choose another camera and retry.",
      };
    }
    if (name === "UnsupportedError") {
      return { code: "unsupported", message: rawMessage };
    }
    return {
      code: "unknown",
      message: `Unable to open the camera: ${rawMessage}`,
    };
  }

  function handleCameraError(error) {
    const info = describeCameraError(error);
    releaseCameraResources();
    camera.phase = "error";
    camera.errorCode = info.code;
    camera.lastError = info.message;
    camera.modelState = "idle";
    camera.modelPercent = 0;
    camera.modelError = "";
    setCameraConnection(
      "error",
      info.code === "permission"
        ? "PERMISSION DENIED"
        : info.code === "not-found"
          ? "NO CAMERA"
          : "CAMERA ERROR",
      info.code === "not-found" ? "NONE" : "RETRY"
    );
    updateCameraActionButton();
    updateEngineUi();
    clearDepthState();
    resetFpsWindow();
    if (sourceMode === "camera") {
      updateCameraStatus();
      updateTransportLabels();
      updateTransport();
    }
    showToast(info.message);
  }

  function stopCamera(showMessage = true) {
    const hadCamera =
      camera.phase === "active" ||
      camera.phase === "starting" ||
      camera.phase === "error";
    camera.generation += 1;
    releaseCameraResources();
    camera.phase = "idle";
    camera.errorCode = "";
    camera.lastError = "";
    camera.modelState = "idle";
    camera.modelDevice = "";
    camera.modelDtype = "";
    camera.modelPercent = 0;
    camera.modelError = "";
    cameraElapsed = 0;
    setCameraConnection("idle", "CAMERA OFF", "AUTO");
    updateCameraActionButton();
    updateEngineUi();

    if (sourceMode === "camera") {
      clearDepthState();
      resetFpsWindow();
      updateCameraStatus();
      updateTransportLabels();
      updateTransport();
      if (showMessage && hadCamera) showToast("Camera stopped.");
    }
  }

  async function startCamera() {
    if (!navigator.mediaDevices?.getUserMedia) {
      handleCameraError({
        name: "UnsupportedError",
        message:
          "This browser cannot open a camera here. Use Chrome at http://127.0.0.1:4173.",
      });
      return;
    }

    camera.generation += 1;
    const generation = camera.generation;
    releaseCameraResources();
    camera.phase = "starting";
    camera.errorCode = "";
    camera.lastError = "";
    camera.modelState = "idle";
    camera.modelPercent = 0;
    camera.modelError = "";
    cameraElapsed = 0;
    camera.lastResultAt = 0;
    camera.lastInferenceStartedAt = -Infinity;
    clearDepthState();
    resetFpsWindow();
    setCameraConnection("connecting", "REQUESTING CAMERA", "PERMISSION");
    updateCameraActionButton();
    initCameraDepthWorker(generation);
    if (sourceMode === "camera") updateCameraStatus();
    updateTransportLabels();
    updateTransport();

    const selectedDeviceId = els.cameraSelect.value;
    const videoConstraints = {
      width: { ideal: 960 },
      height: { ideal: 540 },
      frameRate: { ideal: 24, max: 30 },
    };
    if (selectedDeviceId) {
      videoConstraints.deviceId = { exact: selectedDeviceId };
    } else {
      videoConstraints.facingMode = { ideal: "user" };
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: videoConstraints,
      });
      if (generation !== camera.generation || sourceMode !== "camera") {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }

      camera.stream = stream;
      const video = els.cameraVideo;
      video.muted = true;
      video.playsInline = true;
      video.srcObject = stream;
      await video.play();

      if (generation !== camera.generation || sourceMode !== "camera") {
        releaseCameraResources();
        return;
      }

      const track = stream.getVideoTracks()[0];
      const settings = track?.getSettings?.() || {};
      camera.phase = "active";
      camera.sourceWidth = settings.width || video.videoWidth || 0;
      camera.sourceHeight = settings.height || video.videoHeight || 0;
      camera.selectedDeviceId = settings.deviceId || selectedDeviceId;
      camera.deviceLabel = track?.label || "SYSTEM CAMERA";
      camera.errorCode = "";
      camera.lastError = "";
      setCameraConnection(
        "connected",
        "CAMERA LIVE",
        `${camera.sourceWidth || GRID_W}×${camera.sourceHeight || GRID_H}`
      );
      updateCameraActionButton();
      updateCameraStatus();
      updateTransportLabels();
      resetFpsWindow();
      requestRender();
      refreshCameraDevices();
    } catch (error) {
      if (generation !== camera.generation) return;
      handleCameraError(error);
    }
  }

  function setSourceMode(mode) {
    if (mode !== "camera" && mode !== "demo" && mode !== "kinectron") return;
    if (mode === sourceMode) return;

    if (sourceMode === "kinectron") {
      disconnectKinect(false);
    }
    if (sourceMode === "camera") {
      stopCamera(false);
    }

    sourceMode = mode;
    paused = false;
    updatePauseUi();
    demoElapsed = 0;
    cameraElapsed = 0;
    kinectElapsed = 0;
    clearDepthState();
    resetFpsWindow();

    const isCamera = mode === "camera";
    const isDemo = mode === "demo";
    els.sourceSegmented.querySelectorAll("button").forEach((button) => {
      const active = button.dataset.source === mode;
      button.classList.toggle("active", active);
      button.setAttribute("aria-selected", String(active));
    });
    els.sourceBadge.textContent = isCamera
      ? "CAMERA"
      : isDemo
        ? "DEMO"
        : "KINECTRON";
    els.cameraFields.hidden = !isCamera;
    els.kinectFields.hidden = mode !== "kinectron";

    if (isCamera) {
      updateTransportLabels();
      updateTransport();
      startCamera();
      return;
    }

    if (isDemo) {
      setStatus("live", "DEMO LIVE");
      els.signalLabel.textContent = "SIMULATED FEED";
      els.sourceLabel.textContent = "PROCEDURAL DEPTH";
      els.signalNote.textContent =
        "Procedural depth field · gallery installation study";
      els.pipelineText.textContent = "DEMO → DOT FIELD → CANVAS";
    } else {
      resetKinectUiForIdle();
      const endpoint = getEndpointLabel();
      setConnection("idle", "DISCONNECTED", endpoint);
      setStatus("ready", "KINECTRON IDLE");
      els.signalLabel.textContent = "AZURE KINECT / OFFLINE";
      els.sourceLabel.textContent = "KINECTRON INPUT";
      els.signalNote.textContent =
        "Enter the Windows Kinectron server address and connect.";
      els.pipelineText.textContent = "KINECTRON → DEPTH MATRIX → CANVAS";
    }

    updateTransportLabels();
    updateTransport();
  }

  function getEndpointLabel() {
    const host = els.hostInput.value.trim() || "127.0.0.1";
    const port = els.portInput.value.trim() || "9001";
    return `${host}:${port}`;
  }

  function normalizeHostInput(rawHost) {
    let host = rawHost.trim();
    if (!host) return "";
    if (/^[a-z]+:\/\//i.test(host)) {
      try {
        const url = new URL(host);
        host = url.hostname;
        if (url.port) els.portInput.value = url.port;
      } catch {
        return "";
      }
    }
    host = host.replace(/\/.*$/, "");
    if (!/^[a-zA-Z0-9.-]+$/.test(host)) return "";
    return host;
  }

  function describeConnectionError(payload) {
    let raw = payload;
    if (payload && typeof payload === "object") {
      raw = payload.error || payload.message || payload.details?.error || "";
    }
    const message = String(raw || "Unable to reach Kinectron");

    if (/timeout|timed out/i.test(message)) {
      return "Connection timed out. Check that the Kinectron server is open and reachable.";
    }
    if (
      /network|could not connect|connection refused|lost connection|unable to establish|connection failure|peer/i.test(
        message
      )
    ) {
      return "Server unreachable. Start Kinectron on Windows and verify the host and port.";
    }
    return message.length > 110 ? `${message.slice(0, 107)}...` : message;
  }

  function clearKinectTimeout() {
    if (kinect.timeoutId) {
      window.clearTimeout(kinect.timeoutId);
      kinect.timeoutId = 0;
    }
  }

  function closeClientQuietly(client, wasStreaming) {
    if (!client) return;
    try {
      if (wasStreaming) client.stopAll();
    } catch {
      // The peer may already be closed; close() below is still safe to call.
    }
    try {
      Promise.resolve(client.close()).catch(() => {});
    } catch {
      // Ignore teardown errors from an already disconnected peer.
    }
  }

  function failKinectConnection(message) {
    const client = kinect.client;
    const wasStreaming = kinect.streaming;
    kinect.generation += 1;
    clearKinectTimeout();
    kinect.client = null;
    kinect.phase = "error";
    kinect.connected = false;
    kinect.streaming = false;
    kinect.imageJob += 1;
    kinect.imageBusy = false;
    closeClientQuietly(client, wasStreaming);

    if (sourceMode !== "kinectron") return;

    clearDepthState();
    resetFpsWindow();
    resetKinectUiForIdle();
    setConnection("error", "CONNECTION ERROR", getEndpointLabel());
    setStatus("error", "LINK ERROR");
    els.signalLabel.textContent = "AZURE KINECT / OFFLINE";
    els.signalNote.textContent = message;
    els.pipelineText.textContent = "KINECTRON → WAITING FOR LINK";
    updateTransportLabels();
    updateTransport();
    showToast(message);
  }

  function connectKinectron() {
    const host = normalizeHostInput(els.hostInput.value);
    const port = Number(els.portInput.value);
    if (!host) {
      showToast("Enter a valid Kinectron server host or IP address.");
      els.hostInput.focus();
      return;
    }
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
      showToast("Enter a server port between 1 and 65535.");
      els.portInput.focus();
      return;
    }
    if (typeof window.Kinectron !== "function") {
      failKinectConnection(
        "The bundled Kinectron client did not load. Check vendor/kinectron.umd.js."
      );
      return;
    }

    els.hostInput.value = host;
    els.portInput.value = String(port);
    const endpoint = `${host}:${port}`;
    const generation = kinect.generation + 1;
    kinect.generation = generation;
    kinect.phase = "connecting";
    kinect.connected = false;
    kinect.streaming = false;
    kinect.imageBusy = false;
    kinect.imageJob += 1;

    els.hostInput.disabled = true;
    els.portInput.disabled = true;
    els.streamSelect.disabled = true;
    els.streamBtn.disabled = true;
    setButtonContent(els.connectBtn, "x", "Cancel");
    setConnection("connecting", "CONNECTING", endpoint);
    setStatus("connecting", "CONNECTING");
    els.signalLabel.textContent = "KINECTRON LINK";
    els.signalNote.textContent = `Contacting ${endpoint}. Keep the Windows capture app running.`;
    els.pipelineText.textContent = "KINECTRON → NEGOTIATING LINK";
    clearDepthState();
    resetFpsWindow();
    updateTransportLabels();

    let client;
    try {
      client = new window.Kinectron({
        host,
        port,
        path: "/",
        secure: false,
        debug: 0,
      });
    } catch (error) {
      failKinectConnection(describeConnectionError(error));
      return;
    }

    kinect.client = client;
    const isCurrent = () =>
      kinect.generation === generation && kinect.client === client;

    client.on("ready", () => {
      if (!isCurrent()) return;
      clearKinectTimeout();
      kinect.phase = "connected";
      kinect.connected = true;
      kinect.streaming = false;
      kinect.frameReady = false;

      try {
        client.setKinectType("azure");
      } catch {
        // Older servers may ignore the explicit device selection message.
      }

      els.hostInput.disabled = true;
      els.portInput.disabled = true;
      els.streamSelect.disabled = false;
      els.streamBtn.disabled = false;
      setButtonContent(els.connectBtn, "unplug", "Disconnect");
      setButtonContent(els.streamBtn, "play", "Start");
      setConnection("connected", "LINK READY", endpoint);
      setStatus("ready", "CONNECTED");
      els.signalLabel.textContent = "AZURE KINECT / READY";
      els.signalNote.textContent =
        "Connected. Choose a feed and press Start to open the depth stream.";
      els.pipelineText.textContent = "KINECTRON READY → SELECT STREAM";
      updateTransportLabels();
      updateTransport();
      clearDepthState();
      showToast("Connected to Kinectron. Select a stream and press Start.");
    });

    client.on("stateChange", (payload) => {
      if (!isCurrent()) return;
      const state = payload?.to;
      if (state === "reconnecting" || state === "connecting") {
        if (!kinect.connected) {
          setConnection("connecting", "RECONNECTING", endpoint);
          setStatus("connecting", "RECONNECTING");
        }
      } else if (state === "error") {
        failKinectConnection("Kinectron reported a connection error. Check the server.");
      }
    });

    client.on("error", (payload) => {
      if (!isCurrent()) return;
      failKinectConnection(describeConnectionError(payload));
    });

    kinect.timeoutId = window.setTimeout(() => {
      if (!isCurrent() || kinect.connected) return;
      failKinectConnection(
        "Connection timed out. Check that Kinectron is running on the Windows machine."
      );
    }, 12000);
  }

  function disconnectKinect(showMessage = false) {
    const client = kinect.client;
    const wasStreaming = kinect.streaming;
    const hadLink = kinect.connected || kinect.phase === "connecting";
    kinect.generation += 1;
    clearKinectTimeout();
    kinect.client = null;
    kinect.phase = "idle";
    kinect.connected = false;
    kinect.streaming = false;
    kinect.frameReady = false;
    kinect.imageJob += 1;
    kinect.imageBusy = false;
    closeClientQuietly(client, wasStreaming);

    resetKinectUiForIdle();
    setConnection("idle", "DISCONNECTED", getEndpointLabel());

    if (sourceMode === "kinectron") {
      clearDepthState();
      resetFpsWindow();
      setStatus("ready", "KINECTRON IDLE");
      els.signalLabel.textContent = "AZURE KINECT / OFFLINE";
      els.signalNote.textContent =
        "Enter the Windows Kinectron server address and connect.";
      els.pipelineText.textContent = "KINECTRON → DEPTH MATRIX → CANVAS";
      updateTransportLabels();
      updateTransport();
      if (showMessage && hadLink) showToast("Kinectron disconnected.");
    }
  }

  function normalizeHistogram(rawValues, histogram) {
    let total = 0;
    for (let i = 1; i < 256; i += 1) {
      total += histogram[i];
    }

    if (total < 12) return false;

    const lowTarget = total * 0.02;
    const highTarget = total * 0.98;
    let accumulated = 0;
    let low = 1;
    let high = 255;

    for (let i = 1; i < 256; i += 1) {
      accumulated += histogram[i];
      if (accumulated >= lowTarget) {
        low = i;
        break;
      }
    }

    accumulated = 0;
    for (let i = 1; i < 256; i += 1) {
      accumulated += histogram[i];
      if (accumulated >= highTarget) {
        high = i;
        break;
      }
    }

    if (high - low < 6) {
      low = 0;
      high = 255;
    }
    const span = Math.max(1, high - low);

    for (let i = 0; i < CELL_COUNT; i += 1) {
      const value = rawValues[i];
      depthBuffer[i] = value < 0 ? -1 : clamp((value - low) / span);
    }
    return true;
  }

  function acceptKinectFrame(arrivalTime, width = GRID_W, height = GRID_H) {
    if (sourceMode !== "kinectron" || !kinect.streaming) return;
    kinect.frameReady = true;
    kinect.lastFrameArrivalAt = performance.now();
    kinect.signalTimedOut = false;
    kinect.lastFrameSize = `${width}×${height}`;
    pendingInputLatency = Math.max(0, performance.now() - arrivalTime);
    needsRender = true;
    standbyBackdropReady = false;
    setConnection("connected", "STREAM OPEN", getEndpointLabel());

    if (!paused) {
      const info = STREAM_INFO[kinect.kind] || STREAM_INFO.depth;
      setStatus("live", "KINECTRON LIVE");
      els.signalLabel.textContent = `AZURE KINECT / ${kinect.kind.toUpperCase()}`;
      els.signalNote.textContent = `Azure Kinect ${info.label} · source ${width}×${height}`;
      els.pipelineText.textContent = `KINECTRON ${kinect.kind.toUpperCase()} → DOT FIELD → CANVAS`;
    }
    updateTransportLabels();
  }

  function handleImageDepthFrame(frame) {
    if (sourceMode !== "kinectron" || !kinect.streaming || paused) return;
    if (!frame || !frame.src) return;
    if (kinect.imageBusy) return;

    const arrivalTime = performance.now();
    const generation = kinect.generation;
    const job = kinect.imageJob + 1;
    const kind = kinect.kind;
    kinect.imageJob = job;
    kinect.imageBusy = true;

    const image = new Image();
    image.decoding = "async";
    image.onload = () => {
      if (
        generation !== kinect.generation ||
        job !== kinect.imageJob ||
        sourceMode !== "kinectron" ||
        !kinect.streaming
      ) {
        if (job === kinect.imageJob) kinect.imageBusy = false;
        return;
      }

      try {
        sampleCtx.clearRect(0, 0, GRID_W, GRID_H);
        sampleCtx.imageSmoothingEnabled = true;
        sampleCtx.imageSmoothingQuality = "high";
        sampleCtx.drawImage(image, 0, 0, GRID_W, GRID_H);
        const pixels = sampleCtx.getImageData(0, 0, GRID_W, GRID_H).data;
        const raw = new Float32Array(CELL_COUNT);
        const histogram = new Uint32Array(256);

        for (let i = 0; i < CELL_COUNT; i += 1) {
          const offset = i * 4;
          let value;
          if (kind === "rgbd") {
            value = pixels[offset + 3];
          } else {
            value = Math.round(
              pixels[offset] * 0.2126 +
                pixels[offset + 1] * 0.7152 +
                pixels[offset + 2] * 0.0722
            );
          }
          if (value <= 0) {
            raw[i] = -1;
          } else {
            raw[i] = value;
            histogram[value] += 1;
          }
        }

        const hasSignal = normalizeHistogram(raw, histogram);
        kinect.imageBusy = false;
        if (paused) return;
        if (!hasSignal) {
          showDecodeIssue("Kinectron is streaming, but the frame contains no valid depth values.");
          return;
        }

        acceptKinectFrame(
          arrivalTime,
          frame.width || frame.raw?.width || GRID_W,
          frame.height || frame.raw?.height || GRID_H
        );
      } catch (error) {
        kinect.imageBusy = false;
        showDecodeIssue(
          `Unable to decode the Kinectron frame: ${String(error?.message || error)}`
        );
      }
    };

    image.onerror = () => {
      if (job === kinect.imageJob) kinect.imageBusy = false;
      if (generation === kinect.generation) {
        showDecodeIssue("A Kinectron image frame could not be decoded.");
      }
    };
    image.src = frame.src;
  }

  function showDecodeIssue(message) {
    const now = performance.now();
    if (now - kinect.lastDecodeErrorAt < 2500) return;
    kinect.lastDecodeErrorAt = now;
    els.signalNote.textContent = message;
    showToast(message);
  }

  function handleRawDepthFrame(frame) {
    if (
      sourceMode !== "kinectron" ||
      !kinect.streaming ||
      paused ||
      !frame ||
      !frame.depthValues
    ) {
      return;
    }

    const arrivalTime = performance.now();
    const values = frame.depthValues;
    const sourceWidth =
      frame.width || frame.imagedata?.width || frame.raw?.width || 0;
    const sourceHeight =
      frame.height || frame.imagedata?.height || frame.raw?.height || 0;
    if (!sourceWidth || !sourceHeight) {
      showDecodeIssue("Raw depth frame is missing its dimensions.");
      return;
    }

    const total = Math.min(values.length, sourceWidth * sourceHeight);
    const stride = Math.max(1, Math.floor(total / 24000));
    const samples = [];
    for (let i = 0; i < total; i += stride) {
      const value = values[i];
      if (value > 0 && value < 65535) samples.push(value);
    }

    if (samples.length < 16) {
      showDecodeIssue(
        "No valid returns in this raw depth frame. Point Azure Kinect at a nearby surface."
      );
      return;
    }

    samples.sort((a, b) => a - b);
    const low = samples[Math.floor((samples.length - 1) * 0.02)];
    const high = samples[Math.floor((samples.length - 1) * 0.98)];
    const span = Math.max(100, high - low);

    for (let y = 0; y < GRID_H; y += 1) {
      const sourceY = Math.min(
        sourceHeight - 1,
        Math.floor(((y + 0.5) * sourceHeight) / GRID_H)
      );
      for (let x = 0; x < GRID_W; x += 1) {
        const sourceX = Math.min(
          sourceWidth - 1,
          Math.floor(((x + 0.5) * sourceWidth) / GRID_W)
        );
        const value = values[sourceY * sourceWidth + sourceX];
        const index = y * GRID_W + x;
        if (!value || value === 65535) {
          depthBuffer[index] = -1;
        } else {
          depthBuffer[index] = clamp(1 - (value - low) / span);
        }
      }
    }

    acceptKinectFrame(arrivalTime, sourceWidth, sourceHeight);
  }

  function startKinectStream() {
    if (!kinect.connected || !kinect.client || kinect.streaming) return;
    if (paused) {
      paused = false;
      updatePauseUi();
    }
    const kind = STREAM_INFO[els.streamSelect.value]
      ? els.streamSelect.value
      : "depth";
    kinect.kind = kind;
    kinect.streaming = true;
    kinect.frameReady = false;
    kinect.signalTimedOut = false;
    kinect.imageBusy = false;
    kinect.imageJob += 1;
    kinectElapsed = 0;
    depthBuffer.fill(-1);
    trailBuffer.fill(0);
    needsRender = true;
    standbyBackdropReady = false;
    resetFpsWindow();

    const info = STREAM_INFO[kind];
    setButtonContent(els.streamBtn, "square", "Stop");
    setStatus("connecting", "WAITING FOR FRAME");
    setConnection("connected", "STREAM OPEN", getEndpointLabel());
    els.signalLabel.textContent = `AZURE KINECT / ${kind.toUpperCase()}`;
    els.signalNote.textContent = `Subscribed to ${info.label}. Waiting for the first frame.`;
    els.pipelineText.textContent = `KINECTRON ${kind.toUpperCase()} → WAITING FOR DATA`;
    updateTransportLabels();
    updateTransport();

    try {
      if (kind === "raw") {
        kinect.client.startRawDepth(handleRawDepthFrame);
      } else if (kind === "rgbd") {
        kinect.client.startRGBD(handleImageDepthFrame);
      } else {
        kinect.client.startDepth(handleImageDepthFrame);
      }
    } catch (error) {
      kinect.streaming = false;
      clearDepthState();
      setButtonContent(els.streamBtn, "play", "Start");
      setStatus("error", "STREAM ERROR");
      els.signalNote.textContent = `Unable to start ${info.label}: ${String(
        error?.message || error
      )}`;
      showToast(els.signalNote.textContent);
    }
  }

  function stopKinectStream() {
    if (!kinect.streaming) return;
    const client = kinect.client;
    kinect.streaming = false;
    kinect.frameReady = false;
    kinect.signalTimedOut = false;
    kinect.imageJob += 1;
    kinect.imageBusy = false;
    kinectElapsed = 0;
    try {
      if (client) client.stopAll();
    } catch {
      // The connection may have closed between clicks.
    }
    clearDepthState();
    resetFpsWindow();
    setButtonContent(els.streamBtn, "play", "Start");
    setConnection("connected", "LINK READY", getEndpointLabel());
    setStatus("ready", "CONNECTED");
    els.signalLabel.textContent = "AZURE KINECT / READY";
    els.signalNote.textContent =
      "Stream stopped. Select a feed and press Start to reopen it.";
    els.pipelineText.textContent = "KINECTRON READY → SELECT STREAM";
    updateTransportLabels();
    updateTransport();
  }

  function restartKinectStreamForSelection() {
    if (!kinect.connected || !kinect.streaming) return;
    const client = kinect.client;
    kinect.streaming = false;
    kinect.imageJob += 1;
    kinect.imageBusy = false;
    try {
      client.stopAll();
    } catch {
      // A fresh feed request below is enough if the old feed already closed.
    }
    startKinectStream();
  }

  function togglePlayback() {
    paused = !paused;
    applyPausedState();
  }

  function resetFieldOptions() {
    density = 68;
    gain = 1.25;
    dotWeight = 1;
    invertDepth = false;
    showGrid = true;
    showTrail = true;
    showDrift = true;

    els.densityRange.value = String(density);
    els.contrastRange.value = String(gain);
    els.dotRange.value = String(dotWeight);
    els.invertToggle.checked = false;
    els.gridToggle.checked = true;
    els.trailToggle.checked = true;
    els.driftToggle.checked = true;
    syncFieldOutputs();
    trailBuffer.fill(0);
    activatePalette("ice");
    requestRender();
  }

  function syncFieldOutputs() {
    els.densityOut.textContent = String(density);
    els.contrastOut.textContent = gain.toFixed(2);
    els.dotOut.textContent = String(dotWeight);
  }

  function timestampForFile(date = new Date()) {
    return `${date.getFullYear()}${pad2(date.getMonth() + 1)}${pad2(
      date.getDate()
    )}-${pad2(date.getHours())}${pad2(date.getMinutes())}${pad2(
      date.getSeconds()
    )}`;
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.style.display = "none";
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 30000);
  }

  function captureSnapshot() {
    if (!els.depthCanvas.toBlob) {
      showToast("PNG capture is not supported in this browser.");
      return;
    }
    els.depthCanvas.toBlob((blob) => {
      if (!blob) {
        showToast("The frame could not be captured.");
        return;
      }
      const filename = `depth-field-${timestampForFile()}.png`;
      downloadBlob(blob, filename);
      showToast(`Saved ${filename}`);
    }, "image/png");
  }

  function updateRecordingClock() {
    if (!recorderState.active) return;
    const seconds = Math.floor((performance.now() - recorderState.startedAt) / 1000);
    els.recTime.textContent = `${pad2(Math.floor(seconds / 60))}:${pad2(
      seconds % 60
    )}`;
  }

  function setRecordingUi(active) {
    els.recIndicator.classList.toggle("active", active);
    els.recIndicator.setAttribute("aria-hidden", String(!active));
    els.recordBtnOverlay.classList.toggle("recording", active);
    els.recordBtnSide.classList.toggle("recording", active);
    els.recordBtnOverlay.title = active ? "Stop recording" : "Record video";
    els.recordBtnOverlay.setAttribute("aria-label", active ? "Stop recording" : "Record video");
    setButtonIcon(els.recordBtnOverlay, active ? "square" : "circle");
    setButtonContent(els.recordBtnSide, active ? "square" : "circle-dot", active ? "Stop" : "Record");
  }

  function stopRecording() {
    const recorder = recorderState.recorder;
    if (recorder && recorder.state !== "inactive") {
      try {
        recorder.stop();
      } catch {
        finishRecording();
      }
    }
  }

  function startRecording() {
    if (!window.MediaRecorder || !els.depthCanvas.captureStream) {
      showToast("WebM recording is not supported in this browser.");
      return;
    }

    try {
      const stream = els.depthCanvas.captureStream(getPowerProfile().renderFps);
      const mimeCandidates = [
        "video/webm;codecs=vp9",
        "video/webm;codecs=vp8",
        "video/webm",
      ];
      const mimeType =
        mimeCandidates.find((type) => MediaRecorder.isTypeSupported(type)) || "";
      const options = {
        videoBitsPerSecond: 8_000_000,
      };
      if (mimeType) options.mimeType = mimeType;

      const recorder = new MediaRecorder(stream, options);
      recorderState.active = true;
      recorderState.recorder = recorder;
      recorderState.stream = stream;
      recorderState.chunks = [];
      recorderState.startedAt = performance.now();

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          recorderState.chunks.push(event.data);
        }
      };
      recorder.onerror = () => {
        showToast("Recording stopped because the browser recorder reported an error.");
        stopRecording();
      };
      recorder.onstop = () => finishRecording();

      recorder.start(500);
      els.recTime.textContent = "00:00";
      setRecordingUi(true);
      window.clearInterval(recorderState.timerId);
      recorderState.timerId = window.setInterval(updateRecordingClock, 250);
      showToast("Recording started.");
    } catch (error) {
      if (recorderState.stream) {
        recorderState.stream.getTracks().forEach((track) => track.stop());
      }
      recorderState.active = false;
      recorderState.recorder = null;
      recorderState.stream = null;
      showToast(`Unable to start recording: ${String(error?.message || error)}`);
    }
  }

  function finishRecording() {
    if (!recorderState.active && !recorderState.chunks.length) {
      setRecordingUi(false);
      return;
    }
    const chunks = recorderState.chunks.slice();
    const type = recorderState.recorder?.mimeType || "video/webm";
    const durationSeconds = Math.max(
      0,
      (performance.now() - recorderState.startedAt) / 1000
    );

    window.clearInterval(recorderState.timerId);
    if (recorderState.stream) {
      recorderState.stream.getTracks().forEach((track) => track.stop());
    }
    recorderState.active = false;
    recorderState.recorder = null;
    recorderState.stream = null;
    recorderState.chunks = [];
    recorderState.timerId = 0;
    els.recTime.textContent = "00:00";
    setRecordingUi(false);

    if (chunks.length && durationSeconds >= 0.25) {
      const blob = new Blob(chunks, { type });
      const extension = type.includes("mp4") ? "mp4" : "webm";
      const filename = `depth-field-${timestampForFile()}.${extension}`;
      downloadBlob(blob, filename);
      showToast(
        `Saved ${filename} (${durationSeconds.toFixed(1)}s, ${Math.round(
          blob.size / 1024
        )} KB)`
      );
    } else {
      showToast("Recording was too short to save.");
    }
  }

  function toggleRecording() {
    if (recorderState.active) {
      stopRecording();
    } else {
      startRecording();
    }
  }

  function isFullscreenActive() {
    return document.fullscreenElement === els.monitorFrame || pseudoFullscreen;
  }

  function setPseudoFullscreen(active) {
    if (pseudoFullscreen === active) return;
    pseudoFullscreen = active;
    els.monitorFrame.classList.toggle("is-pseudo-fullscreen", active);
    document.body.classList.toggle("pseudo-fullscreen-active", active);
    updateFullscreenIcon();
  }

  async function toggleFullscreen() {
    if (document.fullscreenElement === els.monitorFrame) {
      try {
        await document.exitFullscreen();
      } catch {
        showToast("Unable to exit fullscreen. Press Escape to return.");
      }
      return;
    }
    if (pseudoFullscreen) {
      setPseudoFullscreen(false);
      return;
    }

    if (
      els.monitorFrame.requestFullscreen &&
      document.fullscreenEnabled !== false
    ) {
      try {
        await els.monitorFrame.requestFullscreen();
        return;
      } catch {
        // iPhone browsers and embedded webviews can prefer an in-page fullscreen surface.
      }
    }
    setPseudoFullscreen(true);
  }

  function setFullscreenBarsHidden(hidden) {
    const nextHidden = Boolean(hidden && isFullscreenActive());
    if (fullscreenBarsHidden === nextHidden) return;

    fullscreenBarsHidden = nextHidden;
    els.monitorFrame.classList.toggle("fullscreen-bars-hidden", nextHidden);
    els.monitorFrame.dataset.fullscreenBars = nextHidden ? "hidden" : "visible";

    for (const bar of [els.monitorHead, els.transportBar]) {
      bar.inert = nextHidden;
      bar.setAttribute("aria-hidden", String(nextHidden));
    }

    queueCanvasResolutionSync();
    requestRender();
  }

  function isInteractiveControlEvent(event) {
    const interactiveSelector =
      "button, a, input, select, textarea, label, [role='button'], [contenteditable='true']";
    return event
      .composedPath()
      .some(
        (node) =>
          node instanceof Element && node.matches(interactiveSelector)
      );
  }

  function handleFullscreenPointerDown(event) {
    fullscreenPointerGesture = null;
    if (!isFullscreenActive() || event.isPrimary === false) return;
    if (event.pointerType === "mouse" && event.button !== 0) return;
    if (isInteractiveControlEvent(event)) return;

    fullscreenPointerGesture = {
      pointerId: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      startedAt: performance.now(),
    };
  }

  function handleFullscreenPointerUp(event) {
    const gesture = fullscreenPointerGesture;
    if (!gesture || gesture.pointerId !== event.pointerId) return;
    fullscreenPointerGesture = null;
    lastFullscreenPointerUpAt = performance.now();

    if (!isFullscreenActive() || isInteractiveControlEvent(event)) return;

    const distance = Math.hypot(
      event.clientX - gesture.x,
      event.clientY - gesture.y
    );
    const duration = performance.now() - gesture.startedAt;
    if (distance > 12 || duration > 650) return;

    setFullscreenBarsHidden(!fullscreenBarsHidden);
  }

  function cancelFullscreenPointerGesture(event) {
    if (
      event &&
      fullscreenPointerGesture &&
      event.pointerId !== fullscreenPointerGesture.pointerId
    ) {
      return;
    }
    fullscreenPointerGesture = null;
  }

  function toggleFullscreenBars(event) {
    if (!isFullscreenActive()) return;
    if (
      event.type === "click" &&
      performance.now() - lastFullscreenPointerUpAt < 700
    ) {
      return;
    }
    if (isInteractiveControlEvent(event)) return;
    setFullscreenBarsHidden(!fullscreenBarsHidden);
  }

  function updateFullscreenFitUi() {
    const fill = fullscreenFitMode === "fill";
    const label = fill ? "Show complete frame" : "Fill screen";
    els.monitorFrame.classList.toggle("fullscreen-fill", fill);
    els.monitorFrame.dataset.fullscreenFit = fullscreenFitMode;
    els.fitModeBtn.title = label;
    els.fitModeBtn.setAttribute("aria-label", label);
    els.fitModeBtn.setAttribute("aria-pressed", String(fill));
    setButtonIcon(els.fitModeBtn, fill ? "scan" : "maximize-2");
  }

  function setFullscreenFitMode(mode, notify = true) {
    if (mode !== "fill" && mode !== "contain") return;
    fullscreenFitMode = mode;
    try {
      window.localStorage.setItem(FULLSCREEN_FIT_STORAGE_KEY, mode);
    } catch {
      // The selected fit mode still applies for this session.
    }
    updateFullscreenFitUi();
    queueCanvasResolutionSync();
    requestRender();
    if (notify) {
      showToast(
        mode === "fill"
          ? "Fullscreen · fill screen"
          : "Fullscreen · complete frame"
      );
    }
  }

  function toggleFullscreenFitMode() {
    setFullscreenFitMode(fullscreenFitMode === "fill" ? "contain" : "fill");
  }

  function updateFullscreenIcon() {
    const active = isFullscreenActive();
    if (!active) {
      cancelFullscreenPointerGesture();
      setFullscreenBarsHidden(false);
    }
    els.fullscreenBtn.title = active ? "Exit fullscreen" : "Fullscreen";
    els.fullscreenBtn.setAttribute(
      "aria-label",
      active ? "Exit fullscreen" : "Toggle fullscreen"
    );
    setButtonIcon(els.fullscreenBtn, active ? "minimize-2" : "maximize-2");
    updateFullscreenFitUi();
    queueCanvasResolutionSync();
    requestRender();
  }

  function handleVisibilityChange() {
    if (document.hidden) {
      if (camera.phase === "active" && sourceMode === "camera") {
        try {
          els.cameraVideo.pause();
        } catch {
          // The stream may have ended while the page was hidden.
        }
      }
      resetFpsWindow();
      return;
    }

    lastTickAt = performance.now();
    lastRenderAt = -Infinity;
    if (camera.phase === "active" && sourceMode === "camera") {
      els.cameraVideo.play().catch(() => {
        // The next tick retries naturally if the browser suspended playback.
      });
    }
    resetFpsWindow();
    requestRender();
  }

  function tick(now) {
    window.requestAnimationFrame(tick);

    if (document.hidden || (paused && !needsRender)) {
      lastTickAt = now;
      return;
    }

    const deltaSeconds = Math.min(0.1, Math.max(0, (now - lastTickAt) / 1000));
    lastTickAt = now;

    if (!paused) {
      if (sourceMode === "demo") {
        demoElapsed = (demoElapsed + deltaSeconds) % DEMO_DURATION;
        demoNeedsGenerate = true;
      } else if (sourceMode === "camera") {
        if (camera.phase === "active") {
          cameraElapsed += deltaSeconds;
        }
      } else if (kinect.streaming) {
        kinectElapsed += deltaSeconds;
        if (
          !paused &&
          kinect.frameReady &&
          !kinect.signalTimedOut &&
          now - kinect.lastFrameArrivalAt > 2500
        ) {
          kinect.signalTimedOut = true;
          kinect.frameReady = false;
          kinect.imageJob += 1;
          kinect.imageBusy = false;
          resetFpsWindow();
          setStatus("connecting", "SIGNAL STALE");
          setConnection("connecting", "NO RECENT FRAMES", getEndpointLabel());
          els.signalNote.textContent =
            "No frames received for 2.5 seconds. Check the Azure Kinect feed and cable.";
          updateTransportLabels();
          needsRender = true;
        }
      }
    }

    const renderInterval = 1000 / getPowerProfile().renderFps;
    if (now - lastRenderAt < renderInterval - 0.5) return;

    const startTime = performance.now();
    let renderedLiveFrame = false;

    if (sourceMode === "camera") {
      if (camera.phase === "active") {
        if (!paused) {
          if (updateCameraDepthBuffer(cameraElapsed, now)) {
            renderField(deltaSeconds, now);
            renderedLiveFrame = true;
          } else {
            renderStandby(now);
          }
        } else if (needsRender) {
          renderField(0, now);
        }
      } else if (!paused || needsRender) {
        renderStandby(now);
      }
    } else if (sourceMode === "demo") {
      if (!paused && demoNeedsGenerate) {
        generateDemoDepth(demoElapsed);
        demoNeedsGenerate = false;
        renderField(deltaSeconds, now);
        renderedLiveFrame = true;
      } else if (needsRender) {
        if (demoNeedsGenerate) {
          generateDemoDepth(demoElapsed);
          demoNeedsGenerate = false;
        }
        renderField(0, now);
      }
    } else if (kinect.streaming && kinect.frameReady) {
      if (!paused && needsRender) {
        renderField(deltaSeconds, now);
        needsRender = false;
        renderedLiveFrame = true;
      } else if (paused && needsRender) {
        renderField(0, now);
      }
    } else if (!paused || needsRender) {
      renderStandby(now);
    }

    needsRender = false;
    lastRenderAt = now;
    updateTransport();

    if (renderedLiveFrame) {
      updateRuntimeMetrics(now, performance.now() - startTime);
    }
  }

  function bindEvents() {
    els.sourceSegmented.addEventListener("click", (event) => {
      const button = event.target.closest("button[data-source]");
      if (button) setSourceMode(button.dataset.source);
    });

    els.powerSegmented.addEventListener("click", (event) => {
      const button = event.target.closest("button[data-power]");
      if (button) setPowerProfile(button.dataset.power);
    });

    els.connectBtn.addEventListener("click", () => {
      if (kinect.phase === "connecting") {
        disconnectKinect(false);
        showToast("Connection attempt cancelled.");
      } else if (kinect.connected) {
        disconnectKinect(true);
      } else {
        connectKinectron();
      }
    });

    els.streamBtn.addEventListener("click", () => {
      if (kinect.streaming) {
        stopKinectStream();
      } else {
        startKinectStream();
      }
    });

    els.streamSelect.addEventListener("change", restartKinectStreamForSelection);

    els.cameraActionBtn.addEventListener("click", () => {
      if (camera.phase === "active" || camera.phase === "starting") {
        stopCamera(true);
      } else {
        startCamera();
      }
    });

    els.cameraSelect.addEventListener("change", () => {
      if (sourceMode === "camera") startCamera();
    });

    const updateEndpointPreview = () => {
      if (kinect.phase === "idle" || kinect.phase === "error") {
        setConnection(els.connectionLine.dataset.state, els.connText.textContent, getEndpointLabel());
      }
    };
    els.hostInput.addEventListener("input", updateEndpointPreview);
    els.portInput.addEventListener("input", updateEndpointPreview);

    els.densityRange.addEventListener("input", () => {
      density = Number(els.densityRange.value);
      syncFieldOutputs();
      requestRender();
    });
    els.contrastRange.addEventListener("input", () => {
      gain = Number(els.contrastRange.value);
      syncFieldOutputs();
      requestRender();
    });
    els.dotRange.addEventListener("input", () => {
      dotWeight = Number(els.dotRange.value);
      syncFieldOutputs();
      requestRender();
    });

    els.invertToggle.addEventListener("change", () => {
      invertDepth = els.invertToggle.checked;
      requestRender();
    });
    els.gridToggle.addEventListener("change", () => {
      showGrid = els.gridToggle.checked;
      requestRender();
    });
    els.trailToggle.addEventListener("change", () => {
      showTrail = els.trailToggle.checked;
      if (!showTrail) trailBuffer.fill(0);
      requestRender();
    });
    els.driftToggle.addEventListener("change", () => {
      showDrift = els.driftToggle.checked;
      demoNeedsGenerate = true;
      requestRender();
    });

    els.swatches.forEach((button) => {
      button.addEventListener("click", () => activatePalette(button.dataset.palette));
    });

    els.resetFieldBtn.addEventListener("click", resetFieldOptions);
    els.onScreenTools.addEventListener("click", (event) =>
      event.stopPropagation()
    );
    els.playPauseBtn.addEventListener("click", (event) =>
      event.stopPropagation()
    );
    els.playPauseBtn.addEventListener("click", togglePlayback);
    els.snapshotBtnOverlay.addEventListener("click", captureSnapshot);
    els.snapshotBtnSide.addEventListener("click", captureSnapshot);
    els.recordBtnOverlay.addEventListener("click", toggleRecording);
    els.recordBtnSide.addEventListener("click", toggleRecording);
    els.fitModeBtn.addEventListener("click", toggleFullscreenFitMode);
    els.fullscreenBtn.addEventListener("click", toggleFullscreen);
    els.monitorFrame.addEventListener(
      "pointerdown",
      handleFullscreenPointerDown
    );
    els.monitorFrame.addEventListener("pointerup", handleFullscreenPointerUp);
    els.monitorFrame.addEventListener(
      "pointercancel",
      cancelFullscreenPointerGesture
    );
    els.monitorFrame.addEventListener("click", toggleFullscreenBars);
    document.addEventListener("fullscreenchange", updateFullscreenIcon);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && pseudoFullscreen) {
        setPseudoFullscreen(false);
      }
    });

    window.addEventListener("beforeunload", () => {
      if (recorderState.active && recorderState.recorder) {
        try {
          recorderState.recorder.stop();
        } catch {
          // The document is unloading; no further cleanup is required.
        }
      }
      const client = kinect.client;
      const wasStreaming = kinect.streaming;
      kinect.generation += 1;
      kinect.client = null;
      closeClientQuietly(client, wasStreaming);
      camera.generation += 1;
      releaseCameraResources();
    });
  }

  function init() {
    if (!ctx) {
      throw new Error("2D canvas rendering is not available in this browser.");
    }
    if (window.lucide?.createIcons) window.lucide.createIcons();
    buildPalette(paletteName);
    buildBackdrop(paletteName);
    syncPowerUi();
    initCanvasResolutionObserver();
    syncFieldOutputs();
    updateEngineUi();
    updateCameraActionButton();
    bindEvents();
    setSourceMode("camera");
    updateFullscreenIcon();
    updatePauseUi();
    updateTransportLabels();
    updateTransport();
    window.requestAnimationFrame(tick);
  }

  init();
})();
