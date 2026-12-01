// 题述剧本的端到端领域规则校验：node /workspace/scripts/verify-dispatch.mjs
import assert from 'node:assert/strict'
import {
  createInitialState,
  correctWind,
  previewBatch,
  submitBatch,
  sendReceiveRequest,
  confirmNewRoute,
  lookupByCredential,
  recordsForShift,
} from './dispatch-engine.mjs'

let s = createInitialState()

// 0) 初始：风力 5 级，风口阈值 6 → 尚无人被判定受影响（等待排班员更正）
let plan = previewBatch(s)
assert.equal(plan.weather.windLevel, 5)
assert.deepEqual(plan.scopeShiftIds, [])

// 1) 排班员更正风力为 8 级（大风）
let r = correctWind(s, {
  windLevel: 8,
  windText: '8级（大风）',
  correctedBy: '排班员',
  note: '现场更正：风口阵风达 8 级',
}, '2026-12-01 14:32')
assert.ok(r.outcome.ok, r.outcome.message)
s = r.state

plan = previewBatch(s)
assert.equal(plan.weather.windLevel, 8)
assert.deepEqual([...plan.scopeShiftIds].sort(), ['evening', 'noon'])

const exclusionReason = Object.fromEntries(plan.exclusions.map((e) => [e.shiftId, e.reason]))
assert.match(exclusionReason.morning, /已出发/)
assert.match(exclusionReason.morning, /保留/)
assert.match(exclusionReason['normal-line'], /未受风影响|维持原安排/)

// 2) 午班候选：贴河 + 林站合格且都到东门；西门候选因交接地点被排除
const noonPlan = plan.assignments.noon
assert.deepEqual([...noonPlan.eligibleRouteIds].sort(), ['RT-FOREST', 'RT-RIVER'])
assert.equal(noonPlan.recommendedRouteId, 'RT-RIVER')
const ximenReject = noonPlan.rejected.find((item) => item.routeId === 'RT-XIMEN')
assert.ok(ximenReject, '西门候选必须出现在排除名单')
assert.match(ximenReject.reason, /西门/)
assert.match(ximenReject.reason, /东门/)
assert.match(ximenReject.reason, /不得更换|不能更换|不能把/)

// 晚班推荐林站
assert.equal(plan.assignments.evening.recommendedRouteId, 'RT-FOREST')

// 3) 提交批量改派
r = submitBatch(s, '排班员', '2026-12-01 14:35')
assert.ok(r.outcome.ok, r.outcome.message)
s = r.state
const batch = r.outcome.batch
assert.match(batch.code, /^BATCH-20261201-01$/)
assert.deepEqual([...batch.scopeShiftIds].sort(), ['evening', 'noon'])

// 4) 旧页面/旧凭据路径：试图给午班发原受影响路线凭据 → 必须拒绝，且不产生凭据
r = confirmNewRoute(s, { shiftId: 'noon', routeId: 'RT-NOON-ORIG' }, '2026-12-01 14:36')
assert.equal(r.outcome.ok, false)
assert.match(r.outcome.message, /原受影响路段/)
assert.match(r.outcome.message, /风口/)
assert.equal(s.credentials.length, 0)
assert.equal(s.records.length, 0)

// 西门路线即使安全，也不能作为午班新线路
r = confirmNewRoute(s, { shiftId: 'noon', routeId: 'RT-XIMEN' }, '2026-12-01 14:37')
assert.equal(r.outcome.ok, false)
assert.match(r.outcome.message, /交接地点|东门|西门/)

// 5) 午班从交接列表页发出接收请求
r = sendReceiveRequest(s, 'noon', '交接列表页', '2026-12-01 14:40')
assert.ok(r.outcome.ok, r.outcome.message)
assert.equal(r.outcome.request.source, '交接列表页')
s = r.state
assert.equal(s.requests.length, 1)
assert.equal(s.shifts.find((x) => x.id === 'noon').phase, '待确认新线路')

// 6) 晚班先从列表发请求并接受林站安排
r = sendReceiveRequest(s, 'evening', '交接列表页', '2026-12-01 14:42')
assert.ok(r.outcome.ok, r.outcome.message)
s = r.state
r = confirmNewRoute(s, { shiftId: 'evening', routeId: 'RT-FOREST' }, '2026-12-01 14:45')
assert.ok(r.outcome.ok, r.outcome.message)
s = r.state
assert.equal(s.credentials.length, 1)
const eveningCred = s.credentials[0]
assert.equal(eveningCred.code, 'CRED-EVENING-001')
assert.equal(eveningCred.routeId, 'RT-FOREST')
assert.equal(eveningCred.handoverLocation, '东门')
let look = lookupByCredential(s, eveningCred.code)
assert.ok(look.ok, look.ok ? '' : look.message)
assert.equal(look.nextAssembly.name, '林站集合点')
assert.equal(look.route.name, '林站绕线·松林段')

// 7) 午班确认贴河绕线
r = confirmNewRoute(s, { shiftId: 'noon', routeId: 'RT-RIVER' }, '2026-12-01 14:50')
assert.ok(r.outcome.ok, r.outcome.message)
s = r.state
assert.equal(s.credentials.length, 2, '每个班次一份，总共两份凭据')
const noonCred = s.credentials.find((c) => c.shiftId === 'noon')
assert.ok(noonCred)
assert.equal(noonCred.code, 'CRED-NOON-001')
assert.equal(noonCred.routeId, 'RT-RIVER')
assert.equal(noonCred.handoverLocation, '东门', '接班地点必须仍是东门')
look = lookupByCredential(s, 'cred-noon-001') // 大小写不敏感
assert.ok(look.ok, look.ok ? '' : look.message)
assert.equal(look.nextAssembly.name, '河湾集合点', '午班凭据应查到贴河绕线的下一次集合地点')
assert.equal(look.handoverStop?.name, '东门')

// 8) 重复确认（甚至改选林站）→ 幂等返回原唯一凭据，不发第二份
r = confirmNewRoute(s, { shiftId: 'noon', routeId: 'RT-FOREST' }, '2026-12-01 14:55')
assert.ok(r.outcome.ok)
assert.equal(r.outcome.credential.code, 'CRED-NOON-001')
s = r.state
assert.equal(s.credentials.length, 2)
assert.equal(s.records.length, 2)

// 9) 交接记录分别关联实际路线，午晚可分别回查
const noonRecords = recordsForShift(s, 'noon')
assert.equal(noonRecords.length, 1)
assert.equal(noonRecords[0].routeId, 'RT-RIVER')
assert.equal(noonRecords[0].credentialCode, 'CRED-NOON-001')
assert.equal(noonRecords[0].handoverLocation, '东门')
const eveningRecords = recordsForShift(s, 'evening')
assert.equal(eveningRecords.length, 1)
assert.equal(eveningRecords[0].routeId, 'RT-FOREST')
assert.equal(recordsForShift(s, 'all').length, 2)

// 10) 错误凭据查不到
assert.equal(lookupByCredential(s, 'CRED-NOON-999').ok, false)
assert.equal(lookupByCredential(s, '   ').ok, false)

// 11) 早班路线原样保留、早班无凭据；常规线正常
const fresh = createInitialState()
assert.deepEqual(
  s.routes.find((route) => route.id === 'RT-MORNING'),
  fresh.routes.find((route) => route.id === 'RT-MORNING'),
  '早班实际路线数据不得被改派改动',
)
const morningShift = s.shifts.find((x) => x.id === 'morning')
assert.equal(morningShift.phase, '已出发')
assert.equal(morningShift.originalRouteId, 'RT-MORNING')
assert.equal(s.credentials.some((c) => c.shiftId === 'morning'), false)
const normalLine = s.shifts.find((x) => x.id === 'normal-line')
assert.equal(normalLine.phase, '正常运行')
assert.equal(batch.scopeShiftIds.includes('normal-line'), false)
assert.equal(batch.scopeShiftIds.includes('morning'), false)

// 12) 晚班已领安排不受午班后续操作影响
const eveningAfter = s.credentials.find((c) => c.shiftId === 'evening')
assert.equal(eveningAfter.routeId, 'RT-FOREST')
assert.equal(lookupByCredential(s, 'CRED-EVENING-001').nextAssembly.name, '林站集合点')

// 13) 流水完整
const actions = s.events.map((e) => e.action)
for (const expected of ['更正风力', '提交批量改派', '发出接收请求', '确认新线路并领取凭据']) {
  assert.ok(actions.includes(expected), `流水应包含「${expected}」`)
}

// 14) 未更正风力（维持 5 级）时提交应被拒绝且不产生批次
let s2 = createInitialState()
r = submitBatch(s2)
assert.equal(r.outcome.ok, false)
assert.equal(s2.batches.length, 0)

// 15) 对不在批次范围的班次发请求应失败
r = sendReceiveRequest(s2, 'noon')
assert.equal(r.outcome.ok, false)

console.log('✅ 全部剧本断言通过：改派范围 / 风力更正 / 东门锁定 / 西门排除 / 唯一凭据 / 午晚分别回查 / 集合点查询 / 早班与晚班原样保留')
