# WWBIM Scope

> 🌐 **在线即刻体验 / Live Web App (GitHub Pages)**: [https://wwbim.github.io/BIM-Scope/](https://wwbim.github.io/BIM-Scope/)  
> 推荐安装为 PWA 离线应用，界面更简洁，无需联网即可使用。  
> Recommended to install as a PWA for a cleaner window and full offline use.  
> 📦 **单文件直接访问 / Direct Single-File Access**: [https://wwbim.github.io/BIM-Scope/WWBIMScope.html](https://wwbim.github.io/BIM-Scope/WWBIMScope.html)

> **纯前端、离线单文件 Web BIM 与三维工程查看器**  
> **A Client-Side, Offline Standalone Web BIM & 3D Engineering Viewer**  
> 基于 Three.js 构建 • 无后端依赖 • 单文件便携分发  
> Built with Three.js • No Backend Required • Single-File Distribution

---

## 主要功能 / Key Features

### 1. 多格式支持与场景加载 / Multi-Format Support & Scene Loading
- **BIM 与通用三维格式**：支持 IFC（`2x3` / `4` / `4.3` 流式解析、属性集与空间结构）、glTF / GLB、FBX、COLLADA（`.dae`）、Wavefront OBJ（`.obj` / `.mtl`），并内置程序化演示模型。  
  **BIM & General 3D Formats**: Supports IFC (`2x3` / `4` / `4.3` streaming parsing, property sets, and spatial hierarchy), glTF / GLB, FBX, COLLADA (`.dae`), Wavefront OBJ (`.obj` / `.mtl`), plus a built-in procedural demo model.
- **点云与实景三维**：支持 Potree 八叉树点云（1M / 2M / 5M / 10M 四档预算）、OGC 3D Tiles（`tileset.json` / `.b3dm` / 内嵌 Draco）与 Bentley ContextCapture 3MX（离线 OpenCTM 动态 LOD 流式加载）。  
  **Point Clouds & Reality Meshes**: Supports Potree octree point clouds (1M / 2M / 5M / 10M budget tiers), OGC 3D Tiles (`tileset.json` / `.b3dm` / embedded Draco), and Bentley ContextCapture 3MX (offline OpenCTM dynamic LOD streaming).
- **KML / KMZ、GeoJSON、LandXML、Shapefile 与 CAD DXF**：支持离线解析 KML / KMZ（多级 Folder 树）、GeoJSON、LandXML（TIN 地形曲面、含缓和曲线与竖曲线的路线、三维管网与测量点）、Shapefile（`.zip` 与散文件 `.shp`+`.dbf`+`.prj`）— 均限定新加坡 SVY21 范围（含外扩 1 km 缓冲）并支持 SHD 高程修正与 `ΔRL` 微调；以及无地理范围限制的 ASCII DXF（图层、块嵌套、自适应平滑圆弧、文字图集标注、`Z-Up`/`Y-Up` 与单位缩放）；含矢量线条的文件均提供 GPU 等比 `Lineweight` 线宽倍率滑块（`1× \~ 8×`）。  
  **KML / KMZ, GeoJSON, LandXML, Shapefile & CAD DXF**: Offline parsing for KML / KMZ (nested Folder tree), GeoJSON, LandXML (TIN surfaces, alignments with spirals & vertical profiles, 3D pipe networks & CgPoints), and Shapefile (`.zip` and loose `.shp`+`.dbf`+`.prj`) — all validated to Singapore SVY21 bounds (+1 km buffer) with SHD Correction and `ΔRL` offset; plus unrestricted ASCII DXF (layers, nested blocks, adaptive smooth arcs, text atlas labels, `Z-Up`/`Y-Up`, and unit scaling); vector files with lines include a GPU proportional `Lineweight` slider (`1× \~ 8×`).
- **在线地图与 3D Tiles（WWBIM Scope 专属）**：支持在无模型时直接打开新加坡 **2D 地图**（默认免费免 Key 的 **OneMap**，可按需叠加 **Google 2D 地图** 卫星/混合/路网），以及基于 SVY21 锚点叠加 **Google Earth 3D Tiles**（支持云端代理口令或自带密钥 BYOK）与 **Cesium ion**，提供 `500 m \~ 3 km` / `全岛` AOI、SHD 高程修正与本地 `localStorage` 会话复用。  
  **Online Maps & 3D Tiles (WWBIM Scope Exclusive)**: Opens Singapore **2D Maps** directly without a model (**OneMap** free & keyless by default, optionally stacked with **Google 2D Maps** Satellite/Hybrid/Roadmap), and overlays **Google Earth 3D Tiles** (Cloud Proxy passcode or Bring Your Own Key (BYOK)) and **Cesium ion** onto active SVY21 anchors with `500 m \~ 3 km` / `All SG` AOI, SHD Correction, and local `localStorage` session reuse.
- **灵活加载与坐标对齐**：支持上下双区拖拽（新场景 / 追加合模）、本地文件夹直选与子目录贴图自动匹配；支持加载后实时调整 `Y-Up` / `Z-Up` 轴向与单位缩放、SVY21（`EPSG:3414`）坐标对齐及 SHD 高程修正。  
  **Flexible Loading & Coordinate Alignment**: Supports split drag-and-drop (New Scene / Append), local folder picking with automatic subfolder texture matching, post-load `Y-Up` / `Z-Up` axis & scale tuning, SVY21 (`EPSG:3414`) alignment, and SHD Correction.
- **大模型解析与渲染性能**：针对超大型 IFC 与多模型合模场景深度优化，集成线性 STEP 索引、按需属性集加载、4 阶段真实进度条、Web Worker 后台轮廓线提取与旋转 LOD、迭代式 CSG 洞口批处理、SVY21 相对中心（RTC）高精度批渲染，以及基于高斯散度的闭合实体单面剔除。在独显工作站/桌面级显卡环境下，实测同时加载多个 IFC 模型（总计约 600 MB、2,000 万三角面、2,300 万顶点）并叠加 Google 3D Tiles 与 3MX 倾斜摄影仍可保持约 30 FPS 流畅交互（实际帧率取决于设备 GPU 与浏览器硬件加速，核显办公笔记本将相应降低）。  
  **Large-Model Parsing & Rendering Performance**: Engineered for massive IFC and federated multi-model scenes with linear STEP indexing, lazy property sets, 4-stage wall-clock progress, Web Worker background architectural edge extraction with orbit LOD, iterative CSG opening batching, SVY21 Relative-To-Center (RTC) high-precision batch rendering, and Gauss-verified closed-solid backface culling. Reference benchmark on a discrete-GPU desktop/workstation: simultaneously loading multiple IFC models (\~600 MB total, \~20M triangles, \~23M vertices) alongside Google 3D Tiles and 3MX photogrammetry runs smoothly at \~30 FPS (actual frame rate depends on GPU hardware and browser acceleration; integrated-graphics office laptops will see lower frame rates).

### 2. 三维导航、视口与响应式界面 / Viewport, Navigation & Responsive UI
- **相机漫游、俯视锁定与全岛视距**：支持表面枢轴环绕、原地环视、滚轮近距穿墙、双击构件聚焦/穿透、26 视角 3D 罗盘、正交/透视切换、50 步视图历史撤销/重做、**Plan 俯视锁定**（正交无倾斜，仅绕竖轴旋转）、五档 `1 \~ 100 km` 可视距离滑块（含高空动态 `near` 防闪烁）及 `1 km` 自动淡出的视口参考网格。  
  **Camera Navigation, Plan Lock & Island-Scale Range**: Surface-pivot orbiting, look-around, close-range wheel pass-through, double-click focus/pass-through, 26-orientation 3D compass, Ortho/Persp toggle, 50-step view undo/redo, **Plan View Lock** (tilt-locked Ortho planar yaw rotation), 5-step `1 \~ 100 km` visible distance slider with adaptive `near` clip, and a viewport grid that fades out beyond `1 km`.
- **多指触屏与自适应界面**：支持单指旋转/框选、双指平移捏合、三指环视与长按右键菜单；全局偏好统一收敛至 `Tools → 设置`；顶栏随宽度 4 级渐进收起（超窄时快速视图下浮入视口），左右面板在 50% 视口阈值平滑压缩并自动收放；平板端采用浮层侧栏，手机端（≤640 px）采用底部四键导航与上弹抽屉；状态提示位于视口底部中央上浮淡出。  
  **Multi-Touch & Adaptive Interface**: Supports 1-finger orbit/box-select, 2-finger pan/pinch, 3-finger look-around, and long-press context menu; global preferences live in `Tools → Settings`; the topbar compacts progressively in 4 stages (floating Quick Views into the viewport when narrow) and sidebars smoothly narrow and auto-collapse/restore at the 50% viewport threshold; tablet uses overlay drawers and phone (≤640 px) uses a 4-tab bottom bar with draggable sheets; status toasts float cleanly at bottom center.
- **结构树与检查器**：左侧按结构、多级文件夹/图层、楼层与类别浏览及批量显隐；右侧检查器查看属性集、调整透明度与矢量线宽；支持中英双语与深浅主题切换。  
  **Hierarchy Tree & Inspector**: Browse and toggle visibility by structure, nested folders/layers, level, or category on the left; inspect properties, opacity, and vector lineweight on the right, with bilingual EN/ZH and Dark/Light theme support.

### 3. 构件选择与快捷键 / Element Selection & Shortcuts
- **CAD 双向框选与多选**：向右拖拽为窗口选（全包含），向左拖拽为交叉选（相交即选）；支持 `Ctrl` 加选/反选、`Shift` 减选及多选批量操作。  
  **CAD Box Selection & Multi-Select**: Drag right for Window selection (fully enclosed) and left for Crossing selection (intersecting or enclosed), with `Ctrl` add/toggle, `Shift` subtract, and batch inspector actions.
- **可选穿透循环选择**：开启检查器「穿透选择」开关后，可在原地连续点击逐层切换遮挡构件。  
  **Optional Cycle Selection**: When enabled in the Inspector, repeated clicks at the same spot cycle through occluded elements along the sightline.
- **双模式快捷键**：提供标准单键与 Revit 风格双字母两套方案，附带按键提示胶囊与全屏速查表（`?`）。  
  **Dual Shortcut Schemes**: Offers both standard single-key and Revit-style two-letter presets, with an on-screen key capsule and `?` cheatsheet overlay.

### 4. 剖切与空间测量 / Sectioning & 3D Measurement
- **剖切面与 6 轴剖切盒**：支持 5° 旋转吸附、被切区域线框显示与断面封口；右键菜单支持将剖切盒/剖切面定位至所选区域。  
  **Section Plane & 6-Axis Section Box**: Supports 5° rotation snapping, cut-away wireframe mode, and real-time section capping, plus right-click placement around selected elements.
- **五类空间测量**：支持单点坐标、两点距离（含 $\Delta X / \Delta Y / \Delta Z$）、三点空间与投影角度、圆弧/球面半径，以及多点折线与闭合面积（含自交检测）。  
  **Five 3D Measurement Modes**: Single-point coordinates, two-point distance (with $\Delta X / \Delta Y / \Delta Z$), three-point spatial & projected angles, arc/sphere radius, and multi-point polyline & closed area (with self-intersection checks).
- **智能对象捕捉**：在启用测量工具时自动激活，支持端点、中点、圆心与边线上最近点捕捉，其余时间保持待机以免干扰浏览。  
  **Context-Aware Snapping**: Activates automatically during measurement tools (Endpoint, Midpoint, Center, and Nearest on Edge) and stays in standby during normal navigation.

### 5. 模型对比、日照与动画 / Model Comparison, Solar & Animation
- **同格式模型对比**：基于 `GlobalId` 与几何特征识别未变、新增、删除与修改构件，点击发生几何或位置变化的构件可叠加显示旧版半透明轮廓。  
  **Homogeneous Model Comparison**: Compares revisions by `GlobalId` and geometry to highlight unchanged, added, deleted, and modified elements, with a translucent pre-revision overlay for shifted/reshaped parts.
- **日照与动画播放**：支持 24 小时太阳光照与阴影模拟，以及 DAE / FBX / GLTF 模型的悬浮动画播放控制条。  
  **Solar Study & Animation Player**: 24-hour solar azimuth/elevation shadow simulation and a floating playback bar for DAE, FBX, and GLTF animations.

### 6. 纯离线运行与 PWA 安装 / Offline Execution & PWA Support
- **单文件便携分发**：所有脚本、样式与解码器均内嵌于单一 `.html` 文件，无需后端服务即可本地打开，模型数据保留在浏览器内存中。  
  **Single-File Portable Distribution**: Embeds all scripts, styles, and decoders into one standalone `.html` file that runs locally without a server, keeping model data in browser memory.
- **PWA 独立应用**：配备 Web App Manifest 与 Service Worker，支持安装为离线桌面应用窗口。  
  **PWA Support**: Includes Web App Manifest and Service Worker for standalone offline desktop installation.

---

## 快速开始 / Quick Start

### 直接使用 / Direct Usage
双击打开 `WWBIMScope.html` 或 `index.html` 即可在现代浏览器（Chrome、Edge、Firefox、Safari）中本地离线运行。  
Double-click `WWBIMScope.html` or `index.html` in any modern browser (Chrome, Edge, Firefox, Safari) to run offline.

---

## 版权与许可 / Copyright & License

**WWBIM Scope** 版权归 `WWBIM` 所有，保留所有权利（`Copyright (c) WWBIM. All rights reserved.`）。本程序以编译后的独立单文件 HTML 形式免费提供使用；内部开发工程、构建脚本与工具链不对外公开发布。  
**WWBIM Scope** is proprietary software (`Copyright (c) WWBIM. All rights reserved.`). The compiled standalone HTML distribution is provided free for end-user viewing; the internal development project, build scripts, and tooling are kept private.

本打包产物内嵌使用了以下开源组件（完整版权声明与许可条款亦随单文件 HTML 一并内嵌）：  
This standalone distribution bundles the following open-source libraries (with full copyright & license notices embedded in the compiled HTML):
- **Three.js (r128)** & Three.js Loaders/Controls — MIT License (`Copyright 2010-2021 Three.js Authors`)
- **fflate** — MIT License (`Copyright (c) 2020 Arjun Barrett`)
- **Potree / potree-core** — BSD 2-Clause License (`Copyright (c) 2011-2020, Markus Schütz`)
- **Google Draco** — Apache License 2.0 (`Copyright 2017 The Draco Authors`)
