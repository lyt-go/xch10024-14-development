import { reactive } from 'vue'

import { createInitialState, DISPATCH_SCHEMA } from '@/domain/dispatch'
import type { DispatchState } from '@/domain/dispatch'

/**
 * 批量改派场景的本地持久化：
 * - 与通用工作台的 `field-notebook:entries` 分开存放；
 * - 首次打开播种题述大风剧本；
 * - 写操作统一经过 commit 落盘；
 * - 监听 storage 事件，让「午班接替人开着旧接收页、排班员在另一标签页提交改派」
 *   这类跨页面场景能实时刷新。
 */
export const DISPATCH_STORAGE_KEY = 'field-notebook:dispatch-v1'

function readStorage(): DispatchState {
  const fallback = createInitialState()
  if (typeof window === 'undefined' || !window.localStorage) {
    return fallback
  }
  try {
    const raw = window.localStorage.getItem(DISPATCH_STORAGE_KEY)
    if (!raw) {
      window.localStorage.setItem(DISPATCH_STORAGE_KEY, JSON.stringify(fallback))
      return fallback
    }
    const parsed = JSON.parse(raw) as DispatchState
    if (parsed && parsed.schema === DISPATCH_SCHEMA && Array.isArray(parsed.shifts)) {
      return parsed
    }
    return fallback
  } catch {
    return fallback
  }
}

const state = reactive<DispatchState>(readStorage())

export function dispatchState(): DispatchState {
  return state
}

export function commitDispatch(next: DispatchState): void {
  Object.assign(state, next)
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(DISPATCH_STORAGE_KEY, JSON.stringify(next))
    }
  } catch {
    // 存储空间不足等情况下，内存中的响应式状态仍可继续完成本次操作。
  }
}

export function resetDispatchStore(): DispatchState {
  const fresh = createInitialState()
  commitDispatch(fresh)
  return fresh
}

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key !== DISPATCH_STORAGE_KEY || !event.newValue) return
    try {
      const next = JSON.parse(event.newValue) as DispatchState
      if (next && next.schema === DISPATCH_SCHEMA) {
        Object.assign(state, next)
      }
    } catch {
      // 忽略无法解析的跨页数据
    }
  })
}
