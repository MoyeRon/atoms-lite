# Atoms Lite // AI 多智能体赛马应用工厂

> 一句话输入 → 产品研究员拆解 → 双路并发工程师赛马 → 自动 QA 打分择优，实时交付**可打开、能真实交互、数据刷新不丢失**的单文件网页应用。支持**瑞士编辑风黑白配色一键切换**。
>
> - **线上可测链接（免登录，支持无痕访问）**：http://39.105.68.86/
> - **健康与配额探针**：http://39.105.68.86/api/health
> - **开源仓库**：https://github.com/MoyeRon/atoms-lite

---

## 60 秒体验闭环

1. **输入想法**：在首页输入任意应用需求（例如 `"做一个城市独立咖啡馆探店指南"`），或直接点选 4 个预置成果卡片立即体验。
2. **观看赛马协作**：进入工作区后，实时看到三阶段多智能体流式协作：
   - **Stage 1 · Iris（产品研究员）**：收敛痛点、核心交互与持久化数据结构，并向双路研发下发交接简报（Handoff）。
   - **Stage 2 · Nova（Track A · 效率工作台派） || Kael（Track B · 精致体验派）**：双路并发编码，SSE 实时汇报生成字节数、阶段与耗时。
   - **Stage 3 · Vero（质检评审官）**：执行 6 项静态 QA 门禁（含 JS 语法解析与零外部依赖校验）及四维对比评分，自动裁定推荐方案。
3. **操作与持久化验证**：在右侧 `iframe` 中真实操作表单、筛选、收藏或计算器滑块；点击工具栏 **「刷新预览」** 或 **F5 刷新整个页面**，应用内数据与项目记录均保持存在；还支持**双栏对比（Split View）**、**手机/桌面视口切换**、**黑白配色切换**与**一键导出离线 `.html`**。

---

## 界面预览

**首页（瑞士编辑风 · 浅色模式）**：非对称双栏排版 + 一句话输入 + 4 个即点即玩预置成果。

![首页浅色模式](docs/screenshots/01-home-light.png)

**首页（碳黑深色模式）**：右上角一键切换深色主题，自动持久化偏好。

![首页深色模式](docs/screenshots/02-home-dark.png)

**双路赛马工作区（双栏对比 + Vero 四维评分卡）**：左栏展示 Iris → Nova / Kael 赛马分数徽章与协作日志，右栏实时同屏对比两种截然不同的产品方案。

![赛马工作区双栏对比](docs/screenshots/03-workspace-split.png)

---

## 系统架构与赛马流程

![Atoms Lite 系统架构拓扑图](docs/diagrams/system-architecture.svg)

![Track A vs Track B 双路赛马对比与 Vero 评分](docs/diagrams/track-comparison.svg)

```mermaid
flowchart LR
  U[用户输入一句话想法] --> H[Next.js 首页 /api/projects]
  H -->|SSE POST /api/projects/:id/generate| O[Race Orchestrator]
  O --> PM[Iris 产品研究员 PRD]
  PM -->|Handoff 简报| TA[Track A: Nova 效率工作台派]
  PM -->|Handoff 简报| TB[Track B: Kael 精致体验派]
  TA -->|流式生成 / 兜底| QA[Vero 6项静态QA + 四维打分]
  TB -->|流式生成 / 兜底| QA
  QA --> DB[(单机 SQLite WAL)]
  QA --> PV[同源 iframe 实时预览 + ATOMS_DB 桥接]
```

### 关键工程设计

#### 1. 四层抗限流与防 500 容错防线（`src/lib/llm/client.ts`）
1. **层 1 · 并发节流**：内置进程内信号量（Semaphore），限制并发上游模型请求数 `≤ 2`，防止双路赛马瞬间打爆限流池。
2. **层 2 · 指数退避重试**：对 HTTP `429 / 500 / 502 / 503 / 504` 与网络超时自动重试最多 3 次（`1s → 2s → 4s` + 随机抖动，或遵循上游 `Retry-After`），并支持前端点击「停止生成」立即中断。
3. **层 3 · 主备通道切换**：支持 `LLM_*`（默认 DeepSeek）失败后无缝切入 `BACKUP_LLM_*` 备用通道，前端状态栏同步标明 `BACKUP`。
4. **层 4 · 同域交互模板兜底**：即使未配置任何 API Key、额度归零或上游断网，系统也能零 500 跑完 3 阶段赛马并交付两套风格迥异、完整可交互的行业应用（涵盖看板、目录广场、房贷计算器、个人主页及通用工作台），前端显式标注 `DEMO 降级兜底`。

#### 2. 单机 SQLite + ATOMS_DB 双层数据持久化（`src/lib/templates/bridge.ts` + `src/lib/db/*`）
- **生成应用内部状态**：宿主自动向每个生成的单文件 HTML 注入零依赖 `window.ATOMS_DB` 桥接器：
  - 优先同步读写 `localStorage`（导出为独立 `.html` 后离线双击 `file://` 同样可用）；
  - 在线预览时自动防抖同步至后端 `/api/apps/:id/state?track=A|B`，跨无痕窗口或刷新依旧保留数据。
- **平台项目与赛马过程**：直接使用 Node 24 内置 `node:sqlite`（WAL 模式，默认落盘 `./data/atoms-lite.db`），同机启动无需额外安装数据库或原生 C++ 编译依赖，重启容器数据持久留存。

#### 3. 防刷 Token 与配额熔断（`deploy/nginx.conf` + `src/lib/llm/quota.ts`）
- **Nginx 网关限流**：仅针对 `POST /api/projects/*/generate` 限制单 IP 速率 `2r/m`（`burst=2`）与并发 `≤ 2`，不影响首页、预置广场、预览和状态接口的正常访问；
- **相同想法 30 分钟去重复用**：短时间内提交相同 `idea` 直接复用近期已通过 QA 的结果，零 Token 消耗；
- **单 IP / 全站每日软配额自动降级**：通过 `IP_HOURLY_LLM_LIMIT`（默认 `4` 次/小时）与 `DAILY_LLM_LIMIT`（默认 `30` 次/天）持久化计数；触达上限后**不返回 429/500 报错**，而是无缝切换为 `DEMO 降级兜底` 模式照常交付完整可交互应用。

---

## 本地运行

### 环境要求
- Node.js `>= 22.13`（推荐 `24.x`，内置 `node:sqlite`）

### 启动步骤

```bash
npm install
cp .env.example .env.local
# 在 .env.local 中填入 DeepSeek API Key（留空也可跑通完整演示兜底流程）
npm run dev
```

访问 `http://localhost:3000`。

### 零 API Key 兜底自检
```bash
LLM_API_KEY="" LLM_MOCK_MODE=true npm run build && LLM_API_KEY="" npm run start
```

---

## 云主机单机部署指南（Alibaba Cloud ECS / GCE）

### 方案 A · 阿里云 ECS 原生部署（当前线上采用：Node 24 + systemd + Nginx + SQLite）
- **实机环境**：Alibaba Cloud Linux 3 + Node.js `v24.9.0`（内置 `node:sqlite` WAL）+ `nginx/1.24.0` + `systemd` 守护。
- **构建与静态资源同步**：
  ```bash
  NODE_OPTIONS="--max-old-space-size=1536" npm run build
  rm -rf .next/standalone/.next/static && cp -r .next/static .next/standalone/.next/static
  systemctl restart atoms-lite
  ```
- **线上探针**：访问 `http://39.105.68.86/api/health` 确认 `db: "sqlite"`、`primaryModel: "deepseek-flash"` 与 `ok: true`。

### 方案 B · GCE / 通用 Linux 单机 Docker Compose 一键部署

适合在 Google Compute Engine (GCE) 或任意 Linux 虚拟机上通过 `./data:/app/data` 卷挂载启动：

1. 在 GCE VM 安装 Docker 并放行防火墙 `80`（或 `3000`）端口；
2. 拉取代码并配置 DeepSeek Key：
```bash
git clone https://github.com/MoyeRon/atoms-lite.git
cd atoms-lite
cp .env.example .env
# 编辑 .env 填入 LLM_API_KEY
```
3. 一键启动（内置 Nginx 已关闭 `proxy_buffering`，保障赛马 SSE 实时逐帧推送）：
```bash
./deploy/gce-deploy.sh
```
4. 访问 `http://<GCE_PUBLIC_IP>/api/health` 确认 `db: "sqlite"` 与 `ok: true`。

---

## 工程取舍与后续规划

- **为什么选择「单机内置 `node:sqlite` + 2 路赛马」？**
  - 在同一台云主机上直接运行 `node:sqlite`（WAL 模式）省去外置数据库运维与连接配置，同时挂载 `./data` 卷即可保障重启数据不丢失；
  - 并发控制在 2 路（且 Track B 错峰 550ms 起跑）能显著降低 429 限流与 Token 消耗，同时让评委直观看到「效率工作台 vs 精致体验」两种产品取向的差异。
- **后续扩展优先级**：
  1. 增加基于 AST / 区块锚点的局部增量微调（Diff Patch + 校验失败不覆盖上一版）；
  2. 为 `Vero` 评审官增加真实 Headless 截图视觉检查；
  3. 支持 SQLite 定时快照备份导出。

---

## 排障记录（Troubleshooting Log）

| 序号 | 遇到的坑 | 定位过程 | 解决方式 | 验证结果 |
| --- | --- | --- | --- | --- |
| 1 | Next.js 15 Webpack 构建可能尝试打包 Node 24 内置 `node:sqlite` 模块 | 参考配置打包规范并检查 `next.config.ts` 外部包解析行为 | 在 `next.config.ts` 中配置 `serverExternalPackages: ["node:sqlite"]`，并在 `sqlite-driver.ts` 中使用 `import(/* webpackIgnore: true */ "node:sqlite")` | `npm run build`（含 standalone 输出）与线上运行正常读写 SQLite |
| 2 | `node:sqlite` 查询返回 `[Object: null prototype]` 对象导致序列化/属性检查边界问题 | 本地 Node 24 运行 `DatabaseSync` 查询测试观察行对象原型 | 在 `rowToProject` 与 `getAppState` 中通过 `{ ...row }` 规范化行对象后再做字段提取和 `JSON.parse` | `projects` 与 `app_states` 读写及 API JSON 输出均无异常 |
| 3 | 本地调试/重启期间若未提前初始化数据库会导致首屏空列表 | 检查服务端启动与首屏 SSR 数据加载链路 | 在 `src/lib/db/index.ts` 中实现 `globalThis.__atomsDbInitPromise` 单例初始化并自动幂等注入 4 个高可用预置示范项目 | 首次访问首页与 `/api/projects` 即稳定展示 4 个可交互成果 |
| 4 | `next/font/google` 在受限网络或离线构建时触发 `nextFontGoogleFontLoader` Webpack 报错 | 运行 `npm run build` 时 `layout.tsx` 拉取 Google Fonts 失败导致构建中断 | 移除构建期外网字体拉取，改为零外部依赖的本地高可读系统字体栈（`globals.css` CSS 变量） | `npm run typecheck` 与 `npm run build` 离线环境 100% 通过，`Dockerfile` 构建不再依赖外网 |
| 5 | `deepseek-flash` 流式生成 HTML 时因默认思考模式与输出上限截断导致降级 | 探测 `deepseek-flash` SSE 流与 `max_tokens` 上限，发现其先吐出 `reasoning_content` 超 90s，关闭思考后又在 `7600` tokens 处触发 `finish_reason: length` | 在 `src/lib/llm/client.ts` 默认传入 `thinking: { type: "disabled" }`，并将双路生成上限提至 `262144`（遇 400 范围报错自动回落或剔除） | `deepseek-flash` 快速直出完整闭环 HTML，线上 `runtimeMode: "live"` 双路赛马稳定完赛 |
