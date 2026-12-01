<template>
  <section class="page" data-page="route-credential" data-testid="route-credential-page">
    <header class="page-head">
      <div>
        <h2>步行路线 · 接班凭据查线</h2>
        <p class="page-desc">
          用班次的<strong>实际接班凭据</strong>找到这一班下一次集合途经的地点。
          交接记录与各自实际接收的路线绑定，午班、晚班分别回查；早班走过的路、晚班已领到的安排仍可照原样核对。
        </p>
      </div>
      <div class="page-actions">
        <RouterLink class="btn" to="/route" data-testid="goto-route-module">返回步行路线模块</RouterLink>
        <RouterLink class="btn" to="/handover" data-testid="goto-handover">交接列表</RouterLink>
      </div>
    </header>

    <div v-if="verifyHint" class="dp-banner info" data-testid="verify-hint">{{ verifyHint }}</div>

    <CredentialLookupPanel :initial-code="initialCode" />

    <div class="dp-grid" style="margin-top: 14px">
      <article class="dp-card" data-testid="credential-index-card">
        <h3>各班实际接班凭据（午 / 晚分别回查）</h3>
        <div v-if="state.credentials.length" class="dp-table-wrap">
          <table class="dp-table dp-card-table">
            <thead>
              <tr><th>班次</th><th>凭据编号</th><th>实际接收路线</th><th>交接地点</th><th>下一次集合地点</th><th>查询</th></tr>
            </thead>
            <tbody>
              <tr v-for="credential in state.credentials" :key="credential.code" :data-testid="`credential-index-row-${credential.shiftId}`">
                <td data-label="班次"><strong>{{ credential.shiftName }}</strong></td>
                <td data-label="凭据编号"><span class="dp-ticket-code" style="font-size: 14px">{{ credential.code }}</span></td>
                <td data-label="实际接收路线">{{ credential.routeName }}</td>
                <td data-label="交接地点">{{ credential.handoverLocation }}</td>
                <td data-label="下一次集合地点">{{ nextAssemblyOf(credential.routeId) }}</td>
                <td data-label="查询">
                  <RouterLink
                    class="dp-link-btn"
                    :to="`/route-credential?credential=${credential.code}`"
                    :data-testid="`index-lookup-${credential.shiftId}`"
                  >
                    用此凭据查线
                  </RouterLink>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <p v-else class="dp-muted">还没有班次完成接收；午班、晚班在接替页确认新线路后，凭据会列在这里。</p>
      </article>

      <article class="dp-card" data-testid="preserved-checks-card">
        <h3>原样核对</h3>
        <ul class="dp-stop-list" style="margin-bottom: 10px">
          <li v-if="preserved.morning">
            <span class="dp-badge gray">早班</span>
            <span>
              <RouterLink class="dp-link-btn" to="/route-credential?verify=RT-MORNING" data-testid="preserved-morning-link">
                {{ preserved.morning.route.name }}
              </RouterLink>
              <span class="dp-muted"> —— 已出发，实际路线保留（{{ preserved.morning.shift.phase }}）</span>
            </span>
          </li>
          <li v-if="preserved.normalLine">
            <span class="dp-badge green">未受风线路</span>
            <span>
              <RouterLink class="dp-link-btn" to="/route-credential?verify=RT-NORMAL" data-testid="preserved-normal-link">
                {{ preserved.normalLine.route.name }}
              </RouterLink>
              <span class="dp-muted"> —— 正常运行</span>
            </span>
          </li>
          <li v-for="item in preserved.received" :key="item.credential.code">
            <span class="dp-badge blue">{{ item.credential.shiftName }}</span>
            <span>
              <RouterLink class="dp-link-btn" :to="`/route-credential?credential=${item.credential.code}`" :data-testid="`preserved-received-${item.credential.shiftId}`">
                {{ item.credential.routeName }}
              </RouterLink>
              <span class="dp-muted"> —— 已领安排 {{ item.credential.code }}，照原样可核对</span>
            </span>
          </li>
        </ul>

        <div v-if="highlightRoute" :data-testid="`preserved-detail-${highlightRoute.id}`" style="border-top: 1px solid var(--border); padding-top: 10px">
          <h4 style="margin: 0 0 6px; font-size: 15px; color: #163e32">
            {{ highlightRoute.name }}
            <span class="dp-badge gray">{{ highlightRoute.code }}</span>
            <span v-if="highlightRoute.frozen" class="dp-badge amber">冻结的实际路线</span>
          </h4>
          <p class="dp-muted" style="margin: 0 0 8px">{{ highlightRoute.note }}</p>
          <ul class="dp-stop-list">
            <li v-for="stop in highlightRoute.stops" :key="stop.order">
              <span class="dp-stop-kind" :class="`kind-${stop.kind}`">{{ stop.kind }}</span>
              <span><strong>{{ stop.order }}. {{ stop.name }}</strong><span v-if="stop.note" class="dp-muted"> — {{ stop.note }}</span></span>
            </li>
          </ul>
        </div>
      </article>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, watch } from 'vue'
import { useRoute } from 'vue-router'

import CredentialLookupPanel from '@/components/CredentialLookupPanel.vue'
import { dispatchApi } from '@/api/dispatch-service'
import { nextAssemblyStop, preservedChecks } from '@/domain/dispatch'

const route = useRoute()
const state = dispatchApi.state

const initialCode = computed(() => String(route.query.credential ?? ''))
const verifyRouteId = computed(() => String(route.query.verify ?? ''))
const preserved = computed(() => preservedChecks(state))

const verifyHints: Record<string, string> = {
  'RT-MORNING': '正在原样核对早班已走过的实际路线：该路线在改派中保持冻结，未被批次改动。',
  'RT-NORMAL': '正在核对未受风影响的青溪常规线：该线路维持正常运行，不在改派范围。',
}
const verifyHint = computed(() => verifyHints[verifyRouteId.value] ?? '')
const highlightRoute = computed(() => state.routes.find((item) => item.id === verifyRouteId.value) ?? null)

function nextAssemblyOf(routeId: string): string {
  const target = state.routes.find((item) => item.id === routeId)
  return target ? nextAssemblyStop(target).name : '—'
}

function scrollToDetail() {
  if (!verifyRouteId.value) return
  requestAnimationFrame(() => {
    document.querySelector(`[data-testid="preserved-detail-${verifyRouteId.value}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  })
}

onMounted(scrollToDetail)
watch(verifyRouteId, scrollToDetail)
</script>
