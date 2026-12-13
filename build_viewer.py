# -*- coding: utf-8 -*-
r"""
Build script to compile everything into a single-file, 100% offline HTML viewer.
Author: WWBIM
Supports editions:
  --variant=A: WWBIM Scope (Owner: WWBIM, Logo: WW logo, Folder: BIM Scope)
  --variant=B: SWBIM Scope (Owner: Samwoh Corporation, Wang Wei, Logo: Samwoh logo, Folder: SWBIM Scope)
  --variant=all: Builds both variants
"""
import os
import sys
import shutil
import json
import argparse

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
LIB_DIR = os.path.join(BASE_DIR, "libs")
SRC_DIR = os.path.join(BASE_DIR, "src")
CONFIG_PATH = os.path.join(BASE_DIR, "variant_config.json")

DEFAULT_CONFIG = {
    "variants": {
        "A": {
            "key": "A",
            "appName": "WWBIM Scope",
            "htmlTitle": "WWBIM Scope - 3D BIM Viewer",
            "owner": "WWBIM",
            "authorComment": "Author: WWBIM | WWBIM Scope 3D Viewer",
            "topLogo": "logo_ww_b64.txt",
            "outputHtml": "WWBIMScope.html",
            "projectDir": r"H:\我的云端硬盘\Software Develop\BIM Scope\Project",
            "deliverablesDir": r"H:\我的云端硬盘\Software Develop\BIM Scope\Deliverables",
            "enableOnlineTiles3d": True
        },
        "B": {
            "key": "B",
            "appName": "SWBIM Scope",
            "htmlTitle": "SWBIM Scope - 3D BIM Viewer",
            "owner": "Samwoh Corporation, Wang Wei",
            "authorComment": "Author: Samwoh Corporation, Wang Wei | SWBIM Scope 3D Viewer",
            "topLogo": "icon_red_b64.txt",
            "outputHtml": "SWBIMScope.html",
            "projectDir": r"H:\我的云端硬盘\Software Develop\SWBIM Scope\Project",
            "deliverablesDir": r"H:\我的云端硬盘\Software Develop\SWBIM Scope\Deliverables",
            "enableOnlineTiles3d": False,
            "brandAccent": "#c01825",
            "brandAccentHover": "#d82635",
            "brandAccentGlow": "rgba(192, 24, 37, 0.22)",
            "brandAccentLight": "#9e111d",
            "brandAccentLightHover": "#7f0a14",
            "brandAccentLightGlow": "rgba(158, 17, 29, 0.18)",
            "brandPrimary": "#501F2F",
            "brandPrimaryHover": "#68293e",
            "brandPrimaryLight": "#501F2F",
            "brandPrimaryLightHover": "#68293e",
            "brandTabActiveBorderDark": "rgba(192, 24, 37, 0.45)",
            "brandTabActiveBorderLight": "rgba(158, 17, 29, 0.65)",
            "modelInfoBannerBgDark": "#1c2638",
            "modelInfoBannerBorderDark": "#28374e",
            "modelInfoBannerBgLight": "#eaeff5",
            "modelInfoBannerBorderLight": "#cbd5e1"
        }
    }
}

def load_config(base_dir=BASE_DIR):
    cfg_file = os.path.join(base_dir, "variant_config.json")
    if os.path.exists(cfg_file):
        try:
            with open(cfg_file, "r", encoding="utf-8") as f:
                return json.load(f)
        except Exception as e:
            print(f"Notice: Failed reading {cfg_file}: {e}, using defaults.")
    return DEFAULT_CONFIG

def load_sources(base_dir=BASE_DIR):
    lib_dir = os.path.join(base_dir, "libs")
    src_dir = os.path.join(base_dir, "src")

    import base64
    with open(os.path.join(lib_dir, "three.min.js"), "r", encoding="utf-8") as f:
        three_js = f.read()
    with open(os.path.join(lib_dir, "OrbitControls.js"), "r", encoding="utf-8") as f:
        orbit_controls_js = f.read()
    with open(os.path.join(lib_dir, "GLTFLoader.js"), "r", encoding="utf-8") as f:
        gltf_loader_js = f.read()
    with open(os.path.join(lib_dir, "DRACOLoader.js"), "r", encoding="utf-8") as f:
        draco_loader_js = f.read()
    with open(os.path.join(lib_dir, "OpenCTMDecoder.js"), "r", encoding="utf-8") as f:
        openctm_decoder_js = f.read()
    with open(os.path.join(lib_dir, "draco", "draco_wasm_wrapper.js"), "r", encoding="utf-8") as f:
        draco_wasm_wrapper_js = f.read()
    with open(os.path.join(lib_dir, "draco", "draco_decoder.wasm"), "rb") as f:
        draco_wasm_b64 = base64.b64encode(f.read()).decode("ascii")
    offline_draco_json = json.dumps({
        "wrapperJs": draco_wasm_wrapper_js,
        "wasmB64": draco_wasm_b64,
    }).replace("</", "<\\/")
    with open(os.path.join(lib_dir, "fflate.min.js"), "r", encoding="utf-8") as f:
        fflate_js = f.read()
    with open(os.path.join(lib_dir, "TGALoader.js"), "r", encoding="utf-8") as f:
        tga_loader_js = f.read()
    with open(os.path.join(lib_dir, "FBXLoader.js"), "r", encoding="utf-8") as f:
        fbx_loader_js = f.read()
    with open(os.path.join(lib_dir, "ColladaLoader.js"), "r", encoding="utf-8") as f:
        collada_loader_js = f.read()
    with open(os.path.join(lib_dir, "MTLLoader.js"), "r", encoding="utf-8") as f:
        mtl_loader_js = f.read()
    with open(os.path.join(lib_dir, "OBJLoader.js"), "r", encoding="utf-8") as f:
        obj_loader_js = f.read()
    with open(os.path.join(lib_dir, "potree-core.min.js"), "r", encoding="utf-8") as f:
        potree_core_js = f.read()
    with open(os.path.join(src_dir, "geo_transform.js"), "r", encoding="utf-8") as f:
        geo_transform_js = f.read()
    with open(os.path.join(src_dir, "point_cloud_manager.js"), "r", encoding="utf-8") as f:
        point_cloud_manager_js = f.read()
    with open(os.path.join(src_dir, "tiles3d_manager.js"), "r", encoding="utf-8") as f:
        tiles3d_manager_js = f.read()
    tiles3d_online_path = os.path.join(src_dir, "tiles3d_online.js")
    tiles3d_online_js = ""
    if os.path.exists(tiles3d_online_path):
        with open(tiles3d_online_path, "r", encoding="utf-8") as f:
            tiles3d_online_js = f.read()

    with open(os.path.join(src_dir, "styles.css"), "r", encoding="utf-8") as f:
        styles_css = f.read()
    with open(os.path.join(src_dir, "i18n.js"), "r", encoding="utf-8") as f:
        i18n_js = f.read()
    with open(os.path.join(src_dir, "solar.js"), "r", encoding="utf-8") as f:
        solar_js = f.read()
    with open(os.path.join(src_dir, "clipping.js"), "r", encoding="utf-8") as f:
        clipping_js = f.read()
    with open(os.path.join(src_dir, "ifc_parser.js"), "r", encoding="utf-8") as f:
        ifc_parser_js = f.read()
    with open(os.path.join(src_dir, "compare_engine.js"), "r", encoding="utf-8") as f:
        compare_engine_js = f.read()
    with open(os.path.join(src_dir, "demo_model.js"), "r", encoding="utf-8") as f:
        demo_model_js = f.read()
    with open(os.path.join(src_dir, "help_system.js"), "r", encoding="utf-8") as f:
        help_system_js = f.read()
    with open(os.path.join(src_dir, "app.js"), "r", encoding="utf-8") as f:
        app_js = f.read()

    with open(os.path.join(src_dir, "icon_red_b64.txt"), "r", encoding="utf-8") as f:
        icon_red_b64 = f.read().strip()
    with open(os.path.join(src_dir, "logo_ww_b64.txt"), "r", encoding="utf-8") as f:
        logo_ww_b64 = f.read().strip()

    return {
        "three_js": three_js,
        "orbit_controls_js": orbit_controls_js,
        "gltf_loader_js": gltf_loader_js,
        "draco_loader_js": draco_loader_js,
        "openctm_decoder_js": openctm_decoder_js,
        "offline_draco_json": offline_draco_json,
        "fflate_js": fflate_js,
        "tga_loader_js": tga_loader_js,
        "fbx_loader_js": fbx_loader_js,
        "collada_loader_js": collada_loader_js,
        "mtl_loader_js": mtl_loader_js,
        "obj_loader_js": obj_loader_js,
        "potree_core_js": potree_core_js,
        "geo_transform_js": geo_transform_js,
        "point_cloud_manager_js": point_cloud_manager_js,
        "tiles3d_manager_js": tiles3d_manager_js,
        "tiles3d_online_js": tiles3d_online_js,
        "styles_css": styles_css,
        "i18n_js": i18n_js,
        "solar_js": solar_js,
        "clipping_js": clipping_js,
        "ifc_parser_js": ifc_parser_js,
        "compare_engine_js": compare_engine_js,
        "demo_model_js": demo_model_js,
        "help_system_js": help_system_js,
        "app_js": app_js,
        "icon_red_b64": icon_red_b64,
        "logo_ww_b64": logo_ww_b64,
    }

ONLINE_MENU_ITEM_HTML = """
            <div style="height:1px;background:rgba(255,255,255,0.1);margin:4px 0;"></div>
            <div class="open-dropdown-item" id="menu-open-online-tiles3d">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="2" y1="12" x2="22" y2="12"></line><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"></path></svg>
              <span data-i18n="openOnlineTiles3d">Online 3D Tiles (Cesium / Google)...</span>
            </div>"""

ONLINE_ATTRIBUTION_HTML = """
        <!-- Online 3D Tiles Legal Attribution Bar -->
        <div id="tiles3d-attribution-bar" class="tiles3d-attribution-bar" style="display:none" aria-live="polite"></div>"""

ONLINE_MODAL_HTML = """
  <!-- ONLINE 3D TILES MODAL -->
  <dialog id="online-tiles3d-modal" class="online-tiles3d-dialog" closedby="any" aria-labelledby="online-t3d-modal-title">
    <div class="las-modal-card online-t3d-card">
      <div class="las-modal-header">
        <div style="display:flex;align-items:center;gap:10px;">
          <span style="font-size:20px;">🌐</span>
          <div>
            <h1 id="online-t3d-modal-title" class="las-modal-title" style="margin:0;" data-i18n="onlineTilesModalTitle">Online 3D Tiles (Cesium / Google)</h1>
            <div class="las-modal-subtitle" id="online-t3d-modal-sub" data-i18n="onlineTilesModalSub">Overlay Google Earth or Cesium ion 3D Tiles onto active Singapore SVY21 scene</div>
          </div>
        </div>
        <button type="button" class="las-modal-close" id="btn-online-t3d-close" aria-label="Close">✕</button>
      </div>
      <div class="las-modal-body" style="gap:12px;">
        <div id="online-t3d-svy-status" class="online-t3d-status-banner is-missing"></div>

        <div class="segmented-control" id="online-t3d-source-tabs" style="width:100%;">
          <button type="button" class="segment-btn active" id="online-t3d-tab-google" data-source="google" style="flex:1;" data-i18n="onlineTilesTabGoogle">Google Earth 3D Tiles</button>
          <button type="button" class="segment-btn" id="online-t3d-tab-cesium" data-source="cesium" style="flex:1;" data-i18n="onlineTilesTabCesium">Cesium ion</button>
        </div>

        <div id="online-t3d-pane-google" class="online-t3d-pane">
          <label class="online-t3d-field-label" for="online-t3d-google-key" data-i18n="onlineTilesGoogleKeyLabel">Google Maps Platform API Key (Map Tiles API)</label>
          <div class="online-t3d-key-row">
            <input type="password" id="online-t3d-google-key" class="online-t3d-input" autocomplete="off" spellcheck="false" placeholder="AIza...">
            <button type="button" class="small-btn online-t3d-eye-btn" id="btn-toggle-google-key" title="Show / Hide Key" aria-label="Toggle visibility">👁</button>
          </div>
          <div class="online-t3d-hint" data-i18n="onlineTilesGoogleKeyHint">Requires your own Google Cloud API Key with Map Tiles API enabled. Requests go directly to tile.googleapis.com.</div>
        </div>

        <div id="online-t3d-pane-cesium" class="online-t3d-pane" style="display:none;">
          <label class="online-t3d-field-label" for="online-t3d-cesium-token" data-i18n="onlineTilesCesiumTokenLabel">Cesium ion Access Token</label>
          <div class="online-t3d-key-row">
            <input type="password" id="online-t3d-cesium-token" class="online-t3d-input" autocomplete="off" spellcheck="false" placeholder="eyJ...">
            <button type="button" class="small-btn online-t3d-eye-btn" id="btn-toggle-cesium-token" title="Show / Hide Token" aria-label="Toggle visibility">👁</button>
          </div>
          <label class="online-t3d-field-label" for="online-t3d-cesium-asset-id" style="margin-top:8px;" data-i18n="onlineTilesCesiumAssetLabel">Cesium ion Asset ID</label>
          <input type="text" id="online-t3d-cesium-asset-id" class="online-t3d-input" inputmode="numeric" autocomplete="off" value="96188" placeholder="96188">
          <div class="online-t3d-presets">
            <span class="online-t3d-preset-lbl" data-i18n="onlineTilesPresetsLabel">Presets:</span>
            <button type="button" class="small-btn online-t3d-preset-btn" data-asset="96188">96188 · OSM Buildings</button>
            <button type="button" class="small-btn online-t3d-preset-btn" data-asset="2275207">2275207 · Google 3D Tiles</button>
          </div>
        </div>

        <div class="online-t3d-radius-section">
          <div class="online-t3d-field-label" data-i18n="onlineTilesRadiusLabel">Streaming Radius Around Active Model (Singapore SVY21 Guard)</div>
          <div class="segmented-control" id="online-t3d-radius-group" style="width:100%;">
            <button type="button" class="segment-btn" data-radius="500" style="flex:1;">500 m</button>
            <button type="button" class="segment-btn active" data-radius="1000" style="flex:1;">1 km</button>
            <button type="button" class="segment-btn" data-radius="2000" style="flex:1;">2 km</button>
            <button type="button" class="segment-btn" data-radius="3000" style="flex:1;">3 km</button>
          </div>
          <div class="online-t3d-hint" data-i18n="onlineTilesRadiusHint">Appends to current SVY21 anchor with SGeoid09 enabled; tiles outside radius or Singapore SVY21 bounds are culled.</div>
        </div>

        <div class="online-t3d-storage-row">
          <label class="online-t3d-remember-lbl">
            <input type="checkbox" id="online-t3d-remember-chk">
            <span data-i18n="onlineTilesRememberKeys">Remember keys in this browser (localStorage)</span>
          </label>
          <button type="button" class="small-btn" id="btn-online-t3d-clear-keys" data-i18n="onlineTilesClearKeys">Clear Saved Keys</button>
        </div>

        <div id="online-t3d-error" class="online-t3d-error" style="display:none;"></div>
      </div>
      <div class="las-modal-footer" style="display:flex;gap:10px;justify-content:flex-end;">
        <button type="button" class="small-btn" id="btn-online-t3d-cancel" style="padding:7px 16px;" data-i18n="btnCancel">Cancel</button>
        <button type="button" class="btn-primary" id="btn-online-t3d-load" style="padding:7px 18px;" data-i18n="onlineTilesLoadBtn" disabled>Overlay Online Tiles</button>
      </div>
    </div>
  </dialog>"""

def generate_html(variant_cfg, sources, app_version=""):
    owner = variant_cfg["owner"]
    author_comment = variant_cfg["authorComment"]
    html_title = variant_cfg["htmlTitle"]
    app_name = variant_cfg["appName"]
    app_name_json = json.dumps(app_name)
    app_version_json = json.dumps(app_version)
    version_suffix = f" | {app_version}" if app_version else ""
    enable_online_t3d = bool(variant_cfg.get("enableOnlineTiles3d", False))
    enable_online_t3d_js = "true" if enable_online_t3d else "false"
    csp_connect_src = (
        "'self' blob: data: http://127.0.0.1:* http://localhost:* https:"
        if enable_online_t3d
        else "'self' blob: data:"
    )
    online_menu_item_html = ONLINE_MENU_ITEM_HTML if enable_online_t3d else ""
    online_attribution_html = ONLINE_ATTRIBUTION_HTML if enable_online_t3d else ""
    online_modal_html = ONLINE_MODAL_HTML if enable_online_t3d else ""
    online_js_code = sources.get("tiles3d_online_js", "") if enable_online_t3d else ""
    online_script_html = f"\n  <script>\n{online_js_code}\n  </script>" if online_js_code else ""

    # Select navbar top logo based on configuration
    top_logo_file = variant_cfg.get("topLogo", "logo_ww_b64.txt")
    if "icon_red" in top_logo_file:
        top_logo_b64 = sources["icon_red_b64"]
    else:
        top_logo_b64 = sources["logo_ww_b64"]

    # Watermark logo in viewport is always user logo
    logo_ww_b64 = sources["logo_ww_b64"]

    # Brand Design Tokens (Dark & Light)
    brand_accent = variant_cfg.get("brandAccent", "#38bdf8")
    brand_accent_hover = variant_cfg.get("brandAccentHover", "#0ea5e9")
    brand_accent_glow = variant_cfg.get("brandAccentGlow", "rgba(56, 189, 248, 0.25)")
    brand_primary = variant_cfg.get("brandPrimary", "#0284c7")
    brand_primary_hover = variant_cfg.get("brandPrimaryHover", "#0369a1")

    brand_accent_light = variant_cfg.get("brandAccentLight", "#0284c7")
    brand_accent_light_hover = variant_cfg.get("brandAccentLightHover", "#0369a1")
    brand_accent_light_glow = variant_cfg.get("brandAccentLightGlow", "rgba(2, 132, 199, 0.18)")
    brand_primary_light = variant_cfg.get("brandPrimaryLight", "#0284c7")
    brand_primary_light_hover = variant_cfg.get("brandPrimaryLightHover", "#0369a1")
    brand_tab_active_border_dark = variant_cfg.get("brandTabActiveBorderDark", "rgba(56, 189, 248, 0.45)")
    brand_tab_active_border_light = variant_cfg.get("brandTabActiveBorderLight", "rgba(2, 132, 199, 0.65)")
    model_info_banner_bg_dark = variant_cfg.get("modelInfoBannerBgDark", "rgba(56, 189, 248, 0.12)")
    model_info_banner_border_dark = variant_cfg.get("modelInfoBannerBorderDark", "rgba(56, 189, 248, 0.35)")
    model_info_banner_bg_light = variant_cfg.get("modelInfoBannerBgLight", "rgba(2, 132, 199, 0.08)")
    model_info_banner_border_light = variant_cfg.get("modelInfoBannerBorderLight", "rgba(2, 132, 199, 0.25)")

    is_crimson = "192, 24, 37" in brand_accent_glow or brand_accent.lower() == "#c01825"
    panel_glow_dark_rgb = "192, 24, 37" if is_crimson else "56, 189, 248"
    panel_glow_light_rgb = "158, 17, 29" if is_crimson else "2, 132, 199"

    styles_css = sources["styles_css"]
    three_js = sources["three_js"]
    orbit_controls_js = sources["orbit_controls_js"]
    gltf_loader_js = sources["gltf_loader_js"]
    draco_loader_js = sources["draco_loader_js"]
    openctm_decoder_js = sources["openctm_decoder_js"]
    offline_draco_json = sources["offline_draco_json"]
    fflate_js = sources["fflate_js"]
    tga_loader_js = sources["tga_loader_js"]
    fbx_loader_js = sources["fbx_loader_js"]
    collada_loader_js = sources["collada_loader_js"]
    mtl_loader_js = sources["mtl_loader_js"]
    obj_loader_js = sources["obj_loader_js"]
    potree_core_js = sources["potree_core_js"]
    geo_transform_js = sources["geo_transform_js"]
    point_cloud_manager_js = sources["point_cloud_manager_js"]
    tiles3d_manager_js = sources["tiles3d_manager_js"]
    i18n_js = sources["i18n_js"]
    solar_js = sources["solar_js"]
    clipping_js = sources["clipping_js"]
    ifc_parser_js = sources["ifc_parser_js"]
    compare_engine_js = sources["compare_engine_js"]
    demo_model_js = sources["demo_model_js"]
    help_system_js = sources["help_system_js"]
    app_js = sources["app_js"]

    return f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="color-scheme" content="light dark">
  <script>
    window.APP_NAME = {app_name_json};
    window.APP_VERSION = {app_version_json};
    window.ENABLE_ONLINE_TILES3D = {enable_online_t3d_js};
    try {{
      var _savedTheme = localStorage.getItem('bimscope_theme');
      var _csMeta = document.querySelector('meta[name="color-scheme"]');
      if (_savedTheme === 'light' || _savedTheme === 'dark') {{
        if (_csMeta) _csMeta.content = _savedTheme;
        document.documentElement.setAttribute('data-theme', _savedTheme);
      }} else {{
        var _sysLight = window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches;
        if (_csMeta) _csMeta.content = 'light dark';
        document.documentElement.setAttribute('data-theme', _sysLight ? 'light' : 'dark');
      }}
    }} catch (e) {{
      document.documentElement.setAttribute('data-theme', 'dark');
    }}
  </script>
  <meta http-equiv="Cache-Control" content="no-cache, no-store, must-revalidate">
  <meta http-equiv="Pragma" content="no-cache">
  <meta http-equiv="Expires" content="0">
  <meta http-equiv="Content-Security-Policy" content="default-src 'self' 'unsafe-inline' blob: data:; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' blob: data:; connect-src {csp_connect_src}; worker-src 'self' blob: data:; object-src 'none'; frame-src 'none'; base-uri 'none';">
  <meta name="author" content="{owner}">
  <meta name="creator" content="{owner}">
  <meta name="version" content="{app_version}">
  <!-- {author_comment}{version_suffix} -->
  <title>{html_title}</title>
  <!-- Favicon & Bookmarks -->
  <link rel="icon" type="image/svg+xml" href="data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'><circle cx='12' cy='12' r='12' fill='%230a0d14'/><circle cx='12' cy='12' r='9.6' stroke='%2338bdf8' stroke-width='1.6' fill='none'/><circle cx='12' cy='12' r='7.2' stroke='%2338bdf8' stroke-width='1.1' stroke-opacity='0.8' fill='none'/><circle cx='12' cy='12' r='4.8' stroke='%2338bdf8' stroke-width='1.4' fill='rgba(0,229,255,0.18)'/><path d='M 6.6 8.4 A 6.2 6.2 0 0 1 12 5.8' stroke='%23ffffff' stroke-width='1.6' stroke-linecap='round' fill='none'/><path d='M 8.2 9.6 A 4.8 4.8 0 0 1 11.6 7.4' stroke='%2338bdf8' stroke-width='1.0' stroke-linecap='round' stroke-opacity='0.6' fill='none'/><line x1='12' y1='1.8' x2='12' y2='4.2' stroke='%2338bdf8' stroke-width='1.5' stroke-linecap='round'/><line x1='12' y1='19.8' x2='12' y2='22.2' stroke='%2338bdf8' stroke-width='1.5' stroke-linecap='round'/><line x1='1.8' y1='12' x2='4.2' y2='12' stroke='%2338bdf8' stroke-width='1.5' stroke-linecap='round'/><line x1='19.8' y1='12' x2='22.2' y2='12' stroke='%2338bdf8' stroke-width='1.5' stroke-linecap='round'/><circle cx='12' cy='12' r='1.2' fill='%2338bdf8'/></svg>">
  <link rel="alternate icon" href="favicon.ico">
  <link rel="apple-touch-icon" href="icon-192.png">
  <!-- PWA Progressive Web App Manifest & Installation -->
  <link rel="manifest" href="manifest.json">
  <meta name="theme-color" content="#0a0d14">
  <meta name="mobile-web-app-capable" content="yes">
  <meta name="apple-mobile-web-app-capable" content="yes">
  <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
  <meta name="apple-mobile-web-app-title" content="{app_name}">
  <style>
{styles_css}
  </style>
  <style id="variant-brand-tokens">
    :root,
    [data-theme="dark"] {{
      --accent: {brand_accent};
      --accent-hover: {brand_accent_hover};
      --accent-glow: {brand_accent_glow};
      --brand-primary: {brand_primary};
      --brand-primary-hover: {brand_primary_hover};
      --tab-active-top: {brand_accent};
      --tab-active-border: {brand_tab_active_border_dark};
      --model-info-banner-bg: {model_info_banner_bg_dark};
      --model-info-banner-border: {model_info_banner_border_dark};
      --panel-glow-c0: rgba({panel_glow_dark_rgb}, 0.16);
      --panel-glow-c1: rgba({panel_glow_dark_rgb}, 0.11);
      --panel-glow-c2: rgba({panel_glow_dark_rgb}, 0.055);
      --panel-glow-c3: rgba({panel_glow_dark_rgb}, 0.018);
      --panel-glow-c4: rgba({panel_glow_dark_rgb}, 0);
    }}
    [data-theme="light"] {{
      --accent: {brand_accent_light};
      --accent-hover: {brand_accent_light_hover};
      --accent-glow: {brand_accent_light_glow};
      --brand-primary: {brand_primary_light};
      --brand-primary-hover: {brand_primary_light_hover};
      --tab-active-top: {brand_accent_light};
      --tab-active-border: {brand_tab_active_border_light};
      --model-info-banner-bg: {model_info_banner_bg_light};
      --model-info-banner-border: {model_info_banner_border_light};
      --panel-glow-c0: rgba({panel_glow_light_rgb}, 0.10);
      --panel-glow-c1: rgba({panel_glow_light_rgb}, 0.065);
      --panel-glow-c2: rgba({panel_glow_light_rgb}, 0.03);
      --panel-glow-c3: rgba({panel_glow_light_rgb}, 0.009);
      --panel-glow-c4: rgba({panel_glow_light_rgb}, 0);
    }}
  </style>
</head>
<body>
  <div id="app-container">
    <!-- TOP NAVIGATION BAR -->
    <header id="top-navbar">
      <div class="nav-left">
        <div class="brand-box">
          <img class="brand-logo-red" src="{top_logo_b64}" alt="Logo" width="22" height="22">
          <svg class="brand-lens-icon" viewBox="0 0 24 24" width="22" height="22">
            <circle cx="12" cy="12" r="9.6" stroke="currentColor" stroke-width="1.6" fill="none"/>
            <circle cx="12" cy="12" r="7.2" stroke="currentColor" stroke-width="1.1" stroke-opacity="0.8" fill="none"/>
            <circle cx="12" cy="12" r="4.8" stroke="currentColor" stroke-width="1.4" fill="rgba(0, 229, 255, 0.08)"/>
            <path d="M 6.6 8.4 A 6.2 6.2 0 0 1 12 5.8" stroke="#ffffff" stroke-width="1.6" stroke-linecap="round" fill="none"/>
            <path d="M 8.2 9.6 A 4.8 4.8 0 0 1 11.6 7.4" stroke="currentColor" stroke-width="1.0" stroke-linecap="round" stroke-opacity="0.6" fill="none"/>
            <line x1="12" y1="1.8" x2="12" y2="4.2" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
            <line x1="12" y1="19.8" x2="12" y2="22.2" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
            <line x1="1.8" y1="12" x2="4.2" y2="12" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
            <line x1="19.8" y1="12" x2="22.2" y2="12" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
            <circle cx="12" cy="12" r="1.1" fill="currentColor"/>
          </svg>
          <span class="brand-name">{app_name}</span>
          <span class="brand-version" id="brand-version-badge" title="{app_name} {app_version}">{app_version}</span>
        </div>
        <div class="project-title-box">
          <div class="project-title">
            <span id="project-title-text" data-i18n="appTitle">Demo Model</span>
          </div>
          <div class="project-subtitle" id="project-subtitle-text" data-i18n="appSubtitle">
            Contemporary 2-storey timber residence | Gabled roof, cantilevered balcony terrace, glass curtain wall, sloped site
          </div>
        </div>
      </div>
      
      <!-- CENTER: View Presets & Standalone Persp/Ortho Button (Dynamically centered over 3D Viewport) -->
      <div class="nav-center-views" id="nav-center-views">
        <div class="btn-group view-presets-group">
          <button class="tool-btn" id="btn-view-iso" data-i18n="viewIso" title="Isometric View">Iso</button>
          <button class="tool-btn" id="btn-view-plan" data-i18n="viewPlan" title="Top Plan View">Plan</button>
          <button class="tool-btn" id="btn-view-north" data-i18n="viewNorth" title="North Elevation">N</button>
          <button class="tool-btn" id="btn-view-south" data-i18n="viewSouth" title="South Elevation">S</button>
          <button class="tool-btn" id="btn-view-east" data-i18n="viewEast" title="East Elevation">E</button>
          <button class="tool-btn" id="btn-view-west" data-i18n="viewWest" title="West Elevation">W</button>
        </div>
        
        <div class="btn-group">
          <button class="tool-btn" id="btn-view-proj" title="Perspective View (Click to switch to Orthogonal)">
            <svg class="proj-icon" id="btn-view-proj-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
              <polygon points="12 2 20.5 6 12 9 3.5 6" />
              <polyline points="3.5 6 3.5 14.5 12 22.5 20.5 14.5 20.5 6" />
              <line x1="12" y1="9" x2="12" y2="22.5" />
            </svg>
            <span class="proj-text" id="btn-view-proj-text" data-i18n="camProjPersp">Persp</span>
          </button>
        </div>

        <div class="btn-group" id="view-history-group">
          <button class="tool-btn" id="btn-view-undo" title="Previous View (Undo Navigation)" data-i18n-title="viewUndoTitle" disabled>
            <svg class="nav-arrow-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M9 14 4 9l5-5"/>
              <path d="M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5v0a5.5 5.5 0 0 1-5.5 5.5H11"/>
            </svg>
          </button>
          <button class="tool-btn" id="btn-view-redo" title="Next View (Redo Navigation)" data-i18n-title="viewRedoTitle" disabled>
            <svg class="nav-arrow-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="m15 14 5-5-5-5"/>
              <path d="M20 9H9.5A5.5 5.5 0 0 0 4 14.5v0A5.5 5.5 0 0 0 9.5 20H13"/>
            </svg>
          </button>
        </div>
      </div>

      <div class="nav-right">
        <!-- Snapping Control Group (To the left of Tools) -->
        <div class="snap-toolbar-container" id="snap-toolbar-container">
          <!-- Collapsible Flyout (Expands to the left) -->
          <div class="snap-flyout" id="snap-flyout">
            <button type="button" class="snap-toggle-btn" id="btn-snap-edge" title="Snap to nearest point on feature edges (⧗)" data-i18n-title="snapTipEdge">
              <svg viewBox="0 0 16 16" class="snap-btn-icon"><polygon points="3,3 13,3 3,13 13,13" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>
              <span data-i18n="snapEdge">Edge</span>
            </button>
            <button type="button" class="snap-toggle-btn active" id="btn-snap-center" title="Snap to circle & arc centers (⨁)" data-i18n-title="snapTipCenter">
              <svg viewBox="0 0 16 16" class="snap-btn-icon"><circle cx="8" cy="8" r="5.5" fill="none" stroke="currentColor" stroke-width="1.6"/><line x1="8" y1="1" x2="8" y2="15" stroke="currentColor" stroke-width="1.4"/><line x1="1" y1="8" x2="15" y2="8" stroke="currentColor" stroke-width="1.4"/></svg>
              <span data-i18n="snapCenter">Center</span>
            </button>
            <button type="button" class="snap-toggle-btn active" id="btn-snap-mid" title="Snap to feature edge midpoints (△)" data-i18n-title="snapTipMid">
              <svg viewBox="0 0 16 16" class="snap-btn-icon"><polygon points="8,2.5 14,13.5 2,13.5" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>
              <span data-i18n="snapMidpoint">Mid</span>
            </button>
            <button type="button" class="snap-toggle-btn active" id="btn-snap-end" title="Snap to vertices & corners (□)" data-i18n-title="snapTipEnd">
              <svg viewBox="0 0 16 16" class="snap-btn-icon"><rect x="3" y="3" width="10" height="10" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>
              <span data-i18n="snapEndpoint">End</span>
            </button>
          </div>
          <!-- Snap Master Button (Reflects expanded/collapsed state like Tools, with Snap label) -->
          <button type="button" class="tool-btn" id="btn-tool-snap" title="3D Object Snapping (Hold Alt to bypass)" data-i18n-title="snapTitle">
            <svg viewBox="0 0 24 24" class="snap-magnet-icon" style="width:14px;height:14px;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round">
              <path d="M4 11.5 L10.5 5 C14.5 1 20 5.5 19.5 10.5 L13 17 L10.5 14.5 L15.5 9.5 C16 8 14.8 6.8 13.5 7 L8 12.5 Z"></path>
              <path d="M4 11.5 v3.5 L6.5 17"></path>
              <path d="M10.5 14.5 v3.5 L13 20.5 v-3.5"></path>
              <path d="M13 20.5 L17.5 16 C20 13.5 20 10 19.5 10.5"></path>
              <line x1="5.8" y1="10" x2="8.2" y2="12.2"></line>
              <line x1="12" y1="16" x2="14.2" y2="13.8"></line>
            </svg>
            <span data-i18n="toolSnap">Snap</span>
          </button>
        </div>

        <!-- Tools Group -->
        <button class="tool-btn" id="btn-tool-tools" data-i18n="toolTools" title="Architectural & Simulation Tools" data-i18n-title="toolsTitle">
          <svg viewBox="0 0 24 24" style="width:14px;height:14px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>
          <span data-i18n="toolTools">Tools</span>
        </button>
        
        <div class="divider"></div>
        
        <!-- Language & Theme Switcher & File Actions -->
        <button class="tool-btn" id="btn-lang-toggle" title="Switch English / 中文">🌐 中文</button>
        <button class="tool-btn" id="btn-theme-toggle" title="Switch Theme (Dark / Light)" data-i18n-title="themeToggleTitle">
          <svg id="theme-icon-sun" class="theme-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:none;width:14px;height:14px;">
            <circle cx="12" cy="12" r="5"></circle>
            <line x1="12" y1="1" x2="12" y2="3"></line>
            <line x1="12" y1="21" x2="12" y2="23"></line>
            <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line>
            <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line>
            <line x1="1" y1="12" x2="3" y2="12"></line>
            <line x1="21" y1="12" x2="23" y2="12"></line>
            <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line>
            <line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line>
          </svg>
          <svg id="theme-icon-moon" class="theme-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:14px;height:14px;">
            <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path>
          </svg>
        </button>
        <button class="tool-btn" id="btn-load-demo" data-i18n="loadDemo" title="Reload Demo Model">Demo</button>
        <button class="btn-primary" id="btn-tool-compare" title="Model Comparison Mode" data-i18n-title="toolCompareTitle">
          <svg viewBox="0 0 24 24" style="width:14px;height:14px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round">
            <path d="M9 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h4"/>
            <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/>
            <path d="M12 2v20"/>
          </svg>
          <span data-i18n="toolCompare">Compare</span>
        </button>
        <div class="split-btn-group" id="open-file-group">
          <button class="btn-primary split-main-btn" id="btn-open-file" title="Open Model" data-i18n-title="openFile">
            <svg style="width:14px;height:14px;fill:currentColor" viewBox="0 0 24 24"><path d="M20 6h-8l-2-2H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2zm0 12H4V8h16v10z"/></svg>
            <span data-i18n="openFile">Open Model</span>
          </button>
          <button class="btn-primary split-arrow-btn" id="btn-open-dropdown" title="File Options" aria-haspopup="true">▾</button>
          <div class="open-file-dropdown" id="open-file-dropdown" style="display:none">
            <div class="open-dropdown-item" id="menu-open-folder">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path></svg>
              <span data-i18n="openFolder">Open Folder (3D Tiles / Point Cloud)...</span>
            </div>
            <div style="height:1px;background:rgba(255,255,255,0.1);margin:4px 0;"></div>
            <div class="open-dropdown-item" id="menu-append-file">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="9"></circle><line x1="12" y1="8" x2="12" y2="16"></line><line x1="8" y1="12" x2="16" y2="12"></line></svg>
              <span data-i18n="appendFile">Append File to Scene...</span>
            </div>
            <div class="open-dropdown-item" id="menu-append-folder">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path><line x1="12" y1="11" x2="12" y2="17"></line><line x1="9" y1="14" x2="15" y2="14"></line></svg>
              <span data-i18n="appendFolder">Append Folder to Scene...</span>
            </div>{online_menu_item_html}
          </div>
        </div>
        <button class="tool-btn icon-circle-btn" id="btn-top-shortcuts-hud" title="Keyboard Shortcuts (?)" data-i18n-title="shortcutsViewHudBtn" aria-label="Shortcuts">
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <rect x="2" y="4" width="20" height="16" rx="2" ry="2"></rect>
            <line x1="6" y1="8" x2="6" y2="8"></line>
            <line x1="10" y1="8" x2="10" y2="8"></line>
            <line x1="14" y1="8" x2="14" y2="8"></line>
            <line x1="18" y1="8" x2="18" y2="8"></line>
            <line x1="6" y1="12" x2="6" y2="12"></line>
            <line x1="10" y1="12" x2="10" y2="12"></line>
            <line x1="14" y1="12" x2="14" y2="12"></line>
            <line x1="18" y1="12" x2="18" y2="12"></line>
            <line x1="7" y1="16" x2="17" y2="16"></line>
          </svg>
        </button>
        <button class="tool-btn icon-circle-btn" id="btn-help-guide" title="Help & Guide" data-i18n-title="helpGuideTitle" aria-label="Help">
          <svg class="help-btn-svg" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
            <path class="help-question-mark" d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"></path>
            <circle class="help-question-dot" cx="12" cy="17" r="0.9" fill="currentColor" stroke="none"></circle>
          </svg>
        </button>
        <input type="file" id="file-input" accept=".ifc,.glb,.gltf,.fbx,.dae,.obj,.mtl,.json,.bin,.b3dm,.cmpt,.3mx,.3mxb,.las,.laz,.png,.jpg,.jpeg,.webp,.bmp,.tga" multiple style="display:none">
        <input type="file" id="folder-input" webkitdirectory directory multiple style="display:none">
      </div>
    </header>

    <!-- STICKY TOP COMPARE BANNER -->
    <div id="compare-status-banner">
      <div class="banner-pulse-dot"></div>
      <span style="font-weight:700;color:var(--accent)" data-i18n="compareStatusBanner">Model Comparison Active</span>
      <div class="banner-files-text">
        <span class="banner-badge-new" id="banner-file-new">New.ifc</span>
        <span style="color:var(--text-muted);font-size:11px">&rarr;</span>
        <span class="banner-badge-old" id="banner-file-old">Old.ifc</span>
      </div>
      <button class="banner-exit-btn" id="btn-banner-exit-compare" title="Exit Model Comparison">
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <line x1="18" y1="6" x2="6" y2="18"></line>
          <line x1="6" y1="6" x2="18" y2="18"></line>
        </svg>
        <span data-i18n="compareExitBtn">Exit Compare</span>
      </button>
    </div>

    <!-- WORKSPACE -->
    <main id="workspace">
      <!-- LEFT SIDEBAR: Model Hierarchy, Sectioning & Lighting -->
      <aside class="sidebar" id="left-sidebar">
        <!-- Drag-to-Resize Handle on Right Edge -->
        <div class="sidebar-resizer" id="left-sidebar-resizer" title="Drag to resize panel"></div>

        <!-- Left Sidebar Header -->
        <div class="sidebar-header" id="left-sidebar-header">
          <button class="header-icon-btn" id="btn-tree-collapse" title="Collapse Model Hierarchy" data-i18n-title="collapseTree">
            <svg id="icon-tree-collapse-dock" width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
              <rect x="2" y="2" width="12" height="12" rx="2" />
              <line x1="6" y1="2" x2="6" y2="14" />
              <polyline points="9 6 7 8 9 10" />
            </svg>
          </button>
          <span class="sidebar-title" data-i18n="modelHierarchyHeader">MODEL HIERARCHY</span>
        </div>

        <div class="tabs-header-container sidebar-tabs-container" id="sidebar-tabs-container">
          <!-- Edge Gradient Shadows -->
          <div class="tabs-edge-shadow shadow-left" id="sidebar-tabs-shadow-left"></div>
          <button type="button" class="tabs-chevron-btn chevron-left" id="sidebar-tabs-chevron-left" title="Scroll left">
            <svg width="10" height="10" viewBox="0 0 16 16" fill="currentColor">
              <path d="M11 2L4 8L11 14Z" />
            </svg>
          </button>

          <div class="sidebar-tabs-nav" id="sidebar-tabs-nav">
            <button class="tab-btn active" data-tab="tab-struct-content" data-i18n="tabStructures">Structures</button>
            <button class="tab-btn" data-tab="tab-levels-content" data-i18n="tabLevels">Levels</button>
            <button class="tab-btn" data-tab="tab-elem-content" data-i18n="tabElements">Elements</button>
          </div>

          <div class="tabs-edge-shadow shadow-right" id="sidebar-tabs-shadow-right"></div>
          <button type="button" class="tabs-chevron-btn chevron-right" id="sidebar-tabs-chevron-right" title="Scroll right">
            <svg width="10" height="10" viewBox="0 0 16 16" fill="currentColor">
              <path d="M5 2L12 8L5 14Z" />
            </svg>
          </button>
        </div>

        <!-- Unified Content Panel below tabs -->
        <div class="sidebar-tab-content-panel" id="sidebar-tab-content-panel">

        <!-- TAB 1: Structures -->
        <div class="tab-content active" id="tab-struct-content">
          <div class="sidebar-search-row">
            <div class="search-input-box">
              <svg class="search-icon" viewBox="0 0 24 24"><path d="M15.5 14h-.79l-.28-.27C15.41 12.59 16 11.11 16 9.5 16 5.91 13.09 3 9.5 3S3 5.91 3 9.5 5.91 16 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/></svg>
              <input type="text" class="search-input" id="tree-search-input" placeholder="Filter elements..." data-i18n-placeholder="searchPlaceholder">
            </div>
          </div>
          <div style="display:flex;gap:4px;flex-shrink:0;">
            <button class="small-btn" id="btn-struct-expand-all" data-i18n="expandAll" style="flex:1">Expand All</button>
            <button class="small-btn" id="btn-struct-collapse-all" data-i18n="collapseAll" style="flex:1">Collapse All</button>
            <button class="small-btn" id="btn-show-all" data-i18n="showAll" style="flex:1">Show All</button>
            <button class="small-btn" id="btn-hide-all" data-i18n="hideAll" style="flex:1">Hide All</button>
            <button class="small-btn" id="btn-reset-opacity" data-i18n="resetOpacity">Reset Opacity</button>
          </div>
          <div style="font-size:10px;color:var(--text-muted);line-height:1.3" data-i18n="opacityLabel">
            Opacity makes a building see-through without hiding it.
          </div>
          <div class="tree-container" id="tree-structures"></div>
        </div>

        <!-- TAB 2: Levels -->
        <div class="tab-content" id="tab-levels-content">
          <div style="display:flex;gap:4px;flex-shrink:0;">
            <button class="small-btn" id="btn-levels-expand-all" data-i18n="expandAll" style="flex:1">Expand All</button>
            <button class="small-btn" id="btn-levels-collapse-all" data-i18n="collapseAll" style="flex:1">Collapse All</button>
            <button class="small-btn" id="btn-levels-show-all" data-i18n="showAll" style="flex:1">Show All</button>
            <button class="small-btn" id="btn-levels-hide-all" data-i18n="hideAll" style="flex:1">Hide All</button>
          </div>
          <div class="tree-container" id="tree-levels"></div>
        </div>

        <!-- TAB 3: Elements Categories -->
        <div class="tab-content" id="tab-elem-content">
          <div style="display:flex;gap:4px;flex-shrink:0;">
            <button class="small-btn" id="btn-elem-expand-all" data-i18n="expandAll" style="flex:1">Expand All</button>
            <button class="small-btn" id="btn-elem-collapse-all" data-i18n="collapseAll" style="flex:1">Collapse All</button>
            <button class="small-btn" id="btn-elem-show-all" data-i18n="showAll" style="flex:1">Show All</button>
            <button class="small-btn" id="btn-elem-hide-all" data-i18n="hideAll" style="flex:1">Hide All</button>
          </div>
          <div class="tree-container" id="tree-elements"></div>
        </div>
        </div>
      </aside>

      <!-- 3D VIEWPORT -->
      <section id="viewport-container">
        <canvas id="canvas3d"></canvas>

        <!-- 2D Measurement Callouts & Leader Lines Overlay -->
        <div id="measure-callouts-layer" class="measure-callouts-layer">
          <svg id="measure-leader-svg" class="measure-leader-svg"></svg>
          <div id="measure-callouts-list" class="measure-callouts-list"></div>
        </div>

        <!-- 3D Snapping HUD Tooltip Floating Tag -->
        <div id="snap-hud-tooltip" class="snap-hud-tooltip" style="display:none">
          <span class="snap-hud-icon" id="snap-hud-icon">□</span>
          <span class="snap-hud-text" id="snap-hud-text">Endpoint</span>
        </div>

        <!-- Section Box Rotation Floating Angle Badge -->
        <div id="sec-box-rot-tooltip" class="sec-box-rot-tooltip" style="display:none">0°</div>
        
        <!-- Viewport Watermark Logo (Bottom-Left) -->
        <img class="viewport-watermark-logo" src="{logo_ww_b64}" alt="WW Logo" width="32" height="32" draggable="false">{online_attribution_html}

        <!-- Compass Orientation Gizmo (True 3D WebGL) -->
        <div id="compass-container" title="3D Compass: Click N/S/E/W/TOP or Drag to Orbit">
          <canvas id="compass-canvas3d" width="110" height="110"></canvas>
        </div>

        <!-- Drag & Drop Overlay (Single full-screen when empty, Split halves when models exist) -->
        <div id="dropzone-overlay">
          <div class="dropzone-single" id="dropzone-single">
            <svg class="drop-icon" viewBox="0 0 24 24"><path d="M19.35 10.04C18.67 6.59 15.64 4 12 4 9.11 4 6.6 5.64 5.35 8.04 2.34 8.36 0 10.91 0 14c0 3.31 2.69 6 6 6h13c2.76 0 5-2.24 5-5 0-2.64-2.05-4.78-4.65-4.96zM14 13v4h-4v-4H7l5-5 5 5h-3z"/></svg>
            <div style="font-size:16px;font-weight:700" data-i18n="dropText">Drop IFC, GLTF/GLB, FBX, DAE, OBJ, Point Cloud, 3D Tiles or 3MX Folder to view</div>
          </div>
          <div class="dropzone-split-container" id="dropzone-split-container" style="display:none">
            <div class="dropzone-half dropzone-top" id="dropzone-zone-top">
              <svg class="drop-icon-sm" viewBox="0 0 24 24"><path d="M19.35 10.04C18.67 6.59 15.64 4 12 4 9.11 4 6.6 5.64 5.35 8.04 2.34 8.36 0 10.91 0 14c0 3.31 2.69 6 6 6h13c2.76 0 5-2.24 5-5 0-2.64-2.05-4.78-4.65-4.96zM14 13v4h-4v-4H7l5-5 5 5h-3z"/></svg>
              <div class="dropzone-zone-text">
                <div class="dropzone-title" data-i18n="dropNewTitle">Open in New Scene</div>
                <div class="dropzone-subtitle" data-i18n="dropNewDesc">Clear current scene and load as a new project</div>
              </div>
            </div>
            <div class="dropzone-half dropzone-bottom" id="dropzone-zone-bottom">
              <svg class="drop-icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="9"></circle><line x1="12" y1="8" x2="12" y2="16"></line><line x1="8" y1="12" x2="16" y2="12"></line></svg>
              <div class="dropzone-zone-text">
                <div class="dropzone-title" data-i18n="dropAppendTitle">Append to Current Scene</div>
                <div class="dropzone-subtitle" data-i18n="dropAppendDesc">Keep existing models & point clouds, display together</div>
              </div>
            </div>
          </div>
        </div>

        <!-- FLOATING TOOLS PANEL (Sectioning, Sun & Light, Camera, Measure) -->
        <div id="floating-tools-panel" class="floating-tools-panel" style="display:none">
          <!-- Floating Tools Header with 4 Tabs and Close Button -->
          <div class="floating-tools-header">
            <div class="floating-tools-tabs-nav" id="floating-tools-tabs-nav">
              <button class="tool-tab-btn active" data-tool-tab="tab-section-content" data-i18n="tabSection">Sectioning</button>
              <button class="tool-tab-btn" data-tool-tab="tab-light-content" data-i18n="tabLighting">Sun &amp; Light</button>
              <button class="tool-tab-btn" data-tool-tab="tab-camera-content" data-i18n="tabCamera">Camera</button>
              <button class="tool-tab-btn" data-tool-tab="tab-measure-content" data-i18n="tabMeasure">Measure</button>
            </div>
            <button class="floating-tools-close-btn" id="btn-floating-tools-close" title="Close Tools Panel" data-i18n-title="closeTools">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                <line x1="18" y1="6" x2="6" y2="18"></line>
                <line x1="6" y1="6" x2="18" y2="18"></line>
              </svg>
            </button>
          </div>

          <!-- Floating Tools Body -->
          <div class="floating-tools-body" id="floating-tools-body">
            <!-- TAB 1: Sectioning / Clipping -->
            <div class="tool-tab-content active" id="tab-section-content">
              <div class="control-section">
                <div class="control-title">
                  <span data-i18n="secTitle">Model Section / Clipping</span>
                  <label class="toggle-switch">
                    <input type="checkbox" id="sec-active-chk">
                    <span class="slider-switch"></span>
                  </label>
                </div>
                
                <div class="control-row clipping-mode-row">
                  <span class="control-label" data-i18n="secMode">Clipping Mode</span>
                  <div class="segmented-control" id="sec-mode-segmented">
                    <button type="button" class="segment-btn active" id="sec-mode-btn-plane" data-mode="plane" data-i18n="secPlane">Section Plane</button>
                    <button type="button" class="segment-btn" id="sec-mode-btn-box" data-mode="box" data-i18n="secBox">Section Box</button>
                  </div>
                </div>

                <div class="control-row">
                  <span class="control-label" data-i18n="secShowHelpers">Show Section Plane / Box</span>
                  <label class="toggle-switch">
                    <input type="checkbox" id="sec-show-helpers-chk" checked>
                    <span class="slider-switch"></span>
                  </label>
                </div>

                <div class="control-row">
                  <span class="control-label" data-i18n="secShowWireframe">Show Cut-away Wireframe</span>
                  <label class="toggle-switch">
                    <input type="checkbox" id="sec-wireframe-chk">
                    <span class="slider-switch"></span>
                  </label>
                </div>
              </div>

              <!-- Plane Controls -->
              <div class="control-section" id="sec-plane-controls">
                <div class="control-row">
                  <span class="control-label" data-i18n="secAxis">Section Axis</span>
                  <div class="segmented-control axis-segmented" id="sec-axis-segmented">
                    <button type="button" class="segment-btn axis-btn-x" id="sec-axis-btn-x" data-axis="X" data-i18n="secAxisXBtn">X Easting</button>
                    <button type="button" class="segment-btn axis-btn-y" id="sec-axis-btn-y" data-axis="Y" data-i18n="secAxisYBtn">Y Northing</button>
                    <button type="button" class="segment-btn axis-btn-z active" id="sec-axis-btn-z" data-axis="Z" data-i18n="secAxisZBtn">Z Elevation</button>
                  </div>
                </div>
                <div class="control-row">
                  <span class="control-label" data-i18n="secOffset">Slice Position</span>
                  <input type="range" min="0" max="1" step="0.005" value="0.5" class="range-slider" id="sec-offset-slider">
                </div>
                <div style="display:flex;gap:8px;margin-top:6px;">
                  <button class="small-btn" id="sec-invert-btn" data-i18n="secInvert" style="flex:1">Flip Direction</button>
                  <button class="small-btn" id="sec-reset-btn" data-i18n="secReset" style="flex:1">Reset Section</button>
                </div>

                <div class="control-row" style="margin-top:8px;">
                  <span class="control-label" data-i18n="secPlaneRotate">Plane Orientation</span>
                  <span class="control-value" id="sec-plane-rot-val">0°</span>
                </div>
                <div style="display:flex;gap:4px;margin-top:4px;">
                  <button class="small-btn" id="sec-plane-align-z" style="flex:1" data-i18n="secPlaneAlignZ">Align Z</button>
                  <button class="small-btn" id="sec-plane-align-x" style="flex:1" data-i18n="secPlaneAlignX">Align X</button>
                  <button class="small-btn" id="sec-plane-align-y" style="flex:1" data-i18n="secPlaneAlignY">Align Y</button>
                  <button class="small-btn" id="sec-plane-rot-reset" style="flex:1" data-i18n="secRotReset">Reset 0°</button>
                </div>
                <div class="control-row" style="margin-top:8px;">
                  <span class="control-label" data-i18n="secSnap5Deg">5° Rotation Snap</span>
                  <label class="toggle-switch">
                    <input type="checkbox" id="sec-plane-snap-chk" checked>
                    <span class="slider-switch"></span>
                  </label>
                </div>
                <div style="font-size:10.5px;color:var(--text-muted);margin-top:8px;line-height:1.4" data-i18n="secPlaneGizmoTip">
                  💡 Tip: Drag arrow to move plane; drag colored rings to rotate tilt angles.
                </div>
              </div>

              <!-- Box Controls (Section Box) -->
              <div class="control-section" id="sec-box-controls" style="display:none">
                <div class="control-title" data-i18n="secBox">Section Box</div>
                
                <div class="control-row">
                  <span class="control-label" data-i18n="secBoxRangeX">X Range (East - West / Easting)</span>
                </div>
                <div style="display:flex;gap:6px;align-items:center">
                  <input type="range" min="0" max="1" step="0.01" value="0.0" class="range-slider" id="sec-box-minx" title="Min X">
                  <input type="range" min="0" max="1" step="0.01" value="1.0" class="range-slider" id="sec-box-maxx" title="Max X">
                </div>

                <div class="control-row" style="margin-top:6px;">
                  <span class="control-label" data-i18n="secBoxRangeY">Y Range (North - South / Northing)</span>
                </div>
                <div style="display:flex;gap:6px;align-items:center">
                  <input type="range" min="0" max="1" step="0.01" value="0.0" class="range-slider" id="sec-box-miny" title="Min Y">
                  <input type="range" min="0" max="1" step="0.01" value="1.0" class="range-slider" id="sec-box-maxy" title="Max Y">
                </div>

                <div class="control-row" style="margin-top:6px;">
                  <span class="control-label" data-i18n="secBoxRangeZ">Z Range (Elevation / RL Height)</span>
                </div>
                <div style="display:flex;gap:6px;align-items:center">
                  <input type="range" min="0" max="1" step="0.01" value="0.0" class="range-slider" id="sec-box-minz" title="Min Z">
                  <input type="range" min="0" max="1" step="0.01" value="1.0" class="range-slider" id="sec-box-maxz" title="Max Z">
                </div>

                <div style="display:flex;gap:8px;margin-top:8px;">
                  <button class="small-btn" id="sec-box-reset-btn" data-i18n="secBoxReset" style="flex:1">Reset Section Box</button>
                  <button class="small-btn" id="sec-box-toggle-vis-btn" data-i18n="menuHideSectionBox" style="flex:1">Hide Section Box</button>
                </div>

                <!-- Section Box Rotation Controls -->
                <div class="control-row" style="margin-top:10px;">
                  <span class="control-label" data-i18n="secBoxRotate">Rotate Section Box</span>
                  <span class="control-value" id="sec-box-rot-val">0°</span>
                </div>
                <input type="range" min="0" max="360" step="1" value="0" class="range-slider" id="sec-box-rot-slider">
                <div style="display:flex;gap:4px;margin-top:6px;">
                  <button class="small-btn" id="sec-box-rot-ccw" style="flex:1">-45°</button>
                  <button class="small-btn" id="sec-box-rot-cw" style="flex:1">+45°</button>
                  <button class="small-btn" id="sec-box-rot-90" style="flex:1">+90°</button>
                  <button class="small-btn" id="sec-box-rot-reset" style="flex:1" data-i18n="secRotReset">Reset 0°</button>
                </div>
                <div class="control-row" style="margin-top:8px;">
                  <span class="control-label" data-i18n="secSnap5Deg">5° Rotation Snap</span>
                  <label class="toggle-switch">
                    <input type="checkbox" id="sec-box-snap-chk" checked>
                    <span class="slider-switch"></span>
                  </label>
                </div>
                <div style="font-size:10.5px;color:var(--text-muted);margin-top:8px;line-height:1.4" data-i18n="secBoxGizmoTip">
                  💡 Tip: Drag face arrows outward/inward to resize Section Box; drag midpoint gold rings to rotate.
                </div>
              </div>
            </div>

            <!-- TAB 2: Sun & Light -->
            <div class="tool-tab-content" id="tab-light-content">
              <div class="control-section">
                <div class="control-title" data-i18n="lightTitle">Lighting &amp; Solar Simulation</div>
                <div class="control-row light-mode-row">
                  <span class="control-label" data-i18n="lightMode">Light Mode</span>
                  <div class="segmented-control" id="light-mode-segmented">
                    <button type="button" class="segment-btn active" id="light-mode-btn-solar" data-mode="singapore" data-i18n="lightSolar">Singapore Solar</button>
                    <button type="button" class="segment-btn" id="light-mode-btn-custom" data-mode="custom" data-i18n="lightCustom">Custom Light</button>
                  </div>
                </div>
              </div>

              <!-- Singapore Real Solar Controls -->
              <div class="control-section" id="solar-sg-controls">
                <div style="font-size:10.5px;color:var(--accent);line-height:1.4">
                  Geographic: Singapore (Lat: 1.3521° N, Lon: 103.8198° E, SST UTC+8)
                </div>
                <div class="control-row">
                  <span class="control-label" data-i18n="lightDate">Date</span>
                  <input type="date" class="date-input" id="solar-date-input" value="2026-09-29">
                </div>
                <div class="control-row">
                  <span class="control-label" data-i18n="lightTime">Time of Day</span>
                  <span class="control-value" id="solar-time-val">13:08</span>
                </div>
                <input type="range" min="0" max="1440" step="5" value="788" class="range-slider" id="solar-time-slider">
                
                <!-- Quick Presets -->
                <div style="display:grid;grid-template-columns:1fr 1fr;gap:4px;margin-top:6px;">
                  <button class="small-btn" id="btn-preset-dawn" data-i18n="lightDawn">Dawn (06:45)</button>
                  <button class="small-btn" id="btn-preset-noon" data-i18n="lightNoon">Noon (13:08)</button>
                  <button class="small-btn" id="btn-preset-afternoon" data-i18n="lightAfternoon">Afternoon (16:30)</button>
                  <button class="small-btn" id="btn-preset-sunset" data-i18n="lightSunset">Sunset (19:15)</button>
                </div>
                <button class="small-btn" id="btn-preset-night" data-i18n="lightNight">Night (22:00)</button>
                
                <div style="background:var(--bg-panel);padding:8px;border-radius:4px;border:1px solid var(--border-color);margin-top:4px;font-size:11px">
                  <div style="display:flex;justify-content:space-between;margin-bottom:4px">
                    <span style="color:var(--text-muted)" data-i18n="lightAzimuth">Azimuth:</span>
                    <span id="solar-az-val" style="color:var(--text-primary)">142.1°</span>
                  </div>
                  <div style="display:flex;justify-content:space-between;margin-bottom:4px">
                    <span style="color:var(--text-muted)" data-i18n="lightElevation">Elevation:</span>
                    <span id="solar-el-val" style="color:var(--text-primary)">62.4°</span>
                  </div>
                  <div id="solar-status-msg" style="color:var(--accent);font-size:10.5px">Daylight active</div>
                </div>

                <button class="small-btn" id="btn-solar-play" data-i18n="lightPlay" style="margin-top:4px">
                  Play 24h Timelapse
                </button>
              </div>

              <!-- Custom Lighting Controls -->
              <div class="control-section" id="solar-custom-controls" style="display:none">
                <div class="control-row">
                  <span class="control-label" data-i18n="lightAzimuth">Azimuth (0-360°)</span>
                  <input type="range" min="0" max="360" value="145" class="range-slider" id="light-custom-az">
                </div>
                <div class="control-row">
                  <span class="control-label" data-i18n="lightElevation">Elevation (0-90°)</span>
                  <input type="range" min="0" max="90" value="55" class="range-slider" id="light-custom-el">
                </div>
                <div class="control-row">
                  <span class="control-label" data-i18n="lightIntensity">Sun Intensity</span>
                  <input type="range" min="0" max="3.0" step="0.1" value="2.0" class="range-slider" id="light-custom-int">
                </div>
                <div class="control-row">
                  <span class="control-label" data-i18n="lightAmbient">Ambient Light</span>
                  <input type="range" min="0" max="2.0" step="0.1" value="0.3" class="range-slider" id="light-custom-amb">
                </div>
              </div>
            </div>

            <!-- TAB 3: Camera & Far Distance Settings -->
            <div class="tool-tab-content" id="tab-camera-content">
              <div class="control-section">
                <div class="control-title" data-i18n="cameraTitle">Camera &amp; Far Distance</div>
                <div class="control-row">
                  <span class="control-label" data-i18n="viewDistance">Visible Distance</span>
                  <span class="control-value" id="side-dist-display">5,000 m (5 km)</span>
                </div>
                <input type="range" min="200" max="10000" step="100" value="5000" class="range-slider" id="side-dist-slider">
                
                <!-- Quick Distance Presets -->
                <div class="preset-dist-grid">
                  <button class="small-btn" id="btn-dist-1k">1 km</button>
                  <button class="small-btn" id="btn-dist-2k">2 km</button>
                  <button class="small-btn" id="btn-dist-3k">3 km</button>
                  <button class="small-btn" id="btn-dist-5k">5 km</button>
                  <button class="small-btn" id="btn-dist-8k">8 km</button>
                  <button class="small-btn" id="btn-dist-max">10 km (Max)</button>
                </div>
              </div>

              <div class="control-section">
                <div class="control-title">
                  <span data-i18n="fogTitle">Atmospheric Depth Fog</span>
                  <label class="toggle-switch">
                    <input type="checkbox" id="fog-toggle-chk" checked>
                    <span class="slider-switch"></span>
                  </label>
                </div>
                <div style="font-size:10.5px;color:var(--text-muted);line-height:1.4">
                  Dynamically scales with visible distance so distant landscape fades naturally into horizon without obscuring models.
                </div>
              </div>

              <div class="control-section">
                <div class="control-row">
                  <span class="control-label" data-i18n="camFov">Field of View (FOV)</span>
                  <span class="control-value" id="cam-fov-val">45°</span>
                </div>
                <input type="range" min="25" max="85" step="1" value="45" class="range-slider" id="cam-fov-slider">
                <div style="display:flex;justify-content:space-between;font-size:10px;color:var(--text-muted);margin-top:2px;">
                  <span>Telephoto (25°)</span>
                  <span>Wide (85°)</span>
                </div>
              </div>

              <div class="control-section">
                <div class="control-title" data-i18n="camPosition">Camera State</div>
                <table class="cam-prop-table">
                  <tr>
                    <td data-i18n="camPosition">Camera Pos</td>
                    <td id="cam-pos-readout">220, 180, 260</td>
                  </tr>
                  <tr>
                    <td data-i18n="camTarget">Orbit Pivot</td>
                    <td id="cam-pivot-readout">0, 1.9, 0</td>
                  </tr>
                  <tr>
                    <td data-i18n="camDistToTarget">Pivot Dist</td>
                    <td id="cam-dist-readout">384.2 m</td>
                  </tr>
                </table>
                <button class="small-btn" id="btn-cam-reset" data-i18n="resetCamera" style="margin-top:8px;width:100%">
                  Fit &amp; Center Model
                </button>
              </div>
            </div>

            <!-- TAB 4: Measure -->
            <div class="tool-tab-content" id="tab-measure-content">
              <!-- Mode Selection Buttons -->
              <div class="control-section">
                <div class="control-title" data-i18n="measureModeActive">Measurement Mode</div>
                <div class="measure-mode-btn-grid" id="measure-mode-btn-grid">
                  <button type="button" class="measure-mode-btn active" id="btn-measure-mode-point" data-mode="point" title="Point Coordinates Measurement" data-i18n-title="measurePointTitle">
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                      <circle cx="12" cy="12" r="3"></circle>
                      <line x1="12" y1="2" x2="12" y2="6"></line>
                      <line x1="12" y1="18" x2="12" y2="22"></line>
                      <line x1="2" y1="12" x2="6" y2="12"></line>
                      <line x1="18" y1="12" x2="22" y2="12"></line>
                    </svg>
                    <span data-i18n="measurePoint">Point</span>
                  </button>

                  <button type="button" class="measure-mode-btn" id="btn-measure-mode-dist" data-mode="distance" title="Two-Point Distance Measurement" data-i18n-title="measureDistanceTitle">
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                      <line x1="4" y1="20" x2="20" y2="4"></line>
                      <circle cx="4" cy="20" r="2.5" fill="currentColor"></circle>
                      <circle cx="20" cy="4" r="2.5" fill="currentColor"></circle>
                    </svg>
                    <span data-i18n="measureDistance">Distance</span>
                  </button>

                  <button type="button" class="measure-mode-btn" id="btn-measure-mode-multi" data-mode="multipoint" title="Multi-point Cumulative Distance" data-i18n-title="measureMultiPointTitle">
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                      <polyline points="3 17 9 7 15 15 21 5"></polyline>
                      <circle cx="3" cy="17" r="1.8" fill="currentColor"></circle>
                      <circle cx="9" cy="7" r="1.8" fill="currentColor"></circle>
                      <circle cx="15" cy="15" r="1.8" fill="currentColor"></circle>
                      <circle cx="21" cy="5" r="1.8" fill="currentColor"></circle>
                    </svg>
                    <span data-i18n="measureMultiPoint">Multi-point</span>
                  </button>

                  <button type="button" class="measure-mode-btn" id="btn-measure-mode-angle" data-mode="angle" title="Three-point Angle Measurement" data-i18n-title="measureAngleTitle">
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                      <path d="M5 19h14"></path>
                      <path d="M5 19L15 6"></path>
                      <path d="M10 19a5 5 0 0 0-2.5-4.3"></path>
                    </svg>
                    <span data-i18n="measureAngle">Angle</span>
                  </button>

                  <button type="button" class="measure-mode-btn" id="btn-measure-mode-radius" data-mode="radius" title="Radius Measurement (Arc / Circle / Sphere)" data-i18n-title="measureRadiusTitle">
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                      <circle cx="12" cy="12" r="9"></circle>
                      <circle cx="12" cy="12" r="1.5" fill="currentColor"></circle>
                      <line x1="12" y1="12" x2="18.36" y2="5.64"></line>
                      <polyline points="14.5 5.64 18.36 5.64 18.36 9.5"></polyline>
                    </svg>
                    <span data-i18n="measureRadius">Radius</span>
                  </button>
                </div>
                <div class="measure-mode-hint" id="measure-mode-hint" data-i18n="measurePointHint">Click surface to move point | Drag point to probe live | Ctrl+Click: New point | Shift+Click: Delete</div>
              </div>

              <!-- Measurement Options Area -->
              <div class="control-section" id="measure-options-panel">
                <div class="control-title" data-i18n="measureOptionsTitle">Measurement Options</div>
                <div class="control-row">
                  <span class="control-label" data-i18n="measureUnit">Unit</span>
                  <select class="select-input" id="measure-unit-sel" style="width:110px;">
                    <option value="m" data-i18n="measureUnitM">Meters (m)</option>
                    <option value="mm" data-i18n="measureUnitMM">Millimeters (mm)</option>
                  </select>
                </div>
              </div>

              <!-- Measurement Results Area -->
              <div class="control-section" id="measure-results-panel">
                <div class="control-title" style="display:flex;justify-content:space-between;align-items:center;">
                  <span data-i18n="measureResultsTitle">Measurement Results</span>
                  <div style="display:inline-flex;align-items:center;gap:6px;">
                    <button type="button" class="small-btn measure-done-btn" id="btn-measure-multi-done" style="display:none;padding:2px 8px;font-size:10.5px;background:#0284c7;color:#fff;border-color:#38bdf8;" data-i18n="measureDoneBtn">Done</button>
                    <button type="button" class="small-btn" id="btn-measure-clear" data-i18n="measureClearBtn" style="padding:2px 8px;font-size:10.5px;">Clear</button>
                  </div>
                </div>
                
                <div class="measure-result-card" id="measure-result-card">
                  <!-- Point Measurement Result View -->
                  <div id="measure-result-point-view">
                    <div class="measure-result-primary">
                      <span class="measure-result-label" data-i18n="measureElevPrimary">Elevation (Z / RL)</span>
                      <div class="measure-val-box">
                        <span class="measure-result-val" id="measure-res-pt-elev">--</span>
                        <button type="button" class="measure-val-copy-btn" data-target="measure-res-pt-elev" title="Copy" data-i18n-title="measureCopyTooltip"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg></button>
                      </div>
                    </div>
                    <div class="measure-result-details" style="margin-top:6px;">
                      <div class="measure-detail-row">
                        <span class="measure-detail-label"><span class="measure-axis-x">X</span> <span data-i18n="measureCoordSuffixX">(Easting):</span></span>
                        <div class="measure-val-box">
                          <span class="measure-detail-val" id="measure-res-pt-x">--</span>
                          <button type="button" class="measure-val-copy-btn" data-target="measure-res-pt-x" title="Copy" data-i18n-title="measureCopyTooltip"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg></button>
                        </div>
                      </div>
                      <div class="measure-detail-row">
                        <span class="measure-detail-label"><span class="measure-axis-y">Y</span> <span data-i18n="measureCoordSuffixY">(Northing):</span></span>
                        <div class="measure-val-box">
                          <span class="measure-detail-val" id="measure-res-pt-y">--</span>
                          <button type="button" class="measure-val-copy-btn" data-target="measure-res-pt-y" title="Copy" data-i18n-title="measureCopyTooltip"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg></button>
                        </div>
                      </div>
                      <div class="measure-detail-row">
                        <span class="measure-detail-label"><span class="measure-axis-z">Z</span> <span data-i18n="measureCoordSuffixZ">(Elevation):</span></span>
                        <div class="measure-val-box">
                          <span class="measure-detail-val" id="measure-res-pt-z">--</span>
                          <button type="button" class="measure-val-copy-btn" data-target="measure-res-pt-z" title="Copy" data-i18n-title="measureCopyTooltip"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg></button>
                        </div>
                      </div>
                      <div class="measure-detail-row measure-slope-row" style="margin-top:2px;padding-top:4px;border-top:1px dashed var(--border-color);">
                        <span class="measure-detail-label" data-i18n="measureMaxSlope">Max Slope:</span>
                        <div class="measure-slope-badges">
                          <div class="measure-val-box">
                            <span class="measure-detail-val" id="measure-res-pt-slope-ratio" style="font-weight:600;">--</span>
                            <button type="button" class="measure-val-copy-btn" data-target="measure-res-pt-slope-ratio" title="Copy Ratio" data-i18n-title="measureCopyTooltip"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg></button>
                          </div>
                          <span class="measure-slope-sep">·</span>
                          <div class="measure-val-box">
                            <span class="measure-detail-val" id="measure-res-pt-slope-pct" style="font-weight:600;">--</span>
                            <button type="button" class="measure-val-copy-btn" data-target="measure-res-pt-slope-pct" title="Copy Grade %" data-i18n-title="measureCopyTooltip"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg></button>
                          </div>
                          <span class="measure-slope-sep">·</span>
                          <div class="measure-val-box">
                            <span class="measure-detail-val" id="measure-res-pt-slope-deg" style="font-weight:600;">--</span>
                            <button type="button" class="measure-val-copy-btn" data-target="measure-res-pt-slope-deg" title="Copy Angle" data-i18n-title="measureCopyTooltip"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg></button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  <!-- Distance Measurement Result View -->
                  <div id="measure-result-dist-view" style="display:none;">
                    <div class="measure-result-primary">
                      <span class="measure-result-label" data-i18n="measureResultDist">Direct Distance</span>
                      <div class="measure-val-box">
                        <span class="measure-result-val" id="measure-res-distance">--</span>
                        <button type="button" class="measure-val-copy-btn" data-target="measure-res-distance" title="Copy" data-i18n-title="measureCopyTooltip"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg></button>
                      </div>
                    </div>
                    <div class="measure-result-details" id="measure-result-details" style="margin-top:6px;">
                      <div class="measure-detail-row">
                        <span class="measure-detail-label"><span class="measure-axis-x">ΔX</span> <span data-i18n="measureCoordSuffixX">(Easting):</span></span>
                        <div class="measure-val-box">
                          <span class="measure-detail-val" id="measure-res-dx">--</span>
                          <button type="button" class="measure-val-copy-btn" data-target="measure-res-dx" title="Copy" data-i18n-title="measureCopyTooltip"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg></button>
                        </div>
                      </div>
                      <div class="measure-detail-row">
                        <span class="measure-detail-label"><span class="measure-axis-y">ΔY</span> <span data-i18n="measureCoordSuffixY">(Northing):</span></span>
                        <div class="measure-val-box">
                          <span class="measure-detail-val" id="measure-res-dy">--</span>
                          <button type="button" class="measure-val-copy-btn" data-target="measure-res-dy" title="Copy" data-i18n-title="measureCopyTooltip"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg></button>
                        </div>
                      </div>
                      <div class="measure-detail-row">
                        <span class="measure-detail-label"><span class="measure-axis-z">ΔZ</span> <span data-i18n="measureCoordSuffixZ">(Elevation):</span></span>
                        <div class="measure-val-box">
                          <span class="measure-detail-val" id="measure-res-dz">--</span>
                          <button type="button" class="measure-val-copy-btn" data-target="measure-res-dz" title="Copy" data-i18n-title="measureCopyTooltip"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg></button>
                        </div>
                      </div>
                      <div class="measure-detail-row measure-slope-row" style="margin-top:2px;padding-top:4px;border-top:1px dashed var(--border-color);">
                        <span class="measure-detail-label" data-i18n="measureSlope">Slope:</span>
                        <div class="measure-slope-badges">
                          <div class="measure-val-box">
                            <span class="measure-detail-val" id="measure-res-slope-ratio" style="font-weight:600;">--</span>
                            <button type="button" class="measure-val-copy-btn" data-target="measure-res-slope-ratio" title="Copy Ratio" data-i18n-title="measureCopyTooltip"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg></button>
                          </div>
                          <span class="measure-slope-sep">·</span>
                          <div class="measure-val-box">
                            <span class="measure-detail-val" id="measure-res-slope-pct" style="font-weight:600;">--</span>
                            <button type="button" class="measure-val-copy-btn" data-target="measure-res-slope-pct" title="Copy Grade %" data-i18n-title="measureCopyTooltip"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg></button>
                          </div>
                          <span class="measure-slope-sep">·</span>
                          <div class="measure-val-box">
                            <span class="measure-detail-val" id="measure-res-slope-deg" style="font-weight:600;">--</span>
                            <button type="button" class="measure-val-copy-btn" data-target="measure-res-slope-deg" title="Copy Angle" data-i18n-title="measureCopyTooltip"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg></button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  <!-- Angle Measurement Result View -->
                  <div id="measure-result-angle-view" style="display:none;">
                    <div class="measure-result-primary">
                      <div style="display:inline-flex;align-items:center;gap:6px;">
                        <button type="button" class="measure-angle-toggle-btn" id="btn-measure-angle-toggle-panel" title="Toggle Horizontal / 3D Angle" data-i18n-title="measureAngleToggleTip">∠H</button>
                        <span class="measure-result-label" id="measure-res-angle-label" data-i18n="measureAngleHoriz">Horizontal Angle (∠H)</span>
                      </div>
                      <div class="measure-val-box">
                        <span class="measure-result-val" id="measure-res-angle-primary">--</span>
                        <button type="button" class="measure-val-copy-btn" data-target="measure-res-angle-primary" title="Copy" data-i18n-title="measureCopyTooltip"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg></button>
                      </div>
                    </div>
                    <div class="measure-result-details" style="margin-top:6px;">
                      <div class="measure-detail-row">
                        <span class="measure-detail-label" data-i18n="measureAngleDecimal">Decimal Angle:</span>
                        <div class="measure-val-box">
                          <span class="measure-detail-val" id="measure-res-angle-dec">--</span>
                          <button type="button" class="measure-val-copy-btn" data-target="measure-res-angle-dec" title="Copy Decimal Angle" data-i18n-title="measureCopyTooltip"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg></button>
                        </div>
                      </div>
                      <div class="measure-detail-row">
                        <span class="measure-detail-label" data-i18n="measureAngleDMS">DMS (Deg Min Sec):</span>
                        <div class="measure-val-box">
                          <span class="measure-detail-val" id="measure-res-angle-dms">--</span>
                          <button type="button" class="measure-val-copy-btn" data-target="measure-res-angle-dms" title="Copy DMS Angle" data-i18n-title="measureCopyTooltip"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg></button>
                        </div>
                      </div>
                      <div class="measure-detail-row" style="margin-top:4px;padding-top:4px;border-top:1px dashed var(--border-color);">
                        <span class="measure-detail-label" data-i18n="measureAngleArm1Len">Arm 1 Length (L1):</span>
                        <div class="measure-val-box">
                          <span class="measure-detail-val" id="measure-res-angle-l1">--</span>
                          <button type="button" class="measure-val-copy-btn" data-target="measure-res-angle-l1" title="Copy Arm 1 Length" data-i18n-title="measureCopyTooltip"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg></button>
                        </div>
                      </div>
                      <div class="measure-detail-row">
                        <span class="measure-detail-label" data-i18n="measureAngleArm2Len">Arm 2 Length (L2):</span>
                        <div class="measure-val-box">
                          <span class="measure-detail-val" id="measure-res-angle-l2">--</span>
                          <button type="button" class="measure-val-copy-btn" data-target="measure-res-angle-l2" title="Copy Arm 2 Length" data-i18n-title="measureCopyTooltip"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg></button>
                        </div>
                      </div>
                    </div>
                  </div>

                  <!-- Radius Measurement Result View -->
                  <div id="measure-result-radius-view" style="display:none;">
                    <div class="measure-result-primary">
                      <span class="measure-result-label" data-i18n="measureResRadius">Radius (R)</span>
                      <div class="measure-val-box">
                        <span class="measure-result-val" id="measure-res-radius">--</span>
                        <button type="button" class="measure-val-copy-btn" data-target="measure-res-radius" title="Copy" data-i18n-title="measureCopyTooltip"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg></button>
                      </div>
                    </div>
                    <div class="measure-result-details" style="margin-top:6px;">
                      <div class="measure-detail-row">
                        <span class="measure-detail-label" data-i18n="measureResDiameter">Diameter (Ø):</span>
                        <div class="measure-val-box">
                          <span class="measure-detail-val" id="measure-res-diameter" style="color:var(--accent);font-weight:600;">--</span>
                          <button type="button" class="measure-val-copy-btn" data-target="measure-res-diameter" title="Copy" data-i18n-title="measureCopyTooltip"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg></button>
                        </div>
                      </div>
                      <div class="measure-detail-row">
                        <span class="measure-detail-label" data-i18n="measureResType">Geometry Type:</span>
                        <div class="measure-val-box">
                          <span class="measure-detail-val" id="measure-res-geom-type">--</span>
                          <button type="button" class="measure-val-copy-btn" data-target="measure-res-geom-type" title="Copy" data-i18n-title="measureCopyTooltip"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg></button>
                        </div>
                      </div>
                      <div class="measure-coord-row" style="margin-top:4px;padding-top:4px;border-top:1px dashed var(--border-color);">
                        <span class="measure-coord-label" data-i18n="measureResCenter">Center:</span>
                        <div class="measure-val-box">
                          <span class="measure-coord-val" id="measure-res-center">--</span>
                          <button type="button" class="measure-val-copy-btn" data-target="measure-res-center" title="Copy" data-i18n-title="measureCopyTooltip"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg></button>
                        </div>
                      </div>
                      <div class="measure-coord-row">
                        <span class="measure-coord-label" data-i18n="measureResPoint">Surface Pt:</span>
                        <div class="measure-val-box">
                          <span class="measure-coord-val" id="measure-res-target-pt">--</span>
                          <button type="button" class="measure-val-copy-btn" data-target="measure-res-target-pt" title="Copy" data-i18n-title="measureCopyTooltip"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg></button>
                        </div>
                      </div>
                    </div>
                  </div>

                  <!-- Multi-Point Cumulative Distance Result View -->
                  <div id="measure-result-multi-view" style="display:none;">
                    <div class="measure-result-primary">
                      <div style="display:inline-flex;align-items:center;gap:6px;">
                        <span class="measure-result-label" data-i18n="measureMultiTotal">Total Length</span>
                        <span class="measure-multi-count-badge" id="measure-multi-seg-count">0 segs</span>
                      </div>
                      <div class="measure-val-box">
                        <span class="measure-result-val" id="measure-res-multi-total">--</span>
                        <button type="button" class="measure-val-copy-btn" data-target="measure-res-multi-total" title="Copy Total Distance" data-i18n-title="measureCopyTooltip"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg></button>
                      </div>
                    </div>
                    <!-- Multi-Point 3D Spatial Area Row -->
                    <div class="measure-detail-row" id="measure-multi-3d-area-row" style="margin-top:5px;align-items:center;padding:2px 4px;cursor:pointer;" title="Click to activate 3D Area in viewport">
                      <div style="display:inline-flex;align-items:center;gap:4px;">
                        <span class="measure-result-label" id="measure-multi-3d-area-label" data-i18n="measureMulti3DAreaClosed" style="font-size:11px;">3D Area (est.) (when closed)</span>
                        <button type="button" class="measure-self-intersect-btn" id="measure-multi-self-intersect-btn" style="display:none;" title="Self-intersecting" data-i18n-title="measureSelfIntersectTitle">
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="rgba(255, 59, 48, 0.25)" stroke="#ff3b30" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M5 4h14l-7 8 7 8H5l7-8-7-8z"></path>
                          </svg>
                        </button>
                      </div>
                      <div class="measure-val-box">
                        <span class="measure-detail-val" id="measure-res-multi-3d-area" style="font-weight:600;font-size:12px;">-.--- m²</span>
                        <button type="button" class="measure-val-copy-btn" data-target="measure-res-multi-3d-area" title="Copy 3D Area" data-i18n-title="measureCopy3DArea"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg></button>
                      </div>
                    </div>
                    <!-- Multi-Point Horizontal Projected Area Row -->
                    <div class="measure-detail-row" id="measure-multi-proj-area-row" style="margin-top:3px;align-items:center;padding:2px 4px;cursor:pointer;" title="Click to activate Projected Area in viewport">
                      <div style="display:inline-flex;align-items:center;gap:4px;">
                        <span class="measure-result-label" id="measure-multi-proj-area-label" data-i18n="measureMultiProjAreaClosed" style="font-size:11px;">Proj Area (when closed)</span>
                      </div>
                      <div class="measure-val-box">
                        <span class="measure-detail-val" id="measure-res-multi-proj-area" style="font-weight:600;font-size:12px;">-.--- m²</span>
                        <button type="button" class="measure-val-copy-btn" data-target="measure-res-multi-proj-area" title="Copy Projected Area" data-i18n-title="measureCopyProjArea"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg></button>
                      </div>
                    </div>
                    <div class="measure-result-details" id="measure-multi-segments-container" style="margin-top:6px;">
                      <div class="measure-multi-segments-list" id="measure-multi-segments-list">
                        <!-- Dynamically populated segment items: Pt #1 ~ Pt #2 : 3.520 m [copy] -->
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- 3D Viewport Custom Context Menu -->
        <div id="context-menu" class="custom-context-menu" style="display:none">
          <div class="context-menu-item" id="menu-show-all">
            <svg viewBox="0 0 24 24"><path d="M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zM12 17c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5zm0-8c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3-1.34-3-3-3z"/></svg>
            <span data-i18n="menuShowAll">Show All</span>
          </div>
          <div class="context-menu-item" id="menu-zoom-global">
            <svg viewBox="0 0 24 24"><path d="M15.5 14h-.79l-.28-.27C15.41 12.59 16 11.11 16 9.5 16 5.91 13.09 3 9.5 3S3 5.91 3 9.5 5.91 16 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/></svg>
            <span data-i18n="menuZoomGlobal">Fit to Model</span>
          </div>
          <div class="context-menu-item" id="menu-reset-view">
            <svg viewBox="0 0 24 24"><path d="M12 5V1L7 6l5 5V7c3.31 0 6 2.69 6 6s-2.69 6-6 6-6-2.69-6-6H4c0 4.42 3.58 8 8 8s8-3.58 8-8-3.58-8-8-8z"/></svg>
            <span data-i18n="menuResetView">Reset Initial View</span>
          </div>
          <div class="context-menu-divider" id="menu-selected-divider" style="display:none"></div>
          <div class="context-menu-item" id="menu-hide" style="display:none">
            <svg viewBox="0 0 24 24"><path d="M12 7c2.76 0 5 2.24 5 5 0 .65-.13 1.26-.36 1.83l2.92 2.92c1.51-1.26 2.7-2.89 3.43-4.75-1.73-4.39-6-7.5-11-7.5-1.4 0-2.74.25-3.98.7l2.16 2.16C10.74 7.13 11.35 7 12 7zM2 4.27l2.28 2.28.46.46C3.08 8.3 1.78 10.02 1 12c1.73 4.39 6 7.5 11 7.5 1.55 0 3.03-.3 4.38-.84l.42.42L19.73 22 21 20.73 3.27 3 2 4.27zM7.53 9.8l1.55 1.55c-.05.21-.08.43-.08.65 0 1.66 1.34 3 3 3 .22 0 .44-.03.65-.08l1.55 1.55c-.67.33-1.41.53-2.2.53-2.76 0-5-2.24-5-5 0-.79.2-1.53.53-2.2zm4.31-.78l3.15 3.15.02-.16c0-1.66-1.34-3-3-3l-.17.01z"/></svg>
            <span data-i18n="menuHide">Hide</span>
          </div>
          <div class="context-menu-item" id="menu-isolate" style="display:none">
            <svg viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 17.93c-3.95-.49-7-3.85-7-7.93 0-.62.08-1.21.21-1.79L9 15v1c0 1.1.9 2 2 2v1.93zm6.9-2.54c-.26-.81-1-1.39-1.9-1.39h-1v-3c0-.55-.45-1-1-1H8v-2h2c.55 0 1-.45 1-1V7h2c1.1 0 2-.9 2-2v-.41c2.93 1.19 5 4.06 5 7.41 0 2.08-.8 3.97-2.1 5.39z"/></svg>
            <span data-i18n="menuIsolate">Isolate</span>
          </div>
          <div class="context-menu-item" id="menu-zoom-to" style="display:none">
            <svg viewBox="0 0 24 24"><path d="M15.5 14h-.79l-.28-.27C15.41 12.59 16 11.11 16 9.5 16 5.91 13.09 3 9.5 3S3 5.91 3 9.5 5.91 16 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/></svg>
            <span data-i18n="menuZoomTo">Zoom to</span>
          </div>
          <div class="context-menu-item" id="menu-enable-sec-plane-here" style="display:none">
            <svg viewBox="0 0 24 24"><path d="M3 11h18v2H3v-2zm9-7l-4 4h3v2h2V8h3l-4-4zm0 16l4-4h-3v-2h-2v2H8l4 4z"/></svg>
            <span id="menu-enable-sec-plane-here-text" data-i18n="menuEnableSectionPlaneHere">Enable Section Plane Here</span>
          </div>
          <div class="context-menu-item" id="menu-enable-sec-box-here" style="display:none">
            <svg viewBox="0 0 24 24"><path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H5V5h14v14zM7 7h4v4H7zm6 0h4v4h-4zm-6 6h4v4H7zm6 0h4v4h-4z"/></svg>
            <span id="menu-enable-sec-box-here-text" data-i18n="menuEnableSectionBoxHere">Enable Section Box Here</span>
          </div>
          <div class="context-menu-item" id="menu-move-sec-here" style="display:none">
            <svg viewBox="0 0 24 24"><path d="M12 2L4.5 20.29l.71.71L12 18l6.79 3 .71-.71z"/></svg>
            <span id="menu-move-sec-here-text" data-i18n="menuMoveSectionPlaneToHere">Move Section Plane to Here</span>
          </div>
          <div class="context-menu-item" id="menu-group-isolate" style="display:none">
            <svg viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 17.93c-3.95-.49-7-3.85-7-7.93 0-.62.08-1.21.21-1.79L9 15v1c0 1.1.9 2 2 2v1.93zm6.9-2.54c-.26-.81-1-1.39-1.9-1.39h-1v-3c0-.55-.45-1-1-1H8v-2h2c.55 0 1-.45 1-1V7h2c1.1 0 2-.9 2-2v-.41c2.93 1.19 5 4.06 5 7.41 0 2.08-.8 3.97-2.1 5.39z"/></svg>
            <span id="menu-group-isolate-text" data-i18n="menuIsolateGroup">Isolate Group</span>
          </div>
          <div class="context-menu-item" id="menu-group-hide" style="display:none">
            <svg viewBox="0 0 24 24"><path d="M12 7c2.76 0 5 2.24 5 5 0 .65-.13 1.26-.36 1.83l2.92 2.92c1.51-1.26 2.7-2.89 3.43-4.75-1.73-4.39-6-7.5-11-7.5-1.4 0-2.74.25-3.98.7l2.16 2.16C10.74 7.13 11.35 7 12 7zM2 4.27l2.28 2.28.46.46C3.08 8.3 1.78 10.02 1 12c1.73 4.39 6 7.5 11 7.5 1.55 0 3.03-.3 4.38-.84l.42.42L19.73 22 21 20.73 3.27 3 2 4.27zM7.53 9.8l1.55 1.55c-.05.21-.08.43-.08.65 0 1.66 1.34 3 3 3 .22 0 .44-.03.65-.08l1.55 1.55c-.67.33-1.41.53-2.2.53-2.76 0-5-2.24-5-5 0-.79.2-1.53.53-2.2zm4.31-.78l3.15 3.15.02-.16c0-1.66-1.34-3-3-3l-.17.01z"/></svg>
            <span id="menu-group-hide-text" data-i18n="menuHideGroup">Hide Group</span>
          </div>
          <div class="context-menu-item" id="menu-group-zoom" style="display:none">
            <svg viewBox="0 0 24 24"><path d="M15.5 14h-.79l-.28-.27C15.41 12.59 16 11.11 16 9.5 16 5.91 13.09 3 9.5 3S3 5.91 3 9.5 5.91 16 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/></svg>
            <span id="menu-group-zoom-text" data-i18n="menuZoomGroup">Zoom to Group</span>
          </div>
          <div class="context-menu-item" id="menu-group-sec-box" style="display:none">
            <svg viewBox="0 0 24 24"><path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H5V5h14v14zM7 7h4v4H7zm6 0h4v4h-4zm-6 6h4v4H7zm6 0h4v4h-4z"/></svg>
            <span id="menu-group-sec-box-text" data-i18n="menuFitSectionBoxToGroup">Fit Section Box to Group</span>
          </div>
          <div class="context-menu-divider" id="menu-sectioning-divider" style="display:none"></div>
          <div class="context-menu-item" id="menu-toggle-section-box" style="display:none">
            <svg id="menu-toggle-section-box-icon" viewBox="0 0 24 24"><path d="M12 7c2.76 0 5 2.24 5 5 0 .65-.13 1.26-.36 1.83l2.92 2.92c1.51-1.26 2.7-2.89 3.43-4.75-1.73-4.39-6-7.5-11-7.5-1.4 0-2.74.25-3.98.7l2.16 2.16C10.74 7.13 11.35 7 12 7zM2 4.27l2.28 2.28.46.46C3.08 8.3 1.78 10.02 1 12c1.73 4.39 6 7.5 11 7.5 1.55 0 3.03-.3 4.38-.84l.42.42L19.73 22 21 20.73 3.27 3 2 4.27zM7.53 9.8l1.55 1.55c-.05.21-.08.43-.08.65 0 1.66 1.34 3 3 3 .22 0 .44-.03.65-.08l1.55 1.55c-.67.33-1.41.53-2.2.53-2.76 0-5-2.24-5-5 0-.79.2-1.53.53-2.2zm4.31-.78l3.15 3.15.02-.16c0-1.66-1.34-3-3-3l-.17.01z"/></svg>
            <span id="menu-toggle-section-box-text" data-i18n="menuHideSectionBox">Hide Section Box</span>
          </div>
          <div class="context-menu-item" id="menu-reset-sec-rot" style="display:none">
            <svg viewBox="0 0 24 24"><path d="M12 5V1L7 6l5 5V7c3.31 0 6 2.69 6 6s-2.69 6-6 6-6-2.69-6-6H4c0 4.42 3.58 8 8 8s8-3.58 8-8-3.58-8-8-8z"/></svg>
            <span data-i18n="menuResetSecRot">Reset Sectioning Rotation</span>
          </div>
          <div class="context-menu-item" id="menu-disable-sectioning" style="display:none">
            <svg viewBox="0 0 24 24"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>
            <span id="menu-disable-sectioning-text" data-i18n="menuDisableSectioning">Turn Off Sectioning</span>
          </div>
          <div class="context-menu-divider" id="menu-measure-divider" style="display:none"></div>
          <div class="context-menu-item" id="menu-measure-create-point" style="display:none">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="fill:none;stroke:var(--accent)"><circle cx="12" cy="12" r="3"></circle><line x1="12" y1="2" x2="12" y2="6"></line><line x1="12" y1="18" x2="12" y2="22"></line><line x1="2" y1="12" x2="6" y2="12"></line><line x1="18" y1="12" x2="22" y2="12"></line></svg>
            <span data-i18n="menuCreateMeasurePoint">Create Measurement Point</span>
          </div>
          <div class="context-menu-item" id="menu-measure-delete-point" style="display:none">
            <svg viewBox="0 0 24 24"><path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"/></svg>
            <span data-i18n="menuDeleteMeasurePoint">Delete Measurement Point</span>
          </div>
          <div class="context-menu-item" id="menu-measure-delete-measurement" style="display:none">
            <svg viewBox="0 0 24 24"><path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"/></svg>
            <span data-i18n="menuDeleteMeasurement">Delete Measurement</span>
          </div>
          <div class="context-menu-item" id="menu-measure-insert-point" style="display:none">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"></circle><line x1="12" y1="5" x2="12" y2="2"></line><line x1="12" y1="22" x2="12" y2="19"></line><line x1="4" y1="12" x2="1" y2="12"></line><line x1="23" y1="12" x2="20" y2="12"></line></svg>
            <span data-i18n="menuInsertMeasurePoint">Insert Measurement Point</span>
          </div>
          <div class="context-menu-item" id="menu-measure-prepend-point" style="display:none">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5"></path><polyline points="12 19 5 12 12 5"></polyline></svg>
            <span data-i18n="menuPrependMeasurePoint">Add Point Before</span>
          </div>
          <div class="context-menu-item" id="menu-measure-append-point" style="display:none">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"></path><polyline points="12 5 19 12 12 19"></polyline></svg>
            <span data-i18n="menuAppendMeasurePoint">Add Point After</span>
          </div>
          <div class="context-menu-item" id="menu-measure-break-closure" style="display:none">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="6" r="3"></circle><circle cx="6" cy="18" r="3"></circle><line x1="6" y1="9" x2="6" y2="15"></line><line x1="9" y1="18" x2="15" y2="18"></line></svg>
            <span data-i18n="menuBreakClosure">Break Closed Polyline</span>
          </div>
          <div class="context-menu-divider" id="menu-file-divider" style="display:none"></div>
          <div class="context-menu-item" id="menu-file-zoom" style="display:none">
            <svg viewBox="0 0 24 24"><path d="M15.5 14h-.79l-.28-.27C15.41 12.59 16 11.11 16 9.5 16 5.91 13.09 3 9.5 3S3 5.91 3 9.5 5.91 16 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/></svg>
            <span id="menu-file-zoom-text" data-i18n="menuFileZoom">Zoom to File</span>
          </div>
          <div class="context-menu-item" id="menu-file-isolate" style="display:none">
            <svg viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 17.93c-3.95-.49-7-3.85-7-7.93 0-.62.08-1.21.21-1.79L9 15v1c0 1.1.9 2 2 2v1.93zm6.9-2.54c-.26-.81-1-1.39-1.9-1.39h-1v-3c0-.55-.45-1-1-1H8v-2h2c.55 0 1-.45 1-1V7h2c1.1 0 2-.9 2-2v-.41c2.93 1.19 5 4.06 5 7.41 0 2.08-.8 3.97-2.1 5.39z"/></svg>
            <span id="menu-file-isolate-text" data-i18n="menuFileIsolate">Isolate File</span>
          </div>
          <div class="context-menu-item" id="menu-file-hide" style="display:none">
            <svg viewBox="0 0 24 24"><path d="M12 7c2.76 0 5 2.24 5 5 0 .65-.13 1.26-.36 1.83l2.92 2.92c1.51-1.26 2.7-2.89 3.43-4.75-1.73-4.39-6-7.5-11-7.5-1.4 0-2.74.25-3.98.7l2.16 2.16C10.74 7.13 11.35 7 12 7zM2 4.27l2.28 2.28.46.46C3.08 8.3 1.78 10.02 1 12c1.73 4.39 6 7.5 11 7.5 1.55 0 3.03-.3 4.38-.84l.42.42L19.73 22 21 20.73 3.27 3 2 4.27zM7.53 9.8l1.55 1.55c-.05.21-.08.43-.08.65 0 1.66 1.34 3 3 3 .22 0 .44-.03.65-.08l1.55 1.55c-.67.33-1.41.53-2.2.53-2.76 0-5-2.24-5-5 0-.79.2-1.53.53-2.2zm4.31-.78l3.15 3.15.02-.16c0-1.66-1.34-3-3-3l-.17.01z"/></svg>
            <span id="menu-file-hide-text" data-i18n="menuFileHide">Hide File</span>
          </div>
          <div class="context-menu-item menu-danger" id="menu-file-remove" style="display:none">
            <svg viewBox="0 0 24 24" style="fill:#ef4444"><path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"/></svg>
            <span id="menu-file-remove-text" data-i18n="menuFileRemove" style="color:#ef4444;font-weight:600">Remove from Scene</span>
          </div>
        </div>

        <!-- Animation Player Bar (for DAE, FBX & GLTF models with animations) -->
        <div id="animation-player-bar" class="anim-player-bar" style="display:none">
          <button id="anim-btn-play" class="anim-btn" title="Play / Pause" data-i18n-title="animPlayPause">
            <svg id="anim-icon-play" class="anim-svg" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>
            <svg id="anim-icon-pause" class="anim-svg" viewBox="0 0 24 24" style="display:none"><path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/></svg>
          </button>
          <div class="anim-time-container">
            <span id="anim-time-current">00:00.0</span>
            <input type="range" id="anim-scrub-slider" min="0" max="100" step="0.05" value="0">
            <span id="anim-time-total">00:00.0</span>
          </div>
          <div class="anim-controls-group">
            <button id="anim-btn-speed" class="anim-btn anim-badge-btn" title="Playback Speed" data-i18n-title="animSpeed">1.0x</button>
            <button id="anim-btn-loop" class="anim-btn active" title="Toggle Loop" data-i18n-title="animLoop">
              <svg class="anim-svg" viewBox="0 0 24 24"><path d="M12 4V1L8 5l4 4V6c3.31 0 6 2.69 6 6 0 1.01-.25 1.97-.7 2.8l1.46 1.46C19.54 15.03 20 13.57 20 12c0-4.42-3.58-8-8-8zm0 14c-3.31 0-6-2.69-6-6 0-1.01.25-1.97.7-2.8L5.24 7.74C4.46 8.97 4 10.43 4 12c0 4.42 3.58 8 8 8v3l4-4-4-4v3z"/></svg>
            </button>
            <select id="anim-clip-select" class="anim-select" style="display:none" title="Select Clip"></select>
          </div>
        </div>

        <!-- Toast Notifications -->
        <div id="toast-container"></div>
      </section>

      <!-- RIGHT SIDEBAR: INSPECTOR -->
      <aside class="sidebar" id="right-sidebar">
        <!-- Drag-to-Resize Handle on Left Edge -->
        <div class="sidebar-resizer" id="right-sidebar-resizer" title="Drag to resize panel"></div>

        <div class="inspector-header">
          <span class="inspector-title" data-i18n="inspectorHeader">INSPECTOR</span>
          <button class="header-icon-btn" id="btn-inspector-collapse" title="Collapse Inspector" data-i18n-title="collapseInspector">
            <svg id="icon-collapse-dock" width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
              <rect x="2" y="2" width="12" height="12" rx="2" />
              <line x1="10" y1="2" x2="10" y2="14" />
              <polyline points="6 6 8 8 6 10" />
            </svg>
          </button>
        </div>

        <!-- Unified Preferences Card (Theme, Selection Highlight & Edge Lines) -->
        <div class="inspector-pref-card">


          <!-- Selection Highlight Settings (Color & Opacity) -->
          <div class="pref-subgroup">
            <div class="control-title" style="margin-bottom:8px;font-size:11px" data-i18n="highlightSettings">Selection Highlight</div>
            <div class="pref-inline-row" style="margin-bottom:6px">
              <span class="pref-inline-label" data-i18n="highlightColor">Highlight Color</span>
              <div style="display:flex;align-items:center;gap:8px">
                <input type="color" id="highlight-color-picker" value="#00e5ff" class="color-picker-input">
                <span id="highlight-color-hex" style="font-family:var(--font-mono);font-size:11px;color:var(--text-bright)">#00e5ff</span>
              </div>
            </div>
            <div class="pref-inline-row">
              <span class="pref-inline-label" data-i18n="highlightOpacity">Opacity</span>
              <input type="range" min="10" max="100" step="5" value="65" class="range-slider pref-fixed-slider" id="highlight-opacity-slider">
              <span class="pref-inline-val" id="highlight-opacity-val">65%</span>
            </div>
          </div>

          <!-- Subtle Divider -->
          <div class="pref-divider"></div>

          <!-- Object Edge Lines (Outline) -->
          <div class="pref-subgroup">
            <div class="pref-inline-row" style="margin-bottom:6px">
              <span class="pref-inline-label" style="font-weight:600;color:var(--text-bright);width:auto" data-i18n="edgeLinesToggle">Edge Lines (Outline)</span>
              <label class="toggle-switch" style="margin-left:auto">
                <input type="checkbox" id="edge-lines-toggle-chk" checked>
                <span class="slider-switch"></span>
              </label>
            </div>
            <div class="pref-inline-row">
              <span class="pref-inline-label" data-i18n="edgeOpacity">Edge Intensity</span>
              <input type="range" min="10" max="100" step="5" value="65" class="range-slider pref-fixed-slider" id="edge-opacity-slider">
              <span class="pref-inline-val" id="edge-opacity-val">65%</span>
            </div>
          </div>

          <!-- Subtle Divider -->
          <div class="pref-divider"></div>

          <!-- Selection Cycle (Penetrate Selection) -->
          <div class="pref-subgroup">
            <div class="pref-inline-row">
              <span class="pref-inline-label" style="font-weight:600;color:var(--text-bright);width:auto" data-i18n="cyclePickToggle" data-i18n-title="cyclePickTooltip" title="连续在同处点击时沿视线方向逐层穿透循环选择重叠构件">Selection Cycle</span>
              <label class="toggle-switch" style="margin-left:auto" data-i18n-title="cyclePickTooltip" title="连续在同处点击时沿视线方向逐层穿透循环选择重叠构件">
                <input type="checkbox" id="cycle-pick-toggle-chk">
                <span class="slider-switch"></span>
              </label>
            </div>
          </div>

          <!-- Subtle Divider -->
          <div class="pref-divider"></div>

          <!-- Keyboard Shortcuts -->
          <div class="pref-subgroup">
            <div class="pref-inline-row">
              <span class="pref-inline-label" style="font-weight:600;color:var(--text-bright);width:auto" data-i18n="shortcutsTitle">Shortcuts</span>
              <div class="segmented-control" id="pref-shortcuts-segmented" style="max-width:145px;margin-left:auto;padding:2px;gap:2px;">
                <button type="button" class="segment-btn active" id="pref-shortcuts-btn-single" style="padding:2px 8px;font-size:10.5px;">Single Key</button>
                <button type="button" class="segment-btn" id="pref-shortcuts-btn-two" style="padding:2px 8px;font-size:10.5px;">Two Key</button>
              </div>
            </div>
          </div>
        </div>

        <div class="inspector-content" id="inspector-content">
          <div style="padding:20px 10px;text-align:center;color:var(--text-muted)">
            <div style="font-size:13px;font-weight:600;margin-bottom:6px" data-i18n="noSelection">No Element Selected</div>
            <div style="font-size:11.5px;line-height:1.5" data-i18n="clickToInspect">
              Click any 3D element in the model to inspect its BIM properties, RL elevation, and geometry.
            </div>
          </div>
        </div>
      </aside>
    </main>

    <!-- BOTTOM BAR: LEGEND & METRICS -->
    <footer id="bottom-bar">
      <!-- Dynamic Category Filter Chips -->
      <div class="legend-container">
        <span class="legend-title" data-i18n="legendTitle">ELEMENTS</span>
      </div>

      <div class="bottom-status-right">
        <!-- Edge Shadow casting leftwards from the left border of status HUD -->
        <div class="bottom-bar-edge-shadow" id="bottom-bar-edge-shadow"></div>
        <div class="status-metric">X: <span id="coord-x">0.0</span></div>
        <div class="status-metric">Y: <span id="coord-y">0.0</span></div>
        <div class="status-metric">RL: <span id="coord-rl">0.00</span></div>
        <div class="divider"></div>
        <div class="status-metric"><span data-i18n="statTriangles">Triangles</span>: <span id="stat-triangles-val">0</span></div>
        <div class="status-metric"><span data-i18n="statVertices">Vertices</span>: <span id="stat-vertices-val">0</span></div>
        <div class="divider"></div>
        <div class="status-metric" data-i18n-title="statRamTitle"><span data-i18n="statRam">RAM</span>: <span id="stat-ram-val">--</span></div>
        <div class="status-metric" data-i18n-title="statCpuTitle"><span data-i18n="statCpu">CPU</span>: <span id="stat-cpu-val">0%</span></div>
        <div class="status-metric" data-i18n-title="statDrawTitle"><span data-i18n="statDraw">Draw</span>: <span id="stat-draw-val">0</span></div>
        <div class="status-metric" data-i18n-title="statFpsTitle"><span data-i18n="statFps">FPS</span>: <span id="stat-fps-val" style="color:var(--success)">60</span></div>
      </div>
    </footer>
  </div>

  <!-- SAFETY / PERFORMANCE WARNING MODAL -->
  <div class="modal-overlay" id="safety-modal">
    <div class="modal-card">
      <div class="modal-header">
        <svg style="width:20px;height:20px;fill:var(--warning)" viewBox="0 0 24 24"><path d="M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z"/></svg>
        <h3 data-i18n="warnTitle">Performance &amp; Safety Notice</h3>
      </div>
      <div class="modal-body">
        <p id="safety-modal-msg"></p>
        <p style="font-size:11.5px;color:var(--text-muted)">
          Tips: Browser memory is limited to current tab heap. Loading models over 150 MB may lead to lag or tab crashes.
        </p>
      </div>
      <div class="modal-footer">
        <button class="small-btn" id="safety-btn-cancel" data-i18n="btnCancel">Cancel</button>
        <button class="small-btn" id="safety-btn-optimize" data-i18n="btnOptimize" style="display:none">Load with Optimization</button>
        <button class="btn-primary" id="safety-btn-force" data-i18n="btnForce">Proceed Anyway</button>
      </div>
    </div>
  </div>

  <!-- PROGRESS MODAL -->
  <div class="modal-overlay" id="progress-modal">
    <div class="modal-card">
      <div class="modal-header">
        <h3 data-i18n="loadingTitle">Loading Model</h3>
      </div>
      <div class="modal-body">
        <div id="progress-status-text">Reading file bytes...</div>
        <div class="progress-bar-container">
          <div class="progress-bar-fill" id="progress-bar-fill"></div>
        </div>
      </div>
    </div>
  </div>

  <!-- TEXTURE ASSEMBLY MODAL (FOR FBX SEPARATED TEXTURES) -->
  <div class="modal-overlay" id="texture-modal">
    <div class="modal-card" style="max-width: 580px; width: 90%;">
      <div class="modal-header">
        <svg style="width:20px;height:20px;fill:var(--accent)" viewBox="0 0 24 24"><path d="M21 19V5c0-1.1-.9-2-2-2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2zM8.5 13.5l2.5 3.01L14.5 12l4.5 6H5l3.5-4.5z"/></svg>
        <h3 data-i18n="textureModalTitle">FBX Material Textures Assembly</h3>
      </div>
      <div class="modal-body" style="max-height: 65vh; overflow-y: auto;">
        <div id="texture-modal-desc" style="font-size: 12px; color: var(--text-secondary); margin-bottom: 10px;" data-i18n="textureModalDesc">
          The FBX model references separated texture files. Please provide the texture images below:
        </div>
        <!-- Dropzone for textures -->
        <div id="texture-dropzone" class="texture-dropzone">
          <svg style="width:32px;height:32px;fill:var(--accent);margin-bottom:6px" viewBox="0 0 24 24"><path d="M19.35 10.04C18.67 6.59 15.64 4 12 4 9.11 4 6.6 5.64 5.35 8.04 2.34 8.36 0 10.91 0 14c0 3.31 2.69 6 6 6h13c2.76 0 5-2.24 5-5 0-2.64-2.05-4.78-4.65-4.96zM14 13v4h-4v-4H7l5-5 5 5h-3z"/></svg>
          <div style="font-weight:600;font-size:12px;color:#fff;" data-i18n="textureDropPrompt">Drop texture images here (.png, .jpg, .tga, .webp, .bmp)</div>
          <div style="font-size:11px;color:var(--text-muted);margin-top:4px;" data-i18n="textureDropSub">Supports multiple files and multiple batches.</div>
          <button class="small-btn" id="texture-browse-btn" style="margin-top:8px;" data-i18n="textureBrowse">Browse Files</button>
          <input type="file" id="texture-file-input" accept=".png,.jpg,.jpeg,.webp,.bmp,.tga" multiple style="display:none">
        </div>

        <!-- Textures checklist -->
        <div style="margin-top: 12px;">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
            <span style="font-weight:600;font-size:11.5px;color:var(--text-primary)" data-i18n="textureListTitle">Referenced Textures</span>
            <span id="texture-match-stats" style="font-size:11px;font-family:var(--font-mono);color:var(--accent);">0 / 0 Ready</span>
          </div>
          <div id="texture-checklist" class="texture-checklist"></div>
        </div>
      </div>
      <div class="modal-footer" style="display:flex;justify-content:space-between;align-items:center;">
        <div>
          <button class="small-btn" id="texture-btn-skip" data-i18n="textureBtnSkip" title="Load with clean solid shaded materials">Skip Textures</button>
        </div>
        <div style="display:flex;gap:6px;">
          <button class="small-btn" id="texture-btn-cancel" data-i18n="btnCancel">Cancel</button>
          <button class="btn-primary" id="texture-btn-confirm" data-i18n="textureBtnConfirm">Confirm &amp; Load</button>
        </div>
      </div>
    </div>
  </div>

  <!-- MODEL COMPARISON SETUP MODAL -->
  <div class="compare-modal-backdrop" id="compare-setup-modal">
    <div class="compare-modal-card">
      <div class="compare-modal-header">
        <div class="compare-modal-title-box">
          <div class="compare-modal-title">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M9 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h4"/>
              <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/>
              <path d="M12 2v20"/>
            </svg>
            <span data-i18n="compareModalTitle">Model Comparison Setup</span>
          </div>
          <div class="compare-modal-subtitle" data-i18n="compareModalSubtitle">
            Select two models of the same format (IFC) to analyze additions, deletions, and modifications.
          </div>
        </div>
        <button class="compare-modal-close-btn" id="btn-compare-modal-close" title="Close">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <line x1="18" y1="6" x2="6" y2="18"></line>
            <line x1="6" y1="6" x2="18" y2="18"></line>
          </svg>
        </button>
      </div>
      
      <div class="compare-modal-body">
        <div class="compare-zones-wrapper">
          <!-- Left Zone: New Revision (Light Green) -->
          <div class="compare-zone compare-zone-new" id="zone-compare-new" title="Click or drag file here">
            <div class="compare-zone-header">
              <span class="compare-role-tag tag-new" data-i18n="compareNewModelTitle">New Revision</span>
              <span class="compare-zone-status" id="zone-new-status"></span>
            </div>
            <div class="compare-zone-content">
              <svg class="compare-zone-icon" viewBox="0 0 24 24" fill="none" stroke="#22c55e" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                <polyline points="14 2 14 8 20 8"></polyline>
                <line x1="12" y1="18" x2="12" y2="12"></line>
                <line x1="9" y1="15" x2="15" y2="15"></line>
              </svg>
              <div class="compare-zone-filename" id="zone-new-filename" data-i18n="compareSelectFilePrompt">Click or drag IFC file here</div>
              <div class="compare-zone-size" id="zone-new-size"></div>
              <div class="compare-zone-hint" id="zone-new-hint"></div>
            </div>
            <input type="file" id="input-compare-new" accept=".ifc" style="display:none">
          </div>

          <!-- Middle: Swap Button -->
          <button class="compare-swap-btn" id="btn-compare-swap" title="Swap New and Old models" data-i18n-title="compareSwapBtnTitle">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
              <path d="m16 3 4 4-4 4"/>
              <path d="M20 7H4"/>
              <path d="m8 21-4-4 4-4"/>
              <path d="M4 17h16"/>
            </svg>
          </button>

          <!-- Right Zone: Old Baseline (Light Red) -->
          <div class="compare-zone compare-zone-old" id="zone-compare-old" title="Click or drag file here">
            <div class="compare-zone-header">
              <span class="compare-role-tag tag-old" data-i18n="compareOldModelTitle">Old Baseline</span>
              <span class="compare-zone-status" id="zone-old-status"></span>
            </div>
            <div class="compare-zone-content">
              <svg class="compare-zone-icon" viewBox="0 0 24 24" fill="none" stroke="#ef4444" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                <polyline points="14 2 14 8 20 8"></polyline>
                <line x1="9" y1="15" x2="15" y2="15"></line>
              </svg>
              <div class="compare-zone-filename" id="zone-old-filename" data-i18n="compareSelectFilePrompt">Click or drag IFC file here</div>
              <div class="compare-zone-size" id="zone-old-size"></div>
              <div class="compare-zone-hint" id="zone-old-hint"></div>
            </div>
            <input type="file" id="input-compare-old" accept=".ifc" style="display:none">
          </div>
        </div>
      </div>

      <div class="compare-modal-footer">
        <button class="btn-secondary" id="btn-compare-cancel" data-i18n="compareCancelBtn">Cancel</button>
        <button class="btn-compare-primary" id="btn-compare-start" data-i18n="compareStartBtn" disabled>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <polygon points="5 3 19 12 5 21 5 3"></polygon>
          </svg>
          <span data-i18n="compareStartBtn">Start Comparison</span>
        </button>
      </div>
    </div>
  </div>

  <!-- KEYBOARD SHORTCUTS FLOATING CANDIDATE PANEL & INPUT CAPSULE -->
  <div class="shortcuts-candidate-panel" id="shortcuts-candidate-panel" style="display:none;"></div>
  <div class="shortcuts-key-capsule" id="shortcuts-key-capsule">
    <span id="shortcuts-capsule-keys">--</span>
  </div>

  <!-- FULLSCREEN KEYBOARD SHORTCUTS HUD MODAL -->
  <div class="shortcuts-hud-modal hud-mode-standard" id="shortcuts-hud-modal">
    <div class="shortcuts-hud-card">
      <div class="shortcuts-hud-header">
        <div class="shortcuts-hud-title-box">
          <div class="shortcuts-hud-title">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#38bdf8" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <rect x="2" y="4" width="20" height="16" rx="2" ry="2"></rect>
              <line x1="6" y1="8" x2="6" y2="8"></line>
              <line x1="10" y1="8" x2="10" y2="8"></line>
              <line x1="14" y1="8" x2="14" y2="8"></line>
              <line x1="18" y1="8" x2="18" y2="8"></line>
              <line x1="6" y1="12" x2="6" y2="12"></line>
              <line x1="10" y1="12" x2="10" y2="12"></line>
              <line x1="14" y1="12" x2="14" y2="12"></line>
              <line x1="18" y1="12" x2="18" y2="12"></line>
              <line x1="7" y1="16" x2="17" y2="16"></line>
            </svg>
            <span data-i18n="shortcutsHudTitle">Keyboard Shortcuts Quick Reference</span>
          </div>
          <div class="shortcuts-hud-subtitle" data-i18n="shortcutsHudSubtitle">
            Boost your workflow with keyboard shortcuts. Press '?' anytime to toggle.
          </div>
        </div>

        <div class="shortcuts-hud-segmented">
          <button type="button" class="shortcuts-hud-tab-btn active" id="btn-hud-tab-standard" data-scheme="standard" data-i18n="shortcutsStandard">Standard (Single-Key)</button>
          <button type="button" class="shortcuts-hud-tab-btn" id="btn-hud-tab-revit" data-scheme="revit" data-i18n="shortcutsRevit">Autodesk Revit (2-Letter)</button>
        </div>

        <button type="button" class="shortcuts-hud-close-btn" id="btn-shortcuts-hud-close" title="Close (?)">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <line x1="18" y1="6" x2="6" y2="18"></line>
            <line x1="6" y1="6" x2="18" y2="18"></line>
          </svg>
        </button>
      </div>

      <div class="shortcuts-hud-body">
        <!-- Group 1: Measurement Tools -->
        <div class="shortcuts-group-card">
          <div class="shortcuts-group-title">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 3L3 21"></path><path d="M14 4l6 6"></path><path d="M4 14l6 6"></path></svg>
            <span data-i18n="shortcutsCatMeasure">Measurement Tools</span>
          </div>
          <div class="shortcuts-item-row">
            <span class="shortcuts-item-desc" data-i18n="shortcutsDescMeasureToggle">Toggle Measurement Panel</span>
            <div class="shortcuts-item-keys">
              <span class="keys-standard"><span class="shortcuts-hud-kbd">D</span></span>
              <span class="keys-revit" style="display:none;"><span class="shortcuts-hud-kbd">D</span></span>
            </div>
          </div>
          <div class="shortcuts-item-row">
            <span class="shortcuts-item-desc" data-i18n="shortcutsDescMeasurePoint">Point Coordinates</span>
            <div class="shortcuts-item-keys">
              <span class="keys-standard"><span class="shortcuts-hud-kbd">1</span></span>
              <span class="keys-revit" style="display:none;"><span class="shortcuts-hud-kbd">D</span><span class="shortcuts-hud-kbd">P</span></span>
            </div>
          </div>
          <div class="shortcuts-item-row">
            <span class="shortcuts-item-desc" data-i18n="shortcutsDescMeasureDist">Two-Point Distance</span>
            <div class="shortcuts-item-keys">
              <span class="keys-standard"><span class="shortcuts-hud-kbd">2</span></span>
              <span class="keys-revit" style="display:none;"><span class="shortcuts-hud-kbd">D</span><span class="shortcuts-hud-kbd">I</span></span>
            </div>
          </div>
          <div class="shortcuts-item-row">
            <span class="shortcuts-item-desc" data-i18n="shortcutsDescMeasureMulti">Multi-point Polyline (Pt 3)</span>
            <div class="shortcuts-item-keys">
              <span class="keys-standard"><span class="shortcuts-hud-kbd">3</span></span>
              <span class="keys-revit" style="display:none;"><span class="shortcuts-hud-kbd">D</span><span class="shortcuts-hud-kbd">L</span></span>
            </div>
          </div>
          <div class="shortcuts-item-row">
            <span class="shortcuts-item-desc" data-i18n="shortcutsDescMeasureAngle">Three-point Angle (Pt 4)</span>
            <div class="shortcuts-item-keys">
              <span class="keys-standard"><span class="shortcuts-hud-kbd">4</span></span>
              <span class="keys-revit" style="display:none;"><span class="shortcuts-hud-kbd">D</span><span class="shortcuts-hud-kbd">A</span></span>
            </div>
          </div>
          <div class="shortcuts-item-row">
            <span class="shortcuts-item-desc" data-i18n="shortcutsDescMeasureRadius">Radius / Sphere (Pt 5)</span>
            <div class="shortcuts-item-keys">
              <span class="keys-standard"><span class="shortcuts-hud-kbd">5</span></span>
              <span class="keys-revit" style="display:none;"><span class="shortcuts-hud-kbd">D</span><span class="shortcuts-hud-kbd">R</span></span>
            </div>
          </div>
          <div class="shortcuts-item-row">
            <span class="shortcuts-item-desc" data-i18n="shortcutsDescMeasureClear">Clear Current Measurements</span>
            <div class="shortcuts-item-keys">
              <span class="keys-standard"><span class="shortcuts-hud-kbd">Delete</span></span>
              <span class="keys-revit" style="display:none;"><span class="shortcuts-hud-kbd">Delete</span></span>
            </div>
          </div>
        </div>

        <!-- Group 2: Sectioning & Clipping -->
        <div class="shortcuts-group-card">
          <div class="shortcuts-group-title">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4h16v16H4z"></path><path d="M4 20L20 4"></path></svg>
            <span data-i18n="shortcutsCatSection">Sectioning & Clipping</span>
          </div>
          <div class="shortcuts-item-row">
            <span class="shortcuts-item-desc" data-i18n="shortcutsDescSectionPlane">Toggle Section Plane</span>
            <div class="shortcuts-item-keys">
              <span class="keys-standard"><span class="shortcuts-hud-kbd">P</span></span>
              <span class="keys-revit" style="display:none;"><span class="shortcuts-hud-kbd">S</span><span class="shortcuts-hud-kbd">P</span></span>
            </div>
          </div>
          <div class="shortcuts-item-row">
            <span class="shortcuts-item-desc" data-i18n="shortcutsDescSectionBox">Toggle Section Box</span>
            <div class="shortcuts-item-keys">
              <span class="keys-standard"><span class="shortcuts-hud-kbd">B</span></span>
              <span class="keys-revit" style="display:none;"><span class="shortcuts-hud-kbd">B</span><span class="shortcuts-hud-kbd">X</span></span>
            </div>
          </div>
          <div class="shortcuts-item-row">
            <span class="shortcuts-item-desc" data-i18n="shortcutsDescSectionFlip">Flip Cut Direction</span>
            <div class="shortcuts-item-keys">
              <span class="keys-standard"><span class="shortcuts-hud-kbd">X</span></span>
              <span class="keys-revit" style="display:none;"><span class="shortcuts-hud-kbd">F</span><span class="shortcuts-hud-kbd">L</span></span>
            </div>
          </div>
        </div>

        <!-- Group 3: Selection & Visibility -->
        <div class="shortcuts-group-card">
          <div class="shortcuts-group-title">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>
            <span data-i18n="shortcutsCatSelect">Selection & Visibility</span>
          </div>
          <div class="shortcuts-item-row">
            <span class="shortcuts-item-desc" data-i18n="shortcutsDescHide">Hide Selected Elements</span>
            <div class="shortcuts-item-keys">
              <span class="keys-standard"><span class="shortcuts-hud-kbd">Ctrl</span>+<span class="shortcuts-hud-kbd">H</span></span>
              <span class="keys-revit" style="display:none;"><span class="shortcuts-hud-kbd">H</span><span class="shortcuts-hud-kbd">H</span> / <span class="shortcuts-hud-kbd">Ctrl</span>+<span class="shortcuts-hud-kbd">H</span></span>
            </div>
          </div>
          <div class="shortcuts-item-row">
            <span class="shortcuts-item-desc" data-i18n="shortcutsDescIsolate">Isolate Selected Elements</span>
            <div class="shortcuts-item-keys">
              <span class="keys-standard"><span class="shortcuts-hud-kbd">I</span></span>
              <span class="keys-revit" style="display:none;"><span class="shortcuts-hud-kbd">H</span><span class="shortcuts-hud-kbd">I</span></span>
            </div>
          </div>
          <div class="shortcuts-item-row">
            <span class="shortcuts-item-desc" data-i18n="shortcutsDescUnhide">Reset Isolation / Unhide All</span>
            <div class="shortcuts-item-keys">
              <span class="keys-standard"><span class="shortcuts-hud-kbd">Alt</span>+<span class="shortcuts-hud-kbd">H</span></span>
              <span class="keys-revit" style="display:none;"><span class="shortcuts-hud-kbd">H</span><span class="shortcuts-hud-kbd">R</span></span>
            </div>
          </div>
          <div class="shortcuts-item-row">
            <span class="shortcuts-item-desc" data-i18n="shortcutsDescSelectAll">Select All Visible Elements</span>
            <div class="shortcuts-item-keys">
              <span class="keys-standard"><span class="shortcuts-hud-kbd">Ctrl</span>+<span class="shortcuts-hud-kbd">A</span></span>
              <span class="keys-revit" style="display:none;"><span class="shortcuts-hud-kbd">Ctrl</span>+<span class="shortcuts-hud-kbd">A</span></span>
            </div>
          </div>
          <div class="shortcuts-item-row">
            <span class="shortcuts-item-desc" data-i18n="shortcutsDescDeselect">Deselect / Cancel / Exit Mode</span>
            <div class="shortcuts-item-keys">
              <span class="keys-standard"><span class="shortcuts-hud-kbd">Esc</span></span>
              <span class="keys-revit" style="display:none;"><span class="shortcuts-hud-kbd">Esc</span></span>
            </div>
          </div>
        </div>

        <!-- Group 4: Camera & Navigation -->
        <div class="shortcuts-group-card">
          <div class="shortcuts-group-title">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"></path><circle cx="12" cy="13" r="4"></circle></svg>
            <span data-i18n="shortcutsCatCamera">Camera & Navigation</span>
          </div>
          <div class="shortcuts-item-row">
            <span class="shortcuts-item-desc" data-i18n="shortcutsDescFocus">Focus / Zoom to Selection</span>
            <div class="shortcuts-item-keys">
              <span class="keys-standard"><span class="shortcuts-hud-kbd">Page Down</span></span>
              <span class="keys-revit" style="display:none;"><span class="shortcuts-hud-kbd">Z</span><span class="shortcuts-hud-kbd">E</span> / <span class="shortcuts-hud-kbd">Page Down</span></span>
            </div>
          </div>
          <div class="shortcuts-item-row">
            <span class="shortcuts-item-desc" data-i18n="shortcutsDescZoomFit">Zoom to Fit / Model Extents</span>
            <div class="shortcuts-item-keys">
              <span class="keys-standard"><span class="shortcuts-hud-kbd">Page Up</span></span>
              <span class="keys-revit" style="display:none;"><span class="shortcuts-hud-kbd">Page Up</span></span>
            </div>
          </div>
          <div class="shortcuts-item-row">
            <span class="shortcuts-item-desc" data-i18n="shortcutsDescTopView">Top / Plan View</span>
            <div class="shortcuts-item-keys">
              <span class="keys-standard"><span class="shortcuts-hud-kbd">T</span></span>
              <span class="keys-revit" style="display:none;"><span class="shortcuts-hud-kbd">T</span></span>
            </div>
          </div>
          <div class="shortcuts-item-row">
            <span class="shortcuts-item-desc" data-i18n="shortcutsDescFrontView">Front / South Elevation</span>
            <div class="shortcuts-item-keys">
              <span class="keys-standard"><span class="shortcuts-hud-kbd">F</span></span>
              <span class="keys-revit" style="display:none;"><span class="shortcuts-hud-kbd">F</span></span>
            </div>
          </div>
          <div class="shortcuts-item-row">
            <span class="shortcuts-item-desc" data-i18n="shortcutsDescOrthoPersp">Toggle Ortho / Perspective</span>
            <div class="shortcuts-item-keys">
              <span class="keys-standard"><span class="shortcuts-hud-kbd">U</span></span>
              <span class="keys-revit" style="display:none;"><span class="shortcuts-hud-kbd">V</span><span class="shortcuts-hud-kbd">P</span></span>
            </div>
          </div>
          <div class="shortcuts-item-row">
            <span class="shortcuts-item-desc" data-i18n="shortcutsDescViewUndo">Undo Viewpoint Navigation</span>
            <div class="shortcuts-item-keys">
              <span class="keys-standard"><span class="shortcuts-hud-kbd">Alt</span>+<span class="shortcuts-hud-kbd">←</span></span>
              <span class="keys-revit" style="display:none;"><span class="shortcuts-hud-kbd">Alt</span>+<span class="shortcuts-hud-kbd">←</span></span>
            </div>
          </div>
          <div class="shortcuts-item-row">
            <span class="shortcuts-item-desc" data-i18n="shortcutsDescViewRedo">Redo Viewpoint Navigation</span>
            <div class="shortcuts-item-keys">
              <span class="keys-standard"><span class="shortcuts-hud-kbd">Alt</span>+<span class="shortcuts-hud-kbd">→</span></span>
              <span class="keys-revit" style="display:none;"><span class="shortcuts-hud-kbd">Alt</span>+<span class="shortcuts-hud-kbd">→</span></span>
            </div>
          </div>
        </div>

        <!-- Group 5: Tools & Interface -->
        <div class="shortcuts-group-card">
          <div class="shortcuts-group-title">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path></svg>
            <span data-i18n="shortcutsCatTools">Tools & Interface</span>
          </div>
          <div class="shortcuts-item-row">
            <span class="shortcuts-item-desc" data-i18n="shortcutsDescCompare">Model Comparison Modal</span>
            <div class="shortcuts-item-keys">
              <span class="keys-standard"><span class="shortcuts-hud-kbd">C</span></span>
              <span class="keys-revit" style="display:none;"><span class="shortcuts-hud-kbd">C</span><span class="shortcuts-hud-kbd">M</span></span>
            </div>
          </div>

          <div class="shortcuts-item-row">
            <span class="shortcuts-item-desc" data-i18n="shortcutsDescEdgeLines">Toggle Edge Crease Lines</span>
            <div class="shortcuts-item-keys">
              <span class="keys-standard"><span class="shortcuts-hud-kbd">E</span></span>
              <span class="keys-revit" style="display:none;"><span class="shortcuts-hud-kbd">T</span><span class="shortcuts-hud-kbd">L</span></span>
            </div>
          </div>
          <div class="shortcuts-item-row">
            <span class="shortcuts-item-desc" data-i18n="shortcutsDescLeftSidebar">Toggle Left Model Tree</span>
            <div class="shortcuts-item-keys">
              <span class="keys-standard"><span class="shortcuts-hud-kbd">[</span></span>
              <span class="keys-revit" style="display:none;"><span class="shortcuts-hud-kbd">[</span></span>
            </div>
          </div>
          <div class="shortcuts-item-row">
            <span class="shortcuts-item-desc" data-i18n="shortcutsDescRightSidebar">Toggle Right Inspector</span>
            <div class="shortcuts-item-keys">
              <span class="keys-standard"><span class="shortcuts-hud-kbd">]</span></span>
              <span class="keys-revit" style="display:none;"><span class="shortcuts-hud-kbd">]</span></span>
            </div>
          </div>
          <div class="shortcuts-item-row">
            <span class="shortcuts-item-desc" data-i18n="shortcutsDescOpenFile">Open Local Model File</span>
            <div class="shortcuts-item-keys">
              <span class="keys-standard"><span class="shortcuts-hud-kbd">Ctrl</span>+<span class="shortcuts-hud-kbd">O</span></span>
              <span class="keys-revit" style="display:none;"><span class="shortcuts-hud-kbd">Ctrl</span>+<span class="shortcuts-hud-kbd">O</span></span>
            </div>
          </div>
          <div class="shortcuts-item-row">
            <span class="shortcuts-item-desc" data-i18n="shortcutsDescShowHud">Toggle Shortcuts Quick Reference</span>
            <div class="shortcuts-item-keys">
              <span class="keys-standard"><span class="shortcuts-hud-kbd">?</span></span>
              <span class="keys-revit" style="display:none;"><span class="shortcuts-hud-kbd">?</span></span>
            </div>
          </div>
        </div>
      </div>

      <div class="shortcuts-hud-footer">
        <span>Tip: Configure default shortcuts in Inspector &gt; Preferences. Press '?' or Esc to dismiss.</span>
        <span>{app_name} {app_version}</span>
      </div>
    </div>
  </div>{online_modal_html}

  <!-- EMBEDDED JAVASCRIPT LIBS & APP CODE (100% OFFLINE) -->
  <script>
{three_js}
  </script>
  <script>
{orbit_controls_js}
  </script>
  <script>
{gltf_loader_js}
  </script>
  <script>
    window.__BIMSCOPE_OFFLINE_DRACO__ = {offline_draco_json};
{draco_loader_js}
  </script>
  <script>
{fflate_js}
  </script>
  <script>
{tga_loader_js}
  </script>
  <script>
{fbx_loader_js}
  </script>
  <script>
{collada_loader_js}
  </script>
  <script>
{mtl_loader_js}
  </script>
  <script>
{obj_loader_js}
  </script>
  <script>
{potree_core_js}
  </script>
  <script>
{i18n_js}
  </script>
  <script>
{solar_js}
  </script>
  <script>
{clipping_js}
  </script>
  <script>
{geo_transform_js}
  </script>
  <script>
{point_cloud_manager_js}
  </script>
  <script>
{openctm_decoder_js}
  </script>
  <script>
{tiles3d_manager_js}
  </script>{online_script_html}
  <script>
{ifc_parser_js}
  </script>
  <script>
{compare_engine_js}
  </script>
  <script>
{demo_model_js}
  </script>
  <script>
{help_system_js}
  </script>
  <script>
{app_js}
  </script>
  <script>
    // Initialize App when DOM is loaded or immediately if already ready
    function initApp() {{
      if (!window.app) window.app = new BIMViewerApp();
    }}
    if (document.readyState === 'loading') {{
      window.addEventListener('DOMContentLoaded', initApp);
    }} else {{
      initApp();
    }}

    // PWA Service Worker Registration (Runs silently on HTTPS/localhost, completely ignored on file://)
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {{
      window.addEventListener('load', () => {{
        navigator.serviceWorker.register('./sw.js')
          .then((reg) => {{
            console.log('[PWA] ServiceWorker registered with scope:', reg.scope);
          }})
          .catch((err) => {{
            console.warn('[PWA] ServiceWorker registration skipped/failed:', err);
          }});
      }});
    }}
  </script>
</body>
</html>
"""

def build_variant(variant_key, cfg=None, custom_project_dir=None, custom_deliverables_dir=None, sources=None):
    if cfg is None:
        cfg = load_config()
    v_info = cfg.get("variants", {}).get(variant_key)
    if not v_info:
        raise ValueError(f"Unknown variant key '{variant_key}'. Available: {list(cfg.get('variants', {}).keys())}")

    if sources is None:
        sources = load_sources(BASE_DIR)

    proj_dir = custom_project_dir or v_info.get("projectDir") or BASE_DIR
    deliv_dir = custom_deliverables_dir or v_info.get("deliverablesDir") or os.path.abspath(os.path.join(proj_dir, "..", "Deliverables"))

    target_changelog = os.path.join(proj_dir, "CHANGELOG.md")
    if not os.path.exists(target_changelog):
        target_changelog = os.path.join(BASE_DIR, "CHANGELOG.md")

    public_version = ""
    try:
        import calc_time
        if os.path.exists(target_changelog):
            calc_time.update_changelog(target_changelog)
        else:
            calc_time.update_changelog()
        _, public_version = calc_time.extract_latest_versions(target_changelog)
    except Exception as e:
        print(f"Notice: dev time metrics / version extraction skipped: {e}")

    print(f"\n==========================================")
    print(f"Building Edition {variant_key}: {v_info['appName']} {public_version} (Owner: {v_info['owner']})")
    print(f"==========================================")

    html_content = generate_html(v_info, sources, app_version=public_version)

    os.makedirs(proj_dir, exist_ok=True)
    os.makedirs(deliv_dir, exist_ok=True)

    output_html_name = v_info.get("outputHtml", "WWBIMScope.html")
    proj_out = os.path.join(proj_dir, output_html_name)
    proj_index = os.path.join(proj_dir, "index.html")

    with open(proj_out, "w", encoding="utf-8") as f:
        f.write(html_content)
    with open(proj_index, "w", encoding="utf-8") as f:
        f.write(html_content)

    size_mb = os.path.getsize(proj_out) / (1024 * 1024)
    print(f"[{variant_key}] Compiled: {proj_out} ({size_mb:.2f} MB)")
    print(f"[{variant_key}] Mirror entrypoint: {proj_index}")

    deliv_out = os.path.join(deliv_dir, output_html_name)
    deliv_index = os.path.join(deliv_dir, "index.html")

    shutil.copy2(proj_out, deliv_out)
    shutil.copy2(proj_index, deliv_index)

    # Sync favicon and PWA assets
    for asset_name in ["favicon.ico", "favicon.png", "favicon.svg", "icon-192.png", "icon-512.png", "sw.js"]:
        asset_src = os.path.join(proj_dir, asset_name)
        if not os.path.exists(asset_src):
            asset_src = os.path.join(BASE_DIR, asset_name)
        if os.path.exists(asset_src):
            if asset_name == "sw.js" and variant_key == "B":
                with open(asset_src, "r", encoding="utf-8") as sf:
                    sw_code = (
                        sf.read()
                        .replace("wwbimscope-cache-v2", "swbimscope-cache-v2")
                        .replace("bimscope-cache-v2", "swbimscope-cache-v2")
                        .replace("bimscope-cache-v1", "swbimscope-cache-v1")
                        .replace("WWBIMScope.html", "SWBIMScope.html")
                        .replace("BIMScope.html", "SWBIMScope.html")
                        .replace("WWBIM Scope", "SWBIM Scope")
                        .replace("BIM Scope", "SWBIM Scope")
                    )
                with open(os.path.join(proj_dir, "sw.js"), "w", encoding="utf-8") as tf:
                    tf.write(sw_code)
                with open(os.path.join(deliv_dir, "sw.js"), "w", encoding="utf-8") as tf:
                    tf.write(sw_code)
            else:
                shutil.copy2(asset_src, os.path.join(deliv_dir, asset_name))

    # Generate or copy tailored manifest.json
    manifest_src = os.path.join(proj_dir, "manifest.json")
    if not os.path.exists(manifest_src):
        manifest_src = os.path.join(BASE_DIR, "manifest.json")
    if os.path.exists(manifest_src):
        with open(manifest_src, "r", encoding="utf-8") as mf:
            m_data = json.load(mf)
        m_data["name"] = v_info["appName"]
        m_data["short_name"] = v_info["appName"]
        with open(os.path.join(proj_dir, "manifest.json"), "w", encoding="utf-8") as tf:
            json.dump(m_data, tf, indent=2, ensure_ascii=False)
        with open(os.path.join(deliv_dir, "manifest.json"), "w", encoding="utf-8") as tf:
            json.dump(m_data, tf, indent=2, ensure_ascii=False)

    print(f"[{variant_key}] Exported to Deliverables: {deliv_dir}")

    # Sync documentation files if available
    features_src = os.path.join(proj_dir, "FEATURES.md")
    if not os.path.exists(features_src):
        features_src = os.path.join(BASE_DIR, "FEATURES.md")

    # Generate simplified ChangeRelease.md in both Project and Deliverables (without telemetry metrics)
    try:
        import calc_time
        calc_time.generate_change_release(target_changelog, os.path.join(deliv_dir, "ChangeRelease.md"))
        calc_time.generate_change_release(target_changelog, os.path.join(proj_dir, "ChangeRelease.md"))
        print(f"[{variant_key}] Generated simplified ChangeRelease.md: {os.path.join(proj_dir, 'ChangeRelease.md')}")
        print(f"[{variant_key}] Exported simplified ChangeRelease.md: {os.path.join(deliv_dir, 'ChangeRelease.md')}")
    except Exception as e:
        print(f"Notice: ChangeRelease.md generation error: {e}")

    # Ensure Deliverables does not retain old full CHANGELOG.md
    old_deliv_changelog = os.path.join(deliv_dir, "CHANGELOG.md")
    if os.path.exists(old_deliv_changelog):
        try:
            os.remove(old_deliv_changelog)
        except Exception:
            pass

    if os.path.exists(features_src):
        shutil.copy2(features_src, os.path.join(deliv_dir, "FEATURES.md"))

    return {
        "variant": variant_key,
        "appName": v_info["appName"],
        "version": public_version,
        "outputFile": proj_out,
        "deliverablesDir": deliv_dir,
        "sizeMb": size_mb
    }

def main():
    default_variant = "B" if "SWBIM Scope" in BASE_DIR else "A"

    parser = argparse.ArgumentParser(description="Compile standalone single-file BIM viewer.")
    parser.add_argument("--variant", choices=["A", "B", "all"], default=default_variant,
                        help=f"Variant edition to build (default: {default_variant})")
    parser.add_argument("--project-dir", default=None, help="Custom project output directory")
    parser.add_argument("--deliverables-dir", default=None, help="Custom deliverables output directory")
    args = parser.parse_args()

    cfg = load_config()
    sources = load_sources(BASE_DIR)

    if args.variant == "all":
        build_variant("A", cfg, args.project_dir, args.deliverables_dir, sources)
        build_variant("B", cfg, args.project_dir, args.deliverables_dir, sources)
    else:
        build_variant(args.variant, cfg, args.project_dir, args.deliverables_dir, sources)

if __name__ == "__main__":
    main()
