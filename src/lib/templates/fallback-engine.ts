import type { AppCategory, PrdSpec, TrackId } from "@/lib/types";

function esc(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function classifyIdea(idea: string): AppCategory {
  const lower = idea.toLowerCase();
  if (/(看板|kanban|todo|待办|任务|排期|迭代|sprint|工单|jira|trello)/i.test(lower)) {
    return "kanban";
  }
  if (/(计算|房贷|月供|利率|还款|税|分期|roi|收益|预算|换算|calculator)/i.test(lower)) {
    return "calculator";
  }
  if (/(个人主页|简历|作品集|名片|portfolio|resume|about me|自我介绍|博主)/i.test(lower)) {
    return "portfolio";
  }
  if (
    /(咖啡|探店|手冲|拿铁|cafe|coffee|领养|宠物|猫|狗|平台|商城|市集|广场|目录|社区|租房|民宿|二手|预约|课程|图鉴|书单|菜谱|directory|marketplace)/i.test(
      lower,
    )
  ) {
    return "directory";
  }
  return "custom";
}

function inferTitle(idea: string, category: AppCategory): string {
  const trimmed = idea
    .replace(/^(帮我|请|我想|我要|做一个|做个|设计一个|生成一个)/, "")
    .replace(/[，。！？,.!?].*$/, "")
    .trim();

  if (trimmed.length >= 2 && trimmed.length <= 16) {
    return trimmed;
  }

  switch (category) {
    case "kanban":
      return "FlowDeck 敏捷项目看板";
    case "directory":
      if (/咖啡|探店|手冲|拿铁|cafe|coffee/i.test(idea)) {
        return "BeanMap · 独立咖啡探店志";
      }
      return /宠物|猫|狗|领养/.test(idea) ? "毛孩驿站 · 宠物领养平台" : "精选资源广场";
    case "calculator":
      return /房贷|月供/.test(idea) ? "房贷智算 · 月供对比器" : "智能方案计算器";
    case "portfolio":
      return "CraftCard 互动个人主页";
    default:
      return trimmed.slice(0, 14) || "智能创意工作台";
  }
}

export function buildFallbackPrd(idea: string): PrdSpec {
  const category = classifyIdea(idea);
  const title = inferTitle(idea, category);

  const presets: Record<AppCategory, Omit<PrdSpec, "title">> = {
    kanban: {
      subtitle: "优先级调度 × 状态流转 × 本地云端双持久化",
      tagline: "把零散想法拆成可执行任务流，状态切换实时留存。",
      category: "kanban",
      targetUsers: ["独立开发者与小团队", "产品项目经理", "个人效率进阶用户"],
      problem: "传统待办列表缺乏优先级分级与流转视图，任务一多就失焦。",
      coreFeatures: [
        { title: "多视图任务流", desc: "支持紧凑列表快速点击流转与三列看板拖拽式推进" },
        { title: "优先级与截止日", desc: "按 P0/P1/P2 优先级筛选、关键词搜索与快速新建" },
        { title: "刷新不丢失", desc: "接入 ATOMS_DB，任务改动自动持久化至本地与后端" },
      ],
      stateSchemaSummary: "tasks: { id, title, priority, due, status }[]",
      trackABrief: "Track A (Nova): 亮色紧凑列表工作台，强调顶部快录、表格行内一键切状态与进度条。",
      trackBBrief: "Track B (Kael): 深色三列看板驾驶舱，带顶部 KPI 指标卡与分列状态推进。",
      handoffNote: "已锁定任务状态模型与持久化契约，请双路按不同视图形态并发交付。",
    },
    directory: {
      subtitle: "多维筛选 × 收藏清单 × 在线提交即时入库",
      tagline: "支持实时搜索、标签过滤、收藏与发布新记录的轻量社区应用。",
      category: "directory",
      targetUsers: ["供需双方精准匹配用户", "垂直兴趣社区成员", "轻量活动/资源组织者"],
      problem: "信息分散在聊天群里难以检索，缺乏结构化筛选与在线登记闭环。",
      coreFeatures: [
        { title: "多维标签筛选", desc: "按分类、关键词即时检索，高亮匹配条目" },
        { title: "一键收藏与详情", desc: "支持收藏心仪项目并展开行内申请或详情弹窗" },
        { title: "发布与申请留存", desc: "在线提交表单立即追加至列表并跨刷新持久保存" },
      ],
      stateSchemaSummary: "items: CardItem[], favorites: string[], applications: Submission[]",
      trackABrief: "Track A (Nova): 亮色左侧筛选栏 + 紧凑横向信息行与行内快速申请展开。",
      trackBBrief: "Track B (Kael): 深色视觉画廊卡片网格 + SVG 徽章 + 详情弹窗与右侧申请动态。",
      handoffNote: "请围绕用户输入的细分场景填充示例数据，双路采用截然不同的目录形态。",
    },
    calculator: {
      subtitle: "实时参数试算 × 提前还款对比 × 方案保存",
      tagline: "拖动滑块即时看清月供与利息差额，多套方案一键存表对比。",
      category: "calculator",
      targetUsers: ["购房贷款决策者", "家庭财务规划人群", "需要多方案对比的测算用户"],
      problem: "普通计算器只能单次算出一个数字，无法直观对比等额本息/本金及提前还款收益。",
      coreFeatures: [
        { title: "双模式实时测算", desc: "支持等额本息与等额本金实时对比，滑块拖动即时出数" },
        { title: "提前还款对比", desc: "模拟提前还本后节省的总利息与缩短周期，带 SVG 占比图" },
        { title: "方案快照保存", desc: "把当前参数存为对比方案表，刷新页面依然保留" },
      ],
      stateSchemaSummary: "inputs: LoanParams, savedPlans: SavedPlan[]",
      trackABrief: "Track A (Nova): 亮色精算对照表，同屏并排对比等额本息 vs 等额本金各项指标。",
      trackBBrief: "Track B (Kael): 深色金融驾驶舱，大字 KPI 卡片 + 动态 SVG 本息构成条。",
      handoffNote: "核心算式需准确无 NaN，保存方案与当前参数均需接入 ATOMS_DB。",
    },
    portfolio: {
      subtitle: "双栏履历 / Bento 主页 × 在线编辑 × 访客留言",
      tagline: "既是高质感个人主页，也能随时切换编辑模式并收集访客留言。",
      category: "portfolio",
      targetUsers: ["AI 工程师与设计师", "独立创作者", "求职展示个人代表作候选人"],
      problem: "静态个人网页每次改一句话都要重新部署，且缺乏互动留言闭环。",
      coreFeatures: [
        { title: "所见即所得编辑", desc: "一键开启编辑模式，在线改写姓名、头衔与简介并保存" },
        { title: "作品集标签过滤", desc: "按技术栈/领域筛选代表项目，支持复制联系方式" },
        { title: "持久化留言板", desc: "访客提交合作意向或评价后即时上墙，刷新不消失" },
      ],
      stateSchemaSummary: "profile: ProfileInfo, projTag: string, messages: Comment[]",
      trackABrief: "Track A (Nova): 亮色瑞士双栏侧边栏履历风，左侧名片导航 + 右侧时间轴代表作与极简留言。",
      trackBBrief: "Track B (Kael): 暗夜 Bento 网格创作者工作室，顶部 Hero 状态横幅 + 三列作品卡片。",
      handoffNote: "避免写死不可改内容，编辑态保存和留言提交均需真实落盘。",
    },
    custom: {
      subtitle: "结构化工作区 × 状态流转 × 在线新增与持久化",
      tagline: `围绕「${title}」构建的高可用交互应用，支持检索、状态标记与新增入库。`,
      category: "custom",
      targetUsers: ["高频使用该场景的核心用户", "需要沉淀数据记录的管理者", "移动端与桌面端轻量使用者"],
      problem: `目前「${title}」相关流程缺乏直观统一的操作面板，记录易散落丢失。`,
      coreFeatures: [
        { title: "实时 KPI 概览", desc: "自动统计条目总数、进行中与已完成指标" },
        { title: "快捷筛选与状态流转", desc: "关键词检索、分类标签过滤与一键切换状态" },
        { title: "快速录入与双端留存", desc: "提交新记录即时更新视图，并通过 ATOMS_DB 持久保存" },
      ],
      stateSchemaSummary: "records: { id, title, tag, note, status }[]",
      trackABrief: "Track A (Nova): 亮色秩序数据表格工作台，聚焦极速录入与表格式批量管理。",
      trackBBrief: "Track B (Kael): 深色脉冲指标仪表盘，带进度条与双列质感卡片流。",
      handoffNote: "请紧扣用户原始想法定制字段与默认种子条目，双路采用表格 vs 卡片差异布局。",
    },
  };

  return {
    title,
    ...presets[category],
  };
}

function buildHead(title: string, css: string): string {
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${esc(title)}</title>
<style>
${css}
</style>
</head>`;
}

/* ============================================================================
 * 1. KANBAN: Track A (Light Compact Table Workbench) vs Track B (Dark 3-Col Board)
 * ========================================================================== */
function renderKanbanTrackA(prd: PrdSpec): string {
  const css = `
  :root { --bg:#f8f7f4; --surface:#ffffff; --border:#e2dfd7; --text:#141413; --muted:#6b6962; --accent:#1e5eff; --danger:#dc2626; }
  * { box-sizing:border-box; }
  body { margin:0; font-family:"PingFang SC","Hiragino Sans GB","Microsoft YaHei",system-ui,sans-serif; background:var(--bg); color:var(--text); overflow-x:hidden; line-height:1.5; }
  .wrap { max-width:980px; margin:0 auto; padding:22px 18px 48px; }
  .topbar { display:flex; flex-wrap:wrap; justify-content:space-between; align-items:flex-end; gap:14px; border-bottom:2px solid var(--text); padding-bottom:14px; margin-bottom:16px; }
  h1 { margin:0; font-size:22px; letter-spacing:-0.02em; }
  .sub { font-size:12px; color:var(--muted); margin-top:4px; }
  .prog-wrap { min-width:220px; }
  .prog-meta { display:flex; justify-content:space-between; font-size:12px; font-weight:600; margin-bottom:5px; }
  .prog-bar { height:7px; background:#e7e4dc; border-radius:999px; overflow:hidden; }
  .prog-fill { height:100%; background:var(--accent); transition:width .2s; }
  .composer { background:var(--surface); border:1px solid var(--border); border-radius:12px; padding:12px; display:grid; grid-template-columns:1fr 110px 140px auto; gap:8px; margin-bottom:14px; }
  input, select, button { font-family:inherit; font-size:13px; border-radius:8px; border:1px solid var(--border); padding:8px 11px; background:var(--surface); color:var(--text); }
  button { cursor:pointer; font-weight:600; }
  .btn-primary { background:var(--text); color:#fff; border-color:transparent; }
  .toolbar { display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:10px; margin-bottom:12px; }
  .pills { display:flex; gap:6px; flex-wrap:wrap; }
  .pill { background:var(--surface); color:var(--muted); border-radius:999px; padding:5px 12px; font-size:12px; }
  .pill.active { background:var(--accent); color:#fff; border-color:transparent; }
  .table-card { background:var(--surface); border:1px solid var(--border); border-radius:12px; overflow-x:auto; }
  table { width:100%; border-collapse:collapse; font-size:13px; }
  th, td { text-align:left; padding:11px 12px; border-bottom:1px solid var(--border); }
  th { font-size:11px; color:var(--muted); text-transform:uppercase; background:#faf9f6; }
  tr:last-child td { border-bottom:none; }
  .prio { font-size:11px; font-weight:700; padding:2px 8px; border-radius:6px; display:inline-block; }
  .p0 { background:#fee2e2; color:#b91c1c; }
  .p1 { background:#fef3c7; color:#b45309; }
  .p2 { background:#dcfce7; color:#15803d; }
  .status-btn { padding:4px 10px; font-size:12px; border-radius:999px; background:#eff4ff; color:var(--accent); border-color:#c7d8ff; }
  .status-btn.done { background:#dcfce7; color:#15803d; border-color:#bbf7d0; }
  .toast { position:fixed; bottom:16px; right:16px; background:var(--text); color:#fff; padding:8px 14px; border-radius:999px; font-size:12px; opacity:0; transition:opacity .2s; pointer-events:none; }
  .toast.show { opacity:1; }
  @media (max-width:760px) { .composer { grid-template-columns:1fr 1fr; } }
  `;

  return `${buildHead(prd.title, css)}
<body>
<div class="wrap">
  <div class="topbar">
    <div>
      <h1>${esc(prd.title)} · 极速列表台</h1>
      <div class="sub">${esc(prd.tagline)}</div>
    </div>
    <div class="prog-wrap">
      <div class="prog-meta"><span id="statText">0/0 完成</span><span id="pctText">0%</span></div>
      <div class="prog-bar"><div class="prog-fill" id="progFill" style="width:0%"></div></div>
    </div>
  </div>

  <form class="composer" id="addForm">
    <input id="titleInput" placeholder="输入新任务，回车立即加入清单…" required maxlength="80" />
    <select id="prioInput" aria-label="优先级">
      <option value="P0">P0 紧急</option>
      <option value="P1" selected>P1 高优</option>
      <option value="P2">P2 常规</option>
    </select>
    <input id="dueInput" type="date" aria-label="截止日期" />
    <button type="submit" class="btn-primary">+ 快速录入</button>
  </form>

  <div class="toolbar">
    <div class="pills" id="filterPills">
      <button type="button" class="pill active" data-prio="ALL">全部</button>
      <button type="button" class="pill" data-prio="P0">P0</button>
      <button type="button" class="pill" data-prio="P1">P1</button>
      <button type="button" class="pill" data-prio="P2">P2</button>
    </div>
    <div style="display:flex;gap:8px;">
      <input id="searchInput" placeholder="过滤任务名称…" style="width:180px;" />
      <button type="button" id="resetBtn">重置</button>
    </div>
  </div>

  <div class="table-card">
    <table>
      <thead><tr><th>优先级</th><th>任务内容</th><th>当前状态（点击流转）</th><th>截止日</th><th>操作</th></tr></thead>
      <tbody id="taskRows"></tbody>
    </table>
  </div>
</div>
<div class="toast" id="toast">已保存</div>

<script>
(function(){
  var DEFAULT_STATE = {
    filterPrio: "ALL",
    tasks: [
      { id: "k1", title: "完成核心交互原型与数据持久化验证", priority: "P0", due: "2026-12-18", status: "doing" },
      { id: "k2", title: "梳理用户路径与异常降级边界", priority: "P1", due: "2026-12-20", status: "todo" },
      { id: "k3", title: "完成移动端断点适配与对比度检查", priority: "P2", due: "2026-12-22", status: "todo" },
      { id: "k4", title: "初始化项目仓库并打通云端发布链路", priority: "P0", due: "2026-12-16", status: "done" }
    ]
  };
  var CYCLE = ["todo", "doing", "done"];
  var LABEL = { todo: "待处理", doing: "进行中", done: "已完成" };

  var state = window.ATOMS_DB ? window.ATOMS_DB.load(DEFAULT_STATE) : DEFAULT_STATE;
  if (!Array.isArray(state.tasks)) state = JSON.parse(JSON.stringify(DEFAULT_STATE));
  var query = "";

  function toast(msg) {
    var t = document.getElementById("toast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(t._tid);
    t._tid = setTimeout(function(){ t.classList.remove("show"); }, 1400);
  }

  function persist(msg) {
    if (window.ATOMS_DB) window.ATOMS_DB.save(state);
    if (msg) toast(msg);
  }

  function render() {
    var total = state.tasks.length;
    var doneCount = state.tasks.filter(function(x){ return x.status === "done"; }).length;
    var pct = total ? Math.round((doneCount / total) * 100) : 0;
    document.getElementById("statText").textContent = doneCount + "/" + total + " 已完成";
    document.getElementById("pctText").textContent = pct + "%";
    document.getElementById("progFill").style.width = pct + "%";

    document.querySelectorAll("#filterPills .pill").forEach(function(b) {
      b.classList.toggle("active", b.getAttribute("data-prio") === state.filterPrio);
    });

    var filtered = state.tasks.filter(function(t) {
      if (state.filterPrio !== "ALL" && t.priority !== state.filterPrio) return false;
      if (query && t.title.toLowerCase().indexOf(query) === -1) return false;
      return true;
    });

    var tbody = document.getElementById("taskRows");
    tbody.innerHTML = "";
    if (filtered.length === 0) {
      tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;color:var(--muted);padding:24px;">暂无匹配任务</td></tr>';
      return;
    }

    filtered.forEach(function(task) {
      var tr = document.createElement("tr");
      var pCls = task.priority === "P0" ? "p0" : (task.priority === "P1" ? "p1" : "p2");
      tr.innerHTML =
        '<td><span class="prio ' + pCls + '">' + task.priority + '</span></td>' +
        '<td class="t-title" style="font-weight:600;"></td>' +
        '<td><button type="button" class="status-btn ' + (task.status === "done" ? "done" : "") + '"></button></td>' +
        '<td style="color:var(--muted);font-size:12px;">' + (task.due || "未设定") + '</td>' +
        '<td><button type="button" class="del-btn" style="color:var(--danger);padding:4px 8px;font-size:12px;">删除</button></td>';

      tr.querySelector(".t-title").textContent = task.title;
      var stBtn = tr.querySelector(".status-btn");
      stBtn.textContent = LABEL[task.status] || "待处理";
      stBtn.onclick = function() {
        var idx = CYCLE.indexOf(task.status);
        task.status = CYCLE[(idx + 1) % CYCLE.length];
        persist("状态已切换为「" + LABEL[task.status] + "」");
        render();
      };
      tr.querySelector(".del-btn").onclick = function() {
        state.tasks = state.tasks.filter(function(x){ return x.id !== task.id; });
        persist("已删除任务");
        render();
      };
      tbody.appendChild(tr);
    });
  }

  document.getElementById("addForm").addEventListener("submit", function(e) {
    e.preventDefault();
    var titleEl = document.getElementById("titleInput");
    var title = titleEl.value.trim();
    if (!title) return;
    state.tasks.unshift({
      id: "k_" + Date.now().toString(36),
      title: title,
      priority: document.getElementById("prioInput").value,
      due: document.getElementById("dueInput").value || "2026-12-30",
      status: "todo"
    });
    titleEl.value = "";
    persist("新任务已入库");
    render();
  });

  document.getElementById("filterPills").addEventListener("click", function(e) {
    var btn = e.target.closest("[data-prio]");
    if (!btn) return;
    state.filterPrio = btn.getAttribute("data-prio");
    persist();
    render();
  });

  document.getElementById("searchInput").addEventListener("input", function(e) {
    query = e.target.value.trim().toLowerCase();
    render();
  });

  document.getElementById("resetBtn").addEventListener("click", function() {
    state = window.ATOMS_DB ? window.ATOMS_DB.reset(DEFAULT_STATE) : JSON.parse(JSON.stringify(DEFAULT_STATE));
    toast("已重置示例数据");
    render();
  });

  window.addEventListener("atoms-db-synced", function(e) {
    if (e.detail && Array.isArray(e.detail.tasks)) {
      state = e.detail;
      render();
    }
  });

  render();
})();
</script>
</body>
</html>`;
}

function renderKanbanTrackB(prd: PrdSpec): string {
  const css = `
  :root { --bg:#0b0f17; --surface:#131a26; --card:#1a2232; --border:#273247; --text:#f1f5f9; --muted:#94a3b8; --accent:#f59e0b; --danger:#f43f5e; }
  * { box-sizing: border-box; }
  body { margin: 0; font-family: "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", system-ui, sans-serif; background: var(--bg); color: var(--text); overflow-x: hidden; line-height: 1.5; }
  .wrap { max-width: 1120px; margin: 0 auto; padding: 24px 18px 48px; }
  header { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 16px; margin-bottom: 20px; }
  h1 { margin: 0; font-size: 24px; letter-spacing: -0.02em; }
  .sub { color: var(--muted); font-size: 13px; margin-top: 4px; }
  .stats { display: flex; gap: 10px; flex-wrap: wrap; }
  .stat { background: var(--surface); border: 1px solid var(--border); border-radius: 10px; padding: 8px 14px; font-size: 12px; color: var(--muted); }
  .stat strong { display: block; font-size: 18px; color: var(--text); }
  .composer { background: var(--surface); border: 1px solid var(--border); border-radius: 14px; padding: 14px; display: grid; grid-template-columns: 1fr 110px 140px auto; gap: 10px; margin-bottom: 16px; }
  input, select, button { font-family: inherit; font-size: 13px; border-radius: 9px; border: 1px solid var(--border); padding: 9px 12px; background: var(--bg); color: var(--text); }
  button { cursor: pointer; font-weight: 600; }
  .btn-primary { background: var(--accent); color: #111; border-color: transparent; }
  .toolbar { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 10px; margin-bottom: 16px; }
  .pills { display: flex; gap: 8px; flex-wrap: wrap; }
  .pill { background: var(--surface); color: var(--muted); border: 1px solid var(--border); padding: 6px 12px; border-radius: 999px; font-size: 12px; }
  .pill.active { background: var(--accent); color: #111; border-color: transparent; }
  .board { display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px; }
  .col { background: var(--surface); border: 1px solid var(--border); border-radius: 14px; padding: 14px; min-height: 360px; display: flex; flex-direction: column; gap: 10px; }
  .col-head { display: flex; justify-content: space-between; align-items: center; font-size: 13px; font-weight: 700; padding-bottom: 8px; border-bottom: 1px solid var(--border); }
  .count { font-size: 11px; padding: 2px 8px; border-radius: 999px; background: var(--bg); color: var(--muted); border: 1px solid var(--border); }
  .task { background: var(--card); border: 1px solid var(--border); border-radius: 11px; padding: 12px; display: flex; flex-direction: column; gap: 8px; }
  .task-top { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
  .prio { font-size: 11px; font-weight: 700; padding: 2px 7px; border-radius: 6px; }
  .p0 { background: rgba(244,63,94,.16); color: var(--danger); }
  .p1 { background: rgba(245,158,11,.18); color: #fbbf24; }
  .p2 { background: rgba(16,185,129,.16); color: #34d399; }
  .task-title { font-size: 14px; font-weight: 600; margin: 0; }
  .task-actions { display: flex; gap: 6px; margin-top: 4px; }
  .btn-mini { padding: 5px 8px; font-size: 11px; background: var(--bg); color: var(--text); }
  .btn-del { color: var(--danger); margin-left: auto; }
  .toast { position: fixed; bottom: 16px; right: 16px; background: var(--text); color: var(--bg); padding: 8px 14px; border-radius: 999px; font-size: 12px; opacity: 0; pointer-events: none; transition: opacity .2s; }
  .toast.show { opacity: 1; }
  @media (max-width: 820px) { .composer { grid-template-columns: 1fr 1fr; } .board { grid-template-columns: 1fr; } }
  `;

  return `${buildHead(prd.title, css)}
<body>
<div class="wrap">
  <header>
    <div>
      <h1>${esc(prd.title)} · 三列视觉看板</h1>
      <div class="sub">${esc(prd.tagline)}</div>
    </div>
    <div class="stats" id="stats"></div>
  </header>

  <form class="composer" id="addForm">
    <input id="titleInput" placeholder="输入新任务，例如：完成登录接口联调…" required maxlength="80" />
    <select id="prioInput" aria-label="优先级">
      <option value="P0">P0 紧急</option>
      <option value="P1" selected>P1 高优</option>
      <option value="P2">P2 常规</option>
    </select>
    <input id="dueInput" type="date" aria-label="截止日期" />
    <button type="submit" class="btn-primary">+ 添加任务</button>
  </form>

  <div class="toolbar">
    <div class="pills" id="filterPills">
      <button type="button" class="pill active" data-prio="ALL">全部优先级</button>
      <button type="button" class="pill" data-prio="P0">P0 紧急</button>
      <button type="button" class="pill" data-prio="P1">P1 高优</button>
      <button type="button" class="pill" data-prio="P2">P2 常规</button>
    </div>
    <div style="display:flex;gap:8px;align-items:center;">
      <input id="searchInput" placeholder="搜索任务关键词…" style="width:190px;" />
      <button type="button" id="resetBtn" class="btn-mini">重置示例</button>
    </div>
  </div>

  <div class="board" id="board"></div>
</div>
<div class="toast" id="toast">已自动保存</div>

<script>
(function(){
  var DEFAULT_STATE = {
    filterPrio: "ALL",
    tasks: [
      { id: "k1", title: "完成核心交互原型与数据持久化验证", priority: "P0", due: "2026-12-18", status: "doing" },
      { id: "k2", title: "梳理用户路径与异常降级边界", priority: "P1", due: "2026-12-20", status: "todo" },
      { id: "k3", title: "完成移动端断点适配与对比度检查", priority: "P2", due: "2026-12-22", status: "todo" },
      { id: "k4", title: "初始化项目仓库并打通云端发布链路", priority: "P0", due: "2026-12-16", status: "done" }
    ]
  };
  var COLS = [
    { id: "todo", label: "待处理 · To Do" },
    { id: "doing", label: "进行中 · Doing" },
    { id: "done", label: "已完成 · Done" }
  ];
  var state = window.ATOMS_DB ? window.ATOMS_DB.load(DEFAULT_STATE) : DEFAULT_STATE;
  if (!Array.isArray(state.tasks)) state = JSON.parse(JSON.stringify(DEFAULT_STATE));
  var query = "";

  function showToast(msg) {
    var t = document.getElementById("toast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(t._tid);
    t._tid = setTimeout(function(){ t.classList.remove("show"); }, 1400);
  }
  function persist(msg) {
    if (window.ATOMS_DB) window.ATOMS_DB.save(state);
    if (msg) showToast(msg);
  }
  function render() {
    var total = state.tasks.length;
    var doneCount = state.tasks.filter(function(x){ return x.status === "done"; }).length;
    var doingCount = state.tasks.filter(function(x){ return x.status === "doing"; }).length;
    var pct = total ? Math.round((doneCount / total) * 100) : 0;
    document.getElementById("stats").innerHTML =
      '<div class="stat"><strong>' + total + '</strong>总任务</div>' +
      '<div class="stat"><strong>' + doingCount + '</strong>进行中</div>' +
      '<div class="stat"><strong>' + pct + '%</strong>完成率</div>';
    var board = document.getElementById("board");
    board.innerHTML = "";
    COLS.forEach(function(col, colIdx) {
      var items = state.tasks.filter(function(t) {
        if (t.status !== col.id) return false;
        if (state.filterPrio !== "ALL" && t.priority !== state.filterPrio) return false;
        if (query && t.title.toLowerCase().indexOf(query) === -1) return false;
        return true;
      });
      var colEl = document.createElement("section");
      colEl.className = "col";
      colEl.innerHTML = '<div class="col-head"><span>' + col.label + '</span><span class="count">' + items.length + '</span></div>';
      if (items.length === 0) {
        var empty = document.createElement("div");
        empty.style.cssText = "color:var(--muted);font-size:12px;padding:18px 8px;text-align:center;";
        empty.textContent = "暂无匹配任务";
        colEl.appendChild(empty);
      }
      items.forEach(function(task) {
        var card = document.createElement("article");
        card.className = "task";
        var prioClass = task.priority === "P0" ? "p0" : (task.priority === "P1" ? "p1" : "p2");
        card.innerHTML =
          '<div class="task-top"><span class="prio ' + prioClass + '">' + task.priority + '</span><span style="font-size:11px;color:var(--muted);">截止 ' + (task.due || "未设定") + '</span></div>' +
          '<p class="task-title"></p><div class="task-actions"></div>';
        card.querySelector(".task-title").textContent = task.title;
        var actions = card.querySelector(".task-actions");
        if (colIdx > 0) {
          var prevBtn = document.createElement("button");
          prevBtn.type = "button";
          prevBtn.className = "btn-mini";
          prevBtn.textContent = "← 左移";
          prevBtn.onclick = function() { task.status = COLS[colIdx - 1].id; persist("已更新状态并保存"); render(); };
          actions.appendChild(prevBtn);
        }
        if (colIdx < COLS.length - 1) {
          var nextBtn = document.createElement("button");
          nextBtn.type = "button";
          nextBtn.className = "btn-mini";
          nextBtn.textContent = "推进 →";
          nextBtn.onclick = function() { task.status = COLS[colIdx + 1].id; persist("已推进状态并保存"); render(); };
          actions.appendChild(nextBtn);
        }
        var delBtn = document.createElement("button");
        delBtn.type = "button";
        delBtn.className = "btn-mini btn-del";
        delBtn.textContent = "删除";
        delBtn.onclick = function() { state.tasks = state.tasks.filter(function(x){ return x.id !== task.id; }); persist("已删除并同步"); render(); };
        actions.appendChild(delBtn);
        colEl.appendChild(card);
      });
      board.appendChild(colEl);
    });
    document.querySelectorAll("#filterPills .pill").forEach(function(btn) {
      btn.classList.toggle("active", btn.getAttribute("data-prio") === state.filterPrio);
    });
  }
  document.getElementById("addForm").addEventListener("submit", function(e) {
    e.preventDefault();
    var titleEl = document.getElementById("titleInput");
    var title = titleEl.value.trim();
    if (!title) return;
    state.tasks.unshift({ id: "k_" + Date.now().toString(36), title: title, priority: document.getElementById("prioInput").value, due: document.getElementById("dueInput").value || "2026-12-30", status: "todo" });
    titleEl.value = "";
    persist("新任务已入库");
    render();
  });
  document.getElementById("filterPills").addEventListener("click", function(e) {
    var btn = e.target.closest("[data-prio]");
    if (!btn) return;
    state.filterPrio = btn.getAttribute("data-prio");
    persist();
    render();
  });
  document.getElementById("searchInput").addEventListener("input", function(e) { query = e.target.value.trim().toLowerCase(); render(); });
  document.getElementById("resetBtn").addEventListener("click", function() {
    state = window.ATOMS_DB ? window.ATOMS_DB.reset(DEFAULT_STATE) : JSON.parse(JSON.stringify(DEFAULT_STATE));
    showToast("已重置示例数据");
    render();
  });
  window.addEventListener("atoms-db-synced", function(e) { if (e.detail && Array.isArray(e.detail.tasks)) { state = e.detail; render(); } });
  render();
})();
</script>
</body>
</html>`;
}

/* ============================================================================
 * 2. DIRECTORY: Track A (Light Sidebar + Compact Rows) vs Track B (Dark Card Gallery + Modal)
 * ========================================================================== */
function directorySeed(idea: string, prd: PrdSpec) {
  const combined = idea + prd.title;
  const isCafe = /咖啡|探店|手冲|拿铁|cafe|coffee/i.test(combined);
  const isPet = !isCafe && /宠物|猫|狗|领养|毛孩/.test(combined);

  if (isCafe) {
    return {
      isPet: false,
      tags: ["全部", "手冲特调", "安静办公", "社区老店"],
      formHeading: "推荐新店到探店榜",
      namePh: "咖啡馆名称与招牌豆（如：木白烘焙所 · 埃塞水洗）",
      cityPh: "所在商圈与街道（如：上海 · 永康路）",
      descPh: "风味特点、插座/WiFi 体验或打卡建议…",
      items: [
        { id: "d1", name: "木白烘焙所 · 埃塞瑰夏手冲", tag: "手冲特调", city: "上海 · 永康路", age: "评分 4.9 · 自家烘焙", desc: "明亮柑橘与茉莉花香，吧台可近距离交流冲煮参数，出品极稳。", badge: "手冲必去" },
        { id: "d2", name: "QuietDesk · 极简阅读咖啡馆", tag: "安静办公", city: "杭州 · 天目里", age: "评分 4.8 · 全席插座", desc: "双层挑高自然采光，长桌配备独立电源与低噪背景音，适合深度 coding。", badge: "办公友好" },
        { id: "d3", name: "南巷窗口 · 十年社区意式馆", tag: "社区老店", city: "成都 · 玉林", age: "评分 4.9 · 口碑老店", desc: "招牌 Dirty 油脂厚实丝滑，邻里氛围轻松，周末常有客座豆拼配。", badge: "社区宝藏" },
        { id: "d4", name: "Citrus Lab · 创意气泡冰萃", tag: "手冲特调", city: "北京 · 五道营", age: "评分 4.7 · 季节限定", desc: "冷萃搭配西柚迷迭香与海盐奶盖，胡同露台视角开阔。", badge: "季节限定" },
      ],
    };
  }

  return {
    isPet,
    tags: isPet ? ["全部", "猫咪", "狗狗"] : ["全部", "热门", "高口碑", "入门"],
    formHeading: isPet ? "发布送养 / 登记" : "发布新条目",
    namePh: isPet ? "宠物昵称与品种（如：团子 · 英短）" : "条目标题（如：周末线下体验专场）",
    cityPh: isPet ? "所在城市与区域（如：上海 · 静安）" : "区域或分类说明",
    descPh: isPet ? "性格、疫苗情况或联系方式…" : "详细说明与联系备注…",
    items: isPet
      ? [
          { id: "d1", name: "橘宝 · 3个月橘猫", tag: "猫咪", city: "上海 · 徐汇", age: "3个月 · 已驱虫", desc: "性格黏人爱呼噜，会用猫砂，期待有封窗的温暖家庭。", badge: "待领养" },
          { id: "d2", name: "豆包 · 1岁柯基", tag: "狗狗", city: "杭州 · 西湖", age: "1岁 · 已绝育", desc: "亲近人类不乱叫，喜欢每天早晚散步半小时。", badge: "待领养" },
          { id: "d3", name: "煤球 · 6个月黑猫", tag: "猫咪", city: "北京 · 朝阳", age: "6个月 · 疫苗齐全", desc: "活泼聪明会捡球，适合新手养猫家庭。", badge: "热门" },
          { id: "d4", name: "布丁 · 2岁金毛", tag: "狗狗", city: "深圳 · 南山", age: "2岁 · 性格温顺", desc: "已做基础指令训练，和小朋友相处非常友好。", badge: "待领养" },
        ]
      : [
          { id: "d1", name: `${prd.title} · 精选方案 #01`, tag: "热门", city: "线上可约", age: "今日上新", desc: "覆盖核心高频需求，支持在线预约与即时响应。", badge: "推荐" },
          { id: "d2", name: `${prd.title} · 社区严选 #02`, tag: "高口碑", city: "同城优先", age: "已核验", desc: "高性价比标准服务包，反馈评分 4.9/5.0。", badge: "认证" },
          { id: "d3", name: `${prd.title} · 轻量体验 #03`, tag: "入门", city: "全城通用", age: "随时可用", desc: "低门槛快速体验方案，适合首次尝试的新用户。", badge: "开放中" },
          { id: "d4", name: `${prd.title} · 定制专场 #04`, tag: "热门", city: "周末开放", age: "名额有限", desc: "针对精细化需求定制，支持提交个性化备注。", badge: "可预约" },
        ],
  };
}

function renderDirectoryTrackA(idea: string, prd: PrdSpec): string {
  const seed = directorySeed(idea, prd);
  const css = `
  :root { --bg:#faf8f5; --surface:#ffffff; --border:#e7e2da; --text:#1c1917; --muted:#78716c; --accent:#0d9488; --chip:#f1ede6; }
  * { box-sizing:border-box; }
  body { margin:0; font-family:"PingFang SC","Hiragino Sans GB","Microsoft YaHei",system-ui,sans-serif; background:var(--bg); color:var(--text); overflow-x:hidden; line-height:1.5; }
  .wrap { max-width:1100px; margin:0 auto; padding:22px 18px 48px; display:grid; grid-template-columns:280px 1fr; gap:18px; align-items:start; }
  .sidebar { background:var(--surface); border:1px solid var(--border); border-radius:14px; padding:16px; display:flex; flex-direction:column; gap:14px; position:sticky; top:16px; }
  h1 { margin:0; font-size:20px; }
  .sub { font-size:12px; color:var(--muted); margin:4px 0 0; }
  .pills { display:flex; flex-direction:column; gap:6px; }
  .pill { text-align:left; border:1px solid var(--border); background:var(--bg); color:var(--muted); border-radius:9px; padding:7px 11px; font-size:12px; cursor:pointer; font-weight:600; }
  .pill.active { background:var(--accent); color:#fff; border-color:transparent; }
  input, select, textarea, button { font-family:inherit; font-size:13px; border-radius:8px; border:1px solid var(--border); padding:8px 10px; background:var(--surface); color:var(--text); }
  button { cursor:pointer; font-weight:600; }
  .btn-primary { background:var(--accent); color:#fff; border-color:transparent; }
  .main { display:flex; flex-direction:column; gap:12px; }
  .search-bar { display:flex; gap:10px; align-items:center; background:var(--surface); border:1px solid var(--border); border-radius:12px; padding:10px 12px; }
  .row-list { display:flex; flex-direction:column; gap:10px; }
  .row-item { background:var(--surface); border:1px solid var(--border); border-radius:12px; padding:14px; display:flex; flex-direction:column; gap:8px; }
  .row-top { display:flex; justify-content:space-between; align-items:center; gap:10px; }
  .badge { font-size:11px; padding:2px 8px; border-radius:999px; background:var(--chip); color:var(--accent); font-weight:700; }
  .inline-apply { display:none; grid-template-columns:1fr 1fr auto; gap:8px; padding-top:8px; border-top:1px dashed var(--border); }
  .inline-apply.open { display:grid; }
  .toast { position:fixed; bottom:16px; right:16px; background:var(--text); color:#fff; padding:8px 14px; border-radius:999px; font-size:12px; opacity:0; transition:opacity .2s; pointer-events:none; }
  .toast.show { opacity:1; }
  @media (max-width:840px) { .wrap { grid-template-columns:1fr; } .sidebar { position:static; } .inline-apply { grid-template-columns:1fr; } }
  `;

  return `${buildHead(prd.title, css)}
<body>
<div class="wrap">
  <aside class="sidebar">
    <div>
      <h1>${esc(prd.title)}</h1>
      <p class="sub">${esc(prd.tagline)}</p>
    </div>
    <div id="kpiLine" style="font-size:12px;color:var(--muted);border-top:1px solid var(--border);padding-top:10px;"></div>
    <div class="pills" id="tagPills"></div>

    <form id="publishForm" style="display:flex;flex-direction:column;gap:8px;border-top:1px solid var(--border);padding-top:12px;">
      <strong style="font-size:13px;">${esc(seed.formHeading)}</strong>
      <input id="fName" placeholder="${esc(seed.namePh)}" required maxlength="40" />
      <select id="fTag" aria-label="分类"></select>
      <input id="fCity" placeholder="${esc(seed.cityPh)}" required maxlength="30" />
      <textarea id="fDesc" rows="2" placeholder="${esc(seed.descPh)}" required maxlength="120"></textarea>
      <button type="submit" class="btn-primary">+ 立即发布</button>
    </form>

    <div style="border-top:1px solid var(--border);padding-top:10px;">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
        <strong style="font-size:12px;">最近申请记录</strong>
        <button type="button" id="resetBtn" style="padding:3px 7px;font-size:11px;">重置</button>
      </div>
      <div id="appList" style="display:flex;flex-direction:column;gap:6px;max-height:170px;overflow:auto;"></div>
    </div>
  </aside>

  <main class="main">
    <div class="search-bar">
      <input id="searchBox" placeholder="在列表行中搜索名称、城市或特征…" style="flex:1;border:none;outline:none;" />
    </div>
    <div class="row-list" id="rowList"></div>
  </main>
</div>
<div class="toast" id="toast">已保存</div>

<script>
(function(){
  var TAGS = ${JSON.stringify(seed.tags)};
  var DEFAULT_STATE = {
    activeTag: "全部",
    onlyFav: false,
    items: ${JSON.stringify(seed.items)},
    favorites: ["d1"],
    applications: []
  };
  var state = window.ATOMS_DB ? window.ATOMS_DB.load(DEFAULT_STATE) : DEFAULT_STATE;
  if (!Array.isArray(state.items)) state = JSON.parse(JSON.stringify(DEFAULT_STATE));
  var query = "";
  var openApplyId = null;

  function toast(msg) {
    var el = document.getElementById("toast");
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(el._tid);
    el._tid = setTimeout(function(){ el.classList.remove("show"); }, 1400);
  }
  function save(msg) {
    if (window.ATOMS_DB) window.ATOMS_DB.save(state);
    if (msg) toast(msg);
  }
  var sel = document.getElementById("fTag");
  TAGS.filter(function(t){ return t !== "全部"; }).forEach(function(t) {
    var o = document.createElement("option");
    o.value = t;
    o.textContent = t;
    sel.appendChild(o);
  });

  function render() {
    document.getElementById("kpiLine").textContent =
      "在线 " + state.items.length + " 条 · 收藏 " + state.favorites.length + " 条 · 申请 " + state.applications.length + " 次";

    var pillsEl = document.getElementById("tagPills");
    pillsEl.innerHTML = "";
    TAGS.forEach(function(tag) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "pill" + (!state.onlyFav && state.activeTag === tag ? " active" : "");
      b.textContent = "筛选：" + tag;
      b.onclick = function() { state.onlyFav = false; state.activeTag = tag; save(); render(); };
      pillsEl.appendChild(b);
    });
    var favB = document.createElement("button");
    favB.type = "button";
    favB.className = "pill" + (state.onlyFav ? " active" : "");
    favB.textContent = "★ 我的收藏 (" + state.favorites.length + ")";
    favB.onclick = function() { state.onlyFav = !state.onlyFav; save(); render(); };
    pillsEl.appendChild(favB);

    var filtered = state.items.filter(function(item) {
      if (state.onlyFav && state.favorites.indexOf(item.id) === -1) return false;
      if (!state.onlyFav && state.activeTag !== "全部" && item.tag !== state.activeTag) return false;
      if (query && (item.name + " " + item.city + " " + item.desc).toLowerCase().indexOf(query) === -1) return false;
      return true;
    });

    var list = document.getElementById("rowList");
    list.innerHTML = "";
    if (filtered.length === 0) {
      list.innerHTML = '<div class="row-item" style="text-align:center;color:var(--muted);">暂无匹配条目</div>';
    }
    filtered.forEach(function(item) {
      var isFav = state.favorites.indexOf(item.id) !== -1;
      var row = document.createElement("article");
      row.className = "row-item";
      row.innerHTML =
        '<div class="row-top">' +
          '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;"><span class="badge"></span><strong class="r-name" style="font-size:15px;"></strong><span class="r-meta" style="font-size:12px;color:var(--muted);"></span></div>' +
          '<div style="display:flex;gap:6px;"><button type="button" class="fav-btn">' + (isFav ? "♥ 已收藏" : "♡ 收藏") + '</button><button type="button" class="btn-primary open-btn">快速申请</button></div>' +
        '</div>' +
        '<div class="r-desc" style="font-size:13px;color:var(--muted);"></div>' +
        '<form class="inline-apply ' + (openApplyId === item.id ? "open" : "") + '">' +
          '<input class="in-contact" placeholder="称呼与联系方式" required maxlength="40" />' +
          '<input class="in-note" placeholder="简短备注" maxlength="60" />' +
          '<button type="submit" class="btn-primary">提交意向</button>' +
        '</form>';

      row.querySelector(".badge").textContent = item.tag;
      row.querySelector(".r-name").textContent = item.name;
      row.querySelector(".r-meta").textContent = item.city + " · " + item.age;
      row.querySelector(".r-desc").textContent = item.desc;

      row.querySelector(".fav-btn").onclick = function() {
        if (isFav) state.favorites = state.favorites.filter(function(id){ return id !== item.id; });
        else state.favorites.push(item.id);
        save(isFav ? "已取消收藏" : "已收藏");
        render();
      };
      row.querySelector(".open-btn").onclick = function() {
        openApplyId = openApplyId === item.id ? null : item.id;
        render();
      };
      row.querySelector(".inline-apply").onsubmit = function(e) {
        e.preventDefault();
        var contact = row.querySelector(".in-contact").value.trim();
        var note = row.querySelector(".in-note").value.trim();
        if (!contact) return;
        state.applications.unshift({
          id: "a_" + Date.now().toString(36),
          targetName: item.name,
          contact: contact,
          note: note,
          time: new Date().toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" })
        });
        openApplyId = null;
        save("申请已提交并持久化");
        render();
      };
      list.appendChild(row);
    });

    var appList = document.getElementById("appList");
    appList.innerHTML = "";
    if (state.applications.length === 0) {
      appList.innerHTML = '<div style="font-size:11px;color:var(--muted);">暂无申请记录</div>';
    } else {
      state.applications.forEach(function(app) {
        var d = document.createElement("div");
        d.style.cssText = "background:var(--bg);border:1px solid var(--border);border-radius:8px;padding:7px 9px;font-size:11px;";
        d.innerHTML = '<strong></strong><div style="color:var(--muted);"></div>';
        d.querySelector("strong").textContent = app.targetName + " · " + app.contact;
        d.querySelector("div").textContent = (app.note || "已登记") + " · " + app.time;
        appList.appendChild(d);
      });
    }
  }

  document.getElementById("searchBox").addEventListener("input", function(e) { query = e.target.value.trim().toLowerCase(); render(); });
  document.getElementById("publishForm").addEventListener("submit", function(e) {
    e.preventDefault();
    var name = document.getElementById("fName").value.trim();
    var tag = document.getElementById("fTag").value;
    var city = document.getElementById("fCity").value.trim();
    var desc = document.getElementById("fDesc").value.trim();
    if (!name || !city || !desc) return;
    state.items.unshift({ id: "d_" + Date.now().toString(36), name: name, tag: tag, city: city, age: "刚刚发布", desc: desc, badge: "新发布" });
    e.target.reset();
    save("发布成功，刷新仍在");
    render();
  });
  document.getElementById("resetBtn").addEventListener("click", function() {
    state = window.ATOMS_DB ? window.ATOMS_DB.reset(DEFAULT_STATE) : JSON.parse(JSON.stringify(DEFAULT_STATE));
    openApplyId = null;
    toast("已恢复示例");
    render();
  });
  window.addEventListener("atoms-db-synced", function(e) { if (e.detail && Array.isArray(e.detail.items)) { state = e.detail; render(); } });
  render();
})();
</script>
</body>
</html>`;
}

function renderDirectoryTrackB(idea: string, prd: PrdSpec): string {
  const seed = directorySeed(idea, prd);
  const css = `
  :root { --bg:#0d1117; --surface:#151b24; --card:#1b2330; --border:#2a3548; --text:#f8fafc; --muted:#94a3b8; --accent:#f59e0b; --chip:#242e3f; }
  * { box-sizing: border-box; }
  body { margin:0; font-family: "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", system-ui, sans-serif; background:var(--bg); color:var(--text); overflow-x:hidden; line-height:1.5; }
  .wrap { max-width: 1120px; margin: 0 auto; padding: 24px 18px 48px; }
  .hero { background: linear-gradient(135deg, #171f2e 0%, #111622 100%); border:1px solid var(--border); border-radius:16px; padding:20px 22px; display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:16px; margin-bottom:18px; }
  .hero h1 { margin:0; font-size:24px; }
  .hero p { margin:4px 0 0; color:var(--muted); font-size:13px; }
  .kpi-row { display:flex; gap:10px; }
  .kpi { background:var(--bg); border:1px solid var(--border); border-radius:10px; padding:8px 14px; font-size:12px; color:var(--muted); }
  .kpi strong { display:block; font-size:18px; color:var(--text); }
  .layout { display:grid; grid-template-columns: 1fr 330px; gap:16px; align-items:start; }
  .controls { display:flex; flex-wrap:wrap; gap:10px; justify-content:space-between; align-items:center; margin-bottom:14px; }
  .pills { display:flex; gap:8px; flex-wrap:wrap; }
  .pill { border:1px solid var(--border); background:var(--surface); color:var(--muted); border-radius:999px; padding:6px 13px; font-size:12px; cursor:pointer; font-weight:600; }
  .pill.active { background:var(--accent); color:#111; border-color:transparent; }
  input, select, textarea, button { font-family:inherit; font-size:13px; border-radius:9px; border:1px solid var(--border); padding:9px 11px; background:var(--bg); color:var(--text); }
  button { cursor:pointer; font-weight:600; }
  .grid { display:grid; grid-template-columns: repeat(2, 1fr); gap:12px; }
  .card { background:var(--card); border:1px solid var(--border); border-radius:14px; padding:15px; display:flex; flex-direction:column; gap:8px; }
  .card-top { display:flex; justify-content:space-between; align-items:center; gap:8px; }
  .badge { font-size:11px; padding:2px 8px; border-radius:999px; background:var(--chip); color:var(--accent); font-weight:700; }
  .fav-btn { border:none; background:transparent; font-size:16px; padding:2px 6px; color:var(--muted); }
  .fav-btn.on { color:#f43f5e; }
  .card h3 { margin:0; font-size:16px; }
  .meta { font-size:12px; color:var(--muted); }
  .desc { margin:0; font-size:13px; color:var(--muted); }
  .card-foot { display:flex; gap:8px; margin-top:4px; }
  .btn-primary { background:var(--accent); color:#111; border-color:transparent; }
  .btn-ghost { background:var(--bg); color:var(--text); }
  .panel { background:var(--surface); border:1px solid var(--border); border-radius:14px; padding:16px; display:flex; flex-direction:column; gap:12px; }
  .panel h2 { margin:0; font-size:15px; }
  .form-stack { display:flex; flex-direction:column; gap:9px; }
  .log-list { display:flex; flex-direction:column; gap:8px; max-height:240px; overflow:auto; }
  .log-item { background:var(--bg); border:1px solid var(--border); border-radius:9px; padding:9px 11px; font-size:12px; }
  .modal-bg { position:fixed; inset:0; background:rgba(0,0,0,.6); display:none; align-items:center; justify-content:center; padding:16px; z-index:40; }
  .modal-bg.open { display:flex; }
  .modal { background:var(--surface); border:1px solid var(--border); border-radius:16px; max-width:440px; width:100%; padding:20px; display:flex; flex-direction:column; gap:12px; }
  .toast { position:fixed; bottom:16px; right:16px; background:var(--text); color:var(--bg); padding:8px 14px; border-radius:999px; font-size:12px; opacity:0; transition:opacity .2s; pointer-events:none; }
  .toast.show { opacity:1; }
  @media (max-width: 860px) { .layout { grid-template-columns: 1fr; } .grid { grid-template-columns: 1fr; } }
  `;

  return `${buildHead(prd.title, css)}
<body>
<div class="wrap">
  <section class="hero">
    <div>
      <h1>${esc(prd.title)} · 视觉画廊</h1>
      <p>${esc(prd.tagline)}</p>
    </div>
    <div class="kpi-row" id="kpis"></div>
  </section>

  <div class="layout">
    <div>
      <div class="controls">
        <div class="pills" id="tagPills"></div>
        <input id="searchBox" placeholder="搜索名称、城市或特征…" style="min-width:210px;" />
      </div>
      <div class="grid" id="cardGrid"></div>
    </div>

    <aside style="display:flex;flex-direction:column;gap:14px;">
      <section class="panel">
        <h2>${esc(seed.formHeading)}</h2>
        <form class="form-stack" id="publishForm">
          <input id="fName" placeholder="${esc(seed.namePh)}" required maxlength="40" />
          <select id="fTag" aria-label="分类"></select>
          <input id="fCity" placeholder="${esc(seed.cityPh)}" required maxlength="30" />
          <textarea id="fDesc" rows="2" placeholder="${esc(seed.descPh)}" required maxlength="120"></textarea>
          <button type="submit" class="btn-primary">立即发布到广场</button>
        </form>
      </section>

      <section class="panel">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <h2>已提交的申请 / 预约记录</h2>
          <button type="button" id="resetBtn" class="btn-ghost" style="padding:4px 8px;font-size:11px;">重置</button>
        </div>
        <div class="log-list" id="appList"></div>
      </section>
    </aside>
  </div>
</div>

<div class="modal-bg" id="modalBg">
  <div class="modal">
    <div style="display:flex;justify-content:space-between;align-items:center;">
      <h3 id="mTitle" style="margin:0;"></h3>
      <button type="button" id="mClose" class="btn-ghost" style="padding:4px 10px;">关闭</button>
    </div>
    <div id="mMeta" class="meta"></div>
    <p id="mDesc" style="margin:0;font-size:13px;"></p>
    <form id="applyForm" class="form-stack">
      <input id="aContact" placeholder="你的称呼与联系方式（如：林先生 138****1234）" required maxlength="50" />
      <input id="aNote" placeholder="备注说明（如：居住环境 / 期望时间）" maxlength="80" />
      <button type="submit" class="btn-primary">提交意向申请</button>
    </form>
  </div>
</div>
<div class="toast" id="toast">已保存</div>

<script>
(function(){
  var TAGS = ${JSON.stringify(seed.tags)};
  var DEFAULT_STATE = {
    activeTag: "全部",
    onlyFav: false,
    items: ${JSON.stringify(seed.items)},
    favorites: ["d1"],
    applications: []
  };
  var state = window.ATOMS_DB ? window.ATOMS_DB.load(DEFAULT_STATE) : DEFAULT_STATE;
  if (!Array.isArray(state.items)) state = JSON.parse(JSON.stringify(DEFAULT_STATE));
  var query = "";
  var currentItem = null;

  function toast(msg) {
    var el = document.getElementById("toast");
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(el._tid);
    el._tid = setTimeout(function(){ el.classList.remove("show"); }, 1500);
  }
  function save(msg) {
    if (window.ATOMS_DB) window.ATOMS_DB.save(state);
    if (msg) toast(msg);
  }
  var selectEl = document.getElementById("fTag");
  TAGS.filter(function(t){ return t !== "全部"; }).forEach(function(t) {
    var opt = document.createElement("option");
    opt.value = t;
    opt.textContent = t;
    selectEl.appendChild(opt);
  });

  function render() {
    document.getElementById("kpis").innerHTML =
      '<div class="kpi"><strong>' + state.items.length + '</strong>在线条目</div>' +
      '<div class="kpi"><strong>' + state.favorites.length + '</strong>已收藏</div>' +
      '<div class="kpi"><strong>' + state.applications.length + '</strong>申请记录</div>';
    var pillsEl = document.getElementById("tagPills");
    pillsEl.innerHTML = "";
    TAGS.forEach(function(tag) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "pill" + (!state.onlyFav && state.activeTag === tag ? " active" : "");
      b.textContent = tag;
      b.onclick = function() { state.onlyFav = false; state.activeTag = tag; save(); render(); };
      pillsEl.appendChild(b);
    });
    var favPill = document.createElement("button");
    favPill.type = "button";
    favPill.className = "pill" + (state.onlyFav ? " active" : "");
    favPill.textContent = "只看收藏 (" + state.favorites.length + ")";
    favPill.onclick = function() { state.onlyFav = !state.onlyFav; save(); render(); };
    pillsEl.appendChild(favPill);

    var filtered = state.items.filter(function(item) {
      if (state.onlyFav && state.favorites.indexOf(item.id) === -1) return false;
      if (!state.onlyFav && state.activeTag !== "全部" && item.tag !== state.activeTag) return false;
      if (query && (item.name + " " + item.city + " " + item.desc).toLowerCase().indexOf(query) === -1) return false;
      return true;
    });

    var grid = document.getElementById("cardGrid");
    grid.innerHTML = "";
    if (filtered.length === 0) {
      grid.innerHTML = '<div class="card" style="grid-column:1/-1;text-align:center;color:var(--muted);">没有找到匹配条目，可以调整筛选或直接在右侧发布一条。</div>';
    }
    filtered.forEach(function(item) {
      var isFav = state.favorites.indexOf(item.id) !== -1;
      var card = document.createElement("article");
      card.className = "card";
      card.innerHTML =
        '<div class="card-top"><span class="badge"></span><button type="button" class="fav-btn ' + (isFav ? 'on' : '') + '" aria-label="收藏">' + (isFav ? '♥' : '♡') + '</button></div>' +
        '<h3></h3><div class="meta"></div><p class="desc"></p>' +
        '<div class="card-foot"><button type="button" class="btn-primary" style="flex:1;">弹窗查看 / 提交意向</button></div>';
      card.querySelector(".badge").textContent = item.tag + " · " + (item.badge || "开放");
      card.querySelector("h3").textContent = item.name;
      card.querySelector(".meta").textContent = item.city + " · " + item.age;
      card.querySelector(".desc").textContent = item.desc;
      card.querySelector(".fav-btn").onclick = function() {
        if (isFav) state.favorites = state.favorites.filter(function(id){ return id !== item.id; });
        else state.favorites.push(item.id);
        save(isFav ? "已取消收藏" : "已加入收藏并保存");
        render();
      };
      card.querySelector(".btn-primary").onclick = function() {
        currentItem = item;
        document.getElementById("mTitle").textContent = item.name;
        document.getElementById("mMeta").textContent = item.tag + " · " + item.city + " · " + item.age;
        document.getElementById("mDesc").textContent = item.desc;
        document.getElementById("modalBg").classList.add("open");
      };
      grid.appendChild(card);
    });

    var appList = document.getElementById("appList");
    appList.innerHTML = "";
    if (state.applications.length === 0) {
      appList.innerHTML = '<div style="font-size:12px;color:var(--muted);">暂无申请记录，点击任意卡片即可提交并持久化保存。</div>';
    } else {
      state.applications.forEach(function(app) {
        var row = document.createElement("div");
        row.className = "log-item";
        row.innerHTML = '<strong></strong><div style="color:var(--muted);margin-top:2px;"></div>';
        row.querySelector("strong").textContent = app.targetName + " — " + app.contact;
        row.querySelector("div").textContent = (app.note || "已意向登记") + " · " + app.time;
        appList.appendChild(row);
      });
    }
  }

  document.getElementById("searchBox").addEventListener("input", function(e) { query = e.target.value.trim().toLowerCase(); render(); });
  document.getElementById("publishForm").addEventListener("submit", function(e) {
    e.preventDefault();
    var name = document.getElementById("fName").value.trim();
    var tag = document.getElementById("fTag").value;
    var city = document.getElementById("fCity").value.trim();
    var desc = document.getElementById("fDesc").value.trim();
    if (!name || !city || !desc) return;
    state.items.unshift({ id: "d_" + Date.now().toString(36), name: name, tag: tag, city: city, age: "刚刚发布", desc: desc, badge: "新发布" });
    e.target.reset();
    save("发布成功，刷新后依然存在");
    render();
  });
  document.getElementById("mClose").addEventListener("click", function() { document.getElementById("modalBg").classList.remove("open"); });
  document.getElementById("applyForm").addEventListener("submit", function(e) {
    e.preventDefault();
    if (!currentItem) return;
    var contact = document.getElementById("aContact").value.trim();
    var note = document.getElementById("aNote").value.trim();
    if (!contact) return;
    state.applications.unshift({
      id: "a_" + Date.now().toString(36),
      targetName: currentItem.name,
      contact: contact,
      note: note,
      time: new Date().toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" })
    });
    e.target.reset();
    document.getElementById("modalBg").classList.remove("open");
    save("意向申请已保存");
    render();
  });
  document.getElementById("resetBtn").addEventListener("click", function() {
    state = window.ATOMS_DB ? window.ATOMS_DB.reset(DEFAULT_STATE) : JSON.parse(JSON.stringify(DEFAULT_STATE));
    toast("已恢复初始示例");
    render();
  });
  window.addEventListener("atoms-db-synced", function(e) { if (e.detail && Array.isArray(e.detail.items)) { state = e.detail; render(); } });
  render();
})();
</script>
</body>
</html>`;
}

/* ============================================================================
 * 3. CALCULATOR: Track A (Light Side-by-Side Ledger) vs Track B (Dark Visual Cockpit)
 * ========================================================================== */
function renderCalculatorTrackA(prd: PrdSpec): string {
  const css = `
  :root { --bg:#f4f7f9; --surface:#ffffff; --border:#dce3ea; --text:#0f172a; --muted:#64748b; --accent:#0f766e; --accent2:#d97706; }
  * { box-sizing:border-box; }
  body { margin:0; font-family:"PingFang SC","Hiragino Sans GB","Microsoft YaHei",system-ui,sans-serif; background:var(--bg); color:var(--text); overflow-x:hidden; line-height:1.5; }
  .wrap { max-width:1040px; margin:0 auto; padding:22px 18px 48px; display:flex; flex-direction:column; gap:14px; }
  header { display:flex; flex-wrap:wrap; justify-content:space-between; align-items:flex-end; gap:12px; border-bottom:2px solid var(--text); padding-bottom:12px; }
  h1 { margin:0; font-size:22px; }
  .sub { font-size:12px; color:var(--muted); margin-top:4px; }
  .panel { background:var(--surface); border:1px solid var(--border); border-radius:12px; padding:16px; }
  .sliders { display:grid; grid-template-columns:repeat(4, 1fr); gap:14px; }
  label { display:flex; justify-content:space-between; font-size:12px; color:var(--muted); font-weight:600; margin-bottom:6px; }
  label strong { color:var(--text); }
  input[type="range"] { width:100%; accent-color:var(--accent); }
  button { font-family:inherit; font-size:13px; border-radius:8px; border:1px solid var(--border); padding:8px 12px; background:var(--surface); color:var(--text); cursor:pointer; font-weight:600; }
  .btn-primary { background:var(--accent); color:#fff; border-color:transparent; }
  table { width:100%; border-collapse:collapse; font-size:13px; }
  th, td { text-align:left; padding:10px; border-bottom:1px solid var(--border); }
  th { font-size:11px; color:var(--muted); background:#f8fafc; }
  .num { font-family:ui-monospace,monospace; font-weight:700; }
  .toast { position:fixed; bottom:16px; right:16px; background:var(--text); color:#fff; padding:8px 14px; border-radius:999px; font-size:12px; opacity:0; transition:opacity .2s; pointer-events:none; }
  .toast.show { opacity:1; }
  @media (max-width:860px) { .sliders { grid-template-columns:1fr 1fr; } }
  `;

  return `${buildHead(prd.title, css)}
<body>
<div class="wrap">
  <header>
    <div>
      <h1>${esc(prd.title)} · 精算对照报表</h1>
      <div class="sub">${esc(prd.tagline)}</div>
    </div>
    <div style="display:flex;gap:8px;">
      <button type="button" id="savePlanBtn" class="btn-primary">+ 保存对比快照</button>
      <button type="button" id="resetBtn">恢复默认</button>
    </div>
  </header>

  <section class="panel">
    <div class="sliders">
      <div><label><span>贷款总额</span><strong id="vAmount">150 万</strong></label><input id="rAmount" type="range" min="20" max="600" step="5" value="150" /></div>
      <div><label><span>贷款年限</span><strong id="vYears">30 年</strong></label><input id="rYears" type="range" min="5" max="30" step="1" value="30" /></div>
      <div><label><span>年利率</span><strong id="vRate">3.25%</strong></label><input id="rRate" type="range" min="2.0" max="6.0" step="0.05" value="3.25" /></div>
      <div><label><span>第3年提前还款</span><strong id="vPrepay">20 万</strong></label><input id="rPrepay" type="range" min="0" max="200" step="5" value="20" /></div>
    </div>
  </section>

  <section class="panel" style="overflow-x:auto;">
    <strong style="display:block;font-size:14px;margin-bottom:10px;">等额本息 vs 等额本金 · 同屏精算对比表</strong>
    <table>
      <thead><tr><th>对比维度</th><th>等额本息（每月固定）</th><th>等额本金（逐月递减）</th></tr></thead>
      <tbody id="compareRows"></tbody>
    </table>
  </section>

  <section class="panel" style="overflow-x:auto;">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
      <strong style="font-size:14px;">已保存对比方案（刷新保留）</strong>
      <span id="planCount" style="font-size:12px;color:var(--muted);"></span>
    </div>
    <table>
      <thead><tr><th>方案参数</th><th>方式</th><th>首月月供</th><th>提前还款省息</th><th>操作</th></tr></thead>
      <tbody id="planRows"></tbody>
    </table>
  </section>
</div>
<div class="toast" id="toast">已保存</div>

<script>
(function(){
  var DEFAULT_STATE = {
    amount: 150, years: 30, rate: 3.25, mode: "equal_installment", prepay: 20,
    savedPlans: [{ id: "p1", label: "基准 150万 · 30年 · 3.25%", modeLabel: "等额本息", monthly: "¥6,528", savedInterest: "¥13.7 万" }]
  };
  var state = window.ATOMS_DB ? window.ATOMS_DB.load(DEFAULT_STATE) : DEFAULT_STATE;
  if (typeof state.amount !== "number") state = JSON.parse(JSON.stringify(DEFAULT_STATE));

  function toast(msg) {
    var t = document.getElementById("toast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(t._tid);
    t._tid = setTimeout(function(){ t.classList.remove("show"); }, 1400);
  }
  function persist(msg) { if (window.ATOMS_DB) window.ATOMS_DB.save(state); if (msg) toast(msg); }

  function calcAll() {
    var P = state.amount * 10000, n = state.years * 12, r = state.rate / 100 / 12;
    var prepay = Math.min(state.prepay * 10000, P * 0.8);
    var pow = Math.pow(1 + r, n);
    var mA = P * (r * pow) / (pow - 1);
    var intA = mA * n - P;
    var mB = P / n + P * r;
    var intB = (n + 1) * P * r / 2;
    var remain = Math.max(12, n - Math.min(3, state.years - 1) * 12);
    var saved = prepay * r * remain * 0.56;
    return {
      mA: Math.round(mA), intA: Math.round(intA), netA: Math.max(0, Math.round(intA - saved)),
      mB: Math.round(mB), intB: Math.round(intB), netB: Math.max(0, Math.round(intB - saved)),
      saved: Math.round(saved)
    };
  }

  function render() {
    document.getElementById("rAmount").value = state.amount;
    document.getElementById("rYears").value = state.years;
    document.getElementById("rRate").value = state.rate;
    document.getElementById("rPrepay").value = state.prepay;
    document.getElementById("vAmount").textContent = state.amount + " 万";
    document.getElementById("vYears").textContent = state.years + " 年";
    document.getElementById("vRate").textContent = Number(state.rate).toFixed(2) + "%";
    document.getElementById("vPrepay").textContent = state.prepay + " 万";

    var c = calcAll();
    document.getElementById("compareRows").innerHTML =
      '<tr><td>首月月供</td><td class="num">¥' + c.mA.toLocaleString("zh-CN") + '</td><td class="num">¥' + c.mB.toLocaleString("zh-CN") + '</td></tr>' +
      '<tr><td>原计划总利息</td><td class="num">' + (c.intA / 10000).toFixed(1) + ' 万</td><td class="num">' + (c.intB / 10000).toFixed(1) + ' 万</td></tr>' +
      '<tr><td>提前还款后实付利息</td><td class="num">' + (c.netA / 10000).toFixed(1) + ' 万</td><td class="num">' + (c.netB / 10000).toFixed(1) + ' 万</td></tr>' +
      '<tr><td>预计省息收益</td><td class="num" style="color:var(--accent);">' + (c.saved / 10000).toFixed(1) + ' 万</td><td class="num" style="color:var(--accent);">' + (c.saved / 10000).toFixed(1) + ' 万</td></tr>';

    document.getElementById("planCount").textContent = state.savedPlans.length + " 套方案";
    var tbody = document.getElementById("planRows");
    tbody.innerHTML = "";
    state.savedPlans.forEach(function(p) {
      var tr = document.createElement("tr");
      tr.innerHTML = '<td></td><td></td><td class="num"></td><td class="num"></td><td><button type="button" style="padding:3px 8px;font-size:11px;">删除</button></td>';
      var cells = tr.querySelectorAll("td");
      cells[0].textContent = p.label;
      cells[1].textContent = p.modeLabel;
      cells[2].textContent = p.monthly;
      cells[3].textContent = p.savedInterest;
      tr.querySelector("button").onclick = function() {
        state.savedPlans = state.savedPlans.filter(function(x){ return x.id !== p.id; });
        persist("已移除方案");
        render();
      };
      tbody.appendChild(tr);
    });
  }

  ["rAmount", "rYears", "rRate", "rPrepay"].forEach(function(id) {
    document.getElementById(id).addEventListener("input", function(e) {
      var v = parseFloat(e.target.value);
      if (id === "rAmount") state.amount = v;
      if (id === "rYears") state.years = v;
      if (id === "rRate") state.rate = v;
      if (id === "rPrepay") state.prepay = v;
      persist();
      render();
    });
  });

  document.getElementById("savePlanBtn").addEventListener("click", function() {
    var c = calcAll();
    state.savedPlans.unshift({
      id: "p_" + Date.now().toString(36),
      label: state.amount + "万 · " + state.years + "年 · " + Number(state.rate).toFixed(2) + "%",
      modeLabel: "等额本息 / 本金对比",
      monthly: "¥" + c.mA.toLocaleString("zh-CN"),
      savedInterest: (c.saved / 10000).toFixed(1) + " 万"
    });
    persist("对比快照已保存");
    render();
  });
  document.getElementById("resetBtn").addEventListener("click", function() {
    state = window.ATOMS_DB ? window.ATOMS_DB.reset(DEFAULT_STATE) : JSON.parse(JSON.stringify(DEFAULT_STATE));
    toast("已恢复默认参数");
    render();
  });
  window.addEventListener("atoms-db-synced", function(e) { if (e.detail && typeof e.detail.amount === "number") { state = e.detail; render(); } });
  render();
})();
</script>
</body>
</html>`;
}

function renderCalculatorTrackB(prd: PrdSpec): string {
  const css = `
  :root { --bg:#090d14; --surface:#121824; --border:#253147; --text:#f8fafc; --muted:#94a3b8; --accent:#38bdf8; --accent2:#f59e0b; }
  * { box-sizing:border-box; }
  body { margin:0; font-family:"PingFang SC","Hiragino Sans GB","Microsoft YaHei",system-ui,sans-serif; background:var(--bg); color:var(--text); overflow-x:hidden; line-height:1.5; }
  .wrap { max-width:1080px; margin:0 auto; padding:24px 18px 48px; }
  header { margin-bottom:18px; display:flex; flex-wrap:wrap; justify-content:space-between; align-items:flex-end; gap:12px; }
  h1 { margin:0; font-size:24px; }
  .sub { color:var(--muted); font-size:13px; margin-top:4px; }
  .grid { display:grid; grid-template-columns: 380px 1fr; gap:16px; align-items:start; }
  .panel { background:var(--surface); border:1px solid var(--border); border-radius:14px; padding:18px; display:flex; flex-direction:column; gap:14px; }
  label { font-size:12px; color:var(--muted); display:flex; justify-content:space-between; margin-bottom:5px; font-weight:600; }
  label strong { color:var(--text); font-size:13px; }
  input[type="range"] { width:100%; accent-color: var(--accent); cursor:pointer; }
  button { font-family:inherit; font-size:13px; border-radius:9px; border:1px solid var(--border); padding:8px 11px; background:var(--bg); color:var(--text); cursor:pointer; font-weight:600; }
  .seg { display:grid; grid-template-columns:1fr 1fr; gap:8px; }
  .seg button.active { background:var(--accent); color:#090d14; border-color:transparent; }
  .btn-primary { background:var(--accent); color:#090d14; border-color:transparent; padding:10px 14px; }
  .kpis { display:grid; grid-template-columns:repeat(3, 1fr); gap:10px; }
  .kpi { background:var(--bg); border:1px solid var(--border); border-radius:12px; padding:12px; }
  .kpi span { font-size:11px; color:var(--muted); display:block; }
  .kpi strong { font-size:20px; display:block; margin-top:4px; }
  .bar-box { background:var(--bg); border:1px solid var(--border); border-radius:12px; padding:14px; }
  table { width:100%; border-collapse:collapse; font-size:12px; }
  th, td { text-align:left; padding:9px 8px; border-bottom:1px solid var(--border); }
  th { color:var(--muted); font-weight:600; }
  .toast { position:fixed; bottom:16px; right:16px; background:var(--text); color:var(--bg); padding:8px 14px; border-radius:999px; font-size:12px; opacity:0; transition:opacity .2s; pointer-events:none; }
  .toast.show { opacity:1; }
  @media (max-width: 840px) { .grid { grid-template-columns: 1fr; } .kpis { grid-template-columns:1fr; } }
  `;

  return `${buildHead(prd.title, css)}
<body>
<div class="wrap">
  <header>
    <div>
      <h1>${esc(prd.title)} · 金融驾驶舱</h1>
      <div class="sub">${esc(prd.tagline)}</div>
    </div>
    <button type="button" id="savePlanBtn" class="btn-primary">+ 保存当前方案用于对比</button>
  </header>

  <div class="grid">
    <section class="panel">
      <div><label><span>贷款总额（万元）</span><strong id="vAmount">150 万</strong></label><input id="rAmount" type="range" min="20" max="600" step="5" value="150" /></div>
      <div><label><span>贷款年限（年）</span><strong id="vYears">30 年</strong></label><input id="rYears" type="range" min="5" max="30" step="1" value="30" /></div>
      <div><label><span>年利率（%）</span><strong id="vRate">3.25%</strong></label><input id="rRate" type="range" min="2.0" max="6.0" step="0.05" value="3.25" /></div>
      <div>
        <label><span>还款方式</span></label>
        <div class="seg"><button type="button" id="mEqual" class="active">等额本息</button><button type="button" id="mPrincipal">等额本金</button></div>
      </div>
      <div><label><span>第 3 年提前还款（万元）</span><strong id="vPrepay">20 万</strong></label><input id="rPrepay" type="range" min="0" max="200" step="5" value="20" /></div>
      <button type="button" id="resetBtn">恢复默认参数</button>
    </section>

    <div style="display:flex;flex-direction:column;gap:14px;">
      <section class="panel">
        <div class="kpis" id="kpis"></div>
        <div class="bar-box">
          <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:8px;">
            <span>本金 vs 实付利息结构</span><span id="saveHint" style="color:var(--accent2);font-weight:700;"></span>
          </div>
          <svg id="chartSvg" viewBox="0 0 600 32" width="100%" height="32" role="img" aria-label="本息结构对比图"></svg>
        </div>
      </section>

      <section class="panel">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <strong style="font-size:14px;">已保存对比方案（刷新保留）</strong>
          <span id="planCount" style="font-size:12px;color:var(--muted);"></span>
        </div>
        <div style="overflow-x:auto;">
          <table>
            <thead><tr><th>方案名称</th><th>方式</th><th>首月月供</th><th>提前还款省息</th><th>操作</th></tr></thead>
            <tbody id="planRows"></tbody>
          </table>
        </div>
      </section>
    </div>
  </div>
</div>
<div class="toast" id="toast">已保存</div>

<script>
(function(){
  var DEFAULT_STATE = {
    amount: 150, years: 30, rate: 3.25, mode: "equal_installment", prepay: 20,
    savedPlans: [{ id: "p1", label: "基准 150万 · 30年 · 3.25%", modeLabel: "等额本息", monthly: "¥6,528", savedInterest: "¥13.7 万" }]
  };
  var state = window.ATOMS_DB ? window.ATOMS_DB.load(DEFAULT_STATE) : DEFAULT_STATE;
  if (typeof state.amount !== "number") state = JSON.parse(JSON.stringify(DEFAULT_STATE));
  function toast(msg) {
    var t = document.getElementById("toast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(t._tid);
    t._tid = setTimeout(function(){ t.classList.remove("show"); }, 1400);
  }
  function calcMetrics() {
    var P = state.amount * 10000, n = state.years * 12, r = state.rate / 100 / 12;
    var prepay = Math.min(state.prepay * 10000, P * 0.8);
    var firstMonth = 0, totalInterest = 0;
    if (state.mode === "equal_installment") {
      var pow = Math.pow(1 + r, n);
      firstMonth = P * (r * pow) / (pow - 1);
      totalInterest = firstMonth * n - P;
    } else {
      firstMonth = P / n + P * r;
      totalInterest = (n + 1) * P * r / 2;
    }
    var remainMonths = Math.max(12, n - Math.min(3, state.years - 1) * 12);
    var approxSaved = prepay * r * remainMonths * 0.56;
    return { P: P, firstMonth: Math.round(firstMonth), savedInterest: Math.round(approxSaved), netInterest: Math.max(0, Math.round(totalInterest - approxSaved)) };
  }
  function persist(msg) { if (window.ATOMS_DB) window.ATOMS_DB.save(state); if (msg) toast(msg); }
  function render() {
    document.getElementById("rAmount").value = state.amount;
    document.getElementById("rYears").value = state.years;
    document.getElementById("rRate").value = state.rate;
    document.getElementById("rPrepay").value = state.prepay;
    document.getElementById("vAmount").textContent = state.amount + " 万";
    document.getElementById("vYears").textContent = state.years + " 年";
    document.getElementById("vRate").textContent = Number(state.rate).toFixed(2) + "%";
    document.getElementById("vPrepay").textContent = state.prepay + " 万";
    document.getElementById("mEqual").classList.toggle("active", state.mode === "equal_installment");
    document.getElementById("mPrincipal").classList.toggle("active", state.mode === "equal_principal");
    var m = calcMetrics();
    document.getElementById("kpis").innerHTML =
      '<div class="kpi"><span>首月月供</span><strong>¥' + m.firstMonth.toLocaleString("zh-CN") + '</strong></div>' +
      '<div class="kpi"><span>实付总利息（提前还后）</span><strong>' + (m.netInterest / 10000).toFixed(1) + ' 万</strong></div>' +
      '<div class="kpi"><span>提前还款预计省息</span><strong style="color:var(--accent2);">' + (m.savedInterest / 10000).toFixed(1) + ' 万</strong></div>';
    document.getElementById("saveHint").textContent = state.prepay > 0 ? ("提前还 " + state.prepay + " 万可省约 " + (m.savedInterest / 10000).toFixed(1) + " 万") : "未设置提前还款";
    var sum = m.P + m.netInterest;
    var pWidth = Math.max(40, Math.round((m.P / sum) * 600));
    var iWidth = Math.max(20, 600 - pWidth);
    document.getElementById("chartSvg").innerHTML =
      '<rect x="0" y="4" width="' + pWidth + '" height="24" rx="6" fill="var(--accent)" />' +
      '<rect x="' + (pWidth + 4) + '" y="4" width="' + Math.max(0, iWidth - 4) + '" height="24" rx="6" fill="var(--accent2)" />';
    document.getElementById("planCount").textContent = state.savedPlans.length + " 套方案";
    var tbody = document.getElementById("planRows");
    tbody.innerHTML = "";
    state.savedPlans.forEach(function(p) {
      var tr = document.createElement("tr");
      tr.innerHTML = '<td></td><td></td><td></td><td></td><td><button type="button" style="padding:3px 8px;font-size:11px;">删除</button></td>';
      var cells = tr.querySelectorAll("td");
      cells[0].textContent = p.label; cells[1].textContent = p.modeLabel; cells[2].textContent = p.monthly; cells[3].textContent = p.savedInterest;
      tr.querySelector("button").onclick = function() { state.savedPlans = state.savedPlans.filter(function(x){ return x.id !== p.id; }); persist("已移除方案"); render(); };
      tbody.appendChild(tr);
    });
  }
  ["rAmount", "rYears", "rRate", "rPrepay"].forEach(function(id) {
    document.getElementById(id).addEventListener("input", function(e) {
      var v = parseFloat(e.target.value);
      if (id === "rAmount") state.amount = v; if (id === "rYears") state.years = v; if (id === "rRate") state.rate = v; if (id === "rPrepay") state.prepay = v;
      persist(); render();
    });
  });
  document.getElementById("mEqual").addEventListener("click", function() { state.mode = "equal_installment"; persist(); render(); });
  document.getElementById("mPrincipal").addEventListener("click", function() { state.mode = "equal_principal"; persist(); render(); });
  document.getElementById("savePlanBtn").addEventListener("click", function() {
    var m = calcMetrics();
    state.savedPlans.unshift({ id: "p_" + Date.now().toString(36), label: state.amount + "万 · " + state.years + "年 · " + Number(state.rate).toFixed(2) + "%", modeLabel: state.mode === "equal_installment" ? "等额本息" : "等额本金", monthly: "¥" + m.firstMonth.toLocaleString("zh-CN"), savedInterest: (m.savedInterest / 10000).toFixed(1) + " 万" });
    persist("方案已保存，刷新页面仍在"); render();
  });
  document.getElementById("resetBtn").addEventListener("click", function() { state = window.ATOMS_DB ? window.ATOMS_DB.reset(DEFAULT_STATE) : JSON.parse(JSON.stringify(DEFAULT_STATE)); toast("已恢复默认参数"); render(); });
  window.addEventListener("atoms-db-synced", function(e) { if (e.detail && typeof e.detail.amount === "number") { state = e.detail; render(); } });
  render();
})();
</script>
</body>
</html>`;
}

/* ============================================================================
 * 4. PORTFOLIO: Track A (Light Swiss 2-Col Resume) vs Track B (Dark Bento Studio)
 * ========================================================================== */
function renderPortfolioTrackA(prd: PrdSpec): string {
  const css = `
  :root { --bg:#f8f7f4; --surface:#ffffff; --border:#e5e2dc; --text:#18181b; --muted:#71717a; --accent:#2563eb; }
  * { box-sizing:border-box; }
  body { margin:0; font-family:"PingFang SC","Hiragino Sans GB","Microsoft YaHei",system-ui,sans-serif; background:var(--bg); color:var(--text); overflow-x:hidden; line-height:1.6; }
  .wrap { max-width:1040px; margin:0 auto; padding:24px 16px 48px; display:grid; grid-template-columns:250px minmax(0, 1fr); gap:18px; align-items:start; }
  .rail { background:var(--surface); border:1px solid var(--border); border-radius:14px; padding:18px; position:sticky; top:18px; display:flex; flex-direction:column; gap:12px; min-width:0; }
  .monogram { width:44px; height:44px; flex-shrink:0; border-radius:10px; background:var(--text); color:#fff; display:flex; align-items:center; justify-content:center; font-weight:800; font-size:15px; }
  h1 { margin:0; font-size:19px; line-height:1.25; }
  .role { color:var(--accent); font-weight:700; font-size:12px; margin-top:2px; }
  .bio { font-size:13px; color:var(--muted); margin:0; }
  .skills { display:flex; flex-wrap:wrap; gap:6px; }
  .chip { padding:3px 9px; border-radius:6px; font-size:11px; border:1px solid var(--border); background:var(--bg); }
  .edit-grid { display:none; flex-direction:column; gap:8px; padding-top:12px; border-top:1px dashed var(--border); }
  .edit-grid.open { display:flex; }
  input, textarea, button { font-family:inherit; font-size:13px; border-radius:8px; border:1px solid var(--border); padding:8px 10px; background:var(--surface); color:var(--text); min-width:0; }
  button { cursor:pointer; font-weight:600; }
  .btn-primary { background:var(--accent); color:#fff; border-color:transparent; }
  .main { display:flex; flex-direction:column; gap:16px; min-width:0; }
  .card { background:var(--surface); border:1px solid var(--border); border-radius:14px; padding:18px; }
  .timeline { display:flex; flex-direction:column; gap:12px; margin-top:12px; border-left:2px solid var(--border); padding-left:14px; }
  .tl-item h3 { margin:0 0 3px; font-size:15px; }
  .tl-item p { margin:0; font-size:13px; color:var(--muted); }
  .msgs { display:flex; flex-direction:column; gap:8px; margin-top:12px; }
  .msg { border-bottom:1px solid var(--border); padding-bottom:8px; font-size:13px; }
  .msg:last-child { border-bottom:none; padding-bottom:0; }
  .msg-form { display:grid; grid-template-columns:130px 1fr auto; gap:8px; margin-top:12px; }
  .toast { position:fixed; bottom:16px; right:16px; background:var(--text); color:#fff; padding:8px 14px; border-radius:999px; font-size:12px; opacity:0; transition:opacity .2s; pointer-events:none; }
  .toast.show { opacity:1; }
  @media (max-width:660px) { .wrap { grid-template-columns:1fr; } .rail { position:static; } .msg-form { grid-template-columns:1fr; } }
  `;

  return `${buildHead(prd.title, css)}
<body>
<div class="wrap">
  <aside class="rail">
    <div style="display:flex;align-items:center;gap:12px;">
      <div class="monogram" id="pMono">EL</div>
      <div>
        <h1 id="pName"></h1>
        <div class="role" id="pRole"></div>
      </div>
    </div>
    <p class="bio" id="pBio"></p>
    <div class="skills" id="pSkills"></div>
    <div style="display:flex;gap:8px;flex-wrap:wrap;">
      <button type="button" id="toggleEdit" class="btn-primary" style="flex:1;">编辑档案</button>
      <button type="button" id="copyEmail">复制邮箱</button>
    </div>

    <form class="edit-grid" id="editBox">
      <input id="eName" placeholder="显示名称" required maxlength="24" />
      <input id="eRole" placeholder="职业头衔" required maxlength="32" />
      <input id="eSkills" placeholder="技能（逗号分隔）" maxlength="80" />
      <input id="eEmail" placeholder="联系邮箱" maxlength="50" />
      <textarea id="eBio" rows="2" placeholder="个人简介" maxlength="140"></textarea>
      <div style="display:flex;gap:8px;">
        <button type="submit" class="btn-primary" style="flex:1;">保存</button>
        <button type="button" id="resetBtn">恢复默认</button>
      </div>
    </form>
  </aside>

  <main class="main">
    <section class="card">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
        <strong style="font-size:16px;">代表经历与工程时间轴</strong>
        <div id="projFilter" style="display:flex;gap:6px;"></div>
      </div>
      <div class="timeline" id="projGrid"></div>
    </section>

    <section class="card">
      <strong style="font-size:16px;">合作留言板（刷新保留）</strong>
      <form id="msgForm" class="msg-form">
        <input id="mAuthor" placeholder="你的称呼" required maxlength="24" />
        <input id="mText" placeholder="想聊的项目或合作意向…" required maxlength="120" />
        <button type="submit" class="btn-primary">留言</button>
      </form>
      <div class="msgs" id="msgList"></div>
    </section>
  </main>
</div>
<div class="toast" id="toast">已保存</div>

<script>
(function(){
  var DEFAULT_STATE = {
    profile: {
      name: "林知远 · Ethan Lin",
      role: "Full-Stack AI Agent Engineer",
      bio: "专注于多智能体工作流编排、低延迟流式交互与可落地的产品工程，热衷把复杂能力打磨成直觉好用的工具。",
      skills: ["TypeScript", "Next.js", "Multi-Agent", "LLM Resilience", "SQLite"],
      email: "ethan@atoms-craft.dev"
    },
    projTag: "全部",
    messages: [{ id: "m1", author: "张明 · 技术合伙人", text: "你们的双路赛马评测交互非常直观，期待后续交流！", time: "昨天 18:20" }]
  };
  var PROJECTS = [
    { title: "多智能体应用工厂", tag: "Agent", desc: "支持双路并发赛马与自动 QA 打分的浏览器端生成系统。" },
    { title: "四层抗限流 LLM 网关", tag: "Infra", desc: "内置信号量节流、指数退避重试、备路切换与模板降级。" },
    { title: "零依赖沙箱预览器", tag: "Frontend", desc: "单文件 HTML 注入持久化桥接，在线离线一致运行。" }
  ];
  var state = window.ATOMS_DB ? window.ATOMS_DB.load(DEFAULT_STATE) : DEFAULT_STATE;
  if (!state.profile) state = JSON.parse(JSON.stringify(DEFAULT_STATE));
  var editing = false;

  function toast(msg) {
    var t = document.getElementById("toast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(t._tid);
    t._tid = setTimeout(function(){ t.classList.remove("show"); }, 1400);
  }
  function save(msg) { if (window.ATOMS_DB) window.ATOMS_DB.save(state); if (msg) toast(msg); }

  function render() {
    var p = state.profile;
    document.getElementById("pName").textContent = p.name;
    document.getElementById("pMono").textContent = p.name.slice(0, 2);
    document.getElementById("pRole").textContent = p.role;
    document.getElementById("pBio").textContent = p.bio;

    var skillsEl = document.getElementById("pSkills");
    skillsEl.innerHTML = "";
    p.skills.forEach(function(s) {
      var sp = document.createElement("span");
      sp.className = "chip";
      sp.textContent = s;
      skillsEl.appendChild(sp);
    });

    document.getElementById("eName").value = p.name;
    document.getElementById("eRole").value = p.role;
    document.getElementById("eSkills").value = p.skills.join(", ");
    document.getElementById("eEmail").value = p.email;
    document.getElementById("eBio").value = p.bio;
    document.getElementById("editBox").classList.toggle("open", editing);
    document.getElementById("toggleEdit").textContent = editing ? "收起编辑" : "编辑档案";

    var filterEl = document.getElementById("projFilter");
    filterEl.innerHTML = "";
    ["全部", "Agent", "Infra", "Frontend"].forEach(function(t) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = state.projTag === t ? "btn-primary" : "";
      b.style.padding = "4px 10px";
      b.textContent = t;
      b.onclick = function() { state.projTag = t; save(); render(); };
      filterEl.appendChild(b);
    });

    var grid = document.getElementById("projGrid");
    grid.innerHTML = "";
    PROJECTS.filter(function(x){ return state.projTag === "全部" || x.tag === state.projTag; }).forEach(function(x) {
      var el = document.createElement("article");
      el.className = "tl-item";
      el.innerHTML = '<div style="display:flex;align-items:center;gap:8px;"><span class="chip">' + x.tag + '</span><h3>' + x.title + '</h3></div><p style="margin-top:4px;">' + x.desc + '</p>';
      grid.appendChild(el);
    });

    var list = document.getElementById("msgList");
    list.innerHTML = "";
    state.messages.forEach(function(m) {
      var item = document.createElement("div");
      item.className = "msg";
      item.innerHTML = '<div style="display:flex;justify-content:space-between;font-size:12px;color:var(--muted);"><strong></strong><span></span></div><div style="margin-top:2px;"></div>';
      item.querySelector("strong").textContent = m.author;
      item.querySelector("span").textContent = m.time;
      item.querySelectorAll("div")[1].textContent = m.text;
      list.appendChild(item);
    });
  }

  document.getElementById("toggleEdit").addEventListener("click", function() { editing = !editing; render(); });
  document.getElementById("copyEmail").addEventListener("click", function() {
    if (navigator.clipboard) navigator.clipboard.writeText(state.profile.email).catch(function(){});
    toast("已复制邮箱：" + state.profile.email);
  });
  document.getElementById("editBox").addEventListener("submit", function(e) {
    e.preventDefault();
    state.profile.name = document.getElementById("eName").value.trim() || state.profile.name;
    state.profile.role = document.getElementById("eRole").value.trim() || state.profile.role;
    state.profile.email = document.getElementById("eEmail").value.trim() || state.profile.email;
    state.profile.bio = document.getElementById("eBio").value.trim() || state.profile.bio;
    state.profile.skills = document.getElementById("eSkills").value.split(/[,，]/).map(function(s){ return s.trim(); }).filter(Boolean).slice(0, 8);
    editing = false;
    save("名片已保存");
    render();
  });
  document.getElementById("msgForm").addEventListener("submit", function(e) {
    e.preventDefault();
    var author = document.getElementById("mAuthor").value.trim();
    var text = document.getElementById("mText").value.trim();
    if (!author || !text) return;
    state.messages.unshift({ id: "m_" + Date.now().toString(36), author: author, text: text, time: new Date().toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" }) });
    e.target.reset();
    save("留言已持久化");
    render();
  });
  document.getElementById("resetBtn").addEventListener("click", function() {
    state = window.ATOMS_DB ? window.ATOMS_DB.reset(DEFAULT_STATE) : JSON.parse(JSON.stringify(DEFAULT_STATE));
    editing = false;
    toast("已恢复默认名片");
    render();
  });
  window.addEventListener("atoms-db-synced", function(e) { if (e.detail && e.detail.profile) { state = e.detail; render(); } });
  render();
})();
</script>
</body>
</html>`;
}

function renderPortfolioTrackB(prd: PrdSpec): string {
  const css = `
  :root { --bg:#0b0d12; --surface:#141822; --border:#272f42; --text:#f3f4f6; --muted:#9ca3af; --accent:#10b981; }
  * { box-sizing:border-box; }
  body { margin:0; font-family:"PingFang SC","Hiragino Sans GB","Microsoft YaHei",system-ui,sans-serif; background:var(--bg); color:var(--text); overflow-x:hidden; line-height:1.6; }
  .wrap { max-width:980px; margin:0 auto; padding:28px 18px 56px; display:flex; flex-direction:column; gap:18px; }
  .card { background:var(--surface); border:1px solid var(--border); border-radius:16px; padding:22px; }
  .hero { background:linear-gradient(135deg, #161c29 0%, #10141d 100%); }
  .status-pill { display:inline-flex; align-items:center; gap:6px; font-size:11px; padding:3px 10px; border-radius:999px; background:rgba(16,185,129,.12); color:var(--accent); border:1px solid rgba(16,185,129,.3); margin-bottom:10px; }
  .top { display:flex; flex-wrap:wrap; justify-content:space-between; align-items:flex-start; gap:16px; }
  h1 { margin:0; font-size:28px; }
  .role { color:var(--accent); font-weight:700; font-size:14px; margin-top:4px; }
  .bio { color:var(--muted); font-size:14px; max-width:620px; margin:10px 0 0; }
  .skills { display:flex; flex-wrap:wrap; gap:8px; margin-top:14px; }
  .chip { padding:5px 12px; border-radius:999px; font-size:12px; border:1px solid var(--border); background:var(--bg); }
  .edit-grid { display:none; grid-template-columns:1fr 1fr; gap:10px; margin-top:14px; padding-top:14px; border-top:1px dashed var(--border); }
  .edit-grid.open { display:grid; }
  input, textarea, button { font-family:inherit; font-size:13px; border-radius:9px; border:1px solid var(--border); padding:9px 11px; background:var(--bg); color:var(--text); min-width:0; }
  button { cursor:pointer; font-weight:600; }
  .btn-primary { background:var(--accent); color:#0b0d12; border-color:transparent; }
  .proj-grid { display:grid; grid-template-columns:repeat(3, 1fr); gap:12px; margin-top:12px; }
  .proj { background:var(--bg); border:1px solid var(--border); border-radius:12px; padding:14px; }
  .proj h3 { margin:0 0 6px; font-size:15px; }
  .proj p { margin:0; font-size:12px; color:var(--muted); }
  .msgs { display:grid; grid-template-columns:repeat(2, 1fr); gap:10px; margin-top:12px; }
  .msg { background:var(--bg); border:1px solid var(--border); border-radius:10px; padding:12px; font-size:13px; }
  .msg-form { display:grid; grid-template-columns:160px 1fr auto; gap:8px; margin-top:12px; }
  .toast { position:fixed; bottom:16px; right:16px; background:var(--text); color:var(--bg); padding:8px 14px; border-radius:999px; font-size:12px; opacity:0; transition:opacity .2s; pointer-events:none; }
  .toast.show { opacity:1; }
  @media (max-width: 700px) { .proj-grid, .msgs, .edit-grid, .msg-form { grid-template-columns:1fr; } }
  `;

  return `${buildHead(prd.title, css)}
<body>
<div class="wrap">
  <section class="card hero">
    <div class="status-pill">● OPEN TO COLLABORATION · BENTO STUDIO</div>
    <div class="top">
      <div>
        <h1 id="pName"></h1>
        <div class="role" id="pRole"></div>
        <p class="bio" id="pBio"></p>
        <div class="skills" id="pSkills"></div>
      </div>
      <div style="display:flex;gap:8px;">
        <button type="button" id="toggleEdit" class="btn-primary">在线编辑名片</button>
        <button type="button" id="copyEmail">复制联系邮箱</button>
      </div>
    </div>

    <form class="edit-grid" id="editBox">
      <input id="eName" placeholder="显示名称" required maxlength="24" />
      <input id="eRole" placeholder="职业头衔" required maxlength="32" />
      <input id="eSkills" placeholder="技能标签（用逗号分隔）" maxlength="80" />
      <input id="eEmail" placeholder="联系邮箱" maxlength="50" />
      <textarea id="eBio" rows="2" style="grid-column:1/-1;" placeholder="个人简介" maxlength="140"></textarea>
      <div style="grid-column:1/-1;display:flex;gap:8px;">
        <button type="submit" class="btn-primary">保存名片修改</button>
        <button type="button" id="resetBtn">恢复默认</button>
      </div>
    </form>
  </section>

  <section class="card">
    <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;">
      <strong style="font-size:16px;">Bento 代表作品矩阵</strong>
      <div id="projFilter" style="display:flex;gap:6px;"></div>
    </div>
    <div class="proj-grid" id="projGrid"></div>
  </section>

  <section class="card">
    <strong style="font-size:16px;">访客合作留言墙（提交后持久留存）</strong>
    <form id="msgForm" class="msg-form">
      <input id="mAuthor" placeholder="你的称呼" required maxlength="24" />
      <input id="mText" placeholder="想聊的项目、岗位或建议…" required maxlength="120" />
      <button type="submit" class="btn-primary">发送留言</button>
    </form>
    <div class="msgs" id="msgList"></div>
  </section>
</div>
<div class="toast" id="toast">已保存</div>

<script>
(function(){
  var DEFAULT_STATE = {
    profile: {
      name: "林知远 · Ethan Lin",
      role: "Full-Stack AI Agent Engineer",
      bio: "专注于多智能体工作流编排、低延迟流式交互与可落地的产品工程，热衷把复杂能力打磨成直觉好用的工具。",
      skills: ["TypeScript", "Next.js", "Multi-Agent", "LLM Resilience", "SQLite"],
      email: "ethan@atoms-craft.dev"
    },
    projTag: "全部",
    messages: [{ id: "m1", author: "张明 · 技术合伙人", text: "你们的双路赛马评测交互非常直观，期待后续交流！", time: "昨天 18:20" }]
  };
  var PROJECTS = [
    { title: "多智能体应用工厂", tag: "Agent", desc: "支持双路并发赛马与自动 QA 打分的浏览器端生成系统。" },
    { title: "四层抗限流 LLM 网关", tag: "Infra", desc: "内置信号量节流、指数退避重试、备路切换与模板降级。" },
    { title: "零依赖沙箱预览器", tag: "Frontend", desc: "单文件 HTML 注入持久化桥接，在线离线一致运行。" }
  ];
  var state = window.ATOMS_DB ? window.ATOMS_DB.load(DEFAULT_STATE) : DEFAULT_STATE;
  if (!state.profile) state = JSON.parse(JSON.stringify(DEFAULT_STATE));
  var editing = false;

  function toast(msg) {
    var t = document.getElementById("toast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(t._tid);
    t._tid = setTimeout(function(){ t.classList.remove("show"); }, 1400);
  }
  function save(msg) { if (window.ATOMS_DB) window.ATOMS_DB.save(state); if (msg) toast(msg); }

  function render() {
    var p = state.profile;
    document.getElementById("pName").textContent = p.name;
    document.getElementById("pRole").textContent = p.role;
    document.getElementById("pBio").textContent = p.bio;
    var skillsEl = document.getElementById("pSkills");
    skillsEl.innerHTML = "";
    p.skills.forEach(function(s) {
      var sp = document.createElement("span");
      sp.className = "chip";
      sp.textContent = s;
      skillsEl.appendChild(sp);
    });
    document.getElementById("eName").value = p.name;
    document.getElementById("eRole").value = p.role;
    document.getElementById("eSkills").value = p.skills.join(", ");
    document.getElementById("eEmail").value = p.email;
    document.getElementById("eBio").value = p.bio;
    document.getElementById("editBox").classList.toggle("open", editing);
    document.getElementById("toggleEdit").textContent = editing ? "收起编辑" : "在线编辑名片";

    var filterEl = document.getElementById("projFilter");
    filterEl.innerHTML = "";
    ["全部", "Agent", "Infra", "Frontend"].forEach(function(t) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = state.projTag === t ? "btn-primary" : "";
      b.style.padding = "5px 10px";
      b.textContent = t;
      b.onclick = function() { state.projTag = t; save(); render(); };
      filterEl.appendChild(b);
    });
    var grid = document.getElementById("projGrid");
    grid.innerHTML = "";
    PROJECTS.filter(function(x){ return state.projTag === "全部" || x.tag === state.projTag; }).forEach(function(x) {
      var el = document.createElement("article");
      el.className = "proj";
      el.innerHTML = '<span class="chip" style="font-size:11px;">' + x.tag + '</span><h3 style="margin-top:8px;">' + x.title + '</h3><p>' + x.desc + '</p>';
      grid.appendChild(el);
    });
    var list = document.getElementById("msgList");
    list.innerHTML = "";
    state.messages.forEach(function(m) {
      var item = document.createElement("div");
      item.className = "msg";
      item.innerHTML = '<div style="display:flex;justify-content:space-between;font-size:12px;color:var(--muted);margin-bottom:3px;"><strong></strong><span></span></div><div></div>';
      item.querySelector("strong").textContent = m.author;
      item.querySelector("span").textContent = m.time;
      item.querySelectorAll("div")[1].textContent = m.text;
      list.appendChild(item);
    });
  }
  document.getElementById("toggleEdit").addEventListener("click", function() { editing = !editing; render(); });
  document.getElementById("copyEmail").addEventListener("click", function() {
    if (navigator.clipboard) navigator.clipboard.writeText(state.profile.email).catch(function(){});
    toast("已复制邮箱：" + state.profile.email);
  });
  document.getElementById("editBox").addEventListener("submit", function(e) {
    e.preventDefault();
    state.profile.name = document.getElementById("eName").value.trim() || state.profile.name;
    state.profile.role = document.getElementById("eRole").value.trim() || state.profile.role;
    state.profile.email = document.getElementById("eEmail").value.trim() || state.profile.email;
    state.profile.bio = document.getElementById("eBio").value.trim() || state.profile.bio;
    state.profile.skills = document.getElementById("eSkills").value.split(/[,，]/).map(function(s){ return s.trim(); }).filter(Boolean).slice(0, 8);
    editing = false; save("名片已保存"); render();
  });
  document.getElementById("msgForm").addEventListener("submit", function(e) {
    e.preventDefault();
    var author = document.getElementById("mAuthor").value.trim();
    var text = document.getElementById("mText").value.trim();
    if (!author || !text) return;
    state.messages.unshift({ id: "m_" + Date.now().toString(36), author: author, text: text, time: new Date().toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" }) });
    e.target.reset(); save("留言已持久化上墙"); render();
  });
  document.getElementById("resetBtn").addEventListener("click", function() {
    state = window.ATOMS_DB ? window.ATOMS_DB.reset(DEFAULT_STATE) : JSON.parse(JSON.stringify(DEFAULT_STATE));
    editing = false; toast("已恢复默认名片"); render();
  });
  window.addEventListener("atoms-db-synced", function(e) { if (e.detail && e.detail.profile) { state = e.detail; render(); } });
  render();
})();
</script>
</body>
</html>`;
}

/* ============================================================================
 * 5. CUSTOM: Track A (Light Structured Data Table) vs Track B (Dark Pulse Card Board)
 * ========================================================================== */
function customSeedRecords(prd: PrdSpec) {
  return [
    { id: "c1", title: `${prd.title} · 核心流程验证`, tag: "核心功能", status: "进行中", note: prd.coreFeatures[0]?.desc || "验证主流程与持久化状态" },
    { id: "c2", title: `${prd.title} · 首批用户体验`, tag: "用户验证", status: "待处理", note: prd.coreFeatures[1]?.desc || "收集反馈并优化操作细节" },
    { id: "c3", title: `${prd.title} · 数据同步检查`, tag: "已完成", status: "已完成", note: "刷新页面后历史记录与状态保持一致" },
  ];
}

function renderCustomTrackA(idea: string, prd: PrdSpec): string {
  const seedRecords = customSeedRecords(prd);
  const css = `
  :root { --bg:#f6f8fb; --surface:#ffffff; --border:#e2e8f0; --text:#0f172a; --muted:#64748b; --accent:#059669; }
  * { box-sizing:border-box; }
  body { margin:0; font-family:"PingFang SC","Hiragino Sans GB","Microsoft YaHei",system-ui,sans-serif; background:var(--bg); color:var(--text); overflow-x:hidden; line-height:1.5; }
  .wrap { max-width:1040px; margin:0 auto; padding:22px 18px 48px; display:flex; flex-direction:column; gap:14px; }
  .top { display:flex; flex-wrap:wrap; justify-content:space-between; align-items:flex-end; gap:12px; border-bottom:2px solid var(--text); padding-bottom:12px; }
  h1 { margin:0; font-size:22px; }
  .sub { margin:3px 0 0; font-size:12px; color:var(--muted); }
  .card { background:var(--surface); border:1px solid var(--border); border-radius:12px; padding:14px; }
  .composer { display:grid; grid-template-columns:1fr 120px 1fr auto; gap:8px; }
  input, select, button { font-family:inherit; font-size:13px; border-radius:8px; border:1px solid var(--border); padding:8px 10px; background:var(--surface); color:var(--text); }
  button { cursor:pointer; font-weight:600; }
  .btn-primary { background:var(--accent); color:#fff; border-color:transparent; }
  .toolbar { display:flex; flex-wrap:wrap; justify-content:space-between; gap:10px; align-items:center; }
  .pills { display:flex; gap:6px; flex-wrap:wrap; }
  .pill { background:var(--surface); color:var(--muted); padding:5px 12px; border-radius:999px; font-size:12px; }
  .pill.active { background:var(--text); color:#fff; border-color:transparent; }
  .table-wrap { background:var(--surface); border:1px solid var(--border); border-radius:12px; overflow-x:auto; }
  table { width:100%; border-collapse:collapse; font-size:13px; }
  th, td { text-align:left; padding:10px 12px; border-bottom:1px solid var(--border); }
  th { font-size:11px; color:var(--muted); background:#f8fafc; }
  tr:last-child td { border-bottom:none; }
  .toast { position:fixed; bottom:16px; right:16px; background:var(--text); color:#fff; padding:8px 14px; border-radius:999px; font-size:12px; opacity:0; transition:opacity .2s; pointer-events:none; }
  .toast.show { opacity:1; }
  @media (max-width:800px) { .composer { grid-template-columns:1fr; } }
  `;

  return `${buildHead(prd.title, css)}
<body>
<div class="wrap">
  <div class="top">
    <div>
      <h1>${esc(prd.title)} · 秩序数据台</h1>
      <div class="sub">需求直达：${esc(idea)}</div>
    </div>
    <div id="kpis" style="font-size:13px;font-weight:700;"></div>
  </div>

  <section class="card">
    <form class="composer" id="addForm">
      <input id="cTitle" placeholder="新增一条${esc(prd.title)}记录…" required maxlength="50" />
      <select id="cTag" aria-label="分类标签"><option value="核心功能">核心功能</option><option value="用户验证">用户验证</option><option value="待办事项">待办事项</option></select>
      <input id="cNote" placeholder="补充说明或关键备注…" maxlength="80" />
      <button type="submit" class="btn-primary">+ 录入表格</button>
    </form>
  </section>

  <div class="toolbar">
    <div class="pills" id="statusPills">
      <button type="button" class="pill active" data-s="全部">全部</button>
      <button type="button" class="pill" data-s="待处理">待处理</button>
      <button type="button" class="pill" data-s="进行中">进行中</button>
      <button type="button" class="pill" data-s="已完成">已完成</button>
    </div>
    <div style="display:flex;gap:8px;">
      <input id="searchInput" placeholder="搜索表格记录…" style="width:190px;" />
      <button type="button" id="resetBtn">重置</button>
    </div>
  </div>

  <div class="table-wrap">
    <table>
      <thead><tr><th>标题</th><th>标签</th><th>状态（点击流转）</th><th>备注</th><th>操作</th></tr></thead>
      <tbody id="recordList"></tbody>
    </table>
  </div>
</div>
<div class="toast" id="toast">已保存</div>

<script>
(function(){
  var DEFAULT_STATE = { statusFilter: "全部", records: ${JSON.stringify(seedRecords)} };
  var STATUS_CYCLE = ["待处理", "进行中", "已完成"];
  var state = window.ATOMS_DB ? window.ATOMS_DB.load(DEFAULT_STATE) : DEFAULT_STATE;
  if (!Array.isArray(state.records)) state = JSON.parse(JSON.stringify(DEFAULT_STATE));
  var query = "";

  function toast(msg) {
    var t = document.getElementById("toast");
    t.textContent = msg; t.classList.add("show");
    clearTimeout(t._tid); t._tid = setTimeout(function(){ t.classList.remove("show"); }, 1400);
  }
  function save(msg) { if (window.ATOMS_DB) window.ATOMS_DB.save(state); if (msg) toast(msg); }

  function render() {
    var total = state.records.length;
    var done = state.records.filter(function(r){ return r.status === "已完成"; }).length;
    document.getElementById("kpis").textContent = "总计 " + total + " 条 · 已完成 " + done + " 条";
    document.querySelectorAll("#statusPills .pill").forEach(function(b) {
      b.classList.toggle("active", b.getAttribute("data-s") === state.statusFilter);
    });
    var filtered = state.records.filter(function(r) {
      if (state.statusFilter !== "全部" && r.status !== state.statusFilter) return false;
      if (query && (r.title + " " + r.note).toLowerCase().indexOf(query) === -1) return false;
      return true;
    });
    var tbody = document.getElementById("recordList");
    tbody.innerHTML = "";
    if (filtered.length === 0) {
      tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;color:var(--muted);padding:20px;">暂无匹配记录</td></tr>';
      return;
    }
    filtered.forEach(function(rec) {
      var tr = document.createElement("tr");
      tr.innerHTML =
        '<td style="font-weight:600;"></td>' +
        '<td><span style="font-size:11px;padding:2px 8px;border-radius:999px;background:#ecfdf5;color:var(--accent);"></span></td>' +
        '<td><button type="button" class="toggle-btn" style="padding:3px 9px;font-size:12px;"></button></td>' +
        '<td style="color:var(--muted);"></td>' +
        '<td><button type="button" class="del-btn" style="color:#dc2626;padding:3px 8px;font-size:12px;">删除</button></td>';
      var tds = tr.querySelectorAll("td");
      tds[0].textContent = rec.title;
      tds[1].querySelector("span").textContent = rec.tag;
      var tBtn = tr.querySelector(".toggle-btn");
      tBtn.textContent = rec.status;
      tds[3].textContent = rec.note || "—";
      tBtn.onclick = function() {
        var idx = STATUS_CYCLE.indexOf(rec.status);
        rec.status = STATUS_CYCLE[(idx + 1) % STATUS_CYCLE.length];
        save("状态已更新并保存"); render();
      };
      tr.querySelector(".del-btn").onclick = function() {
        state.records = state.records.filter(function(x){ return x.id !== rec.id; });
        save("记录已删除"); render();
      };
      tbody.appendChild(tr);
    });
  }

  document.getElementById("addForm").addEventListener("submit", function(e) {
    e.preventDefault();
    var title = document.getElementById("cTitle").value.trim();
    if (!title) return;
    state.records.unshift({ id: "c_" + Date.now().toString(36), title: title, tag: document.getElementById("cTag").value, status: "待处理", note: document.getElementById("cNote").value.trim() });
    e.target.reset(); save("新记录已入库"); render();
  });
  document.getElementById("statusPills").addEventListener("click", function(e) { var b = e.target.closest("[data-s]"); if (!b) return; state.statusFilter = b.getAttribute("data-s"); save(); render(); });
  document.getElementById("searchInput").addEventListener("input", function(e) { query = e.target.value.trim().toLowerCase(); render(); });
  document.getElementById("resetBtn").addEventListener("click", function() { state = window.ATOMS_DB ? window.ATOMS_DB.reset(DEFAULT_STATE) : JSON.parse(JSON.stringify(DEFAULT_STATE)); toast("已恢复初始示例"); render(); });
  window.addEventListener("atoms-db-synced", function(e) { if (e.detail && Array.isArray(e.detail.records)) { state = e.detail; render(); } });
  render();
})();
</script>
</body>
</html>`;
}

function renderCustomTrackB(idea: string, prd: PrdSpec): string {
  const seedRecords = customSeedRecords(prd);
  const css = `
  :root { --bg:#0a0e14; --surface:#121822; --border:#252f40; --text:#f1f5f9; --muted:#94a3b8; --accent:#f59e0b; }
  * { box-sizing:border-box; }
  body { margin:0; font-family:"PingFang SC","Hiragino Sans GB","Microsoft YaHei",system-ui,sans-serif; background:var(--bg); color:var(--text); overflow-x:hidden; line-height:1.5; }
  .wrap { max-width:1040px; margin:0 auto; padding:24px 18px 48px; display:flex; flex-direction:column; gap:16px; }
  .banner { background:linear-gradient(135deg, #161e2b 0%, #10151f 100%); border:1px solid var(--border); border-radius:16px; padding:20px; display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:14px; }
  h1 { margin:0; font-size:23px; }
  .sub { margin:4px 0 0; font-size:13px; color:var(--muted); }
  .kpis { display:flex; gap:10px; }
  .kpi { background:var(--bg); border:1px solid var(--border); border-radius:10px; padding:8px 14px; font-size:12px; color:var(--muted); }
  .kpi strong { display:block; font-size:18px; color:var(--text); }
  .card { background:var(--surface); border:1px solid var(--border); border-radius:14px; padding:16px; }
  .composer { display:grid; grid-template-columns:1fr 120px 1fr auto; gap:10px; }
  input, select, button { font-family:inherit; font-size:13px; border-radius:9px; border:1px solid var(--border); padding:9px 11px; background:var(--bg); color:var(--text); }
  button { cursor:pointer; font-weight:600; }
  .btn-primary { background:var(--accent); color:#0a0e14; border-color:transparent; }
  .toolbar { display:flex; flex-wrap:wrap; justify-content:space-between; gap:10px; align-items:center; }
  .pills { display:flex; gap:8px; flex-wrap:wrap; }
  .pill { background:var(--bg); color:var(--muted); padding:6px 12px; border-radius:999px; font-size:12px; }
  .pill.active { background:var(--accent); color:#0a0e14; border-color:transparent; }
  .list { display:grid; grid-template-columns:repeat(2, 1fr); gap:12px; }
  .item { background:var(--surface); border:1px solid var(--border); border-radius:12px; padding:14px; display:flex; flex-direction:column; gap:8px; }
  .tag { font-size:11px; padding:2px 8px; border-radius:999px; border:1px solid var(--border); color:var(--accent); font-weight:700; }
  .toast { position:fixed; bottom:16px; right:16px; background:var(--text); color:var(--bg); padding:8px 14px; border-radius:999px; font-size:12px; opacity:0; transition:opacity .2s; pointer-events:none; }
  .toast.show { opacity:1; }
  @media (max-width: 800px) { .composer { grid-template-columns:1fr; } .list { grid-template-columns:1fr; } }
  `;

  return `${buildHead(prd.title, css)}
<body>
<div class="wrap">
  <section class="banner">
    <div>
      <h1>${esc(prd.title)} · 脉冲卡片板</h1>
      <div class="sub">需求直达：${esc(idea)}</div>
    </div>
    <div class="kpis" id="kpis"></div>
  </section>

  <section class="card">
    <form class="composer" id="addForm">
      <input id="cTitle" placeholder="新增一条${esc(prd.title)}记录…" required maxlength="50" />
      <select id="cTag" aria-label="分类标签"><option value="核心功能">核心功能</option><option value="用户验证">用户验证</option><option value="待办事项">待办事项</option></select>
      <input id="cNote" placeholder="补充说明或关键备注…" maxlength="80" />
      <button type="submit" class="btn-primary">+ 保存记录</button>
    </form>
  </section>

  <div class="toolbar">
    <div class="pills" id="statusPills">
      <button type="button" class="pill active" data-s="全部">全部状态</button>
      <button type="button" class="pill" data-s="待处理">待处理</button>
      <button type="button" class="pill" data-s="进行中">进行中</button>
      <button type="button" class="pill" data-s="已完成">已完成</button>
    </div>
    <div style="display:flex;gap:8px;">
      <input id="searchInput" placeholder="搜索标题或备注…" style="width:190px;" />
      <button type="button" id="resetBtn">重置</button>
    </div>
  </div>

  <div class="list" id="recordList"></div>
</div>
<div class="toast" id="toast">已保存</div>

<script>
(function(){
  var DEFAULT_STATE = { statusFilter: "全部", records: ${JSON.stringify(seedRecords)} };
  var STATUS_CYCLE = ["待处理", "进行中", "已完成"];
  var state = window.ATOMS_DB ? window.ATOMS_DB.load(DEFAULT_STATE) : DEFAULT_STATE;
  if (!Array.isArray(state.records)) state = JSON.parse(JSON.stringify(DEFAULT_STATE));
  var query = "";

  function toast(msg) {
    var t = document.getElementById("toast");
    t.textContent = msg; t.classList.add("show");
    clearTimeout(t._tid); t._tid = setTimeout(function(){ t.classList.remove("show"); }, 1400);
  }
  function save(msg) { if (window.ATOMS_DB) window.ATOMS_DB.save(state); if (msg) toast(msg); }

  function render() {
    var total = state.records.length;
    var done = state.records.filter(function(r){ return r.status === "已完成"; }).length;
    document.getElementById("kpis").innerHTML =
      '<div class="kpi"><strong>' + total + '</strong>总记录</div>' +
      '<div class="kpi"><strong>' + done + '</strong>已完成</div>';
    document.querySelectorAll("#statusPills .pill").forEach(function(b) {
      b.classList.toggle("active", b.getAttribute("data-s") === state.statusFilter);
    });
    var filtered = state.records.filter(function(r) {
      if (state.statusFilter !== "全部" && r.status !== state.statusFilter) return false;
      if (query && (r.title + " " + r.note).toLowerCase().indexOf(query) === -1) return false;
      return true;
    });
    var list = document.getElementById("recordList");
    list.innerHTML = "";
    if (filtered.length === 0) {
      list.innerHTML = '<div class="card" style="grid-column:1/-1;text-align:center;color:var(--muted);">暂无匹配记录</div>';
      return;
    }
    filtered.forEach(function(rec) {
      var el = document.createElement("article");
      el.className = "item";
      el.innerHTML =
        '<div style="display:flex;justify-content:space-between;align-items:center;"><span class="tag"></span><span style="font-size:12px;color:var(--muted);"></span></div>' +
        '<strong style="font-size:15px;"></strong><p style="margin:0;font-size:13px;color:var(--muted);"></p>' +
        '<div style="display:flex;gap:8px;margin-top:4px;"><button type="button" class="toggle-btn">切换状态</button><button type="button" class="del-btn" style="margin-left:auto;color:#f43f5e;">删除</button></div>';
      el.querySelector(".tag").textContent = rec.tag;
      el.querySelectorAll("span")[1].textContent = rec.status;
      el.querySelector("strong").textContent = rec.title;
      el.querySelector("p").textContent = rec.note || "无附加备注";
      el.querySelector(".toggle-btn").onclick = function() {
        var idx = STATUS_CYCLE.indexOf(rec.status);
        rec.status = STATUS_CYCLE[(idx + 1) % STATUS_CYCLE.length];
        save("状态已更新并保存"); render();
      };
      el.querySelector(".del-btn").onclick = function() {
        state.records = state.records.filter(function(x){ return x.id !== rec.id; });
        save("记录已删除"); render();
      };
      list.appendChild(el);
    });
  }
  document.getElementById("addForm").addEventListener("submit", function(e) {
    e.preventDefault();
    var title = document.getElementById("cTitle").value.trim();
    if (!title) return;
    state.records.unshift({ id: "c_" + Date.now().toString(36), title: title, tag: document.getElementById("cTag").value, status: "待处理", note: document.getElementById("cNote").value.trim() });
    e.target.reset(); save("新记录已入库"); render();
  });
  document.getElementById("statusPills").addEventListener("click", function(e) { var b = e.target.closest("[data-s]"); if (!b) return; state.statusFilter = b.getAttribute("data-s"); save(); render(); });
  document.getElementById("searchInput").addEventListener("input", function(e) { query = e.target.value.trim().toLowerCase(); render(); });
  document.getElementById("resetBtn").addEventListener("click", function() { state = window.ATOMS_DB ? window.ATOMS_DB.reset(DEFAULT_STATE) : JSON.parse(JSON.stringify(DEFAULT_STATE)); toast("已恢复初始示例"); render(); });
  window.addEventListener("atoms-db-synced", function(e) { if (e.detail && Array.isArray(e.detail.records)) { state = e.detail; render(); } });
  render();
})();
</script>
</body>
</html>`;
}

export function generateFallbackApp(
  idea: string,
  prd: PrdSpec,
  track: TrackId,
): string {
  switch (prd.category) {
    case "kanban":
      return track === "A" ? renderKanbanTrackA(prd) : renderKanbanTrackB(prd);
    case "directory":
      return track === "A"
        ? renderDirectoryTrackA(idea, prd)
        : renderDirectoryTrackB(idea, prd);
    case "calculator":
      return track === "A"
        ? renderCalculatorTrackA(prd)
        : renderCalculatorTrackB(prd);
    case "portfolio":
      return track === "A"
        ? renderPortfolioTrackA(prd)
        : renderPortfolioTrackB(prd);
    case "custom":
    default:
      return track === "A"
        ? renderCustomTrackA(idea, prd)
        : renderCustomTrackB(idea, prd);
  }
}
