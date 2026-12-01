import { createRouter, createWebHistory } from 'vue-router'

import Overview from '@/views/Overview.vue'
import WorkbenchView from '@/views/WorkbenchView.vue'
import DispatchView from '@/views/dispatch/DispatchView.vue'
import HandoverListView from '@/views/dispatch/HandoverListView.vue'
import SuccessorView from '@/views/dispatch/SuccessorView.vue'
import RouteCredentialView from '@/views/dispatch/RouteCredentialView.vue'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', name: 'overview', component: Overview },
    { path: '/dispatch', name: 'dispatch', component: DispatchView },
    { path: '/handover', name: 'handover', component: HandoverListView },
    { path: '/handover-list', redirect: '/handover' },
    { path: '/successor', name: 'successor-default', redirect: '/successor/noon' },
    { path: '/successor/:shiftId', name: 'successor', component: SuccessorView },
    { path: '/receive/:shiftId?', redirect: (to) => `/successor/${String(to.params.shiftId ?? 'noon')}` },
    { path: '/route-credential', name: 'route-credential', component: RouteCredentialView },
    { path: '/route-lookup', redirect: '/route-credential' },
    { path: '/:moduleKey', name: 'module', component: WorkbenchView, props: true },
  ],
})

export default router
