# Depth / Field — 实时摄像头深度点阵

基于 [kinectron/kinectron](https://github.com/kinectron/kinectron) 的实时深度影像界面。默认直接打开本机摄像头，在本机运行 Depth Anything V2 Small 单目深度模型，再把预测深度实时渲染成蓝白点阵；有 Azure Kinect 时仍可切换到 Kinectron 模式。

![Depth / Field 界面与点阵深度画面](./preview.png)

> `preview.png` 是 `Demo` 程序化场景的实际导出画面。`Camera` 模式会显示当前摄像头实时生成的点阵深度。

## 立即使用

在线体验：[https://lforestmaple.github.io/sdyx/](https://lforestmaple.github.io/sdyx/)

打开网页后允许摄像头权限即可。页面默认来源是 `Camera`：

1. 首次打开时浏览器会询问摄像头权限，选择允许。
2. 状态显示 `CAMERA LIVE · AI` 后，画面就是摄像头实时 AI 深度点阵。
3. 可在 `CAMERA DEVICE` 切换摄像头，或用 `Stop camera` / `Open camera` 释放和重启摄像头。
4. 如需在本机运行，可在成品目录执行：

```bash
cd kinectron-depth-studio
python3 -m http.server 4173 --bind 127.0.0.1
```

然后打开 [http://127.0.0.1:4173/](http://127.0.0.1:4173/)。摄像头功能需要 HTTPS 或本机地址；直接双击 `index.html`（`file://`）时，浏览器会阻止模块 Worker 和摄像头权限，页面只能使用亮度与细节生成快速预览，不能运行真正的 AI 深度推理。

## 实时深度原理

`Camera` 模式的处理链路：

```text
本机摄像头 → 镜像裁切为 16:9 → 224×126 采样
→ Depth Anything V2 Small（本地 ONNX 推理）
→ 分位归一化与远近层次压缩 → 时间平滑 → 蓝白点阵渲染
```

- 推理和模型文件全部在浏览器本地运行，摄像头画面不会上传到服务器。
- 深度引擎按 `WebGPU FP16 → WebGPU Q4F16 → WASM Q8` 顺序尝试。
- 模型加载完成前先用快速预览保持画面流动；模型不可用时自动退回本地亮度/细节预览。
- 这台 MacBook Pro 实测：优化前约 14–18 次 AI 推理/秒、27–30 次点阵渲染/秒；加入功率档位后，`Balanced` 约 7–8 次 AI 推理/秒、22–24 次渲染/秒，`Eco` 约 5 次 AI 推理/秒、20 次渲染/秒，`Smooth` 约 9–12 次 AI 推理/秒、29–30 次渲染/秒。其他设备取决于 GPU 与浏览器支持。
- Q4F16 实测约 9 fps，WASM Q8 实测约 1.1 fps，只作为兼容回退。

这是单目相对深度：能表现人物、遮挡和空间层次，但不是激光测距，数值不代表真实米数。

## 降温与全屏适配

- `Eco / Balanced / Smooth` 三档功率：触屏手机默认 `Eco`，桌面默认 `Balanced`；切换结果会保存在本机。
- AI 推理按档位限频且始终只保留一个在途任务；两次推理结果之间做时间插值，运动不会因降频变成明显卡顿。
- 光晕模糊按 10 / 12 / 15 fps 更新，画布中间合成沿用最近一帧；Canvas 后备分辨率按实际显示尺寸和最高 2× DPR 动态计算，手机端像素工作量约为原来的四分之一到一半。
- 摄像头采集改为 960×540、24 fps 理想值；暂停后停止推理与重绘，切到后台时暂停摄像头画面和渲染，返回时自动恢复。
- 全屏使用原生 Fullscreen API；不支持元素全屏的 iPhone 浏览器和内置 WebView 自动使用同等的页内全屏层。
- iPad、平板与桌面大屏全屏默认铺满视口，画面按 `cover` 居中裁切少量边缘，上下不再出现黑边；全屏工具栏可一键切换为完整画面。
- 手机默认使用完整画面模式，按当前可用区域实时计算最大的 16:9 居中矩形；窄屏、刘海安全区、动态地址栏、横竖屏切换和窗口缩放都会重新适配，保证整幅画面完整可见。
- 全屏右上工具栏的适配按钮可在“铺满屏幕”和“完整画面”之间切换，选择会保存在本机。
- 全屏时轻点画面或上下栏的空白处，会同时隐藏顶部状态栏和底部进度条，让画面占满整个视口；再次轻点即可恢复，工具按钮与播放键不会误触该切换。

## 三种来源

- `Camera`（默认）：本机摄像头 + 本地单目深度模型。
- `Demo`：原创程序化深度场景，用于无摄像头时预览、调色和录制测试。
- `Kinectron`：通过 Kinectron `kinectron-client 1.0.1` 接入真实 Azure Kinect 的 `Depth`、`Raw depth` 或 `RGBD alpha` 数据流。

## 接入 Azure Kinect

Kinectron 1.x 的原生采集端需要 Windows 10/11、Azure Kinect、USB 3.0、Azure Kinect SDK 与 Visual Studio C++ Build Tools。在 Windows 上启动官方采集端：

```bash
git clone https://github.com/kinectron/kinectron.git
cd kinectron
npm install
npm run start:app
```

点击 `Open Kinect` 后，在本页面选择 `Kinectron`：

1. 填写服务端地址，默认 `127.0.0.1:9001`；跨电脑时填写 Windows 主机在局域网中的 IP。
2. 选择 `Depth`、`Raw depth` 或 `RGBD alpha`。
3. 点击 `Connect`，连接成功后点击 `Start`。

真实 Azure Kinect 输出的是物理深度数据；只有在 `Kinectron` 模式下才使用这类测距深度。

## 功能

- 打开页面自动请求并启动摄像头，实时输出 AI 深度点阵
- 摄像头设备选择、模型加载进度、引擎状态、暂停/恢复、停止与重试
- 点阵密度、深度增益、点大小、反相、网格线、荧光残影、深度漂移
- Ice / Amber / Mono / B&W 四套深度映射，其中 B&W 为纯黑白灰单色效果
- Kinectron 的 Depth、Raw depth、RGBD alpha 数据流与断线恢复
- 三档冷却功率、离屏暂停、时间插值降温与自适应 Canvas 分辨率
- PNG 截图、当前渲染帧率 WebM 本地录制、任意手机尺寸等比全屏与移动端布局

## 已验证

- MacBook Pro 实机摄像头：960×540 输入，`CAMERA LIVE · AI`，Depth Anything V2 Small + WebGPU FP16；`Balanced` 实测约 23 fps 渲染、7–8 fps AI 推理，`Eco` 实测 20 fps 渲染、5 fps AI 推理，`Smooth` 实测约 29 fps 渲染、9 fps AI 推理，控制台无报错或警告。
- 暂停/恢复、停止/重开摄像头、`Camera → Demo → Camera` 来源切换。
- 手机完整画面矩阵：`280×653`、`320×480`、`320×568`、`360×640`、`375×667`、`390×844`、`412×915`、`430×932`、`568×320`、`844×390`、`932×430`；所有尺寸画布均保持 `16:9`、完整落在视口内、工具栏位于画面内且无横向溢出。
- iPad 横屏 `1366×1024`（4:3）：默认铺满模式画布覆盖整个全屏视口，上下无黑边；切换完整画面后可恢复 16:9 居中显示，选择会被记忆。
- 全屏轻点收起/恢复：在 iPad 横屏、手机竖屏与横屏、`568×320` 矮屏下验证上下栏同步隐藏、画面占满视口、再次轻点恢复，以及工具按钮和播放键不会误触；退出全屏后状态自动重置。
- 原生全屏与不支持原生全屏时的页内全屏回退均已验证；各尺寸使用浏览器视口与伪全屏容器测试。
- Kinectron 本地模拟服务：验证 `startDepth`、`startRawDepth`、`startRGBD`、`setKinectType("azure")`、`stopAll`、`close` 与不可达错误恢复。
- 当前环境没有实体 Azure Kinect，因此物理传感器出图未在本机验证。

## 文件

- `index.html`、`styles.css`、`app.js`：界面、摄像头采集、深度渲染、录制与 Kinectron 连接
- `camera-depth-worker.js`：本地深度模型加载、推理与回退后端
- `models/depth-anything-v2-small/`：本地 Depth Anything V2 Small ONNX 权重与配置
- `vendor/transformers/`：Transformers.js `3.7.5` 与 ONNX Runtime WebGPU/WASM 文件
- `vendor/kinectron.umd.js`：Kinectron 官方客户端 UMD 构建
- `vendor/lucide.min.js`：Lucide 图标
- `preview.png`：Demo 场景实际导出的 1120×630 点阵画面

## 许可

- Depth Anything V2 Small：Apache-2.0
- Transformers.js：Apache-2.0
- ONNX Runtime：MIT
- Kinectron 客户端：遵循上游 [kinectron/kinectron](https://github.com/kinectron/kinectron) 仓库许可
