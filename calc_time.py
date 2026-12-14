# -*- coding: utf-8 -*-
import datetime
import json
import os
import re

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
CHANGELOG_PATH = os.path.join(BASE_DIR, "CHANGELOG.md")
BRAIN_DIR = r"C:\Users\wangw\.gemini\antigravity\brain"

KNOWN_CONVERSATIONS = [
    "c32053e9-0d69-4326-bb73-cc3f73cc9237",
    "ac3c9fa6-c749-492a-bc7c-4feab0de10dd",
    "187a8b35-b83c-4416-9500-02799a949159",
]

MILESTONES_A = {
    "2026-09-29": "项目脚手架初始化、Three.js 单文件离线引擎搭建 / Project scaffold & Three.js engine setup",
    "2026-09-30": "3D 罗盘、标高指示、图钉系统与演示模型初始构建 / 3D compass, elevation readouts, pin labels & demo model",
    "2026-10-01": "剖切手柄（Gizmo）、着色与材质系统初版 / Section gizmo controls, shader & material styling",
    "2026-10-02": "FBX 格式扩展、中大型 IFC 流式解析器研发 / FBX format integration, streaming IFC parsing",
    "2026-10-03": "墙体门窗洞口 CSG 布尔减运算、栏杆几何修正、检查器手风琴与层级树重构 / Wall CSG void cutouts, railing fixes, inspector accordions & tree refactor",
    "2026-10-04": "正交/透视切换、NSEW立面图、50步视图撤销重做、右键菜单保留选择、10%微光悬停 / Ortho/Persp toggle, NSEW views, 50-step view history, context menu fix, 10% hover",
    "2026-10-05": "左右面板原地折叠、纯度高亮、CAD标准双向框选、光标轴心环视、底部栏内阴影 / Stationary panels, pure highlight, CAD box selection, pivot orbit, bottom shadow",
    "2026-10-06": "多格式模型副标题与元数据档案全局联动、FBX加载与双语切换加固 / Multi-format subtitle & metadata sync, FBX robust loader",
    "2026-10-07": "多版本 IFC 深度对比模式研发、四色工程着色与幽灵体叠加 / Multi-version IFC comparison engine, 4-color diff & ghost mesh",
    "2026-10-08": "模型对比双态差异树、属性差异表与边界熔断优化 / Difference tree, property diff table & comparison safety guards",
    "2026-10-09": "IFC 几何解析优化、复杂构件平滑折角法线重构 / IFC geometry optimizations & smooth creased normal reconstruction",
    "2026-10-10": "IFC 递归映射堆栈多层屋檐复原与深层属性提取 / IFC recursive mapped item multi-tier roof fixes & deep pset extraction",
    "2026-10-11": "PWA 渐进式应用离线部署、Service Worker 缓存集成 / Progressive Web App (PWA) offline deployment & Service Worker caching",
    "2026-10-12": "文档精准校准与多格式元数据档案治理 / Comprehensive documentation alignment & multi-format metadata governance",
    "2026-10-16": "代码架构深度体检与安全执行效率评估 / Architecture & codebase health audit, security & performance review",
    "2026-10-25": "智能半径/圆弧/球面测量体系与 CAD 级尺寸箭头、单点测量与最大坡度 / Smart radius, arc & sphere measurement, CAD-grade badges, 3D point & slope",
    "2026-10-26": "开发规程沉淀与 3D 几何防错准则确立 / Development guidelines & 3D geometry snapping invariants established",
    "2026-10-27": "空间两点测距（ΔX, ΔY, ΔZ, 俯仰角/方位角）、三点空间夹角与水平投影角测量 / 3D distance & angle measurement, XYZ offsets, pitch/yaw/bearing",
    "2026-10-28": "多点连续折线测量与闭合多边形面积解算（自相交猩红警示与 Earcut 剖分） / Multipoint polyline & 3D polygon area measurement, self-intersection scarlet alert",
    "2026-11-05": "双模式快捷键系统（单键/Revit双键）、动态候选列表、平滑飞入导航与帮助手册重构 / Dual-scheme hotkeys, candidate popup, smooth zoom navigation & help manual refactor",
    "2026-11-06": "变更记录与工时计量引擎全量审计重构 / Changelog comprehensive update & metrics engine overhaul",
    "2026-11-07": "原地环视/极限穿透/穿墙漫游，海量点云渲染与工程分析引擎 (v2 架构确立) / In-place look-around, wheel zoom interior pass-through, massive point cloud engine & PotreeCore integration (v2 architecture established)",
    "2026-11-08": "视口边缘离屏指示雷达指针与测距提示 / Off-screen selection radar indicator & distance tracking",
    "2026-11-09": "点云着色模型微调与构建管线优化 / Point cloud shader tuning & build pipeline optimization",
    "2026-11-11": "双区拖拽追加加载、国际化、多次点击穿透选择与点云 10M 4 档预算滑条 / Dual-zone split drag loading, i18n, cycle pick & point cloud 10M stepped budget",
    "2026-12-13": "OGC 3D Tiles 与 3MX 实景引擎、ContextCapture FBX 递归目录加载、SVY21 与 SGeoid09 高程修正 / OGC 3D Tiles & 3MX streaming, subfolder FBX, SVY21 & SGeoid09 datum",
    "2026-12-14": "Blender FBX 骨骼动画修复、3D Tiles 流式稳定优化与帮助引导更新 / Blender FBX skeletal animation fix, 3D Tiles streaming polish & updated guide"
}

MILESTONES_B = {
    k: (v.split(" / ", 1)[1] if " / " in v else v) for k, v in MILESTONES_A.items()
}
MILESTONES_B["2026-10-06"] = "Multi-format subtitle & metadata sync, FBX robust loader, bilingual toggle sync"

def _is_english_edition(target_path, content_sample=""):
    abs_dir = os.path.dirname(os.path.abspath(target_path))
    if os.path.basename(os.path.dirname(abs_dir)) != "BIM Scope" and os.path.exists(os.path.join(abs_dir, "variant_config.json")):
        try:
            with open(os.path.join(abs_dir, "variant_config.json"), "r", encoding="utf-8") as cf:
                cfg = json.load(cf)
            v_a = cfg.get("variants", {}).get("A", {})
            if v_a.get("projectDir") and os.path.abspath(v_a["projectDir"]) != abs_dir:
                return True
        except Exception:
            pass
    return "This document records all formal version iterations" in content_sample[:300] and not re.search(r"[\u4e00-\u9fff]", content_sample[:300])

def get_milestones(base_dir=BASE_DIR):
    if os.path.basename(os.path.dirname(os.path.abspath(base_dir))) != "BIM Scope":
        return MILESTONES_B
    return MILESTONES_A

MILESTONES = MILESTONES_A

def load_timestamps(base_dir=BASE_DIR):
    times = []
    loaded_history = False

    # 1. Search for historical_telemetry.json
    candidates = [
        os.path.join(base_dir, "historical_telemetry.json"),
        os.path.join(BASE_DIR, "historical_telemetry.json"),
        os.path.join(os.path.dirname(base_dir), "BIM Scope", "Project", "historical_telemetry.json"),
        os.path.join(os.path.dirname(os.path.dirname(base_dir)), "BIM Scope", "Project", "historical_telemetry.json")
    ]
    for hp in candidates:
        if os.path.exists(hp):
            try:
                with open(hp, "r", encoding="utf-8") as f:
                    data = json.load(f)
                    for ca in data.get("historical_timestamps", []):
                        dt = datetime.datetime.fromisoformat(ca.replace('Z', '+00:00'))
                        times.append(dt + datetime.timedelta(hours=8))
                loaded_history = True
                break
            except Exception:
                pass

    # 2. If historical telemetry was loaded, only active ongoing conversations (not in history)
    # need to be read. If not loaded, attempt to read all known conversations.
    convs_to_read = ["187a8b35-b83c-4416-9500-02799a949159"] if loaded_history else KNOWN_CONVERSATIONS

    for cid in convs_to_read:
        p = os.path.join(BRAIN_DIR, cid, ".system_generated", "logs", "transcript.jsonl")
        if os.path.exists(p):
            try:
                with open(p, "r", encoding="utf-8") as f:
                    for line in f:
                        line = line.strip()
                        if not line: continue
                        try:
                            obj = json.loads(line)
                            ca = obj.get("created_at")
                            if ca:
                                dt = datetime.datetime.fromisoformat(ca.replace('Z', '+00:00'))
                                times.append(dt + datetime.timedelta(hours=8))
                        except Exception:
                            pass
            except Exception:
                pass

    times.sort()
    return times

def calculate_time_metrics(base_dir=BASE_DIR):
    times = load_timestamps(base_dir=base_dir)
    if not times:
        return None

    total_steps = len(times)
    start_t = times[0]
    end_t = times[-1]
    cal_span = end_t - start_t
    cal_days = cal_span.days
    cal_hours = int(cal_span.seconds // 3600)
    cal_mins = int((cal_span.seconds % 3600) // 60)

    # Group into active sessions (threshold: 45 min)
    sessions = []
    curr_start = times[0]
    last_t = times[0]
    threshold_sec = 45 * 60

    for t in times[1:]:
        gap = (t - last_t).total_seconds()
        if gap > threshold_sec:
            sessions.append((curr_start, last_t, last_t - curr_start))
            curr_start = t
        last_t = t
    sessions.append((curr_start, last_t, last_t - curr_start))

    total_active_sec = sum(dur.total_seconds() for _, _, dur in sessions)
    active_hrs = int(total_active_sec // 3600)
    active_mins = int((total_active_sec % 3600) // 60)
    active_hrs_dec = total_active_sec / 3600

    # Daily breakdown
    daily_sessions = {}
    for st, en, dur in sessions:
        d = st.strftime("%Y-%m-%d")
        if d not in daily_sessions:
            daily_sessions[d] = {"sec": 0, "intervals": []}
        daily_sessions[d]["sec"] += dur.total_seconds()
        daily_sessions[d]["intervals"].append(f"{st.strftime('%H:%M')}\\~{en.strftime('%H:%M')}")

    breakdown = []
    for d in sorted(daily_sessions.keys()):
        sec = daily_sessions[d]["sec"]
        h = int(sec // 3600)
        m = int((sec % 3600) // 60)
        ints = daily_sessions[d]["intervals"]
        if len(ints) <= 2:
            intervals_str = ", ".join(ints)
        else:
            intervals_str = f"{ints[0]}, {ints[-1]} (共 {len(ints)} 个时段)"
        milestones_map = get_milestones(base_dir)
        breakdown.append({
            "date": d,
            "intervals": intervals_str,
            "time_str": f"{h}h {m:02d}m ({sec/3600:.2f}h)",
            "milestone": milestones_map.get(d, "功能迭代与持续优化 / Feature development")
        })

    return {
        "total_steps": total_steps,
        "start_str": start_t.strftime("%Y-%m-%d %H:%M"),
        "end_str": end_t.strftime("%Y-%m-%d %H:%M"),
        "cal_days": cal_days,
        "cal_hours": cal_hours,
        "cal_mins": cal_mins,
        "active_hrs": active_hrs,
        "active_mins": active_mins,
        "active_hrs_dec": active_hrs_dec,
        "total_sessions": len(sessions),
        "breakdown": breakdown
    }

def format_metrics_markdown(metrics, is_english_only=False):
    if is_english_only:
        rows = []
        for b in metrics["breakdown"]:
            ms = b['milestone']
            if ' / ' in ms:
                ms = ms.split(' / ', 1)[1]
            intervals = re.sub(r'\(共\s*(\d+)\s*个时段\)', r'(\1 sessions)', b['intervals'])
            rows.append(f"| **{b['date']}** | {intervals} | {b['time_str']} | {ms} |")
        breakdown_table = "\n".join(rows)

        return f"""## Development Time Metrics

> ⏱️ **Total Active Development Time**: **{metrics['active_hrs']} Hours {metrics['active_mins']:02d} Minutes ({metrics['active_hrs_dec']:.2f} Hours)**  
> 📅 **Total Calendar Span**: **{metrics['cal_days']} Days {metrics['cal_hours']} Hours {metrics['cal_mins']:02d} Minutes** ({metrics['start_str']} to {metrics['end_str']})  
> 🔢 **Total Engineering Steps**: **{metrics['total_steps']:,} Steps** (across {metrics['total_sessions']} active development sprints)  
> 🔄 **Update Policy**: Recalculated automatically from active development telemetry logs upon every distribution build.

### Daily Breakdown
| Date | Active Sprints | Active Hours | Milestones |
| :--- | :--- | :---: | :--- |
{breakdown_table}
"""

    rows = []
    for b in metrics["breakdown"]:
        rows.append(f"| **{b['date']}** | {b['intervals']} | {b['time_str']} | {b['milestone']} |")
    breakdown_table = "\n".join(rows)

    return f"""## 项目开发耗时统计 / Development Time Metrics

> ⏱️ **项目累计总工时 / Total Active Development Time**: **{metrics['active_hrs']} 小时 {metrics['active_mins']:02d} 分钟 ({metrics['active_hrs_dec']:.2f} Hours)**  
> 📅 **自然时间跨度 / Total Calendar Span**: **{metrics['cal_days']} 天 {metrics['cal_hours']} 小时 {metrics['cal_mins']:02d} 分钟** ({metrics['start_str']} 至 {metrics['end_str']})  
> 🔢 **累计交互与执行步骤 / Total Engineering Steps**: **{metrics['total_steps']:,} Steps** (跨 {metrics['total_sessions']} 个活跃开发会话 Sprint)  
> 🔄 **更新机制 / Update Policy**: 每次版本构建打包发布时基于真实日志自动重新精算累计工时。

### 阶段与每日工时分解 / Daily Breakdown
| 日期 / Date | 活跃开发时段 / Active Sprints | 有效工时 / Active Hours | 核心迭代内容 / Milestones |
| :--- | :--- | :---: | :--- |
{breakdown_table}
"""

def update_changelog(changelog_path=None):
    target_path = changelog_path or CHANGELOG_PATH
    target_dir = os.path.dirname(os.path.abspath(target_path))
    metrics = calculate_time_metrics(base_dir=target_dir)
    if not metrics:
        print("No metrics calculated (transcript not found).")
        return False

    with open(target_path, "r", encoding="utf-8") as f:
        content = f.read()

    is_english_only = _is_english_edition(target_path, content)
    new_section = format_metrics_markdown(metrics, is_english_only=is_english_only)

    # Check if section already exists in CHANGELOG.md
    pattern = r"## (项目开发耗时统计 / )?Development Time Metrics.*?(?=\n---\n\n## \[(?:v1|v2)\.|\Z)"
    if re.search(pattern, content, flags=re.DOTALL):
        updated_content = re.sub(pattern, new_section.rstrip(), content, flags=re.DOTALL)
    else:
        # Insert before the first version header "## [v1." or "## [v2."
        m_pos = re.search(r"## \[(?:v1|v2)\.", content)
        if m_pos:
            first_version_pos = m_pos.start()
            updated_content = (
                content[:first_version_pos]
                + new_section
                + "\n---\n\n"
                + content[first_version_pos:]
            )
        else:
            updated_content = content + "\n\n" + new_section

    with open(target_path, "w", encoding="utf-8") as f:
        f.write(updated_content)

    print(f"Successfully updated {target_path} with total development time: {metrics['active_hrs']}h {metrics['active_mins']:02d}m ({metrics['active_hrs_dec']:.2f}h)")
    return True

def to_public_version(text):
    """Truncates 10-digit <vX.YYMMDDHHMM> version identifiers to 6-digit public <vX.YYMMDD>."""
    if not text:
        return text
    return re.sub(r"\b(v\d+\.\d{6})\d{4}\b", r"\1", str(text))

def extract_latest_versions(changelog_path=None, default_major="v2"):
    """Reads the topmost entry of CHANGELOG.md and returns (internal_ver, public_ver)."""
    target_path = changelog_path or CHANGELOG_PATH
    if target_path and os.path.exists(target_path):
        try:
            with open(target_path, "r", encoding="utf-8") as f:
                content = f.read()
            m = re.search(r"^## \[(v\d+)\.(\d{6})(\d{4})?\]", content, flags=re.MULTILINE)
            if m:
                major = m.group(1)
                yymmdd = m.group(2)
                hhmm = m.group(3) or "0000"
                return f"{major}.{yymmdd}{hhmm}", f"{major}.{yymmdd}"
        except Exception:
            pass
    now = datetime.datetime.now()
    return f"{default_major}.{now.strftime('%y%m%d%H%M')}", f"{default_major}.{now.strftime('%y%m%d')}"

def generate_change_release(src_changelog_path, dst_change_release_path):
    """Generates public ChangeRelease.md with YYMMDD versions, merged same-day entries, and no telemetry metrics."""
    if not os.path.exists(src_changelog_path):
        return False
    with open(src_changelog_path, "r", encoding="utf-8") as f:
        content = f.read()

    # 1. Remove telemetry & daily hours breakdown
    metrics_pattern = r"\n## (?:项目开发耗时统计 / )?Development Time Metrics.*?\n---\n(?=\n## \[(?:v1|v2)\.)"
    content = re.sub(metrics_pattern, "", content, flags=re.DOTALL)

    # 2. Update top versioning convention note to public 6-digit YYMMDD rule
    is_english_only = _is_english_edition(dst_change_release_path, content)
    if is_english_only:
        public_conv = (
            "> **Versioning Convention**:  \n"
            "> - Major version formally upgraded to `v2` starting from massive point cloud support (previously `v1`, displayed as `v2` / `v1` in everyday usage);  \n"
            "> - Public release version follows `<v1|v2>.<YYMMDD>`, where the 6-digit date stamp represents Year, Month, Day."
        )
    else:
        public_conv = (
            "> **版本号命名规则 / Versioning Convention**:  \n"
            "> - 主版本号自点云海量数据支持起正式升级为 `v2`（此前为 `v1`，日常对外显示简写为 `v2` / `v1`）；  \n"
            "> - 对外发布版本号格式为 `<v1|v2>.<YYMMDD>`，小数点后 6 位数字对应发布的年月日。  \n"
            "> - Major version formally upgraded to `v2` starting from massive point cloud support (previously `v1`, displayed as `v2` / `v1` in everyday usage);  \n"
            "> - Public release version follows `<v1|v2>.<YYMMDD>`, where the 6-digit date stamp represents Year, Month, Day."
        )
    content = re.sub(
        r"> \*\*(?:版本号命名规则 / )?Versioning Convention\*\*:.*?(?=\n\s*---)",
        public_conv,
        content,
        count=1,
        flags=re.DOTALL,
    )

    # 3. Parse release sections and merge entries sharing the same (major, yymmdd)
    header_re = re.compile(
        r"^## \[(v\d+)\.(\d{6})(?:\d{4})?\]\s*-\s*(\d{4}-\d{2}-\d{2})(?:\s+\d{2}:\d{2})?[^\n]*$",
        flags=re.MULTILINE,
    )
    matches = list(header_re.finditer(content))
    if not matches:
        result = to_public_version(content)
    else:
        prefix = content[:matches[0].start()].rstrip()
        merged_order = []
        merged_dates = {}
        merged_bodies = {}
        for idx, m in enumerate(matches):
            major = m.group(1)
            yymmdd = m.group(2)
            date_str = m.group(3)
            key = (major, yymmdd)
            body_end = matches[idx + 1].start() if idx + 1 < len(matches) else len(content)
            body = content[m.end():body_end].strip()
            body = re.sub(r"^(?:---\s*\n)+", "", body)
            body = re.sub(r"(?:\n\s*---)+\s*$", "", body).strip()
            if key not in merged_dates:
                merged_order.append(key)
                merged_dates[key] = date_str
                merged_bodies[key] = []
            if body:
                merged_bodies[key].append(body)

        blocks = []
        for major, yymmdd in merged_order:
            key = (major, yymmdd)
            hdr = f"## [{major}.{yymmdd}] - {merged_dates[key]}"
            body_joined = "\n\n".join(merged_bodies[key])
            blocks.append(f"{hdr}\n\n{body_joined}" if body_joined else hdr)

        result = f"{prefix}\n\n" + "\n\n---\n\n".join(blocks) + "\n"
        result = to_public_version(result)
        result = re.sub(r"\n{3,}", "\n\n", result)

    if not is_english_only:
        # Exclude internal multi-edition / partner references from public Edition A release notes
        result = re.sub(
            r"\n### 双版本参数化构建系统与品牌所有权隔离.*?(?=\n### |\n---|\Z)",
            "",
            result,
            flags=re.DOTALL,
        )
        result = re.sub(
            r"\n- \*\*三方远端多仓库自动化隔离发布管线.*?(?=\n- \*\*|\n### |\n---|\Z)",
            "",
            result,
            flags=re.DOTALL,
        )
        result = re.sub(r"\n{3,}", "\n\n", result).strip() + "\n"

    with open(dst_change_release_path, "w", encoding="utf-8") as f:
        f.write(result)
    return True

if __name__ == '__main__':
    update_changelog()
