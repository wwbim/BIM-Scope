# 变更记录 / Changelog

本文档记录 BIMScope 从项目创建至今的所有正式版本演进与主要改动记录。  
This document records all formal version iterations and major changes of BIMScope since project initiation.

> **版本号命名规则 / Versioning Convention**:  
> - 主版本号自 Fluent 2 与亚克力毛玻璃界面重构及按需渲染架构升级起正式升格为 `v3`（此前为 `v2` / `v1`）；  
> - 对外发布版本号格式为 `v<Major>.<YYMMDD>`，小数点后 6 位数字对应发布的年月日（如 `v3.261227`）。  
> - Major version formally upgraded to `v3` starting from the Fluent 2 & Acrylic glass UI overhaul and on-demand rendering architecture (previously `v2` / `v1`);  
> - Public release version follows `v<Major>.<YYMMDD>`, where the 6-digit date stamp represents Year, Month, Day (e.g. `v3.261227`).

---

## [v3.270102] - 2027-01-02

### 手动模型配准与空间变换系统、作用域 3D 捕捉及太阳读数卡片配色修复 / Manual Model Registration & Spatial Transform, Scoped 3D Snapping & Solar Readout Card Fix
- **手动模型配准与空间变换系统（`model_transform.js` / `03_snap_engine.js` / `09_app_camera_nav.js` / `11_app_ui_render.js` / `point_cloud_manager.js` / `tiles3d_manager.js` / `07_app_tree_inspector.js` / `05_overlays.css` / `04_components.css` / `i18n.js`）**:
  1. 统一适配 BIM/3D 模型、点云（Potree/COPC）与 3D Tiles/3MX；Inspector「空间配准与变换」卡片提供基准点世界坐标（`X / Y / RL`，支持 `Alt+C` 剪贴板坐标解析粘贴）与欧拉角旋转（`Rx / Ry / Rz`），内置 50 步撤销/重做与一键重置初始位姿。
  2. **数值拖动实时预览（Scrubbing Live Preview）**：在 `.num-scrub-wrap.is-scrubbing` 拖动数值时零漂移实时预览模型平移/旋转，未开启 Gizmo 时临时显示黄色基准点十字标并实时跟随，松手提交时仅压入 1 条撤销记录，按 `Esc`/右键取消则精确回滚零新增撤销；键盘手动输入仍保持回车/失焦后生效。
  3. **自定义基准点拾取（`pickBase`）、3D 移动/旋转 Gizmo 与两点定向旋转（`rotate2pt`）**：支持水平 Z 轴锁定 / 3D 自由旋转；修复静止相机下 `applyPose()` 移动时基准点与 Gizmo 未即时跟随的问题；为 `BimSnapEngine.resolveSnap` / `isPointOccluded` 及 `pointCloudManager.raycast` 增加 `{ onlyRoot, excludeRoot, allow3DTiles }` 作用域过滤与轮廓角点环形探测，确保 `pickBase`、`Gizmo Move` 拖动与 `rotate2pt` 两步拾取均准确吸附且不发生自捕捉或自遮挡；补充 `window.blur` 防止 `Alt` 旁路卡死。
  4. **三面法向约束 6-DOF 刚体配准（`plane3`）**：严格保持 1:1 无缩放刚体求解（残差 `< 1e-14 m`、`det(R)=1.0`），支持点云局部 PCA 法向拟合、每配对一步即时预览与取消回滚；HUD 提供明确的逐对法向翻转按钮（`面 N ⇄ 同向/反向`、`Face N ⇄ Same/Opp`）与 `F` 键快捷翻转及翻转状态高亮色。
  1. Unified across BIM/3D models, Point Clouds (Potree/COPC), and 3D Tiles/3MX; Inspector **Transform & Align** card provides Base Point world coordinates (`X / Y / RL`, with `Alt+C` clipboard coordinate paste) and Euler rotation (`Rx / Ry / Rz`), plus 50-step Undo/Redo and one-click Reset Pose.
  2. **Live Drag-Scrubbing Preview**: Dragging numeric inputs (`.num-scrub-wrap.is-scrubbing`) previews translation/rotation live with zero drift, temporarily displays the yellow Base Point crosshair marker when Gizmo is closed, commits a single Undo entry on release, and rolls back cleanly on `Esc`/right-click cancel without polluting Undo; keyboard typing continues to commit on Enter/blur.
  3. **Custom Base Point (`pickBase`), 3D Move/Rotate Gizmo & 2-Point Directional Rotation (`rotate2pt`)**: Supports Plan Z-lock and Free 3D rotation; fixed Base Point & Gizmo tracking inside `applyPose()` with a stationary camera; added `{ onlyRoot, excludeRoot, allow3DTiles }` target scoping to `BimSnapEngine.resolveSnap` / `isPointOccluded` and `pointCloudManager.raycast` plus silhouette corner ring probing so `pickBase`, `Gizmo Move` drag, and both steps of `rotate2pt` snap accurately without self-snapping or self-occlusion; added `window.blur` reset to prevent stuck `Alt` bypass.
  4. **3-Plane 6-DOF Rigid Alignment (`plane3`)**: Scale-invariant rigid solver (`< 1e-14 m` residual, `det(R)=1.0`) with point-cloud local PCA normal estimation, live per-pair preview and cancel rollback, explicit per-pair normal flip buttons (`Face N ⇄ Same/Opp` / `面 N ⇄ 同向/反向`), `F` hotkey flip, and tinted flipped-state styling.

- **Lighting & Textures 太阳方位/高度角读数卡片配色统一（`build_viewer.py` / `05_overlays.css`）**:
  1. 将原内联不透明背景 `background: var(--bg-panel)` 替换为语义类 `.solar-readout-card`，并入 `.floating-tools-panel` 下统一的 Fluent 2 半透明内嵌卡片样式（`--surface-acrylic-card` / `--stroke-subtle` / `--radius-sm`），在深浅双主题下与 Measure 卡片完全一致。
  1. Replaced the inline opaque `background: var(--bg-panel)` on the Solar Azimuth/Elevation readout card with `.solar-readout-card`, sharing the unified Fluent 2 translucent inner-card styling (`--surface-acrylic-card` / `--stroke-subtle` / `--radius-sm`) with Measure cards across both Dark and Light themes.

### 离线 COPC LAZ 点云流式支持、逐点八叉树 LOD 渲染与 Fluent 2 自动 Reveal 重构 / Offline COPC LAZ Streaming, Per-Point Octree LOD & Auto-Discovered Fluent 2 Reveal
- **100% 离线 COPC LAZ (`.copc.laz`) 点云流式引擎（`copc_loader.js` / `libs/laz-perf/` / `build_viewer.py` / `point_cloud_manager.js` / `08_app_io.js` / `11_app_ui_render.js` / `i18n.js` / `help_system.js`）**:
  1. 内联打包 `laz-perf@0.0.7`（Apache 2.0）WASM 解码器至单文件产物（`window.__BIMSCOPE_OFFLINE_LAZPERF__`，零外部 CDN，增量约 `+0.41 MB`），以 2\~4 个内联 Blob Web Worker 池按需流式解码 PDRF 6/7/8 与传统 0\~3 点记录，自动识别 16-bit 字段内的 8-bit RGB 数据。
  2. 支持本地 `.copc.laz` 与无后缀 `.laz` 头部探测（前 4 KB 检测 LAS 1.4 与 `copc` VLR `recordId=1`），以及远程 HTTP Range `?copc=<url>` 流式加载；未索引原始 `.las` / `.laz` 保持回退 `Las2Web` 转换引导弹窗。
  3. 修正 `PointColorType.CLASSIFICATION = 8`，新增 **分类（ASPRS 调色板）** 着色模式，展示 COPC 格式与 WKT CRS 元数据；保持与 Potree 完整的预算、点径、透明度、轴向、剖切面 10 mm 红边高亮、射线拾取、SVY21 联动 OneMap 与 Append/Remove 能力对齐。
  4. **逐点八叉树可见纹理 LOD 与稳定调度**: 每个 LOD 节点持有独立轻量 `ShaderMaterial`（共享全局 uniform 与已编译 WebGLProgram），消除共享 `uNodeSpacing` 串味与重复 `uPixelRatio` 乘法（默认物理像素上限收紧至 `12.0px`）；保留全部累加式八叉树祖先节点，引入 `2048×1` `RGBA NearestFilter` 可见八叉树纹理 `uVisTexture` 由顶点着色器按点自身 `cloudLocalPos = position + uNodeMin` 实时求局部 `localSpacing`；调度器改用平滑中心距离、上帧 `1.08×` 滞后防抖与严格预算 `break`，彻底消除节点边界切缝及缩放方格跳变。
  1. Inlined `laz-perf@0.0.7` (Apache 2.0) WASM into standalone distributions (`window.__BIMSCOPE_OFFLINE_LAZPERF__`, zero external CDN, `\~+0.41 MB`), decoding PDRF 6/7/8 and legacy 0\~3 via a 2\~4 inline Blob Worker pool with automatic 8-bit-in-16-bit RGB detection.
  2. Supported local `.copc.laz`, header-sniffed `.laz` files without requiring suffix (4 KB LAS 1.4 + `copc` VLR probe), and remote HTTP Range streaming via `?copc=<url>`, while preserving `Las2Web` modal fallback for unindexed raw `.las`/`.laz`.
  3. Fixed `PointColorType.CLASSIFICATION = 8`, added ASPRS **Classification** coloring and COPC Format/WKT CRS metadata readouts, and maintained full parity with Potree (budget, point size, opacity, up-axis, section clipping with 10 mm red cut-edge highlight, raycast, SVY21 OneMap auto-load, and append/remove).
  4. **Per-Point Octree Visibility Texture LOD & Stable Scheduling**: Replaced shared `onBeforeRender` uniform mutation with lightweight per-node `ShaderMaterial` instances (zero extra VRAM/recompilation), removed duplicate `uPixelRatio` scaling (`12.0px` physical-pixel cap), kept all disjoint/additive COPC ancestors visible, added a `2048×1` `RGBA NearestFilter` BFS octree visibility texture (`uVisTexture`) so the vertex shader evaluates per-point `localSpacing` from `position + uNodeMin`, and upgraded traversal to smooth center-distance priority with `1.08×` visibility hysteresis and strict budget `break` to eliminate tile seams and zoom thrashing.

- **点云、2D 底图与 3D Tiles Inspector Fluent 2 统一（`point_cloud_manager.js` / `11_app_ui_render.js` / `04_components.css` / `02_base.css` / `05_overlays.css`）**:
  1. 重构 `attachSegmentedIndicator()` / `initSegmentedIndicators()`，通过 `MutationObserver` 自动为动态挂载的 `.segmented-control`（2D 底图 `Map Style`、点云、3D Tiles）绑定滑动指示块与 `ResizeObserver`。
  2. 点云检查器 `Color Mode`（英文 `RGB / Elev / Int / Class`，中文 `真彩 / 高程 / 强度 / 分类`）、`Elevation Up Axis` 与 `Coordinate Mapping` 统一为单行滑动分段控件；三类卡片统一为 `--bg-card` / `--stroke-subtle` / `--radius-md` 标准卡片，移除左侧粗青边与硬编码颜色；数值框采用 `--surface-sunken` 与 `:has(input:focus-visible)` 焦点环并启用 `tabular-nums`。
  1. Refactored `attachSegmentedIndicator()` / `initSegmentedIndicators()` with a `MutationObserver` so dynamically mounted `.segmented-control` widgets (2D Basemap `Map Style`, Point Cloud, 3D Tiles) automatically gain sliding indicators and `ResizeObserver` tracking.
  2. Converted Point Cloud `Color Mode` (`RGB / Elev / Int / Class` & `真彩 / 高程 / 强度 / 分类`), `Elevation Up Axis`, and `Coordinate Mapping` into single-row sliding segmented controls; unified Point Cloud, 2D Basemap, and 3D Tiles cards onto `--bg-card` / `--stroke-subtle` / `--radius-md` with `--surface-sunken` inputs, `:has(input:focus-visible)` focus rings, and `tabular-nums` readouts.

- **统一自动发现 1px Border Reveal 引擎（`02_base.css` / `04_components.css` / `11_app_ui_render.js`）**:
  1. 用单一 `[data-reveal-panel] [data-reveal-item]` CSS 规则替代双份 60+ 类名手工白名单，自动扫描面板内可见带边框/背景的卡片、按钮、分段控件外框与输入/搜索/数值框容器；品牌主按钮（`.btn-primary` / `.split-btn-group` / `.las-btn-download`）自动启用白色 1px 高光通道。
  2. 将 `_revealBodyObserver` 升级为 `subtree: true` 全树监听，覆盖 `#wayback-timeline-hud`、`#pwa-install-callout`、`.tour-callout-card`、`.open-file-dropdown` 等动态浮层/HUD；补齐 `.search-input-box` / `.pset-search-box` 圆角。
  1. Replaced dual 60+ class hardcoded CSS/JS allowlists with a single-source-of-truth `[data-reveal-panel] [data-reveal-item]` rule that auto-discovers visible bordered/filled cards, buttons, segmented controls, and search/input wrappers while routing brand primary buttons (`.btn-primary` / `.split-btn-group` / `.las-btn-download`) to a crisp white 1px highlight channel.
  2. Upgraded `_revealBodyObserver` to `subtree: true` covering dynamic HUDs/overlays (`#wayback-timeline-hud`, `#pwa-install-callout`, `.tour-callout-card`, `.open-file-dropdown`) and aligned corner radii on `.search-input-box` / `.pset-search-box`.

---

## [v3.270101] - 2027-01-01

### 修复 Windows PWA 任务栏白纸图标 / Fix Blank White Icon on Windows PWA Taskbar
- **移除 manifest.json 首位 SVG 并补全 favicon.ico 256px 帧（`manifest.json` / `favicon.ico`）/ Removed Leading SVG from `manifest.json` & Added 256px Frame to `favicon.ico`**
  1. 从 `manifest.json` 的 `icons` 数组中移除 `favicon.svg`（`"sizes": "any"`），仅保留 `icon-192.png` 与 `icon-512.png`，避免 Windows Chromium 内核安装 PWA 生成任务栏快捷方式时转换 SVG 失败。
  2. 基于 `icon-512.png` 重新生成包含 `16 / 32 / 48 / 64 / 256` 完整多尺寸的 `favicon.ico`。
  1. Removed `favicon.svg` (`"sizes": "any"`) from `manifest.json` `icons` so Windows Chromium browsers reliably generate PNG-backed taskbar shortcuts instead of falling back to a blank sheet icon.
  2. Regenerated `favicon.ico` from `icon-512.png` with full `16 / 32 / 48 / 64 / 256` frames.

### PWA 安装提示窗锚定至 3D 视口右上角 / PWA Install Callout Anchored to 3D Viewport Top-Right
- **移除顶部误导箭头并动态避让右面板（`05_overlays.css` / `11_app_ui_render.js`）/ Removed Arrow Pointer & Dynamic Right-Sidebar Clearance**
  1. 移除 `#pwa-install-callout::after` 小三角箭头，作为独立 Fluent 2 浮动卡片呈现。
  2. 新增 `positionPwaInstallPrompt()` 并通过 `ResizeObserver` / `resize` 实时跟随 `#viewport-container` 右上角（`12px` 边距），在右面板展开、折叠或拖拽调宽时均不遮挡检查器。
  1. Removed the `#pwa-install-callout::after` arrow pointer so the prompt renders as a clean floating Fluent 2 card.
  2. Added `positionPwaInstallPrompt()` backed by `ResizeObserver` and `resize` listeners to anchor the callout `12px` inside the `#viewport-container` top-right corner without overlapping the right inspector during open/collapse/resize transitions.

### PWA 窗口控制覆盖、引导前安装提示、v3 新手引导同步与平滑运镜演示 / PWA Window Controls Overlay, Pre-Tour Install Prompt, v3 Guided Tour Sync & Smooth Gesture Demo
- **PWA 窗口控制覆盖 (WCO)、引导前安装提示与独立设置 OneMap 开关 / PWA WCO, Pre-Tour Install Prompt & Settings OneMap Auto-Load Toggle**
  1. **原生无边框窗口控制覆盖（`build_viewer.py` / `manifest.json` / `03_layout.css` / `10_app_measure.js` / `11_app_ui_render.js`）**: 新增 `window-controls-overlay` 标题栏拖拽区域与 `env(titlebar-area-*)` 安全内边距适配，`<meta name="theme-color">` 随明暗主题与品牌色动态同步，监听 `geometrychange` 自动重排顶栏居中视图区。
  2. **引导前 Fluent 2 安装提示与设置项联动**: 新增解耦亚克力 `#pwa-install-callout`（`popover="manual"`），在 HTTP/HTTPS 首次进入时优先于新手引导显示，支持中英文实时刷新，关闭/`Esc` 后自动衔接弹出引导欢迎框（`file://` 或已安装 PWA 跳过提示直达引导；已看过引导但未处理过安装提示的老用户仅提示一次）；在 WWBIM Edition A 独立设置面板新增与弹窗双向同步的 `Auto-load OneMap` 开关（SWBIM Edition B 保持离线零外连）。
  1. **Native Window Controls Overlay (`build_viewer.py` / `manifest.json` / `03_layout.css` / `10_app_measure.js` / `11_app_ui_render.js`)**: Added `window-controls-overlay` drag/no-drag regions and `env(titlebar-area-*)` padding, dynamic `<meta name="theme-color">` syncing with active theme/variant tokens, and `geometrychange` listener re-centering top navigation.
  2. **Pre-Tour Fluent 2 Install Callout & Settings Sync**: Added decoupled-acrylic `#pwa-install-callout` (`popover="manual"`) shown before the Guided Tour on HTTP/HTTPS first launches with live language refresh and dismiss/`Esc` handoff to the Tour Welcome modal (skipped on `file://` or installed PWA; returning users see it once without reopening Tour). Added two-way synced `Auto-load OneMap` toggle (`#pref-onemap-autoload-chk`) in standalone Settings for WWBIM Edition A only (SWBIM Edition B stays strictly offline).

- **v3 新手引导与使用指南同步及 Step 1 平滑 S 曲线演示 / v3 Guided Tour & User Guide Sync + Smooth Step 1 Gesture Demo**
  1. **双语内容与目标映射更新（`help_system.js`）**: 同步更新全部 6 步交互引导与 9 章使用指南（覆盖顶栏 `Snap` 捕捉条、4 页签 `Tools` 中 `Lighting & Textures` / GPU 天空云层 / 三档 Studio GLSL PBR 材质与 3D 草、独立 `Settings` 面板、四立面与指南针水平锁定、共享搜索过滤、连续卡片流检查器与材质原型覆盖、`28 px` 精简底栏 `F2` 通知日志与 `Alt+C` 坐标复制、`Open ▾` 模型对比及 Esri Wayback），所有在线地图说明严格受 `hasOnlineTiles` 门控隔离；修正全部 29 个帮助定位锚点并补齐 `role="dialog"` / `aria-labelledby`。
  2. **Step 1 五次 `smootherstep` 缓动与防遮挡布局（`help_system.js` / `05_overlays.css`）**: 将 `Orbit` 与 `Look Around` 演示动画从 `sin(2πs)` 升级为 $C^2$ 连续三段式 `smootherstep`（`4.6s` 单段含峰值短暂停顿，起止与换向速度接近 0、`prefers-reduced-motion` 自动跳过），并将 `#tour-demo-hud` 改为顶部居中紧凑横向胶囊，Step 1 卡片启用双列紧凑底部布局，消除小高度视口遮挡。
  1. **Bilingual Content & Target Sync (`help_system.js`)**: Updated all 6 interactive Tour steps and 9 Help Manual sections to match the current v3 UI (Snap flyout, Lighting & Textures / GPU Sky / Studio GLSL PBR & 3D Grass, standalone Settings, elevation & compass view lock, shared search filter, continuous Inspector & material override, slim 28 px bottom bar with `F2` notifications & `Alt+C` coordinate copy, `Open ▾` Model Compare & Esri Wayback) while strictly gating online-map wording via `hasOnlineTiles` for Edition B offline isolation; verified all 29 help target links and added `role="dialog"` / `aria-labelledby`.
  2. **Step 1 $C^2$ `smootherstep` Demo & Non-Overlapping Layout (`help_system.js` / `05_overlays.css`)**: Replaced `sin(2πs)` in Orbit / Look Around demos with a $C^2$-continuous quintic `smootherstep` 3-leg sweep (`4.6s` per phase with natural peak dwell, near-zero start/turnaround/end velocity, respecting `prefers-reduced-motion`), paired with a compact top-center horizontal demo HUD pill and 2-column compact Step 1 callout card eliminating overlap on short viewports.

### 19 类程序化 GLSL 材质工作室、构件方向米制 UV、混合双管线 3D 草簇、四叉树 2D 底图与窗台拉丝金属修复 / 19-Archetype GLSL Material Studio, Element-Aligned Metric UVs, Hybrid 3D Grass, Quadtree 2D Basemaps & Window Sill Brushed Metal Fix
- **19 类程序化 GLSL 材质库、构件方向米制 UV 与渐进式编译 / 19-Archetype Procedural GLSL Material Studio, Element-Aligned Metric UVs & Progressive Compilation**
  1. **材质与大气编排（`procedural_materials.js` / `studio_engine.js`）**: 集成 19 类零依赖程序化建筑与市政材质（含连续木纹 `wood_veneer`、单晶硅光伏板 `solar_pv`、黑白大理石、Beer-Lambert 真水深水体、光面金属与银镜），支持右侧检查器构件级材质原型覆盖；全硬件 GPU 默认以 `Balanced` 均衡档启动（首次载入零阻塞），手动切换至 `High` 档时按原型逐帧渐进式编译 GLSL 并复用单条就地进度提示；同步集成 GPU 大气天空球、2D 积云、三段物理暮光、自适应指数雾与零重编级联阴影切换（保留原 5 个时间预设 `07:30` \~ `22:00`）。
  2. **构件局部方向米制 UV（`ifc_parser.js` / `procedural_materials.js`）**: 为 14 类建筑与方向性材质（混凝土、抹灰、砖墙、花岗岩、地砖、木地板、连续木纹、拉丝金属、结构钢、金属屋面、黑白大理石、光面金属、光伏板）自动生成构件局部正交米制盒式投影 UV（强制覆盖原图元非米制默认 UV，斜向构件贴合斜面、直立/水平构件 Z 轴向上），着色器切至单平面 `vStLocalUv` 采样与 `dFdx/dFdy(vStRtcPos)` 切空间法线扰动，彻底消除偏角旋转构件偏斜与三平面重影；草地、水体、沥青、玻璃与镜子保持世界坐标连续三平面。
  1. **Material & Atmosphere Orchestration (`procedural_materials.js` / `studio_engine.js`)**: Integrated 19 zero-dependency procedural architectural/civil archetypes (including seamless `wood_veneer`, monocrystalline `solar_pv`, black/white veined marbles, Beer-Lambert true-depth water, polished chrome, and silvered mirror) with per-element Inspector archetype overrides; hardware GPUs default to `Balanced` for instant startup while switching to `High` compiles one archetype per frame with a single reused progress toast; paired with GPU atmospheric sky dome, 2D clouds, three-stage twilight, adaptive exponential fog, and zero-recompile shadow switching (retaining the 5 presets `07:30` \~ `22:00`).
  2. **Element-Aligned Metric UVs (`ifc_parser.js` / `procedural_materials.js`)**: Auto-generated orthonormal local metric box-projected UVs for 14 directional/architectural archetypes (overriding non-metric primitive defaults while keeping `solar_pv` and cutout mesh UVs), switching shaders to single-plane `vStLocalUv` sampling and `dFdx/dFdy(vStRtcPos)` cotangent normal perturbation to align rotated brickwork, tile grids, planks, and brushed streaks at 0° without triplanar ghosting; grass, water, asphalt, glass, and mirror remain continuous world-space triplanar.

- **混合双管线 3D 黄金角草簇 / Hybrid Dual-Pipeline 3D Golden-Angle Grass**
  1. **大面积场地环形 LOD + 小面积多层屋顶花园**: 朝上投影面积 `>= 500 m²` 的平整地形自动启用 3 环相机锚定环形 LOD（`64 tufts/m²`）与双 Pass `1024×1024` 顶视高度/遮挡烘焙（剔除地面垫板与道路草地、保留高空悬挑下方草地）；小面积及屋顶花园自动走世界空间抖动网格采样并支持多层垂直叠放；GTAO 深度通道自动隐藏草簇。
  1. **Toroidal Terrain LOD + Multi-Level Roof Gardens**: Flat lawns with projected area `>= 500 m²` route to a 3-ring camera-anchored toroidal LOD (`64 tufts/m²`) with a 2-pass `1024×1024` top-down height/occluder mask (clearing ground pads/roads while preserving turf under elevated cantilevers); smaller and elevated roof gardens use a jittered world-space grid supporting multi-level vertical stacking, hidden cleanly during GTAO depth passes.

- **窗台/窗框默认拉丝金属、光伏板分离与显隐合批修复 / Window Sill/Frame Brushed Metal Default, PV Separation & Hide/Isolate Batch Sync**
  1. **窗台/窗框材质纠正**: 新增 `WINDOW_FRAME` 默认定义（`#94a3b8`、`metalness: 0.84`、`roughness: 0.28`、`brushed_metal`），修复 `CR301` 等模型中 `Default Sill` / `Default Frame` 被误判为透明玻璃的问题，同时保留非默认显式原色与木门木纹；几何玻璃/金属分离针对非天窗 `IFCWINDOW` 跳过水平窗台板。
  2. **光伏板分离与显隐合批同步**: 自动分离光伏电池片（0° 对齐局部 UV、SVY21 RTC `float32` 抗锯齿精度）与支架钢框；修复单选/多选 Hide、Isolate 与树显隐操作对合批几何体与合并边线的同步更新。
  1. **Window Sill/Frame Classification Fix**: Added `WINDOW_FRAME` default (`#94a3b8`, `metalness: 0.84`, `roughness: 0.28`, `brushed_metal`) so `Default Sill` and `Default Frame` in real IFCs no longer turn into glass, preserving explicit non-default colors and wood doors; geometric separation ignores horizontal sill slabs on non-skylight `IFCWINDOW` elements.
  2. **PV Separation & Hide/Isolate Batch Sync**: Separated solar cell plates (0°-aligned local UVs and SVY21 RTC `float32` precision) from steel frames; synced Hide, Isolate, and tree visibility toggles cleanly with render batches and merged edge lines.

- **在线 2D 底图视锥裁剪四叉树 LOD、OneMap 默认样式与工具栏比例页签 / Frustum-Culled Quadtree 2D Basemap LOD, OneMap Default Style & Proportional Tool Tabs**
  1. **平视四叉树流式引擎（`basemap2d_manager.js`）**: 用视锥裁剪 + 屏幕空间误差（SSE）四叉树 LOD 替代两层矩形环（单屏 `120` 瓦片高清晰优先档、LRU `360`、并发 `12`），修复不透明远环深度写入避免天穹覆盖裁剪，消除低俯仰角平视模糊断崖。
  2. **OneMap 默认 `Default` 与工具栏页签比例布局**: `tiles3d_online.js` 移除暗色主题自动切换 `Night` 及跨会话偏好记忆，每次新加载默认使用 `Default`；浮动工具面板页签改为跨语言固定比例（`24 : 40 : 17 : 19`），避免 `Lighting & Textures` 截断。
  1. **Oblique Quadtree Streaming (`basemap2d_manager.js`)**: Replaced the two-ring AABB LOD with a frustum-culled SSE quadtree (`120` viewport tiles, `360` LRU cache, `12` concurrent fetches) and enabled opaque far-tile depth writes to eliminate sky-dome clipping and low-pitch blur cliffs.
  2. **OneMap `Default` Style & Proportional Tool Tabs**: Removed dark-theme `Night` fallback and cross-session style persistence in `tiles3d_online.js` so OneMap always starts in `Default`; updated floating tools tabs to fixed cross-language ratios (`24 : 40 : 17 : 19`) preventing `Lighting & Textures` truncation.

---

## [v3.261229] - 2026-12-29

### 标题栏与底部状态栏 Fluent 2 双层 Reveal 光效及统一外框 / Navbar & Status Bar Fluent 2 Dual-Layer Reveal & Unified Outer Frames
- **顶部标题栏与底部状态栏光效补齐 / Top Navbar & Bottom Status Bar Reveal Coverage**
  1. **双层光效全覆盖**: 将 `#top-navbar` 与 `#bottom-bar` 接入 `initPanelAmbientGlow()` 并监听 `transitionend` 刷新缓存，扩展 Reveal 目标选择器至 `.inspector-section-card`、`.inspector-tabs-action-btn`、`.snap-toggle-btn` 及底栏通知/坐标复制按钮；组合控件（`.btn-group` / `.split-btn-group`）采用外壳统一 1px 照亮（`Open ▾` 拆分按钮使用白色高光边缘以兼容浅色主题）。
  2. **统一 28px 常驻轻外框**: 为标题栏右侧独立按钮（`Snap`、`Tools`、`中文`、`Settings`、`?`、`⋮`）统一补齐 `28px` 高度、`var(--bg-card)` 底色与 `1px solid var(--border-color)` 边框，补全 `.split-btn-group` 圆角，并移除 `.icon-circle-btn` 上残留的透明边框 `!important` 覆盖。
  1. **Complete Dual-Layer Reveal Coverage**: Attached `initPanelAmbientGlow()` to `#top-navbar` and `#bottom-bar` with `transitionend` target-rect refresh, and extended Reveal targets to `.inspector-section-card`, `.inspector-tabs-action-btn`, `.snap-toggle-btn`, and bottom-bar notification/coordinate copy buttons; grouped controls (`.btn-group` / `.split-btn-group`) illuminate on their outer shell only (using a white specular edge on the brand-filled `Open ▾` split button for light-theme clarity).
  2. **Unified 28px Resting Outer Frames**: Applied consistent `28px` height, `var(--bg-card)` fill, and `1px solid var(--border-color)` frames to right-side navbar buttons (`Snap`, `Tools`, `中文`, `Settings`, `?`, `⋮`), added `border-radius: var(--radius-sm)` to `.split-btn-group`, and removed the stale `!important` transparent-border override on `.icon-circle-btn`.

### CSM + HDRI 着色器修复、SVY21 自动叠加 OneMap、移动端 30,000 元素 KML 加速与 Inspector 连续卡片流升级 / CSM + HDRI Shader Fix, SVY21 Auto OneMap, Mobile 30k KML Optimization & Inspector Continuous Card Stream
- **CSM + HDRI Fragment Shader 宏冲突修复（`solar.js`）/ CSM + HDRI Fragment Shader Macro Collision Fix (`solar.js`)**
  1. **消除线框退化**: 将 CSM 级联阴影着色器块内的局部变量 `m0` / `m1` / `m2`、`sc0` / `sc1` / `sc2`、`in0` / `in1` / `in2`、`s0` / `s1` / `s1b` / `s2b` 统一加 `csm` 前缀，彻底避免与 Three.js r128 `ENVMAP_TYPE_CUBE_UV` 宏 `#define m0 - 2.0` / `#define m1 - 1.0` 冲突导致 Vivaldi 及任意开启 CSM 阴影的浏览器出现着色器编译报错。
  1. **Eliminated Wireframe Fallback**: Prefixed local variables inside the CSM shadow shader block with `csm` (`csmMargin0` / `csmMargin1` / `csmMargin2`, `csmSc0` \~ `csmSc2`, `csmIn0` \~ `csmIn2`, `csmS0` \~ `csmS2b`) to prevent preprocessor collisions with Three.js r128 `ENVMAP_TYPE_CUBE_UV` macros (`#define m0 - 2.0`, `#define m1 - 1.0`) when CSM shadows and HDRI run together.

- **SVY21 文件自动加载 OneMap 叠加层（WWBIM Edition A）/ Automatic OneMap Overlay for SVY21 Models (WWBIM Edition A)**
  1. **智能识别与持久化开关**: 在在线地图弹窗 OneMap 卡片内新增默认开启且始终可交互的持久化开关；加载显式 SVY21 或世界包围盒落入新加坡 SVY21 区间的模型、点云、3D Tiles / 3MX 时自动叠加 OneMap（排除内置 Demo 与对比模型），样式默认跟随明/暗主题；SWBIM Edition B 保持离线零外连。
  1. **Auto-Detection & Persisted Toggle**: Added an always-interactive persisted toggle (default ON) inside the OneMap card of the Online Maps modal; models, point clouds, and 3D Tiles / 3MX with explicit SVY21 CRS or world bounds inside SVY21 automatically load a OneMap overlay matching the active theme (excluding Demo and compare models); SWBIM Edition B remains strictly offline.

- **移动端 30,000 元素复杂 KML 全面性能优化 / Mobile 30,000-Element KML Performance Optimization**
  1. **触摸加速与零临时几何体异步解析**: 单指旋转、双指平移/缩放、三指环视触摸拖动统一接入 `beginInteractionBoost()`；`kml_loader.js` 改用直接产出 `Float32Array` 的 `buildLineSegmentsPositions` 并新增每 2,500 要素让出一帧的 `parseKmlStringAsync`（实测 30,000 条 `LineString` 解析仅 `301 ms`）。
  2. **Segment BVH 射线加速与移动端渲染预算**: `04_bvh_raycaster.js` 为顶点数 `> 2,000` 的非索引 `LineSegments` 懒构建扁平 `Float32Array` / `Int32Array` Segment BVH（精确三维 `ray.distanceSqToSegment` + 世界空间剖切面剔除，实测 60,000 顶点提速 `94×`、`maxErr = 0`）；触控窄屏 `auto` 模式 DPR 上限约束为 `1.25`，纯矢量场景跳过 GTAO 深度通道。
  1. **Touch Boost & Zero-Temp-Geometry Async Parsing**: Wired `beginInteractionBoost()` into one-, two-, and three-finger touch `pointermove` handlers; refactored `kml_loader.js` to emit raw `Float32Array` segments via `buildLineSegmentsPositions` and added chunked `parseKmlStringAsync` yielding every 2,500 features (`301 ms` for 30,000 `LineString` placemarks).
  2. **Segment BVH & Mobile Render Budget**: Added a lazy flat `Float32Array` / `Int32Array` Segment BVH in `04_bvh_raycaster.js` for non-indexed `LineSegments` (`> 2,000` vertices) using exact 3D `ray.distanceSqToSegment` and world-space clipping checks (`94×` speedup, `maxErr = 0` on 60k vertices); capped `auto` DPR to `1.25` on coarse-pointer narrow mobile viewports and skipped GTAO on pure-vector scenes.

- **Inspector 属性面板升级、Raw JSON 安全序列化与引导对比度修复 / Inspector Continuous Card Stream, Safe Raw JSON & Guided Tour Contrast Fix**
  1. **吸顶页签栏与连续卡片流（a + b 融合方案）**: 单选（含对比 `diff`）与多选检查器统一保留 Fluent 2 吸顶下划线页签栏，右侧新增「展开/收起全部」与 `≡` 解耦亚克力目录直达菜单，下方转为连续可折叠 `.inspector-section-card` 流并接入 `rAF` 节流双向 Scroll-Spy（支持 `prefers-reduced-motion` 与手动滚动/触摸解锁，防底部折叠区误抢焦点）。
  2. **Raw JSON 安全懒加载与对比度达标**: 修复 `case 'raw'` 急切 `JSON.stringify(meta)` 在含 Three.js 引用时的栈溢出隐患，改为循环引用安全且展开时懒计算；连同此前引导提示卡片字体对比度修复，四套主题新控件最低 WCAG AA 对比度达 `4.92:1` \~ `7.67:1`。
  1. **Sticky Tabs & Continuous Card Stream**: Upgraded single-element (including compare `diff`) and multi-select inspectors with a sticky Fluent 2 underline tab bar, pinned Expand/Collapse All and `≡` decoupled-acrylic jump menu controls, and collapsible `.inspector-section-card` streams backed by `rAF`-throttled bidirectional Scroll-Spy (respecting `prefers-reduced-motion` and manual-gesture unlock).
  2. **Safe Lazy Raw JSON & Contrast Verification**: Replaced eager `JSON.stringify(meta)` in `case 'raw'` with a cycle-safe, Three.js-object-safe lazy serializer on `<details>` toggle; paired with the Guided Tour font contrast fix, new controls achieve `4.92:1` \~ `7.67:1` minimum WCAG AA contrast across all 4 themes.

---

## [v3.261227] - 2026-12-27

### 自研双层 BVH 射线加速引擎、应用源码模块化拆分、零依赖自动化回归基准套件与 Fluent 2 细节精修 / Custom Two-Level BVH Raycast Engine, Modular App Architecture, Automated CDP Regression Suite & Fluent 2 Polish
- **自研零依赖双层 BVH 射线与捕捉加速引擎（`04_bvh_raycaster.js`）/ Zero-Dependency Two-Level BVH Raycast & Snap Acceleration Engine (`04_bvh_raycaster.js`)**
  1. **对象级 TLAS + 三角形级 BLAS 双层加速**: 采用扁平 `TypedArray` 二叉空间树与固定栈无 GC 遍历，统一接管全场景表面拾取、悬停、光标缩放、穿透循环选择与 `BimSnapEngine` 视线遮挡检测；完整支持索引/非索引几何体、`FrontSide / BackSide / DoubleSide`、多材质 `groups`、非均匀缩放、矢量线点动态阈值及剖切面原生跳过（不误触发 `firstHitOnly`），并提供 `window.__BIM_DISABLE_BVH` 热开关与后台空闲分片预热。
  2. **大模型实测与零误差对拍**: 在 `183.6 MB`（`33,110` 构件、`691 万` 三角面）真实 IFC 模型上，首次 TLAS 建树仅 `51.7 ms`，225 条射线与原生 Three.js 对拍误差 `maxErr = 0`；稳态表面拾取由 `2.346 ms` 降至 `0.010 ms`（`234×` 提速），捕捉遮挡检测由 `2.600 ms` 降至 `0.054 ms`（`48×` 提速），穿透全命中射线由 `2.129 ms` 降至 `0.062 ms`（`34×` 提速）。
  1. **Two-Level TLAS + BLAS Acceleration**: Implemented flat `TypedArray` binary BVH trees with fixed-stack zero-GC traversal powering surface picking, hover, zoom-to-cursor, Selection Cycle, and `BimSnapEngine` occlusion checks; supports indexed/non-indexed geometries, `FrontSide / BackSide / DoubleSide`, multi-material groups, non-uniform scale, dynamic vector thresholds, native clipping-plane filtering during traversal, idle chunked pre-warming, and a `window.__BIM_DISABLE_BVH` fallback switch.
  2. **Large-Model Benchmark & Bit-Exact Parity**: Verified `0` mismatches (`maxErr = 0`) against native Three.js r128 on a `183.6 MB` real IFC (`33,110` meshes, `6.91M` triangles) with `51.7 ms` initial TLAS build, reducing steady-state picking from `2.346 ms → 0.010 ms` (`234×`), snap occlusion from `2.600 ms → 0.054 ms` (`48×`), and Selection Cycle all-hits raycasting from `2.129 ms → 0.062 ms` (`34×`).

- **应用源码模块化拆分与零依赖自动化回归基准套件 / Modular App Source Architecture & Zero-Dependency Automated Verification Suite**
  1. **核心源码领域模块化拆分（`src/app/01_*.js` \~ `11_*.js`）**: 将 `29,487` 行单体 `src/app.js` 无损拆分为 11 个可独立 `node --check` 的清晰模块（涵盖指南针、虚拟树、捕捉引擎、BVH 引擎、核心状态、模型与合批、树与检查器、多格式加载、相机与交互、三维测量及 UI/渲染循环），同步更新 `build_viewer.py` 与 `sync_variant_b.py`，保持零打包器单文件离线 HTML 交付架构不变。
  2. **纯 Python + Chrome CDP 自动化回归与性能基准套件（`Project/tests/`）**: 新增零外部依赖测试框架（`cdp_harness.py`、`regression_suite.py`、`bench_performance.py`、`run_all.py`），自动验证双版本 4 主题基线、滑块尺寸、切语状态保留、分层 `Esc`、右键守卫、空闲休眠渲染及 BVH vs 原生 Raycaster 全量对拍。
  1. **Domain-Modular App Split (`src/app/01_*.js` \~ `11_*.js`)**: Losslessly split the 29,487-line monolithic `src/app.js` into 11 standalone syntax-checked modules covering compass, virtual tree, snap engine, BVH raycaster, core state, batching, tree/inspector, multi-format IO, camera/navigation, 3D measurement, and UI/render loop, updating `build_viewer.py` and `sync_variant_b.py` while preserving single-file offline HTML builds.
  2. **Zero-Dependency Python + Chrome CDP Test & Benchmark Suite (`Project/tests/`)**: Added `cdp_harness.py`, `regression_suite.py`, `bench_performance.py`, and `run_all.py` covering dual-variant 4-theme baselines, slider geometry, language-switch preservation, layered `Esc`, context-menu guard, idle render sleep, and BVH vs native parity verification.

- **Fluent 2 细节交互精修与状态保留 / Fluent 2 Interaction Polish & State Preservation**
  1. **全站控件与浮层一致性升级**: 升级双层 Fluent Reveal 鼠标微光与 1px 边框照亮至全部面板、帮助手册与模态弹窗；分段按钮升级为流畅滑动指示胶囊；全站滑块统一为 `4px` 双色轨道 + 外白环内实心品牌圆点（并修复纵向 Flex 拉伸问题）；左右侧边栏拖拽条升级为 `2px` 细线 + 胶囊抓手；在线地图弹窗贴边头尾与未勾选卡片禁用态统一；全局屏蔽非菜单区默认右键菜单（保留输入框与划选文字）。
  2. **中英文切换完整保留状态与坐标一键复制**: 切换语言时完整保留左面板三个分页的树节点展开状态、滚动位置、选中构件、点云/2D 底图检查器及帮助面板已展开卡片与搜索词；底栏指标与坐标锁定固定列宽与小数点对齐，并新增 `Alt+C` 一键复制坐标值。
  1. **Consistent Controls & Overlays**: Extended dual-layer Fluent Reveal spotlight & 1px border glow across all panels, User Guide, and modals; upgraded segmented controls with sliding pill indicators; unified all sliders to `4px` dual-color rails with Fluent 2 inner-dot thumbs (fixing column-flex stretching); refined sidebar resizers to `2px` hairlines with pill grips; aligned Online Maps modal headers/footers and disabled unchecked map cards; suppressed browser context menus on blank UI while keeping text inputs and active selections.
  2. **Language-Switch State Preservation & Coordinate Copy**: Preserved expanded tree nodes, scroll positions, selections, point cloud/2D map inspector cards, and User Guide expanded sections/search across EN/ZH toggles; locked bottom-bar metric widths and decimal-aligned coordinates with `Alt+C` one-click copy.

### Fluent 2 界面与亚克力毛玻璃重构、开源字体内嵌、构件树类型图标与共享搜索、动态文件名徽标及按需渲染休眠 / Fluent 2 & Acrylic Glass Overhaul, Embedded Open-Source Fonts, Geometry-Type Tree Icons & Shared Search, Dynamic Filename Badge & On-Demand Render Sleep
- **Fluent 2 设计体系、双品牌四套配色与单层亚克力磨砂架构 / Fluent 2 Design System, Dual-Brand 4-Theme Matrix & Single-Pass Acrylic Architecture**
  1. **CSS 分层模块化与中性色板升级**: 将原 9,494 行单文件 `styles.css` 无损拆分为 `01_tokens` \~ `06_responsive` 六个语义模块；暗色基底全面切换为 Fluent 2 纯中性炭灰与暖白阶梯，彻底清除残留硬编码青蓝/暗色泄漏；WWBIM 版沿用天蓝强调色，SWBIM 版升级为「企业钴蓝主高亮 + 克制 Samwoh 红品牌点缀」。
  2. **单层亚克力磨砂与文字锐利解耦**: 浮动工具箱、设置窗、下拉/右键菜单与全部模态弹窗统一采用外框 `::before` 单次 `blur(28px) saturate(185%)` 磨砂（`isolation: isolate` 保证前景文字锐利）；内部标题栏与卡片使用深色压底半透叠色（零嵌套模糊）；修复全局弹窗卡片缺失 `position: relative` 导致的磨砂层逃逸与全屏遮罩 Backdrop Root 遮蔽问题，采用清晰微压暗背景 + 提亮磨砂弹窗卡片。
  3. **开源字体离线内嵌与动态 Accent 选中高亮**: 在 `libs/fonts/` 内嵌官方 SIL OFL 1.1 **`Inter`** 与 **`JetBrains Mono`** Latin 可变 WOFF2 子集（合计 `77.9 KB`，精确 `unicode-range` 直落系统原生中文字体）；默认 3D 选中高亮色改为自动跟随当前主题与品牌 `--accent`（自动迁移旧 `#00e5ff` 缓存），并在设置页提供一键恢复跟随按钮。
  1. **Modular CSS Architecture & Neutral Surface Ramp**: Losslessly split the monolithic 9,494-line `styles.css` into 6 layered modules (`01_tokens` \~ `06_responsive`); switched dark/light foundations to Fluent 2 neutral charcoal and warm-white ramps while purging hardcoded cyan/navy leaks; paired WWBIM with Sky Blue and SWBIM with Corporate Cobalt Blue plus restrained Samwoh Red brand flags.
  2. **Single-Pass Acrylic Glass & Sharp-Text Isolation**: Unified floating panels, menus, and modals on a single decoupled outer `::before` `blur(28px) saturate(185%)` layer (`isolation: isolate` keeping foreground text sharp) with translucent inner headers/cards (zero nested blur); fixed modal card `position: relative` escaping and ancestor Backdrop Root traps across all global dialogs using unblurred dimmed scrims and lifted frosted cards.
  3. **Embedded Open-Source Fonts & Accent-Synced Selection Highlight**: Bundled SIL OFL 1.1 **`Inter`** and **`JetBrains Mono`** Latin variable WOFF2 subsets (`77.9 KB` total with Latin `unicode-range`, falling back natively to OS CJK fonts); made default 3D selection highlight dynamically follow active theme/variant `--accent` (migrating legacy `#00e5ff` caches) with a one-click reset-to-accent button in Settings.

- **Stitch 级控件精修、构件树类型图标、动态标题栏与 28px 工程状态栏 / Stitch Component Parity, Geometry-Type Tree Icons, Dynamic Filename Badge & 28px Engineering Status Bar**
  1. **平铺下划线 Tab、共享搜索与精简操作栏**: 左树、右检查器与浮动工具箱统一为无边框 2px 下划线 Tab（`--brand-flag` 激活指示线）；左面板搜索框上提至 3 个分页共用并新增清空按钮；左树操作栏精简为单行图标+短文案（`Expand / Collapse / Show / Hide` + 仅图标重置透明度），右检查器顶部 3 按钮精简为单行 **`Copy` / `Fit View` / `Export`**（中文 `复制` / `适应视图` / `导出`）。
  2. **扁平构件树、彩色几何类型图标与全量去 Emoji**: 移除厚重树卡片边框，计数精简为纯数字胶囊；叶子构件改用按类别/材质色着色的 `13px` 细线 SVG 几何类型图标（点 / 2D·3D 线 / 面·地形 / 3D 实体），顶层文件节点区分 3D 模型、DXF 图纸、KML、GIS/LandXML、点云、3D Tiles/3MX 与 2D 在线底图；全界面 UI Emoji 统一替换为 `1.6px` 细线矢量 SVG。
  3. **顶栏文件名动态展开、扩展名徽标与 28px 底部状态栏**: 顶栏标题区按可用空间动态扩展（`--title-box-max-w`），右侧尚有余量时完整显示长文件名并将扩展名渲染为圆角等宽胶囊徽标；底部栏精简至 `28px`，移除重复的 `ELEMENTS` 分类芯片并改为左侧轻量上下文状态区（保留 `categoryStates` 供左树 `Elements` 分页使用）。
  1. **Borderless Underline Tabs, Persistent Search & Compact Toolbars**: Unified left tree, right inspector, and floating tools on flat 2px bottom-underline tabs (`--brand-flag` active line); hoisted `#tree-search-input` above all 3 left-sidebar tabs with a clear button; compacted left tree actions into a non-clipped single row (`Expand / Collapse / Show / Hide` + icon-only opacity reset) and right inspector actions into single-line **`Copy` / `Fit View` / `Export`**.
  2. **Flat Hierarchy Tree, Colored Geometry-Type Icons & SVG Unification**: Removed heavy boxed tree borders and shortened count pills to pure numbers; replaced leaf dots with colored `13px` thin-stroke SVG geometry-type icons (Point / 2D·3D Line / Surface·Terrain / 3D Solid) and distinct file-root icons across 3D models, DXF, KML, GIS/LandXML, point clouds, 3D Tiles/3MX, and 2D basemaps; replaced UI emojis with unified `1.6px` stroke SVGs.
  3. **Dynamic Topbar Filename Expansion, Extension Badge & 28px Status Bar**: Expanded `.project-title-box` dynamically via `--title-box-max-w` so long filenames display in full when space permits, rendering file extensions as rounded monospace pill badges; slimmed `#bottom-bar` to `28px` with a lightweight left context readout, removing redundant bottom `ELEMENTS` chips while keeping `categoryStates` intact for the `Elements` tab.

- **按需渲染休眠省电、ResizeObserver 与管线升格 v3 / On-Demand Render Sleep, ResizeObserver & v3 Release Pipeline**
  1. **真正按需渲染休眠与 `ResizeObserver`**: 将 `needsRender` 升级为带自动唤醒的 getter/setter，配合 `scheduleRenderFrame()` 在无交互、无动画、无流式加载时彻底暂停空转 rAF 并于 `500 ms` 后将 `CPU` 读数归零；新增 `ResizeObserver` 缓存视口尺寸，消除每帧 `clientWidth / clientHeight` 同步布局回流读取。
  2. **小缺陷清理与 `v3` 版本管线升级**: 移除日照 `#solar-date-input` 硬编码的旧日期 `2026-09-29`（对齐当天默认日期）；清理失效的 `#btn-tool-compare` 监听并修正帮助引导目标；将 `calc_time.py` / `sync_variant_b.py` 的 `(?:v1|v2)` 正则通用化为 `v\d+`，PWA Service Worker 缓存升级为 `v3`。
  1. **True On-Demand rAF Sleep & `ResizeObserver`**: Converted `needsRender` into an auto-scheduling getter/setter paired with `scheduleRenderFrame()` so idle scenes stop rAF polling completely and settle `CPU` readout to `0%` after `500 ms`; replaced per-frame `clientWidth / clientHeight` reads with `ResizeObserver`-cached dimensions.
  2. **Bug Fixes & `v3` Pipeline Generalization**: Removed hardcoded solar date `2026-09-29` from `#solar-date-input` to match today's default date; removed the dead `#btn-tool-compare` listener and fixed the matching guided-tour target; generalized `calc_time.py` / `sync_variant_b.py` regexes from `(?:v1|v2)` to `v\d+`, and bumped PWA Service Worker caches to `v3`.

---

## [v2.261226] - 2026-12-26

### 离线 Meshopt/KTX2 解码、FBX/DAE/OBJ 极速索引与跨文件显存去重、Esri Wayback 历史卫星图、穿透 X-Ray 高亮、无裁切 3D 指南针与全局抗摩尔纹 / Offline Meshopt/KTX2 Decoders, Fast FBX/DAE/OBJ Indexing & VRAM Dedup, Esri Wayback, X-Ray Cycle Pick, Unclipped 3D Compass & Anti-Moiré
- **离线解码器、多格式加速与跨文件显存去重 / Offline Decoders, Multi-Format Performance & Cross-File VRAM Dedup**
  1. **内置离线 Meshopt 与 KTX2/Basis 解码器**: 集成 `meshopt_decoder.js` 与 `KTX2Loader.js` + `basis_transcoder` 离线 WASM 解码器，完整支持无外网环境下的 GLB/3D Tiles 高压网格与纹理加载。
  2. **FBX / DAE / OBJ 流式索引与材质保真**: 全面迁移至 TypedArray 流式解析与无损 O(1) 顶点桶索引（实测 300 MB \~ 1 GB FBX 顶点数减少 `71%`）；保留 3ds Max `PHYSICAL_MTL` PBR 与作者原始材质/正面剔除属性；修复 Three.js r128 多材质 `raycast` `morphTargets` 崩溃，新增超限 ASCII/Binary FBX 64 字节预检防护与 OBJ 缺失贴图提示。
  3. **跨文件 / 文件内无损几何显存去重（`SharedGeometryCache`）**: 基于双 32 位哈希 + 字节级精确校验复用完全一致的几何缓冲，配合引用计数安全释放、借用 VBO 隔离与法线切换 Copy-on-Write，并在 Model Info 展示 `VRAM Dedup / 显存去重` 统计。
  1. **Bundled Offline Meshopt & KTX2/Basis Decoders**: Integrated offline WASM `meshopt_decoder.js`, `KTX2Loader.js`, and `basis_transcoder` for zero-network GLB / 3D Tiles compressed mesh and texture decoding.
  2. **FBX / DAE / OBJ Streaming Indexing & Material Fidelity**: Upgraded loaders to TypedArray streaming and lossless O(1) vertex-bucket indexing (`-71%` vertices on 300 MB \~ 1 GB FBX benchmarks), preserved 3ds Max `PHYSICAL_MTL` PBR and authored front-side/shading traits, fixed the r128 multi-material `raycast` `morphTargets` crash, added 64-byte pre-flight guards for oversized ASCII/Binary FBX files, and added missing OBJ texture prompts.
  3. **Cross-File & Intra-File Lossless Geometry VRAM Deduplication (`SharedGeometryCache`)**: Deduplicates identical GPU buffers via dual-32-bit hashing plus byte-exact verification with reference-counted disposal, borrowed-VBO protection, Copy-on-Write on normal toggling, and a `VRAM Dedup` row in Model Info.

- **Esri World Imagery Wayback 历史卫星图与在线地图弹窗优化（WWBIM Scope 版本 A 专属）/ Esri World Imagery Wayback & Online Maps Modal Polish (WWBIM Scope Edition A)**
  1. **接入 Esri World Imagery Wayback**: 新增第 3 层历史卫星图底图（24 小时缓存目录，共 200 期）、新加坡本地变更链路筛选、无缝零闪烁切换、可折叠时间轴 HUD 与合规版权声明，并移除冗余「免费 · 免 Key」标签。
  2. **在线地图弹窗精修与自动隐藏网格**: 透明度滑块缩短至 `120 px` 并在右侧补充「加载后仍可调节」说明；勾选 `Google 2D Maps` 时将代理/BYOK 与访问口令区域直接嵌入该卡片内；加载任何在线 2D/3D 地图时自动关闭 `Viewport Grid` 并同步设置开关状态。
  1. **Esri World Imagery Wayback Integration**: Added keyless historical satellite imagery as the 3rd 2D basemap layer (24h cached 200-release catalog), Singapore local-change chain filtering, seamless release swapping, collapsible timeline HUD, and Esri attribution, removing the redundant free/keyless badge.
  2. **Online Maps Modal Polish & Auto-Hide Grid**: Compacted opacity sliders (`120 px`) with inline post-load adjustment hints, mounted Google proxy/BYOK authentication directly inside the Google 2D card when checked, and automatically disabled `Viewport Grid` (syncing its toggle) when loading any online 2D/3D map.

- **顶栏精简、穿透 X-Ray 高亮、无裁切 3D 指南针与全局抗摩尔纹 / Topbar Polish, X-Ray Cycle Pick, Unclipped 3D Compass & Global Anti-Moiré**
  1. **顶栏与按钮精修**: `Model Compare` 合并入 `Open ▾` 下拉菜单并更新英文文案；移除独立 `Demo Model` 按钮；`Settings` 增加双语文字标签、恢复空心线框齿轮图标并接入 Stage 2 图标压缩与 Stage 3 溢出菜单；修复 `⋮` 按钮在桌面端误显问题。
  2. **穿透循环选择双层 X-Ray 高亮**: 开启 `Selection Cycle` 时启用互斥双 Pass 高亮——可见部分维持正常高亮（`LessEqualDepth`），被遮挡部分采用 `GreaterDepth`、`FrontSide` 与暗淡低透明度透视显示，实时响应高亮色/透明度调节与开关切换。
  3. **无裁切 3D 指南针与平滑四元数过渡**: 画布扩至 `136×136` 无裁切并居中保留 `96×96` 玻璃圆球，外缘 `N/S/E/W` 改为球外 Billboard 精灵消除遮挡裁切；统一 Gizmo 黄悬停高亮；中心点击转全局俯视，四方内指针点击转保持当前视野的局部俯视（所点方向朝上），外环/字母支持 `±15°` 四正容错吸附水平立面并采用四元数球面插值平滑绕点旋转。
  4. **全局密集贴图自动抗摩尔纹**: 对模型与地图纹理开启硬件各向异性过滤（最高 `16×`）、强制三线性 Mipmap 并钳制过高 `bumpScale`，同时通过共享 `onBeforeCompile`（`bimscope_antimoire_v1`）基于 `dFdx/dFdy` 在高频采样区间平滑提升 Mip LOD 偏置并衰减凹凸/法线扰动。
  1. **Topbar & Button Refinements**: Merged `Model Compare` into the `Open ▾` dropdown (updating EN label), removed the standalone `Demo Model` button, gave `Settings` a fixed-width text label with a hollow wireframe gear icon participating in Stage 2–5 compaction, and fixed `#btn-mobile-more` visibility on desktop.
  2. **Dual-Pass X-Ray Highlight in Selection Cycle Mode**: When `Selection Cycle` is enabled, selection overlays render mutually exclusive visible (`LessEqualDepth`) and occluded (`GreaterDepth`, `FrontSide`, negative `polygonOffset`, dimmed/translucent) passes across meshes, lines, and points, updating live on style or toggle changes.
  3. **Unclipped 3D Compass & Quaternion Slerp Tween**: Expanded compass canvas to `136×136` unclipped with a centered `96×96` glass sphere and outer billboard `N/S/E/W` sprites; added Gizmo-yellow hover highlights; center clicks fit global plan, inner pointers rotate local plan (clicked direction up, preserving scope), outer ring/labels snap `±15°` to cardinal elevations with scope preserved, and transitions use quaternion slerp orbiting smoothly around `controls.target`.
  4. **Global Texture Anti-Moiré**: Enabled up to `16×` hardware anisotropic filtering, trilinear mipmaps, and clamped `bumpScale`, plus a shared `onBeforeCompile` shader hook (`bimscope_antimoire_v1`) using `dFdx/dFdy` to smoothly apply Mip LOD bias and fade bump/normal perturbations at high UV frequencies.

### 多文件顺序拖入、Settings 性能设置与排版对齐、柔和线性 AO、顶栏 5 级压缩与 3D 指南针外环水平锁定 / Multi-File Sequential Loading, FPS Settings & Alignment, Soft Linear AO, 5-Stage Topbar Compaction & Compass Ring Horizontal Lock
- **多文件加载与大文件门槛升级 / Multi-File Loading & Raised Size Thresholds**
  1. **大文件提示门槛上调**: 单文件常规提示由 `50 MB` 提升至 `100 MB`、超大警告由 `150 MB` 提升至 `300 MB`，多文件一次拖入/多选按总大小 `> 500 MB` 统一提示一次。
  2. **多文件顺序队列加载（`loadFileQueue`）**: 支持一次拖入（或文件选择框多选）多个 IFC/GLB/FBX/DAE/OBJ/DXF/KML/GeoJSON/LandXML/Shapefile 独立模型并自动保留伴随文件（`.mtl` / `.dbf/.prj/.cpg` / 贴图），拖入上半区「新场景」由第 1 个有效文件清场并自动顺序追加其余模型，保持连续 `[i/N]` 进度条、取消中止、贴图弹窗暂停与加载完统一 `fitView()`；仅含子目录或 `metadata.xml` 的实景文件夹保留合批模式。
  1. **Raised Large-File Warning Thresholds**: Increased single-file notices from `50 MB → 100 MB` (moderate) and `150 MB → 300 MB` (critical), with a single upfront `> 500 MB` batch warning for multi-file drops/picks.
  2. **Sequential Multi-File Loading (`loadFileQueue`)**: Supports dropping or selecting multiple standalone models across IFC/GLB/FBX/DAE/OBJ/DXF/KML/GeoJSON/LandXML/Shapefile while pairing companion assets (`.mtl`, `.dbf/.prj/.cpg`, textures); dropping onto the upper "New Scene" zone clears once for the first valid file and sequentially appends the rest with continuous `[i/N]` progress, cancellation, texture-modal pausing, and a unified `fitView()`, reserving `loadMultiModelFolder` for subfolder/`metadata.xml` reality batches.

- **Settings 性能选项、排版统一与柔和线性 AO / FPS Settings, Layout Alignment & Soft Linear AO**
  1. **Settings 新增 3 项实时帧率选项**: 在 `VISUAL SETTINGS` 新增 `Resolution`（`Low 0.75×` / `1×` / `Auto`）、`3D Tiles Detail`（`Low` / `Med` / `High` 缩放 3MX 与 3D Tiles `maxSSE`）与 `Fast Orbit` 交互降级开关，全部即时生效并持久化至 `localStorage`。
  2. **Settings 面板精修与快捷键迁入**: 修复标题栏被覆盖导致的底距缺失；顶栏快捷键速查按钮迁入 `Shortcuts` 字样右侧；`Edge Lines` 合并为单行并与 `Highlight Opacity` 共用 4 列 Grid 垂直对齐；全部 6 组分段按钮（含 `Theme` 与 `Shortcuts`）统一 `168 px` 等宽对齐、精简文案（`Adv.` / `快速` / `高级` / `静止`）并锁定中英文行高与按钮高度。
  3. **柔和线性衰减 GTAO**: 移除 `ao_engine.js` 前 `70%` 半径平顶满值区与 `acos` 非线性畸变，改为从 `0` 距离起算的连续线性地平线衰减，取消 `pow(ao, 1.15)` 指数压暗改为 `mix(1.0, rawAo, 0.52)`，最暗下限由 `0.42` 提至 `0.70` 并扩展为 4-tap 双边模糊，彻底消除墙角“堆积感”。
  1. **Three Live FPS Visual Settings**: Added `Resolution` (`Low 0.75×` / `1×` / `Auto`), `3D Tiles Detail` (`Low` / `Med` / `High` scaling `maxSSE` for 3MX & 3D Tiles), and `Fast Orbit` toggle to `VISUAL SETTINGS`, all applied live and persisted in `localStorage`.
  2. **Settings Panel Polish & Shortcuts Button Migration**: Fixed header bottom-spacing cascade bug; moved the Shortcuts cheatsheet button beside the `Shortcuts` label; merged `Edge Lines` into a single row aligned via a shared 4-column CSS Grid with `Highlight Opacity`; standardized all 6 segmented controls (`Theme` through `Shortcuts`) to uniform `168 px` grids with concise labels (`Adv.`) and fixed EN/ZH row/button heights.
  3. **Soft Linear-Falloff GTAO**: Removed the inner `70%` flat plateau and non-linear `acos` distortion in `ao_engine.js`, switching to continuous linear horizon-angle attenuation from `dist = 0`, replacing `pow(ao, 1.15)` with `mix(1.0, rawAo, 0.52)`, raising the darkest floor from `0.42 → 0.70`, and widening bilateral blur to 4-tap to eliminate corner pile-up.

- **顶栏中英文稳态、5 级压缩与 3D 指南针外环水平锁定 / Topbar Bilingual Stability, 5-Stage Compaction & Compass Ring Lock**
  1. **顶栏右侧固定宽度与 5 级压缩顺序**: 锁定顶栏右侧按钮中英文等宽以消除切语抖动；中文快速视图改为单字 `北 南 东 西`；窄屏压缩升级为 5 级，优先将菜单内 5 项归入 `⋮` 按钮（平时隐藏），最后才将快速视图下浮至 3D 视口。
  2. **3D 指南针俯视图修复与外环水平锁定**: `True3DCompass.update()` 改为直接四元数同步，彻底修复点击中心 `TOP` 时指针未转正北即停住的问题；外侧圆环支持 Gizmo 亮黄色（`#ffea00`）悬停高亮、单独拖动绕竖轴水平旋转及点击水平转向对应方位角；处于外环水平视角或从 NSEW 经外环水平旋转后，指南针下半空位显示锁图标，点击锁定正交水平视角（仅允许平移）。
  1. **Fixed Bilingual Topbar Widths & 5-Stage Compaction**: Locked right-side navbar button widths across EN/ZH switches, shortened Chinese NSEW labels to single characters (`北 南 东 西`), and upgraded topbar compaction to 5 stages that collapse the 5 menu items into the `⋮` button before floating Quick Views into the 3D viewport.
  2. **3D Compass Plan-View Fix & Outer-Ring Horizontal Lock**: Switched `True3DCompass.update()` to direct quaternion sync so clicking `TOP` smoothly completes rotation to North; added Gizmo-yellow (`#ffea00`) outer-ring hover highlight, independent vertical-axis yaw dragging, and ring-click horizontal azimuth switching, surfacing a lower-half compass lock button to lock any custom horizontal elevation to Orthographic pan-only mode.

### 大型 IFC 加速解析与 4 阶段进度条、Web Worker 轮廓线、迭代式 CSG、RTC 抗闪烁与闭合实体单面剔除 / Fast Large-IFC Engine, 4-Stage Progress, Worker Edges, Iterative CSG, RTC Anti-Z-Fighting & Closed-Solid Culling
- **大型 IFC 加载加速与真实进度条 / Large-IFC Loading Speedup & Accurate Progress Bar**
  1. **STEP 解析与构网提速约 3×**: 引入线性 STEP 分词器、`entitiesByType` 按类型分桶、`getParsedArgs` / `_pointCache` / `_placementMatrixCache` 缓存、切片版 `parseArgs`、`extractRefIds` 快速扫描与免全量解析的 `discoverProducts`；属性集/数量集改为按需惰性解析（per-model `_ifcPropStore`），`computeCreasedNormals` 与 `weldGeometry` 全面去除热点字符串拼接，解析完毕立即释放临时实体索引缓存（183 MB / 3.34M 实体实测解析+构网从 `22.9 s` 降至 `7.8 s`）。
  2. **4 阶段真实耗时进度条与性能画像**: 加载条重新校准为 `[1/4]` 文件读取（0\~5%）、`[2/4]` 解析与索引（5\~30%）、`[3/4]` 几何构网（30\~88%，按复杂度加权）、`[4/4]` GPU 批处理（88\~100%，异步分片 `buildRenderBatchesAsync` / `setModelAsync`），显示实时百分比与已用时间；新增角落 `#bg-task-pill` 后台任务状态胶囊及 `[BIM Scope IFC Load Profile]` 控制台耗时统计。
  1. **\~3× Faster STEP Parsing & Geometry Build**: Introduced a linear STEP tokenizer, `entitiesByType` bucketing, cached `getParsedArgs` / `_pointCache` / `_placementMatrixCache`, slicing `parseArgs`, `extractRefIds`, and fast `discoverProducts`; moved Pset/Qset resolution to lazy on-demand per-model `_ifcPropStore`, eliminated hot-path string allocations in `computeCreasedNormals` and `weldGeometry`, and immediately released temporary entity caches upon completion (183 MB / 3.34M-entity IFC parse+build reduced from `22.9 s` to `7.8 s`).
  2. **Wall-Clock 4-Stage Progress Bar & Load Telemetry**: Rebalanced loading progress across `[1/4]` Read (0\~5%), `[2/4]` Parse/Index (5\~30%), `[3/4]` Complexity-Weighted Geometry Build (30\~88%), and `[4/4]` Async GPU Batching (88\~100% via `buildRenderBatchesAsync` / `setModelAsync`) with live percentage and elapsed timer, corner `#bg-task-pill` background indicator, and `[BIM Scope IFC Load Profile]` console profiling.

- **后台 Web Worker 轮廓线提取与迭代式 CSG 加固 / Background Web Worker Edges & Iterative CSG Hardening**
  1. **修复 100% 进度卡死与后台 Worker 提速 9×**: 新增 `_isEdgeEligibleMesh` 跳过 `StaticMaterialBatch` / `InstancedBatch` 与超密网格（`>15,000` 面），彻底解决后台构边阶段页面假死；以整数哈希 `_extractArchitecturalEdgesRaw` 替代字符串键拼接（耗时从 `4,963 ms` 降至 `546 ms`，单构件峰值从 `1,496 ms` 降至 `14 ms`），并通过内联 Blob Web Worker 零拷贝 Transferable 异步计算（兼容 rAF 降级）叠加旋转期 LOD（总线段 `> 800,000` 时相机移动暂隐轮廓线，静止 `160 ms` 后恢复）。
  2. **迭代式 IFCCSG 与互不相交洞口合批（零栈溢出）**: `Plane.splitPolygon` 子多边形继承父平面法向、新增 `cleanPolygonVertices` 剔除退化微片，所有 BSP `Node` 递归改写为显式迭代栈并启用平衡枢轴抽样；对同一宿主构件上 AABB 互不相交的多个洞口执行贪心合批布尔减，辅以 `maxPolys: 50000` 与 `1500 ms` 护栏及汇总日志，复杂大模型 CSG 栈溢出报错从 `116` 条降至 `0` 条。
  1. **Fixed 100% Tab Freeze & 9× Faster Worker Edge Extraction**: Added `_isEdgeEligibleMesh` to skip `StaticMaterialBatch` / `InstancedBatch` and ultra-dense meshes (`>15,000` tris), resolving the 100% browser deadlock; replaced string-key edge extraction with integer-hashed `_extractArchitecturalEdgesRaw` (`4,963 ms → 546 ms`, max single mesh `1,496 ms → 14 ms`) running in an inline Blob Web Worker with zero-copy Transferables (rAF fallback) plus Orbit LOD hiding `MergedEdgeLines` during camera motion when total segments exceed `800,000` (restoring after `160 ms`).
  2. **Iterative IFCCSG & Disjoint Multi-Opening Batching (Zero Stack Overflows)**: Inherited parent `polygon.plane` across `Plane.splitPolygon`, added `cleanPolygonVertices`, converted all BSP `Node` traversals to iterative stacks with balanced pivot sampling, and batched pairwise-disjoint opening AABBs per host with `maxPolys: 50000` / `1500 ms` guardrails, reducing CSG errors from `116` to `0`.

- **SVY21 相对中心（RTC）抗闪烁与全格式闭合实体单面剔除 / SVY21 RTC Anti-Z-Fighting & Universal Closed-Solid Culling**
  1. **Float64 RTC 原点偏移、BIM 语义深度分层与智能近裁剪面**: `buildRenderBatches` / `buildRenderBatchesAsync` / `generateModelEdges` / `generateModelEdgesAsync` 统一改为以模型包围盒中心为局部原点的 Float64 相对中心（RTC）坐标，将 SVY21 大坐标模型局部坐标从 `34,896 m` 降至 `201 m`（Float32 精度从 `3.91 mm` 提升至 `0.015 mm`），配合非负 BIM 语义 `polygonOffset` 深度分层与基于缓存包围盒的 `updateAdaptiveNearClip`，显著压制共面幕墙板与阴影边缘闪烁。
  2. **基于高斯散度的闭合实体 `FrontSide` 自动背面剔除**: 新增 `analyzeClosedSolidRange` 高斯散度闭合度量与 `flipTriangleRange` 反向绕序自动修复，覆盖 IFC 单/多材质子网格（实测 `81.8%` 闭合子组启用 `FrontSide`）及 GLB/GLTF/FBX/DAE（跳过 OBJ、倾斜摄影、蒙皮网格、镜像负行列式、半透明/AlphaTest 及与开放壳共享的材质），进一步降低片元过绘并消除薄板自闪烁。
  1. **Float64 RTC Offsets, BIM Depth Layering & Smart Near Clip**: Rebased `buildRenderBatches`, `buildRenderBatchesAsync`, `generateModelEdges`, and `generateModelEdgesAsync` to Float64 Relative-To-Center (RTC) coordinates around each model's bounding center (reducing SVY21 local vertex coords from `34,896 m` to `201 m` and Float32 quantization from `3.91 mm` to `0.015 mm`), paired with non-negative BIM semantic `polygonOffset` layers and cached-box `updateAdaptiveNearClip` to suppress coplanar cladding and shadow-edge shimmer.
  2. **Gauss-Verified Closed-Solid `FrontSide` Backface Culling**: Added `analyzeClosedSolidRange` Gauss divergence closure detection and automatic `flipTriangleRange` winding repair across IFC single/multi-material sub-groups (`81.8%` closed sub-groups switched to `FrontSide`) and GLB/GLTF/FBX/DAE (safely skipping OBJ, photogrammetry, skinned meshes, mirrored negative-determinant transforms, transparent/alphaTest, and materials shared with open shells), reducing fragment overdraw and thin-plate self-Z-fighting.

---

## [v2.261223] - 2026-12-23

### 动态视口阴影聚焦、透明度平滑修复、剖切面表面贴合与 SVY21/非水密断面填充加固 / Dynamic Shadow Frustum, Smooth Opacity, Surface-Aligned Section Plane & Stencil Capping Fixes
- **渲染与透明度修复 / Rendering & Opacity Fixes**
  1. **动态视口聚焦阴影与墙底漏光修复**: 阴影视锥体改为随镜头与目标点动态聚焦（透视 `1.9×`、正交 `1.45×` 保守余量覆盖邻近视野外投影体，`near / far` 仍覆盖全模型深度防止高处屋顶/墙体被裁切），并在光空间按纹素对齐、分档量化视锥大小以防止平移闪烁；切换为支持 `shadow.radius = 2.5` 柔化过滤的 `THREE.PCFShadowMap`，收紧 `bias = -0.00025`、`normalBias = clamp(texelSize * 0.45, 0.004, 0.035)`，同时将实心结构构件 `shadowSide` 改回 `THREE.FrontSide`，显著改善边缘锯齿与墙板接缝漏光。
  2. **透明度 95% → 94% 跳变修复**: `setModelOpacity` 与 `setElementOpacity` 在透明度 `< 100%` 时统一关闭 `depthWrite`（`100%` 恢复原始 `depthWrite`），消除 `95% → 94%` 阈值处的深度写入突变。
  1. **Dynamic Viewport-Focused Shadows & Joint Light-Leak Fix**: Added `updateShadowFrustumForCamera` with conservative margins (`1.9×` perspective, `1.45×` ortho) while keeping `near / far` spanning the full model depth, snapped to shadow texels with quantized sizing to avoid swimming; switched to `THREE.PCFShadowMap` (`radius = 2.5`), tightened `bias = -0.00025` and `normalBias = clamp(texelSize * 0.45, 0.004, 0.035)`, and reverted solid structural meshes to `shadowSide = THREE.FrontSide` to reduce rough edges and wall-base light leaks.
  2. **Opacity `95% → 94%` Discontinuity Fix**: Set `depthWrite = false` consistently for all `< 100%` opacity steps in both `setModelOpacity` and `setElementOpacity` (restoring original `depthWrite` at `100%`), eliminating the abrupt depth-write pop between `95%` and `94%`.

- **剖切面交互与断面填充加固 / Section Plane Interaction & Capping Hardening**
  1. **右键 “Enable Section Plane Here” 自动贴合表面**: 新增 `pick3DSurfaceAtRay` 世界空间面法线拾取（含 3D Tiles `ignoreClipping` 参数），剖切面激活时自动与所指模型表面共面/相切，保留法线朝向模型内部（箭头朝向相机）并微偏 `8 mm` 避免刚点击的表面瞬间被切掉；无三角法线（如点云）回退为水平 `Z` 切面。
  2. **中心白球独立拖拽贴合与拾取修复**: 拖动中心白球（`translateCenter`）时隐藏旋转环、半透明剖切面及边框，仅保留中心原点与箭头并实时贴合光标下方表面法线（忽略当前剖切面防止闪烁，空白处保持上一姿态），松手后恢复全部控件并提交新剖切面；同时将箭头隐形点击圆柱缩短至 `y = 0.34 \~ 1.62`、收紧旋转环点击管径并新增 `prioritizePlaneGizmoHits` 优先拾取中心白球，解决各视角误选箭头或旋转环的问题。
  3. **SVY21 大坐标模型断面填充偏移修复**: 将 `planeCapMesh` 中心由 `coplanarPoint`（距世界原点最近点）改为模型包围盒中心在剖切面上的投影，彻底修复新加坡 SVY21 等远离原点 `33 \~ 35 km` 的模型断面填充丢失问题。
  4. **非水密/混合绕序构件模板填充排除**: 新增按 `geometry.uuid` 缓存的 `isGeometryWatertightForStencil` 有向边净计数检测（相对包围盒 `0.5 mm` 量化），自动将存在开放边界或混合/反向绕序的缺陷壳体（如部分 `IfcFaceBasedSurfaceModel`）排除出 stencil 模板填充，彻底消除整根构件被刷成填充色的问题，同时保留正常剖切与深色轮廓线。
  1. **Surface-Aligned “Enable Section Plane Here”**: Added `pick3DSurfaceAtRay` world-space normal picking (with `ignoreClipping` support for 3D Tiles), automatically aligning the section plane coplanar/tangent to the clicked surface with retained normal pointing into the model (arrow facing camera) and an `8 mm` backoff offset; falls back to horizontal `Z` when face normals are unavailable.
  2. **Center Origin Surface-Align Drag & Picking Fix**: Dragging the white center knob (`translateCenter`) hides rotation rings, cutting plane mesh, and borders (showing only knob and arrow) while preview-aligning to hovered surfaces (ignoring active clipping to avoid flicker and holding last pose over empty space), committing on release; trimmed arrow hit cylinder to `y = 0.34 \~ 1.62`, tightened plane ring hit tubes, and added `prioritizePlaneGizmoHits` so the white origin is reliably pickable from all angles.
  3. **SVY21 / Offset Model Capping Placement Fix**: Positioned `planeCapMesh` by projecting `boundsCenter` onto the active cutting plane instead of using the world-origin `coplanarPoint`, fixing missing section hatching on georeferenced models offset `33 \~ 35 km` from world origin.
  4. **Watertight Stencil Capping Guard**: Added cached `isGeometryWatertightForStencil` directed-edge balance checking (`0.5 mm` quantization relative to geometry min) to exclude open or mixed-winding shells (e.g., certain `IfcFaceBasedSurfaceModel` exports) from the stencil capping pass, preventing full-member hatch flooding while keeping normal clipping and dark cut-contour outlines intact.

---

## [v2.261222] - 2026-12-22

### 在线 2D 地图、自适应顶栏/面板、等比线宽、数值拖拽控件与阴影质量全面优化 / Online 2D Maps, Adaptive UI, Proportional Lineweight, Number Scrubber & Shadow Polish
- **在线地图与 3D Tiles 体验升级（WWBIM Scope 专属） / Online Maps & 3D Tiles Upgrades (WWBIM Scope Exclusive)**
  1. **OneMap 方向修复与代理防护**: 修复 WebGL `ImageBitmap` 忽略 `flipY` 导致的 OneMap 瓦片上下倒置问题（改为 `flipY = false` + 左上原点 UV），并补充 `createSession` 并发去重与 `403 FORBIDDEN_PATH` 一次性提示保护。
  2. **弹窗排版精简与默认体验**: Online Maps 弹窗内所有输入栏（`Access Passcode` / `Google API Key` / `Access Token` / `Asset ID`）改为标题与输入框同行对齐；`"Own API Key"` 更名为 **`Bring Your Own Key (BYOK)`**（`自带密钥 (BYOK)`），去除 `Access Passcode` 下方冗余说明；`2D Maps` 页精简标题为 `Google 2D Maps` 与 `OneMap`，透明度滑块改为「标签 — 滑块 — 百分比」排版，默认仅勾选免费 `OneMap`（100% 不透明度）并自动隐藏鉴权与密钥存储行，勾选 `Google 2D Maps` 后 `OneMap` 自动降至 55% 叠加。
  1. **OneMap Orientation Fix & 403 Hardening**: Fixed upside-down OneMap tiles caused by WebGL `ImageBitmap` ignoring `flipY = true` (switched to `flipY = false` with top-left UVs) and added in-flight `createSession` deduplication plus one-time `403 FORBIDDEN_PATH` warning guards.
  2. **Inline Modal Layout, BYOK Naming & Default OneMap**: Aligned all Online Maps inputs inline with their labels; renamed `"Own API Key"` to **`Bring Your Own Key (BYOK)`** and removed the redundant `Access Passcode` hint; simplified `2D Maps` titles to `Google 2D Maps` and `OneMap`, laid out opacity rows as `Opacity — slider — %`, and defaulted to free `OneMap` only (100% opacity, hiding credential/storage rows until `Google 2D Maps` is checked, which auto-sets `OneMap` to 55%).

- **视口、交互与矢量/阴影渲染提升 / Viewport, Interaction, Vector & Shadow Improvements**
  1. **Viewport Grid 1 km 自动淡出**: 视口参考网格在 `700 m \~ 1 km` 间平滑淡出（兼容宽视野正交视图），切换主题保留用户开关状态。
  2. **顶部栏 4 级渐进收起与滞回防抖**: 随窗口宽度按 `0 → 1 → 2 → 3 → 4` 逐级隐藏副标题/版本号/语言图标（保留 `中` / `EN`）、`Persp / Snap / Tools`、`Demo / Compare / Open Model`（补齐 `Demo` 图标），极窄时将快速视图下浮至 3D 视口顶部居中；引入 `18 px` 滞回死区与 `.probing-layout` 测量防抖，彻底消除边界抽搐。
  3. **左右面板 50% 阈值自适应与平滑动画**: 修复全局主题过渡覆盖 `width 0.25s` 导致的面板瞬间收放问题（同步保留平板端滑出动画）；将视口保护阈值收紧至 `50%`（先压缩至 `280 px`，再自动收起并在放宽后按原状态恢复）。
  4. **GPU 屏幕像素等比线宽（`1× \~ 8×`）**: 在所有含矢量线条的文件（DXF / KML / KMZ / GeoJSON / Shapefile / LandXML）主卡片透明度下方新增 `Lineweight` 滑块，基于 `InstancedBufferGeometry` + `InstancedInterleavedBuffer` 抗锯齿着色器等比放大原线宽（联动透明度、显隐与剖切面）。
  5. **视口底部中央上浮提示与定制数值拖拽控件**: 将全局加载/状态提示移至 3D 视口下方中央上浮淡出（最多保留 4 条、自动避让动画播放条、`pointer-events: none`）；以紧凑型 `BIMNumberScrubber` 替换检查器全部 9 个原生数字箭头，支持 **3ds Max 式上下拖 spinner**、**DaVinci Resolve 式左右拖数字区**、`Shift` `10×` / `Alt` `0.1×` 变速、`Esc`/右键撤销及右键 spinner 归零。
  6. **阴影质量与本地控制台清洁修复**: 阴影贴图按 GPU 能力升至 `4096 × 4096`、`shadow.radius = 2.0`，按 `texelSize` 动态计算 `normalBias`（搭配 `bias = -0.0004`）并收紧 `near / far`，封闭实体结构构件启用 `shadowSide = THREE.BackSide` 以消除斜向条纹、锯齿、地面波纹与墙根漏光；修复 `file:///` 下 `manifest.json` CORS 报错及 `demo_model.js` `Palette.slabs` 缺失警告，并全面更新 `README.md`、9 节 `User Guide` 与 6 步 `Tour`。
  1. **Viewport Grid 1 km Auto-Fade**: Fades the ground grid smoothly between `700 m \~ 1 km` (including wide Ortho views) while preserving user toggle state across theme switches.
  2. **4-Stage Progressive Topbar & Hysteresis**: Progressively compacts topbar labels (`中 / EN`, `Persp / Snap / Tools`, `Demo / Compare / Open Model` with new `Demo` icon) and floats Quick Views into the 3D viewport when narrow, using an `18 px` hysteresis deadband and `.probing-layout` to eliminate boundary flicker.
  3. **50% Panel Auto-Collapse & Smooth Width Animation**: Fixed global theme transitions overriding `width 0.25s` sidebar animations (including tablet drawers); tightened adaptive panel threshold to `50%` (narrowing to `280 px` before auto-collapsing and restoring cleanly when widened).
  4. **GPU Proportional Lineweight (`1× \~ 8×`)**: Added a `Lineweight` slider below `Opacity` for DXF / KML / KMZ / GeoJSON / Shapefile / LandXML using `InstancedBufferGeometry` + `InstancedInterleavedBuffer` screen-space anti-aliased lines synced with opacity, visibility, and clipping planes.
  5. **Bottom-Center Floating Toasts & Custom Number Scrubber**: Moved status toasts to bottom-center of the 3D viewport (max 4, `pointer-events: none`, lifts above animation bar); replaced all 9 Inspector native number spinners with compact `BIMNumberScrubber` supporting 3ds Max vertical spinner drag, DaVinci Resolve horizontal number drag, `Shift` `10×` / `Alt` `0.1×` speed modifiers, `Esc`/right-click cancel, and right-click spinner reset.
  6. **Shadow Quality, Console Fixes & Docs Sync**: Upgraded shadow map to adaptive `4096 × 4096` (`radius = 2.0`), tightened frustum `near / far`, scaled `normalBias` dynamically with world-space `texelSize` (`bias = -0.0004`), and enabled `shadowSide = THREE.BackSide` on solid closed structural meshes to eliminate acne, aliasing, ground moiré, and wall-base light leaks; fixed `file:///` `manifest.json` CORS errors and missing `demo_model.js` `Palette.slabs`; synced `README.md`, 9-section User Guide, and 6-step Guided Tour.

### 离线 KML / KMZ、ASCII DXF、GeoJSON、LandXML 与 Shapefile 支持 / Offline KML / KMZ, ASCII DXF, GeoJSON, LandXML & Shapefile Support
- **离线 KML / KMZ 与 ASCII DXF 支持 / Offline KML / KMZ & ASCII DXF Support**
  1. **KML / KMZ 解析与新加坡 SVY21 锚定**: 新增零依赖离线 `kml_loader.js`（复用 `fflate` 解压 `.kmz`），支持 `Folder` 分组、`Style`/`StyleMap` 颜色、点/线/孔洞多边形/拉伸体与标注开关；严格校验新加坡 SVY21 范围（全越界拒绝、部分跳过提示），支持 SHD 高程修正、`ΔRL` 微调并可直接作为在线 3D Tiles 场景锚点。
  2. **ASCII DXF 全常用图元解析**: 新增零依赖离线 `dxf_loader.js`，支持 `LINE`、`LWPOLYLINE`/`POLYLINE`（含圆弧 bulge）、`CIRCLE`、`ARC`、`ELLIPSE`、`SPLINE`、`POINT`、`3DFACE`、`SOLID`/`TRACE`、`MESH`、`INSERT` 嵌套块与 `TEXT`/`MTEXT`；保留图层显隐与 ACI/真彩色，默认 `Z-Up` 并支持单位缩放及超大坐标自动归零。
  3. **层级树、检查器与 3D 捕捉联动**: 矢量线段与点位接入左侧层级树、右侧检查器控制卡、动态射线拾取阈值与 `SnapEngine` 三维端点/中点/边线公垂线捕捉，双版本同步启用。
  1. **KML / KMZ Loader with Singapore SVY21 Anchoring**: Added zero-dependency `kml_loader.js` (using bundled `fflate` for `.kmz`), supporting `Folder` hierarchies, `Style`/`StyleMap` colors, points/lines/holed polygons/extrusions, and label toggles; enforces Singapore SVY21 bounds (rejecting out-of-bounds files or skipping partial outliers), adds SHD Correction and `ΔRL` tuning, and acts directly as an Online 3D Tiles anchor.
  2. **ASCII DXF CAD Loader**: Added zero-dependency `dxf_loader.js` supporting `LINE`, `LWPOLYLINE`/`POLYLINE` (bulge arcs), `CIRCLE`, `ARC`, `ELLIPSE`, `SPLINE`, `POINT`, `3DFACE`, `SOLID`/`TRACE`, `MESH`, nested `INSERT` blocks, and `TEXT`/`MTEXT` with layer grouping, ACI/TrueColor, default `Z-Up`, unit presets, and automatic large-origin rebasing.
  3. **Hierarchy Tree, Inspector & 3D Snapping Integration**: Wired vector layers/folders into the left Hierarchy Tree, dedicated right Inspector cards, dynamic raycaster line thresholds, and `SnapEngine` 3D ray-segment snapping across both editions.
  4. **DXF 曲线平滑细分、复合文字图集与 KML 默认精简标注**: 为 `ARC`/`CIRCLE`/`ELLIPSE`/`LWPOLYLINE` bulge/`POLYLINE` bulge 增加 5mm 最大弦高自适应细分（消除 `R=750m` 等大半径铁路/道路圆弧折线化）；补齐对齐 `TEXT`（`11/21/31`）、`ATTRIB`、`DIMENSION`（`*D` 匿名块）、`MULTILEADER` 与分块 `MTEXT` 解析，改用 2048×2048 平面纹理图集合批渲染（突破 800 上限并保留 CAD 旋转角度），DXF 控制卡新增 `ΔRL` 高程偏移；KML 点位标注默认关闭且尺寸精简至 `2.4 m`。
  4. **Smooth Adaptive DXF Curves, Full Annotations & Compact KML Labels**: Upgraded `ARC`/`CIRCLE`/`ELLIPSE`/`bulge` sampling to adaptive 5mm chord-error (sagitta) tessellation so large-radius civil/rail curves render smoothly; added aligned `TEXT` (`11/21/31`), `ATTRIB`, `DIMENSION` (`*D` blocks), `MULTILEADER`, and multi-chunk `MTEXT` rendered via batched 2048×2048 planar texture atlases (removing the 800-sprite cap and preserving CAD rotations) with DXF `ΔRL` elevation offset; defaulted KML point labels to OFF with a slimmer `2.4 m` height.
  5. **KML / KMZ 多级嵌套文件夹层级树支持**: 解析并保留 KML/KMZ 的 `<Document>` / `<Folder>` 多级路径（`structurePath`）并自动去重与文件名重复的根节点，升级左侧 `Structures` 虚拟树（`VirtualBimTree`）支持任意层级递归折叠/展开、父级联动显隐、祖先链搜索筛选与缩进样式，同时修复大数量角标（如 `6572 items`）换行挤压问题。
  5. **Nested KML / KMZ Folder Tree Support**: Preserved multi-level KML/KMZ `<Document>` / `<Folder>` paths (`structurePath`) while deduplicating root document names matching the filename; upgraded the left sidebar `VirtualBimTree` to support recursive nesting, cascading parent visibility toggles, ancestor-preserving search filtering, nested indentation styling, and non-wrapping item count badges.
  6. **DXF 不可见/图纸空间图元过滤、经典 LEADER 支持与定位/锚点一致性修复**: 解析并过滤 DXF 隐藏图元（组码 `60=1`）与图纸空间图元（组码 `67=1`），新增经典 `LEADER` 引线图元解析；以可见图层包围盒计算模型质心与 SVY21 锚点；统一 `detectActiveSvy21Anchor` 与在线 3D Tiles 的 `computeSGeoid09(...).inSingapore` 校验（杜绝“弹窗提示就绪但加载被拒”），并在 `fitView`/`zoomToBox` 中自动扩展远裁剪面以完整显示数公里级线路图纸。
  6. **DXF Invisible/Paper-Space Filtering, Classic LEADER & Anchor/Far-Clip Fix**: Honored DXF group codes `60=1` (invisible) and `67=1` (Paper Space) so hidden MicroStation/XREF entities no longer inflate bounding boxes to 50+ km; added classic `LEADER` entity support; computed model centroids and SVY21 anchors from visible layers; aligned `detectActiveSvy21Anchor` with `computeSGeoid09(...).inSingapore` so Online 3D Tiles never reports ready then rejects; and auto-expanded `camera.far` inside `fitView`/`zoomToBox` for multi-km alignment drawings.
  7. **新增离线 GeoJSON、LandXML 与 Shapefile 支持并统一放宽 SVY21 范围 +1 km**: 将全局 `isPointInSvy21Range`（`[0, 66000] × [14000, 61000]`）、`computeSGeoid09` 与 3D Tiles 裁剪边界统一外扩 1 km 缓冲；新增零依赖 `geojson_loader.js`（WGS84/SVY21 自动识别、simplestyle 配色、属性表）、`landxml_loader.js`（TIN 高程色带与三角网线框、含缓和曲线与竖曲线的路线、三维检查井与管段、测量点，兼容 N-E/E-N 顺序）与 `shapefile_loader.js`（支持 `.zip` 与散文件 `.shp`+`.dbf`+`.prj`+`.cpg`），双版本同步启用并统一右侧 GIS 控制卡。
  7. **Offline GeoJSON, LandXML & Shapefile Support with +1 km SVY21 Buffer**: Expanded all Singapore SVY21 guards (`isPointInSvy21Range` -> `[0, 66000] × [14000, 61000]`, `computeSGeoid09`, and 3D Tiles culling) outward by 1 km; added zero-dependency `geojson_loader.js` (WGS84/SVY21 auto-detect, simplestyle colors, properties), `landxml_loader.js` (TIN surfaces with elevation ramp & wireframe toggles, alignments with clothoid spirals & vertical profiles, 3D manholes/pipes, CgPoints, auto N-E/E-N swap), and `shapefile_loader.js` (`.zip` & loose `.shp`+`.dbf`+`.prj`+`.cpg`) across both editions with a unified Inspector GIS control card.
  8. **触屏多指手势与三档响应式布局（桌面 / 平板 / 手机）**: 原生零依赖支持单指拖拽旋转 Orbit（左下角框选按钮切换框选）、双指平移与捏合缩放、三指拖拽原地环顾、单指轻点/双击与 500 ms 长按右键菜单；将原右侧面板顶部设置卡整体迁入 `Tools -> 设置` 新页签；平板端（641 \~ 1024 px）默认收起左右栏并改为浮层滑出；手机端（≤640 px）采用精简顶部栏（收纳「更多」菜单）+ 底部四键导航（层级 / 属性 / 工具 / 视图）+ 可拖拽上弹抽屉（50% ↔ 85% / 下滑关闭）。
  8. **Multi-Touch Gestures & 3-Tier Responsive Layout**: Added zero-dependency multi-touch controls (1-finger orbit or box select via bottom-left FAB, 2-finger pan & pinch zoom, 3-finger look around, tap/double-tap, 500 ms long-press context menu); moved the Inspector top preferences card into a new `Tools -> Settings` tab; added tablet overlay sidebars (641 \~ 1024 px, collapsed by default) and phone layout (≤640 px) with a compact top bar + More menu, 4-tab bottom navigation (`Tree / Inspect / Tools / Views`), and draggable Bottom Sheets (50% ↔ 85% / swipe down to close).
  9. **修复触屏点击选中后全屏高亮色闪烁与 resize 重复绑定**: 全局及 3D 画布（修正 `#viewer-canvas` 为 `#canvas3d`）禁用原生 `-webkit-tap-highlight-color` 与 `-webkit-touch-callout`；在 `mousemove`、`mouseup`、`dblclick`、`contextmenu` 及 3D 罗盘悬停中拦截触屏后的浏览器合成兼容鼠标事件（避免触发 `cursor: pointer` 导致的整屏点击高亮闪烁及重复响应）；移除 `resize` 中重复调用的 `initTouchAndResponsiveUI()` 并增加幂等保护。
  9. **Fixed Full-Screen Touch Tap-Highlight Flash & Resize Listener Leak**: Disabled native `-webkit-tap-highlight-color` and `-webkit-touch-callout` globally and on `#canvas3d` / `#viewport-container` / `#compass-container` (fixing the `#viewer-canvas` selector typo); suppressed post-touch browser-synthesized `mousemove` / `mouseup` / `dblclick` / `contextmenu` events and touch hover cursor changes in `True3DCompass` so `cursor: pointer` never triggers full-screen tap highlights or double actions; removed the duplicate `initTouchAndResponsiveUI()` call on `resize` and added an idempotency guard.
  10. **修复在线 Google 3D Tiles 视口卡死、新增全岛 AOI 与逐瓦片 SGeoid09 修正**: 补全 `_isNodeWithinOnlineBounds()` 中缺失的 `const Geo = global.BIMGeoTransform;`（修复加载半径 `< 50 km` 瓦片时抛出 `ReferenceError: Geo is not defined` 导致 `animate()` 在 `renderer.render()` 前中断、仅指南针响应的故障）；在线 3D Tiles 弹窗与右侧面板 AOI 半径新增「全岛 / All SG」档位（`0`，保留新加坡 SVY21 边界校验与 SSE/LRU 保护）；为新加坡 ECEF 瓦片补充逐瓦片 SGeoid09 高程差微调（`ΔN = -(gm_tile - gm_anchor)`），并在切换 SHD 修正开关时重建瓦片矩阵。
  10. **Fixed Online Google 3D Tiles Freeze, Added All-SG AOI & Per-Tile SGeoid09 Correction**: Added missing `const Geo = global.BIMGeoTransform;` in `_isNodeWithinOnlineBounds()` (fixing `ReferenceError: Geo is not defined` that halted `animate()` before `renderer.render()`, leaving only the compass responsive); added an `All SG` (`0`) option to the online 3D Tiles modal and Inspector AOI radius controls while keeping Singapore SVY21 bounds and SSE/LRU eviction; added per-tile SGeoid09 delta-N height correction relative to the scene anchor and updated the SHD toggle to rebuild tile matrices cleanly.
  11. **相机可视范围升级为 1 \~ 100 km 阶段式滑块与高空动态 `near` 防闪烁**: 移除原 6 个快捷按钮，将 `Camera` 页签滑块改为 5 档阶梯滑块（`1 km / 5 km / 10 km / 30 km / 100 km 全岛`）并配可点击刻度标记；新增 `updateAdaptiveNearClip()` 随相机距地面/轴心高度动态调整 `perspectiveCamera.near` 以避免 100 km 视距下 Z-fighting；同步放开 `fitView` / `zoomToBox` / 触屏双指缩放远端上限至 `far` 联动，并在在线 3D Tiles 选择「全岛」时自动切至 `100 km`。
  11. **Upgraded Camera Visible Distance to 5-Step 1 \~ 100 km Slider & Adaptive `near` Clip**: Replaced the 6 preset buttons with a 5-stop discrete slider (`1 km / 5 km / 10 km / 30 km / 100 km All SG`) and clickable tick labels; added `updateAdaptiveNearClip()` to scale `perspectiveCamera.near` dynamically with camera clearance to prevent Z-fighting at 100 km far clip; unlocked `fitView`, `zoomToBox`, and touch pinch zoom-out caps to follow `far`, and auto-switched Visible Distance to `100 km` when selecting `All SG` in Online 3D Tiles.
  12. **新增双层在线 2D 地图底图（Google 2D + 新加坡 OneMap，WWBIM Scope 专属）与俯视锁定（双版本）**: 扩展 Cloudflare Worker 代理支持已鉴权 `POST /v1/createSession` 与 `GET /v1/2dtiles/*`；在「在线地图与 3D Tiles」弹窗新增 `2D 地图底图` 页签（支持无模型直接打开新加坡全岛、有 SVY21 模型自动对齐，3D Tiles 仍保留须先加载 SVY21 模型限制），支持同时叠加 Google 2D（卫星/混合/路网）与免费免 Key 的新加坡 OneMap（标准/灰底/夜间/地籍），独立进左树和右栏调节透明度/高程/样式；默认将 Google 3D Tiles（2h 50m）、Google 2D Maps（\~14 天）及代理临时令牌持久化至 `localStorage`（不存储原始 Key 或口令）并在弹窗展示剩余有效时间、失效自动重建；顶部 `Plan` 按钮下方新增弹出式挂锁按钮（未点击移开即消失），锁定后固定正交 `Ortho` 并禁止倾斜、仅允许绕竖轴水平旋转与平移缩放。
  12. **Dual-Layer Online 2D Basemaps (WWBIM Scope Exclusive) & Plan View Lock (Both Editions)**: Extended Cloudflare Worker proxy with authenticated `POST /v1/createSession` and `GET /v1/2dtiles/*`; added a `2D Maps` tab inside the Online Maps & 3D Tiles modal allowing simultaneous stacking of Google 2D (`Satellite / Hybrid / Roadmap`) and free keyless Singapore OneMap (`Default / Grey / Night / LandLot`) with or without an active SVY21 model (3D Tiles retains its SVY21 prerequisite), independent tree/inspector opacity, RL elevation, and style controls; persisted Google 3D Tiles (2h 50m), Google 2D Maps (\~14d), and proxy ephemeral tokens in `localStorage` (without raw keys/passcodes) with remaining-time display and auto-invalidation; added a pop-out padlock below the `Plan` Quick View button that locks Orthographic projection with tilt disabled and vertical-axis planar yaw rotation enabled (auto-unlocks on switching views or toggling the padlock).

---

## [v2.261221] - 2026-12-21

### 点云半透明过曝修复与 Google 3D Tiles 云端代理口令模式 / Point Cloud Translucency Fix & Google 3D Tiles Cloud Proxy Mode
- **Potree 点云透明度混合与深度测试修正 / Potree Point Cloud Blending & Depth Testing Fix**
  1. **消除降低透明度时的画面过曝发白**: 修正 `potree-core` 在未启用 EDL 且 `opacity < 1` 时默认切换为 `AdditiveBlending` 并关闭 `depthTest` 导致的重叠点云累加过曝问题；在 `PointCloudMaterial` 着色器更新钩子中改为标准 `NormalBlending` 并保持 `depthTest` 与 `depthWrite` 开启，使点云在 10% \~ 95% 任意透明度下保留真实色彩明度与前后遮挡关系。
  1. **Fixed Translucent Overexposure & Depth Culling**: Overrode `potree-core`'s `AdditiveBlending` and disabled `depthTest` fallback when `opacity < 1` (without EDL) inside `PointCloudMaterial.prototype.updateShaderSource`, restoring `THREE.NormalBlending` with `depthTest: true` and `depthWrite: true` so translucent point clouds (10% \~ 95%) preserve true colors and proper depth occlusion against BIM/reality models.

- **Google Earth 3D Tiles 云端代理口令鉴权支持（WWBIM Scope 专属） / Google Earth 3D Tiles Cloud Proxy & Passcode Auth (WWBIM Scope Exclusive)**
  1. **云端反向代理架构与口令模式**: 新增配套 Cloudflare Workers 反向代理源码（`Project/cloudflare-worker/`），将真实 Google API Key 隔离于云端 Secret，客户端先通过 `POST /auth` 校验团队访问口令换取 3.5 小时有效的 HMAC-SHA256 临时令牌（免除瓦片 `OPTIONS` 预检并严格遵循零跨用户缓存条款）。
  2. **双模式加载弹窗与配置联动**: 在线 3D Tiles 弹窗支持切换「云端代理（访问口令）」与「自备 API Key」，默认内置云端代理端点（只需输入口令），同时兼容 `https://` 网页与本地 `file://` 双击使用。
  1. **Serverless Reverse Proxy & Passcode Mode**: Added a companion Cloudflare Worker proxy (`Project/cloudflare-worker/`) keeping `GOOGLE_MAPS_API_KEY` and `PROXY_PASSCODE` exclusively in server-side secrets; clients authenticate once via `POST /auth` for a 3.5h HMAC-SHA256 ephemeral token enabling zero-preflight tile `GET` forwarding with zero cross-user caching.
  2. **Dual-Mode Modal & Config Wiring**: Updated the Google Earth 3D Tiles modal to switch between Cloud Proxy (Passcode) and Own API Key with a built-in proxy endpoint (passcode-only UX) across both hosted web and local `file://` usage.

- **视口参考网格开关与 SHD 高程修正文案统一 / Viewport Grid Toggle & SHD Correction Naming**
  1. **新增视口参考网格开关**: 在右侧检查器 `Shortcuts` 上一行新增默认开启的「视口参考网格 / Viewport Grid」开关，方便在浏览实景 3D Tiles 或点云时随时隐藏默认地面网格。
  2. **统一更名为 SHD 高程修正**: 将界面、在线 3D Tiles 弹窗、内置帮助手册与 `README.md` 中对用户可见的 `SGeoid09 Height Correction` / `SGeoid09` 文案统一调整为更直观的 `SHD Correction` / `SHD 高程修正`（内部计算函数名保持不变）。
  1. **Added Viewport Grid Toggle**: Added a default-ON `Viewport Grid` toggle above `Shortcuts` in the right Inspector panel to hide or show the default 3D ground grid on demand.
  2. **Unified SHD Correction Naming**: Renamed all user-facing `SGeoid09 Height Correction` / `SGeoid09` labels across the UI, online 3D Tiles modal, help guide, and `README.md` to `SHD Correction` / `SHD 高程修正` while keeping internal math identifiers unchanged.

---

## [v2.261214] - 2026-12-14

### Blender FBX 骨骼动画修复、3D Tiles 流畅调度优化与引导手册更新 / Blender FBX Skeletal Animation Fix, 3D Tiles Streaming Stability & Updated User Guide
- **Blender 导出的骨骼与同名子网格 FBX 动画修复 / Blender FBX Rigged & Duplicate-Name Mesh Animation Fix**
  1. **按节点唯一 UUID 精确绑定动画轨道**: 修复 `FBXLoader.js` 在解析 Blender 导出含骨骼与同名子网格（如吊车伸缩臂、支腿）的 FBX 文件时，因仅按节点名绑定导致网格局部变换覆盖父级骨骼轨道的缺陷，改用 `child.uuid` 绑定变换动画，消除加载瞬间扇形散开与姿态偏移。
  1. **UUID-Based Transform Track Binding**: Fixed `FBXLoader.js` resolving animation targets solely by `node.name` when Blender-exported FBX rigs share names between `Bone` nodes and child meshes, binding transform tracks by unique `child.uuid` so rigged cranes and machinery animate accurately from frame zero.

- **3D Tiles 流式调度防闪烁、半透明排序与场景重置修正 / 3D Tiles Streaming Anti-Flicker, Translucency & Scene Reset Fixes**
  1. **递归子树就绪判断与独立并发调度**: 优化 `REPLACE` 细化阶段对子瓦片索引与空结构节点的就绪校验，保持粗模父级可见直到网格就绪后再切换；拆分子请求调度与在线粗模锚点缓存保护，避免视角旋转与远近缩放时出现空白闪烁。
  2. **双层半透明深度排序与点云新建场景清理**: 调整半透明 3MX / 3D Tiles `depthWrite` 与分层 `renderOrder`，消除多模型半透明叠加时的视角闪烁；修复从上半区拖入点云以新场景打开时未同步清空已有 3MX / 3D Tileset 的问题。
  1. **Recursive Subtree Readiness & Coarse Cache Protection**: Replaced shallow child readiness checks so coarse parents remain visible until nested sub-tilesets and mesh geometry finish streaming, paired with prioritized JSON index scheduling and coarse-anchor LRU protection.
  2. **Translucent Depth Ordering & New-Scene Reset**: Normalized `depthWrite` and layered `renderOrder` for multi-tileset translucency, and ensured dropping a point cloud into the top half (New Scene) cleanly clears loaded 3MX / 3D Tilesets.

- **在线 Google Earth / Cesium 3D Tiles 叠加与引导手册更新 / Online 3D Tiles Overlay & Updated Onboarding Guide**
  1. **在线 3D Tiles 叠加（WWBIM Scope 专属）**: 支持自备 Google Maps API Key 或 Cesium ion Token 叠加 Google Earth 与 Cesium ion 3D Tiles，限定在新加坡 SVY21 场景锚点与可选 AOI 半径内加载并默认开启 SGeoid09 高程修正。
  2. **新版引导与使用手册同步**: 更新 `README.md`、v2 首次打开 6 步交互引导与 8 节内置帮助文档，覆盖多格式加载、点云 1M–10M 预算、3MX / 3D Tiles 坐标校准及穿透选择开关。
  1. **Online 3D Tiles Overlay (WWBIM Scope Exclusive)**: Added user-key overlay support for Google Photorealistic 3D Tiles and Cesium ion 3D Tiles constrained to active Singapore SVY21 anchors with SGeoid09 correction and selectable AOI radius.
  2. **Updated Onboarding Tour & Help Manual**: Refreshed `README.md`, the 6-step interactive tour (`v2`), and the 8-section User Guide covering Point Cloud 1M–10M tiers, 3MX / 3D Tiles SVY21 controls, split dropzone, and Selection Cycle.

---

## [v2.261213] - 2026-12-13

### OGC 3D Tiles 与 3MX 实景三维引擎、ContextCapture FBX 增强及双粒度版本规范 / OGC 3D Tiles & 3MX Reality Mesh Engine, ContextCapture FBX Enhancements & Dual-Granularity Versioning
- **OGC 3D Tiles 与 Bentley ContextCapture 3MX 实景三维流式引擎 / OGC 3D Tiles & Bentley ContextCapture 3MX Streaming Engine**
  1. **全离线 3D Tiles 与 3MX 实景加载**: 内置零后端 OGC 3D Tiles（`tileset.json` + `.b3dm` + 内嵌 Draco WASM 解码器）与 Bentley ContextCapture 3MX（`3MXBO` + 纯 JS LZMA / OpenCTM 多线程 Worker 池）动态 LOD 流式引擎，完整支持各级文件夹目录树、`metadata.xml` 与独立单块 Tile 加载。
  2. **默认 SVY21 世界坐标与新加坡 SGeoid09 大地水准面高程修正**: 自动识别 `SRSOrigin`、`EPSG:3414` 与 `IFCSITE` 地理参考并默认以 SVY21 真实工程坐标定位，支持浏览悬停实时坐标读数；内置新加坡 SGeoid09 椭圆高转 SHD 法定高程公式（$H_{\text{SHD}} = h - GM$）开关。
  3. **抗闪烁平滑 LOD 调度与左面板集成**: 采用多节点原子加载提交、20% LOD 滞回阈值与保留父级锚点层级的递归 LRU 缓存回收（默认 360 块），彻底消除视口旋转重影与方形空洞闪烁；同步接入左侧模型层级树（显隐、标签切换与右键菜单）。
  1. **100% Offline OGC 3D Tiles & 3MX Reality Streaming**: Built-in serverless OGC 3D Tiles (`tileset.json` + `.b3dm` + embedded Draco WASM) and Bentley ContextCapture 3MX (`3MXBO` + pure-JS LZMA / OpenCTM Worker pool) dynamic LOD streaming, supporting full directory trees, `metadata.xml`, and standalone tiles.
  2. **Default SVY21 World Alignment & SGeoid09 Vertical Datum Correction**: Auto-detects `SRSOrigin`, `EPSG:3414`, and `IFCSITE` georeferencing to align scenes in real-world SVY21 coordinates by default with live browse-mode coordinate readouts; integrates Singapore's official SGeoid09 ellipsoidal-to-SHD height correction formula ($H_{\text{SHD}} = h - GM$).
  3. **Anti-Flicker Atomic LOD Scheduling & Hierarchy Tree Integration**: Eliminates square holes and coarse/fine ghost overlaps during rotation via atomic multi-node commits, 20% LOD hysteresis, and ancestor-safe recursive LRU eviction (360-tile default budget); integrates tilesets directly into the left Hierarchy Tree (visibility toggles, tabs, and context menus).

- **ContextCapture FBX 递归目录装配与智能捕捉待机 / ContextCapture FBX Batch Loading & Smart Snap Standby**
  1. **多级子目录批量加载与轴向自适应修正**: 支持选入或拖入上级文件夹后递归加载所有子目录中的 FBX/GLB/DAE 模型，自动匹配同级目录贴图文件，并为支持格式提供独立的 `Y-Up` / `Z-Up` 坐标翻转及 `metadata.xml` SVY21 定位修正。
  2. **非测量模式默认待机捕捉**: 当未启用测量等需要几何吸附的工具时，3D 对象捕捉引擎默认保持关闭待机状态（`isSnapToolActive()`），避免日常浏览时的多余光标干扰。
  1. **Recursive Subfolder Batch Assembly & Per-Format Up-Axis Correction**: Loads FBX/GLB/DAE hierarchies recursively with automatic sibling texture matching, per-model `Y-Up` / `Z-Up` coordinate normalization, and `metadata.xml` SVY21 placement.
  2. **Context-Aware Snapping Standby**: Keeps 3D object snapping in standby/OFF outside active measurement tools (`isSnapToolActive()`) to keep normal viewport navigation distraction-free.

- **穿透选择开关、统一剖切盒与现代 Web 架构升级 / Cycle Pick Toggle, Unified Section Box & Modern Web Refactoring**
  1. **穿透选择开关与右键 Section Box 统一**: 在右侧检查器偏好面板提供「穿透选择（Selection Cycle）」可选开关（默认关闭）；移除右键菜单冗余的 Section Box 项，统一由 `Enable Section Box Here` 智能优先包围已选构件。
  2. **原生目录选择器、品牌升级与现代 Web 规范**: 采用 `showDirectoryPicker` 读取本地模型文件夹（消除浏览器误导性「上传」弹窗），同步 `color-scheme` 深浅主题、`findLast` 与 `replaceChildren` 等现代 DOM API；版本 A 品牌正式命名为 `WWBIM Scope`。
  1. **Optional Selection Cycle Toggle & Unified Section Box Context Action**: Added an optional Selection Cycle switch (default OFF) above Shortcuts in the right Inspector; consolidated context-menu sectioning into `Enable Section Box Here` prioritizing selected elements.
  2. **Native Directory Picker, Brand Rename & Web Modernization**: Adopted `showDirectoryPicker` for folder loading (avoiding misleading browser "Upload" dialogs), modernized theme `color-scheme` sync, `findLast`, and `replaceChildren`; renamed Edition A brand display to `WWBIM Scope`.

- **统一日期级发布版本标识与文档联动 / Unified Date-Based Public Versioning & Release Sync**
  1. **发布版本号规范与内置显示**: 统一输出 `<v1|v2>.<YYMMDD>` 日期级对外版本号至 HTML 元数据（`<meta name="version">`、`window.APP_VERSION`）、顶部品牌栏徽标、使用指南与快捷键底栏，同步贯通 `ChangeRelease.md`（自动按同日合并迭代记录）、`FEATURES.md` 及 GitHub 版本标签。
  1. **Public Versioning Standard & Embedded UI Display**: Standardized public version identifiers as `<v1|v2>.<YYMMDD>` across HTML metadata (`<meta name="version">`, `window.APP_VERSION`), navbar badge, User Guide header, and Shortcuts HUD footer, unified with same-day merged `ChangeRelease.md`, `FEATURES.md`, and GitHub release tags.

---

## [v2.261111] - 2026-11-11

### 双区拖拽追加加载、穿透选择与点云 10M 4 档预算滑条 / Dual-Zone Split Drag Loading, Cycle Pick & Point Cloud 10M Stepped Budget Slider
- **拖拽加载分区分屏交互与中英双语国际化 / Dual-Zone Split Drag Loading & Bilingual I18N**
  1. **拖拽分屏交互（新场景 vs 追加场景）**: 优化文件拖拽交互界面，将视口拖拽区域清晰划分为上下双区：上方区域为「在新场景中打开」（清空当前内容，作为新项目重新加载），下方区域为「追加到当前场景」（保留现有模型与点云，同时在场景中显示并追加至左侧文件树）。
  2. **中英双语国际化与视觉图标 2 倍放大**: 全面补全拖入提示词的英文国际化词条（`dropNewTitle`, `dropNewDesc`, `dropAppendTitle`, `dropAppendDesc`），并在语言切换时实时响应；上下两区提示图标尺寸放大至 2 倍，提升大屏高分显示器下的可读性与操作指引直观性。
  1. **Dual-Zone Split Drag Loading (Open in New Scene vs. Append to Scene)**: Overhauled file drop UX into clear top and bottom zones: top zone provides "Open in New Scene" (clears current scene and loads fresh project), while bottom zone provides "Append to Current Scene" (preserves existing models and point clouds, adding the dropped asset alongside existing ones).
  2. **Bilingual I18N & 2x Scaled Visual Icons**: Fully added English localization keys for both dropzone actions with real-time UI switching; enlarged zone icons by 2x for prominent visual guidance on high-resolution displays.

- **多次点击穿透选择与循环回环 / Multi-Click Penetrate / Cycle Selection & Wrap-Around**
  1. **视线重叠构件逐层穿透选择**: 针对三维视口中多重叠构件（如幕墙玻璃、内侧钢龙骨立柱、内部墙体），实现同一屏幕坐标邻域（$\Delta \le 4\text{px}$）连续点击穿透选择机制。系统沿相机视线射线逐层向内推进，依次选中更深层的实体构件。
  2. **构件去重与剖切面联动剔除**: 射线相交测试针对同一 Mesh 构件的前后表面自动按物理实体去重，确保每一跳均切换至全新的物理构件；自动结合剖切盒与剖切面（Section Plane / Box）状态，裁切剔除不可见的隐藏交点。
  3. **末层回环与自适应状态重置**: 当穿透至视线最深层构件后，再次点击自动无缝回环至最外侧首层构件（$1 \to 2 \to \dots \to N \to 1$）；鼠标位移超过 $4\text{px}$、平移/旋转/缩放视角或点击视口空白区域时，穿透状态即刻重置归零。
  1. **Sequential Deep Selection Along Raycast Sightline**: Implemented consecutive click penetration for stacked or occluded components (e.g. glass curtain $\to$ steel mullion $\to$ interior wall). Successive clicks within a $4\text{px}$ screen radius progressively cycle through deeper physical components.
  2. **Physical Mesh Deduplication & Section Plane Filtering**: Deduplicates front and back face hits on the same mesh entity to guarantee distinct physical components at every step; automatically filters out clipped intersections discarded by active section planes or boxes.
  3. **Wrap-Around Cycling & State Invalidation**: Seamlessly cycles back to the outermost layer after reaching the deepest element ($1 \to 2 \to \dots \to N \to 1$); automatically resets to base depth upon cursor movement $> 4\text{px}$, camera transformation, or canvas backdrop clicks.

- **跟随光标的磨砂玻璃 HUD 徽标反馈与修饰键保护 / Floating Frosted Glass HUD Badge & Modifier Key Protection**
  1. **光标动态跟随胶囊 HUD 徽标**: 穿透选择激活时在光标右下角弹出暗色半透明毛玻璃胶囊指示器：`🎯 穿透选择 2/3 · 构件名称`（英文界面显示 `🎯 Cycle Pick 2/3 · Element Name`），边缘环绕青色微光与阴影，1.5 秒无操作后自动平滑淡出。
  2. **修饰键多选原生保护**: 穿透选择仅在普通单选时生效；按住 `Ctrl` 加选/反选 或 `Shift` 减选构件时，保留原生多选操作逻辑，穿透深度状态自动复位。
  1. **Floating Frosted Glass Capsule HUD Badge**: Displays a dynamic, cursor-following capsule badge upon cycle pick (`🎯 Cycle Pick 2/3 · Element Name`), styled with frosted glass blur, cyan accent glow, and automatic 1.5s fade-out.
  2. **Modifier Key Multi-Select Guard**: Penetration cycling applies strictly to standard clicks; holding `Ctrl` (toggle/add) or `Shift` (subtract) preserves native multi-selection workflows while resetting penetration state.

- **点云预算 10M 上限扩展与 4 档离散步进滑条 / Point Cloud 10M Budget Expansion & 4-Tier Stepped Slider**
  1. **点云预算上限拓展至 10M（1000 万点）**: 针对复杂大场景激光测绘雷达点云，将点云渲染预算上限由 5M 提升至 10M（10,000,000 点），满足高配工作站与超精细测绘模型的高保真全景展现。
  2. **1M / 2M / 5M / 10M 四档离散吸附滑条**: 针对连续微调意义不大的实际体验，将右侧检查器滑动条重构为 4 个关键性能档位（1M 极速、2M 平衡默认、5M 高清、10M 极致）。
  3. **滑块磁吸拖拽与刻度标签点击直达**: 支持鼠标拖动滑块在 4 个档位间自动磁吸对齐，亦支持直接点击滑轨下方的 `1M` / `2M` / `5M` / `10M` 刻度标签瞬时切换；当前生效档位高亮显示，底层 Potree LRU 缓存与动态预算自动联动。
  1. **Point Budget Upper Limit Expanded to 10M (10,000,000 pts)**: Expanded maximum point cloud rendering budget from 5M to 10M points, supporting high-density airborne and terrestrial LiDAR scans on modern hardware.
  2. **4 Discrete Performance Tiers (1M / 2M / 5M / 10M)**: Replaced fine continuous slider with 4 purpose-built engineering tiers (1M Performance, 2M Balanced default, 5M High-Fidelity, 10M Extreme Quality).
  3. **Magnetic Stepped Slider & Clickable Direct Ticks**: Supports smooth magnetic snapping when dragging the slider, as well as direct-click navigation on the `1M`, `2M`, `5M`, and `10M` tick labels beneath the track with active state highlighting and real-time Potree LRU cache recalculation.

---

## [v2.261108] - 2026-11-08

### 视口边缘离屏指示雷达指针与空间测距提示 / Off-Screen Selection Radar Indicator & Distance Tracking
- **视锥遮挡/离屏检测与平滑指引 / Frustum Culling & Viewport Edge Orbital Clamping**
  1. **六面视锥相交测试（Frustum Intersection Culling）**: 左侧构件树或文件槽点选模型、构件或点云时，系统通过相机投影逆矩阵实时检测其三维包围盒是否在当前视锥内。若目标完全脱离视野，自动在 3D 视口边缘激活高对比度离屏指引雷达。
  2. **视口周界自适应夹紧（Orbital Clamping）**: 计算相机坐标系下目标中心相对于视线平面的二维投影偏角，自适应将雷达圆心定位在视口安全边界内（边距 75px / 65px），防止溢出或遮挡导航控件。
  1. **6-Plane Frustum Intersection Culling**: When selecting a model, element, or point cloud from the hierarchy tree, camera frustum matrices test target AABBs in real time. If entirely off-screen, a high-contrast HUD indicator activates at the viewport margin.
  2. **Orbital Viewport Perimeter Clamping**: Projects camera-space target displacement onto viewport 2D coordinates and safely clamps the indicator center within margins (75px / 65px padding) to prevent edge clipping.

- **同心圆环雷达靶标与旋转箭头指向 / Concentric Target Reticle with Orbiting Directional Arrow**
  1. **同心双环机械金属雷达靶标**: 采用金属质感银白渐变环（`#ffffff` 至 `#9aa0ad`）与微凸球冠中心点设计，高精度还原专业航电设备视觉质感。
  2. **独立圆周环绕指向箭头**: 箭头以圆心为旋转原点沿外圆周 360° 平滑旋转指向构件真实方向，留出足够的旋转净空，避免视觉遮挡与形态形变。
  1. **Concentric Metallic Target Reticle**: Designed with dual-ring metallic silver gradient strokes and a central domed sphere, providing high-contrast tactical avionics aesthetics.
  2. **360° Orbiting Directional Pointer**: Chevron arrow orbits smoothly around the reticle center matching target angular bearing, maintaining clean geometric clearance.

- **视口内侧自适应距离标注 / Adaptive Viewport-Aware Distance HUD Label**
  1. **构件真实欧氏距离解算**: 实时解算相机三维世界坐标至构件几何包围盒中心的空间直线距离（米制 `0.0m`，保留 1 位小数）。
  2. **视口内侧自适应排版**: 距离数值标签（白字黑边描边）自动依据雷达在屏幕中的左右半区动态翻转显示于视口内侧（左侧显示在右、右侧显示在左），确保长距离读数在任何贴边状态下均不被视口边缘裁切。
  1. **Real-Time Euclidean Distance Computation**: Computes exact 3D straight-line distance from camera eye to target bounding box center formatted to 0.1m precision.
  2. **Inward-Facing Adaptive HUD Placement**: Bold stroke distance readout dynamically docks on the interior side of the reticle relative to viewport center, preventing edge truncation.

---

## [v2.261107] - 2026-11-07

### 海量点云渲染与工程分析引擎 (v2 架构确立) / Massive Point Cloud Engine & Potree Octree Streaming (v2 Architecture Established)
- **点云流式加载与本地免服务拖拽 / Point Cloud Octree Streaming & Zero-Server Local Drop**
  1. **Potree 2.x 八叉树与 potree-core 引擎集成**: 架构全面升级至 v2，深度集成八叉树流式渲染内核与 LOD（层次细节）动态调度系统，支持千万级工程测绘点云无卡顿流畅浏览。
  2. **零服务端本地拖拽加载（LocalFileRequestManager）**: 原创实现本地 File / Blob 对象的 HTTP Range 切片请求虚拟拦截机，直接将包含 `metadata.json`、`octree.bin`、`hierarchy.bin` 的点云文件夹拖入浏览器即可秒级加载，无需搭建本地静态 Web 服务器；支持 URL 查询参数直接直链拉取。
  3. **LAS/LAZ 格式转换智能引导**: 用户拖入原生 `.las`/`.laz` 单文件时，自动弹出友好的转换指引弹窗，引导通过 PotreeConverter 预处理为高效流式八叉树。
  1. **Potree 2.x Octree Streaming Core Integration**: Formally transitioned architectural baseline to v2, integrating hierarchical LOD octree streaming to render tens of millions of survey LiDAR points with 60 FPS performance.
  2. **Zero-Server Local Folder Drop (LocalFileRequestManager)**: Implemented in-browser HTTP Range simulation intercepting blob slice requests, enabling zero-install drag-and-drop loading for Potree 2.x point clouds without a local server; supports URL parameter streaming.
  3. **Smart LAS/LAZ Preprocessing Guidance**: Intelligently identifies raw `.las`/`.laz` files and presents converter guidance modal pointing to PotreeConverter tools.

- **四色渲染模式与自适应点尺寸 / 4 Color Modes & Adaptive Point Size LOD**
  1. **四维工程分析着色体系**: 支持 RGB 真实色彩（真彩扫描）、高程色带（Elevation，采用 2% \~ 98% 分位数智能高程拉伸防极值漂移）、反射强度（Intensity，灰度与伪彩显像）及 ASPRS 国际测绘标准地物分类（Classification，地面、植被、建筑物等）。
  2. **自适应点尺寸与点预算调控**: 提供 Fixed 固定大小、Attenuated 距离衰减及 Adaptive LOD 自适应三种点渲染尺寸策略；点预算（Point Budget）支持在 10 万至 500 万+ 范围内动态平滑滑移调节。
  1. **4 Analytical Engineering Color Modes**: True RGB color, Elevation height ramp (with 2% \~ 98% percentile outlier filtering), LiDAR Reflection Intensity, and ASPRS Standard Classification (ground, vegetation, building).
  2. **Adaptive Point Size & Budget Control**: Supports Fixed, Attenuated, and Adaptive LOD point size scaling; Point Budget slider allows real-time tuning from 100k up to 5,000,000+ points.

- **点云全维剖切联动与剖面剖切红线高亮 / Point Cloud Section Box/Planes Integration & Crimson Cut Edge Highlighting**
  1. **剖切面与剖切盒无缝联动**: 点云着色器注入底层 GPU 裁切逻辑，完全联动活动剖切面（Section Plane）与六面剖切盒（Section Box），实现点云与 IFC/CAD 模型的协同剖切。
  2. **剖面剖切红线高亮带（Crimson Cut Edge Band）**: 自研着色器切片边缘检测算法，在剖切面切交处动态生成 10mm 剖面红线高亮保护带（`clipEdgeThreshold`），清晰勾勒建筑层间地面、墙体截面与测绘轮廓线。
  1. **Full Section Plane & Section Box Sync**: Injected hardware clipping planes into point cloud GPU shaders, enabling synchronized sectioning between point clouds and IFC/CAD models.
  2. **Crimson Cut Edge Highlighting Band**: Custom shader dynamically illuminates points within 10mm of the active cutting plane in high-visibility crimson, accentuating cross-sectional wall and slab contours.

- **点云 3D 空间捕捉、坐标复原与专属属性面板 / Point Cloud 3D Snapping, Coordinate Recovery & Dedicated Inspector**
  1. **点云高精度 3D 捕捉与空间测量**: 集成 `PointCloudOctreePicker`，支持视口测距、空间夹角、连续折线及三维坐标直接吸附至点云采样点表面。
  2. **大坐标平移消抖与大地坐标复原**: 自动将千万米级大地测量坐标（UTM/高斯投影）平移至场景中心，彻底消除 WebGL 浮点数精度抖动；同时支持一键「复原原始坐标」查看真实测绘测量基准。
  3. **左侧文件树与专属检查器集成**: 树状列表中点云作为独立文件卡片管理（支持显隐切换与构件总数提示）；右侧提供专属点云检查器面板，集中调控颜色、点大小、预算与透明度。
  1. **High-Precision 3D Point Snapping & Measurement**: Integrated `PointCloudOctreePicker` for direct sub-millimeter snapping and measurement across distance, angle, polyline, and coordinate tools.
  2. **Origin Centering & Georeferenced Coordinates Recovery**: Centers UTM/large-coordinate point clouds to scene origin to eliminate 32-bit float jitter, while providing one-click restoration to survey coordinates.
  3. **Tree Integration & Dedicated Inspector**: Point clouds appear in the hierarchy tree with visibility toggles and point count badges; right inspector provides dedicated controls for color modes, point budget, size, and opacity.

---

## [v1.261107] - 2026-11-07

### 原地环视、滚轮穿透、双击贴近与穿墙漫游及几何拓扑滤波 / In-Place Look Around, Wheel Zoom Interior Pass-Through, Double-Click Penetration & Geometry Topology Filtering
- **原地环视交互（Shift + 右键 / 左右键同时按住拖拽） / In-Place Look Around (Shift + Right Drag or Left + Right Drag)**
  1. **相机原点绝对锁定与第一人称头部转向**: 支持通过 Shift + 右键按住拖拽 或 鼠标左右键同时按住拖拽 激活原地环视模式。相机世界三维坐标保持严格静止，镜头视角自然模拟头部转动（Yaw / Pitch），并在正负天顶极角处提供平滑阻尼保护，杜绝画面倾斜与翻转。
  2. **事件流状态即时复位与防死击**: 深度重构视口指针事件管线，左右键和弦环视释放后立即清理所有交互锁存状态，确保松开后下一次主动点击（无论是左键点选构件还是右键调出菜单）100% 立即响应。
  1. **Absolute Camera Position Invariance & Natural Head Turn**: Added look-around navigation triggered via Shift + Right Drag or chorded Left + Right Drag. Camera 3D world position remains strictly stationary while yaw and pitch orientation smoothly rotates with polar angle safety clamp and zero horizon roll.
  2. **Immediate Event Lifecycle Reset**: Overhauled pointer state lifecycle so chorded button releases instantly restore standard interaction flags, eliminating dead clicks.

- **滚轮极限接近穿透与双击构件贴近/穿透室内漫游 / Wheel Zoom Pass-Through & Double-Click Component Penetration**
  1. **滚轮极限接近穿透（Wheel Zoom Pass-Through）**: 当通过鼠标滚轮将视点推进至构件极限贴近距离（< 0.5m）时，继续推进滚轮将自动沿着视线射线向前步进 1.2m 穿透构件外表面，快速进入建筑物内部空间。
  2. **视口双击贴近与二次双击穿墙（Double-Click Approach & Penetration）**: 在视口中双击任意构件表面，相机平滑飞入至距该目标点 1.0m 处（且完全保留当前构件选择态，不干扰属性树）；在 1.35m 极限距离内再次双击该构件，系统自动以双面光线投射穿透解算后方出射面，并平滑移动至构件后方 1.0m 处，实现高效的室内外穿墙漫游。
  1. **Wheel Zoom Interior Pass-Through**: When zooming into a surface reaches the threshold distance (< 0.5m), subsequent forward wheel rolls step the camera 1.2m forward along the cursor ray directly into building interiors.
  2. **Double-Click Approach & Secondary Penetration**: Double-clicking any visible component smoothly animates the camera to 1.0m from the clicked surface while strictly preserving element selection; double-clicking again at close range (< 1.35m) casts double-sided penetration rays to find the exit surface and flies the camera to 1.0m behind it.

- **IFC 几何拓扑冗余线条剔除与剖切遮挡鲁棒性 / IFC Geometry Topology Cleanup & Section Plane Robustness**
  1. **CSG 开洞边界共面 T-Junction 冗余边线消除**: 针对 IFC 布尔洞口减运算产生的内部共面剖分边界，引入拓扑自适应配对与重合投影滤波算法，彻底剔除模型表面的非真实视觉线条。
  2. **剖面填充与右键交互时序优化**: 针对非密闭面几何体优化剖切检测；调整右键 Orbit 旋转与 Contextmenu 判定时序，消除右键拖曳旋转松开时的偶发菜单误弹。
  1. **CSG Void Coplanar T-Junction Line Suppression**: Implemented topology pairing and overlap filtering for coplanar CSG void subtraction seams, eliminating non-physical edge lines.
  2. **Section Fill & Context Menu Timing**: Enhanced section plane capping for non-watertight geometry and decoupled orbit drag release from context menu invocation to prevent spurious menu triggers.

---

## [v1.261105] - 2026-11-05

### 双模式快捷键架构、动态候选菜单、平滑镜头导航与帮助手册重构 / Dual-Scheme Hotkey System, Candidate HUD Popup, Smooth Framing Transitions & Overhauled Help Manual
- **双模式快捷键系统与一键互切双按钮 / Dual-Scheme Hotkey Architecture & One-Click Toggle Pill**
  1. **Single-Key 与 Two-Key (Revit 规范) 双模式深度适配**: 系统全面支持两套主流快捷键体系。①「单键模式（Single Key）」：以极简单字母激发（如 `D` 测量、`O` 正交/透视、`F` 全景居中、`S` 剖切面），适合快速浏览与高频单手交互；②「双键模式（Two Key）」：全面遵循国际主流 Autodesk Revit 标准快捷键规范（如 `HH` 临时隐藏构件、`HI` 隔离构件、`HR` 重置隐藏与隔离、`SD` 着色模式、`HL` 隐藏线框、`BX` 选中构件局部剖切盒、`ZX` 聚焦选中构件、`ZA` 全景居中等）。
  2. **检查器顶栏一键互切双按钮**: 在右侧检查器顶栏（Shortcuts 标题右侧）新增精巧的 `Single Key` / `Two Key` 胶囊互切双按钮，半边高亮显示当前模式，无论点击任意半边均直接无缝互切到另一套模式；用户模式偏好实时本地持久化存储。
  3. **快捷键速查面板（HUD Cheatsheet）**: 点击快捷键帮助按钮可调出覆盖全屏的快捷键映射面板，以清晰双列表格直观呈现单键模式与双键模式的全量功能对比映射，并在面板顶部标注完整模式全称。
  1. **Dual-Scheme Architecture (Single-Key & Two-Key Revit Standard)**: Implemented two comprehensive hotkey paradigms: ① "Single-Key Mode" triggered by direct single keystrokes (e.g. `D` for measure, `O` for ortho/persp, `F` for zoom fit, `S` for section plane), optimized for rapid single-handed navigation; ② "Two-Key Mode" adhering strictly to industry-standard Autodesk Revit keyboard conventions (e.g. `HH` hide element, `HI` isolate element, `HR` reset hide/isolate, `SD` shaded display, `HL` hidden line, `BX` selection section box, `ZX` zoom to selection, `ZA` zoom all).
  2. **One-Click Toggle Pill in Inspector Header**: Added a sleek dual-segment pill button (`Single Key` / `Two Key`) immediately to the right of the Shortcuts title in the inspector panel; clicking either side seamlessly toggles to the other scheme, with user preferences persisted locally.
  3. **Full Shortcuts Cheatsheet HUD**: Clicking the cheatsheet button reveals an interactive full-screen modal displaying comprehensive side-by-side keybinding tables for both schemes with full naming designations.

- **5秒悬停动态候选菜单与鼠标/键盘双模执行 / 5-Second Hotkey Candidate Panel & Mouse/Keyboard Dual Execution**
  1. **视口居中胶囊上方垂直候选面板**: 在视口底部中央快捷键悬浮胶囊（`#shortcuts-key-capsule`）正上方动态垂直展开匹配候选功能面板（`#shortcuts-candidate-panel`）。在单键模式下按下 `D`（胶囊显示 `D _`），上方自动浮出 5 项测量子模式清单（`1: Distance`, `2: Angle`, `3: Radius`, `4: Polyline`, `5: Area`）；在 Revit 双键模式下敲击前置字母（如 `H`，胶囊显示 `H _`），上方清晰列出所有以该字母开头的匹配命令（`HI: Isolate Selected`, `HH: Hide Selected`, `HR: Reset Hide/Isolate`）。
  2. **键盘次键或鼠标点击双模执行**: 用户既可敲击第二按键立即激活目标功能，亦可直接使用鼠标悬停点击候选列表项执行命令，兼顾键盘盲打极速操作与新手直观引导。
  3. **5秒自适应保留时长与极速模式解耦**: 为确保用户从容辨识候选指令并进行鼠标点选，候选菜单与胶囊提示自适应延展至 5 秒（`5000ms`）静止保留；针对 `T`/`F` 等顶视图与全景视角切换维持 650ms 极速自动提交机制，避免视图连续缩放切换产生操作迟滞；支持按 `Esc` 键或点击视口任意空白处即时退出并关闭候选菜单。
  4. **字体微缩与视觉层级沉降**: 快捷键浮动胶囊字体微调缩小 1 号（字号 `12px`，内边距 `5px 12px`），与工程视口专业沉浸质感深度融合。
  1. **Vertical Candidate Panel Above Capsule HUD**: Dynamically expands a matching candidate list panel (`#shortcuts-candidate-panel`) directly above the bottom-center feedback capsule (`#shortcuts-key-capsule`). In Single-Key mode, pressing `D` displays `D _` with 5 measurement submodes stacked above (`1: Distance`, `2: Angle`, `3: Radius`, `4: Polyline`, `5: Area`); in Revit Two-Key mode, typing the first prefix (e.g. `H`) displays `H _` along with all matching candidate commands (`HI: Isolate Selected`, `HH: Hide Selected`, `HR: Reset Hide/Isolate`).
  2. **Mouse-Clickable & Keyboard-Executable Dual Control**: Users can either tap the second hotkey key to execute immediately or hover and click candidate items directly with the mouse cursor, bridging keyboard speed and visual discovery.
  3. **5-Second Extended Retention & Fast View Decoupling**: Extended the candidate panel and capsule retention window to 5 seconds (`5000ms`) for comfortable review and mouse interaction; decoupled instant view presets (`T`/`F`) which retain a crisp 650ms auto-commit timer to avoid lag during rapid navigation; supports instant dismissal via `Esc` key or viewport backdrop clicks.
  4. **Reduced Capsule Typography**: Downsized the floating HUD capsule font by one step (`12px`, padding `5px 12px`), matching professional CAD interface ergonomics.

- **全局镜头平滑补间动画与帮助手册系统重构 / Unified Smooth Camera Transitions & Help Manual Overhaul**
  1. **Page Down 聚焦选中构件 (Zoom to Selection)**: 将构件聚焦单键快捷键统一绑定为 `Page Down`，在单键模式与双键模式下均全局生效；透视与正交相机均自适应推近构件至视口 70% 黄金构图。
  2. **Page Up 全局平滑飞入居中 (Smooth Zoom to Fit)**: 将全景居中快捷键统一绑定为 `Page Up`（双模式通用），消除原先瞬间跳变重置视角的生硬感，采用 450ms 贝塞尔曲线平滑飞入全局全景，镜头过渡丝滑自然。
  3. **帮助手册系统全面重构与精准精简**: 帮助系统（`help_system.js`）全面升级以适配当前最新 UI；第 4 节系统化收录 CAD 级吸附（□ 端点、△ 中点、⨁ 圆心、⧗ 线上最近点）、自相交猩红警戒与多边形面积三角化解算说明；第 7 节“快捷键速查与动态反馈”彻底去冗，剔除原先冗长重复的键位清单，重点阐述双模式切换、悬停反馈胶囊与动态候选列表，并内嵌 `[ Shortcuts Scheme Toggle ]` 与 `[ Shortcuts Cheatsheet (?) ]` 交互跳转按钮。
  4. **右侧面板联动防遮挡滑移**: 浮动工具栏跟随右侧面板自适应折叠滑移，右侧保留安全缓冲间隙，确保不遮挡侧边栏展开复位按钮；测量面板动态 HUD 移除冗余编号提示，面积模式严谨标识为 `3D Area (est.)`。
  1. **Page Down Zoom to Selection**: Unified single-key framing shortcut to `Page Down` across both Single-Key and Two-Key modes, advancing perspective and orthographic cameras to frame the selected entity at 70% viewport occupancy.
  2. **Page Up Smooth Zoom to Fit**: Unified global framing shortcut to `Page Up` across both schemes; replaces jarring instantaneous viewport snaps with a smooth 450ms cubic-bezier camera fly-in transition.
  3. **Comprehensive Help Manual Restructuring**: Modernized `help_system.js` to align with latest UI paradigms; updated Section 4 with all 5 measurement workflows, CAD-grade snapping glyphs, and self-intersection triangulation; streamlined Section 7 to focus on scheme switching, HUD capsule feedback, and candidate popups with direct interactive trigger buttons.
  4. **Non-Obstructive Responsive Sliding Toolbar**: Floating tools panel smoothly glides when the right inspector collapses while preserving safe clearance margins so as never to occlude the restore toggle button; cleaned dynamic HUD measurement headers and formalized `3D Area (est.)` estimation readouts.

---

## [v1.261029] - 2026-10-29

### 多点连续折线测量、闭合多边形面积解算与自相交猩红警示 / Multi-Point Polyline, 3D Polygon Area & Self-Intersection Scarlet Alert
- **多点连续折线周长与单段三维测距 / Multi-Point Continuous Polyline Measurement**
  1. **自由折线连续空间绘制**: 测量系统新增第 4 模式「Polyline（连续折线）」，支持用户在三维模型任意表面、顶点、边缘连续点选 N 个定位点，动态生成连续三维空间折线网络。
  2. **各段分段三维长度实时注记**: 折线每两个相邻顶点之间自动解算真实三维欧氏距离，并在各线段几何中心上方悬浮半透明单数值紧凑标徽；各标徽严格实施视口屏幕像素恒定缩放（Screen-Space Pixel Scaling）与梁友栋-巴斯基视口安全边界平滑裁切。
  3. **累计总周长/走向综合汇报**: 实时统计所有线段三维长度之和，在折线末端定位点悬浮标徽醒目汇报累计总长（Total Polyline Length）；支持按 `Backspace` 撤销回退上一个测量点，按 `Enter` 或双击完成折线闭合，按 `Esc` 退出模式并保留三维标注。
  1. **Continuous 3D Polyline Drafting**: Introduced the 4th measurement submode "Polyline", enabling sequential multi-point clicks across geometry surfaces, vertices, and edges to construct an interactive 3D polyline network.
  2. **Segment-by-Segment 3D Dimension Badges**: Automatically calculates authentic Euclidean distances between adjacent vertices, anchoring compact dimension badges at segment midpoints with screen-space pixel locking and Liang-Barsky viewport clamping.
  3. **Cumulative Perimeter & Real-Time Undo**: Computes running cumulative perimeter displayed on the terminal endpoint badge; supports `Backspace` to undo the previous vertex, `Enter` or double-click to close the path, and `Esc` to commit and retain the 3D dimensions.

- **三维多边形平面拟合与 Newell-Earcut 三角剖分面积解算 / 3D Best-Fit Plane & Newell-Earcut Triangulation Area**
  1. **闭合多边形表面积精准解算**: 测量系统新增第 5 模式「Area（多边形面积）」，支持点选 3 个或更多空间定位点围合闭合空间区域。
  2. **Newell 空间最佳拟合平面投影**: 采用国际计算机图形学 Newell 算法遍历多边形所有空间顶点，解算其在三维空间中的最佳拟合平面法向量（Best-Fit Plane Normal），并将空间三维顶点严格正交投影映射至该平面的二维局部坐标系。
  3. **Mapbox Earcut 凹凸多边形三角剖分**: 深度整合 Mapbox Earcut 纯前端三角剖分算法，对复杂凹多边形与不规则空间几何执行高保真耳切剖分，精确统计各三角形面积并累加输出三维闭合区域的真实表面积（Area）与封闭周长（Perimeter）；悬浮标徽支持一键点击复制完整数据，随工程单位制（m² 与 sq ft）实时联动换算。
  1. **Enclosed Polygon Surface Area Engine**: Introduced the 5th measurement submode "Area", supporting 3 or more spatial control points enclosing arbitrary 3D coplanar or non-coplanar polygonal boundaries.
  2. **Newell 3D Best-Fit Plane Projection**: Employs Newell's method to compute optimal spatial plane normals from boundary vertices, projecting 3D points orthogonally onto a 2D local coordinate system.
  3. **Mapbox Earcut Triangulation**: Integrates Mapbox Earcut triangulation to robustly partition arbitrary concave/convex polygons into non-overlapping triangle meshes, calculating total surface area and perimeter; supports one-click copying and metric/imperial unit conversion ($m^2 \leftrightarrow 	ext{sq ft}$).

- **自相交拓扑探测与猩红高亮报警 / Topological Self-Intersection Detection & Scarlet Alert**
  1. **空间自相交快速线段相交判定**: 在用户连续点选或移动光标时，算法实时检测当前多边形各边线段之间是否存在非端点的二维投影交叉重叠（如绘制成“8”字形或多环交叉折叠）。
  2. **猩红报警材质即时切换**: 一旦探测到自相交拓扑，多边形半透明填充网格与边界轮廓线立即由常规青蓝色自适应翻转为鲜明醒目的猩红报警色（Scarlet Red `#ef4444`），并在动态悬浮标徽上直观标注自相交风险提示，严防工程人员误读自交多边形面积。
  1. **Real-Time Boundary Intersection Detection**: Continuously monitors boundary edge segments during drawing to detect non-endpoint intersection crossovers (e.g. figure-eight or overlapping loop topologies).
  2. **Instant Scarlet Alert Styling**: Flips polygon fill mesh and boundary contour lines from calm cyan to vivid Scarlet Red (`#ef4444`) upon intersection detection, displaying cautionary feedback on the HUD badge to prevent erroneous area interpretations.

---

## [v1.261028] - 2026-10-28

### 空间两点测距（ΔX, ΔY, ΔZ）、空间三点夹角与几何捕捉引擎加固 / 3D Two-Point Distance (XYZ Offsets), Three-Point Angle & Geometry Snapping Invariants
- **空间两点测距与正交分量/角度复合解析 / Two-Point Distance with XYZ Offsets & Pitch/Yaw Analysis**
  1. **三维欧氏距离与正交辅助线框**: 测量两点时，除直接在空间主标注线上呈现斜距（Euclidean 3D Distance）紧凑数值标徽外，自动生成连接两点的三维正交辅助虚线框（Orthogonal Bounding Guide），清晰分解三轴空间投影。
  2. **ΔX / ΔY / ΔZ 正交分量与高程标差**: 悬浮卡片中实时汇报两点之间的空间坐标差：$\Delta X$（东向距离 / Easting）、$\Delta Y$（垂直高程差 / Height Diff）、$\Delta Z$（北向距离 / Northing），并在正交轴线上以红、绿、蓝专业轴向色标示分量长度。
  3. **视线空间倾角与水平投影方位角**: 实时解算两点连线与水平基准面的空间俯仰夹角（Pitch / Slope Angle，度数与百分比），以及连线在水平面上相对于正北的真方位角（Yaw / Bearing Angle），全方位满足土木、结构与机电现场测量需求。
  1. **3D Euclidean Distance & Orthogonal Bounding Guides**: Measures spatial distance with a centered numeric badge along the primary dimension line, complemented by automated 3D orthogonal bounding dashed guides decomposing XYZ projections.
  2. **ΔX, ΔY, ΔZ Offsets & Elevation Deltas**: Reports exact component offsets in the HUD card: $\Delta X$ (Easting), $\Delta Y$ (Vertical Elevation Delta), and $\Delta Z$ (Northing), color-coded with standard red/green/blue axis markers.
  3. **Sightline Pitch & Compass Bearing (Yaw)**: Calculates spatial sightline pitch/slope angle against the horizontal ground plane (in degrees and grade percentage) and true-north horizontal azimuth bearing (Yaw), addressing structural and civil inspection workflows.

- **空间三点夹角与水平投影角测量 / Three-Point 3D Spatial Angle & Projected Horizontal Angle**
  1. **三点空间夹角交互标定**: 测量系统新增「Angle（三点夹角）」模式，支持用户依次点选定位点 A、角顶点 B、定位点 C。
  2. **三维空间角与水平投影角同时解算**: 利用向量点积 $\cos	heta =
rac{
ec{BA} \cdot 
ec{BC}}{|
ec{BA}||
ec{BC}|}$ 解算真实三维空间夹角（$0^\circ \sim 180^\circ$）；同时提取射线在水平投影面上的投影向量解算建筑水平夹角（Projected Angle）。
  3. **空间圆弧扇区与角度标徽**: 在角顶点 B 处沿 $
ec{BA}$ 与 $
ec{BC}$ 所在三维平面动态绘制柔和半透明圆弧标注扇区与角中线尺寸标徽，随视角旋转保持抗锯齿 Billboard 面向。
  1. **Three-Point Angle Calibration**: Introduced the "Angle" measurement mode, capturing points A, vertex B, and point C sequentially across 3D surfaces.
  2. **Spatial Angle & Horizontal Projection Angle**: Solves true 3D spatial angle ($0^\circ \sim 180^\circ$) via vector dot products, alongside horizontal projection angles for architectural layout verification.
  3. **Spatial Arc Sector & Angle Badge**: Dynamically constructs an anti-aliased coplanar circular arc sector and bisector dimension badge anchored at vertex B.

- **CAD 级几何捕捉引擎算法守则落实 / CAD-Grade Geometric Snapping Invariants**
  1. **端点/中点/圆心/线上最近点特征捕捉**: 全面标配顶点端点（□ Endpoint）、边线中点（△ Midpoint）、圆/弧圆心（⨁ Center）及边线上最近点（⧗ Nearest）的动态视觉捕捉指示。
  2. **严禁屏幕空间二次插值守则**: 严格遵循三维几何防错准则，在解算棱线最近点吸附时，严禁在屏幕 2D 像素求插值比例 $t$ 后使用 `p0.lerp(p1, t)`（杜绝透视除法非线性导致的 0.2m 边线吸附漂移），改用空间射线-线段公垂线算法直接解算真实三维最近点。
  3. **双层背面法线初筛与光线遮挡测试**: 候选点相邻三角面法向背向相机时直接初筛剔除；结合从相机向候选点发射射线测试遮挡（`isPointOccluded`），联动活动剖切面与 5mm\~40mm 距离自适应缓冲，杜绝隔墙与背面透视误捕捉。
  1. **Geometric Snapping Glyphs**: Full CAD-standard snap indicators: Endpoint (□), Midpoint (△), Center (⨁), and Nearest on edge (⧗).
  2. **Elimination of Screen-Space Re-Interpolation**: Strict enforcement of 3D geometric invariants, prohibiting 2D screen-pixel interpolation for edge projection, employing 3D ray-to-segment perpendicular distance solving to prevent 0.2m perspective drift.
  3. **Normal Culling & Line-of-Sight Occlusion Testing**: Filters backfacing geometry via normal dot products and conducts camera-to-candidate raycast occlusion testing (`isPointOccluded`) with clipping plane awareness and adaptive 5mm-40mm safety buffers.

---

## [v1.261025] - 2026-10-25

### 智能半径/圆弧/球面测量体系与 CAD 级尺寸箭头 / Smart Radius, Arc & Sphere Measurement System
- **智能圆弧识别与最小二乘曲率拟合 / Arc Detection & Least-Squares Sphere Fitting**
  1. **圆弧环与闭合圆边界自适应识别**: 提取构件几何特征中的 rcLoops，鼠标悬停时自动通过射线到线段距离算法实时捕获被测圆弧，精确解算圆心空间坐标、三维法向量与圆弧半径。
  2. **局部曲率最小二乘球面拟合**: 针对双曲率曲面或球体，动态检索拾取面邻近两环拓扑顶点（2-Ring Neighborhood Vertices），通过 4x4 线性方程组高斯消元求解最小二乘拟合球心与半径（RMSE 误差自适应熔断）。
  3. **凸凹感知与远端圆心反向射线测距**: 智能判断球心/圆心与当前视线朝向的几何拓扑关系（凹面中心在视线同侧，凸面球心在模型背面）；当圆心位于几何背面时，自动将测量实线箭头放置在构件外侧指向接触点，并沿法向生成半透明虚线延伸指向远端球心，完美避免视线遮挡。
  1. **Arc Loop & Closed Circle Adaptive Detection**: Automatically inspects mesh geometric feature rcLoops, calculating ray-to-segment distances to snap onto circular perimeters, accurately computing 3D center coordinates, normal vectors, and radius.
  2. **Local Least-Squares Curvature Sphere Fitting**: For spherical and double-curved geometries, queries 2-ring topological vertex neighborhoods and solves a 4x4 linear system via Gaussian elimination to determine optimal sphere center and radius with adaptive RMSE thresholds.
  3. **Convex/Concave Awareness & Far-Side Inward Arrow**: Evaluates spatial alignment between surface normal and camera vector; for convex surfaces where centers lie inside/behind geometry, places solid dimension arrows outside pointing inward toward the contact point, accompanied by dashed extension lines to the hidden center.

- **CAD 级尺寸标注与极简单数值标签 / CAD-Standard Dimensions & Sleek Single-Number Value Badge**
  1. **屏幕恒定像素自适应缩放（Screen-Space Pixel Scaling）**: 修复了仅存在半径标注时的尺寸更新拦截守卫，在创建瞬间与每次相机变换（旋转、平移、滚轮缩放、视口重设大小）时，实时将标注各组件严格锁定在视口恒定物理像素（10px 级紧凑精细尺寸），彻底杜绝米制 1:1 巨型三维几何的渲染隐患。
  2. **专业 CAD 十字圆心标记（Center Mark ⨁）**: 圆心位置采用专业工程制图规范的微型十字准星与中心定心圆点，随相机视角动态 Billboard 面向对齐，清晰标示圆心空间定位，杜绝粗大圆环带来的视觉困惑。
  3. **箭头线上极简单数值标徽（Single-Value Dimension Badge）**: 摒弃点测量风格的卡片面板与冗余按钮，直接在测量箭头线段中点上方悬浮居中呈现紧凑单数值标徽（如 R 75 mm 或 R 0.075 m，随测量单位实时无缝联动切换）；支持单击直接复制完整半径/直径/坐标数据至剪贴板，支持 Shift+单击一键删除。
  4. **鼠标悬停动态自适应对齐与安全边距裁切**: 采用 2D 梁友栋-巴斯基（Liang-Barsky）屏幕线段裁剪算法，当标注部分滑出屏幕边缘时，数值标签智能沿箭头线段在视口安全边距内平滑滑动停留，防止标签被屏幕切除。
  1. **Screen-Space Pixel Scaling & Billboard Alignment**: Refactored the update guard to continuously lock measurement marker components to crisp, compact screen pixels (10px standard) across camera rotations, zooms, pans, and window resizes, eliminating oversized 1:1 meter-scale 3D meshes.
  2. **CAD-Standard Center Mark (⨁)**: Anchors circle centers with standard crosshair ticks and center dot that dynamically billboard to face the camera, distinctly identifying center points without distracting oversized rings.
  3. **Sleek Single-Number Value Badge on Arrow**: Replaces bulky card panels and redundant buttons with a single compact pill badge centered on the dimension arrow line (e.g., R 75 mm or R 0.075 m, responsive to active units); single click copies full radius/diameter/coordinates, Shift+click deletes.
  4. **Liang-Barsky Clamping & Viewport Edge Protection**: Utilizes 2D Liang-Barsky line clipping to smoothly slide the dimension badge along the arrow within viewport bounds, preventing badges from clipping off-screen.

- **三维空间点测量、最大坡度与 PWA 离线支持 / 3D Point Measurement, Slope Analysis & PWA Offline Support**
  1. **三维单点测量与折角引线标签**: 在任意模型表面点选即可放置三维点测量标徽，配备动态 SVG 折角引出线（Elbow Leader Line）连接至紧凑悬浮卡片，实时汇报绝对空间坐标 (X, Y, Z) 与设计标高，支持鼠标悬停抓取并自由拖拽调整标签偏移位置。
  2. **表面最大坡度方向箭头与坡度比读数**: 自动分析拾取平面的三维法向，在点标周围以醒目黄色箭头标示最大下坡方向（Steepest Descent Arrow），并以工程标准比值 (1:X) 与百分比同时报告平面最大坡度。
  3. **AutoCAD 级几何特征智能捕捉引擎**: 全量标配顶点端点（Endpoint）、边线中点（Midpoint）、圆/弧圆心（Center ⨁）及边线上最近点（Nearest ⧗）的动态矢量符号捕捉指示。
  4. **PWA 渐进式 Web 应用支持**: 配备原生 manifest.json 与 Service Worker 离线缓存，支持在 Chrome/Edge/Safari 等现代浏览器中一键安装为独立桌面应用，完全脱网流畅运行。
  1. **3D Point Measurement & Elbow Leader Lines**: Click any geometry surface to anchor a 3D coordinate marker connected via dynamic SVG elbow leader lines to a compact card displaying absolute (X, Y, Z) coordinates and elevation, with drag-and-drop label repositioning.
  2. **Steepest Descent Arrow & Surface Slope Readouts**: Extracts surface normals to project a vivid yellow arrow indicating steepest descent, reporting slope in engineering ratios (1:X) and grade percentages.
  3. **CAD-Grade Geometric Snapping Engine**: Snaps to geometric vertices (Endpoint), edge midpoints (Midpoint), circle centers (Center ⨁), and nearest edge lines (Nearest ⧗) with AutoCAD-style graphical glyphs.
  4. **Progressive Web App (PWA) Offline Launch**: Integrated manifest.json and Service Worker offline caching, allowing one-click installation as a standalone desktop/mobile app without network dependencies.

---

## [v1.261007] - 2026-10-07

### 多版本同格式模型对比模式研发（IFC 首发）/ Multi-Version Model Comparison Mode Engine (IFC Launch)
- **全局对比模式入口与浅绿/浅红双区弹窗 / Compare Mode Top Entry & Dual-Zone Setup Modal**
  1. **顶部导航栏入口重排与同款契合圆角按钮**: 将【模型对比】功能按钮迁移至【打开模型】按钮左侧，采用同款高优先级主按钮视觉体系（高饱和蓝底 #0284c7 与轻微发光天蓝边框 #38bdf8），两枚按钮统一采用与标签页角契合的 6px 稳健圆角形态（Tab-matched 6px rounded CTA buttons），摒弃过度圆滑造型，中英文自适应排版，布局对称且与工程软件严谨质感深度契合。
  2. **浅绿/浅红双区暗示与一键互换**: 弹窗左侧为“新版模型（New Revision）”，采用柔和浅绿背景色（`#f0fdf4`）；若当前视口已有打开模型，则默认自动预填入左侧；右侧为“旧版模型（Old Baseline）”，采用柔和浅红背景色（`#fef2f2`）；两区域中央提供 `⇄` 一键互换按钮，点击即可对调左右文件并自动翻转新旧角色；支持拖拽或点击独立拾取文件。
  3. **全屏模态遮蔽与视口拖拽提示冲突修复**: 对比窗口开启时全屏深色磨砂遮罩覆盖顶栏、侧栏与视口，阻断底层点击、滚轮穿透与背景快捷键；彻底解决文件向弹窗拖拽经过3D视口时误激活视口 Drop 提示并残留遮挡视口的 Bug；支持点击遮罩空白区域或按 Escape 键快速退出弹窗，且退出后智能保留已拖入的新旧文件信息。
  4. **无相似度异常熔断与防误选保护**: 当比对的两份模型不存在任何相似或关联构件（匹配度为 0%，所有图元均为全新增或全删除，判定为可能选错文件或无关项目）时，系统自动中断进入 3D 对比流水线，在视口右上角弹出高优先级警告通知，并无损恢复对比设置窗口，同时保留用户已选文件槽位以便快速核对替换。
  1. **Top Navbar Layout Reorganization & Twin Tab-Matched Rounded Buttons**: Relocated the [Compare] button immediately to the left of the [Open Model] button, adopting identical primary CTA styling (vibrant blue fill #0284c7 with accent glowing border #38bdf8), crafting both buttons with a disciplined 6px corner radius matching tab headers (Tab-matched 6px rounded geometry), eliminating excessive pill roundness, featuring responsive bilingual typography for an aesthetically cohesive, professional engineering UI.
  2. **Light Green/Red Dual Zones & One-Click Swap**: Left zone designated for "New Revision" with subtle green tint (`#f0fdf4`), pre-populating currently active model; right zone for "Old Baseline" with subtle red tint (`#fef2f2`); center `⇄` swap button instantly switches files and roles; supports drag-and-drop or file pickers.
  3. **Full-Screen Modal Masking & Drag Conflict Elimination**: Comparing modal employs a full-screen frosted glass backdrop covering top navbar, sidebars, and viewport, intercepting background clicks, wheel zoom, and hotkeys; completely eliminates the bug where dragging files across the 3D viewport falsely triggered and stuck the viewport's drop prompt overlay; supports dismiss via backdrop click or Escape key while retaining chosen file slots upon reopening.
  4. **Zero-Similarity Exception Interception & Mis-Selection Guard**: When two selected models share zero matching or related components (0% match, all elements classified as wholly added or deleted, indicating an accidental file mis-selection or unrelated projects), automatically halts entry into 3D comparison mode, displays a high-priority warning toast, and non-destructively restores the comparison setup modal while preserving chosen file slots for swift review and re-selection.

- **IFC 全局唯一 GUID 深度差分对比引擎 / IFC GlobalId Alignment & Deep Topology Diff Engine**
  1. **GUID 拓扑对齐与生命周期分类**: 采用 IFC 国际标准 `GlobalId` 进行新旧模型实体的一一配准；新版独有图元标记为绿色新增（Added）；旧版独有图元标记为红色删除（Deleted，动态克隆并注入当前场景作为半透明红色辅助网格 `CompareDeletedGroup`）；两版本均有的图元则深度检测变动状态。
  2. **几何与位姿形变精确探测**: 提取构件世界矩阵包围盒中心与几何拓扑进行比对，若中心位移或包围盒最大尺寸偏差超过 2mm 阈值，则判定为“几何/位姿改变（Geometric Shift）”；若几何未变但 IFC 属性集（Psets）或参数值存在差异，则判定为“纯参数改动（Metadata Only）”。
  1. **GlobalId Alignment & Lifecycle Classification**: Aligns entities via IFC standard `GlobalId`; elements exclusive to new model are classified as Added (Green); elements exclusive to old baseline are classified as Deleted (Red, cloned and injected as translucent red meshes into `CompareDeletedGroup`); matched elements undergo deep difference inspection.
  2. **Geometric & Spatial Drift Detection**: Computes world bounding box center and extent deviations against a 2mm threshold; if exceeded, classified as "Geometric Shift"; if unchanged geometrically but Pset properties differ, classified as "Metadata Only".

- **四色工程语义着色剥离贴图与未变构件连续透明度 / 4-Color Semantic Rendering & Unchanged Opacity Control**
  1. **纹理剥离与四色着色标准**: 自动剥离模型原本材质纹理，统一覆写为高对比工程着色：未变构件显示为低饱和灰白色（#d8dce2）、新增构件显示为高亮翠绿色（#22c55e）、已删除构件显示为红色半透明（#ef4444，透明度 0.45）、发生变动构件显示为警示橙黄色（#f59e0b）。
  2. **未变构件 0%\~100% 连续透明度滑块**: 左侧对比面板顶部提供“未变构件透明度（Unchanged Opacity）”滑动条，默认值为 30% 低饱和半透明，支持拖动至 0% 完全隐去未变构件以极度突出改动部位，或拖动至 100% 完全实体显示。
  1. **Texture Stripping & 4-Color Semantic Material Override**: Original materials and textures are stripped in favor of high-contrast engineering colors: Unchanged in matte gray-white (`#d8dce2`), Added in vivid green (`#22c55e`), Deleted in translucent red (`#ef4444`, opacity 0.45), Modified in warning orange-yellow (`#f59e0b`).
  2. **Continuous 0%-100% Unchanged Opacity Slider**: Top of left comparison panel provides an "Unchanged Opacity" slider defaulting to 30% translucent; users can slide down to 0% to completely hide unchanged elements, or up to 100% for full solid rendering.

- **交互式黄色旧版幽灵体叠加（Ghost Mesh）/ Interactive Pre-Revision Ghost Geometry Overlay**
  1. **形变构件旧版幽灵体重构**: 当用户在 3D 视口或差异树中选中发生“几何/位姿变动”的橙黄色构件时，系统在视口中自动生成并叠加半透明黄色幽灵体（`#fbbf24`，透明度 0.48），精确呈现修改前的空间位置与形体轮廓；若仅为参数属性变更则不显示幽灵网格。
  2. **光标穿透保护与无缝清理**: 幽灵体具备 `raycast = null` 拾取穿透保护，避免干扰正常构件点选；取消选择或切换选择时平滑释放并销毁幽灵网格几何体与材质内存。
  1. **Pre-Revision Ghost Mesh Reconstruction**: Selecting a modified element with geometric/spatial shifts renders a yellow translucent ghost overlay (`#fbbf24`, opacity 0.48) depicting its pre-revision shape and position; elements with metadata-only changes omit the ghost mesh.
  2. **Raycast Pass-Through & Memory Disposal**: Ghost mesh is protected from raycast picking to preserve normal selection; smooth geometry and material disposal upon deselection or element switching.

- **左侧对比面板：三态计数胶囊与双形态差异树 / Left Sidebar HUD Pills & Dual-Mode Difference Tree**
  1. **三态指标胶囊与交互过滤**: 左侧面板自适应切换为专用对比结果视界，顶部呈现绿（+新增）、红（-删除）、橙（\~修改）三个圆角方块指示芯片，实时统计对应数量；点击任意芯片即可触发快速过滤隔离，仅显示该类型变动构件。
  2. **双重形态差异树无缝切换**: 差异树仅展示变动构件，支持一键切换两种组织形式：①「按层级组织」——严格遵循 IFC 空间层级（Project > Site > Building > Storey），各节点附带绿/红/橙状态圆点与幽灵体标识；②「按状态分组」——分为新增、删除、修改三大分组卡片，组内继续依原本构件层级嵌套组织。
  1. **Tri-Color Metrics HUD & Filter Chips**: Left sidebar switches to dedicated comparison view featuring Green (+Added), Red (-Deleted), and Orange (\~Modified) pills; clicking any pill acts as a filter chip isolating matching elements.
  2. **Dual-Mode Difference Tree**: Difference tree filters out unchanged components and provides two toggleable views: ① "Hierarchy Mode" preserving original IFC spatial hierarchy with colored status dots and Ghost badges; ② "Status Group Mode" grouping elements under Added, Deleted, and Modified cards while preserving internal nesting.

- **右侧检查器版本变更差异表与退出状态管理 / Inspector Diff Table & Sticky Banner Clean Exit**
  1. **属性差异对照表（Diff Table）**: 选中修改构件时，右侧检查器顶部自动插入“版本变更差异”卡片，清晰罗列发生变动的属性名、旧版原值与新版现值（`Old Value ➔ New Value`），并支持一键切换查看完整工程属性集。
  2. **顶部常驻状态条与一键退出还原**: 视口顶部悬浮显眼的常驻对比状态栏（`● 模型对比模式中 | 新版: <A> ➔ 旧版: <B> | [退出对比]`），带有绿色呼吸脉冲圆点；点击“退出对比”即可一键无痕退出：视口保留新版模型、完整恢复原始材质贴图纹理、销毁删除构件组与幽灵体、重置左侧面板，确保零内存泄漏。
  1. **Inspector Property Diff Table**: Selecting modified elements renders a top Diff card highlighting altered properties with old and new values (`Old Value ➔ New Value`), along with a toggle for full property sets.
  2. **Sticky Status Banner & Clean Exit**: Viewport features a floating status banner with green pulse dot indicating active comparison; clicking "Exit" seamlessly restores original textures/materials, removes injected deleted meshes and ghost overlays, and resets the sidebar with zero memory leaks.

- **项目全量功能简述与文档高精度特性校准 / Accurate Comprehensive Documentation & High-Precision Highlights**
  1. **README.md 核心特色与功能全量重构**: 纠正旧版文档中关于支持格式的失真陈述（剔除未实际接入的 OBJ/MTL、STL、PLY，精准收敛至当前已上线的 IFC 2x3/4/4.3、GLTF/GLB、FBX 及 COLLADA .dae）；全面补充多版本 IFC 深度对比模式、CAD 双向框选、视口居中正交立面预设、50 步视图撤销重做、三维 Stencil 实体封口剖切及通用三维动画播放条等上线功能。
  2. **超越商业软件的高保真几何解析与平滑着色重点收录**: 详尽阐述自主研发的 IFC 解析优势：① 针对部分商业 BIM 软件因多层映射遍历缺陷导致“多层屋檐只显示最高一层、其余图元缺失”的顽疾，通过递归映射堆栈与 Newell-Earcut 三角剖分实现多层屋檐/悬挑 100% 完整复原；② 针对 IFC 离散三角面导致的破碎表面，自研空间哈希折角法向重构算法（`computeCreasedNormals`，`creaseAngle = 55°`），将粗糙三角面重构为平滑连续曲面，同时精确锁死 90° 结构锐边；③ 门窗洞口布尔减运算（CSG）与金属拉伸网程序化识别。
  1. **Comprehensive README.md Restructuring & Accurate Feature Matrix**: Corrected inaccurate format claims in legacy documentation (removed unintegrated OBJ/MTL, STL, PLY; focused strictly on released IFC 2x3/4/4.3, GLTF/GLB, FBX, and COLLADA .dae); systematically added Multi-Version IFC Comparison Mode, CAD-standard dual-direction marquee selection, viewport-centered elevation presets, 50-step view history, Stencil Buffer solid capping, and universal 3D animation bar.
  2. **Detailed Superior Geometric Precision & Creased Normal Smoothing**: Highlighted proprietary IFC parser strengths surpassing commercial tools: ① Full recursive mapped item traversal and Newell-Earcut triangulation solving commercial tool bugs where only topmost roof tiers render; ② Proprietary spatial-hashed creased normal reconstruction (`computeCreasedNormals`, 55° threshold) transforming faceted tessellations into smooth continuous curved surfaces while preserving sharp 90° structural edges; ③ Real-time CSG wall void cutouts and procedural expanded mesh detection.

---

## [v1.261006] - 2026-10-06

### 多格式模型副标题与元数据档案全局联动、FBX加载与双语切换加固 / Multi-Format Model Subtitle & Inspector Metadata Profile Sync
- **标题栏副标题统一工程规范与检查器模型档案对齐 / Unified Title Bar Engineering Subtitle & Inspector Alignment**
  1. **多格式副标题统一格式规范**: 标题栏模型文件名下方小字副标题全局适配所有支持格式（IFC、FBX、DAE、glTF/GLB 以及演示模型），彻底淘汰原先加载非 IFC 模型时残留初始演示模型建筑描述的缺陷。统一采用紧凑工程格式：`格式版本 | 导出软件: ... | 单位: ... (轴向) | GIS: ... (若有)`，当文件缺少对应字段时优雅显示为“未指定 / Unspecified”。
  2. **深层元数据解析引擎拓展**: 在 `FBXLoader.js` 中新增版本（`FBXHeaderExtension.Version`）、原导出软件（`Creator`）、单位缩放比例（`UnitScaleFactor`）、上轴向（`UpAxis`）及 GIS 坐标参考系扫描；在 `ifc_parser.js` 中解析 `IFCPROJECTEDCRS` 与 `IFCGEOGRAPHICCRS`；在 DAE 解析中提取 COLLADA 版本号、导出工具软件及地理位置。
  3. **FBX 加载健壮化修复**: 修正了 `loadFBXModel` 中形参未定义引起的 `ReferenceError` 异常中断，确保真实 FBX 模型全流程完整载入并准确呈现元数据。
  4. **检查器「模型档案」属性卡片与双语即时联动**: 右侧检查器未选中构件时显示的“模型档案”属性卡片与副标题 100% 数据同步，新增“单位与坐标朝向”及“GIS 地理坐标系”展示行；切换中英文时即时刷新，无需重新加载模型，且智能保护已载入模型的文件名不被默认演示名覆盖。
  1. **Unified Multi-Format Subtitle Engineering Standard**: Subtitle beneath model name dynamically displays compact engineering metadata across all supported formats (IFC, FBX, DAE, glTF/GLB, Demo Model), replacing residual architectural demo text. Standardized structure: `Format Version | Software: ... | Unit: ... (Axis) | GIS: ... (if present)`, gracefully falling back to "Unspecified".
  2. **Deep Format Metadata Extraction**: Extended `FBXLoader.js` to parse FBX version, Creator, unit scale, up-axis, and GIS coordinate reference; integrated `IFCPROJECTEDCRS`/`IFCGEOGRAPHICCRS` in `ifc_parser.js`; extracted COLLADA version, authoring tool, and geolocation in DAE loader.
  3. **Robust FBX Loader Exception Fix**: Fixed a `ReferenceError` caused by undefined variable reference in `loadFBXModel`, ensuring seamless loading and full metadata propagation for real-world FBX models.
  4. **Inspector 'Model Profile' Synchronization & Bilingual Zero-Reload Switching**: The right-hand Model Profile inspector card synchronizes fully with the header subtitle, adding "Unit & Orientation" and "GIS / Coordinate Reference". Instant bilingual language toggle dynamically re-renders both header and inspector without reloading the model.

---

## [v1.261005] - 2026-10-05

### 最底部构件类型（Elements）溢出渐变内阴影与平滑滚动 / Bottom Bar Elements Overflow Edge Shadow & Smooth Scroll
- **构件分类标签溢出碰撞防护与平滑渐变内阴影 / Overflow Detection & Leftward Gradient Inner Shadow**
  1. **构件分类标签溢出内阴影指示**: 当底部栏 Elements 构件分类标签过多而延伸至右侧并被坐标值及性能 HUD 遮挡时，自坐标区域左侧边缘向左侧动态渲染平滑的渐变内阴影（Edge Shadow Gradient），与标签页溢出时的视觉质感保持一致，直观提示用户右侧存在未展示完全的标签内容。
  2. **鼠标滚轮横向平滑滚动与动态显隐**: 支持光标位于底部栏时直接通过鼠标滚轮进行水平平滑滚动（`deltaY` 转化为横向位移）；实时监听滚动位置与视口缩放尺寸，当滚动至末端时自动渐隐阴影。
  1. **Elements Overflow Edge Inner Shadow**: When category chips in the bottom bar overflow and collide with the right-side coordinates and performance HUD, dynamically renders a smooth leftward gradient inner shadow starting from the left boundary of the coordinates section.
  2. **Horizontal Wheel Scrolling & Dynamic Shadow Visibility**: Direct mouse-wheel horizontal scrolling over the bottom bar; continuously monitors scroll position and viewport resize, smoothly fading out the shadow when scrolled to the end.

### CAD 制图级鼠标交互与双向矩形框选 / CAD-Standard Marquee Box Selection & Surface-Pivot Orbit
- **鼠标按键交互体系升级与专业框选规则 / Mouse Interaction Overhaul & Window/Crossing Selection**
  1. **鼠标按键功能精细化重构**: 鼠标左键专用于点击选择与拖拽矩形框选；鼠标中键按住为平移（Pan）；鼠标右键短按弹出上下文操作菜单，长按拖拽则改为以光标当前所指构件表面空间坐标为轴心的精准环视（Surface-Pivot Orbit）。
  2. **CAD 专业实线窗口 vs 虚线交叉框选**: 向右拖拽展示实线蓝色选框（Window Selection，仅选中 100% 处于选框内部的构件）；向左拖拽展示虚线绿色选框（Crossing Selection，构件任意部分与选框相交或位于框内即被选中）。
  3. **组合框选与批量操作**: 按住 Ctrl 拖拽进行追加选择（并集），按住 Shift 拖拽进行去除选择（差集）；多选构件在右侧检查器提供批量显隐、批量隔离、批量缩放（Zoom to）、批量透明度滑块及公共属性集求交汇算。
  1. **Mouse Control Layout Refactor**: Left mouse button exclusively handles click selection and marquee box drag; middle mouse drag handles Pan; right click opens context menu, while right drag performs Orbit rotating precisely around the surface point under cursor.
  2. **CAD-Standard Window vs. Crossing Selection**: Dragging to the right renders a solid blue border (Window Selection, selecting elements completely enclosed); dragging to the left renders a dashed green border (Crossing Selection, selecting elements intersecting or enclosed).
  3. **Composite Box Selection & Batch Operations**: Ctrl-drag adds to selection (Union), Shift-drag subtracts from selection (Difference). Multi-selection inspector card provides batch visibility toggle, isolation, Zoom to, unified opacity slider, and intersected property sets.

### 左右面板收起按钮原地不动定位与浮动标题平滑滑移动画 / Stationary Sidebar Toggle Buttons & Smooth Floating Title Animations
- **收起/展开控制按钮绝对坐标锁定与视口浮动标题动效 / Stationary Toggle Anchor & Viewport Floating Title Transitions**
  1. **左右收起/展开按钮零跳动原地定位**: 消除原先面板收起后按钮因坐标硬编码（`top: 50px`）而向上跳动 6px 的视觉颠簸。重构左右面板头部布局（`.sidebar-header` / `.inspector-header`）为弹性绝对定位，确保无论面板处于展开、过渡中还是完全收起状态，左侧按钮恒定停留在 `(left: 14px, top: 56px)`、右侧按钮恒定停留在 `(right: 14px, top: 56px)`，像素级原地不动。
  2. **面板标题 3D 视口浮留与对齐**: 面板收起后标题文字不再隐藏，而是优雅浮留在 3D 视口上方。左侧 `MODEL HIERARCHY`（模型层级）停留在左侧按钮右侧 8px 处并保持左对齐；右侧 `INSPECTOR`（构件检查器）停留在右侧按钮左侧 8px 处并保持右对齐。
  3. **0.25s 同步贝塞尔平滑滑移动画**: 为面板标题加入平滑滑移动画（`cubic-bezier(0.4, 0, 0.2, 1)`），在面板收起过程中，标题文字从面板居中位置平滑无缝地滑移至按钮旁靠泊；展开时亦同步平滑回弹归位至面板中心。
  4. **高对比度文字阴影与视口穿透**: 标题文字增加复合暗部文本阴影（`0 1px 4px rgba(0, 0, 0, 0.8)` 与微晕），在掠过任意高亮或白色建筑模型表面时均清晰可辨，并设置 `pointer-events: none` 确保不干扰视口内三维交互。
  1. **Stationary Sidebar Toggle Buttons (Zero-Jump Positioning)**: Completely eliminated the 6px upward jump previously caused by hardcoded collapsed offsets. Re-engineered header layouts to maintain exact pixel coordinates (`left/right: 14px, top: 56px`) regardless of whether panels are expanded, transitioning, or collapsed.
  2. **Persistent Viewport Floating Titles & Alignment**: Sidebar titles remain visible over the 3D viewport when collapsed. Left "MODEL HIERARCHY" docks left-aligned 8px to the right of the left toggle; right "INSPECTOR" docks right-aligned 8px to the left of the right toggle.
  3. **Synchronous 0.25s Smooth Bezier Slide Animation**: Added synchronized slide transitions (`0.25s cubic-bezier(0.4, 0, 0.2, 1)`) so titles glide between their centered header positions and docked positions beside the toggle buttons during collapse/expand.
  4. **High-Contrast Text Shadows & Viewport Click-Through**: Enhanced title readability over bright 3D geometry using text drop shadows (`0 1px 4px rgba(0, 0, 0, 0.8)`), with `pointer-events: none` for uninterrupted 3D interaction.

### 右面板控件精简与聚焦操作命名统一 / Right Panel UI Streamlining & 'Zoom to' Label Alignment
- **右侧检查器卡片精简与构件操作词条规范 / Inspector UI Streamlining & Action Label Consistency**
  1. **移除右面板冗余的 Dist（可视距离）滑块**: 彻底移除右侧检查器首选项卡片（`.inspector-pref-card`）中重复的 Dist 滑动条，统一由左侧边栏“相机与可视距离”（`#tab-camera-content`）专属面板进行精细化控制与预设档位（1km\~10km）管理，优化右面板纵向排版空间。
  2. **构件操作按钮更名（Zoom to）**: 将右面板选中构件后的聚焦按钮由原先冗长的 "Zoom drawing" 更名为标准、凝练的 "Zoom to"（中文保持 "聚焦构件"），与视口右键上下文菜单中的 "Zoom to" 保持 100% 词义与风格统一。
  1. **Removed Redundant 'Dist' Slider from Right Panel**: Eliminated the duplicate Dist slider from the right Inspector preference card (`.inspector-pref-card`). Camera visible distance is now exclusively managed via the dedicated Left Sidebar Camera & Far Distance tab (`#tab-camera-content`), decluttering the right panel.
  2. **Renamed Inspector Selection Button to 'Zoom to'**: Renamed the right-hand element action button from "Zoom drawing" to "Zoom to" (keeping "聚焦构件" in Chinese), achieving consistency with the 3D viewport context menu.

### 高亮色纯度保真与全表面一致性校准（消除阳光漫反射漂白） / Pure Chroma Selection Highlight & Surface Color Uniformity Fix
- **高亮材质纯净度重构与多表面色值统一 / Pure Chroma Material Refactor & Multi-Surface Uniformity**
  1. **消除平行光漫反射冲淡与顶面漂白**: 针对此前因 `MeshLambertMaterial` 响应场景平行阳光照射，导致构件上表面受直射光强反射影响而发白变淡（如洋红 `#FF00FF` 被漂白冲淡成粉白色 `#ff92fa`，与侧表面 `#ff45ee` 及底面 `#f11de5` 出现色彩不一致且饱和度受损）的问题，全面重构高亮覆盖层为纯净非光照材质 `MeshBasicMaterial`。
  2. **100% 色彩饱和度与各表面色彩高度一致**: 彻底剥离场景主平行光漫反射和高光对高亮像素的冲淡污染，使构件无论顶面、侧面、斜面还是背光底面，均呈现 100% 纯正且一致的高亮设定色，达到专业 CAD/BIM 选中着色的最大饱和度与最高辨识度。
  3. **基于 EdgeLines 轮廓的高保真立体感**: 继续维持构件建筑特征轮廓线（`EdgeLines`）的极高绘制优先级（`renderOrder = 2000`），构件边缘线（如屋面立边咬缝、转角线条）在纯色高亮图层上始终锐利清晰，完美支撑三维体积感，彻底兼顾“纯正饱和的高亮色彩”与“清晰分明的空间立体轮廓”。
  1. **Elimination of Sunlight Bleaching on Top Faces**: Addressed the issue where lighting-aware materials (`MeshLambertMaterial`) reacted to the scene's directional sunlight, causing top surfaces to be bleached and washed out (e.g. Magenta `#FF00FF` becoming pinkish `#ff92fa` while side and bottom faces varied). Refactored selection overlays to pure unlit `MeshBasicMaterial`.
  2. **100% Pure Chroma & Consistent Surface Hue**: Stripped away directional light interference, guaranteeing that top, side, and bottom faces all render with identical, pure chroma and 100% color saturation matching the user-selected highlight color.
  3. **Volume Definition via EdgeLines Preservation**: Preserved `renderOrder = 2000` for architectural `EdgeLines`, ensuring razor-sharp edges float cleanly over the pure highlight layer to maintain full 3D spatial depth.

### 构件选中高亮算法重构与轮廓线保真 / Selection Highlight Algorithm Refactor & Edge Preservation
- **高亮渲染管线与透明度衰减算法重构 / Highlight Pipeline & Multi-Tier Opacity Linearization**
  1. **轮廓线（EdgeLines）渲染层级提升**: 将场景所有构件建筑边缘特征线（`EdgeLines`）的渲染顺序从 `renderOrder = 2` 提升至 `renderOrder = 2000`，并将高亮覆盖网格（`isHighlightOverlay`）与悬停覆盖网格的渲染顺序设定为 `renderOrder = 1`。彻底解决原先因高亮网格（999）最后绘制而将底层黑色轮廓线覆盖、洗白并抹除的缺陷，无论何种高亮透明度，边缘特征线（如立边咬缝、门窗洞口边框、墙脊线）始终 100% 锐利清晰可见。
  2. **阻断闭合几何体重叠透光翻倍（消除 DoubleSide 饱和溢出）**: 修正原算法中对所有构件统一强制使用 `DoubleSide` 透明覆盖的问题。闭合三维立体构件在无深度写入下绘制双面会导致前后两层半透明像素重叠累乘（实际透光率为 $2\alpha - \alpha^2$），导致 30% 滑块对应 51% 饱和度、65% 对应 88%、80% 对应 96%，造成透明度仅在 10%\~15% 轻微有效的视觉假象。现重构为智能继承几何体表面朝向（`FrontSide`），实现物理单层着色，使透明度滑块在 10%\~100% 全量程内均获得均匀、灵敏且线性自然的视觉过渡。
  3. **光照感知材质渲染（MeshLambertMaterial）**: 将原先无光照漫反射的扁平纯色材质 `MeshBasicMaterial` 升级为具备漫反射与自发光复合管线的 `MeshLambertMaterial`。高亮层自然承载太阳光照、法线方向与暗部阴影（附带 22% 适度发光辉光），彻底告别塑料贴片般的二维扁平面块，完美保留构件三维立体空间体积感。
  4. **多材质数组安全遍历与即时渲染响应**: 修复多材质模型在动态调节高亮颜色与透明度时因材质数组导致的属性更新异常，并加入 `needsRender = true` 实时刷新管线。
  1. **EdgeLines Render Order Elevation**: Raised architectural contour edge lines (`EdgeLines`) rendering precedence from `renderOrder = 2` to `renderOrder = 2000`, while anchoring selection and hover overlays at `renderOrder = 1`. This completely eliminates the issue where highlight overlays painted over and obscured the dark architectural edges.
  2. **Eliminated Closed-Mesh Opacity Compounding**: Addressed the double-layer opacity stacking bug caused by unconditional `THREE.DoubleSide` on closed volumes without depth write. Restructured overlays to adhere to single-layer exterior surfaces (`FrontSide`), linearizing the perceived opacity progression across the entire 10% to 100% slider range.
  3. **Lighting-Aware Shading with MeshLambertMaterial**: Upgraded from unlit `MeshBasicMaterial` to lighting-responsive `MeshLambertMaterial` with subtle emissive boost (22%), preserving sunlight reflection, normal shading, and ambient occlusion for authentic 3D architectural depth.
  4. **Multi-Material Array Safety & Instant Viewport Render**: Hardened material traversal in `updateHighlightAppearance` to gracefully handle sub-mesh material arrays, ensuring instant visual feedback upon dragging the opacity slider.

### 左右面板标签栏鼠标滚轮滚动防回弹修复 / Left & Right Panel Tabs Mouse-Wheel Scroll Stability Fix
- **标签栏鼠标滚轮横向滚动定位与防自动回弹 / Scroll-Position Retention & Anti-Springback**
  1. **事件冒泡误触发链阻断**: 排查并修复了侧边栏过渡结束事件（`transitionend`）冒泡导致视口重算的问题。原代码中遮罩阴影渐变（`.tabs-edge-shadow`）与箭头控件的 CSS `opacity` 过渡在滚轮滚动产生溢出时结束并向上传递至 `#left-sidebar` 与 `#right-sidebar`，误触发了 `onContainerResize()`；现已严格限制仅对侧边栏容器自身的展开/折叠（`width`/`transform`）进行重算。
  2. **滚动位置防重置与关注逻辑解耦**: 将“根据活动标签自动滚入视野”（`scrollActiveSidebarTabIntoView` / `scrollActiveInspectorTabIntoView`）与“滚轮事件监听及阴影指示计算”（`setupSidebarTabsScroll` / `updateSidebarTabsOverflow`）完全解耦。鼠标滚轮浏览其他标签栏、窗体缩放或侧边栏拉伸时仅更新边缘阴影和翻页箭头指示，绝不重置用户滚轮滚到的任意横向偏移位置。
  3. **移除全局 CSS smooth 滚动冲突**: 移除 `.sidebar-tabs-nav` 与 `.inspector-tabs-nav` 容器上的全局 `scroll-behavior: smooth`，杜绝连续鼠标滚轮刻度累加时由于中间平滑补间动画位置滞后造成的滚轮卡顿与位置截断；而箭头按钮点击与标签切换继续保持专属平滑滚入动画。
  4. **双向滚轮与触控板自适应**: 统一支持鼠标滚轮垂直轴（`deltaY`）及触控板水平手势（`deltaX`）平滑横向滚动，并在左右两面板均经真实浏览器测试保持零回弹。
  1. **Transitionend Bubbling Isolation**: Fixed an issue where CSS `opacity` transitions on inner tabs edge shadows (`.tabs-edge-shadow`) and chevron buttons bubbled `transitionend` events up to `#left-sidebar` and `#right-sidebar`, inadvertently triggering `onContainerResize()`. Now strictly guards `transitionend` handlers to only react to sidebar container's own `width` or `transform` transitions.
  2. **Decoupled Active Tab Focus from Generic Scroll & Overflow Updates**: Separated `scrollActiveSidebarTabIntoView` / `scrollActiveInspectorTabIntoView` from regular overflow and resize updates. Scrolling with mouse wheel or resizing panels will stably retain the user's horizontal scroll offset without snapping back to tab 0.
  3. **Eliminated CSS Smooth-Scroll Wheel Interference**: Removed `scroll-behavior: smooth` from `.sidebar-tabs-nav` and `.inspector-tabs-nav` to eliminate frame throttling and position truncation during rapid mouse wheel ticks, while preserving silky programmatic smooth transitions on chevron clicks and tab switching.
  4. **Dual-Axis Wheel & Trackpad Support**: Enhanced horizontal scroll responsiveness for both mouse vertical wheels (`deltaY`) and trackpad swipe gestures (`deltaX`) across left and right panels.

### COLLADA (.dae) 原生支持与通用动画播放器 / Native COLLADA (.dae) Support & Universal Animation Player
- **原生 COLLADA (.dae) 格式解析与建筑渲染管线 / Native COLLADA (.dae) Format Engine**
  1. **原生无依赖离线支持**: 集成 Three.js r128 官方 `ColladaLoader.js`，实现对 COLLADA (`.dae`，支持 1.4.1 与 1.5 规范) 三维模型的纯前端离线解析，无需任何后端服务或外部转码。
  2. **公制比例与坐标轴自动归一化**: 深度提取 DAE `<asset>` 元数据，严格解析 `<unit meter="..."/>` 与 `<up_axis>`（`Z_UP`、`Y_UP`、`X_UP`），自动按真实米制比例缩放并矫正世界坐标系至建筑场景（Y 为高程标高），确保与项目 IFC 及 GLTF/GLB 坐标基准 100% 吻合。
  3. **双面材质渲染（DoubleSide）与建筑轮廓线**: 针对 Trimble SketchUp、AutoCAD 等导出 DAE 时常见的反面镂空与背面剔除漏光问题，全量强制启用 `THREE.DoubleSide` 渲染；并自动生成特征边缘轮廓线（Architectural Edges），保持手绘施工图般的清晰立体质感。
  4. **双模混合层级树与语义分类**: 智能识别构件名、材质名及节点路径中的建筑语义关键词（Wall、Slab、Column、Beam、Roof、Door、Window 等），自动归纳进结构、楼层与分类面板；无关键词时无缝回退至 DAE 视觉场景图（Visual Scene Graph）。
  5. **分离贴图装配模态框**: 复用通用贴图解析器与智能模糊/跨扩展名匹配逻辑，当 DAE 引用外部缺失贴图时即时弹出交互式贴图装配窗口，支持拖拽批量补齐或纯色跳过加载。
  1. **100% Client-Side Offline Support**: Integrated official Three.js r128 `ColladaLoader.js` into the standalone single-file viewer, providing full native loading for COLLADA (`.dae`, 1.4.1 & 1.5) without backend dependencies or server transcoding.
  2. **True Metric Scale & Up-Axis Normalization**: Accurately parses `<unit meter="..."/>` and `<up_axis>` (`Z_UP`, `Y_UP`, `X_UP`), converting models to authentic metric scale with Y as elevation, guaranteeing seamless alignment with IFC and GLTF models.
  3. **DoubleSide Material Enforcement & Architectural Edges**: Forces `THREE.DoubleSide` on all DAE materials to eliminate SketchUp back-face culling holes and backface transparency artifacts. Automatically extracts coplanar-filtered architectural contour edge lines.
  4. **Dual-Mode Hybrid Hierarchy Tree**: Automatically parses architectural keywords (Wall, Slab, Column, Beam, Roof, Door, Window, etc.) into structured BIM categories; gracefully falls back to raw visual scene graph nodes for non-architectural assets.
  5. **Separated Texture Modal Integration**: Seamlessly connects to the interactive texture assembly modal when external texture files are referenced, supporting multi-batch drag-and-drop resolution or clean solid shaded fallback.

- **通用动画播放器栏（#animation-player-bar，支持 DAE、FBX 与 GLTF） / Universal Animation Player Bar**
  1. **视口底部悬浮播放器**: 在 3D 视口底部正中（图钉图例上方）设计高品质悬浮胶囊播放条（半透明毛玻璃背景、青色光晕与紧凑流线控件），**同时支持 DAE、FBX 与 GLTF 模型的三维动画与骨骼驱动播放**。
  2. **智能显隐**: 当模型包含动画剪辑（AnimationClips）时自动优雅滑出显示；对于静态建筑模型（IFC、静态 DAE/FBX/GLTF）自动保持隐藏，绝不遮挡视口。
  3. **全功能交互控制**:
       - **播放/暂停切换**: 包含动态 SVG 图标切换与无缝暂停恢复；
       - **实时进度条与时间游标**: 毫秒级时间读数（`00:02.5 / 00:05.0`），支持鼠标滑块任意拖拽定位（Scrubbing）并在拖拽过程中实时静帧驱动三维模型姿态；
       - **循环播放切换**: 单击快速切换无限循环（`LoopRepeat`）或单次播放后自动定格静止（`LoopOnce`）；
       - **四档倍速循环切换**: 单击依次循环切换 `0.5x` -> `1.0x` -> `1.5x` -> `2.0x`；
       - **多动画片段选择下拉框**: 当模型包含多个动画通道时自动呈现紧凑下拉菜单供用户随时切换片段。
  1. **Bottom-Center Floating Capsule Player**: Positioned at the bottom center of the 3D viewport with frosted glass backdrop, cyan accent glow, and compact layout, natively supporting transform and skeletal animations across **DAE, FBX, and GLTF models**.
  2. **Intelligent Visibility**: Automatically emerges when an animated model is loaded, and stays completely hidden for static models to preserve an uncluttered viewport canvas.
  3. **Comprehensive Interactive Controls**:
       - **Play/Pause Toggle**: Interactive button with animated SVG icon switching and smooth pause resumption;
       - **Time Scrubber Slider**: Millisecond-accurate timestamp display (`00:02.5 / 00:05.0`) with real-time pose scrubbing during slider dragging;
       - **Loop Mode Toggle**: Toggles between infinite repeat (`LoopRepeat`) and single-pass clamp (`LoopOnce`);
       - **Multi-Speed Cycling**: Cycles playback speed across `0.5x`, `1.0x`, `1.5x`, and `2.0x`;
       - **Multi-Clip Dropdown**: Automatically surfaces a clip selector dropdown when multiple animation tracks exist in the file.

---

## [v1.261004] - 2026-10-04

### 悬停交互与材质高亮优化 / Hover Feedback & Material Lighting
- **鼠标指上构件改用 10% 透明度白色叠加层 / Translucent 10% White Hover Overlay**
  - 优化鼠标滑过 3D 构件时的动态悬停高亮逻辑。此前加法混合（Additive Blending）在浅色材质（如白色混凝土、金属屋顶、浅色木材）上容易因光强相加造成高光过曝、将构件彻底泛白为纯白色；现调整为标准透明混合（`NormalBlending`），覆盖一层半透明度仅为 10%（`opacity: 0.10`）的白色蒙版（透明玻璃构件进一步降为 5%）。保留构件原有纹理、色泽及阴影细节的同时，提供极其克制、细腻的浅白色交互提亮反馈。
  - Refined the 3D element cursor hover feedback. Previously, additive blending caused light-colored materials (such as standing-seam zinc roofing, concrete pads, and timber siding) to clip to solid white highlights; transitioned to standard normal blending (`NormalBlending`) with a delicate 10% translucent white overlay (`opacity: 0.10`, dialed down to 5% for transparent glass panels). Preserves the element's authentic base hue, material textures, and shadows while offering subtle, elegant interactive visual feedback.

### 交互优化与右键操作逻辑 / Interaction Refinement & Context Menu Logic
- **右键上下文菜单不改变构件选中状态 / Context Menu Preserves Component Selection**
  - 彻底重构 3D 视口右键菜单（Context Menu）操作逻辑。移除此前在右键按下时强制对鼠标落点进行射线拾取、并自动改选鼠标下构件（或空白处取消选中）的旧逻辑，改为**右键操作完全不改变构件的选中状态**。用户先前无论是在视口中左键选定还是在左侧层级树中选中的构件，在视口任意位置（甚至临近构件或空白处）点击右键均严格针对当前已选构件弹出「隐藏」、「隔离」、「聚焦（Zoom to）」及「局部剖切盒」等操作，彻底避免因鼠标轻微偏移误选邻近构件或丢失选中的问题。若当前无任何构件被选中，在画面任意处点击右键均呈现视口全局菜单（「显示全部」、「全景居中」、「重置初始视图」），交互更加符合专业 CAD/BIM 直觉。
  - Completely refactored the 3D viewport right-click context menu interaction logic. Removed the legacy behavior where right-clicking performed raycasting under the cursor and forcefully mutated or cleared component selection. Right-clicking now strictly preserves the active selection state without alteration. All context actions (Hide, Isolate, Zoom to, Section Box) reliably target the user's intentionally selected element even if the right-click occurs near adjacent meshes or in blank space. If no element is selected, right-clicking anywhere consistently presents the global canvas actions (Show All, Fit to Model, Reset View), eliminating unintended selection changes caused by cursor drift.

### 视图导航历史与撤销/重做引擎 / View History & Undo/Redo Engine
- **50 步视图导航历史栈（Undo / Redo）与同款圆角导航按钮组 / 50-Step Camera Navigation History Stack & Matching Rounded Button Group**
  1. 在 3D 视口上方快速视图工具区的 `Persp` 按钮右侧新增一对紧凑视图导航历史按钮——「上一视图（Undo Navigation）」与「下一视图（Redo Navigation）」，封装在同款风格圆角矩形边框（`.btn-group`）内，保持视觉层级与交互语言高度统一。
  2. 采用高效、无性能损耗的 50 步轻量化历史栈引擎（单步快照仅 \~150 字节，50 步仅占约 7.5 KB 内存）。
  3. 全面覆盖并自动记录用户各类视角操作：鼠标左键轨道旋转（Orbit）、右键/中键平移（Pan）、滚轮游标缩放（Wheel Zoom，300ms 去抖聚合）、视角预设切换（Iso, Plan, N, S, E, W）、透视/正交切换（Persp/Ortho）、右键与检查器聚焦（Zoom to）、全景居中（Fit View）以及 3D 罗盘立方体旋转交互。
  4. 支持按键快捷键 `Alt+ArrowLeft`（后退/上一视图）与 `Alt+ArrowRight`（前进/下一视图），遵循主流建筑 CAD / BIM（Revit、ACC）操作直觉。
  5. 实现 350ms 平滑相机补间动画与状态防抖、历史分叉智能修剪（分支导航时清空多余前进未来）、首尾边界自动灰显禁用（`.tool-btn:disabled` 半透明且拦截点击），并在中英文切换时即时同步工具提示文案。
  1. Added a pair of compact View History navigation buttons—"Previous View (Undo Navigation)" and "Next View (Redo Navigation)"—immediately to the right of the `Persp` projection button within `#nav-center-views`. Styled in an identical rounded rectangular group frame (`.btn-group`, 28px height, 5px border-radius, 2px inset padding) for pixel-perfect design alignment.
  2. Implemented a zero-overhead 50-step circular camera snapshot stack (\~150 bytes per snapshot, \~7.5 KB total memory footprint).
  3. Automatically tracks and debounces all camera interactions: orbit rotation, right/middle-button panning, cursor-guided wheel zooming (coalesced via 300ms debounce timer), preset view jumps (Iso, Plan, N, S, E, W), projection switching (Persp/Ortho), right-click & Inspector Zoom-to framing, Fit View resets, and 3D compass cube interactions.
  4. Wired standard CAD/BIM keyboard shortcuts `Alt+ArrowLeft` and `Alt+ArrowRight` for fluid keyboard-driven viewpoint traversal.
  5. Equipped with 350ms cubic easing tween transitions, animation cancellation protection against overlapping clicks, intelligent branch pruning upon fresh navigation, reactive disabled states at stack boundaries, and dynamic bilingual tooltips across English and Chinese.

### 视角与构件聚焦优化 / Viewport & Component Framing
- **右键 Zoom to 构件聚焦比例提升至 70% / Increased Zoom to Component Occupancy to 70%**
  - 将右键菜单「聚焦到构件（Zoom to）」及检查器「全景居中（Zoom to Element / Group）」的视口画面占比从原先的 50% 显著提升至 70%。透视模式（Perspective）与正交模式（Orthographic）均严格以构件 3D 外接球直径占视口较窄维度（垂直高度）70% 为基准精确推算相机视线推进距离与正交视锥半高。构件特写更大、建筑细节更清晰，上下保留 15% 紧凑舒适的留白空间。
  - Upgraded the right-click "Zoom to" and Inspector framing occupancy ratio from 50% to 70%. In both Perspective and Orthographic camera modes, the target distance and frustum bounds are computed so the component's 3D bounding sphere diameter occupies 70% of the tighter viewport dimension (screen height). Produces closer, more detailed component inspection with balanced 15% breathing margins.

### 界面重构与矢量图标升级 / UI Refinement & Vector Icons
- **Persp 斜向透视立方体图标与同款圆角矩形框 / Oblique Perspective Cube Icon & Matching Rounded Frame**
  - 将透视按钮（Persp / 透视）的图标升级为具有真实建筑两点透视景深感的斜向透视立方体矢量图标（中脊垂直前凸，顶面及底面斜向两侧灭点汇聚延伸，与 Ortho 的等距平行轴测立方体形成直观、强烈的透视与正交对比）。同时为 Persp/Ortho 投影切换按钮配备与旁边工程视角预设组（Iso, Plan, N, S, E, W）完全同款同尺寸的圆角矩形框（`.btn-group`，外高 28px、内高 22px、5px 圆角、2px 边距内衬），实现顶栏控件风格的高度统一与像素级对齐。
  - Upgraded the Perspective toggle (Persp / 透视) SVG icon to an oblique 2-point perspective wireframe cube, featuring a prominent foreground vertical leading edge and dynamic convergence towards lateral vanishing points. This creates an immediate, intuitive visual contrast with Ortho's parallel isometric cube. Enclosed the Persp/Ortho toggle within an identical rounded rectangular group frame (`.btn-group`, 28px height, 5px border-radius, 2px inset), ensuring full visual parity with the adjacent quick view preset bar.

### 缺陷修复与模型层级净化 / Bug Fixes & Hierarchy Sanitization
- **过滤剖切引擎内部 Stencil 模板缓冲辅助网格 / Filter Clipping Stencil Helper Meshes from Model Tree & Stats**
  - 彻底排查并修复剖切引擎（Clipping Engine）实体剖面封口（Stencil Cap）辅助几何体被意外泄露至构件树与统计面板的缺陷。由于双通道 Stencil 算法为场景中 300 个实体构件各生成了 14 个辅助通道网格（合计 4,200 个），此前场景遍历时因缺少过滤条件，导致其被错误归入名为 `Model Structure`（类别 `Component`）的假节点中，且因名称为空全部显示为 `Element`、因 Gizmo 保护无法聚焦（Zoom to）。新增统一网格分类器 `isModelElementMesh()`，将这 4,200 个底层渲染辅助网格从构件树、底栏类别标签及三角面数统计中彻底排除。演示模型真实三角面数从虚高的 367,730 面精准回归真实的 27,866 面，真实构件数精准归位为 329 个。
  - Thoroughly diagnosed and resolved an issue where internal rendering helpers generated by the clipping engine's two-pass stencil capping pipeline leaked into the model hierarchy tree and statistics. For each of the \~300 solid villa meshes, 14 stencil passes (1 plane pair + 6 box face pairs = 4,200 meshes) are mounted on the scene graph. Without filtering, these were erroneously collected into a fallback `"Model Structure"` group as 4,200 `"Element"` leaves that could not be selected or zoomed to. Implemented a centralized `isModelElementMesh()` filter, completely isolating stencil gizmos from model trees, bottom legends, and geometry counters. The villa's reported triangle count dropped from an inflated 367,730 to its authentic 27,866 triangles, with authentic total elements cleanly reflected as 329.

### 视觉与品牌呈现 / Visual & Brand Identity
- **3D 视口左下角轻量水印徽标 / Viewport Watermark Logo (Bottom-Left Corner)**
  - 在 3D 主视口左下角无缝嵌入用户专属 WW Monogram 徽标，设定为 32px 物理尺寸与 20% 半透明度（`opacity: 0.2`），优雅对称呼应右下角 3D 罗盘。配置 `pointer-events: none` 与 `user-select: none`，确保所有鼠标交互（场景旋转 Orbit、平移 Pan、缩放 Zoom、构件拾取 Raycasting、右键菜单 Context Menu 及测量标定）零阻碍、完全无感穿透点击。采用 Base64 Data URI 原生内嵌，严格保持 100% 离线单文件架构。
  - Seamlessly embedded the user's custom WW monogram logo in the bottom-left corner of the 3D viewport canvas, sized at exactly 32px by 32px with 20% subtle opacity (`opacity: 0.2`) to symmetrically balance the 3D compass on the bottom right. Strictly configured with `pointer-events: none` and `user-select: none` to guarantee 100% click-through transparency, ensuring mouse orbit navigation, panning, zooming, raycast selection, context menus, and measurements operate completely unimpeded. Embedded via Base64 Data URI to uphold single-file zero-server offline portability.

### 界面重构与优化 / UI Revamp & UX Enhancements
- **顶部工具栏层级精简与去重 / Top Toolbar Hierarchy Simplification & De-duplication**
  - 移除顶部导航栏中与侧边栏功能重复且层级不一致的 6 个面板展开按钮（Section, Lighting, Camera, Labels, Model, Inspector），恢复顶栏轻量清爽布局；左侧模型树与右侧检查器完整保留原生停靠/折叠（Dock/Collapse）按钮。
  - Removed 6 redundant top toolbar panel toggles (Section, Lighting, Camera, Labels, Model, Inspector) whose hierarchies conflicted with sidebar tabs and dock toggles, establishing a clean, focused header while preserving dedicated sidebar dock/collapse buttons.
- **快速视角居中排列与 3D 视口自适应对齐 / Viewport-Centered Dynamic View Preset Bar**
  - 将工程视角快捷按钮（Iso、Plan、N、S、E、W）保留在顶部栏，并在水平方向上严格对照 3D 视口（Viewport）物理中心动态实时居中排列。当左侧或右侧侧边栏折叠、展开或鼠标拖拽改变面板宽度时，视角工具栏自适应平滑追踪新视口中心，确保始终居于 3D 场景正上方。
  - Retained quick camera view presets (Iso, Plan, N, S, E, W) in the top navbar and dynamically aligned their horizontal center to the exact geometric midpoint of the 3D viewport canvas. The bar smoothly tracks and realigns in real-time as left/right sidebars resize or collapse.
- **独立正交/透视投影按钮与线框矢量图标 / Standalone Projection Toggle & Architectural Wireframe Icons**
  - 将正交/透视切换从视角方向按钮组中独立解耦为单独按钮（`Persp` / `Ortho`，中文为 `透视` / `正交`）。设计并配备了高辨识度的工程线框 SVG 图标：透视模式下呈现具强烈景深汇聚感的一点透视立方体（Converging Perspective Cube），正交模式下呈现各边严格等距平行的轴测立方体（Parallel Isometric Cube），随中英双语与高亮活动状态无缝切换。
  - Decoupled the projection mode toggle from the directional presets into an independent button. Outfitted with high-contrast architectural wireframe SVG vector icons: a converging 1-point perspective tunnel cube for Perspective mode, and a strictly parallel isometric cube for Orthographic mode, supporting instant bilingual switching.
- **视野范围 (Dist) 滑动条迁移至检查器第一组 / Relocated Visible Distance Slider to Inspector Card**
  - 将原顶栏的视野范围（Dist）读数与滑动条移至右侧检查器（Inspector）首组偏好卡片中，置于 3D 标签（3D Labels）正上方。滑动条排版与宽度严格参照已有控件对齐（115px 规范宽度与等宽数值），与左侧相机面板及快捷距离预设双向实时联动。
  - Relocated the camera visible distance (Dist) readout and slider into the inspector preferences card directly above 3D Labels. Slider width and layout strictly follow the established 115px standard, operating in full bidirectional synchronization with camera settings.

### 新增与改进 / Added & Improved
- **项目累计总工时自动化精算与记录 / Automated Cumulative Development Time Tracking**
  - 建立基于真实工程步骤与时间戳日志的工时精算模型（45分钟闲置阈值切片），精确统计项目自创建以来的累计有效开发工时（27.04 小时，跨 13 个活跃冲刺），并深度整合至单文件打包管线，实现每次发布自动精算、同步更新。
  - Integrated an automated engineering telemetry model calculating active development hours (27.04 hours across 13 sprints, 45-min idle cutoff) from granular transcript logs. Hooked directly into the compilation pipeline to guarantee automated re-calculation upon every build.
- **悬停高亮轻微提亮且不改变原色 / Subtle Additive Brightness Boost for Hovered Elements**
  - 重构鼠标指向构件时的悬停着色策略。移除原有的生硬青蓝色蒙版（Cyan Overlay），改用基于构件自身真实色彩与纹理的加法混合模式（`THREE.AdditiveBlending`），在严格保持构件自身色相（Hue）和饱和度（Saturation）的前提下，仅施加轻微的柔和光晕提亮（Lightness Boost，透明度 16%，半透明构件 6%），消除刺眼高亮，观感沉稳柔和。
  - Overhauled hover highlight visual feedback. Replaced harsh cyan wash overlay with an additive blending overlay (`THREE.AdditiveBlending`) derived strictly from the element's authentic base color and texture map. Fully preserves the element's natural hue and saturation while imparting a gentle, sophisticated luminance lift (16% opacity, 6% for transparent elements) without color distortion.
- **检查器操作栏动态对齐透明度滑动条 / Dynamically Aligned Continuous Opacity Slider**
  - 在右侧构件检查器（Inspector）中，在模型档案（Model Profile）与选中构件（Selected Element）卡片的操作按钮上方新增连续透明度调节滑动条（10% \~ 100%）。滑动条最右侧与下方“复制概要 / 全景居中 / 导出 JSON”3个按钮的最右边缘保持像素级动态对齐，侧边栏宽度改变时自适应缩放；支持实时透视建筑内部构造。
  - Introduced a continuous opacity adjustment slider (10% to 100%) in the right inspector panel directly above the action button row ("Copy Summary / Fit View / Export JSON" for model profile, and navigation buttons for selected components). The rightmost edge of the slider is dynamically and pixel-perfectly aligned with the right boundary of the button group across all sidebar widths, offering fluid real-time transparency inspection into building interiors.
- **项目目录结构规范化重组 / Project Workspace Directory Structure Consolidation**
  - 将工作区完整归拢至 `H:\我的云端硬盘\Software Develop\BIM Scope\` 专属项目根目录下，保留核心代码库 `Project` 与独立离线交付目录 `Deliverables`，清理父级目录冗余副本与历史同步脚本。
  - Consolidated the active repository into the dedicated project root `H:\我的云端硬盘\Software Develop\BIM Scope\`, maintaining the active Git repo `Project` and offline release folder `Deliverables`, eliminating root-level folder redundancy and obsolete mirror scripts.

### 新增功能 / Added
- **顶部工具栏正交/透视一键切换 / One-Click Orthogonal / Perspective Camera Projection**
  - 顶部视图快捷栏原 `Fit` 按钮升级为一键切换相机投影模式的 `Persp` / `Ortho` 按钮（中文状态下为 `透视` / `正交`）。处于正交模式时按钮呈现鲜明的高亮青色活动状态（`.active`）。
  - Replaced the redundant 'Fit' button in the top view preset toolbar with a direct one-click toggle between Perspective and Orthographic projection (`Persp` $\leftrightarrow$ `Ortho`), highlighting in active cyan glow when Orthographic mode is engaged.
- **观察平面尺度平滑无跳跃衔接 / Zero-Scale-Jump Seamless Mathematical Transition**
  - 切换算法在目标观察平面（Target Plane）处精确守恒视锥物理高度（$H = 2 \times D \times \tan(\text{FOV} / 2)$），切换瞬间模型在视口中的屏幕像素大小严格一致，杜绝了突兀的视觉跳跃。
  - Mathematically preserves frustum height at the target plane during projection conversion, guaranteeing exact screen-pixel scale matching with zero visual jump.
- **正交模式 CAD 级全量交互对齐 / Full CAD-Grade Navigation Parity in Orthographic Mode**
  - 在正交相机下完整支持光标定点滚轮缩放（Zoom to cursor）、屏幕空间平移（Pan）、虚拟枢轴环绕旋转（Orbit）、视口自适应缩放（Container Resize）、构件双击聚焦定位（Zoom to Element/Box）以及所有立面/平面工程预设视角切换。
  - Complete interaction parity in Orthographic mode including wheel zoom-to-cursor, screen-space pan, virtual pivot orbit, responsive canvas resize updates, and architectural view presets (Plan, North, South, East, West, Iso).
- **NSEW 预设视角严格正对轴线方向 / Strict Axis-Aligned NSEW Elevation Views**
  - 移除原预设视角中 20° 的下倾俯视夹角（`dist * 0.35`），将北向、南向、东向、西向四个立面相机的观察高度严格锁定于模型几何中心标高（`pos.y = center.y`），实现视角 100% 水平正对三维坐标轴向（$\pm Z$、$\pm X$）的标准工程立面图投影。
  - Eliminated the legacy 20° downward tilt pitch (`dist * 0.35`); locked camera elevation strictly to the model center height (`pos.y = center.y`) for North, South, East, and West presets, delivering 100% true horizontal, axis-aligned engineering elevations along the coordinate axes ($\pm Z$, $\pm X$).
- **演示模型更名与 3D 标签默认静默 / Demo Model Renaming & Default Labels Off**
  - 初始示范模型正式更名为 `Demo Model`；3D 构件空间图钉标签（3D Labels）默认置为关闭状态，保持视口画面的纯净开阔，用户可在顶部工具栏或检查器中随时一键开启。
  - Renamed initial architectural template to `Demo Model`; defaulted floating 3D billboard pin labels to off upon loading for clean, unobstructed viewing, togglable anytime via navbar or inspector.
- **多语言与反馈联动 / Localization & Live Feedback**
  - 按钮文案、悬停 Tooltip 提示以及切换完成 Toast 弹窗全面支持中英文双语实时联动。
  - Full bilingual i18n synchronization for button labels, tooltip titles, and toast feedback.

### 新增功能 / Added
- **构件剖切断面端头圆头化 / Round End Caps on Cut Contours**
  - 在剖切截面边缘线段两端生成 16 细分共面圆盘扇面，自由开口（如门窗洞口、隔墙断口）呈现优雅平滑的圆头端帽（`stroke-linecap: round`）。
  - Generated 16-segment in-plane circular fan discs at cut segment terminals; free openings (doors, windows, partition ends) now display smooth architectural round end caps.
- **构件相交转角平滑连接 / Smooth Corner & Miter Joins**
  - 墙体转角交界处通过共面圆盘平滑拼接，消除了先前矩形线段相交处产生的硬角台阶与外凸毛刺。
  - Miters and corners where sliced walls meet are seamlessly joined by in-plane discs, eliminating protruding sharp notches and rectangular step artifacts.

### 体验与视觉优化 / Improved
- **断面边缘轮廓线粗细减半 / Cut Contour Thickness Halved**
  - 截面深色外边框宽度精准缩减 50%（半宽由约 3.6cm 调至约 1.8cm），金黄 45° 剖面斜线填充更显舒展，整体图纸线条更轻盈精致。
  - Refined cut contour band width by 50% (half-width reduced from \~3.6cm to \~1.8cm), achieving balanced proportions and professional CAD drawing aesthetics.
- **消除中心虚线噪点 / Eliminated Centerline Dashing**
  - 停用 1px 细线层的直接光栅化绘制，彻底消除多边形与线条共面深度冲突导致的虚线毛刺。
  - Disabled direct rasterization of the 1px centerline, completely resolving depth z-fighting and stippled dashed artifacts on the contour ribbons.

### 新增功能 / Added
- **构件截面动态实体封闭 / Dynamic Stencil Section Capping**
  - 依托 WebGL 模板缓冲（Stencil Buffer）双通道管线，无论是单剖切面还是 6 面剖切盒，切入实体构件内部时均自动实时封口。
  - Implemented real-time dynamic manifold capping for both Section Plane and 6-sided Section Box via a dual-pass WebGL Stencil Buffer pipeline.
- **45° 屏幕空间斜线剖面填充 / 45° Diagonal Screen-Space Hatching**
  - 截面填充采用建筑学标准 45° 斜线纹理，底色为暖金深黄（`#d9b606`），斜线采用屏幕空间像素恒定步长（14px 间距、1.8px 线宽），视口任意缩放旋转均不产生摩尔纹或模糊。
  - Applied architectural 45° diagonal hatching over warm golden amber base (`#d9b606`) with constant screen-space pitch (14px spacing, 1.8px width), remaining crisp across all zoom levels without moiré patterns.
- **深色外边缘粗轮廓 / Architectural Bold Cut Outlines**
  - 实时计算三角面与剖切面交线，生成贴合截面边缘的建筑深石墨色（`#1e293b`）外轮廓线圈。
  - Real-time extraction of triangle-plane intersections rendered as dark charcoal (`#1e293b`) perimeter boundary bands.

### 体验优化与修复 / Improved & Fixed
- **开放地表网格智能剔除 / Open Terrain Winding Leak Prevention**
  - 自动识别并剔除单层开放地表与地形网格（Site & Terrain），防止因缺少封闭背面造成的模板泄漏。
  - Excluded single-sided open terrain meshes from the stencil pass, preventing winding leaks while preserving solid architectural components.
- **解耦辅助框显隐 / Decoupled Visual Helpers**
  - 截面封闭与粗轮廓线完全独立于 Gizmo 显示开关，即使关闭辅助线显示，剖切截面封闭效果仍 100% 正常保持。
  - Section capping and outlines operate completely independently of helper visibility toggles.

### 新增功能 / Added
- **模型树右键菜单无缝扩展 / Hierarchy Tree Context Menu Parity**
  - 左侧构件树（叶子构件与分支节点）右键菜单完全对齐 3D 视口右键菜单，支持隔离、隐藏、缩放聚焦。
  - Extended viewport context menu to left hierarchy tree items and group branches (Isolate, Hide, Zoom to Group).
- **一键自适应剖切至选中构件 / "Move Section Plane/Box to here"**
  - 右键菜单根据当前激活工具动态提供“将剖切面/盒移至此处”，剖切面平移紧贴构件而不破坏可见性；剖切盒自适应包围并居中所选构件。
  - Context menu dynamically features "Move Section Plane/Box to here", precisely placing the plane tangent to the element or tightly bounding the element with the section box.
- **切除部分线框模式开关 / Cut-away Wireframe Toggle**
  - 剖切控制组新增独立开关，可在实体剖开后保持被切除部分的半透明线框骨架可见。
  - Added a dedicated toggle to visualize sliced-off geometry in translucent wireframe mode.
- **辅助框与 Gizmo 显隐开关 / Show/Hide Section Helpers**
  - 支持一键隐藏剖切平面网格、剖切盒半透明体与全部 Gizmo 手柄，仅保留纯净剖切视图，且仍可通过控制面板滑块调节。
  - Added toggle to hide plane helpers, box volumes, and all gizmos for a distraction-free section view while keeping slider controls active.

### 界面与交互重构 / UI & Interaction Overhaul
- **剖切模式切换按钮等宽互斥化 / Equal-Width Segmented Mode Toggle**
  - 将原下拉菜单升级为固定等宽联排互斥按钮（Section Plane / Section Box），中英文下自适应最长文本。
  - Replaced dropdown with equal-width segmented toggle buttons auto-sized to the longest label across languages.
- **剖切轴向三联互斥按钮 / Tri-State Axis Buttons**
  - 将轴向下拉框重构为联排三联按钮（X Easting, Y Northing, Z Elevation），点击即时生效。
  - Replaced axis dropdown with inline segmented buttons (X Easting, Y Northing, Z Elevation).
- **轴向色谱映射与高亮反差 / Standard Axis Colors & Yellow Hover Glow**
  - 剖切面与剖切盒手柄全量提高色彩饱和度与不透明度，统一遵循 X红、Y绿、Z蓝；鼠标指上手柄高亮为鲜艳黄（`#ffea00`）。
  - Enhanced gizmo saturation and opacity; arrows follow standard X-Red, Y-Green, Z-Blue with bright yellow hover highlight (`#ffea00`).
- **动态切向箭头方向 / Dynamic Arrow Cut-Direction**
  - Section Plane 箭头始终动态指向被切除的一侧；点击 Invert 翻转时箭头即时同步反转。
  - Plane gizmo arrow dynamically points toward the cut-away side and flips immediately when inverted.
- **绝对 5° 旋转吸附 / Absolute 5-Degree Rotation Snap**
  - 开启吸附后，旋转角度固定自 0° 绝对起算按 5 的整数倍吸附（如 17° 吸附至 15° 或 20°），杜绝相对累加偏移。
  - Snapping is now strictly locked to absolute multiples of 5° from 0° (e.g., 17° snaps to 15° or 20°).

### 界面与体验大修 / UI & UX Refinement
- **Inspector 属性检查器面板重构 / Inspector Layout Redesign**
  - 标题栏居中对齐；顶部标签页增加平滑水平滚动条与滚动阴影指示；属性表组采用可折叠手风琴（Accordion）设计。
  - Centered inspector header, enabled smooth horizontal scroll for tabs with indicator gradients, and introduced collapsible accordion property groups.
- **视口与元件树双向柔和高亮 / Subtle Bi-directional Hover Glow**
  - 鼠标悬浮在 3D 构件或左侧元件树列表项时，触发浅青色柔和微光高亮，显著提升目标拾取辨识度。
  - Added subtle light-cyan hover highlight across both the 3D viewport elements and hierarchy tree items.
- **自适应响应式布局与视口保护 / Responsive Layout & Viewport Protection**
  - 动态检测屏幕宽度，视口区域受保护不低于 40%；在窄屏或移动端自动收起侧边栏，并保留用户手动拖拽调宽的个性化偏好。
  - Adaptive sidebar sizing protecting minimum 40% 3D viewport area; automatically collapses on small screens while preserving manual user drag overrides.

---

## [v1.261003] - 2026-10-03

### 几何计算与模型引擎 / Geometry Engine & IFC Processing
- **门窗洞口布尔开洞修复 / CSG Wall Void Cutouts**
  - 修复内置别墅示范模型中凹形楼梯与复杂窗洞口的布尔相交裁切，墙体与门窗开洞完全精确吻合。
  - Corrected CSG boolean void cutouts for windows and concave stairs in the architectural sample model.
- **挡土墙与地形边界对齐 / Retaining Wall Alignment**
  - 调整北侧与东侧混凝土挡土墙坐标几何，与自然地貌斜坡实现无缝闭合搭接。
  - Aligned north/east concrete retaining walls with topography mesh for seamless architectural fitting.

---

## [v1.261002] - 2026-10-02

### IFC 与元数据引擎 / IFC Parser & 3D Labels
- **纯客户端流式 IFC 解析器 / Zero-Server Client-side IFC Parser**
  - 支持 IFC 2x3、IFC 4、IFC 4.3 架构文件的纯前端内存流式解析，快速提取图元几何、构件层级及 Psets 属性集。
  - In-memory streaming IFC parser supporting IFC 2x3, 4, and 4.3 with complete geometry, hierarchy, and Pset extraction.
- **3D 视口图钉标签系统 / Viewport 3D Floating Pin Labels**
  - 支持构件关键信息的三维空间浮动图钉展示，具备自适应相机朝向、近大远小缩放及防遮挡闪烁优化。
  - Interactive 3D billboard pin labels anchored to elements with camera orientation tracking and anti-flicker smoothing.

---

## [v1.261001] - 2026-10-01

### 核心功能与基础平台 / Core Features & Foundation
- **单文件零依赖编译器 / Standalone Single-File Compiler**
  - 确立 `build_viewer.py` 自动化打包管线，将 Three.js 引擎、着色器、字体图标与业务逻辑打包为单文件 `BIMScope.html`。
  - Established `build_viewer.py` compiler producing a single-file, 100% offline distribution (`BIMScope.html`).
- **多格式 3D/BIM 支持 / Broad File Format Support**
  - 支持 IFC、GLTF、GLB、FBX、OBJ+MTL、STL、PLY 的直接拖拽与打开查看。
  - Direct drag-and-drop loading for IFC, GLTF/GLB, FBX, OBJ+MTL, STL, and PLY models.
- **真 3D 视口罗盘 / True 3D Viewport Compass**
  - 26 个工程观察视角（轴测、俯视/平面、东南西北立面及透视视角一键切换）。
  - 26-view 3D interactive compass supporting Isometric, Top/Plan, Elevations, and Perspectives.
- **ACC 虚拟枢轴轨道漫游 / ACC Virtual Pivot Orbit Controls**
  - 基于构件几何中心或点击表面锚点的顺滑轨道旋转漫游体验。
  - Autodesk Construction Cloud style virtual pivot orbit rotation centered on clicked points or selection centers.
- **动态太阳能与天文日照 / Solar Daylight Simulation**
  - 基于地理经纬度与真太阳时计算太阳方位角与高度角，提供 24 小时动态光照模拟。
  - Astronomical solar simulation calculating azimuth/altitude from coordinates for real-time 24h sunlight studies.
- **高精度空间测量 / Precision 3D Measurement**
  - 支持顶点与表面吸附，同时输出三维空间距离与 $\Delta X, \Delta Y, \Delta Z$ 正交差值。
  - Vertex and surface snapping distance measurement with simultaneous 3D Euclidean distance and orthogonal offsets.
- **双语国际化 / Full Bilingual Localization**
  - 界面全部元素支持中文与英文一键即时无缝切换。
  - Seamless instant one-click switching between English and Simplified Chinese across all UI elements.
