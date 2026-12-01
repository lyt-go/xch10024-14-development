# 野簿 · 现场记录

现场人员用手机离线记录点位观察和位置，回到网络后仍可核对本机留存的日志。

界面使用 Vue 3 + Vite + TypeScript。业务数据由
`frontend/src/data/` 下的本地数据层提供：首次打开用示例数据播种，之后的登记、筛选与状态流转
结果都持久化在浏览器 `localStorage` 里，刷新或重开浏览器都还在。dev server 已关掉自动打开页面，
启动后按终端打印的地址手工打开。

## 目录结构

```text
.
├── frontend/                 Vue 3 + Vite + TypeScript 前端（唯一运行单元）
│   ├── src/views/WorkbenchView.vue|tsx  全部模块共享工作台
│   ├── src/domain/           每个模块独立数据计算与状态逻辑
│   ├── src/api/local-service.ts   本地数据服务：列表、筛选、动作流转、导出
│   ├── src/data/             模块元数据 / 示例数据 / localStorage 持久化
│   └── vite.config.ts        dev server 配置（open: false，无 /api 代理）
├── .gitignore
└── docker-compose.yml
```

## 启动

```bash
cd frontend
npm ci
npm run dev
```

前端默认监听 `http://127.0.0.1:5173/`，dev server 不会自动打开浏览器，需要自己访问。

生产构建：

```bash
cd frontend
npm run build
```

## 业务模块

| 模块 | 目录 | 业务对象 | 主要字段 |
| --- | --- | --- | --- |
| 观察点位 | `site` | 观察点位 | 点位名称、区域名称、路径编号 |
| 步行路线 | `route` | 步行路线 | 起始点位、终止点位、路段长度 |
| 到访记录 | `visit` | 到访记录 | 到访时刻、观察人员、点位名称 |
| 现场气象 | `weather` | 现场气象 | 云量记录、风力等级、观测时刻 |
| 地表记录 | `surface` | 地表记录 | 地表类型、覆盖程度、观测范围 |
| 采样标记 | `sample` | 采样标记 | 样点编号、采样深度、采样方法 |
| 随手笔记 | `note` | 随手笔记 | 记录地点、观察主题、记录人员 |
| 定位记录 | `location` | 定位记录 | 定位时刻、经纬坐标、定位精度 |
| 照片索引 | `photo` | 照片索引 | 拍摄对象、拍摄时刻、来源设备 |
| 手绘草图 | `sketch` | 手绘草图 | 草图名称、绘制范围、绘制时刻 |
| 物种观察 | `species` | 物种观察 | 物种名称、个体数量、活动迹象 |
| 路况异常 | `hazard` | 路况异常 | 道路名称、通行状况、发现时刻 |
| 随行器材 | `gear` | 随行器材 | 器材编号、校准时刻、电量记录 |
| 草稿整理 | `draft` | 草稿整理 | 草稿标题、修改时刻、对应点位 |
| 日志复核 | `review` | 日志复核 | 记录编号、复核人员、修订说明 |
| 行程汇编 | `bundle` | 行程汇编 | 行程名称、覆盖日期、汇编人员 |
| 交付记录 | `exportlog` | 交付记录 | 导出范围、接收人员、交付时刻 |
| 班次交接 | `shift` | 班次交接 | 出发人员、接替人员、交接地点 |

## 大风班次批量改派（跨模块工作流）

突发大风时，班次负责人可在「大风批量改派」入口按**现场气象 + 步行路线**成批改派尚未出发又受影响的班次，并把新路线安排交给各班接替人。领域规则集中在 `frontend/src/domain/dispatch.ts`（纯逻辑、可独立校验），持久化在 `localStorage` 的 `field-notebook:dispatch-v1`，服务层为 `frontend/src/api/dispatch-service.ts`，页面在 `frontend/src/views/dispatch/`。

| 路由 | 页面 | 作用 |
| --- | --- | --- |
| `/dispatch` | 批量改派调度台 | 排班员更正风力、预览改派范围与候选核定、提交批次、查看流水 |
| `/handover`（别名 `/handover-list`） | 交接列表页 | 各班接替人发出接收请求；交接记录按午班/晚班分别回查 |
| `/successor/:shiftId`（`/successor/noon`、`/successor/evening`，别名 `/receive/:shiftId?`） | 接替页 | 分步说明在第 3 步确认新线路；拦截原受影响路段凭据；发放本班唯一可执行路线凭据 |
| `/route-credential`（别名 `/route-lookup`） | 步行路线·凭据查线页 | 凭实际接班凭据查本班下一次集合途经地点；原样核对早班路线与晚班已领安排 |

内置剧本（首次打开自动播种，可用调度台「重置演示场景」恢复）：

- 早班已沿「早班实际路线·东坡风口线」出发，实际路线冻结保留，不纳入改派；青溪常规线未受风影响，维持正常。
- 排班员把风力由 5 级更正为 8 级（风口路段阈值 6 级）后提交批次；午班、晚班原定路线均途经风口路段，纳入改派范围。
- 「西门方向绕线」路段虽未受风影响，但交接地点是西门，与午班原定的东门不一致，候选被排除——改派不得更换接班地点。
- 「贴河绕线」（下一次集合点：河湾集合点）与「林站绕线」（下一次集合点：林站集合点）都回到东门交接；晚班先领取林站安排，午班确认贴河安排。
- 每个班次只发放一份凭据（`CRED-NOON-001`、`CRED-EVENING-001`），交接记录关联各自实际接收的路线，午/晚可分别回查；`/route` 步行路线页内嵌同一凭据查线面板，`/shift`、`/weather` 页顶部有改派入口条。

领域剧本断言可离线运行：

```bash
node /workspace/scripts/verify-dispatch.mjs   # 使用同目录 dispatch-engine.mjs（由 domain/dispatch.ts 打包）
```

## 约定

- 所有模块共享 `frontend/src/views/WorkbenchView.vue|tsx`，读写统一走
  `frontend/src/api/local-service.ts`。
- 字段、状态、动作与流转目标集中在 `frontend/src/data/modules.ts`；示例数据在
  `frontend/src/data/seed.ts`。
- 状态流转由 `local-service.ts` 统一落盘，模块级字段校验和动作规则在
  `frontend/src/domain/<模块>.ts`，共享页面不写业务判断。
- 想回到初始数据：清掉浏览器里 `field-notebook:entries` 这一项，或调用 `resetModule(模块)`。

## 工作台使用

移动入口 /desk/index.html。使用 HTTPS 或 localhost 首次在线打开。草稿存于 localStorage，确认的日志存于 IndexedDB。支持定位、离线重开及 JSON 导出，数据按设备及站点保留。
