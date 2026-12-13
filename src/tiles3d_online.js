/**
 * Online 3D Tiles Providers & UI Controller (WWBIM Scope Exclusive)
 * Supports Google Maps Photorealistic 3D Tiles and Cesium ion 3D Tiles
 * constrained strictly to active Singapore SVY21 scene anchors.
 */
(function (global) {
  'use strict';

  const STORAGE_KEY = 'wwbim_online_tiles_keys_v1';

  const ONLINE_I18N = {
    en: {
      openOnlineTiles3d: "Online 3D Tiles (Cesium / Google)...",
      onlineTilesModalTitle: "Online 3D Tiles (Cesium / Google)",
      onlineTilesModalSub: "Overlay Google Earth or Cesium ion 3D Tiles onto active Singapore SVY21 scene",
      onlineTilesTabGoogle: "Google Earth 3D Tiles",
      onlineTilesTabCesium: "Cesium ion",
      onlineTilesSvyReady: "Ready: anchored at \"{source}\" (SVY21 E {e}, N {n}, SGeoid09 ON)",
      onlineTilesSvyMissing: "Singapore SVY21 model required: load a georeferenced IFC/model, SVY21 point cloud, or local 3MX/3D Tiles first.",
      onlineTilesGoogleKeyLabel: "Google Maps Platform API Key (Map Tiles API)",
      onlineTilesGoogleKeyHint: "Requires your own Google Cloud API Key with Map Tiles API enabled. Requests go directly to tile.googleapis.com.",
      onlineTilesCesiumTokenLabel: "Cesium ion Access Token",
      onlineTilesCesiumAssetLabel: "Cesium ion Asset ID",
      onlineTilesPresetsLabel: "Presets:",
      onlineTilesRadiusLabel: "Streaming Radius Around Active Model (Singapore SVY21 Guard)",
      onlineTilesRadiusHint: "Appends to current SVY21 anchor with SGeoid09 enabled; tiles outside radius or Singapore SVY21 bounds are culled.",
      onlineTilesRememberKeys: "Remember keys in this browser (localStorage)",
      onlineTilesClearKeys: "Clear Saved Keys",
      onlineTilesKeysCleared: "Saved API credentials cleared.",
      onlineTilesLoadBtn: "Overlay Online Tiles",
      onlineTilesLoadingBtn: "Loading...",
      onlineTilesInvalidKeyError: "{provider} authentication failed (HTTP {status}). Check API key/token permissions.",
      onlineTilesNotFoundError: "{provider} resource or Asset ID not found (HTTP 404).",
      onlineTilesQuotaError: "{provider} quota or rate limit exceeded (HTTP 429).",
      onlineTilesOutsideSgError: "This asset lies outside Singapore SVY21 bounds and was rejected.",
      onlineTilesNoSvySceneError: "Please load a Singapore SVY21 georeferenced model, point cloud, or 3MX before adding online tiles.",
      onlineTilesNot3dTilesError: "The selected Cesium ion asset is not a 3D Tiles dataset.",
      onlineTilesKeyRequiredError: "Please enter your Google Maps API Key.",
      onlineTilesCesiumInputError: "Please enter a valid Cesium ion Access Token and numeric Asset ID."
    },
    zh: {
      openOnlineTiles3d: "在线 3D Tiles (Cesium / Google)...",
      onlineTilesModalTitle: "在线 3D Tiles (Cesium / Google)",
      onlineTilesModalSub: "基于当前新加坡 SVY21 场景叠加 Google Earth 或 Cesium ion 实景瓦片",
      onlineTilesTabGoogle: "Google Earth 3D Tiles",
      onlineTilesTabCesium: "Cesium ion",
      onlineTilesSvyReady: "已就绪：以「{source}」为锚点 (SVY21 E {e}, N {n}，默认开启 SGeoid09)",
      onlineTilesSvyMissing: "需先加载新加坡 SVY21 地理参考的 BIM 模型、点云或本地 3MX/3D Tiles。",
      onlineTilesGoogleKeyLabel: "Google Maps Platform API Key（需开启 Map Tiles API）",
      onlineTilesGoogleKeyHint: "需使用您自己的 Google Cloud API 密钥，请求将直接发送至 tile.googleapis.com。",
      onlineTilesCesiumTokenLabel: "Cesium ion Access Token",
      onlineTilesCesiumAssetLabel: "Cesium ion Asset ID",
      onlineTilesPresetsLabel: "常用预设：",
      onlineTilesRadiusLabel: "围绕当前模型的流式加载半径（限定新加坡 SVY21 范围）",
      onlineTilesRadiusHint: "以追加方式叠加于当前 SVY21 锚点并默认开启 SGeoid09 修正；超出半径或新加坡范围的瓦片将自动剔除。",
      onlineTilesRememberKeys: "在此浏览器中记住密钥 (localStorage)",
      onlineTilesClearKeys: "清除已保存密钥",
      onlineTilesKeysCleared: "已清除本地保存的 API 密钥。",
      onlineTilesLoadBtn: "叠加加载在线瓦片",
      onlineTilesLoadingBtn: "加载中...",
      onlineTilesInvalidKeyError: "{provider} 鉴权失败 (HTTP {status})，请检查密钥与接口权限。",
      onlineTilesNotFoundError: "未找到 {provider} 资源或 Asset ID (HTTP 404)。",
      onlineTilesQuotaError: "{provider} 配额或请求频率超限 (HTTP 429)。",
      onlineTilesOutsideSgError: "该资产位于新加坡 SVY21 范围之外，已拒绝加载。",
      onlineTilesNoSvySceneError: "请先加载带有新加坡 SVY21 地理参考的模型、点云或本地 3MX。",
      onlineTilesNot3dTilesError: "所选 Cesium ion 资产不是 3D Tiles 数据集。",
      onlineTilesKeyRequiredError: "请输入 Google Maps API Key。",
      onlineTilesCesiumInputError: "请输入有效的 Cesium ion Access Token 及数字 Asset ID。"
    }
  };

  if (global.I18N && global.I18N.translations) {
    if (global.I18N.translations.en) Object.assign(global.I18N.translations.en, ONLINE_I18N.en);
    if (global.I18N.translations.zh) Object.assign(global.I18N.translations.zh, ONLINE_I18N.zh);
  }

  function t(key, vars, fallback) {
    if (global.I18N && typeof global.I18N.t === 'function') {
      const val = global.I18N.t(key, vars || {});
      if (val && val !== key) return val;
    }
    return fallback || key;
  }

  function formatHttpError(status, providerName) {
    const code = Number(status) || 0;
    if (code === 400 || code === 401 || code === 403) {
      return t('onlineTilesInvalidKeyError', { status: code, provider: providerName },
        `${providerName} authentication failed (HTTP ${code}). Check API key/token permissions.`);
    }
    if (code === 404) {
      return t('onlineTilesNotFoundError', { status: code, provider: providerName },
        `${providerName} resource or Asset ID not found (HTTP 404).`);
    }
    if (code === 429) {
      return t('onlineTilesQuotaError', { status: code, provider: providerName },
        `${providerName} quota or rate limit exceeded (HTTP 429).`);
    }
    return `${providerName} HTTP ${code}`;
  }

  // --- Provider 1: Google Maps Photorealistic 3D Tiles ---
  class GoogleTilesHttpProvider {
    constructor(apiKey, options = {}) {
      this.apiKey = String(apiKey || '').trim();
      this.entryUrl = options.entryUrl || 'https://tile.googleapis.com/v1/3dtiles/root.json';
      this.session = null;
      this.controllers = new Set();
    }

    resolveUri(baseDir, relUri) {
      const url = new URL(String(relUri || ''), baseDir || this.entryUrl);
      const sess = url.searchParams.get('session');
      if (sess) this.session = sess;
      return url.toString();
    }

    getBaseDir(uri) {
      return String(uri || this.entryUrl);
    }

    _decorateUrl(rawUrl) {
      const url = new URL(String(rawUrl || this.entryUrl), this.entryUrl);
      const existingSess = url.searchParams.get('session');
      if (existingSess) {
        this.session = existingSess;
      } else if (this.session) {
        url.searchParams.set('session', this.session);
      }
      if (this.apiKey && !url.searchParams.has('key')) {
        url.searchParams.set('key', this.apiKey);
      }
      return url.toString();
    }

    async _fetch(rawUrl) {
      const fullUrl = this._decorateUrl(rawUrl);
      const ctrl = new AbortController();
      this.controllers.add(ctrl);
      try {
        const resp = await fetch(fullUrl, {
          method: 'GET',
          mode: 'cors',
          credentials: 'omit',
          signal: ctrl.signal
        });
        if (!resp.ok) {
          throw new Error(formatHttpError(resp.status, 'Google 3D Tiles'));
        }
        return resp;
      } finally {
        this.controllers.delete(ctrl);
      }
    }

    async readText(uri) {
      const resp = await this._fetch(uri);
      return await resp.text();
    }

    async readArrayBuffer(uri) {
      const resp = await this._fetch(uri);
      return await resp.arrayBuffer();
    }

    abortAll() {
      for (const ctrl of this.controllers) {
        try { ctrl.abort(); } catch (e) {}
      }
      this.controllers.clear();
    }
  }

  // --- Provider 2: Cesium ion 3D Tiles ---
  class CesiumIonHttpProvider {
    constructor(accessToken, assetId, options = {}) {
      this.ionToken = String(accessToken || '').trim();
      this.assetId = String(assetId || '').trim();
      this.apiBase = String(options.apiBase || 'https://api.cesium.com').replace(/\/+$/, '');
      this.endpointUrl = null;
      this.endpointOrigin = null;
      this.endpointToken = null;
      this.attributions = [];
      this.controllers = new Set();
    }

    async init() {
      const endpointApi = `${this.apiBase}/v1/assets/${encodeURIComponent(this.assetId)}/endpoint?access_token=${encodeURIComponent(this.ionToken)}`;
      const ctrl = new AbortController();
      this.controllers.add(ctrl);
      try {
        const resp = await fetch(endpointApi, {
          method: 'GET',
          mode: 'cors',
          credentials: 'omit',
          signal: ctrl.signal
        });
        if (!resp.ok) {
          throw new Error(formatHttpError(resp.status, 'Cesium ion'));
        }
        const data = await resp.json();
        if (!data || !data.url) {
          throw new Error('Cesium ion endpoint returned no tileset URL');
        }
        if (data.type && String(data.type).toUpperCase() !== '3DTILES') {
          throw new Error('CESIUM_NOT_3DTILES');
        }
        this.endpointUrl = new URL(data.url, this.apiBase).toString();
        this.endpointOrigin = new URL(this.endpointUrl).origin;
        this.endpointToken = data.accessToken ? String(data.accessToken) : '';
        this.attributions = Array.isArray(data.attributions) ? data.attributions : [];
        return {
          entryUrl: this.endpointUrl,
          attributions: this.attributions
        };
      } finally {
        this.controllers.delete(ctrl);
      }
    }

    resolveUri(baseDir, relUri) {
      return new URL(String(relUri || ''), baseDir || this.endpointUrl || this.apiBase).toString();
    }

    getBaseDir(uri) {
      return String(uri || this.endpointUrl || this.apiBase);
    }

    async _fetch(rawUrl) {
      const targetUrl = new URL(String(rawUrl || this.endpointUrl), this.endpointUrl || this.apiBase);
      const ctrl = new AbortController();
      this.controllers.add(ctrl);
      const headers = {};
      const canAttachBearer = Boolean(
        this.endpointToken && (
          targetUrl.origin === this.endpointOrigin ||
          targetUrl.hostname.endsWith('.cesium.com') ||
          targetUrl.hostname === '127.0.0.1' ||
          targetUrl.hostname === 'localhost'
        )
      );
      if (canAttachBearer) {
        headers.Authorization = `Bearer ${this.endpointToken}`;
      }
      try {
        const resp = await fetch(targetUrl.toString(), {
          method: 'GET',
          mode: 'cors',
          credentials: 'omit',
          headers,
          signal: ctrl.signal
        });
        if (!resp.ok) {
          throw new Error(formatHttpError(resp.status, 'Cesium ion'));
        }
        return resp;
      } finally {
        this.controllers.delete(ctrl);
      }
    }

    async readText(uri) {
      const resp = await this._fetch(uri);
      return await resp.text();
    }

    async readArrayBuffer(uri) {
      const resp = await this._fetch(uri);
      return await resp.arrayBuffer();
    }

    abortAll() {
      for (const ctrl of this.controllers) {
        try { ctrl.abort(); } catch (e) {}
      }
      this.controllers.clear();
    }
  }

  // --- Online 3D Tiles Modal & Attribution Controller ---
  class BIMOnlineTiles3DController {
    constructor(app) {
      this.app = app;
      this.activeSource = 'google';
      this.selectedRadiusM = 1000;
      this.isLoading = false;
      this._attrTimer = null;
      this._lastAttrSignature = '';
      this._initDom();
    }

    _el(id) {
      return document.getElementById(id);
    }

    _initDom() {
      const modal = this._el('online-tiles3d-modal');
      if (!modal) return;

      const btnClose = this._el('btn-online-t3d-close');
      const btnCancel = this._el('btn-online-t3d-cancel');
      const btnLoad = this._el('btn-online-t3d-load');
      const tabGoogle = this._el('online-t3d-tab-google');
      const tabCesium = this._el('online-t3d-tab-cesium');
      const btnToggleG = this._el('btn-toggle-google-key');
      const btnToggleC = this._el('btn-toggle-cesium-token');
      const btnClear = this._el('btn-online-t3d-clear-keys');

      if (btnClose) btnClose.addEventListener('click', () => modal.close());
      if (btnCancel) btnCancel.addEventListener('click', () => modal.close());

      if (!('closedBy' in HTMLDialogElement.prototype)) {
        const outside = (e) => {
          const r = modal.getBoundingClientRect();
          return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
        };
        let pressedOutside = false;
        modal.addEventListener('pointerdown', (e) => { pressedOutside = outside(e); });
        modal.addEventListener('pointerup', (e) => {
          if (pressedOutside && outside(e)) modal.close();
          pressedOutside = false;
        });
      }

      if (tabGoogle) tabGoogle.addEventListener('click', () => this.setActiveSource('google'));
      if (tabCesium) tabCesium.addEventListener('click', () => this.setActiveSource('cesium'));

      modal.querySelectorAll('.online-t3d-preset-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          const id = btn.getAttribute('data-asset');
          const inp = this._el('online-t3d-cesium-asset-id');
          if (inp && id) inp.value = id;
        });
      });

      modal.querySelectorAll('#online-t3d-radius-group [data-radius]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const r = parseInt(btn.getAttribute('data-radius'), 10);
          if (!Number.isFinite(r)) return;
          this.selectedRadiusM = r;
          modal.querySelectorAll('#online-t3d-radius-group [data-radius]').forEach((b) => {
            b.classList.toggle('active', parseInt(b.getAttribute('data-radius'), 10) === r);
          });
        });
      });

      const wireEyeToggle = (btn, inputId) => {
        if (!btn) return;
        btn.addEventListener('click', () => {
          const inp = this._el(inputId);
          if (!inp) return;
          inp.type = inp.type === 'password' ? 'text' : 'password';
        });
      };
      wireEyeToggle(btnToggleG, 'online-t3d-google-key');
      wireEyeToggle(btnToggleC, 'online-t3d-cesium-token');

      if (btnClear) {
        btnClear.addEventListener('click', () => this.clearSavedKeys());
      }
      if (btnLoad) {
        btnLoad.addEventListener('click', () => this.handleLoadClick());
      }

      this.applyLocalization();
    }

    setActiveSource(src) {
      this.activeSource = src === 'cesium' ? 'cesium' : 'google';
      const tabG = this._el('online-t3d-tab-google');
      const tabC = this._el('online-t3d-tab-cesium');
      const paneG = this._el('online-t3d-pane-google');
      const paneC = this._el('online-t3d-pane-cesium');
      if (tabG) tabG.classList.toggle('active', this.activeSource === 'google');
      if (tabC) tabC.classList.toggle('active', this.activeSource === 'cesium');
      if (paneG) paneG.style.display = this.activeSource === 'google' ? 'block' : 'none';
      if (paneC) paneC.style.display = this.activeSource === 'cesium' ? 'block' : 'none';
      this._setError('');
    }

    applyLocalization() {
      if (global.I18N && typeof global.I18N.updateDOM === 'function') {
        global.I18N.updateDOM();
      }
      this._refreshAnchorStatus();
    }

    _readSavedKeys() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return null;
        return JSON.parse(raw);
      } catch (e) {
        return null;
      }
    }

    _saveKeys(payload) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
      } catch (e) {}
    }

    clearSavedKeys() {
      try { localStorage.removeItem(STORAGE_KEY); } catch (e) {}
      const gInp = this._el('online-t3d-google-key');
      const cInp = this._el('online-t3d-cesium-token');
      const remChk = this._el('online-t3d-remember-chk');
      if (gInp) gInp.value = '';
      if (cInp) cInp.value = '';
      if (remChk) remChk.checked = false;
      this._setError('');
      if (this.app && this.app.showToast) {
        this.app.showToast(t('onlineTilesKeysCleared', null, 'Saved API credentials cleared.'), 2500);
      }
    }

    _setError(msg) {
      const errEl = this._el('online-t3d-error');
      if (!errEl) return;
      if (!msg) {
        errEl.style.display = 'none';
        errEl.textContent = '';
      } else {
        errEl.style.display = 'block';
        errEl.textContent = msg;
      }
    }

    _refreshAnchorStatus() {
      const banner = this._el('online-t3d-svy-status');
      const btnLoad = this._el('btn-online-t3d-load');
      const t3dMgr = this.app && this.app.tiles3dManager;
      const anchor = t3dMgr && typeof t3dMgr.detectActiveSvy21Anchor === 'function'
        ? t3dMgr.detectActiveSvy21Anchor()
        : { valid: false };

      if (banner) {
        if (anchor.valid) {
          banner.className = 'online-t3d-status-banner is-ready';
          banner.textContent = t('onlineTilesSvyReady', {
            source: anchor.sourceName || 'Scene',
            e: anchor.easting.toFixed(1),
            n: anchor.northing.toFixed(1)
          }, `Ready: anchored at "${anchor.sourceName}" (SVY21 E ${anchor.easting.toFixed(1)}, N ${anchor.northing.toFixed(1)}, SGeoid09 ON)`);
        } else {
          banner.className = 'online-t3d-status-banner is-missing';
          banner.textContent = t('onlineTilesSvyMissing', null,
            'Singapore SVY21 model required: load a georeferenced IFC/model, SVY21 point cloud, or local 3MX/3D Tiles first.');
        }
      }
      if (btnLoad && !this.isLoading) {
        btnLoad.disabled = !anchor.valid;
      }
      return anchor;
    }

    openModal() {
      const modal = this._el('online-tiles3d-modal');
      if (!modal) return;
      this.applyLocalization();
      this._setError('');

      const saved = this._readSavedKeys();
      const gInp = this._el('online-t3d-google-key');
      const cInp = this._el('online-t3d-cesium-token');
      const aInp = this._el('online-t3d-cesium-asset-id');
      const remChk = this._el('online-t3d-remember-chk');
      if (saved) {
        if (gInp && saved.googleApiKey && !gInp.value) gInp.value = saved.googleApiKey;
        if (cInp && saved.cesiumToken && !cInp.value) cInp.value = saved.cesiumToken;
        if (aInp && saved.cesiumAssetId) aInp.value = saved.cesiumAssetId;
        if (remChk) remChk.checked = Boolean(saved.googleApiKey || saved.cesiumToken);
      }

      if (!modal.open) {
        modal.showModal();
      }
    }

    _mapLoadError(err) {
      const msg = String(err && err.message ? err.message : err);
      if (msg === 'NO_SVY21_SCENE') {
        return t('onlineTilesNoSvySceneError', null,
          'Please load a Singapore SVY21 georeferenced model, point cloud, or 3MX before adding online tiles.');
      }
      if (msg === 'OUTSIDE_SINGAPORE_SVY21') {
        return t('onlineTilesOutsideSgError', null,
          'This asset lies outside Singapore SVY21 bounds and was rejected.');
      }
      if (msg === 'CESIUM_NOT_3DTILES') {
        return t('onlineTilesNot3dTilesError', null,
          'The selected Cesium ion asset is not a 3D Tiles dataset.');
      }
      return msg;
    }

    async handleLoadClick() {
      if (this.isLoading) return;
      const anchor = this._refreshAnchorStatus();
      if (!anchor.valid) {
        this._setError(this._mapLoadError('NO_SVY21_SCENE'));
        return;
      }

      const gInp = this._el('online-t3d-google-key');
      const cInp = this._el('online-t3d-cesium-token');
      const aInp = this._el('online-t3d-cesium-asset-id');
      const remChk = this._el('online-t3d-remember-chk');
      const btnLoad = this._el('btn-online-t3d-load');
      const modal = this._el('online-tiles3d-modal');

      const gKey = (gInp && gInp.value ? gInp.value : '').trim();
      const cToken = (cInp && cInp.value ? cInp.value : '').trim();
      const assetId = (aInp && aInp.value ? aInp.value : '').trim() || '96188';

      if (this.activeSource === 'google' && !gKey) {
        this._setError(t('onlineTilesKeyRequiredError', null, 'Please enter your Google Maps API Key.'));
        return;
      }
      if (this.activeSource === 'cesium' && (!cToken || !/^\d+$/.test(assetId))) {
        this._setError(t('onlineTilesCesiumInputError', null, 'Please enter a valid Cesium ion Access Token and numeric Asset ID.'));
        return;
      }

      if (remChk && remChk.checked) {
        this._saveKeys({ googleApiKey: gKey, cesiumToken: cToken, cesiumAssetId: assetId });
      } else {
        try { localStorage.removeItem(STORAGE_KEY); } catch (e) {}
      }

      this._setError('');
      this.isLoading = true;
      if (btnLoad) {
        btnLoad.disabled = true;
        btnLoad.textContent = t('onlineTilesLoadingBtn', null, 'Loading...');
      }

      try {
        if (this.activeSource === 'google') {
          const provider = new GoogleTilesHttpProvider(gKey);
          await this.app.tiles3dManager.loadFromOnlineProvider(provider, {
            source: 'google',
            displayName: 'Google 3D Tiles',
            entryUrl: provider.entryUrl,
            aoiRadiusM: this.selectedRadiusM,
            attributions: []
          });
        } else {
          const provider = new CesiumIonHttpProvider(cToken, assetId);
          const ep = await provider.init();
          await this.app.tiles3dManager.loadFromOnlineProvider(provider, {
            source: 'cesium',
            assetId,
            displayName: `Cesium ion #${assetId}`,
            entryUrl: ep.entryUrl,
            aoiRadiusM: this.selectedRadiusM,
            attributions: ep.attributions
          });
        }
        if (modal && modal.open) modal.close();
      } catch (err) {
        this._setError(this._mapLoadError(err));
      } finally {
        this.isLoading = false;
        if (btnLoad) {
          btnLoad.textContent = t('onlineTilesLoadBtn', null, 'Overlay Online Tiles');
          this._refreshAnchorStatus();
        }
      }
    }

    scheduleAttributionUpdate() {
      if (this._attrTimer) return;
      this._attrTimer = setTimeout(() => {
        this._attrTimer = null;
        this.updateAttributionBar();
      }, 150);
    }

    updateAttributionBar() {
      const bar = this._el('tiles3d-attribution-bar');
      if (!bar) return;
      const t3d = this.app && this.app.tiles3dManager;
      const attr = (t3d && typeof t3d.getVisibleAttributions === 'function')
        ? t3d.getVisibleAttributions()
        : { hasOnline: false, hasGoogle: false, items: [] };

      if (!attr.hasOnline) {
        if (this._lastAttrSignature !== '') {
          this._lastAttrSignature = '';
          bar.style.display = 'none';
          bar.replaceChildren();
        }
        return;
      }

      const sig = `${attr.hasGoogle ? 'G|' : ''}${attr.items.join('|')}`;
      if (sig === this._lastAttrSignature && bar.style.display !== 'none') return;
      this._lastAttrSignature = sig;

      bar.replaceChildren();
      if (attr.hasGoogle) {
        const gBadge = document.createElement('span');
        gBadge.className = 't3d-attr-google';
        gBadge.textContent = 'Google';
        bar.appendChild(gBadge);
      }
      if (attr.items.length > 0) {
        const txt = document.createElement('span');
        txt.className = 't3d-attr-text';
        txt.textContent = (attr.hasGoogle ? ' · ' : '') + attr.items.slice(0, 6).join(' · ');
        bar.appendChild(txt);
      } else if (!attr.hasGoogle) {
        const txt = document.createElement('span');
        txt.className = 't3d-attr-text';
        txt.textContent = 'Cesium ion';
        bar.appendChild(txt);
      }
      bar.style.display = 'flex';
    }
  }

  global.GoogleTilesHttpProvider = GoogleTilesHttpProvider;
  global.CesiumIonHttpProvider = CesiumIonHttpProvider;
  global.BIMOnlineTiles3DController = BIMOnlineTiles3DController;
})(typeof window !== 'undefined' ? window : globalThis);
