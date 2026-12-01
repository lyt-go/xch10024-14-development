import { createApp } from 'vue'

import App from './App.vue'
import router from './router'
import { dispatchApi } from './api/dispatch-service'
import './styles/global.css'

// 暴露批量改派本地服务，供页面内脚本 / 自动化校验按同一套领域规则驱动流程。
if (typeof window !== 'undefined') {
  window.__FIELD_DISPATCH__ = dispatchApi
}

const app = createApp(App)
app.use(router)
app.mount('#app')
