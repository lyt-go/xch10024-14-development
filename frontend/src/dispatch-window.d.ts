import type { DispatchApi } from '@/api/dispatch-service'

declare global {
  interface Window {
    /** 批量改派场景的本地服务入口，供自动化脚本 / 校验直接驱动完整流程。 */
    __FIELD_DISPATCH__?: DispatchApi
  }
}

export {}
