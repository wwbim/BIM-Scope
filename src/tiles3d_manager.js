/**
 * OGC / Cesium 3D Tiles 1.0 & 1.1 Streaming Engine for Three.js r128
 * Supports 100% offline local folder loading (FileSystemDirectoryHandle lazy O(1) + FileMap fallback),
 * .b3dm / .glb / .gltf / .cmpt / external sub-tilesets, offline Draco WASM decoding,
 * Float64 ECEF -> ENU / SVY21 rebasing, SLA SGeoid09 geoid height correction,
 * GPU clipping planes, measurement raycasting, and LRU memory management.
 */
(function (global) {
  'use strict';

  function normalizePosixPath(pathStr) {
    if (!pathStr) return '';
    let clean = String(pathStr).split('?')[0].split('#')[0];
    try {
      clean = decodeURIComponent(clean);
    } catch (e) {}
    clean = clean.replace(/\\/g, '/').replace(/^\/+/, '');
    const parts = [];
    for (const seg of clean.split('/')) {
      if (!seg || seg === '.') continue;
      if (seg === '..') {
        if (parts.length > 0) parts.pop();
      } else {
        parts.push(seg);
      }
    }
    return parts.join('/');
  }

  function joinPosixPath(baseDir, relPath) {
    if (!relPath) return normalizePosixPath(baseDir);
    if (String(relPath).startsWith('/')) {
      return normalizePosixPath(relPath);
    }
    return normalizePosixPath(baseDir ? `${baseDir}/${relPath}` : relPath);
  }

  function getDirName(posixPath) {
    const idx = posixPath.lastIndexOf('/');
    return idx >= 0 ? posixPath.slice(0, idx) : '';
  }

  function isJsonTilesetUri(uri) {
    if (!uri) return false;
    return String(uri).split('?')[0].split('#')[0].toLowerCase().endsWith('.json');
  }

  function resolveProviderUri(provider, baseDir, relUri) {
    if (provider && typeof provider.resolveUri === 'function') {
      return provider.resolveUri(baseDir, relUri);
    }
    return joinPosixPath(baseDir, relUri);
  }

  function getProviderBaseDir(provider, uri) {
    if (provider && typeof provider.getBaseDir === 'function') {
      return provider.getBaseDir(uri);
    }
    return getDirName(normalizePosixPath(uri));
  }

  function getMimeFromExt(pathStr) {
    const ext = (pathStr || '').split('.').pop().toLowerCase();
    if (ext === 'png') return 'image/png';
    if (ext === 'jpg' || ext === 'jpeg') return 'image/jpeg';
    if (ext === 'webp') return 'image/webp';
    if (ext === 'bin') return 'application/octet-stream';
    if (ext === 'json' || ext === 'gltf') return 'application/json';
    return 'application/octet-stream';
  }

  // --- Local Provider 1: FileSystemDirectoryHandle (O(1) lazy directory lookup) ---
  class DirectoryHandleTilesProvider {
    constructor(dirHandle, rootSubPath = '') {
      this.rootHandle = dirHandle;
      this.rootSubPath = normalizePosixPath(rootSubPath);
      this.dirCache = new Map();
      this.dirCache.set('', dirHandle);
    }

    _resolvePath(relPath) {
      return joinPosixPath(this.rootSubPath, relPath);
    }

    async _getDirHandle(dirPath) {
      if (!dirPath) return this.rootHandle;
      if (this.dirCache.has(dirPath)) return this.dirCache.get(dirPath);
      const segments = dirPath.split('/').filter(Boolean);
      let cur = this.rootHandle;
      let acc = '';
      for (const seg of segments) {
        acc = acc ? `${acc}/${seg}` : seg;
        if (this.dirCache.has(acc)) {
          cur = this.dirCache.get(acc);
          continue;
        }
        cur = await cur.getDirectoryHandle(seg);
        this.dirCache.set(acc, cur);
      }
      return cur;
    }

    async getFile(relPath) {
      const fullPath = this._resolvePath(relPath);
      const dirPath = getDirName(fullPath);
      const fileName = fullPath.split('/').pop();
      try {
        const dirHandle = await this._getDirHandle(dirPath);
        const fileHandle = await dirHandle.getFileHandle(fileName);
        return await fileHandle.getFile();
      } catch (err) {
        // Case-insensitive directory fallback if exact match missed
        const dirHandle = await this._getDirHandleCI(dirPath);
        if (!dirHandle) throw new Error(`File not found: ${fullPath}`);
        const targetLower = fileName.toLowerCase();
        for await (const entry of dirHandle.values()) {
          if (entry.kind === 'file' && entry.name.toLowerCase() === targetLower) {
            return await entry.getFile();
          }
        }
        throw new Error(`File not found: ${fullPath}`);
      }
    }

    async _getDirHandleCI(dirPath) {
      if (!dirPath) return this.rootHandle;
      if (this.dirCache.has(dirPath)) return this.dirCache.get(dirPath);
      const segments = dirPath.split('/').filter(Boolean);
      let cur = this.rootHandle;
      for (const seg of segments) {
        let next = null;
        try {
          next = await cur.getDirectoryHandle(seg);
        } catch (e) {
          const target = seg.toLowerCase();
          for await (const entry of cur.values()) {
            if (entry.kind === 'directory' && entry.name.toLowerCase() === target) {
              next = entry;
              break;
            }
          }
        }
        if (!next) return null;
        cur = next;
      }
      return cur;
    }

    async readText(relPath) {
      const file = await this.getFile(relPath);
      return await file.text();
    }

    async readArrayBuffer(relPath) {
      const file = await this.getFile(relPath);
      return await file.arrayBuffer();
    }

    async exists(relPath) {
      const fullPath = this._resolvePath(relPath);
      const dirPath = getDirName(fullPath);
      const fileName = fullPath.split('/').pop();
      try {
        const dirHandle = await this._getDirHandle(dirPath);
        await dirHandle.getFileHandle(fileName);
        return true;
      } catch (e) {
        try {
          const dirHandle = await this._getDirHandleCI(dirPath);
          if (!dirHandle) return false;
          const targetLower = fileName.toLowerCase();
          for await (const entry of dirHandle.values()) {
            if (entry.kind === 'file' && entry.name.toLowerCase() === targetLower) return true;
          }
        } catch (err) {}
        return false;
      }
    }

    async listDir(relPath = '') {
      const fullPath = this._resolvePath(relPath);
      const out = [];
      try {
        const dirHandle = await this._getDirHandle(fullPath);
        for await (const entry of dirHandle.values()) {
          out.push({ name: entry.name, kind: entry.kind });
        }
      } catch (e) {}
      return out;
    }
  }

  // --- Local Provider 2: FileList / FileMap fallback ---
  class FileMapTilesProvider {
    constructor(fileList, entryRelPath = 'tileset.json') {
      this.exactMap = new Map();
      this.lowerMap = new Map();
      this.baseMap = new Map();
      this.rootDir = entryRelPath ? getDirName(normalizePosixPath(entryRelPath)) : '';

      for (const f of fileList) {
        const rawRel = f.webkitRelativePath ? normalizePosixPath(f.webkitRelativePath) : normalizePosixPath(f.name);
        if (!rawRel) continue;
        this.exactMap.set(rawRel, f);
        this.lowerMap.set(rawRel.toLowerCase(), f);
        const base = rawRel.split('/').pop().toLowerCase();
        if (!this.baseMap.has(base)) {
          this.baseMap.set(base, f);
        }
      }
    }

    exists(relPath) {
      const norm = joinPosixPath(this.rootDir, relPath);
      if (this.exactMap.has(norm) || this.lowerMap.has(norm.toLowerCase())) return true;
      const directNorm = normalizePosixPath(relPath);
      if (this.exactMap.has(directNorm) || this.lowerMap.has(directNorm.toLowerCase())) return true;
      return false;
    }

    listAllPaths() {
      return Array.from(this.exactMap.keys());
    }

    getFile(relPath) {
      const norm = joinPosixPath(this.rootDir, relPath);
      let file = this.exactMap.get(norm) || this.lowerMap.get(norm.toLowerCase());
      if (!file) {
        const directNorm = normalizePosixPath(relPath);
        file = this.exactMap.get(directNorm) || this.lowerMap.get(directNorm.toLowerCase());
      }
      if (!file) {
        const base = norm.split('/').pop().toLowerCase();
        file = this.baseMap.get(base);
      }
      if (!file) {
        throw new Error(`File not found in dropped files: ${norm}`);
      }
      return file;
    }

    async readText(relPath) {
      return await this.getFile(relPath).text();
    }

    async readArrayBuffer(relPath) {
      return await this.getFile(relPath).arrayBuffer();
    }
  }

  // --- Shared Offline Draco Loader Singleton ---
  let sharedDracoLoader = null;
  let cachedWasmArrayBuffer = null;

  function decodeBase64ToArrayBuffer(b64) {
    const binaryStr = atob(b64);
    const len = binaryStr.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      bytes[i] = binaryStr.charCodeAt(i);
    }
    return bytes.buffer;
  }

  function getOfflineDracoLoader() {
    if (sharedDracoLoader) return sharedDracoLoader;
    if (typeof THREE === 'undefined' || typeof THREE.DRACOLoader !== 'function') {
      return null;
    }

    const loader = new THREE.DRACOLoader();
    loader.setDecoderConfig({ type: 'wasm' });
    loader.setWorkerLimit(2);
    loader.setDecoderPath('');

    const offlineAssets = typeof window !== 'undefined' ? window.__BIMSCOPE_OFFLINE_DRACO__ : null;
    if (offlineAssets && offlineAssets.wrapperJs && offlineAssets.wasmB64) {
      const origLoadLibrary = loader._loadLibrary.bind(loader);
      loader._loadLibrary = function (url, responseType) {
        const name = String(url || '').toLowerCase();
        if (name.includes('draco_wasm_wrapper.js')) {
          return Promise.resolve(offlineAssets.wrapperJs);
        }
        if (name.includes('draco_decoder.wasm')) {
          if (!cachedWasmArrayBuffer) {
            cachedWasmArrayBuffer = decodeBase64ToArrayBuffer(offlineAssets.wasmB64);
          }
          return Promise.resolve(cachedWasmArrayBuffer.slice(0));
        }
        return origLoadLibrary(url, responseType);
      };
    }

    sharedDracoLoader = loader;
    return sharedDracoLoader;
  }

  function disposeObject3D(root) {
    if (!root) return;
    const textures = new Set();
    const materials = new Set();
    const geometries = new Set();

    root.traverse((obj) => {
      if (obj.geometry) geometries.add(obj.geometry);
      if (obj.material) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) {
          if (!m) continue;
          materials.add(m);
          for (const key of Object.keys(m)) {
            const val = m[key];
            if (val && val.isTexture) textures.add(val);
          }
        }
      }
    });

    geometries.forEach((g) => { try { g.dispose(); } catch (e) {} });
    materials.forEach((m) => { try { m.dispose(); } catch (e) {} });
    textures.forEach((t) => { try { t.dispose(); } catch (e) {} });
  }

  // --- OGC 3D Tiles Manager ---
  class BIMTiles3DManager {
    constructor(app) {
      this.app = app;
      this.tilesets = [];
      this.activeTileset = null;
      this.isTilesetSelected = false;
      this.activeClippingPlanes = [];
      this.nextId = 1;
      this.frameCounter = 0;

      // Streaming / Cache Budgets
      this.maxConcurrentLoads = 6;
      this.maxOnlineConcurrentLoads = 10;
      this.activeLocalLoads = 0;
      this.activeOnlineLoads = 0;
      this.activeLoads = 0;
      this.loadQueue = [];
      this.maxCacheTiles = 360;
      this.loadedTileSet = new Set();

      // Pre-configured GLTFLoader with offline Draco
      this.gltfLoader = typeof THREE !== 'undefined' && THREE.GLTFLoader ? new THREE.GLTFLoader() : null;
      if (this.gltfLoader) {
        const draco = getOfflineDracoLoader();
        if (draco) this.gltfLoader.setDRACOLoader(draco);
      }

      this._tmpFrustum = typeof THREE !== 'undefined' ? new THREE.Frustum() : null;
      this._tmpProjScreen = typeof THREE !== 'undefined' ? new THREE.Matrix4() : null;
      this._tmpSphere = typeof THREE !== 'undefined' ? new THREE.Sphere() : null;
      this._tmpCamPos = typeof THREE !== 'undefined' ? new THREE.Vector3() : null;
    }

    getOfflineDracoLoader() {
      return getOfflineDracoLoader();
    }

    // --- Public Entry Points ---
    parse3mxMetadata(manifestJson = null, metadataXmlText = null) {
      let srs = '';
      let srsOrigin = null;
      let layerRoot = null;
      let name = '';

      if (manifestJson && typeof manifestJson === 'object') {
        name = manifestJson.name || '';
        const layers = Array.isArray(manifestJson.layers) ? manifestJson.layers : [];
        const layer = layers.find((l) => l && l.type === 'meshPyramid') || layers[0];
        if (layer) {
          if (!name && layer.name) name = layer.name;
          if (layer.SRS) srs = String(layer.SRS).trim();
          if (Array.isArray(layer.SRSOrigin) && layer.SRSOrigin.length >= 2) {
            const nums = layer.SRSOrigin.map(Number);
            if (nums.every(Number.isFinite)) {
              srsOrigin = [nums[0], nums[1], nums.length >= 3 ? nums[2] : 0];
            }
          }
          if (layer.root) layerRoot = normalizePosixPath(layer.root);
        }
      }

      if (metadataXmlText && typeof metadataXmlText === 'string') {
        try {
          const doc = new DOMParser().parseFromString(metadataXmlText, 'application/xml');
          if (!srs) {
            const srsEl = doc.querySelector('SRS');
            if (srsEl && srsEl.textContent) srs = srsEl.textContent.trim();
          }
          if (!srsOrigin) {
            const origEl = doc.querySelector('SRSOrigin');
            if (origEl && origEl.textContent) {
              const nums = origEl.textContent.trim().split(/[\s,;]+/).map(Number).filter(Number.isFinite);
              if (nums.length >= 2) {
                srsOrigin = [nums[0], nums[1], nums.length >= 3 ? nums[2] : 0];
              }
            }
          }
        } catch (e) {}
      }

      const Geo = global.BIMGeoTransform;
      const inSvyRange = Boolean(
        srsOrigin && (Geo ? Geo.isPointInSvy21Range(srsOrigin[0], srsOrigin[1]) : (srsOrigin[0] >= 1000 && srsOrigin[0] <= 65000))
      );
      const isSvy21 = /SVY21|3414|6927/i.test(srs) || inSvyRange;
      const isShdHeight = /SHD|6927|6916|Singapore Height Datum/i.test(srs);

      return { name, srs, srsOrigin, layerRoot, isSvy21, isShdHeight };
    }

    async _discoverRoot3mxbPathsFromDir(provider, dirPath = '', depth = 0) {
      const entries = await provider.listDir(dirPath);
      const files3mxb = entries
        .filter((e) => e.kind === 'file' && e.name.toLowerCase().endsWith('.3mxb'))
        .map((e) => e.name);

      if (files3mxb.length > 0) {
        const dirBase = dirPath ? dirPath.split('/').pop().toLowerCase() : '';
        const exactMatch = files3mxb.find((n) => n.toLowerCase() === `${dirBase}.3mxb`);
        if (exactMatch) return [joinPosixPath(dirPath, exactMatch)];

        const nonLod = files3mxb.filter((n) => !/_L\d+_/i.test(n));
        if (nonLod.length > 0) return nonLod.map((n) => joinPosixPath(dirPath, n));

        // Pick shallowest LOD files when only partial LOD chunks exist
        let minLen = Infinity;
        for (const n of files3mxb) {
          if (n.length < minLen) minLen = n.length;
        }
        return files3mxb.filter((n) => n.length === minLen).map((n) => joinPosixPath(dirPath, n));
      }

      if (depth >= 2) return [];
      const found = [];
      for (const e of entries) {
        if (e.kind === 'directory') {
          const sub = joinPosixPath(dirPath, e.name);
          const subRoots = await this._discoverRoot3mxbPathsFromDir(provider, sub, depth + 1);
          for (const r of subRoots) found.push(r);
        }
      }
      return found;
    }

    _discoverRoot3mxbPathsFromFileMap(provider) {
      const all = provider.listAllPaths().filter((p) => p.toLowerCase().endsWith('.3mxb'));
      if (all.length === 0) return [];
      if (all.length === 1) return all;

      // Group by parent directory and prefer <dirName>.3mxb or non-LOD root files
      const byDir = new Map();
      for (const p of all) {
        const d = getDirName(p);
        if (!byDir.has(d)) byDir.set(d, []);
        byDir.get(d).push(p);
      }

      // Check if a higher-level root (e.g. Data/Production_1.3mxb) sits above Tile_* folders
      const roots = [];
      for (const [d, files] of byDir.entries()) {
        const base = d ? d.split('/').pop().toLowerCase() : '';
        const exact = files.find((f) => f.split('/').pop().toLowerCase() === `${base}.3mxb`);
        if (exact) {
          roots.push(exact);
          continue;
        }
        const nonLod = files.filter((f) => !/_L\d+_/i.test(f.split('/').pop()));
        if (nonLod.length > 0) {
          nonLod.forEach((f) => roots.push(f));
          continue;
        }
        let minLen = Infinity;
        for (const f of files) {
          const nm = f.split('/').pop();
          if (nm.length < minLen) minLen = nm.length;
        }
        files.filter((f) => f.split('/').pop().length === minLen).forEach((f) => roots.push(f));
      }

      // If both a Data/*.3mxb root AND Tile_*/*.3mxb exist, prefer the Data/*.3mxb top container
      const topNonTile = roots.filter((r) => !/\/Tile_/i.test(r) && !/^Tile_/i.test(r));
      if (topNonTile.length > 0 && roots.length > topNonTile.length) {
        return topNonTile;
      }
      return roots.length > 0 ? roots : all;
    }

    async load3mxFromDirectoryHandle(dirHandle, rootSubPath = '', entryFileName = null, metadataXmlRelPath = null, displayName = '', isAppend = false) {
      const Geo = global.BIMGeoTransform;
      if (!Geo) throw new Error('BIMGeoTransform engine not loaded');

      const provider = new DirectoryHandleTilesProvider(dirHandle, rootSubPath);
      let manifestJson = null;
      if (entryFileName) {
        const txt = await provider.readText(entryFileName);
        manifestJson = JSON.parse(txt);
      }

      let metaXmlText = null;
      const metaCandidates = [];
      if (metadataXmlRelPath) metaCandidates.push(metadataXmlRelPath);
      if (entryFileName) {
        const entryDir = getDirName(normalizePosixPath(entryFileName));
        metaCandidates.push(joinPosixPath(entryDir, 'metadata.xml'));
      }
      metaCandidates.push('metadata.xml');
      for (const mc of metaCandidates) {
        if (!mc) continue;
        try {
          if (await provider.exists(mc)) {
            metaXmlText = await provider.readText(mc);
            if (metaXmlText) break;
          }
        } catch (e) {}
      }

      const meta = this.parse3mxMetadata(manifestJson, metaXmlText);
      const name = displayName || meta.name || (dirHandle && dirHandle.name) || '3MX Scene';

      let rootUris = [];
      if (meta.layerRoot) {
        const resolved = entryFileName
          ? joinPosixPath(getDirName(normalizePosixPath(entryFileName)), meta.layerRoot)
          : meta.layerRoot;
        rootUris = [resolved];
      } else {
        rootUris = await this._discoverRoot3mxbPathsFromDir(provider, '');
      }

      if (!rootUris || rootUris.length === 0) {
        this.showIncompleteTilesetDialog(isAppend, '3mx');
        return null;
      }

      return await this._load3mxWithProvider(provider, rootUris, meta, name, isAppend);
    }

    async load3mxFromLocalFiles(fileList, isAppend = false) {
      const Geo = global.BIMGeoTransform;
      if (!Geo) throw new Error('BIMGeoTransform engine not loaded');

      const arr = Array.from(fileList || []);
      const manifestFile = arr.find((f) => (f.name || '').toLowerCase().endsWith('.3mx'));
      const mxbFiles = arr.filter((f) => (f.name || '').toLowerCase().endsWith('.3mxb'));

      if (manifestFile && mxbFiles.length === 0) {
        this.showIncompleteTilesetDialog(isAppend, '3mx');
        return null;
      }
      if (mxbFiles.length === 0) {
        this.showIncompleteTilesetDialog(isAppend, '3mx');
        return null;
      }

      const entryRelPath = manifestFile
        ? (manifestFile.webkitRelativePath || manifestFile.name)
        : '';
      const provider = new FileMapTilesProvider(arr, entryRelPath);

      let manifestJson = null;
      if (manifestFile) {
        try {
          manifestJson = JSON.parse(await manifestFile.text());
        } catch (e) {
          throw new Error(`Invalid .3mx manifest: ${e.message}`);
        }
      }

      const metaXmlFile = arr.find((f) => (f.name || '').split(/[/\\]/).pop().toLowerCase() === 'metadata.xml');
      let metaXmlText = null;
      if (metaXmlFile) {
        try {
          metaXmlText = await metaXmlFile.text();
        } catch (e) {}
      }

      const meta = this.parse3mxMetadata(manifestJson, metaXmlText);

      let displayName = meta.name || '';
      if (!displayName) {
        const refFile = manifestFile || mxbFiles[0];
        if (refFile.webkitRelativePath) {
          const segs = normalizePosixPath(refFile.webkitRelativePath).split('/');
          displayName = segs[0] || segs[segs.length - 1];
        } else {
          displayName = (refFile.name || '3MX Scene').replace(/\.(3mx|3mxb)$/i, '');
        }
      }

      let rootUris = [];
      if (meta.layerRoot && provider.exists(meta.layerRoot)) {
        rootUris = [meta.layerRoot];
      } else if (meta.layerRoot) {
        const direct = mxbFiles.find((f) => normalizePosixPath(f.webkitRelativePath || f.name).toLowerCase().endsWith(meta.layerRoot.toLowerCase()));
        if (direct) rootUris = [normalizePosixPath(direct.webkitRelativePath || direct.name)];
      }
      if (rootUris.length === 0) {
        rootUris = this._discoverRoot3mxbPathsFromFileMap(provider);
      }

      return await this._load3mxWithProvider(provider, rootUris, meta, displayName, isAppend);
    }

    async _load3mxWithProvider(provider, rootUris, meta, displayName, isAppend) {
      try {
        if (this.app && this.app.showToast) {
          const msg = global.I18N ? global.I18N.t('tiles3mxLoading') : 'Loading 3MX Mesh Pyramid...';
          this.app.showToast(msg, 2500);
        }

        if (!isAppend) {
          if (this.app && typeof this.app.clearModel === 'function') {
            this.app.clearModel(true);
          }
          this.clearTilesets();
        }

        const tileset = this._create3mxTilesetInstance(provider, rootUris, meta, displayName);
        this.tilesets.push(tileset);
        this.activeTileset = tileset;
        this.isTilesetSelected = true;

        if (this.app && this.app.scene) {
          this.app.scene.add(tileset.rootGroup);
        }
        if (this.app && this.app.pointCloudManager) {
          this.app.pointCloudManager.isPointCloudSelected = false;
        }
        if (this.app && typeof this.app.clearSelection === 'function') {
          this.app.clearSelection(true);
        }

        await this._ensure3mxRootLoaded(tileset);

        if (this.app && typeof this.app.updateClippingBounds === 'function') {
          this.app.updateClippingBounds(true);
        }
        if (this.app && typeof this.app.buildHierarchyTree === 'function') {
          this.app.buildHierarchyTree();
        }
        if (this.app && typeof this.app.updateStats === 'function') {
          this.app.updateStats();
        }
        if (this.app && typeof this.app.syncTreeSelection === 'function') {
          this.app.syncTreeSelection();
        }

        this.renderInspectorCard();
        if (this.app && typeof this.app.updateModelSubtitle === 'function') {
          this.app.updateModelSubtitle();
        }

        if (!isAppend) {
          this.fitTilesetView(tileset, true);
          if (this.app && this.app.showToast) {
            const msg = global.I18N
              ? global.I18N.t('tiles3mxLoaded', { name: tileset.name })
              : `3MX scene loaded: ${tileset.name}`;
            this.app.showToast(msg, 3200);
          }
        } else if (this.app && this.app.showToast) {
          const toastMsg = global.I18N
            ? global.I18N.t('fileAppendedToast', { name: tileset.name })
            : `File "${tileset.name}" appended to scene. Double-click in tree to focus.`;
          this.app.showToast(toastMsg, 3500);
        }

        if (this.app && typeof this.app.checkEmptySceneState === 'function') {
          this.app.checkEmptySceneState();
        }
        if (this.app && this.app._wakeRender) {
          this.app._wakeRender(3000);
        }

        return tileset;
      } catch (err) {
        console.error('[BIMTiles3DManager] 3MX load error:', err);
        if (this.app && this.app.showToast) {
          const errMsg = global.I18N
            ? global.I18N.t('tiles3mxLoadError', { error: err.message })
            : `Failed to load 3MX scene: ${err.message}`;
          this.app.showToast(errMsg, 4500);
        }
        return null;
      }
    }

    async loadFromDirectoryHandle(dirHandle, rootSubPath = '', displayName = '', isAppend = false) {
      const Geo = global.BIMGeoTransform;
      if (!Geo) {
        throw new Error('BIMGeoTransform engine not loaded');
      }
      const provider = new DirectoryHandleTilesProvider(dirHandle, rootSubPath);
      const name = displayName || (dirHandle && dirHandle.name) || '3D Tiles';
      return await this._loadWithProvider(provider, 'tileset.json', name, isAppend);
    }

    async loadFromLocalFiles(fileList, isAppend = false) {
      const Geo = global.BIMGeoTransform;
      if (!Geo) {
        throw new Error('BIMGeoTransform engine not loaded');
      }
      const arr = Array.from(fileList || []);
      const tilesetFile = arr.find((f) => {
        const base = (f.name || '').split(/[/\\]/).pop().toLowerCase();
        return base === 'tileset.json';
      });

      if (!tilesetFile) {
        this.showIncompleteTilesetDialog(isAppend);
        return null;
      }

      // Guard: lone tileset.json with no sibling binary tile files anywhere in selection
      const hasTileData = arr.some((f) => {
        const lower = (f.name || '').toLowerCase();
        return (
          lower.endsWith('.b3dm') ||
          lower.endsWith('.glb') ||
          lower.endsWith('.gltf') ||
          lower.endsWith('.cmpt') ||
          (lower.endsWith('.json') && lower.split(/[/\\]/).pop() !== 'tileset.json')
        );
      });
      if (!hasTileData && arr.length === 1) {
        this.showIncompleteTilesetDialog(isAppend);
        return null;
      }

      const relPath = tilesetFile.webkitRelativePath || tilesetFile.name || 'tileset.json';
      let name = '3D Tiles';
      if (tilesetFile.webkitRelativePath) {
        const segs = normalizePosixPath(tilesetFile.webkitRelativePath).split('/');
        if (segs.length > 1) name = segs[segs.length - 2] || segs[0];
      }

      const provider = new FileMapTilesProvider(arr, relPath);
      return await this._loadWithProvider(provider, 'tileset.json', name, isAppend);
    }

    async _loadWithProvider(provider, entryJsonName, displayName, isAppend) {
      try {
        if (this.app && this.app.showToast) {
          const msg = global.I18N ? global.I18N.t('tiles3dLoading') : 'Loading OGC 3D Tiles...';
          this.app.showToast(msg, 2500);
        }

        const rawJsonStr = await provider.readText(entryJsonName);
        const tilesetJson = JSON.parse(rawJsonStr);
        if (!tilesetJson || !tilesetJson.root) {
          throw new Error('Invalid tileset.json: missing root node');
        }

        if (!isAppend) {
          if (this.app && typeof this.app.clearModel === 'function') {
            this.app.clearModel(true);
          }
          this.clearTilesets();
        }

        const tileset = this._createTilesetInstance(tilesetJson, provider, displayName, entryJsonName);
        this.tilesets.push(tileset);
        this.activeTileset = tileset;
        this.isTilesetSelected = true;

        if (this.app && this.app.scene) {
          this.app.scene.add(tileset.rootGroup);
        }
        if (this.app && this.app.pointCloudManager) {
          this.app.pointCloudManager.isPointCloudSelected = false;
        }
        if (this.app && typeof this.app.clearSelection === 'function') {
          this.app.clearSelection(true);
        }

        // Kick initial root fetch synchronously/queued so root geometry shows up immediately
        await this._ensureRootLoaded(tileset);

        if (this.app && typeof this.app.updateClippingBounds === 'function') {
          this.app.updateClippingBounds(true);
        }
        if (this.app && typeof this.app.buildHierarchyTree === 'function') {
          this.app.buildHierarchyTree();
        }
        if (this.app && typeof this.app.updateStats === 'function') {
          this.app.updateStats();
        }
        if (this.app && typeof this.app.syncTreeSelection === 'function') {
          this.app.syncTreeSelection();
        }

        this.renderInspectorCard();
        if (this.app && typeof this.app.updateModelSubtitle === 'function') {
          this.app.updateModelSubtitle();
        }

        if (!isAppend) {
          this.fitTilesetView(tileset, true);
          if (this.app && this.app.showToast) {
            const msg = global.I18N
              ? global.I18N.t('tiles3dLoaded', { name: tileset.name })
              : `3D Tiles loaded: ${tileset.name}`;
            this.app.showToast(msg, 3200);
          }
        } else if (this.app && this.app.showToast) {
          const toastMsg = global.I18N
            ? global.I18N.t('fileAppendedToast', { name: tileset.name })
            : `File "${tileset.name}" appended to scene. Double-click in tree to focus.`;
          this.app.showToast(toastMsg, 3500);
        }

        if (this.app && typeof this.app.checkEmptySceneState === 'function') {
          this.app.checkEmptySceneState();
        }
        if (this.app && this.app._wakeRender) {
          this.app._wakeRender(3000);
        }

        return tileset;
      } catch (err) {
        console.error('[BIMTiles3DManager] Load error:', err);
        if (this.app && this.app.showToast) {
          const errMsg = global.I18N
            ? global.I18N.t('tiles3dLoadError', { error: err.message })
            : `Failed to load 3D Tiles: ${err.message}`;
          this.app.showToast(errMsg, 4500);
        }
        return null;
      }
    }

    // --- Online 3D Tiles Support (Singapore SVY21 Guarded) ---
    detectActiveSvy21Anchor() {
      const Geo = global.BIMGeoTransform;
      const app = this.app;
      if (!Geo || !app) return { valid: false };

      // 1. Check loaded BIM models
      const models = (app.loadedModels && app.loadedModels.length > 0)
        ? app.loadedModels
        : (app.activeModel ? [app.activeModel] : []);
      for (const m of models) {
        if (!m) continue;
        const info = (app.modelInfoMap && app.modelInfoMap.get(m)) || {};
        const srcName = info.fileName || (m.userData && m.userData.fileName) || m.name || 'BIM Model';
        const b = new THREE.Box3().setFromObject(m);
        const c = !b.isEmpty() ? b.getCenter(new THREE.Vector3()) : new THREE.Vector3(0, 0, 0);

        if (!b.isEmpty() && Geo.isPointInSvy21Range(c.x, -c.z)) {
          const geo = Geo.svy21ToWgs84(c.x, -c.z);
          const svy = Geo.wgs84ToSvy21(geo.latDeg, geo.lonDeg);
          return {
            valid: true,
            easting: c.x,
            northing: -c.z,
            heightM: c.y,
            latDeg: geo.latDeg,
            lonDeg: geo.lonDeg,
            convergenceRad: svy.convergenceRad,
            placementMode: 'svy21',
            sceneSiteAnchor: null,
            anchorWorldPos: c.clone(),
            sourceName: srcName
          };
        }

        const gr = m.userData && m.userData.geoReference;
        if (gr) {
          if (gr.eastings != null && gr.northings != null && Geo.isPointInSvy21Range(gr.eastings, gr.northings)) {
            const sg = Geo.computeSGeoid09(gr.eastings, gr.northings);
            if (sg.inSingapore) {
              const geo = Geo.svy21ToWgs84(gr.eastings, gr.northings);
              const svy = Geo.wgs84ToSvy21(geo.latDeg, geo.lonDeg);
              const h = Number(gr.orthogonalHeight != null ? gr.orthogonalHeight : gr.refElevation) || 0;
              return {
                valid: true,
                easting: gr.eastings,
                northing: gr.northings,
                heightM: h,
                latDeg: geo.latDeg,
                lonDeg: geo.lonDeg,
                convergenceRad: svy.convergenceRad,
                placementMode: 'local_enu',
                sceneSiteAnchor: { latDeg: geo.latDeg, lonDeg: geo.lonDeg, heightM: h },
                anchorWorldPos: c.clone(),
                sourceName: srcName
              };
            }
          }
          if (gr.refLatitude != null && gr.refLongitude != null) {
            const sg = Geo.computeSGeoid09FromLatLon(gr.refLatitude, gr.refLongitude);
            if (sg.inSingapore && Geo.isPointInSvy21Range(sg.easting, sg.northing)) {
              const h = Number(gr.refElevation) || 0;
              return {
                valid: true,
                easting: sg.easting,
                northing: sg.northing,
                heightM: h,
                latDeg: gr.refLatitude,
                lonDeg: gr.refLongitude,
                convergenceRad: sg.convergenceRad || 0,
                placementMode: 'local_enu',
                sceneSiteAnchor: { latDeg: gr.refLatitude, lonDeg: gr.refLongitude, heightM: h },
                anchorWorldPos: c.clone(),
                sourceName: srcName
              };
            }
          }
        }
      }

      // 2. Check loaded point clouds
      if (app.pointCloudManager && app.pointCloudManager.pointClouds) {
        for (const pco of app.pointCloudManager.pointClouds) {
          const box = app.pointCloudManager.getWorldBoundingBox(pco);
          if (box && !box.isEmpty()) {
            const c = box.getCenter(new THREE.Vector3());
            if (Geo.isPointInSvy21Range(c.x, -c.z)) {
              const geo = Geo.svy21ToWgs84(c.x, -c.z);
              const svy = Geo.wgs84ToSvy21(geo.latDeg, geo.lonDeg);
              return {
                valid: true,
                easting: c.x,
                northing: -c.z,
                heightM: c.y,
                latDeg: geo.latDeg,
                lonDeg: geo.lonDeg,
                convergenceRad: svy.convergenceRad,
                placementMode: 'svy21',
                sceneSiteAnchor: null,
                anchorWorldPos: c.clone(),
                sourceName: pco.name || 'Point Cloud'
              };
            }
          }
        }
      }

      // 3. Check loaded local 3MX / 3D Tilesets
      for (const ts of this.tilesets) {
        if (!ts || ts.isOnline) continue;
        if (ts.anchorSvy21 && Geo.isPointInSvy21Range(ts.anchorSvy21.easting, ts.anchorSvy21.northing)) {
          const box = this.getWorldBoundingBox(ts);
          const c = (box && !box.isEmpty())
            ? box.getCenter(new THREE.Vector3())
            : (ts.rootGroup ? ts.rootGroup.position.clone() : new THREE.Vector3());
          const inWorldSvy = Geo.isPointInSvy21Range(c.x, -c.z);
          const easting = inWorldSvy ? c.x : ts.anchorSvy21.easting;
          const northing = inWorldSvy ? -c.z : ts.anchorSvy21.northing;
          const heightM = ts.anchorGeodetic ? ts.anchorGeodetic.heightM : c.y;
          const geo = Geo.svy21ToWgs84(easting, northing);
          const svy = Geo.wgs84ToSvy21(geo.latDeg, geo.lonDeg);
          return {
            valid: true,
            easting,
            northing,
            heightM,
            latDeg: geo.latDeg,
            lonDeg: geo.lonDeg,
            convergenceRad: svy.convergenceRad,
            placementMode: ts.placementMode || (inWorldSvy ? 'svy21' : 'local_enu'),
            sceneSiteAnchor: ts.sceneSiteAnchor || (ts.placementMode === 'local_enu' ? { latDeg: geo.latDeg, lonDeg: geo.lonDeg, heightM } : null),
            anchorWorldPos: c.clone(),
            sourceName: ts.name || 'Local 3D Tiles'
          };
        }
      }

      return { valid: false };
    }

    _isGlobalTilesetRoot(rawRoot, centerMag) {
      if (!rawRoot || !rawRoot.boundingVolume) return false;
      const bv = rawRoot.boundingVolume;
      if (Array.isArray(bv.region) && bv.region.length >= 4) {
        const dLon = Math.abs((Number(bv.region[2]) || 0) - (Number(bv.region[0]) || 0));
        const dLat = Math.abs((Number(bv.region[3]) || 0) - (Number(bv.region[1]) || 0));
        if (dLon > 0.1 || dLat > 0.1) return true;
      }
      if (Array.isArray(bv.sphere) && bv.sphere.length >= 4) {
        const r = Number(bv.sphere[3]) || 0;
        if (r > 500000 || (centerMag < 6000000 && r > 50000)) return true;
      }
      if (Array.isArray(bv.box) && bv.box.length >= 12) {
        const b = bv.box;
        const rx = Math.hypot(Number(b[3]) || 0, Number(b[4]) || 0, Number(b[5]) || 0);
        const ry = Math.hypot(Number(b[6]) || 0, Number(b[7]) || 0, Number(b[8]) || 0);
        const rz = Math.hypot(Number(b[9]) || 0, Number(b[10]) || 0, Number(b[11]) || 0);
        const r = Math.hypot(rx, ry, rz);
        if (r > 500000 || (centerMag < 6000000 && r > 50000)) return true;
      }
      return false;
    }

    async loadFromOnlineProvider(provider, options = {}) {
      const Geo = global.BIMGeoTransform;
      if (!Geo) {
        throw new Error('BIMGeoTransform engine not loaded');
      }
      const sceneAnchor = this.detectActiveSvy21Anchor();
      if (!sceneAnchor.valid) {
        throw new Error('NO_SVY21_SCENE');
      }

      const entryUri = options.entryUrl || (provider && provider.entryUrl) || 'tileset.json';
      const displayName = options.displayName || 'Online 3D Tiles';

      if (this.app && this.app.showToast) {
        const msg = global.I18N ? global.I18N.t('tiles3dLoading') : 'Loading Online 3D Tiles...';
        this.app.showToast(msg, 2500);
      }

      const rawJsonStr = await provider.readText(entryUri);
      const tilesetJson = JSON.parse(rawJsonStr);
      if (!tilesetJson || !tilesetJson.root) {
        throw new Error('Invalid online tileset.json: missing root node');
      }

      const tileset = this._createTilesetInstance(tilesetJson, provider, displayName, entryUri, {
        isOnline: true,
        onlineSource: options.source || 'cesium',
        cesiumAssetId: options.assetId || null,
        attributions: Array.isArray(options.attributions) ? options.attributions : [],
        aoiRadiusM: Number(options.aoiRadiusM) || 1000,
        sceneAnchor
      });

      this.tilesets.push(tileset);
      this.activeTileset = tileset;
      this.isTilesetSelected = true;

      if (this.app && this.app.scene) {
        this.app.scene.add(tileset.rootGroup);
      }
      if (this.app && this.app.pointCloudManager) {
        this.app.pointCloudManager.isPointCloudSelected = false;
      }
      if (this.app && typeof this.app.clearSelection === 'function') {
        this.app.clearSelection(true);
      }

      await this._ensureRootLoaded(tileset);

      if (this.app && typeof this.app.updateClippingBounds === 'function') {
        this.app.updateClippingBounds(true);
      }
      if (this.app && typeof this.app.buildHierarchyTree === 'function') {
        this.app.buildHierarchyTree();
      }
      if (this.app && typeof this.app.updateStats === 'function') {
        this.app.updateStats();
      }
      if (this.app && typeof this.app.syncTreeSelection === 'function') {
        this.app.syncTreeSelection();
      }

      this.renderInspectorCard();
      if (this.app && typeof this.app.updateModelSubtitle === 'function') {
        this.app.updateModelSubtitle();
      }
      if (this.app && this.app.onlineTiles3dController) {
        this.app.onlineTiles3dController.updateAttributionBar();
      }
      if (this.app && this.app.showToast) {
        const toastMsg = global.I18N
          ? global.I18N.t('fileAppendedToast', { name: tileset.name })
          : `Overlay "${tileset.name}" added to scene.`;
        this.app.showToast(toastMsg, 3200);
      }
      if (this.app && typeof this.app.checkEmptySceneState === 'function') {
        this.app.checkEmptySceneState();
      }
      if (this.app && this.app._wakeRender) {
        this.app._wakeRender(3000);
      }

      return tileset;
    }

    _create3mxTilesetInstance(provider, rootUris, meta, displayName) {
      const Geo = global.BIMGeoTransform;
      const id = `tiles3d_${this.nextId++}`;
      const rootGroup = new THREE.Group();
      rootGroup.name = `3MX_${displayName}`;
      rootGroup.userData.is3DTileRoot = true;
      rootGroup.userData.tilesetId = id;

      const rootNode = {
        id: `m_${this.nextId++}_root`,
        parent: null,
        depth: 0,
        refine: 'ADD',
        geometricError: 0,
        boundingVolume: {},
        worldTransform64: Geo.mat4Identity(),
        contentUris: [],
        contentBaseDir: '',
        children: [],
        localSphere: null,
        state: 'empty',
        group: null,
        rtcCenter: null,
        upAxisMat64: Geo.mat4Identity(),
        lastUsedFrame: 0,
        triangles: 0,
        visible: false,
        is3mxContainer: true,
        maxScreenDiameter: 0
      };

      const tileset = {
        id,
        format: '3mx',
        name: displayName || '3MX Scene',
        provider,
        gltfUpAxis: 'Z',
        upAxis: 'Z',
        version: '1',
        srsText: (meta && meta.srs) || '',
        srsOrigin: (meta && meta.srsOrigin) || null,
        isShdHeight: Boolean(meta && meta.isShdHeight),
        rootGroup,
        rootNode,
        coordType: 'local',
        placementMode: 'local_enu',
        availablePlacementModes: ['local_enu'],
        anchorGeodetic: null,
        anchorSvy21: null,
        sceneSiteAnchor: null,
        sgeoid09: { inSingapore: false, gm: null },
        sgeoid09Enabled: false,
        userOffset: new THREE.Vector3(0, 0, 0),
        headingDeg: 0,
        maxSSE: 16,
        maxCacheTiles: this.maxCacheTiles,
        minLoadedDepth: Infinity,
        opacity: 1.0,
        visible: true,
        worldToRootLocal64: Geo.mat4Identity(),
        stats: {
          loadedTiles: 0,
          visibleTiles: 0,
          triangles: 0,
          dracoUsed: false,
          totalNodes: 1,
          totalRootTiles: 0,
          missingRootTiles: 0
        }
      };

      for (const uri of rootUris) {
        const stub = this._create3mxStubNode(tileset, rootNode, uri, null, 0);
        rootNode.children.push(stub);
      }

      if (meta && meta.srsOrigin && (meta.isSvy21 || Geo.isPointInSvy21Range(meta.srsOrigin[0], meta.srsOrigin[1]))) {
        const e0 = meta.srsOrigin[0];
        const n0 = meta.srsOrigin[1];
        const z0 = meta.srsOrigin[2] || 0;
        tileset.coordType = 'svy21_3mx';
        tileset.anchorSvy21 = { easting: e0, northing: n0, convergenceRad: 0 };
        const wgs = Geo.svy21ToWgs84(e0, n0);
        tileset.anchorGeodetic = { latDeg: wgs.latDeg, lonDeg: wgs.lonDeg, heightM: z0 };
        tileset.sgeoid09 = Geo.computeSGeoid09(e0, n0);
        tileset.availablePlacementModes = ['local_enu', 'svy21'];
      } else {
        tileset.coordType = 'local';
        tileset.availablePlacementModes = ['local_enu'];
      }

      this._detectSmartAutoAlignment(tileset);
      this._rebuildRebasedFrame(tileset);
      return tileset;
    }

    _create3mxStubNode(tileset, parent, fileUri, box, maxScreenDiameter = 0) {
      const Geo = global.BIMGeoTransform;
      return {
        id: `m_${tileset.stats.totalNodes++}`,
        parent,
        depth: parent ? ((parent.depth || 0) + 1) : 0,
        refine: 'REPLACE',
        geometricError: 0,
        boundingVolume: box ? { box } : (parent && parent.boundingVolume ? { ...parent.boundingVolume } : {}),
        worldTransform64: Geo.mat4Identity(),
        contentUris: [normalizePosixPath(fileUri)],
        contentBaseDir: getDirName(normalizePosixPath(fileUri)),
        children: [],
        localSphere: null,
        state: 'unloaded',
        group: null,
        rtcCenter: null,
        upAxisMat64: Geo.mat4Identity(),
        lastUsedFrame: 0,
        triangles: 0,
        visible: false,
        is3mxFileNode: true,
        maxScreenDiameter: Number(maxScreenDiameter) || 0
      };
    }

    _boxFromMinMax(bbMin, bbMax) {
      if (!Array.isArray(bbMin) || !Array.isArray(bbMax) || bbMin.length < 3 || bbMax.length < 3) return null;
      const cx = 0.5 * (bbMin[0] + bbMax[0]);
      const cy = 0.5 * (bbMin[1] + bbMax[1]);
      const cz = 0.5 * (bbMin[2] + bbMax[2]);
      const hx = Math.max(0.05, 0.5 * (bbMax[0] - bbMin[0]));
      const hy = Math.max(0.05, 0.5 * (bbMax[1] - bbMin[1]));
      const hz = Math.max(0.05, 0.5 * (bbMax[2] - bbMin[2]));
      return [cx, cy, cz, hx, 0, 0, 0, hy, 0, 0, 0, hz];
    }

    _mergeBoundingBoxes(nodes) {
      let minX = Infinity, minY = Infinity, minZ = Infinity;
      let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
      for (const n of nodes) {
        const b = n && n.boundingVolume && n.boundingVolume.box;
        if (!Array.isArray(b) || b.length < 12) continue;
        minX = Math.min(minX, b[0] - Math.abs(b[3]));
        maxX = Math.max(maxX, b[0] + Math.abs(b[3]));
        minY = Math.min(minY, b[1] - Math.abs(b[7]));
        maxY = Math.max(maxY, b[1] + Math.abs(b[7]));
        minZ = Math.min(minZ, b[2] - Math.abs(b[11]));
        maxZ = Math.max(maxZ, b[2] + Math.abs(b[11]));
      }
      if (!Number.isFinite(minX)) return null;
      return this._boxFromMinMax([minX, minY, minZ], [maxX, maxY, maxZ]);
    }

    // --- Tileset Model & Coordinate Frame Setup ---
    _createTilesetInstance(tilesetJson, provider, displayName, entryJsonName, onlineConfig = null) {
      const Geo = global.BIMGeoTransform;
      const gltfUpAxis = (tilesetJson.asset && tilesetJson.asset.gltfUpAxis)
        ? String(tilesetJson.asset.gltfUpAxis).toUpperCase()
        : 'Y';

      const id = `tiles3d_${this.nextId++}`;
      const rootGroup = new THREE.Group();
      rootGroup.name = `3DTiles_${displayName}`;
      rootGroup.userData.is3DTileRoot = true;
      rootGroup.userData.tilesetId = id;

      const entryDir = getProviderBaseDir(provider, entryJsonName);
      const isOnline = Boolean(onlineConfig && onlineConfig.isOnline);
      const tileset = {
        id,
        name: displayName || '3D Tiles',
        provider,
        gltfUpAxis,
        version: (tilesetJson.asset && tilesetJson.asset.version) || '1.0',
        isOnline,
        isGlobalOnline: false,
        onlineSource: isOnline ? (onlineConfig.onlineSource || 'cesium') : null,
        cesiumAssetId: isOnline ? (onlineConfig.cesiumAssetId || null) : null,
        attributions: isOnline && Array.isArray(onlineConfig.attributions) ? onlineConfig.attributions : [],
        aoiRadiusM: isOnline ? (Number(onlineConfig.aoiRadiusM) || 1000) : null,
        anchorWorldPos: null,
        rootGroup,
        rootNode: null,
        coordType: 'local', // 'ecef' | 'svy21_local' | 'local'
        placementMode: 'local_enu', // 'local_enu' | 'svy21'
        availablePlacementModes: ['local_enu'],
        anchorGeodetic: null, // { latDeg, lonDeg, heightM }
        anchorSvy21: null,    // { easting, northing, convergenceRad }
        sceneSiteAnchor: null,
        sgeoid09: { inSingapore: false, gm: null },
        sgeoid09Enabled: false,
        userOffset: new THREE.Vector3(0, 0, 0),
        headingDeg: 0,
        maxSSE: 16,
        maxCacheTiles: this.maxCacheTiles,
        minLoadedDepth: Infinity,
        opacity: 1.0,
        visible: true,
        worldToRootLocal64: Geo.mat4Identity(),
        stats: {
          loadedTiles: 0,
          visibleTiles: 0,
          triangles: 0,
          dracoUsed: false,
          totalNodes: 0
        }
      };

      // Build internal tile tree in raw tileset world coordinates (Float64)
      tileset.rootNode = this._buildTileNode(tilesetJson.root, null, Geo.mat4Identity(), 'REPLACE', entryDir, tileset);

      // Classify coordinate space using root bounding volume center in world space
      const rootWorldCenter = this._getNodeRawWorldCenter64(tileset.rootNode);
      const centerMag = Math.hypot(rootWorldCenter[0], rootWorldCenter[1], rootWorldCenter[2]);
      const hasRegion = Boolean(tilesetJson.root.boundingVolume && tilesetJson.root.boundingVolume.region);
      const isGlobalOnline = isOnline && this._isGlobalTilesetRoot(tilesetJson.root, centerMag);
      tileset.isGlobalOnline = isGlobalOnline;

      if (isGlobalOnline && onlineConfig && onlineConfig.sceneAnchor) {
        const sa = onlineConfig.sceneAnchor;
        tileset.coordType = 'ecef';
        tileset.anchorGeodetic = { latDeg: sa.latDeg, lonDeg: sa.lonDeg, heightM: sa.heightM };
        tileset.anchorSvy21 = { easting: sa.easting, northing: sa.northing, convergenceRad: sa.convergenceRad || 0 };
        tileset.sgeoid09 = Geo.computeSGeoid09(sa.easting, sa.northing);
        tileset.availablePlacementModes = ['local_enu', 'svy21'];
      } else if (hasRegion || (centerMag >= 6200000 && centerMag <= 6600000)) {
        tileset.coordType = 'ecef';
        const geo = Geo.ecefToGeodetic(rootWorldCenter[0], rootWorldCenter[1], rootWorldCenter[2]);
        tileset.anchorGeodetic = geo;
        tileset.sgeoid09 = Geo.computeSGeoid09FromLatLon(geo.latDeg, geo.lonDeg);
        if (tileset.sgeoid09.inSingapore) {
          tileset.anchorSvy21 = Geo.wgs84ToSvy21(geo.latDeg, geo.lonDeg);
          tileset.availablePlacementModes = ['local_enu', 'svy21'];
        } else {
          tileset.availablePlacementModes = ['local_enu'];
        }
      } else if (Geo.isPointInSvy21Range(rootWorldCenter[0], rootWorldCenter[1])) {
        tileset.coordType = 'svy21_local';
        const easting = rootWorldCenter[0];
        const northing = rootWorldCenter[1];
        const elev = rootWorldCenter[2];
        const geoLatLon = Geo.svy21ToWgs84(easting, northing);
        tileset.anchorGeodetic = { latDeg: geoLatLon.latDeg, lonDeg: geoLatLon.lonDeg, heightM: elev };
        tileset.anchorSvy21 = { easting, northing, convergenceRad: 0 };
        tileset.sgeoid09 = Geo.computeSGeoid09(easting, northing);
        tileset.availablePlacementModes = ['local_enu', 'svy21'];
      } else {
        tileset.coordType = 'local';
        tileset.availablePlacementModes = ['local_enu'];
      }

      if (isOnline) {
        const sa = onlineConfig.sceneAnchor;
        const inSg = Boolean(
          tileset.sgeoid09 &&
          tileset.sgeoid09.inSingapore &&
          tileset.anchorSvy21 &&
          Geo.isPointInSvy21Range(tileset.anchorSvy21.easting, tileset.anchorSvy21.northing)
        );
        if (!inSg) {
          throw new Error('OUTSIDE_SINGAPORE_SVY21');
        }
        tileset.placementMode = sa.placementMode === 'local_enu' ? 'local_enu' : 'svy21';
        if (tileset.placementMode === 'local_enu') {
          tileset.sceneSiteAnchor = sa.sceneSiteAnchor || tileset.anchorGeodetic;
        }
        tileset.sgeoid09Enabled = Boolean(tileset.coordType === 'ecef' && tileset.sgeoid09.inSingapore);
        tileset.anchorWorldPos = sa.anchorWorldPos ? sa.anchorWorldPos.clone() : new THREE.Vector3();
      } else {
        // Smart Auto-Alignment against existing scene assets
        this._detectSmartAutoAlignment(tileset);
      }
      this._rebuildRebasedFrame(tileset);

      return tileset;
    }

    _detectSmartAutoAlignment(tileset) {
      const Geo = global.BIMGeoTransform;
      const app = this.app;
      if (!app) return;

      let sceneHasSvy21 = false;
      let sceneGeoRef = null;
      let sceneCenterNearOrigin = true;

      // Check loaded point clouds
      if (app.pointCloudManager && app.pointCloudManager.pointClouds) {
        for (const pco of app.pointCloudManager.pointClouds) {
          const box = app.pointCloudManager.getWorldBoundingBox(pco);
          if (box && !box.isEmpty()) {
            const c = box.getCenter(new THREE.Vector3());
            if (Geo.isPointInSvy21Range(c.x, -c.z)) {
              sceneHasSvy21 = true;
              break;
            }
            if (c.length() > 5000) sceneCenterNearOrigin = false;
          }
        }
      }

      // Check loaded BIM models
      const models = (app.loadedModels && app.loadedModels.length > 0)
        ? app.loadedModels
        : (app.activeModel ? [app.activeModel] : []);
      for (const m of models) {
        if (!m) continue;
        if (m.userData && m.userData.geoReference) {
          const gr = m.userData.geoReference;
          if (gr.eastings != null && gr.northings != null && Geo.isPointInSvy21Range(gr.eastings, gr.northings)) {
            sceneHasSvy21 = true;
          }
          if (gr.refLatitude != null && gr.refLongitude != null && !sceneGeoRef) {
            sceneGeoRef = gr;
          }
        }
        const b = new THREE.Box3().setFromObject(m);
        if (!b.isEmpty()) {
          const c = b.getCenter(new THREE.Vector3());
          if (Geo.isPointInSvy21Range(c.x, -c.z)) {
            sceneHasSvy21 = true;
          } else if (c.length() > 5000) {
            sceneCenterNearOrigin = false;
          }
        }
      }

      if (tileset.availablePlacementModes.includes('svy21') && !(tileset.coordType === 'ecef' && !sceneHasSvy21 && sceneGeoRef && sceneCenterNearOrigin)) {
        tileset.placementMode = 'svy21';
      } else if (tileset.coordType === 'ecef' && sceneGeoRef && sceneCenterNearOrigin) {
        tileset.placementMode = 'local_enu';
        tileset.sceneSiteAnchor = {
          latDeg: sceneGeoRef.refLatitude,
          lonDeg: sceneGeoRef.refLongitude,
          heightM: sceneGeoRef.refElevation || 0
        };
      } else {
        tileset.placementMode = 'local_enu';
      }
    }

    _rebuildRebasedFrame(tileset) {
      const Geo = global.BIMGeoTransform;

      if (tileset.format === '3mx') {
        const upMat = tileset.upAxis === 'Y'
          ? Geo.mat4Identity()
          : Geo.mat4RotationX(-Math.PI / 2);
        tileset.gltfUpAxis = tileset.upAxis || 'Z';

        if (tileset.coordType === 'svy21_3mx') {
          tileset.worldToRootLocal64 = upMat;
        } else if (tileset.coordType === 'svy21_local' && tileset.anchorSvy21) {
          const e0 = tileset.anchorSvy21.easting;
          const n0 = tileset.anchorSvy21.northing;
          const h0 = tileset.anchorGeodetic ? tileset.anchorGeodetic.heightM : 0;
          tileset.worldToRootLocal64 = Geo.mat4Multiply(upMat, Geo.mat4Translation(-e0, -n0, -h0));
        } else {
          const c = this._getNodeRawWorldCenter64(tileset.rootNode);
          const mag = Math.hypot(c[0], c[1], c[2]);
          tileset.worldToRootLocal64 = mag > 5000
            ? Geo.mat4Multiply(upMat, Geo.mat4Translation(-c[0], -c[1], -c[2]))
            : upMat;
        }

        this._updateSubtreeRebasedBounds(tileset, tileset.rootNode);
        for (const grp of tileset.rootGroup.children) {
          Geo.mat4ToThree(tileset.worldToRootLocal64, grp.matrix);
          grp.matrixAutoUpdate = false;
        }
        this.applyRootTransform(tileset);
        return;
      }

      if (tileset.coordType === 'ecef') {
        const useSvy = tileset.placementMode === 'svy21' && tileset.anchorSvy21;
        const anchor = (!useSvy && tileset.sceneSiteAnchor) ? tileset.sceneSiteAnchor : tileset.anchorGeodetic;
        const conv = useSvy ? tileset.anchorSvy21.convergenceRad : 0.0;
        tileset.worldToRootLocal64 = Geo.buildEcefToThreeYupMatrix(anchor.latDeg, anchor.lonDeg, anchor.heightM, conv);
      } else if (tileset.coordType === 'svy21_local') {
        const e0 = tileset.anchorSvy21.easting;
        const n0 = tileset.anchorSvy21.northing;
        const h0 = tileset.anchorGeodetic.heightM;
        // Convert Z-up (E, N, H) -> Three.js Y-up relative to (E0, H0, -N0):
        // x' = x - e0, y' = z - h0, z' = -(y - n0)
        const m = Geo.mat4Multiply(Geo.mat4RotationX(-Math.PI / 2), Geo.mat4Translation(-e0, -n0, -h0));
        tileset.worldToRootLocal64 = m;
      } else {
        // Local arbitrary 3D Tiles: OGC bounding box/tile coords are Z-up by default unless center is rebased
        const c = this._getNodeRawWorldCenter64(tileset.rootNode);
        tileset.worldToRootLocal64 = Geo.mat4Multiply(Geo.mat4RotationX(-Math.PI / 2), Geo.mat4Translation(-c[0], -c[1], -c[2]));
      }

      // Recompute local bounding spheres & update any already-loaded tile meshes
      this._updateSubtreeRebasedBounds(tileset, tileset.rootNode);
      this.applyRootTransform(tileset);
    }

    applyRootTransform(tileset) {
      let baseX = 0;
      let baseY = 0;
      let baseZ = 0;

      if (tileset.placementMode === 'svy21' && tileset.anchorSvy21) {
        baseX = tileset.anchorSvy21.easting;
        baseY = tileset.anchorGeodetic ? tileset.anchorGeodetic.heightM : 0;
        baseZ = -tileset.anchorSvy21.northing;
      }

      const geoidShiftY = (tileset.sgeoid09 && tileset.sgeoid09.inSingapore && tileset.sgeoid09Enabled && Number.isFinite(tileset.sgeoid09.gm))
        ? -tileset.sgeoid09.gm
        : 0.0;

      tileset.rootGroup.position.set(
        baseX + tileset.userOffset.x,
        baseY + geoidShiftY + tileset.userOffset.y,
        baseZ + tileset.userOffset.z
      );
      tileset.rootGroup.rotation.set(0, THREE.MathUtils.degToRad(-(tileset.headingDeg || 0)), 0);
      tileset.rootGroup.updateMatrixWorld(true);
    }

    _updateSubtreeRebasedBounds(tileset, node) {
      if (!node) return;
      node.localSphere = this._computeNodeLocalSphere(tileset, node);
      if (node.group) {
        const finalMat64 = (tileset.format === '3mx')
          ? tileset.worldToRootLocal64
          : this._computeTileFinalMatrix64(tileset, node, node.rtcCenter, node.upAxisMat64);
        global.BIMGeoTransform.mat4ToThree(finalMat64, node.group.matrix);
        node.group.matrixAutoUpdate = false;
        node.group.updateMatrixWorld(true);
      }
      if (node.children) {
        for (const child of node.children) {
          this._updateSubtreeRebasedBounds(tileset, child);
        }
      }
    }

    _buildTileNode(rawTile, parent, parentWorldMat64, parentRefine, baseDir, tileset) {
      const Geo = global.BIMGeoTransform;
      const localMat64 = rawTile.transform ? Geo.mat4FromArray(rawTile.transform) : Geo.mat4Identity();
      const worldMat64 = Geo.mat4Multiply(parentWorldMat64, localMat64);
      const refine = rawTile.refine ? String(rawTile.refine).toUpperCase() : parentRefine;

      const contentUris = [];
      if (Array.isArray(rawTile.contents)) {
        for (const c of rawTile.contents) {
          const u = c && (c.uri || c.url);
          if (u) contentUris.push(resolveProviderUri(tileset.provider, baseDir, u));
        }
      } else if (rawTile.content) {
        const u = rawTile.content.uri || rawTile.content.url;
        if (u) contentUris.push(resolveProviderUri(tileset.provider, baseDir, u));
      }

      const node = {
        id: `t_${tileset.stats.totalNodes++}`,
        parent,
        depth: parent ? ((parent.depth || 0) + 1) : 0,
        refine,
        geometricError: typeof rawTile.geometricError === 'number' ? rawTile.geometricError : 0,
        boundingVolume: rawTile.boundingVolume || {},
        worldTransform64: worldMat64,
        contentUris,
        contentBaseDir: baseDir,
        children: [],
        localSphere: null,
        state: contentUris.length > 0 ? 'unloaded' : 'empty', // 'unloaded' | 'queued' | 'loading' | 'loaded' | 'empty' | 'error'
        group: null,
        rtcCenter: null,
        upAxisMat64: Geo.mat4Identity(),
        lastUsedFrame: 0,
        triangles: 0,
        visible: false
      };

      if (Array.isArray(rawTile.children)) {
        for (const childRaw of rawTile.children) {
          node.children.push(this._buildTileNode(childRaw, node, worldMat64, refine, baseDir, tileset));
        }
      }
      return node;
    }

    _getNodeRawWorldCenter64(node) {
      const Geo = global.BIMGeoTransform;
      const bv = node.boundingVolume || {};
      if (Array.isArray(bv.box) && bv.box.length >= 12) {
        return Geo.mat4TransformPoint(node.worldTransform64, bv.box[0], bv.box[1], bv.box[2]);
      }
      if (Array.isArray(bv.sphere) && bv.sphere.length >= 4) {
        return Geo.mat4TransformPoint(node.worldTransform64, bv.sphere[0], bv.sphere[1], bv.sphere[2]);
      }
      if (Array.isArray(bv.region) && bv.region.length >= 6) {
        const [w, s, e, n, minH, maxH] = bv.region;
        const latDeg = THREE.MathUtils.radToDeg(0.5 * (s + n));
        const lonDeg = THREE.MathUtils.radToDeg(0.5 * (w + e));
        const h = 0.5 * (minH + maxH);
        return Geo.geodeticToEcef(latDeg, lonDeg, h);
      }
      return Geo.mat4TransformPoint(node.worldTransform64, 0, 0, 0);
    }

    _computeNodeLocalSphere(tileset, node) {
      const Geo = global.BIMGeoTransform;
      const bv = node.boundingVolume || {};
      const w2r = tileset.worldToRootLocal64;

      if (Array.isArray(bv.region) && bv.region.length >= 6) {
        const [w, s, e, n, minH, maxH] = bv.region;
        const cLat = THREE.MathUtils.radToDeg(0.5 * (s + n));
        const cLon = THREE.MathUtils.radToDeg(0.5 * (w + e));
        const cH = 0.5 * (minH + maxH);
        const cEcef = Geo.geodeticToEcef(cLat, cLon, cH);
        const cLocal = Geo.mat4TransformPoint(w2r, cEcef[0], cEcef[1], cEcef[2]);
        let maxR = 1.0;
        for (const latR of [s, n]) {
          for (const lonR of [w, e]) {
            for (const h of [minH, maxH]) {
              const pEcef = Geo.geodeticToEcef(THREE.MathUtils.radToDeg(latR), THREE.MathUtils.radToDeg(lonR), h);
              const pLoc = Geo.mat4TransformPoint(w2r, pEcef[0], pEcef[1], pEcef[2]);
              const d = Math.hypot(pLoc[0] - cLocal[0], pLoc[1] - cLocal[1], pLoc[2] - cLocal[2]);
              if (d > maxR) maxR = d;
            }
          }
        }
        return new THREE.Sphere(new THREE.Vector3(cLocal[0], cLocal[1], cLocal[2]), maxR);
      }

      const toRootMat64 = Geo.mat4Multiply(w2r, node.worldTransform64);
      if (Array.isArray(bv.box) && bv.box.length >= 12) {
        const b = bv.box;
        const c = Geo.mat4TransformPoint(toRootMat64, b[0], b[1], b[2]);
        const ax = Geo.mat4TransformPoint(toRootMat64, b[0] + b[3], b[1] + b[4], b[2] + b[5]);
        const ay = Geo.mat4TransformPoint(toRootMat64, b[0] + b[6], b[1] + b[7], b[2] + b[8]);
        const az = Geo.mat4TransformPoint(toRootMat64, b[0] + b[9], b[1] + b[10], b[2] + b[11]);
        const vx = [ax[0] - c[0], ax[1] - c[1], ax[2] - c[2]];
        const vy = [ay[0] - c[0], ay[1] - c[1], ay[2] - c[2]];
        const vz = [az[0] - c[0], az[1] - c[1], az[2] - c[2]];
        // Maximum diagonal corner magnitude: |±vx ±vy ±vz|
        let r = 0.5;
        for (const sx of [-1, 1]) {
          for (const sy of [-1, 1]) {
            for (const sz of [-1, 1]) {
              const rx = sx * vx[0] + sy * vy[0] + sz * vz[0];
              const ry = sx * vx[1] + sy * vy[1] + sz * vz[1];
              const rz = sx * vx[2] + sy * vy[2] + sz * vz[2];
              const mag = Math.hypot(rx, ry, rz);
              if (mag > r) r = mag;
            }
          }
        }
        return new THREE.Sphere(new THREE.Vector3(c[0], c[1], c[2]), r);
      }

      if (Array.isArray(bv.sphere) && bv.sphere.length >= 4) {
        const s = bv.sphere;
        const c = Geo.mat4TransformPoint(toRootMat64, s[0], s[1], s[2]);
        const scaleX = Math.hypot(toRootMat64[0], toRootMat64[1], toRootMat64[2]);
        const scaleY = Math.hypot(toRootMat64[4], toRootMat64[5], toRootMat64[6]);
        const scaleZ = Math.hypot(toRootMat64[8], toRootMat64[9], toRootMat64[10]);
        const maxScale = Math.max(scaleX, scaleY, scaleZ, 1e-6);
        return new THREE.Sphere(new THREE.Vector3(c[0], c[1], c[2]), Math.max(s[3] * maxScale, 0.5));
      }

      const fallback = Geo.mat4TransformPoint(toRootMat64, 0, 0, 0);
      return new THREE.Sphere(new THREE.Vector3(fallback[0], fallback[1], fallback[2]), 10.0);
    }

    _getUpAxisMatrix64(gltfUpAxis) {
      const Geo = global.BIMGeoTransform;
      if (gltfUpAxis === 'Z') return Geo.mat4Identity();
      if (gltfUpAxis === 'X') {
        return Geo.mat4Multiply(Geo.mat4RotationY(-Math.PI / 2), Geo.mat4RotationZ(-Math.PI / 2));
      }
      // Default glTF Y-up -> 3D Tiles Z-up: Rx(+PI/2) maps (x, y, z) -> (x, -z, y)
      return Geo.mat4RotationX(Math.PI / 2);
    }

    _computeTileFinalMatrix64(tileset, node, rtcCenter, upAxisMat64) {
      const Geo = global.BIMGeoTransform;
      let tileLocal = node.worldTransform64;
      if (rtcCenter && rtcCenter.length >= 3) {
        tileLocal = Geo.mat4Multiply(tileLocal, Geo.mat4Translation(rtcCenter[0], rtcCenter[1], rtcCenter[2]));
      }
      const modelToWorld = Geo.mat4Multiply(tileLocal, upAxisMat64 || Geo.mat4Identity());
      return Geo.mat4Multiply(tileset.worldToRootLocal64, modelToWorld);
    }

    // --- 3MX Binary (.3mxb) Parsing & Streaming ---
    async _ensure3mxRootLoaded(tileset) {
      const root = tileset.rootNode;
      if (!root) return;
      const rootStubs = root.children.slice();
      for (const stub of rootStubs) {
        await this._load3mxFileNode(tileset, stub, true);
      }

      // If any loaded root .3mx node is itself a pure directory index (like Production_1.3mxb)
      // whose children point to existing/missing Tile_*/*.3mxb files, resolve level-1 coarsest meshes now
      const collectPending = [];
      const walk = (n) => {
        if (!n) return;
        if (n.is3mxContainer && n.children && n.children.length > 0) {
          for (const ch of n.children) walk(ch);
        } else if (n.is3mxFileNode && n.state === 'unloaded') {
          collectPending.push(n);
        }
      };
      walk(root);

      if (collectPending.length > 0) {
        await Promise.allSettled(collectPending.slice(0, 8).map((n) => this._load3mxFileNode(tileset, n, true)));
      }

      // If root had no SRSOrigin yet, detect if standalone tiles sit inside SVY21 range
      if (tileset.coordType === 'local' && root.children.length > 0) {
        const merged = this._mergeBoundingBoxes(root.children);
        if (merged) {
          root.boundingVolume = { box: merged };
          const c = [merged[0], merged[1], merged[2]];
          const Geo = global.BIMGeoTransform;
          if (Geo.isPointInSvy21Range(c[0], c[1])) {
            tileset.coordType = 'svy21_local';
            const geoLatLon = Geo.svy21ToWgs84(c[0], c[1]);
            tileset.anchorGeodetic = { latDeg: geoLatLon.latDeg, lonDeg: geoLatLon.lonDeg, heightM: c[2] };
            tileset.anchorSvy21 = { easting: c[0], northing: c[1], convergenceRad: 0 };
            tileset.sgeoid09 = Geo.computeSGeoid09(c[0], c[1]);
            tileset.availablePlacementModes = ['local_enu', 'svy21'];
            this._detectSmartAutoAlignment(tileset);
          }
        }
      } else if (root.children.length > 0) {
        const merged = this._mergeBoundingBoxes(root.children);
        if (merged) root.boundingVolume = { box: merged };
      }

      this._rebuildRebasedFrame(tileset);
    }

    _parse3mxbBuffer(buffer) {
      const bytes = new Uint8Array(buffer);
      if (bytes.byteLength < 9) throw new Error('Truncated .3mxb file');
      const magic = String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3], bytes[4]);
      if (magic !== '3MXBO') throw new Error(`Invalid .3mxb magic: ${magic}`);
      const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
      const hdrLen = dv.getUint32(5, true);
      if (9 + hdrLen > bytes.byteLength) throw new Error('Truncated .3mxb JSON header');
      const hdrStr = new TextDecoder('utf-8').decode(bytes.subarray(9, 9 + hdrLen));
      const hdr = JSON.parse(hdrStr);

      let offset = 9 + hdrLen;
      const resourceMap = new Map();
      for (const res of (hdr.resources || [])) {
        const sz = Number(res.size) || 0;
        let payload = null;
        if (sz > 0 && offset + sz <= bytes.byteLength) {
          payload = bytes.subarray(offset, offset + sz);
          offset += sz;
        }
        resourceMap.set(res.id, { meta: res, bytes: payload });
      }
      return { hdr, resourceMap };
    }

    async _decode3mxTexture(resEntry, uriDir, tileset) {
      let texBytes = resEntry.bytes;
      let fmt = (resEntry.meta && resEntry.meta.format) || 'jpg';
      if (!texBytes && resEntry.meta && resEntry.meta.file) {
        const extPath = joinPosixPath(uriDir, resEntry.meta.file);
        const ab = await tileset.provider.readArrayBuffer(extPath);
        texBytes = new Uint8Array(ab);
        fmt = extPath.split('.').pop().toLowerCase();
      }
      if (!texBytes || texBytes.byteLength === 0) return null;

      const mime = getMimeFromExt(fmt);
      const blob = new Blob([texBytes], { type: mime });
      const blobUrl = URL.createObjectURL(blob);

      return await new Promise((resolve) => {
        const img = new Image();
        img.onload = async () => {
          try {
            if (typeof img.decode === 'function') {
              await img.decode();
            }
          } catch (e) {}
          URL.revokeObjectURL(blobUrl);
          const tex = new THREE.Texture(img);
          tex.flipY = true;
          tex.encoding = THREE.sRGBEncoding;
          tex.generateMipmaps = true;
          tex.minFilter = THREE.LinearMipmapLinearFilter;
          tex.magFilter = THREE.LinearFilter;
          tex.needsUpdate = true;
          resolve(tex);
        };
        img.onerror = () => {
          URL.revokeObjectURL(blobUrl);
          resolve(null);
        };
        img.src = blobUrl;
      });
    }

    async _build3mxMeshForResource(geomEntry, resourceMap, uriDir, tileset) {
      let ctmBytes = geomEntry.bytes;
      if (!ctmBytes && geomEntry.meta && geomEntry.meta.file) {
        const extPath = joinPosixPath(uriDir, geomEntry.meta.file);
        const ab = await tileset.provider.readArrayBuffer(extPath);
        ctmBytes = new Uint8Array(ab);
      }
      if (!ctmBytes || !global.OpenCTMDecoder) return { mesh: null, triangles: 0 };

      const texId = geomEntry.meta && geomEntry.meta.texture;
      const texPromise = (texId && resourceMap.has(texId))
        ? this._decode3mxTexture(resourceMap.get(texId), uriDir, tileset)
        : Promise.resolve(null);

      const ctmPromise = global.OpenCTMDecoder.decodeAsync(ctmBytes);
      const [decoded, texture] = await Promise.all([ctmPromise, texPromise]);

      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.BufferAttribute(decoded.vertices, 3));
      if (decoded.indices && decoded.indices.length > 0) {
        geometry.setIndex(new THREE.BufferAttribute(decoded.indices, 1));
      }
      if (decoded.uvs && decoded.uvs.length > 0) {
        geometry.setAttribute('uv', new THREE.BufferAttribute(decoded.uvs, 2));
      }
      if (decoded.normals && decoded.normals.length > 0) {
        geometry.setAttribute('normal', new THREE.BufferAttribute(decoded.normals, 3));
      }
      geometry.computeBoundingSphere();
      geometry.computeBoundingBox();

      const material = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        map: texture || null,
        side: THREE.DoubleSide
      });

      const mesh = new THREE.Mesh(geometry, material);
      mesh.userData.is3DTile = true;
      mesh.userData.is3MX = true;
      mesh.userData.tilesetId = tileset.id;
      mesh.castShadow = false;
      mesh.receiveShadow = false;
      this._applyMaterialSettingsToMesh(mesh, tileset);

      return { mesh, triangles: decoded.triangleCount || 0 };
    }

    async _load3mxFileNode(tileset, node, isInitialRoot = false) {
      if (!node || node.state === 'loaded' || node.state === 'loading' || node.state === 'empty' || node.state === 'missing') {
        return;
      }
      const uri = node.contentUris && node.contentUris[0];
      if (!uri) {
        node.state = 'empty';
        return;
      }

      node.state = 'loading';
      const myGen = (node._loadGen = (node._loadGen || 0) + 1);
      const isStaleLoad = () => node._loadGen !== myGen || !this.tilesets.includes(tileset);
      try {
        const buffer = await tileset.provider.readArrayBuffer(uri);
        if (isStaleLoad()) return;
        const { hdr, resourceMap } = this._parse3mxbBuffer(buffer);
        const uriDir = getDirName(uri);
        const hdrNodes = Array.isArray(hdr.nodes) ? hdr.nodes : [];

        // Check if this .3mxb is a pure directory container (no geometry resources, children point to Tile_*/*.3mxb)
        const hasAnyGeom = hdrNodes.some((n) => Array.isArray(n.resources) && n.resources.length > 0);
        if (!hasAnyGeom) {
          const validChildren = [];
          let missingCount = 0;
          for (const rawN of hdrNodes) {
            const box = this._boxFromMinMax(rawN.bbMin, rawN.bbMax);
            for (const chPath of (rawN.children || [])) {
              const resolved = joinPosixPath(uriDir, chPath);
              const exists = await tileset.provider.exists(resolved);
              if (isStaleLoad()) return;
              if (exists) {
                const childStub = this._create3mxStubNode(tileset, node, resolved, box, rawN.maxScreenDiameter || 0);
                childStub.localSphere = this._computeNodeLocalSphere(tileset, childStub);
                validChildren.push(childStub);
              } else {
                missingCount++;
              }
            }
          }
          if (isStaleLoad()) return;
          if (isInitialRoot) {
            tileset.stats.totalRootTiles += hdrNodes.length;
            tileset.stats.missingRootTiles += missingCount;
          }
          node.is3mxContainer = true;
          node.is3mxFileNode = false;
          node.refine = 'ADD';
          node.state = 'empty';
          node.children = validChildren;
          const merged = this._mergeBoundingBoxes(validChildren);
          if (merged) node.boundingVolume = { box: merged };
          node.localSphere = this._computeNodeLocalSphere(tileset, node);
          return;
        }

        // Single-node vs multi-node geometry .3mxb
        if (hdrNodes.length === 1) {
          const rawN = hdrNodes[0];
          const box = this._boxFromMinMax(rawN.bbMin, rawN.bbMax);
          if (box) node.boundingVolume = { box };
          node.maxScreenDiameter = Number(rawN.maxScreenDiameter) || 0;
          node.localSphere = this._computeNodeLocalSphere(tileset, node);

          const group = new THREE.Group();
          group.name = `3MX_${rawN.id || node.id}`;
          group.visible = false;
          let triCount = 0;

          for (const resId of (rawN.resources || [])) {
            const geomEntry = resourceMap.get(resId);
            if (!geomEntry || geomEntry.meta.type !== 'geometryBuffer') continue;
            const built = await this._build3mxMeshForResource(geomEntry, resourceMap, uriDir, tileset);
            if (built.mesh) {
              group.add(built.mesh);
              triCount += built.triangles;
            }
          }

          const existingChildren = [];
          for (const chPath of (rawN.children || [])) {
            const resolved = joinPosixPath(uriDir, chPath);
            if (await tileset.provider.exists(resolved)) {
              existingChildren.push(resolved);
            }
          }

          if (isStaleLoad()) {
            disposeObject3D(group);
            return;
          }

          global.BIMGeoTransform.mat4ToThree(tileset.worldToRootLocal64, group.matrix);
          group.matrixAutoUpdate = false;
          group.updateMatrixWorld(true);

          node.children = [];
          for (const resolved of existingChildren) {
            const stub = this._create3mxStubNode(tileset, node, resolved, box, 0);
            stub.localSphere = node.localSphere ? node.localSphere.clone() : null;
            node.children.push(stub);
          }

          node.group = group;
          node.triangles = triCount;
          node.state = 'loaded';
          node.lastUsedFrame = this.frameCounter;
          tileset.rootGroup.add(group);
          this.loadedTileSet.add({ tileset, node });
          tileset.stats.loadedTiles++;
          tileset.stats.triangles += triCount;
        } else {
          // Multi-node .3mxb file: keep node.state === 'loading' until every sub-node & child check settles
          const builtSubResults = await Promise.all(hdrNodes.map(async (rawN) => {
            const group = new THREE.Group();
            group.name = `3MX_${rawN.id || 'sub'}`;
            group.visible = false;
            let triCount = 0;
            for (const resId of (rawN.resources || [])) {
              const geomEntry = resourceMap.get(resId);
              if (!geomEntry || geomEntry.meta.type !== 'geometryBuffer') continue;
              const built = await this._build3mxMeshForResource(geomEntry, resourceMap, uriDir, tileset);
              if (built.mesh) {
                group.add(built.mesh);
                triCount += built.triangles;
              }
            }
            const existingChildren = [];
            for (const chPath of (rawN.children || [])) {
              const resolved = joinPosixPath(uriDir, chPath);
              if (await tileset.provider.exists(resolved)) {
                existingChildren.push(resolved);
              }
            }
            return { rawN, group, triCount, existingChildren };
          }));

          if (isStaleLoad()) {
            for (const r of builtSubResults) {
              if (r && r.group) disposeObject3D(r.group);
            }
            return;
          }

          // Atomic synchronous commit so parent stays visible until sub-nodes are attached and ready
          const subNodes = [];
          const subBoxes = [];
          const baseDepth = (node.depth || 0) + 1;
          for (const { rawN, group, triCount, existingChildren } of builtSubResults) {
            const box = this._boxFromMinMax(rawN.bbMin, rawN.bbMax);
            const subNode = {
              id: `m_${tileset.stats.totalNodes++}`,
              parent: node,
              depth: baseDepth,
              ownerFileNode: node,
              refine: 'REPLACE',
              geometricError: 0,
              boundingVolume: box ? { box } : {},
              worldTransform64: global.BIMGeoTransform.mat4Identity(),
              contentUris: [],
              contentBaseDir: uriDir,
              children: [],
              localSphere: null,
              state: 'loaded',
              group,
              rtcCenter: null,
              upAxisMat64: global.BIMGeoTransform.mat4Identity(),
              lastUsedFrame: this.frameCounter,
              triangles: triCount,
              visible: false,
              is3mxSubNode: true,
              maxScreenDiameter: Number(rawN.maxScreenDiameter) || 0
            };
            subNode.localSphere = this._computeNodeLocalSphere(tileset, subNode);
            if (box) subBoxes.push(subNode);

            global.BIMGeoTransform.mat4ToThree(tileset.worldToRootLocal64, group.matrix);
            group.matrixAutoUpdate = false;
            group.updateMatrixWorld(true);
            tileset.rootGroup.add(group);

            for (const resolved of existingChildren) {
              const stub = this._create3mxStubNode(tileset, subNode, resolved, box, 0);
              stub.localSphere = subNode.localSphere ? subNode.localSphere.clone() : null;
              subNode.children.push(stub);
            }

            subNodes.push(subNode);
            tileset.stats.loadedTiles++;
            tileset.stats.triangles += triCount;
          }

          node.subNodes = subNodes;
          node.children = subNodes.slice();
          node.is3mxContainer = true;
          node.refine = 'ADD';
          const merged = this._mergeBoundingBoxes(subBoxes);
          if (merged) {
            node.boundingVolume = { box: merged };
            node.localSphere = this._computeNodeLocalSphere(tileset, node);
          }
          node.state = 'empty';
          this.loadedTileSet.add({ tileset, node });
        }

        if (this.app && this.app._wakeRender) {
          this.app._wakeRender(300);
        }
      } catch (err) {
        if (isStaleLoad()) return;
        // Gracefully handle missing optional child tiles so parent geometry remains visible
        node.state = 'missing';
        if (node.parent && Array.isArray(node.parent.children)) {
          const idx = node.parent.children.indexOf(node);
          if (idx >= 0) node.parent.children.splice(idx, 1);
        }
        if (!String(err && err.message || '').includes('not found')) {
          console.warn(`[BIMTiles3DManager] Failed loading 3MX node ${uri}:`, err);
        }
      }
    }

    // --- Tile Decoding (.b3dm / .glb / .gltf / .cmpt / external .json) ---
    async _ensureRootLoaded(tileset) {
      const root = tileset.rootNode;
      if (!root) return;
      if (root.contentUris && root.contentUris.length > 0) {
        await this._loadTileNode(tileset, root);
        root.visible = true;
        if (root.group) root.group.visible = true;
      } else if (!tileset.isOnline && root.children && root.children.length > 0) {
        // Load first level children immediately so local tileset has visible bounds on initial frame
        const promises = [];
        for (const ch of root.children.slice(0, 4)) {
          if (ch.contentUris.length > 0) promises.push(this._loadTileNode(tileset, ch));
        }
        await Promise.allSettled(promises);
      }
    }

    async _loadTileNode(tileset, node) {
      if (!node || node.state === 'loaded' || node.state === 'loading' || node.state === 'empty') {
        return;
      }
      node.state = 'loading';
      const myGen = (node._loadGen = (node._loadGen || 0) + 1);
      const isStaleLoad = () => node._loadGen !== myGen || !this.tilesets.includes(tileset);
      try {
        if (node.contentUris.length === 1 && isJsonTilesetUri(node.contentUris[0])) {
          // External sub-tileset JSON
          const subUri = node.contentUris[0];
          const text = await tileset.provider.readText(subUri);
          if (isStaleLoad()) return;
          const subJson = JSON.parse(text);
          if (subJson && subJson.root) {
            const subDir = getProviderBaseDir(tileset.provider, subUri);
            const subRoot = this._buildTileNode(
              subJson.root,
              node,
              node.worldTransform64,
              node.refine,
              subDir,
              tileset
            );
            this._updateSubtreeRebasedBounds(tileset, subRoot);
            node.children.push(subRoot);
            node._isSubTilesetWrapper = true;
          }
          node.contentUris = [];
          node.state = 'empty';
          return;
        }

        const tileGroup = new THREE.Group();
        tileGroup.name = `Tile_${node.id}`;
        tileGroup.visible = false;
        let rtcCenter = null;
        let usedUpAxis = global.BIMGeoTransform.mat4Identity();
        let triCount = 0;
        const copyrightSet = new Set();

        for (const uri of node.contentUris) {
          if (isJsonTilesetUri(uri)) {
            const text = await tileset.provider.readText(uri);
            if (isStaleLoad()) {
              disposeObject3D(tileGroup);
              return;
            }
            const subJson = JSON.parse(text);
            if (subJson && subJson.root) {
              const subRoot = this._buildTileNode(subJson.root, node, node.worldTransform64, node.refine, getProviderBaseDir(tileset.provider, uri), tileset);
              this._updateSubtreeRebasedBounds(tileset, subRoot);
              node.children.push(subRoot);
              node._isSubTilesetWrapper = true;
            }
            continue;
          }

          const buffer = await tileset.provider.readArrayBuffer(uri);
          if (isStaleLoad()) {
            disposeObject3D(tileGroup);
            return;
          }
          const decoded = await this._decodeBinaryTile(buffer, uri, tileset);
          if (isStaleLoad()) {
            if (decoded && decoded.scene) disposeObject3D(decoded.scene);
            disposeObject3D(tileGroup);
            return;
          }
          if (decoded && decoded.scene) {
            if (decoded.rtcCenter && !rtcCenter) rtcCenter = decoded.rtcCenter;
            if (decoded.upAxisMat64) usedUpAxis = decoded.upAxisMat64;
            if (decoded.dracoUsed) tileset.stats.dracoUsed = true;
            if (Array.isArray(decoded.copyrights)) {
              for (const cp of decoded.copyrights) copyrightSet.add(cp);
            }
            triCount += decoded.triangles || 0;
            tileGroup.add(decoded.scene);
          }
        }

        if (isStaleLoad()) {
          disposeObject3D(tileGroup);
          return;
        }

        node.rtcCenter = rtcCenter;
        node.upAxisMat64 = usedUpAxis;
        node.triangles = triCount;
        node.copyrights = Array.from(copyrightSet);

        // Tag & configure meshes for GPU clipping, opacity & non-BIM isolation
        tileGroup.traverse((obj) => {
          if (obj.isMesh) {
            obj.userData.is3DTile = true;
            obj.userData.tilesetId = tileset.id;
            obj.castShadow = false;
            obj.receiveShadow = false;
            this._applyMaterialSettingsToMesh(obj, tileset);
          }
        });

        const finalMat64 = this._computeTileFinalMatrix64(tileset, node, node.rtcCenter, node.upAxisMat64);
        global.BIMGeoTransform.mat4ToThree(finalMat64, tileGroup.matrix);
        tileGroup.matrixAutoUpdate = false;
        tileGroup.updateMatrixWorld(true);

        node.group = tileGroup;
        node.state = 'loaded';
        node.lastUsedFrame = this.frameCounter;
        const nodeDepth = node.depth || 0;
        if (!Number.isFinite(tileset.minLoadedDepth) || nodeDepth < tileset.minLoadedDepth) {
          tileset.minLoadedDepth = nodeDepth;
        }
        tileset.rootGroup.add(tileGroup);
        this.loadedTileSet.add({ tileset, node });
        tileset.stats.loadedTiles++;
        tileset.stats.triangles += triCount;

        if (this.app && this.app._wakeRender) {
          this.app._wakeRender(300);
        }
      } catch (err) {
        if (isStaleLoad()) return;
        console.warn(`[BIMTiles3DManager] Failed loading tile ${node.id}:`, err);
        node.state = 'error';
      }
    }

    async _decodeBinaryTile(buffer, uri, tileset) {
      if (!buffer || buffer.byteLength < 4) return null;
      const bytes = new Uint8Array(buffer);
      const magic = String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]);

      if (magic === 'b3dm') {
        if (buffer.byteLength < 28) throw new Error('Truncated b3dm header');
        const dv = new DataView(buffer);
        const ftJsonLen = dv.getUint32(12, true);
        const ftBinLen = dv.getUint32(16, true);
        const btJsonLen = dv.getUint32(20, true);
        const btBinLen = dv.getUint32(24, true);

        let rtcCenter = null;
        if (ftJsonLen > 0) {
          const ftStr = new TextDecoder('utf-8').decode(bytes.subarray(28, 28 + ftJsonLen)).trim();
          if (ftStr) {
            try {
              const ftJson = JSON.parse(ftStr);
              if (Array.isArray(ftJson.RTC_CENTER) && ftJson.RTC_CENTER.length >= 3) {
                rtcCenter = [Number(ftJson.RTC_CENTER[0]), Number(ftJson.RTC_CENTER[1]), Number(ftJson.RTC_CENTER[2])];
              }
            } catch (e) {}
          }
        }

        const glbStart = 28 + ftJsonLen + ftBinLen + btJsonLen + btBinLen;
        if (glbStart >= buffer.byteLength) return null;
        const glbBuf = buffer.slice(glbStart);
        const res = await this._parseGltfOrGlb(glbBuf, uri, tileset);
        if (!res.rtcCenter && rtcCenter) res.rtcCenter = rtcCenter;
        return res;
      }

      if (magic === 'cmpt') {
        if (buffer.byteLength < 16) throw new Error('Truncated cmpt header');
        const dv = new DataView(buffer);
        const tilesLen = dv.getUint32(12, true);
        const combined = new THREE.Group();
        let offset = 16;
        let rtcCenter = null;
        let triangles = 0;
        let dracoUsed = false;
        let upAxisMat64 = this._getUpAxisMatrix64(tileset.gltfUpAxis);
        const copyrightSet = new Set();

        for (let i = 0; i < tilesLen && offset + 12 <= buffer.byteLength; i++) {
          const innerLen = dv.getUint32(offset + 8, true);
          if (innerLen < 12 || offset + innerLen > buffer.byteLength) break;
          const innerBuf = buffer.slice(offset, offset + innerLen);
          const innerRes = await this._decodeBinaryTile(innerBuf, uri, tileset);
          if (innerRes && innerRes.scene) {
            combined.add(innerRes.scene);
            if (!rtcCenter && innerRes.rtcCenter) rtcCenter = innerRes.rtcCenter;
            if (innerRes.upAxisMat64) upAxisMat64 = innerRes.upAxisMat64;
            if (innerRes.dracoUsed) dracoUsed = true;
            if (Array.isArray(innerRes.copyrights)) {
              for (const cp of innerRes.copyrights) copyrightSet.add(cp);
            }
            triangles += innerRes.triangles || 0;
          }
          offset += innerLen;
        }
        return { scene: combined, rtcCenter, upAxisMat64, triangles, dracoUsed, copyrights: Array.from(copyrightSet) };
      }

      // Direct GLB ('glTF') or JSON .gltf
      return await this._parseGltfOrGlb(buffer, uri, tileset);
    }

    async _parseGltfOrGlb(buffer, uri, tileset) {
      if (!this.gltfLoader) throw new Error('GLTFLoader unavailable');
      const bytes = new Uint8Array(buffer);
      const isGlb = bytes.length >= 4 &&
        bytes[0] === 0x67 && bytes[1] === 0x6c && bytes[2] === 0x54 && bytes[3] === 0x46;

      let cesiumRtcCenter = null;
      let dracoUsed = false;
      let copyrights = [];
      let tempUrls = [];
      let resourceMap = null;
      let parseInput = buffer;

      const extractCopyrights = (gltfJson) => {
        const raw = gltfJson && gltfJson.asset && gltfJson.asset.copyright ? String(gltfJson.asset.copyright) : '';
        if (!raw) return [];
        return raw.split(';').map((s) => s.trim()).filter(Boolean);
      };

      if (isGlb) {
        // Inspect JSON chunk for CESIUM_RTC, copyright, or KHR_draco_mesh_compression
        if (bytes.length >= 20) {
          const dv = new DataView(buffer);
          const chunk0Len = dv.getUint32(12, true);
          const chunk0Type = dv.getUint32(16, true);
          if (chunk0Type === 0x4E4F534A && 20 + chunk0Len <= bytes.length) {
            try {
              const jsonStr = new TextDecoder('utf-8').decode(bytes.subarray(20, 20 + chunk0Len));
              const gltfJson = JSON.parse(jsonStr);
              if (gltfJson.extensions && gltfJson.extensions.CESIUM_RTC && Array.isArray(gltfJson.extensions.CESIUM_RTC.center)) {
                cesiumRtcCenter = gltfJson.extensions.CESIUM_RTC.center.map(Number);
              }
              copyrights = extractCopyrights(gltfJson);
              if (Array.isArray(gltfJson.extensionsRequired) && gltfJson.extensionsRequired.includes('KHR_draco_mesh_compression')) {
                dracoUsed = true;
              } else if (Array.isArray(gltfJson.extensionsUsed) && gltfJson.extensionsUsed.includes('KHR_draco_mesh_compression')) {
                dracoUsed = true;
              }
            } catch (e) {}
          }
        }
      } else {
        // Unpacked .gltf JSON: pre-resolve external .bin and image Blob URLs from provider
        const text = new TextDecoder('utf-8').decode(bytes);
        const gltfJson = JSON.parse(text);
        if (gltfJson.extensions && gltfJson.extensions.CESIUM_RTC && Array.isArray(gltfJson.extensions.CESIUM_RTC.center)) {
          cesiumRtcCenter = gltfJson.extensions.CESIUM_RTC.center.map(Number);
        }
        copyrights = extractCopyrights(gltfJson);
        if (
          (Array.isArray(gltfJson.extensionsUsed) && gltfJson.extensionsUsed.includes('KHR_draco_mesh_compression')) ||
          (Array.isArray(gltfJson.extensionsRequired) && gltfJson.extensionsRequired.includes('KHR_draco_mesh_compression'))
        ) {
          dracoUsed = true;
        }
        const baseDir = getProviderBaseDir(tileset.provider, uri);
        resourceMap = new Map();
        const urisToFetch = new Set();
        for (const b of gltfJson.buffers || []) {
          if (b.uri && !b.uri.startsWith('data:')) urisToFetch.add(b.uri);
        }
        for (const img of gltfJson.images || []) {
          if (img.uri && !img.uri.startsWith('data:')) urisToFetch.add(img.uri);
        }
        for (const rel of urisToFetch) {
          try {
            const resPath = resolveProviderUri(tileset.provider, baseDir, rel);
            const resBuf = await tileset.provider.readArrayBuffer(resPath);
            const blobUrl = URL.createObjectURL(new Blob([resBuf], { type: getMimeFromExt(rel) }));
            tempUrls.push(blobUrl);
            resourceMap.set(rel, blobUrl);
            resourceMap.set(normalizePosixPath(rel), blobUrl);
          } catch (e) {
            console.warn('[BIMTiles3DManager] Missing external gltf resource:', rel, e);
          }
        }
        parseInput = text;
      }

      const loader = resourceMap ? (() => {
        const mgr = new THREE.LoadingManager();
        mgr.setURLModifier((reqUrl) => {
          if (resourceMap.has(reqUrl)) return resourceMap.get(reqUrl);
          const norm = normalizePosixPath(reqUrl);
          if (resourceMap.has(norm)) return resourceMap.get(norm);
          return reqUrl;
        });
        const l = new THREE.GLTFLoader(mgr);
        const draco = getOfflineDracoLoader();
        if (draco) l.setDRACOLoader(draco);
        return l;
      })() : this.gltfLoader;

      try {
        const gltf = await new Promise((resolve, reject) => {
          loader.parse(parseInput, '', resolve, reject);
        });
        let triangles = 0;
        if (gltf && gltf.scene) {
          gltf.scene.traverse((obj) => {
            if (obj.isMesh && obj.geometry) {
              if (obj.geometry.index) {
                triangles += Math.floor(obj.geometry.index.count / 3);
              } else if (obj.geometry.attributes && obj.geometry.attributes.position) {
                triangles += Math.floor(obj.geometry.attributes.position.count / 3);
              }
            }
          });
        }
        return {
          scene: gltf.scene,
          rtcCenter: cesiumRtcCenter,
          upAxisMat64: this._getUpAxisMatrix64(tileset.gltfUpAxis),
          triangles,
          dracoUsed,
          copyrights
        };
      } finally {
        for (const u of tempUrls) {
          try { URL.revokeObjectURL(u); } catch (e) {}
        }
      }
    }

    // --- Per-Frame LOD Traversal, Frustum Culling & LRU Disposal ---
    update(camera, renderer) {
      if (!this.tilesets.length || !camera) return;
      this.frameCounter++;

      camera.updateMatrixWorld(true);
      camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
      this._tmpProjScreen.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      this._tmpFrustum.setFromProjectionMatrix(this._tmpProjScreen);
      this._tmpCamPos.copy(camera.position);

      const viewportHeight = (renderer && renderer.domElement && renderer.domElement.clientHeight) || window.innerHeight || 800;
      const isOrtho = Boolean(camera.isOrthographicCamera);
      const sseDenom = isOrtho
        ? Math.max(Math.abs(camera.top - camera.bottom) / Math.max(camera.zoom || 1, 0.001), 0.001)
        : (2.0 * Math.tan(THREE.MathUtils.degToRad((camera.fov || 45) * 0.5)));

      this.loadQueue.length = 0;
      let visibilityChanged = false;

      for (const ts of this.tilesets) {
        ts.stats.visibleTiles = 0;
        ts.rootGroup.visible = ts.visible !== false;
        if (!ts.visible) {
          this._setSubtreeVisible(ts.rootNode, false);
          continue;
        }
        ts.rootGroup.updateMatrixWorld();
        if (ts.rootNode) {
          if (this._traverseNode(ts, ts.rootNode, sseDenom, viewportHeight, isOrtho)) {
            visibilityChanged = true;
          }
        }
      }

      // Process download queue partitioned by local vs online pools, prioritizing JSON sub-tilesets then highest SSE
      if (this.loadQueue.length > 0) {
        const localJobs = [];
        const onlineJobs = [];
        for (const job of this.loadQueue) {
          if (job && job.tileset && job.tileset.isOnline) {
            onlineJobs.push(job);
          } else {
            localJobs.push(job);
          }
        }
        const sortJobs = (a, b) => ((b.isJson ? 1 : 0) - (a.isJson ? 1 : 0)) || (b.priority - a.priority);

        if (localJobs.length > 0 && this.activeLocalLoads < this.maxConcurrentLoads) {
          localJobs.sort(sortJobs);
          while (this.activeLocalLoads < this.maxConcurrentLoads && localJobs.length > 0) {
            const job = localJobs.shift();
            if (!job || !job.node || job.node.state !== 'unloaded') continue;
            this.activeLocalLoads++;
            this.activeLoads = this.activeLocalLoads + this.activeOnlineLoads;
            const loadPromise = job.tileset.format === '3mx'
              ? this._load3mxFileNode(job.tileset, job.node, false)
              : this._loadTileNode(job.tileset, job.node);
            loadPromise.finally(() => {
              this.activeLocalLoads = Math.max(0, this.activeLocalLoads - 1);
              this.activeLoads = this.activeLocalLoads + this.activeOnlineLoads;
              if (this.app && this.app._wakeRender) this.app._wakeRender(250);
            });
          }
        }

        if (onlineJobs.length > 0 && this.activeOnlineLoads < this.maxOnlineConcurrentLoads) {
          onlineJobs.sort(sortJobs);
          while (this.activeOnlineLoads < this.maxOnlineConcurrentLoads && onlineJobs.length > 0) {
            const job = onlineJobs.shift();
            if (!job || !job.node || job.node.state !== 'unloaded') continue;
            this.activeOnlineLoads++;
            this.activeLoads = this.activeLocalLoads + this.activeOnlineLoads;
            const loadPromise = this._loadTileNode(job.tileset, job.node);
            loadPromise.finally(() => {
              this.activeOnlineLoads = Math.max(0, this.activeOnlineLoads - 1);
              this.activeLoads = this.activeLocalLoads + this.activeOnlineLoads;
              if (this.app && this.app._wakeRender) this.app._wakeRender(250);
            });
          }
        }
      }

      this._runLruEviction();

      if (visibilityChanged && this.app && this.app._wakeRender) {
        this.app._wakeRender(200);
      }

      if (this.isTilesetSelected && this.activeTileset) {
        const statsEl = document.getElementById('t3d-val-stats');
        if (statsEl) {
          const ts = this.activeTileset;
          const s = ts.stats;
          const missingNote = (ts.format === '3mx' && s.missingRootTiles > 0)
            ? ` · ${s.totalRootTiles - s.missingRootTiles}/${s.totalRootTiles} tiles`
            : '';
          statsEl.textContent = `${s.visibleTiles} vis / ${s.loadedTiles} cached (${(s.triangles || 0).toLocaleString()} tris)${missingNote}`;
        }
      }

      if (this.app && this.app.onlineTiles3dController && (visibilityChanged || (this.frameCounter % 15 === 0))) {
        this.app.onlineTiles3dController.scheduleAttributionUpdate();
      }
    }

    _isNodeWithinOnlineBounds(tileset, worldSphere) {
      if (!tileset || !tileset.isOnline || !worldSphere) return true;
      const anchor = tileset.anchorWorldPos || tileset.rootGroup.position;
      const aoiRadius = tileset.aoiRadiusM || 1000;
      if (worldSphere.center.distanceTo(anchor) - worldSphere.radius > aoiRadius) {
        return false;
      }

      if (worldSphere.radius < 50000) {
        const r = worldSphere.radius;
        let e, n;
        if (tileset.placementMode === 'svy21') {
          e = worldSphere.center.x;
          n = -worldSphere.center.z;
        } else {
          const svy0 = tileset.anchorSvy21;
          if (!svy0) return false;
          e = svy0.easting + (worldSphere.center.x - anchor.x);
          n = svy0.northing - (worldSphere.center.z - anchor.z);
        }
        if (e + r < 1000.0 || e - r > 65000.0 || n + r < 15000.0 || n - r > 60000.0) {
          return false;
        }
      }
      return true;
    }

    _enqueueTileLoad(tileset, node, priority) {
      if (!node || node.state !== 'unloaded') return;
      const isJson = Boolean(
        tileset &&
        tileset.format !== '3mx' &&
        node.contentUris &&
        node.contentUris.length === 1 &&
        isJsonTilesetUri(node.contentUris[0])
      );
      this.loadQueue.push({
        tileset,
        node,
        priority: priority || 1,
        isJson
      });
    }

    _isSubtreeReadyForReplace(tileset, node, parentSphere, priority) {
      if (!node) return true;
      const nodeSphere = node.localSphere
        ? node.localSphere.clone().applyMatrix4(tileset.rootGroup.matrixWorld)
        : parentSphere;
      if (!this._tmpFrustum.intersectsSphere(nodeSphere) || !this._isNodeWithinOnlineBounds(tileset, nodeSphere)) {
        this._setSubtreeVisible(node, false);
        return true;
      }
      if (node.state === 'loaded') return true;
      if (node.state === 'unloaded') {
        this._enqueueTileLoad(tileset, node, priority);
        return false;
      }
      if (node.state === 'loading') return false;
      if (node.state === 'missing' || node.state === 'error') return true;
      if (node.state === 'empty') {
        node.lastUsedFrame = this.frameCounter;
        if (!node.children || node.children.length === 0) {
          return !(node.is3mxContainer || node._isSubTilesetWrapper);
        }
        // Check all visible descendants recursively so sub-tileset JSONs and empty grouping nodes do not prematurely hide parent geometry
        let allDescReady = true;
        for (const gc of node.children) {
          if (!this._isSubtreeReadyForReplace(tileset, gc, nodeSphere, priority)) {
            allDescReady = false;
          }
        }
        return allDescReady;
      }
      return true;
    }

    _traverseNode(tileset, node, sseDenom, viewportHeight, isOrtho) {
      let changed = false;

      // Transform node local sphere into current world space
      const sphere = this._tmpSphere;
      if (node.localSphere) {
        sphere.copy(node.localSphere).applyMatrix4(tileset.rootGroup.matrixWorld);
      } else {
        sphere.set(tileset.rootGroup.position, 100);
      }

      if (!this._tmpFrustum.intersectsSphere(sphere) || !this._isNodeWithinOnlineBounds(tileset, sphere)) {
        if (this._setSubtreeVisible(node, false)) changed = true;
        return changed;
      }

      let sse = 0;
      let wantsRefine = false;

      if (tileset.format === '3mx') {
        const dist3mx = isOrtho
          ? 1.0
          : Math.max(sphere.radius * 0.25, this._tmpCamPos.distanceTo(sphere.center) - sphere.radius * 0.5);
        if (node.is3mxContainer) {
          wantsRefine = Boolean(node.children && node.children.length > 0);
        } else if (node.children && node.children.length > 0) {
          const diam = isOrtho
            ? ((2.0 * sphere.radius * viewportHeight) / sseDenom)
            : ((2.0 * sphere.radius * viewportHeight) / (dist3mx * sseDenom));
          sse = diam;
          if ((node.maxScreenDiameter || 0) <= 0) {
            wantsRefine = true;
          } else {
            const baseThresh = node.maxScreenDiameter * ((tileset.maxSSE || 16) / 16.0);
            const effectiveThresh = node._wasRefined ? baseThresh * 0.80 : baseThresh;
            wantsRefine = diam > effectiveThresh;
          }
        }
      } else {
        const dist = isOrtho ? 1.0 : Math.max(0.05, this._tmpCamPos.distanceTo(sphere.center) - sphere.radius);
        sse = isOrtho
          ? (node.geometricError * viewportHeight) / sseDenom
          : (node.geometricError * viewportHeight) / (dist * sseDenom);
        const baseSSE = tileset.maxSSE || 16;
        const effectiveSSE = node._wasRefined ? baseSSE * 0.80 : baseSSE;
        wantsRefine = Boolean(
          node.children &&
          node.children.length > 0 &&
          (node._isSubTilesetWrapper || node.state === 'empty' || sse > effectiveSSE)
        );
      }

      if (wantsRefine) {
        if (node.is3mxContainer || node._isSubTilesetWrapper) {
          node.lastUsedFrame = this.frameCounter;
        }
        if (node.refine === 'ADD' || node.state === 'empty') {
          node._wasRefined = true;
          if (node.state !== 'empty' && this._showNodeSelf(tileset, node, sse)) changed = true;
          for (const ch of node.children) {
            if (this._traverseNode(tileset, ch, sseDenom, viewportHeight, isOrtho)) changed = true;
          }
        } else {
          // REPLACE refinement: keep parent visible until all in-frustum & in-bounds descendant meshes are ready
          let allVisibleChildrenReady = true;
          for (const ch of node.children) {
            if (!this._isSubtreeReadyForReplace(tileset, ch, sphere, sse + 10)) {
              allVisibleChildrenReady = false;
            }
          }

          if (allVisibleChildrenReady) {
            node._wasRefined = true;
            if (this._setNodeVisible(node, false)) changed = true;
            for (const ch of node.children) {
              ch.lastUsedFrame = this.frameCounter;
              if (this._traverseNode(tileset, ch, sseDenom, viewportHeight, isOrtho)) changed = true;
            }
          } else {
            // Hold parent while visible children (including sub-tilesets & empty containers) finish streaming
            if (this._showNodeSelf(tileset, node, sse + 50)) changed = true;
            for (const ch of node.children) {
              if (this._setSubtreeVisible(ch, false)) changed = true;
            }
          }
        }
      } else {
        if (node.state === 'loaded' && node.group) {
          node._wasRefined = false;
          if (this._showNodeSelf(tileset, node, sse)) changed = true;
          for (const ch of node.children) {
            if (this._setSubtreeVisible(ch, false)) changed = true;
          }
        } else if (node.children && node.children.length > 0 && this._isSubtreeAnyVisible(node)) {
          // If coarsening back to an unloaded parent (e.g. after LRU eviction), hold visible children until parent reloads
          if (node.state === 'unloaded') {
            this._enqueueTileLoad(tileset, node, (sse || 1) + 60);
          }
          for (const ch of node.children) {
            if (this._traverseNode(tileset, ch, sseDenom, viewportHeight, isOrtho)) changed = true;
          }
        } else {
          node._wasRefined = false;
          if (this._showNodeSelf(tileset, node, sse)) changed = true;
          for (const ch of node.children) {
            if (this._setSubtreeVisible(ch, false)) changed = true;
          }
        }
      }

      return changed;
    }

    _showNodeSelf(tileset, node, priority) {
      node.lastUsedFrame = this.frameCounter;
      if (node.state === 'unloaded') {
        this._enqueueTileLoad(tileset, node, priority || 1);
        return false;
      }
      if (node.state === 'loaded' && node.group) {
        tileset.stats.visibleTiles++;
        return this._setNodeVisible(node, true);
      }
      return false;
    }

    _setNodeVisible(node, vis) {
      if (!node || !node.group) {
        if (node) node.visible = false;
        return false;
      }
      const changed = node.group.visible !== vis;
      node.group.visible = vis;
      node.visible = vis;
      if (vis) {
        node.lastUsedFrame = this.frameCounter;
        if (node.ownerFileNode) node.ownerFileNode.lastUsedFrame = this.frameCounter;
      }
      return changed;
    }

    _setSubtreeVisible(node, vis) {
      if (!node) return false;
      let changed = this._setNodeVisible(node, vis);
      if (node.children) {
        for (const ch of node.children) {
          if (this._setSubtreeVisible(ch, vis)) changed = true;
        }
      }
      return changed;
    }

    _isSubtreeAnyVisible(node) {
      if (!node) return false;
      if (node.visible) return true;
      if (node.children) {
        for (const ch of node.children) {
          if (this._isSubtreeAnyVisible(ch)) return true;
        }
      }
      return false;
    }

    _disposeSubtreeResources(tileset, node) {
      if (!node) return;
      node._loadGen = (node._loadGen || 0) + 1;
      if (node.children) {
        for (const ch of node.children) {
          this._disposeSubtreeResources(tileset, ch);
        }
      }
      if (node.group) {
        if (node.group.parent) node.group.parent.remove(node.group);
        disposeObject3D(node.group);
        node.group = null;
        tileset.stats.loadedTiles = Math.max(0, tileset.stats.loadedTiles - 1);
        tileset.stats.triangles = Math.max(0, tileset.stats.triangles - (node.triangles || 0));
      }
      node.subNodes = null;
      if (tileset && tileset.format === '3mx') {
        node.children = [];
      }
      node._wasRefined = false;
      node.visible = false;
      for (const entry of Array.from(this.loadedTileSet)) {
        if (entry.node === node) {
          this.loadedTileSet.delete(entry);
        }
      }
      if (node.is3mxSubNode) {
        node.state = 'empty';
      } else {
        node.is3mxContainer = false;
        if (node.contentUris && node.contentUris.length > 0) {
          if (tileset && tileset.format === '3mx') {
            node.is3mxFileNode = true;
            node.refine = 'REPLACE';
          } else {
            node.is3mxFileNode = false;
          }
          node.state = 'unloaded';
        } else {
          node.state = 'empty';
        }
      }
    }

    _runLruEviction() {
      if (this.loadedTileSet.size === 0) return;
      const byTileset = new Map();
      for (const entry of this.loadedTileSet) {
        if (!entry || !entry.tileset || !entry.node) continue;
        let list = byTileset.get(entry.tileset);
        if (!list) {
          list = [];
          byTileset.set(entry.tileset, list);
        }
        list.push(entry);
      }

      for (const [tileset, entries] of byTileset.entries()) {
        const budget = (tileset && tileset.maxCacheTiles) || this.maxCacheTiles || 360;
        if (entries.length <= budget) continue;
        const graceFrames = (tileset && tileset.isOnline) ? 600 : 180;
        const candidates = [];

        for (const entry of entries) {
          const { node } = entry;
          // Protect coarse anchor tiles so zooming out or panning back does not re-download over network/disk
          if (tileset.format === '3mx') {
            if ((node.depth || 0) <= 3) continue;
          } else if (Number.isFinite(tileset.minLoadedDepth) && (node.depth || 0) <= tileset.minLoadedDepth + 2) {
            continue;
          }
          if (this._isSubtreeAnyVisible(node)) {
            continue;
          }
          if (node.parent && node.parent._wasRefined && !node.parent.visible) {
            continue;
          }
          if (node.lastUsedFrame < this.frameCounter - graceFrames) {
            candidates.push(entry);
          }
        }
        candidates.sort((a, b) => a.node.lastUsedFrame - b.node.lastUsedFrame);

        const countTilesetLoaded = () => {
          let n = 0;
          for (const e of this.loadedTileSet) {
            if (e.tileset === tileset) n++;
          }
          return n;
        };

        while (countTilesetLoaded() > budget && candidates.length > 0) {
          const victim = candidates.shift();
          if (!this.loadedTileSet.has(victim)) continue;
          this._disposeSubtreeResources(tileset, victim.node);
        }
      }
    }

    // --- Material, Clipping & Visibility ---
    _getTilesetTransparentRenderOrder(tileset) {
      const idx = Math.max(0, this.tilesets.indexOf(tileset));
      if (tileset && tileset.isOnline) {
        return Math.min(-11, -20 + idx);
      }
      return Math.min(-1, -10 + idx);
    }

    _applyMaterialSettingsToMesh(mesh, tileset) {
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      const opacity = tileset.opacity !== undefined ? tileset.opacity : 1.0;
      const isTranslucent = opacity < 0.999;

      let anyTransparent = false;
      for (const mat of mats) {
        if (!mat) continue;
        if (mat.userData._origTransparent === undefined) {
          mat.userData._origTransparent = Boolean(mat.transparent);
          mat.userData._origOpacity = mat.opacity !== undefined ? mat.opacity : 1.0;
          mat.userData._origDepthWrite = mat.depthWrite !== undefined ? Boolean(mat.depthWrite) : true;
        }
        const effectiveOpacity = mat.userData._origOpacity * opacity;
        const shouldBeTransparent = mat.userData._origTransparent || isTranslucent;
        mat.opacity = effectiveOpacity;
        mat.transparent = shouldBeTransparent;
        mat.depthWrite = isTranslucent ? false : mat.userData._origDepthWrite;
        mat.clippingPlanes = this.activeClippingPlanes;
        mat.clipShadows = true;
        mat.needsUpdate = true;
        if (shouldBeTransparent) anyTransparent = true;
      }

      if (mesh) {
        mesh.renderOrder = anyTransparent ? this._getTilesetTransparentRenderOrder(tileset) : 0;
      }
    }

    updateClipping(planes) {
      this.activeClippingPlanes = Array.isArray(planes) ? planes : [];
      for (const ts of this.tilesets) {
        ts.rootGroup.traverse((obj) => {
          if (obj.isMesh) {
            const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
            for (const m of mats) {
              if (!m) continue;
              m.clippingPlanes = this.activeClippingPlanes;
              m.clipShadows = true;
              m.needsUpdate = true;
            }
          }
        });
      }
      if (this.app && this.app._wakeRender) {
        this.app._wakeRender(150);
      }
    }

    applyOpacity(tileset) {
      if (!tileset || !tileset.rootGroup) return;
      tileset.rootGroup.traverse((obj) => {
        if (obj.isMesh) this._applyMaterialSettingsToMesh(obj, tileset);
      });
      if (this.app && this.app._wakeRender) this.app._wakeRender(150);
    }

    setTilesetVisibility(tileset, visible) {
      if (!tileset) return;
      tileset.visible = Boolean(visible);
      tileset.rootGroup.visible = tileset.visible;
      if (this.app && typeof this.app.updateClippingBounds === 'function') {
        this.app.updateClippingBounds(true);
      }
      if (this.app && this.app.onlineTiles3dController) {
        this.app.onlineTiles3dController.updateAttributionBar();
      }
      if (this.app && this.app._wakeRender) this.app._wakeRender(200);
    }

    getVisibleAttributions() {
      let hasOnline = false;
      let hasGoogle = false;
      const items = new Set();

      const stripHtml = (html) => {
        if (!html) return '';
        const div = document.createElement('div');
        div.innerHTML = String(html);
        return (div.textContent || div.innerText || '').trim();
      };

      const collectCopyrights = (node) => {
        if (!node) return;
        if (node.visible && Array.isArray(node.copyrights)) {
          for (const cp of node.copyrights) {
            if (cp) items.add(cp);
          }
        }
        if (node.children) {
          for (const ch of node.children) collectCopyrights(ch);
        }
      };

      for (const ts of this.tilesets) {
        if (!ts || !ts.isOnline || ts.visible === false) continue;
        hasOnline = true;
        if (ts.onlineSource === 'google') hasGoogle = true;
        if (Array.isArray(ts.attributions)) {
          for (const a of ts.attributions) {
            const txt = typeof a === 'string' ? a : stripHtml(a && (a.html || a.text));
            if (txt) items.add(txt);
          }
        }
        collectCopyrights(ts.rootNode);
      }

      return { hasOnline, hasGoogle, items: Array.from(items) };
    }

    // --- Bounding Box, Camera Framing & Raycast ---
    getWorldBoundingBox(tileset) {
      if (!tileset) return null;
      const box = new THREE.Box3();
      tileset.rootGroup.updateMatrixWorld(true);
      box.setFromObject(tileset.rootGroup);
      if (!box.isEmpty()) return box;

      // Fallback from root localSphere before first geometry arrives
      if (tileset.rootNode && tileset.rootNode.localSphere) {
        const s = tileset.rootNode.localSphere.clone().applyMatrix4(tileset.rootGroup.matrixWorld);
        box.setFromCenterAndSize(s.center, new THREE.Vector3(s.radius * 2, s.radius * 2, s.radius * 2));
      }
      return box;
    }

    fitTilesetView(tileset = this.activeTileset, immediate = false) {
      const app = this.app;
      if (!tileset || !app || !app.camera) return;
      const box = this.getWorldBoundingBox(tileset);
      if (!box || box.isEmpty()) return;

      const center = box.getCenter(new THREE.Vector3());
      const size = box.getSize(new THREE.Vector3());
      const radius = Math.max(size.length() * 0.5, 5.0);

      if (app.grid) {
        app.grid.position.set(center.x, box.min.y - 0.05, center.z);
      }

      // Expand camera far plane cleanly for city-scale photogrammetry
      const neededFar = Math.max(app.camera.far || 5000, radius * 25, 15000);
      if (typeof app.setFarClip === 'function') {
        app.setFarClip(neededFar, true);
      } else {
        app.camera.far = neededFar;
        app.camera.near = Math.max(0.1, Math.min(app.camera.near || 0.2, radius * 0.0005));
        app.camera.updateProjectionMatrix();
      }

      const dist = radius * 2.1;
      const dir = new THREE.Vector3(0.65, 0.58, 0.72).normalize();
      const targetPos = center.clone().addScaledVector(dir, dist);

      if (app.controls && app.controls.target) app.controls.target.copy(center);
      if (app.pivotPoint) app.pivotPoint.copy(center);

      if (immediate || typeof app.tweenCamera !== 'function') {
        app.camera.position.copy(targetPos);
        app.camera.lookAt(center);
        app.camera.updateMatrixWorld(true);
        app.camera.matrixWorldInverse.copy(app.camera.matrixWorld).invert();
        if (app.controls && typeof app.controls.update === 'function') app.controls.update();
        if (app.compass3d) app.compass3d.update();
      } else {
        app.tweenCamera(targetPos, center, 650);
      }

      if (app._wakeRender) app._wakeRender(1500);
    }

    raycast(raycaster) {
      if (!raycaster || !this.tilesets.length) return null;
      const meshes = [];
      for (const ts of this.tilesets) {
        if (!ts.visible || !ts.rootGroup.visible) continue;
        ts.rootGroup.traverse((obj) => {
          if (obj.isMesh && obj.visible) {
            let cur = obj.parent;
            let parentVis = true;
            while (cur && cur !== ts.rootGroup) {
              if (!cur.visible) { parentVis = false; break; }
              cur = cur.parent;
            }
            if (parentVis) meshes.push(obj);
          }
        });
      }
      if (meshes.length === 0) return null;

      const intersects = raycaster.intersectObjects(meshes, false);
      if (!intersects.length) return null;

      const planes = this.activeClippingPlanes || [];
      for (const hit of intersects) {
        let clipped = false;
        for (let p = 0; p < planes.length; p++) {
          if (planes[p].distanceToPoint(hit.point) < -1e-4) {
            clipped = true;
            break;
          }
        }
        if (clipped) continue;

        let worldNormal = new THREE.Vector3(0, 1, 0);
        if (hit.face && hit.face.normal) {
          worldNormal.copy(hit.face.normal).transformDirection(hit.object.matrixWorld).normalize();
        }
        const tileset = this.tilesets.find((t) => t.id === (hit.object.userData && hit.object.userData.tilesetId)) || this.activeTileset;
        return {
          point: hit.point.clone(),
          normal: worldNormal,
          distance: hit.distance,
          object: hit.object,
          tileset
        };
      }
      return null;
    }

    // --- Selection, Removal & Inspector ---
    selectTileset(tileset) {
      if (!tileset) return;
      this.activeTileset = tileset;
      this.isTilesetSelected = true;

      if (this.app && this.app.pointCloudManager) {
        this.app.pointCloudManager.isPointCloudSelected = false;
      }
      if (this.app && typeof this.app.clearSelection === 'function') {
        this.app.clearSelection(true);
      }

      this.renderInspectorCard();

      const rsb = document.getElementById('right-sidebar');
      if (rsb) {
        rsb.classList.remove('hidden');
        if (rsb.classList.contains('collapsed') && typeof this.app.toggleInspectorCollapse === 'function') {
          this.app.autoCollapsedRight = false;
          this.app.toggleInspectorCollapse(true);
        }
      }

      if (this.app && typeof this.app.syncTreeSelection === 'function') {
        this.app.syncTreeSelection();
      }
    }

    removeTileset(tileset) {
      const idx = this.tilesets.indexOf(tileset);
      if (idx < 0) return;

      if (tileset.provider && typeof tileset.provider.abortAll === 'function') {
        try { tileset.provider.abortAll(); } catch (e) {}
      }
      for (const entry of Array.from(this.loadedTileSet)) {
        if (entry.tileset === tileset) {
          this.loadedTileSet.delete(entry);
        }
      }
      if (tileset.rootGroup) {
        if (tileset.rootGroup.parent) tileset.rootGroup.parent.remove(tileset.rootGroup);
        disposeObject3D(tileset.rootGroup);
      }
      this.tilesets.splice(idx, 1);
      for (const remTs of this.tilesets) {
        if (remTs && remTs.opacity < 0.999) this.applyOpacity(remTs);
      }

      if (this.activeTileset === tileset) {
        this.activeTileset = this.tilesets[0] || null;
        if (!this.activeTileset) this.isTilesetSelected = false;
      }

      const card = document.getElementById('tiles3d-inspector-card');
      if (card && !this.isTilesetSelected) card.remove();

      if (this.app && typeof this.app.updateClippingBounds === 'function') this.app.updateClippingBounds(true);
      if (this.app && typeof this.app.buildHierarchyTree === 'function') this.app.buildHierarchyTree();
      if (this.app && typeof this.app.updateStats === 'function') this.app.updateStats();
      if (this.app && typeof this.app.updateModelSubtitle === 'function') this.app.updateModelSubtitle();
      if (this.app && this.app.onlineTiles3dController) this.app.onlineTiles3dController.updateAttributionBar();
      if (this.app && typeof this.app.checkEmptySceneState === 'function') this.app.checkEmptySceneState();
      if (this.app && this.app._wakeRender) this.app._wakeRender(200);
    }

    clearTilesets() {
      for (const ts of this.tilesets) {
        if (ts.provider && typeof ts.provider.abortAll === 'function') {
          try { ts.provider.abortAll(); } catch (e) {}
        }
        if (ts.rootGroup) {
          if (ts.rootGroup.parent) ts.rootGroup.parent.remove(ts.rootGroup);
          disposeObject3D(ts.rootGroup);
        }
      }
      this.tilesets = [];
      this.activeTileset = null;
      this.isTilesetSelected = false;
      this.loadQueue.length = 0;
      this.loadedTileSet.clear();
      const card = document.getElementById('tiles3d-inspector-card');
      if (card) card.remove();
      if (this.app && this.app.onlineTiles3dController) this.app.onlineTiles3dController.updateAttributionBar();
    }

    renderInspectorCard() {
      const inspectorContainer = document.getElementById('inspector-content') || document.getElementById('sidebar-right');
      if (!inspectorContainer) return;
      const ts = this.activeTileset;
      if (!ts) return;

      if (this.isTilesetSelected) {
        Array.from(inspectorContainer.children).forEach((ch) => {
          if (ch.id !== 'tiles3d-inspector-card') ch.remove();
        });
      }

      let card = document.getElementById('tiles3d-inspector-card');
      if (!card) {
        card = document.createElement('div');
        card.id = 'tiles3d-inspector-card';
        card.className = 'inspector-card tiles3d-card';
        inspectorContainer.appendChild(card);
      }
      card.style.display = 'block';

      const isZh = (global.I18N ? global.I18N.currentLang : 'en') === 'zh';
      const is3mx = ts.format === '3mx';
      const geo = ts.anchorGeodetic;
      const svy = ts.anchorSvy21;
      const sg = ts.sgeoid09 || { inSingapore: false, gm: null };

      const latLonText = geo
        ? `${geo.latDeg.toFixed(6)}°, ${geo.lonDeg.toFixed(6)}° (${is3mx ? 'RL' : 'h'} ${geo.heightM.toFixed(2)}m)`
        : '-';
      const svyText = svy
        ? `E ${svy.easting.toFixed(2)}m, N ${svy.northing.toFixed(2)}m`
        : (isZh ? '不在新加坡 SVY21 域内' : 'Outside SVY21 domain');

      const shdNote = (is3mx && ts.isShdHeight)
        ? `<div style="font-size:10px;color:var(--text-muted);margin-top:2px;">${isZh ? '注：3MX 声明已含 SHD 高程基准' : 'Note: 3MX already declares SHD datum'}</div>`
        : '';

      const sgeoidControlHtml = sg.inSingapore
        ? `
          <div class="tiles3d-geoid-row">
            <div>
              <div style="font-size:11.5px;font-weight:600;color:var(--text-primary);">
                ${isZh ? 'SGeoid09 水准面修正' : 'SGeoid09 Height Correction'}
              </div>
              <div style="font-size:10.5px;color:var(--text-muted);font-family:var(--font-mono);">
                GM = -${sg.gm.toFixed(3)} m (H<sub>SHD</sub> = h - GM)
              </div>
              ${shdNote}
            </div>
            <label class="toggle-switch">
              <input type="checkbox" id="t3d-sgeoid09-chk" ${ts.sgeoid09Enabled ? 'checked' : ''}>
              <span class="slider-switch"></span>
            </label>
          </div>
        `
        : `
          <div class="tiles3d-geoid-row tiles3d-geoid-disabled">
            <span style="font-size:11px;color:var(--text-muted);">
              ${isZh ? 'SGeoid09：坐标在新加坡域外（已禁用）' : 'SGeoid09: Outside Singapore bounds (Disabled)'}
            </span>
          </div>
        `;

      const upAxisSwitchHtml = is3mx
        ? `
          <div class="tiles3d-control-block">
            <div class="tiles3d-label">${isZh ? '垂直坐标轴 (Up Axis)' : 'Vertical Up-Axis'}</div>
            <div class="segmented-control" style="width:100%;">
              <button type="button" id="t3d-up-z" class="segment-btn ${ts.upAxis !== 'Y' ? 'active' : ''}" style="flex:1;">
                Z-Up (${isZh ? '默认' : 'Default'})
              </button>
              <button type="button" id="t3d-up-y" class="segment-btn ${ts.upAxis === 'Y' ? 'active' : ''}" style="flex:1;">
                Y-Up
              </button>
            </div>
          </div>
        `
        : '';

      const coordSwitchHtml = ts.availablePlacementModes.includes('svy21')
        ? `
          <div class="tiles3d-control-block">
            <div class="tiles3d-label">${isZh ? '空间基准对齐模式' : 'Coordinate Alignment Mode'}</div>
            <div class="segmented-control" style="width:100%;">
              <button type="button" id="t3d-mode-enu" class="segment-btn ${ts.placementMode === 'local_enu' ? 'active' : ''}" style="flex:1;">
                ${is3mx ? (isZh ? '本地原点 [0,0]' : 'Local Origin [0,0]') : (isZh ? 'Local ENU 原点' : 'Local ENU [0,0]')}
              </button>
              <button type="button" id="t3d-mode-svy21" class="segment-btn ${ts.placementMode === 'svy21' ? 'active' : ''}" style="flex:1;">
                ${is3mx ? (isZh ? 'SVY21 SRSOrigin' : 'SVY21 SRSOrigin') : (isZh ? 'SVY21 大坐标' : 'SVY21 Survey')}
              </button>
            </div>
          </div>
        `
        : '';

      const missingNote = (is3mx && ts.stats.missingRootTiles > 0)
        ? ` · ${ts.stats.totalRootTiles - ts.stats.missingRootTiles}/${ts.stats.totalRootTiles} tiles`
        : '';

      const onlineBadge = ts.isOnline
        ? (ts.onlineSource === 'google' ? 'Google 3D' : `Cesium #${ts.cesiumAssetId || ''}`)
        : (is3mx ? `3MX v${ts.version}` : `v${ts.version}`);

      const aoiRadiusHtml = ts.isOnline
        ? `
          <div class="tiles3d-control-block">
            <div class="tiles3d-label">${isZh ? '加载范围半径 (AOI)' : 'AOI Streaming Radius'}</div>
            <div class="segmented-control" id="t3d-aoi-group" style="width:100%;">
              ${[500, 1000, 2000, 3000].map((r) => `
                <button type="button" class="segment-btn ${ts.aoiRadiusM === r ? 'active' : ''}" data-aoi="${r}" style="flex:1;">
                  ${r >= 1000 ? `${r / 1000} km` : `${r} m`}
                </button>
              `).join('')}
            </div>
          </div>
        `
        : '';

      const cacheBudget = ts.maxCacheTiles || this.maxCacheTiles || 360;
      const cacheSliderHtml = (is3mx || ts.isOnline)
        ? `
          <div class="tiles3d-control-block">
            <div style="display:flex;justify-content:space-between;font-size:11.5px;margin-bottom:4px;">
              <span>${isZh ? '瓦片缓存上限 (Cache)' : 'Tile Cache Budget'}</span>
              <span id="t3d-val-cache" class="tiles3d-mono" style="color:var(--accent);font-weight:700;">${cacheBudget}</span>
            </div>
            <input type="range" id="t3d-slider-cache" class="tiles3d-range" min="100" max="600" step="20" value="${cacheBudget}">
          </div>
        `
        : '';

      card.innerHTML = `
        <div class="inspector-card-header" style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px;">
          <div style="display:flex;align-items:center;gap:6px;">
            <span style="font-size:15px;">🗺️</span>
            <span style="font-weight:700;font-size:13px;color:var(--accent);text-transform:uppercase;letter-spacing:0.5px;">
              ${is3mx ? (isZh ? '3MX 实景模型' : '3MX Mesh Pyramid') : (isZh ? '3D Tiles 实景模型' : '3D Tiles Properties')}
            </span>
          </div>
          <span class="tiles3d-badge">${onlineBadge}</span>
        </div>

        <div style="font-size:12px;font-weight:600;color:var(--text-bright);margin-bottom:10px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;" title="${ts.name}">
          📄 ${ts.name}
        </div>

        <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:12px;">
          <button type="button" id="btn-t3d-zoom-fit" style="padding:6px 8px;font-size:11.5px;font-weight:700;background:var(--accent);color:#000;border:none;border-radius:6px;cursor:pointer;">
            🎯 ${isZh ? '聚焦定位' : 'Zoom to Fit'}
          </button>
          <button type="button" id="btn-t3d-reset-offset" class="small-btn" style="padding:6px 8px;font-size:11.5px;font-weight:600;">
            ↺ ${isZh ? '重置微调' : 'Reset Offset'}
          </button>
        </div>

        <div class="tiles3d-coord-grid">
          <div class="tiles3d-coord-row">
            <span class="tiles3d-muted">WGS84:</span>
            <span class="tiles3d-mono">${latLonText}</span>
          </div>
          <div class="tiles3d-coord-row">
            <span class="tiles3d-muted">SVY21:</span>
            <span class="tiles3d-mono">${svyText}</span>
          </div>
          <div class="tiles3d-coord-row">
            <span class="tiles3d-muted">${isZh ? '瓦片统计' : 'Tiles'}:</span>
            <span id="t3d-val-stats" class="tiles3d-mono">${ts.stats.visibleTiles} vis / ${ts.stats.loadedTiles} cached (${(ts.stats.triangles || 0).toLocaleString()} tris)${missingNote}</span>
          </div>
        </div>

        ${upAxisSwitchHtml}
        ${aoiRadiusHtml}
        ${coordSwitchHtml}
        ${sgeoidControlHtml}

        <div class="tiles3d-control-block">
          <div style="display:flex;justify-content:space-between;font-size:11.5px;margin-bottom:4px;">
            <span>${isZh ? 'LOD 精细度 (Max SSE)' : 'LOD Quality (Max SSE)'}</span>
            <span id="t3d-val-sse" class="tiles3d-mono" style="color:var(--accent);font-weight:700;">${ts.maxSSE} px</span>
          </div>
          <input type="range" id="t3d-slider-sse" class="tiles3d-range" min="2" max="32" step="1" value="${ts.maxSSE}">
        </div>

        ${cacheSliderHtml}

        <div class="tiles3d-control-block">
          <div style="display:flex;justify-content:space-between;font-size:11.5px;margin-bottom:4px;">
            <span>${isZh ? '模型不透明度 (Opacity)' : 'Opacity'}</span>
            <span id="t3d-val-opacity" class="tiles3d-mono" style="color:var(--accent);font-weight:700;">${Math.round(ts.opacity * 100)}%</span>
          </div>
          <input type="range" id="t3d-slider-opacity" class="tiles3d-range" min="0.1" max="1.0" step="0.05" value="${ts.opacity}">
        </div>

        <div class="tiles3d-control-block">
          <div class="tiles3d-label">${isZh ? '坐标校准微调 (m / °)' : 'Alignment Fine-Tuning (m / °)'}</div>
          <div class="tiles3d-offset-grid">
            <label>ΔX (E)<input type="number" step="0.1" id="t3d-off-x" value="${ts.userOffset.x.toFixed(2)}"></label>
            <label>ΔY (N)<input type="number" step="0.1" id="t3d-off-n" value="${(-ts.userOffset.z).toFixed(2)}"></label>
            <label>ΔRL (Z)<input type="number" step="0.1" id="t3d-off-y" value="${ts.userOffset.y.toFixed(2)}"></label>
            <label>${isZh ? '航向' : 'Hdg'}°<input type="number" step="0.5" id="t3d-off-hdg" value="${ts.headingDeg.toFixed(1)}"></label>
          </div>
        </div>
      `;

      // Bind Controls
      const btnUpZ = card.querySelector('#t3d-up-z');
      const btnUpY = card.querySelector('#t3d-up-y');
      const setUpAxis = (axis) => {
        if (ts.upAxis === axis) return;
        ts.upAxis = axis;
        this._rebuildRebasedFrame(ts);
        if (this.app.updateClippingBounds) this.app.updateClippingBounds(true);
        if (this.app.updateModelSubtitle) this.app.updateModelSubtitle();
        this.fitTilesetView(ts, true);
        this.renderInspectorCard();
        if (this.app._wakeRender) this.app._wakeRender(250);
      };
      if (btnUpZ) btnUpZ.addEventListener('click', () => setUpAxis('Z'));
      if (btnUpY) btnUpY.addEventListener('click', () => setUpAxis('Y'));

      const sliderCache = card.querySelector('#t3d-slider-cache');
      const valCache = card.querySelector('#t3d-val-cache');
      if (sliderCache) {
        const curCache = ts.maxCacheTiles || this.maxCacheTiles || 360;
        sliderCache.addEventListener('input', (e) => {
          ts.maxCacheTiles = parseInt(e.target.value, 10) || 360;
          if (valCache) valCache.textContent = String(ts.maxCacheTiles);
          e.target.style.setProperty('--progress', `${((ts.maxCacheTiles - 100) / 500) * 100}%`);
          if (this.app._wakeRender) this.app._wakeRender(250);
        });
        sliderCache.style.setProperty('--progress', `${((curCache - 100) / 500) * 100}%`);
      }
      const btnZoom = card.querySelector('#btn-t3d-zoom-fit');
      if (btnZoom) btnZoom.addEventListener('click', () => this.fitTilesetView(ts, false));

      const btnReset = card.querySelector('#btn-t3d-reset-offset');
      if (btnReset) {
        btnReset.addEventListener('click', () => {
          ts.userOffset.set(0, 0, 0);
          ts.headingDeg = 0;
          this.applyRootTransform(ts);
          if (this.app.updateClippingBounds) this.app.updateClippingBounds(true);
          this.renderInspectorCard();
          if (this.app._wakeRender) this.app._wakeRender(200);
        });
      }

      const btnEnu = card.querySelector('#t3d-mode-enu');
      const btnSvy = card.querySelector('#t3d-mode-svy21');
      const setMode = (mode) => {
        if (ts.placementMode === mode) return;
        ts.placementMode = mode;
        this._rebuildRebasedFrame(ts);
        if (this.app.updateClippingBounds) this.app.updateClippingBounds(true);
        this.fitTilesetView(ts, true);
        this.renderInspectorCard();
      };
      if (btnEnu) btnEnu.addEventListener('click', () => setMode('local_enu'));
      if (btnSvy) btnSvy.addEventListener('click', () => setMode('svy21'));

      card.querySelectorAll('#t3d-aoi-group [data-aoi]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const r = parseInt(btn.getAttribute('data-aoi'), 10);
          if (!Number.isFinite(r) || ts.aoiRadiusM === r) return;
          ts.aoiRadiusM = r;
          this.renderInspectorCard();
          if (this.app._wakeRender) this.app._wakeRender(500);
        });
      });

      const chkGeoid = card.querySelector('#t3d-sgeoid09-chk');
      if (chkGeoid) {
        chkGeoid.addEventListener('change', (e) => {
          ts.sgeoid09Enabled = Boolean(e.target.checked);
          this.applyRootTransform(ts);
          if (this.app.updateClippingBounds) this.app.updateClippingBounds(true);
          if (this.app._wakeRender) this.app._wakeRender(250);
        });
      }

      const sliderSse = card.querySelector('#t3d-slider-sse');
      const valSse = card.querySelector('#t3d-val-sse');
      if (sliderSse) {
        sliderSse.addEventListener('input', (e) => {
          ts.maxSSE = parseInt(e.target.value, 10) || 16;
          if (valSse) valSse.textContent = `${ts.maxSSE} px`;
          e.target.style.setProperty('--progress', `${((ts.maxSSE - 2) / 30) * 100}%`);
          if (this.app._wakeRender) this.app._wakeRender(300);
        });
        sliderSse.style.setProperty('--progress', `${((ts.maxSSE - 2) / 30) * 100}%`);
      }

      const sliderOp = card.querySelector('#t3d-slider-opacity');
      const valOp = card.querySelector('#t3d-val-opacity');
      if (sliderOp) {
        sliderOp.addEventListener('input', (e) => {
          ts.opacity = parseFloat(e.target.value);
          if (valOp) valOp.textContent = `${Math.round(ts.opacity * 100)}%`;
          e.target.style.setProperty('--progress', `${((ts.opacity - 0.1) / 0.9) * 100}%`);
          this.applyOpacity(ts);
        });
        sliderOp.style.setProperty('--progress', `${((ts.opacity - 0.1) / 0.9) * 100}%`);
      }

      const offX = card.querySelector('#t3d-off-x');
      const offN = card.querySelector('#t3d-off-n');
      const offY = card.querySelector('#t3d-off-y');
      const offHdg = card.querySelector('#t3d-off-hdg');
      const syncOffsets = () => {
        ts.userOffset.x = parseFloat(offX && offX.value) || 0;
        ts.userOffset.z = -(parseFloat(offN && offN.value) || 0);
        ts.userOffset.y = parseFloat(offY && offY.value) || 0;
        ts.headingDeg = parseFloat(offHdg && offHdg.value) || 0;
        this.applyRootTransform(ts);
        if (this.app.updateClippingBounds) this.app.updateClippingBounds(true);
        if (this.app._wakeRender) this.app._wakeRender(200);
      };
      [offX, offN, offY, offHdg].forEach((inp) => {
        if (inp) inp.addEventListener('change', syncOffsets);
      });
    }

    // --- Incomplete Tileset Native Modal Dialog (Compliant with modern-web-guidance) ---
    showIncompleteTilesetDialog(isAppend = false, kind = 'tiles3d') {
      let dialog = document.getElementById('tiles3d-missing-dialog');
      const isZh = (global.I18N ? global.I18N.currentLang : 'en') === 'zh';
      const is3mx = kind === '3mx';

      if (!dialog) {
        dialog = document.createElement('dialog');
        dialog.id = 'tiles3d-missing-dialog';
        dialog.className = 'tiles3d-guidance-dialog';
        dialog.setAttribute('closedby', 'any');
        dialog.setAttribute('aria-labelledby', 'tiles3d-missing-title');
        document.body.appendChild(dialog);

        dialog.addEventListener('close', () => {
          dialog.returnValue = '';
        });

        if (!('closedBy' in HTMLDialogElement.prototype)) {
          const outside = (e) => {
            const r = dialog.getBoundingClientRect();
            return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
          };
          let pressedOutside = false;
          dialog.addEventListener('pointerdown', (e) => { pressedOutside = outside(e); });
          dialog.addEventListener('pointerup', (e) => {
            if (pressedOutside && outside(e)) dialog.close();
            pressedOutside = false;
          });
        }
      }

      dialog.innerHTML = `
        <div class="las-modal-card" style="width:100%;max-width:480px;">
          <div class="las-modal-header">
            <div style="display:flex;align-items:center;gap:10px;">
              <span style="font-size:22px;">🗺️</span>
              <div>
                <h1 id="tiles3d-missing-title" class="las-modal-title" style="margin:0;">
                  ${is3mx ? (isZh ? '需要完整的 3MX 文件夹' : 'Complete 3MX Folder Required') : (isZh ? '需要完整的 3D Tiles 文件夹' : 'Complete 3D Tiles Folder Required')}
                </h1>
                <div class="las-modal-subtitle">
                  ${isZh ? '仅检测到单个文件，缺少瓦片二进制目录' : 'Detected a single file without sibling tile assets'}
                </div>
              </div>
            </div>
            <form method="dialog">
              <button type="submit" class="las-modal-close" aria-label="Close">✕</button>
            </form>
          </div>
          <div class="las-modal-body">
            <div class="las-reason-box">
              <div class="las-reason-desc">
                ${is3mx
                  ? (isZh
                    ? '受浏览器安全沙箱限制，网页无法自动读取 <code>.3mx</code> 关联的 <code>Data/*.3mxb</code> 瓦片目录。请直接<strong>拖入整个 3MX 文件夹</strong>，或点击下方按钮选择目录。'
                    : 'Due to browser sandbox restrictions, a standalone viewer cannot read sibling <code>Data/*.3mxb</code> tile files from a single <code>.3mx</code> file. Please drop the entire <strong>3MX folder</strong> or select it below.')
                  : (isZh
                    ? '受浏览器安全沙箱限制，网页无法自动读取 <code>tileset.json</code> 同目录下的 <code>.b3dm / .glb / .cmpt</code> 子瓦片。请直接<strong>拖入整个 3D Tiles 文件夹</strong>，或点击下方按钮选择目录。'
                    : 'Due to browser sandbox restrictions, a standalone viewer cannot read sibling tile chunks (<code>.b3dm / .glb / .cmpt</code>) from a single selected file. Please drop the entire <strong>3D Tiles folder</strong> or select it below.')}
              </div>
            </div>
          </div>
          <div class="las-modal-footer" style="display:flex;gap:10px;">
            <button type="button" class="las-btn-download" id="btn-t3d-select-folder" style="flex:1.4;text-align:center;cursor:pointer;" autofocus>
              📁 ${is3mx ? (isZh ? '选择 3MX 文件夹...' : 'Select 3MX Folder...') : (isZh ? '选择 3D Tiles 文件夹...' : 'Select 3D Tiles Folder...')}
            </button>
            <form method="dialog" style="flex:1;display:flex;">
              <button type="submit" class="las-btn-dismiss" style="width:100%;text-align:center;cursor:pointer;">
                ${isZh ? '关闭' : 'Close'}
              </button>
            </form>
          </div>
        </div>
      `;

      const selectBtn = dialog.querySelector('#btn-t3d-select-folder');
      if (selectBtn) {
        selectBtn.addEventListener('click', () => {
          dialog.close('select-folder');
          if (this.app && typeof this.app.openFolderDialog === 'function') {
            this.app.openFolderDialog(Boolean(isAppend));
            return;
          }
          const folderInput = document.getElementById('folder-input');
          if (folderInput) {
            if (this.app) this.app._isAppendNextFile = Boolean(isAppend);
            folderInput.click();
          }
        });
      }

      if (!dialog.open) {
        dialog.showModal();
      }
    }
  }

  global.BIMTiles3DManager = BIMTiles3DManager;
})(typeof window !== 'undefined' ? window : globalThis);
