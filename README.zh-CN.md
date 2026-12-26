# WWBIM Scope

[English](README.md) | **简体中文**

> 🌐 **在线即刻体验（GitHub Pages）**：[https://wwbim.github.io/BIM-Scope/](https://wwbim.github.io/BIM-Scope/)  
> 推荐安装为 PWA 离线应用，界面更简洁，无需联网即可使用。

> **纯前端、离线单文件 Web BIM 与三维工程查看器**  
> 基于 Three.js 构建 • 无后端依赖 • 单文件便携分发

![WWBIM Scope 主界面](assets/screenshots/zh/main.png)
*WWBIM Scope 主界面（演示模型）*

---

## 主要功能

### 1. 多格式支持与场景加载
- **BIM 与通用三维格式**：支持 IFC（`2x3` / `4` / `4.3` 流式解析、属性集与空间结构）、glTF / GLB（内置离线 Meshopt 与 KTX2/Basis Universal 解码器）、FBX（保留 3ds Max `PHYSICAL_MTL` PBR 与无损顶点索引）、COLLADA（`.dae`）、Wavefront OBJ（`.obj` / `.mtl`），并内置程序化演示模型。
- **点云与实景三维**：支持 Potree 八叉树点云（1M / 2M / 5M / 10M 四档预算）、OGC 3D Tiles（`tileset.json` / `.b3dm` / 内嵌 Draco）与 Bentley ContextCapture 3MX（离线 OpenCTM 动态 LOD 流式加载）。如需将 `.las` / `.laz` 点云转换为 Potree 格式，可使用配套工具 [Las2Web](https://github.com/wwbim/Las2Web)。
- **KML / KMZ、GeoJSON、LandXML、Shapefile 与 CAD DXF**：支持离线解析 KML / KMZ（多级 Folder 树）、GeoJSON、LandXML（TIN 地形曲面、含缓和曲线与竖曲线的路线、三维管网与测量点）、Shapefile（`.zip` 与散文件 `.shp`+`.dbf`+`.prj`）— 均限定新加坡 SVY21 范围（含外扩 1 km 缓冲）并支持 SHD 高程修正与 `ΔRL` 微调；以及无地理范围限制的 ASCII DXF（图层、块嵌套、自适应平滑圆弧、文字图集标注、`Z-Up`/`Y-Up` 与单位缩放）；含矢量线条的文件均提供 GPU 等比 `Lineweight` 线宽倍率滑块（`1× \~ 8×`）。
- **在线地图与 3D Tiles**：支持在无模型时直接打开新加坡 **2D 地图**（默认 **OneMap**，可按需叠加 **Esri World Imagery Wayback** 历史卫星图与 **Google 2D 地图** 卫星/混合/路网），以及基于 SVY21 锚点叠加 **Google Earth 3D Tiles**（支持云端代理口令或自带密钥 BYOK）与 **Cesium ion**，提供 `500 m \~ 3 km` / `全岛` AOI、SHD 高程修正与本地 `localStorage` 会话复用。加载任何在线 2D 或 3D 地图时会自动关闭视口参考网格。
- **灵活加载与坐标对齐**：支持上下双区多文件拖拽顺序加载（新场景 / 追加合模）、本地文件夹直选与子目录贴图自动匹配；支持加载后实时调整 `Y-Up` / `Z-Up` 轴向与单位缩放、SVY21（`EPSG:3414`）坐标对齐及 SHD 高程修正。
- **大模型解析与渲染性能**：针对超大型 IFC、FBX 与多模型合模场景深度优化，集成线性 STEP 索引、按需属性集加载、4 阶段真实进度条、Web Worker 后台轮廓线提取与旋转 LOD、迭代式 CSG 洞口批处理、SVY21 相对中心（RTC）高精度批渲染、基于高斯散度的闭合实体单面剔除、跨文件/文件内无损几何显存去重（`SharedGeometryCache`），以及全局贴图自动抗摩尔纹（最高 `16×` 硬件各向异性过滤、三线性 Mipmap 与 UV 频率着色器偏置）。在独显工作站/桌面级显卡环境下，实测同时加载多个 IFC 模型（总计约 600 MB、2,000 万三角面、2,300 万顶点）并叠加 Google 3D Tiles 与 3MX 倾斜摄影仍可保持约 30 FPS 流畅交互（实际帧率取决于设备 GPU 与浏览器硬件加速，核显办公笔记本将相应降低）。

![多模型、点云与 3D Tiles 叠加效果](assets/screenshots/zh/perf-multi-model-overlay.png)
*多模型、点云与 3D Tiles 叠加效果*

![多 IFC 模型帧率实测（总计约 600 MB、2,000 万三角面、2,300 万顶点）](assets/screenshots/zh/perf-600mb-ifc-fps.png)
*多 IFC 模型帧率实测（总计约 600 MB、2,000 万三角面、2,300 万顶点）*

![更大规模多 FBX 加载帧率实测（总计 2.09 GB、5,600 万面、4,600 万顶点，含 8400×6900 分辨率 160 MB 贴图文件）](assets/screenshots/zh/perf-large-fbx-fps.png)
*更大规模多 FBX 加载帧率实测（总计 2.09 GB、5,600 万面、4,600 万顶点，含 8400×6900 分辨率 160 MB 贴图文件）*

### 2. 三维导航、视口与响应式界面
- **相机漫游、指南针与全岛视距**：支持表面枢轴环绕、原地环视、滚轮近距穿墙、双击构件聚焦/穿透、无裁切 3D 指南针与球外 `N/S/E/W` 悬浮字母（中心点击转全局俯视；内侧四方指针点击转保持视野的局部俯视；外环/字母支持 `±15°` 四正容错吸附水平立面与水平锁定）、正交/透视切换、50 步视图历史撤销/重做、**Plan 俯视锁定**（正交无倾斜，仅绕竖轴旋转）、五档 `1 \~ 100 km` 可视距离滑块（含高空动态 `near` 防闪烁）及 `1 km` 自动淡出的视口参考网格。
- **多指触屏与自适应界面**：支持单指旋转/框选、双指平移捏合、三指环视与长按右键菜单；基于 **Fluent 2** 中性设计体系重构，浮窗与弹窗采用单层亚克力磨砂玻璃，内置开源 `Inter` 与 `JetBrains Mono` 字体及 `28px` 精简状态栏；全局偏好统一收敛至 `设置`（含 `Resolution`、`3D Tiles Detail`、`Fast Orbit` 与自动跟随主题的选中高亮色）；顶栏在空间充足时动态完整显示文件名并以圆角胶囊徽标呈现扩展名，随宽度 5 级渐进收起；左右面板在 50% 视口阈值平滑压缩并自动收放；平板端采用浮层侧栏，手机端（≤640 px）采用底部四键导航与上弹抽屉。
- **结构树、检查器与空闲休眠**：左面板 3 个分页共享搜索框，采用扁平树行、彩色细线 SVG 几何类型图标（点 / 线 / 面 / 3D 实体）及多格式文件图标；右侧检查器提供单行 `复制 / 适应视图 / 导出` 按钮并查看属性集、显存去重统计、透明度与矢量线宽；按需渲染引擎在静止时自动休眠（CPU 归零）并配合 `ResizeObserver` 消除每帧布局回流；支持中英双语与深浅主题切换。

### 3. 构件选择与快捷键
- **CAD 双向框选与多选**：向右拖拽为窗口选（全包含），向左拖拽为交叉选（相交即选）；支持 `Ctrl` 加选/反选、`Shift` 减选及多选批量操作。
- **穿透循环选择与 X-Ray 高亮**：开启「穿透循环选择」开关后，可在原地连续点击逐层切换遮挡构件，并自动启用双层 X-Ray 选中高亮（可见部分正常高亮，被遮挡部分暗淡半透明透视显示）。
- **双模式快捷键**：提供标准单键与 Revit 风格双字母两套方案，附带按键提示胶囊与全屏速查看板（`?`）。

![双模式快捷键速查看板](assets/screenshots/zh/shortcuts.png)
*双模式快捷键速查看板（单键标准模式与 Autodesk Revit 双字母模式）*

### 4. 剖切与空间测量
- **剖切面与 6 轴剖切盒**：支持 5° 旋转吸附、被切区域线框显示与实时模板断面封口；右键菜单支持将剖切盒/剖切面定位至所选区域。

![剖切断面封口](assets/screenshots/zh/section.png)
*剖切面与实时模板断面封口*

- **五类空间测量**：支持单点坐标、两点距离（含 $\Delta X / \Delta Y / \Delta Z$ 与坡度）、三点空间与投影角度、圆弧/球面半径，以及多点折线与闭合面积（含自交检测）。
- **智能对象捕捉**：在启用测量工具时自动激活，支持端点、中点、圆心与边线上最近点捕捉，其余时间保持待机以免干扰浏览。

![空间测量与捕捉](assets/screenshots/zh/measure.png)
*三维距离测量（含 ΔX / ΔY / ΔZ、坡度与实时对象捕捉）*

### 5. 模型对比、日照与动画
- **同格式模型对比**：入口位于 `打开 ▾ → 模型对比`。基于 `GlobalId` 与几何特征识别未变、新增、删除与修改构件，点击发生几何或位置变化的构件可叠加显示旧版半透明轮廓。
- **日照与动画播放**：支持 24 小时太阳光照与阴影模拟，以及 DAE / FBX / GLTF 模型的悬浮动画播放控制条。

### 6. 纯离线运行与 PWA 安装
- **单文件便携分发**：所有脚本、样式与解码器均内嵌于单一 `.html` 文件，无需后端服务即可本地打开，模型数据保留在浏览器内存中。
- **PWA 独立应用**：配备 Web App Manifest 与 Service Worker，支持安装为离线桌面应用窗口。

---

## 快速开始

### 直接使用
直接访问**在线即刻体验（GitHub Pages）**：[https://wwbim.github.io/BIM-Scope/](https://wwbim.github.io/BIM-Scope/)（推荐安装为 PWA 离线应用），或双击本地 `WWBIMScope.html` / `index.html` 在现代浏览器（Chrome、Edge、Firefox、Safari）中离线运行。

---

## 版权与许可

**WWBIM Scope** 版权归 `WWBIM` 所有，保留所有权利（`Copyright (c) WWBIM. All rights reserved.`）。本程序以编译后的独立单文件 HTML 形式免费提供使用；内部开发工程、构建脚本与工具链不对外公开发布。

本打包产物内嵌使用了以下开源组件（完整版权声明与许可条款亦随单文件 HTML 一并内嵌）：
- **Three.js (r128)** & Three.js Loaders/Controls — MIT License (`Copyright 2010-2021 Three.js Authors`)
- **fflate** — MIT License (`Copyright (c) 2020 Arjun Barrett`)
- **Potree / potree-core** — BSD 2-Clause License (`Copyright (c) 2011-2020, Markus Schütz`)
- **Google Draco** — Apache License 2.0 (`Copyright 2017 The Draco Authors`)
- **meshoptimizer** — MIT License (`Copyright (c) 2016-2024 Arseny Kapoulkine`)
- **Basis Universal / KTX2** — Apache License 2.0
