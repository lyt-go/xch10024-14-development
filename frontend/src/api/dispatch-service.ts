import {
  confirmNewRoute as reduceConfirmNewRoute,
  correctWind as reduceCorrectWind,
  createInitialState,
  lookupByCredential,
  latestBatch,
  previewBatch,
  recordsForShift,
  sendReceiveRequest as reduceSendReceiveRequest,
  submitBatch as reduceSubmitBatch,
  currentWeather,
} from '@/domain/dispatch'
import type {
  ConfirmRouteInput,
  DispatchState,
  LookupResult,
  RequestSource,
  WindCorrectionInput,
} from '@/domain/dispatch'
import { commitDispatch, dispatchState, resetDispatchStore } from '@/data/dispatch-store'

/**
 * 批量改派本地服务：页面只调用这里，业务规则全部在 domain/dispatch.ts。
 * 所有写操作落盘到 localStorage，并更新 Vue 响应式单例。
 */
export const dispatchApi = {
  /** 当前响应式状态（页面模板直接读取）。 */
  get state(): DispatchState {
    return dispatchState()
  },

  get currentWeather() {
    return currentWeather(dispatchState())
  },

  get latestBatch() {
    return latestBatch(dispatchState())
  },

  /** 按当前气象实时计算改派范围与候选（不写盘）。 */
  preview() {
    return previewBatch(dispatchState())
  },

  correctWind(input: WindCorrectionInput) {
    const result = reduceCorrectWind(dispatchState(), input)
    if (result.outcome.ok) commitDispatch(result.state)
    return result.outcome
  },

  submitBatch(actor = '排班员') {
    const result = reduceSubmitBatch(dispatchState(), actor)
    if (result.outcome.ok) commitDispatch(result.state)
    return result.outcome
  },

  sendReceiveRequest(shiftId: string, source: RequestSource = '交接列表页') {
    const result = reduceSendReceiveRequest(dispatchState(), shiftId, source)
    if (result.outcome.ok) commitDispatch(result.state)
    return result.outcome
  },

  confirmNewRoute(shiftId: string, routeId: string) {
    const input: ConfirmRouteInput = { shiftId, routeId }
    const result = reduceConfirmNewRoute(dispatchState(), input)
    if (result.outcome.ok) commitDispatch(result.state)
    return result.outcome
  },

  lookup(code: string): LookupResult {
    return lookupByCredential(dispatchState(), code)
  },

  records(filter: 'all' | 'noon' | 'evening' = 'all') {
    return recordsForShift(dispatchState(), filter)
  },

  reset() {
    return resetDispatchStore()
  },

  /** 纯引擎入口，便于自动化校验 / 外部脚本直接驱动。 */
  engine: {
    createInitialState,
    previewBatch,
    correctWind: reduceCorrectWind,
    submitBatch: reduceSubmitBatch,
    sendReceiveRequest: reduceSendReceiveRequest,
    confirmNewRoute: reduceConfirmNewRoute,
    lookupByCredential,
    recordsForShift,
  },
}

export type DispatchApi = typeof dispatchApi
