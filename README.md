# WWBIM Scope

**English** | [简体中文](README.zh-CN.md)

> 🌐 **Live Web App (GitHub Pages)**: [https://wwbim.github.io/BIM-Scope/](https://wwbim.github.io/BIM-Scope/)  
> Recommended to install as a PWA for a cleaner window and full offline use.

> **A Client-Side, Offline Standalone Web BIM & 3D Engineering Viewer**  
> Built with Three.js • No Backend Required • Single-File Distribution

![WWBIM Scope Main Interface](assets/screenshots/en/main.png)
*WWBIM Scope Main Interface (Demo Model)*

---

## Key Features

### 1. Multi-Format Support & Scene Loading
- **BIM & General 3D Formats**: Supports IFC (`2x3` / `4` / `4.3` streaming parsing, property sets, and spatial hierarchy), glTF / GLB (with offline Meshopt & KTX2/Basis Universal decoders), FBX (with 3ds Max `PHYSICAL_MTL` PBR preservation and lossless vertex indexing), COLLADA (`.dae`), Wavefront OBJ (`.obj` / `.mtl`), plus a built-in procedural demo model.
- **Point Clouds & Reality Meshes**: Supports Potree octree point clouds (1M / 2M / 5M / 10M budget tiers), OGC 3D Tiles (`tileset.json` / `.b3dm` / embedded Draco), and Bentley ContextCapture 3MX (offline OpenCTM dynamic LOD streaming). For converting `.las` / `.laz` point clouds into Potree format, see the companion tool [Las2Web](https://github.com/wwbim/Las2Web).
- **KML / KMZ, GeoJSON, LandXML, Shapefile & CAD DXF**: Offline parsing for KML / KMZ (nested Folder tree), GeoJSON, LandXML (TIN surfaces, alignments with spirals & vertical profiles, 3D pipe networks & CgPoints), and Shapefile (`.zip` and loose `.shp`+`.dbf`+`.prj`) — all validated to Singapore SVY21 bounds (+1 km buffer) with SHD Correction and `ΔRL` offset; plus unrestricted ASCII DXF (layers, nested blocks, adaptive smooth arcs, text atlas labels, `Z-Up`/`Y-Up`, and unit scaling); vector files with lines include a GPU proportional `Lineweight` slider (`1× \~ 8×`).
- **Online Maps & 3D Tiles**: Opens Singapore **2D Maps** directly without a model (**OneMap** by default, optionally stacked with **Esri World Imagery Wayback** historical satellite imagery and **Google 2D Maps** Satellite/Hybrid/Roadmap), and overlays **Google Earth 3D Tiles** (Cloud Proxy passcode or Bring Your Own Key (BYOK)) and **Cesium ion** onto active SVY21 anchors with `500 m \~ 3 km` / `All SG` AOI, SHD Correction, and local `localStorage` session reuse. Loading any online 2D or 3D map automatically hides the Viewport Grid.
- **Flexible Loading & Coordinate Alignment**: Supports split multi-file drag-and-drop (New Scene / Append), local folder picking with automatic subfolder texture matching, post-load `Y-Up` / `Z-Up` axis & scale tuning, SVY21 (`EPSG:3414`) alignment, and SHD Correction.
- **Large-Model Parsing & Rendering Performance**: Engineered for massive IFC, FBX, and federated multi-model scenes with linear STEP indexing, lazy property sets, 4-stage wall-clock progress, Web Worker background architectural edge extraction with orbit LOD, iterative CSG opening batching, SVY21 Relative-To-Center (RTC) high-precision batch rendering, Gauss-verified closed-solid backface culling, cross-file/intra-file lossless geometry VRAM deduplication (`SharedGeometryCache`), and global texture anti-moiré (up to `16×` hardware anisotropic filtering, trilinear mipmaps, and UV-frequency shader bias). Reference benchmark on a discrete-GPU desktop/workstation: simultaneously loading multiple IFC models (\~600 MB total, \~20M triangles, \~23M vertices) alongside Google 3D Tiles and 3MX photogrammetry runs smoothly at \~30 FPS (actual frame rate depends on GPU hardware and browser acceleration; integrated-graphics office laptops will see lower frame rates).

![Multi-Model, Point Cloud & 3D Tiles Overlay](assets/screenshots/en/perf-multi-model-overlay.png)
*Multi-Model, Point Cloud & 3D Tiles Overlay*

![Multi-IFC Benchmark Frame Rate (\~600 MB total, \~20M triangles, \~23M vertices)](assets/screenshots/en/perf-600mb-ifc-fps.png)
*Multi-IFC Benchmark Frame Rate (\~600 MB total, \~20M triangles, \~23M vertices)*

![Large Multi-FBX Loading Frame Rate (2.09 GB total, 56M triangles, 46M vertices, incl. 8400×6900 160 MB texture)](assets/screenshots/en/perf-large-fbx-fps.png)
*Large Multi-FBX Loading Frame Rate (2.09 GB total, 56M triangles, 46M vertices, incl. 8400×6900 160 MB texture)*

### 2. Viewport, Navigation & Responsive UI
- **Camera Navigation, Compass & Island-Scale Range**: Surface-pivot orbiting, look-around, close-range wheel pass-through, double-click focus/pass-through, unclipped 3D compass with outer billboard `N/S/E/W` labels (center fits global plan; inner pointers rotate local plan keeping scope; outer ring/labels snap `±15°` to cardinal elevations with horizontal lock), Ortho/Persp toggle, 50-step view undo/redo, **Plan View Lock** (tilt-locked Ortho planar yaw rotation), 5-step `1 \~ 100 km` visible distance slider with adaptive `near` clip, and a viewport grid that fades out beyond `1 km`.
- **Multi-Touch & Adaptive Interface**: Supports 1-finger orbit/box-select, 2-finger pan/pinch, 3-finger look-around, and long-press context menu; built on a **Fluent 2** neutral design system with single-pass frosted Acrylic floating panels/modals, bundled `Inter` & `JetBrains Mono` fonts, and a slim `28px` status bar; global preferences live in `Settings` (with `Resolution`, `3D Tiles Detail`, and `Fast Orbit` frame-rate options, plus dynamic accent-synced selection highlight); the topbar dynamically expands full filenames with rounded extension pill badges and compacts progressively in 5 stages (shrinking icons and collapsing into the `⋮` menu before floating Quick Views into the viewport); sidebars smoothly narrow and auto-collapse/restore at the 50% viewport threshold; tablet uses overlay drawers and phone (≤640 px) uses a 4-tab bottom bar with draggable sheets.
- **Hierarchy Tree, Inspector & Idle Sleep**: Browse and filter across all 3 tabs with a shared search bar, flat borderless rows, colored SVG geometry-type icons (points, lines, surfaces, 3D solids), and distinct file-type icons on the left; inspect properties, VRAM dedup stats, opacity, and vector lineweight with single-line `Copy / Fit View / Export` actions on the right; on-demand rAF rendering sleeps cleanly when idle (`0%` CPU) using `ResizeObserver`-cached viewport sizing; full bilingual EN/ZH and Dark/Light theme support.

### 3. Element Selection & Shortcuts
- **CAD Box Selection & Multi-Select**: Drag right for Window selection (fully enclosed) and left for Crossing selection (intersecting or enclosed), with `Ctrl` add/toggle, `Shift` subtract, and batch inspector actions.
- **Cycle Selection with X-Ray Highlight**: When enabled in `Settings`, repeated clicks at the same spot cycle through occluded elements along the sightline, and selection overlays switch to a dual-pass X-ray highlight (normal brightness when visible, dimmed translucent behind occluders).
- **Dual Shortcut Schemes**: Offers both standard single-key and Revit-style two-letter presets, with an on-screen key capsule and `?` cheatsheet overlay.

![Dual Shortcut Schemes](assets/screenshots/en/shortcuts.png)
*Dual Shortcut Schemes (Standard Single-Key & Autodesk Revit 2-Letter)*

### 4. Sectioning & 3D Measurement
- **Section Plane & 6-Axis Section Box**: Supports 5° rotation snapping, cut-away wireframe mode, and real-time stencil section capping, plus right-click placement around selected elements.

![Section Plane & Capping](assets/screenshots/en/section.png)
*Section Plane & Real-Time Stencil Capping*

- **Five 3D Measurement Modes**: Single-point coordinates, two-point distance (with $\Delta X / \Delta Y / \Delta Z$ and slope), three-point spatial & projected angles, arc/sphere radius, and multi-point polyline & closed area (with self-intersection checks).
- **Context-Aware Snapping**: Activates automatically during measurement tools (Endpoint, Midpoint, Center, and Nearest on Edge) and stays in standby during normal navigation.

![3D Measurement & Snapping](assets/screenshots/en/measure.png)
*3D Distance Measurement with ΔX / ΔY / ΔZ, Slope & Live Snapping*

### 5. Model Comparison, Solar & Animation
- **Homogeneous Model Comparison**: Accessible via `Open ▾ → Model Compare`. Compares revisions by `GlobalId` and geometry to highlight unchanged, added, deleted, and modified elements, with a translucent pre-revision overlay for shifted/reshaped parts.
- **Solar Study & Animation Player**: 24-hour solar azimuth/elevation shadow simulation and a floating playback bar for DAE, FBX, and GLTF animations.

### 6. Offline Execution & PWA Support
- **Single-File Portable Distribution**: Embeds all scripts, styles, and decoders into one standalone `.html` file that runs locally without a server, keeping model data in browser memory.
- **PWA Support**: Includes Web App Manifest and Service Worker for standalone offline desktop installation.

---

## Quick Start

### Direct Usage
Open the **Live Web App** directly in your browser: [https://wwbim.github.io/BIM-Scope/](https://wwbim.github.io/BIM-Scope/) (recommended to install as a PWA for offline desktop use), or double-click `WWBIMScope.html` / `index.html` locally in any modern browser (Chrome, Edge, Firefox, Safari) to run offline.

---

## Copyright & License

**WWBIM Scope** is proprietary software (`Copyright (c) WWBIM. All rights reserved.`). The compiled standalone HTML distribution is provided free for end-user viewing; the internal development project, build scripts, and tooling are kept private.

This standalone distribution bundles the following open-source libraries (with full copyright & license notices embedded in the compiled HTML):
- **Three.js (r128)** & Three.js Loaders/Controls — MIT License (`Copyright 2010-2021 Three.js Authors`)
- **fflate** — MIT License (`Copyright (c) 2020 Arjun Barrett`)
- **Potree / potree-core** — BSD 2-Clause License (`Copyright (c) 2011-2020, Markus Schütz`)
- **Google Draco** — Apache License 2.0 (`Copyright 2017 The Draco Authors`)
- **meshoptimizer** — MIT License (`Copyright (c) 2016-2024 Arseny Kapoulkine`)
- **Basis Universal / KTX2** — Apache License 2.0
