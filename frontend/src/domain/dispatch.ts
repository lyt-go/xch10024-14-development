/**
 * 大风天气 · 班次路线批量改派领域引擎（纯逻辑，不依赖 Vue / localStorage）。
 *
 * 业务剧本（2026-12-01 突发大风）：
 * - 早班已出发，实际路线原样保留，不纳入改派；
 * - 午班、晚班尚未出发且原定路线途经受风影响的「风口路段」，等待接收路线；
 * - 青溪常规线未受风影响，维持正常运行；
 * - 排班员更正现场风力后，按「现场气象 + 步行路线」批量改派；
 * - 候选路线中「西门方向绕线」虽然路段未受风影响，但交接地点变成西门，
 *   午班原定在东门交接，改派不得更换接班地点，故该候选被排除；
 * - 「贴河绕线」「林站绕线」都回到东门交接，均为合格新线路；
 * - 晚班先领取途经林站的安排，午班随后确认贴河绕线；
 * - 每个班次最终只发放一份可执行路线凭据，交接记录关联各自实际接收的路线，
 *   午 / 晚可分别回查；步行路线页凭实际接班凭据查到本班下一次集合途经地点。
 */

// ---------------------------------------------------------------------------
// 类型
// ---------------------------------------------------------------------------

export interface WeatherObservation {
  id: string
  seq: number
  observedAt: string
  cloud: string
  /** 风力等级数值（级），如 8 */
  windLevel: number
  /** 风力等级原文，如「8级（大风）」 */
  windText: string
  observer: string
  kind: '初报' | '更正'
  note: string
  correctedBy?: string
}

export interface RoadSegment {
  id: string
  name: string
  /** 风力达到该等级时，该路段判定为受风影响、不可通行 */
  exposureWind: number
  shelter: string
}

export type StopKind = '交接' | '集合' | '途经' | '终点'

export interface RouteStop {
  order: number
  name: string
  kind: StopKind
  note?: string
}

export interface RouteDef {
  id: string
  code: string
  /** 路线名称，如「贴河绕线」 */
  name: string
  /** 所属线路 */
  line: string
  origin: string
  destination: string
  lengthKm: number
  segmentIds: string[]
  /** 该路线安排对应的接班 / 交接地点 */
  handoverLocation: string
  stops: RouteStop[]
  /** 是否进入批量改派候选池 */
  inReassignmentPool?: boolean
  /** 批次推荐给哪个班次 */
  preferredForShiftId?: string
  /** 已出发班次的实际路线：冻结，任何改派不得改动 */
  frozen?: boolean
  note: string
}

export type ShiftPhase = '已出发' | '正常运行' | '待接收' | '待确认新线路' | '已接收'

export interface Shift {
  id: string
  code: string
  /** 班次 / 线路名称：早班、午班、晚班、青溪常规线 */
  name: string
  kind: 'shift' | 'line'
  successor: string
  departStaff: string
  /** 原定交接地点（改派后必须保持不变） */
  scheduledHandover: string
  departed: boolean
  originalRouteId: string
  phase: ShiftPhase
  note?: string
}

export interface Exclusion {
  shiftId: string
  name: string
  reason: string
}

export interface CandidateRejection {
  routeId: string
  routeName: string
  reason: string
}

export interface BatchAssignment {
  shiftId: string
  shiftName: string
  scheduledHandover: string
  originalRouteId: string
  originalRouteName: string
  affectedSegmentIds: string[]
  affectedSegmentNames: string[]
  /** 同时满足「当前风力下安全」且「交接地点与原定一致」的候选路线 */
  eligibleRouteIds: string[]
  recommendedRouteId: string
  rejected: CandidateRejection[]
}

export interface ReassignmentBatch {
  id: string
  code: string
  createdAt: string
  actor: string
  weatherId: string
  weatherSeq: number
  windLevel: number
  windText: string
  /** 本批次是否基于一次风力更正 */
  corrected: boolean
  scopeShiftIds: string[]
  exclusions: Exclusion[]
  assignments: Record<string, BatchAssignment>
}

export type RequestSource = '交接列表页' | '接替页'

export interface ReceiveRequest {
  id: string
  code: string
  shiftId: string
  batchId: string
  createdAt: string
  source: RequestSource
  status: '已发出'
}

export interface Credential {
  id: string
  /** 接班凭据编号，如 CRED-NOON-001（步行路线页凭它查线） */
  code: string
  shiftId: string
  shiftName: string
  batchId: string
  requestId?: string
  routeId: string
  routeCode: string
  routeName: string
  /** 实际接班地点（必须等于班次原定交接地点） */
  handoverLocation: string
  windText: string
  holder: string
  issuedAt: string
}

export interface HandoverRecord {
  id: string
  code: string
  shiftId: string
  shiftName: string
  credentialCode: string
  routeId: string
  routeCode: string
  routeName: string
  handoverLocation: string
  batchCode: string
  successor: string
  acceptedAt: string
}

export interface DispatchEvent {
  id: string
  at: string
  actor: string
  action: string
  detail: string
}

export interface SeqCounters {
  weather: number
  batch: number
  request: number
  credential: number
  record: number
  event: number
}

export interface DispatchState {
  schema: number
  scenarioTitle: string
  scenarioDate: string
  weather: WeatherObservation[]
  segments: RoadSegment[]
  routes: RouteDef[]
  shifts: Shift[]
  batches: ReassignmentBatch[]
  requests: ReceiveRequest[]
  credentials: Credential[]
  records: HandoverRecord[]
  events: DispatchEvent[]
  seq: SeqCounters
}

export interface ActionOutcome {
  ok: boolean
  message: string
}

export interface WindCorrectionInput {
  windLevel: number
  windText?: string
  cloud?: string
  observedAt?: string
  note?: string
  correctedBy?: string
}

export interface ConfirmRouteInput {
  shiftId: string
  routeId: string
}

export interface CredentialLookup {
  credential: Credential
  shift: Shift
  route: RouteDef
  handoverStop?: RouteStop
  nextAssembly: RouteStop
  assemblyStops: RouteStop[]
}

export type LookupResult = (CredentialLookup & { ok: true }) | { ok: false; message: string }

export interface BatchPlan {
  weather: WeatherObservation
  scopeShiftIds: string[]
  exclusions: Exclusion[]
  assignments: Record<string, BatchAssignment>
}

// ---------------------------------------------------------------------------
// 工具
// ---------------------------------------------------------------------------

export const DISPATCH_SCHEMA = 1
export const SCENARIO_DATE = '2026-12-01'

const WIND_LABELS: Record<number, string> = {
  0: '0级（无风）',
  1: '1级（软风）',
  2: '2级（轻风）',
  3: '3级（微风）',
  4: '4级（和风）',
  5: '5级（阵风）',
  6: '6级（强风）',
  7: '7级（疾风）',
  8: '8级（大风）',
  9: '9级（烈风）',
  10: '10级（狂风）',
  11: '11级（暴风）',
  12: '12级（飓风）',
}

export function windLevelText(level: number): string {
  return WIND_LABELS[level] ?? `${level}级`
}

/** 从「8级（大风）」「风力 7」之类文本里解析风力数值。 */
export function parseWindLevel(text: string | number): number {
  if (typeof text === 'number' && Number.isFinite(text)) return Math.round(text)
  const match = String(text).match(/(-?\d+(?:\.\d+)?)/)
  if (!match) return Number.NaN
  return Math.round(Number(match[1]))
}

function stamp(at?: string): string {
  if (at) return at
  const d = new Date()
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`
}

function cloneState(state: DispatchState): DispatchState {
  return JSON.parse(JSON.stringify(state)) as DispatchState
}

function addEvent(next: DispatchState, actor: string, action: string, detail: string, at?: string): DispatchEvent {
  next.seq.event += 1
  const event: DispatchEvent = {
    id: `evt-${next.seq.event}`,
    at: stamp(at),
    actor,
    action,
    detail,
  }
  next.events.push(event)
  return event
}

// ---------------------------------------------------------------------------
// 剧本种子数据
// ---------------------------------------------------------------------------

export function createInitialState(): DispatchState {
  const segments: RoadSegment[] = [
    {
      id: 'SEG-FENGKOU',
      name: '风口路段',
      exposureWind: 6,
      shelter: '两山夹口的阵风通道，风力达到 6 级即不具备通行条件。',
    },
    {
      id: 'SEG-XIMEN',
      name: '西门路段',
      exposureWind: 99,
      shelter: '西门内街巷有建筑遮挡，本次大风中路段未受风影响。',
    },
    {
      id: 'SEG-TIEHE',
      name: '贴河路段',
      exposureWind: 99,
      shelter: '河湾堤岸与林带遮挡，贴河绕线可避开风口。',
    },
    {
      id: 'SEG-LINZHAN',
      name: '林站路段',
      exposureWind: 99,
      shelter: '松林与林站院落形成防风带，林站绕线风力明显减弱。',
    },
    {
      id: 'SEG-QINGXI',
      name: '青溪路段',
      exposureWind: 99,
      shelter: '青溪常规线沿线避风，不受本次大风影响。',
    },
  ]

  const routes: RouteDef[] = [
    {
      id: 'RT-MORNING',
      code: 'ROUTE-AM-01',
      name: '早班实际路线·东坡风口线',
      line: '东坡观察线',
      origin: '东坡站',
      destination: '东坡观察点',
      lengthKm: 4.2,
      segmentIds: ['SEG-FENGKOU'],
      handoverLocation: '东坡站',
      frozen: true,
      note: '早班 08:40 已沿此路线出发；突发大风后实际路线原样保留，仅供照原样核对。',
      stops: [
        { order: 1, name: '东坡站', kind: '交接', note: '早班出发接班点' },
        { order: 2, name: '风口路段', kind: '途经', note: '早班已通过该路段' },
        { order: 3, name: '东坡集合点', kind: '集合', note: '早班途中集合地点' },
        { order: 4, name: '东坡观察点', kind: '终点' },
      ],
    },
    {
      id: 'RT-NOON-ORIG',
      code: 'ROUTE-NOON-01',
      name: '午班原定路线·风口东段',
      line: '东岭环线',
      origin: '东门',
      destination: '东岭观察点',
      lengthKm: 5.6,
      segmentIds: ['SEG-FENGKOU'],
      handoverLocation: '东门',
      note: '午班待接收的原定路线，途经受风影响的风口路段；改派后不得再凭它领取凭据。',
      stops: [
        { order: 1, name: '东门', kind: '交接', note: '午班原定在东门交接' },
        { order: 2, name: '风口卡口', kind: '途经', note: '位于风口路段，大风中受影响' },
        { order: 3, name: '东岭集合点', kind: '集合' },
        { order: 4, name: '东岭观察点', kind: '终点' },
      ],
    },
    {
      id: 'RT-EVE-ORIG',
      code: 'ROUTE-EVE-01',
      name: '晚班原定路线·风口东段',
      line: '东岭环线',
      origin: '东门',
      destination: '东岭观察点',
      lengthKm: 5.6,
      segmentIds: ['SEG-FENGKOU'],
      handoverLocation: '东门',
      note: '晚班待接收的原定路线，途经受风影响的风口路段；改派后不得再凭它领取凭据。',
      stops: [
        { order: 1, name: '东门', kind: '交接', note: '晚班原定在东门交接' },
        { order: 2, name: '风口卡口', kind: '途经', note: '位于风口路段，大风中受影响' },
        { order: 3, name: '东岭集合点', kind: '集合' },
        { order: 4, name: '东岭观察点', kind: '终点' },
      ],
    },
    {
      id: 'RT-XIMEN',
      code: 'ROUTE-XM-01',
      name: '西门方向绕线·西门路段',
      line: '改派候选',
      origin: '东门',
      destination: '西门外观察点',
      lengthKm: 3.8,
      segmentIds: ['SEG-XIMEN'],
      handoverLocation: '西门',
      inReassignmentPool: true,
      note: '西门路段未受风影响，但该路线在西门交接；若选它会把午班接班地点从东门改到西门。',
      stops: [
        { order: 1, name: '西门', kind: '交接', note: '该候选的接班交接地点为西门' },
        { order: 2, name: '西门驿站', kind: '集合', note: '西门方向下一次集合地点' },
        { order: 3, name: '西坡步道', kind: '途经' },
        { order: 4, name: '西门外观察点', kind: '终点' },
      ],
    },
    {
      id: 'RT-RIVER',
      code: 'ROUTE-TR-01',
      name: '贴河绕线·河湾段',
      line: '改派候选',
      origin: '东门',
      destination: '南河口',
      lengthKm: 4.9,
      segmentIds: ['SEG-TIEHE'],
      handoverLocation: '东门',
      inReassignmentPool: true,
      preferredForShiftId: 'noon',
      note: '沿贴河堤岸绕行，全程仍回东门交接，可避开风口路段；下一次集合途经河湾集合点。',
      stops: [
        { order: 1, name: '东门', kind: '交接', note: '仍在午班原定的东门接班' },
        { order: 2, name: '贴河桥', kind: '途经' },
        { order: 3, name: '河湾集合点', kind: '集合', note: '贴河绕线本班下一次集合途经地点' },
        { order: 4, name: '芦苇滩', kind: '途经' },
        { order: 5, name: '南河口', kind: '终点' },
      ],
    },
    {
      id: 'RT-FOREST',
      code: 'ROUTE-LZ-01',
      name: '林站绕线·松林段',
      line: '改派候选',
      origin: '东门',
      destination: '北沟站',
      lengthKm: 5.1,
      segmentIds: ['SEG-LINZHAN'],
      handoverLocation: '东门',
      inReassignmentPool: true,
      preferredForShiftId: 'evening',
      note: '经林站松林绕行，仍到达东门交接，可避开风口路段；晚班先领取途经林站的安排。',
      stops: [
        { order: 1, name: '东门', kind: '交接', note: '仍在原定的东门接班' },
        { order: 2, name: '林站路口', kind: '途经' },
        { order: 3, name: '林站集合点', kind: '集合', note: '林站绕线本班下一次集合途经地点' },
        { order: 4, name: '松林样地', kind: '途经' },
        { order: 5, name: '北沟站', kind: '终点' },
      ],
    },
    {
      id: 'RT-NORMAL',
      code: 'ROUTE-QX-01',
      name: '青溪常规线',
      line: '青溪线',
      origin: '青溪渡口',
      destination: '青溪观察点',
      lengthKm: 3.3,
      segmentIds: ['SEG-QINGXI'],
      handoverLocation: '青溪渡口',
      note: '另一条未受风影响的线路，大风期间仍按原安排正常运行。',
      stops: [
        { order: 1, name: '青溪渡口', kind: '交接' },
        { order: 2, name: '青溪集合点', kind: '集合' },
        { order: 3, name: '青溪观察点', kind: '终点' },
      ],
    },
  ]

  const shifts: Shift[] = [
    {
      id: 'morning',
      code: 'SHIF-AM',
      name: '早班',
      kind: 'shift',
      successor: '赵早（早班负责人）',
      departStaff: '早班出发组',
      scheduledHandover: '东坡站',
      departed: true,
      originalRouteId: 'RT-MORNING',
      phase: '已出发',
      note: '08:40 已出发，实际路线保留。',
    },
    {
      id: 'noon',
      code: 'SHIF-NOON',
      name: '午班',
      kind: 'shift',
      successor: '李午（午班接替人）',
      departStaff: '午班出发组',
      scheduledHandover: '东门',
      departed: false,
      originalRouteId: 'RT-NOON-ORIG',
      phase: '待接收',
      note: '原定在东门交接，正在等待接收路线。',
    },
    {
      id: 'evening',
      code: 'SHIF-EVE',
      name: '晚班',
      kind: 'shift',
      successor: '王晚（晚班接替人）',
      departStaff: '晚班出发组',
      scheduledHandover: '东门',
      departed: false,
      originalRouteId: 'RT-EVE-ORIG',
      phase: '待接收',
      note: '原定在东门交接，正在等待接收路线。',
    },
    {
      id: 'normal-line',
      code: 'LINE-QX',
      name: '青溪常规线',
      kind: 'line',
      successor: '青溪线值守员',
      departStaff: '青溪线班组',
      scheduledHandover: '青溪渡口',
      departed: false,
      originalRouteId: 'RT-NORMAL',
      phase: '正常运行',
      note: '未受风影响的另一条线路，维持正常。',
    },
  ]

  const state: DispatchState = {
    schema: DISPATCH_SCHEMA,
    scenarioTitle: '突发大风 · 班次路线批量改派',
    scenarioDate: SCENARIO_DATE,
    weather: [
      {
        id: 'W-001',
        seq: 1,
        observedAt: `${SCENARIO_DATE} 08:30`,
        cloud: '晴间多云',
        windLevel: 3,
        windText: windLevelText(3),
        observer: '现场气象员',
        kind: '初报',
        note: '早班出发时气象平稳。',
      },
      {
        id: 'W-002',
        seq: 2,
        observedAt: `${SCENARIO_DATE} 14:10`,
        cloud: '多云转阴',
        windLevel: 5,
        windText: windLevelText(5),
        observer: '现场气象员',
        kind: '初报',
        note: '午后突然起大风，风口路段阵风明显；初报风力偏低，等待排班员现场更正。',
      },
    ],
    segments,
    routes,
    shifts,
    batches: [],
    requests: [],
    credentials: [],
    records: [],
    events: [],
    seq: { weather: 2, batch: 0, request: 0, credential: 0, record: 0, event: 0 },
  }
  addEvent(
    state,
    '系统',
    '场景播种',
    '突发大风：早班已出发；午班、晚班待接收且原定路线途经风口路段；青溪常规线正常。排班员尚未提交批量改派。',
    `${SCENARIO_DATE} 14:12`,
  )
  return state
}

// ---------------------------------------------------------------------------
// 选择器 / 计算
// ---------------------------------------------------------------------------

export function currentWeather(state: DispatchState): WeatherObservation {
  return [...state.weather].sort((a, b) => b.seq - a.seq)[0]
}

export function getRoute(state: DispatchState, routeId: string): RouteDef | undefined {
  return state.routes.find((route) => route.id === routeId)
}

export function getShift(state: DispatchState, shiftId: string): Shift | undefined {
  return state.shifts.find((shift) => shift.id === shiftId)
}

export function latestBatch(state: DispatchState): ReassignmentBatch | undefined {
  return state.batches[state.batches.length - 1]
}

export interface RouteImpact {
  affected: boolean
  hits: RoadSegment[]
}

/** 按当前风力判断一条路线途经的路段是否受影响。 */
export function routeImpact(route: RouteDef, windLevel: number, segments: RoadSegment[]): RouteImpact {
  const hits = route.segmentIds
    .map((id) => segments.find((segment) => segment.id === id))
    .filter((segment): segment is RoadSegment => Boolean(segment))
    .filter((segment) => windLevel >= segment.exposureWind)
  return { affected: hits.length > 0, hits }
}

export function nextAssemblyStop(route: RouteDef): RouteStop {
  return (
    route.stops.find((stop) => stop.kind === '集合') ??
    route.stops.find((stop) => stop.kind !== '交接') ??
    route.stops[route.stops.length - 1]
  )
}

export function handoverStop(route: RouteDef): RouteStop | undefined {
  return route.stops.find((stop) => stop.kind === '交接')
}

/**
 * 计算某个班次在当前气象下的候选安排：
 * - 候选路线必须在当前风力下安全；
 * - 候选路线的交接地点必须等于班次原定交接地点（改派不得更换接班地点）。
 */
export function evaluateAssignment(
  state: DispatchState,
  shift: Shift,
  weather: WeatherObservation,
): BatchAssignment {
  const original = getRoute(state, shift.originalRouteId)
  const originalImpact = original
    ? routeImpact(original, weather.windLevel, state.segments)
    : { affected: false, hits: [] as RoadSegment[] }

  const eligibleRouteIds: string[] = []
  const rejected: CandidateRejection[] = []

  for (const route of state.routes) {
    if (!route.inReassignmentPool) continue
    const impact = routeImpact(route, weather.windLevel, state.segments)
    if (impact.affected) {
      rejected.push({
        routeId: route.id,
        routeName: route.name,
        reason: `候选路线途经受影响路段「${impact.hits.map((s) => s.name).join('、')}」，在${weather.windText}下不可作为新线路`,
      })
      continue
    }
    if (route.handoverLocation !== shift.scheduledHandover) {
      rejected.push({
        routeId: route.id,
        routeName: route.name,
        reason: `该候选通向「${route.handoverLocation}」交接，与${shift.name}原定交接地点「${shift.scheduledHandover}」不一致；即使相关路段未受风影响，改派也不能更换${shift.name}的接班地点`,
      })
      continue
    }
    eligibleRouteIds.push(route.id)
  }

  const recommended =
    state.routes.find((route) => route.preferredForShiftId === shift.id && eligibleRouteIds.includes(route.id))?.id ??
    eligibleRouteIds[0] ??
    ''

  return {
    shiftId: shift.id,
    shiftName: shift.name,
    scheduledHandover: shift.scheduledHandover,
    originalRouteId: shift.originalRouteId,
    originalRouteName: original?.name ?? shift.originalRouteId,
    affectedSegmentIds: originalImpact.hits.map((segment) => segment.id),
    affectedSegmentNames: originalImpact.hits.map((segment) => segment.name),
    eligibleRouteIds,
    recommendedRouteId: recommended,
    rejected,
  }
}

/**
 * 批量改派范围预览（纯计算，不落盘）：
 * 范围只包含「尚未出发 + 原定路线在当前风力下受影响」的班次；
 * 已出发班次（早班）与未受风影响线路（青溪常规线）列入排除并写明原因。
 */
export function previewBatch(state: DispatchState): BatchPlan {
  const weather = currentWeather(state)
  const scopeShiftIds: string[] = []
  const exclusions: Exclusion[] = []
  const assignments: Record<string, BatchAssignment> = {}

  for (const shift of state.shifts) {
    const original = getRoute(state, shift.originalRouteId)
    if (shift.kind === 'shift' && shift.departed) {
      exclusions.push({
        shiftId: shift.id,
        name: shift.name,
        reason: `${shift.name}已出发，其实际路线「${original?.name ?? shift.originalRouteId}」原样保留，不纳入改派范围`,
      })
      continue
    }
    const impact = original ? routeImpact(original, weather.windLevel, state.segments) : { affected: false, hits: [] }
    if (!impact.affected) {
      exclusions.push({
        shiftId: shift.id,
        name: shift.name,
        reason: `${shift.name}原定路线「${original?.name ?? shift.originalRouteId}」在${weather.windText}下未途经受影响路段，维持原安排、不参与改派`,
      })
      continue
    }
    scopeShiftIds.push(shift.id)
    assignments[shift.id] = evaluateAssignment(state, shift, weather)
  }

  return { weather, scopeShiftIds, exclusions, assignments }
}

export function requestsForShift(state: DispatchState, shiftId: string): ReceiveRequest[] {
  return state.requests.filter((request) => request.shiftId === shiftId)
}

export function credentialForShift(state: DispatchState, shiftId: string): Credential | undefined {
  return state.credentials.find((credential) => credential.shiftId === shiftId)
}

export function recordsForShift(state: DispatchState, filter: 'all' | 'noon' | 'evening' = 'all'): HandoverRecord[] {
  const rows = [...state.records].sort((a, b) => b.acceptedAt.localeCompare(a.acceptedAt) || b.code.localeCompare(a.code))
  if (filter === 'all') return rows
  return rows.filter((record) => record.shiftId === filter)
}

/** 凭实际接班凭据编号查路线，返回本班下一次集合途经地点。 */
export function lookupByCredential(state: DispatchState, code: string): LookupResult {
  const normalized = code.trim().toLowerCase()
  if (!normalized) return { ok: false, message: '请输入接班凭据编号' }
  const credential = state.credentials.find(
    (item) => item.code.toLowerCase() === normalized || item.id.toLowerCase() === normalized,
  )
  if (!credential) {
    return { ok: false, message: `没有找到编号为「${code}」的实际接班凭据，请核对交接记录中的凭据编号` }
  }
  const shift = getShift(state, credential.shiftId)
  const route = getRoute(state, credential.routeId)
  if (!shift || !route) {
    return { ok: false, message: '凭据关联的班次或路线已不存在，无法回查' }
  }
  return {
    ok: true,
    credential,
    shift,
    route,
    handoverStop: handoverStop(route),
    nextAssembly: nextAssemblyStop(route),
    assemblyStops: route.stops.filter((stop) => stop.kind === '集合'),
  }
}

/** 原样核对清单：早班走过的路 + 各班已领取的安排。 */
export function preservedChecks(state: DispatchState) {
  const morning = getShift(state, 'morning')
  const morningRoute = morning ? getRoute(state, morning.originalRouteId) : undefined
  const normalLine = getShift(state, 'normal-line')
  const normalRoute = normalLine ? getRoute(state, normalLine.originalRouteId) : undefined
  return {
    morning: morning && morningRoute ? { shift: morning, route: morningRoute } : null,
    received: state.credentials
      .map((credential) => ({
        credential,
        shift: getShift(state, credential.shiftId),
        route: getRoute(state, credential.routeId),
      }))
      .filter((item): item is { credential: Credential; shift: Shift; route: RouteDef } =>
        Boolean(item.shift && item.route),
      ),
    normalLine: normalLine && normalRoute ? { shift: normalLine, route: normalRoute } : null,
  }
}

// ---------------------------------------------------------------------------
// 写操作（纯 reducer：返回新状态 + 结果）
// ---------------------------------------------------------------------------

export interface CorrectWindResult {
  state: DispatchState
  outcome: ActionOutcome & { observation?: WeatherObservation }
}

/** 排班员更正现场风力（追加一条「更正」气象记录，后续批次以最新记录为准）。 */
export function correctWind(state: DispatchState, input: WindCorrectionInput, at?: string): CorrectWindResult {
  const next = cloneState(state)
  const level = Number.isFinite(input.windLevel) ? Math.round(input.windLevel) : parseWindLevel(String(input.windLevel ?? ''))
  if (!Number.isFinite(level) || level < 0 || level > 12) {
    return { state, outcome: { ok: false, message: '请填写 0–12 之间的风力等级' } }
  }
  const previous = currentWeather(next)
  next.seq.weather += 1
  const observation: WeatherObservation = {
    id: `W-${String(next.seq.weather).padStart(3, '0')}`,
    seq: next.seq.weather,
    observedAt: input.observedAt?.trim() || stamp(at),
    cloud: input.cloud?.trim() || previous.cloud,
    windLevel: level,
    windText: input.windText?.trim() || windLevelText(level),
    observer: input.correctedBy?.trim() || '排班员',
    kind: '更正',
    note: input.note?.trim() || `排班员现场更正风力：由「${previous.windText}」更正为「${windLevelText(level)}」。`,
    correctedBy: input.correctedBy?.trim() || '排班员',
  }
  next.weather.push(observation)
  addEvent(
    next,
    observation.correctedBy ?? '排班员',
    '更正风力',
    `现场气象更正：${previous.windText} → ${observation.windText}（${observation.observedAt}）。`,
    at,
  )
  return {
    state: next,
    outcome: {
      ok: true,
      message: `风力已更正为「${observation.windText}」，可据此生成并提交批量改派`,
      observation,
    },
  }
}

export interface SubmitBatchResult {
  state: DispatchState
  outcome: ActionOutcome & { batch?: ReassignmentBatch; plan?: BatchPlan }
}

/** 按最新气象与路线提交批量改派，生成各班的新路线候选安排。 */
export function submitBatch(state: DispatchState, actor = '排班员', at?: string): SubmitBatchResult {
  const plan = previewBatch(state)
  if (plan.scopeShiftIds.length === 0) {
    return {
      state,
      outcome: {
        ok: false,
        message: '当前风力下没有「尚未出发又受影响」的班次，未产生改派批次；请先更正风力后再提交',
        plan,
      },
    }
  }
  const next = cloneState(state)
  next.seq.batch += 1
  const batchNo = String(next.seq.batch).padStart(2, '0')
  const batch: ReassignmentBatch = {
    id: `batch-${next.seq.batch}`,
    code: `BATCH-${SCENARIO_DATE.replace(/-/g, '')}-${batchNo}`,
    createdAt: stamp(at),
    actor,
    weatherId: plan.weather.id,
    weatherSeq: plan.weather.seq,
    windLevel: plan.weather.windLevel,
    windText: plan.weather.windText,
    corrected: plan.weather.kind === '更正',
    scopeShiftIds: plan.scopeShiftIds,
    exclusions: plan.exclusions,
    assignments: plan.assignments,
  }
  next.batches.push(batch)
  addEvent(
    next,
    actor,
    '提交批量改派',
    `批次 ${batch.code} 已按 ${batch.windText} 与步行路线生成：改派班次 ${batch.scopeShiftIds
      .map((id) => getShift(next, id)?.name ?? id)
      .join('、')}；排除 ${batch.exclusions.map((item) => item.name).join('、')}。新路线安排已交给各班接替人。`,
    at,
  )
  return {
    state: next,
    outcome: {
      ok: true,
      message: `批量改派已提交（${batch.code}）：${batch.scopeShiftIds.length} 个待发受影响班次已收到新线路安排`,
      batch,
      plan,
    },
  }
}

export interface SendRequestResult {
  state: DispatchState
  outcome: ActionOutcome & { request?: ReceiveRequest }
}

/** 班次接替人从交接列表页（或接替页）对最新批次发出接收请求。 */
export function sendReceiveRequest(
  state: DispatchState,
  shiftId: string,
  source: RequestSource = '交接列表页',
  at?: string,
): SendRequestResult {
  const shift = getShift(state, shiftId)
  if (!shift) {
    return { state, outcome: { ok: false, message: `没有找到班次 ${shiftId}` } }
  }
  const batch = latestBatch(state)
  if (!batch || !batch.scopeShiftIds.includes(shiftId)) {
    return {
      state,
      outcome: {
        ok: false,
        message: `${shift.name}不在最新批量改派范围内：请先由排班员在「批量改派」入口更正风力并提交改派`,
      },
    }
  }
  const existing = state.requests.find((request) => request.shiftId === shiftId && request.batchId === batch.id)
  if (existing) {
    return {
      state,
      outcome: {
        ok: true,
        message: `${shift.name}的接收请求 ${existing.code} 已发出，请到接替页确认新线路`,
        request: existing,
      },
    }
  }
  const next = cloneState(state)
  const batchNow = latestBatch(next) ?? batch
  const shiftNow = getShift(next, shiftId) ?? shift
  const shiftRequestCount = next.requests.filter((request) => request.shiftId === shiftId).length + 1
  next.seq.request += 1
  const request: ReceiveRequest = {
    id: `req-${next.seq.request}`,
    code: `REQ-${shiftId.toUpperCase()}-${String(shiftRequestCount).padStart(2, '0')}`,
    shiftId,
    batchId: batchNow.id,
    createdAt: stamp(at),
    source,
    status: '已发出',
  }
  next.requests.push(request)
  shiftNow.phase = '待确认新线路'
  addEvent(
    next,
    shiftNow.successor,
    '发出接收请求',
    `${shiftNow.name}接替人从${source}对改派批次 ${batchNow.code} 发出接收请求（${request.code}）。`,
    at,
  )
  return {
    state: next,
    outcome: { ok: true, message: `${shift.name}接收请求已发出（${request.code}），请在接替页第 3 步确认新线路`, request },
  }
}

export interface ConfirmRouteResult {
  state: DispatchState
  outcome: ActionOutcome & { credential?: Credential; record?: HandoverRecord; lookup?: CredentialLookup }
}

/**
 * 接替人在接替页确认新线路并领取接班凭据。
 * 硬规则：
 * 1. 必须存在覆盖该班次的最新改派批次；
 * 2. 只能确认批次为该班次给出的合格候选（安全 + 交接地点不变）；
 * 3. 严禁发放继续走原受影响路段的凭据；
 * 4. 每个班次最终只发放一份可执行路线凭据（重复确认返回原凭据，不重复发放）。
 */
export function confirmNewRoute(state: DispatchState, input: ConfirmRouteInput, at?: string): ConfirmRouteResult {
  const shift = getShift(state, input.shiftId)
  if (!shift) {
    return { state, outcome: { ok: false, message: `没有找到班次 ${input.shiftId}` } }
  }
  const batch = latestBatch(state)
  if (!batch || !batch.assignments[input.shiftId]) {
    return {
      state,
      outcome: { ok: false, message: '最新改派批次中没有该班次的新线路安排，请先提交批量改派' },
    }
  }
  const assignment = batch.assignments[input.shiftId]

  // 唯一性：该班已领取过凭据 → 原样返回唯一凭据，绝不发第二份。
  const existingCredential = credentialForShift(state, input.shiftId)
  if (existingCredential) {
    const lookup = lookupByCredential(state, existingCredential.code)
    return {
      state,
      outcome: {
        ok: true,
        message: `${shift.name}已持有唯一可执行路线凭据 ${existingCredential.code}（${existingCredential.routeName}），不重复发放`,
        credential: existingCredential,
        record: state.records.find((record) => record.credentialCode === existingCredential.code),
        lookup: lookup.ok ? lookup : undefined,
      },
    }
  }

  // 原受影响路线一律拦截。
  if (input.routeId === shift.originalRouteId) {
    const original = getRoute(state, shift.originalRouteId)
    return {
      state,
      outcome: {
        ok: false,
        message: `不能领取继续走原受影响路段「${original?.name ?? shift.originalRouteId}」的凭据：它途经${
          assignment.affectedSegmentNames.join('、') || '受影响路段'
        }，已被最新改派批次替换。请在接替页第 3 步选择并确认候选新线路。`,
      },
    }
  }

  if (!assignment.eligibleRouteIds.includes(input.routeId)) {
    const rejected = assignment.rejected.find((item) => item.routeId === input.routeId)
    return {
      state,
      outcome: {
        ok: false,
        message: rejected
          ? `该线路不能作为${shift.name}的新安排：${rejected.reason}`
          : `所选线路不在本次为${shift.name}核定的合格新线路名单内，请在接替页确认候选新线路`,
      },
    }
  }

  const route = getRoute(state, input.routeId)
  if (!route) {
    return { state, outcome: { ok: false, message: '所选路线不存在' } }
  }
  // 兜底再校验一次安全与交接地点。
  const weather = state.weather.find((item) => item.id === batch.weatherId) ?? currentWeather(state)
  const impact = routeImpact(route, weather.windLevel, state.segments)
  if (impact.affected || route.handoverLocation !== shift.scheduledHandover) {
    return {
      state,
      outcome: {
        ok: false,
        message: `线路「${route.name}」未通过当前气象或交接地点校验，不能发放凭据`,
      },
    }
  }

  const next = cloneState(state)
  const batchNow = latestBatch(next) ?? batch
  const shiftNow = getShift(next, input.shiftId) ?? shift
  const routeNow = getRoute(next, input.routeId) ?? route

  // 若接替人尚未从列表发出请求，确认时自动补记（脚本主路径仍是交接列表页发请求）。
  let request = next.requests.find((item) => item.shiftId === input.shiftId && item.batchId === batchNow.id)
  if (!request) {
    const requestCount = next.requests.filter((item) => item.shiftId === input.shiftId).length + 1
    next.seq.request += 1
    request = {
      id: `req-${next.seq.request}`,
      code: `REQ-${input.shiftId.toUpperCase()}-${String(requestCount).padStart(2, '0')}`,
      shiftId: input.shiftId,
      batchId: batchNow.id,
      createdAt: stamp(at),
      source: '接替页',
      status: '已发出',
    }
    next.requests.push(request)
    addEvent(next, shiftNow.successor, '发出接收请求', `${shiftNow.name}接替人在接替页补记接收请求 ${request.code}。`, at)
  }

  const credentialCount = next.credentials.filter((item) => item.shiftId === input.shiftId).length + 1
  next.seq.credential += 1
  const credential: Credential = {
    id: `cred-${next.seq.credential}`,
    code: `CRED-${input.shiftId.toUpperCase()}-${String(credentialCount).padStart(3, '0')}`,
    shiftId: input.shiftId,
    shiftName: shiftNow.name,
    batchId: batchNow.id,
    requestId: request.id,
    routeId: routeNow.id,
    routeCode: routeNow.code,
    routeName: routeNow.name,
    handoverLocation: routeNow.handoverLocation,
    windText: batchNow.windText,
    holder: shiftNow.successor,
    issuedAt: stamp(at),
  }
  next.credentials.push(credential)

  const recordCount = next.records.filter((item) => item.shiftId === input.shiftId).length + 1
  next.seq.record += 1
  const record: HandoverRecord = {
    id: `hand-${next.seq.record}`,
    code: `HAND-${input.shiftId.toUpperCase()}-${String(recordCount).padStart(3, '0')}`,
    shiftId: input.shiftId,
    shiftName: shiftNow.name,
    credentialCode: credential.code,
    routeId: routeNow.id,
    routeCode: routeNow.code,
    routeName: routeNow.name,
    handoverLocation: routeNow.handoverLocation,
    batchCode: batchNow.code,
    successor: shiftNow.successor,
    acceptedAt: credential.issuedAt,
  }
  next.records.push(record)

  shiftNow.phase = '已接收'
  addEvent(
    next,
    shiftNow.successor,
    '确认新线路并领取凭据',
    `${shiftNow.name}确认新线路「${routeNow.name}」（交接地点${routeNow.handoverLocation}），发放唯一可执行路线凭据 ${credential.code}；交接记录 ${record.code} 已关联该路线。`,
    at,
  )

  const lookup = lookupByCredential(next, credential.code)
  return {
    state: next,
    outcome: {
      ok: true,
      message: `${shiftNow.name}已确认新线路「${routeNow.name}」，唯一可执行路线凭据 ${credential.code} 已发放`,
      credential,
      record,
      lookup: lookup.ok ? lookup : undefined,
    },
  }
}
