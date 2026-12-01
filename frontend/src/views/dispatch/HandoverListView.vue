<template>
  <section class="page" data-page="handover" data-testid="handover-page">
    <header class="page-head">
      <div>
        <h2>班次交接 · 交接列表</h2>
        <p class="page-desc">
          排班员提交大风批量改派后，各班接替人在本页对最新批次<span class="dp-badge blue">发出接收请求</span>，
          再进入接替页确认新线路；交接记录关联各班实际接收的路线，午班、晚班可分别回查。
        </p>
      </div>
      <div class="page-actions">
        <RouterLink class="btn primary" to="/dispatch" data-testid="goto-dispatch">批量改派入口</RouterLink>
        <RouterLink class="btn" to="/route-credential" data-testid="goto-route-credential">步行路线凭据页</RouterLink>
      </div>
    </header>

    <div v-if="notice" class="dp-banner" :class="noticeOk ? 'ok' : 'block'" data-testid="handover-notice">{{ notice }}</div>

    <article class="dp-card" style="margin-bottom: 16px" data-testid="shift-handover-list">
      <h3>班次接收列表</h3>
      <div class="dp-table-wrap">
        <table class="dp-table dp-card-table">
          <thead>
            <tr>
              <th>班次 / 线路</th>
              <th>接替人</th>
              <th>原定交接地点</th>
              <th>当前状态</th>
              <th>原定路线</th>
              <th>最新改派安排 / 实际凭据</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="shift in state.shifts" :key="shift.id" :data-testid="`handover-row-${shift.id}`" :data-shift="shift.id">
              <td data-label="班次 / 线路">
                <div class="dp-cell-main">
                  <strong>{{ shift.name }}</strong>
                  <div class="dp-muted">{{ shift.code }} · {{ shift.kind === 'line' ? '线路' : '班次' }}</div>
                </div>
              </td>
              <td data-label="接替人">{{ shift.successor }}</td>
              <td data-label="原定交接地点"><span class="dp-badge blue" data-testid="scheduled-handover">{{ shift.scheduledHandover }}</span></td>
              <td data-label="当前状态"><span class="dp-badge" :class="phaseBadge(shift.phase)" :data-testid="`phase-${shift.id}`">{{ shift.phase }}</span></td>
              <td data-label="原定路线">{{ routeName(shift.originalRouteId) }}</td>
              <td data-label="最新安排 / 凭据">
                <div class="dp-cell-main">
                  <template v-if="credentialOf(shift.id)">
                    <RouterLink
                      class="dp-link-btn"
                      :to="`/route-credential?credential=${credentialOf(shift.id)!.code}`"
                      :data-testid="`row-credential-link-${shift.id}`"
                    >
                      {{ credentialOf(shift.id)!.code }} · {{ credentialOf(shift.id)!.routeName }}
                    </RouterLink>
                    <div class="dp-muted">交接地点：{{ credentialOf(shift.id)!.handoverLocation }}</div>
                  </template>
                  <template v-else-if="batchAssignment(shift.id)">
                    <span class="dp-badge amber">新安排已下达（{{ batchAssignment(shift.id)!.eligibleRouteIds.length }} 条合格候选）</span>
                    <div class="dp-muted">推荐：{{ routeName(batchAssignment(shift.id)!.recommendedRouteId) }}</div>
                  </template>
                  <template v-else-if="shift.id === 'morning'">
                    <span class="dp-badge gray">实际路线保留，不接收改派</span>
                  </template>
                  <template v-else-if="shift.id === 'normal-line'">
                    <span class="dp-badge green">未受风影响，正常运行</span>
                  </template>
                  <template v-else>
                    <span class="dp-muted">等待排班员提交批量改派</span>
                  </template>
                </div>
              </td>
              <td class="row-actions" data-label="操作">
                <template v-if="shift.id === 'noon' || shift.id === 'evening'">
                  <button
                    v-if="!credentialOf(shift.id)"
                    class="btn primary"
                    type="button"
                    :data-testid="`send-request-${shift.id}`"
                    @click="sendRequest(shift.id)"
                  >
                    {{ requestOf(shift.id) ? '已发出接收请求 · 去确认新线路' : '发出接收请求' }}
                  </button>
                  <RouterLink
                    class="btn"
                    :to="`/successor/${shift.id}`"
                    :data-testid="`open-successor-${shift.id}`"
                  >
                    {{ credentialOf(shift.id) ? '查看接替页凭据' : '打开接替页' }}
                  </RouterLink>
                </template>
                <RouterLink
                  v-else-if="shift.id === 'morning'"
                  class="btn"
                  to="/route-credential?verify=RT-MORNING"
                  data-testid="verify-morning-route"
                >
                  照原样核对早班路线
                </RouterLink>
                <RouterLink
                  v-else
                  class="btn"
                  to="/route-credential?verify=RT-NORMAL"
                  data-testid="verify-normal-line"
                >
                  查看正常线路
                </RouterLink>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </article>

    <article class="dp-card" data-testid="handover-records-card">
      <h3>交接记录（关联各自实际接收的路线）</h3>
      <div class="dp-tabs" role="tablist" data-testid="record-filter-tabs">
        <button
          v-for="tab in tabs"
          :key="tab.key"
          type="button"
          class="dp-tab"
          :class="{ active: recordFilter === tab.key }"
          :data-testid="`record-filter-${tab.key}`"
          @click="recordFilter = tab.key"
        >
          {{ tab.label }}
        </button>
      </div>
      <div class="dp-table-wrap">
        <table class="dp-table dp-card-table" data-testid="handover-records-table">
          <thead>
            <tr>
              <th>交接记录编号</th>
              <th>班次</th>
              <th>实际接班凭据</th>
              <th>实际接收路线</th>
              <th>交接地点</th>
              <th>改派批次</th>
              <th>接收时间</th>
              <th>回查</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="record in filteredRecords" :key="record.id" :data-testid="`record-row-${record.shiftId}`">
              <td data-label="交接记录编号">{{ record.code }}</td>
              <td data-label="班次"><strong>{{ record.shiftName }}</strong></td>
              <td data-label="实际接班凭据"><span class="dp-ticket-code" style="font-size: 14px">{{ record.credentialCode }}</span></td>
              <td data-label="实际接收路线">{{ record.routeName }}<br /><span class="dp-muted">{{ record.routeCode }}</span></td>
              <td data-label="交接地点"><span class="dp-badge blue">{{ record.handoverLocation }}</span></td>
              <td data-label="改派批次">{{ record.batchCode }}</td>
              <td data-label="接收时间">{{ record.acceptedAt }}</td>
              <td data-label="回查">
                <RouterLink
                  class="dp-link-btn"
                  :to="`/route-credential?credential=${record.credentialCode}`"
                  :data-testid="`record-lookup-${record.shiftId}`"
                >
                  凭凭据回查路线
                </RouterLink>
              </td>
            </tr>
            <tr v-if="!filteredRecords.length">
              <td colspan="8" class="empty-state">
                暂无交接记录：班次在接替页确认新线路并领取凭据后，这里会生成关联实际路线的交接记录。
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <p class="dp-muted" style="margin-top: 8px">
        午班、晚班的交接记录互不覆盖：切换上方标签可分别回查；每条记录都绑定本班实际接收的路线与唯一接班凭据。
      </p>
    </article>
  </section>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'

import { dispatchApi } from '@/api/dispatch-service'
import type { HandoverRecord } from '@/domain/dispatch'

const router = useRouter()
const state = dispatchApi.state
const notice = ref('')
const noticeOk = ref(true)
const recordFilter = ref<'all' | 'noon' | 'evening'>('all')
const tabs = [
  { key: 'all' as const, label: '全部记录' },
  { key: 'noon' as const, label: '午班回查' },
  { key: 'evening' as const, label: '晚班回查' },
]

const filteredRecords = computed<HandoverRecord[]>(() => dispatchApi.records(recordFilter.value))

function routeName(routeId: string): string {
  return state.routes.find((route) => route.id === routeId)?.name ?? routeId
}

function credentialOf(shiftId: string) {
  return state.credentials.find((credential) => credential.shiftId === shiftId)
}

function requestOf(shiftId: string) {
  const batch = state.batches[state.batches.length - 1]
  if (!batch) return undefined
  return state.requests.find((request) => request.shiftId === shiftId && request.batchId === batch.id)
}

function batchAssignment(shiftId: string) {
  const batch = state.batches[state.batches.length - 1]
  return batch?.assignments[shiftId]
}

function phaseBadge(phase: string): string {
  if (phase === '已接收') return 'green'
  if (phase === '已出发' || phase === '正常运行') return 'gray'
  if (phase === '待确认新线路') return 'amber'
  return 'blue'
}

function sendRequest(shiftId: string) {
  const result = dispatchApi.sendReceiveRequest(shiftId, '交接列表页')
  noticeOk.value = result.ok
  notice.value = result.message
  if (result.ok) {
    void router.push(`/successor/${shiftId}`)
  }
}
</script>
