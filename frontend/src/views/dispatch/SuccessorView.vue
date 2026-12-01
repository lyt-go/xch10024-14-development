<template>
  <section class="page" data-page="successor" data-testid="successor-page">
    <header class="page-head">
      <div>
        <h2>班次接替页 · 确认新线路</h2>
        <p class="page-desc">
          这里是每个班次接替人接收路线安排的页面。改派后<strong>不能再领取继续走原受影响路段的凭据</strong>，
          请按下方步骤在本页确认新线路；每个班次最终只发放一份可执行路线凭据。
        </p>
      </div>
      <div class="page-actions">
        <RouterLink class="btn" to="/handover" data-testid="goto-handover">返回交接列表</RouterLink>
        <RouterLink class="btn" to="/dispatch" data-testid="goto-dispatch">批量改派调度台</RouterLink>
      </div>
    </header>

    <div class="dp-switch" data-testid="successor-switch">
      <RouterLink
        v-for="item in successorShifts"
        :key="item.id"
        class="btn"
        :class="{ active: shiftId === item.id }"
        :to="`/successor/${item.id}`"
        :data-testid="`successor-tab-${item.id}`"
      >
        {{ item.name }}接替页
      </RouterLink>
    </div>

    <div v-if="!shift" class="dp-banner block" data-testid="successor-invalid">
      没有这个班次的接替页。<RouterLink class="dp-link-btn" to="/handover">回到交接列表</RouterLink>
    </div>

    <template v-else>
      <div v-if="batchArrivedWhileOpen" class="dp-banner warn" data-testid="batch-arrived-banner">
        本页打开期间，排班员更正了风力并提交了新的批量改派批次（{{ latestBatch?.code }}，{{ latestBatch?.windText }}）。
        页面已刷新为最新安排：旧的接收内容不再有效，请先到<span class="dp-badge blue">交接列表页</span>发出接收请求，
        再回到本页第 3 步确认新线路。
      </div>

      <div v-if="notice" class="dp-banner" :class="noticeOk ? 'ok' : 'block'" data-testid="successor-notice">{{ notice }}</div>

      <article class="dp-card" style="margin-bottom: 14px" data-testid="successor-shift-info">
        <dl class="dp-kv">
          <dt>班次</dt>
          <dd><strong data-testid="successor-shift-name">{{ shift.name }}</strong>（{{ shift.code }}）</dd>
          <dt>接替人</dt>
          <dd data-testid="successor-holder">{{ shift.successor }}</dd>
          <dt>原定交接地点</dt>
          <dd>
            <span class="dp-badge blue" data-testid="successor-handover">{{ shift.scheduledHandover }}</span>
            <span class="dp-muted"> —— 批量改派只换步行绕行路线，不更换接班地点</span>
          </dd>
          <dt>当前状态</dt>
          <dd><span class="dp-badge" :class="phaseBadge(shift.phase)" data-testid="successor-phase">{{ shift.phase }}</span></dd>
          <dt>最新批次</dt>
          <dd v-if="latestBatch">{{ latestBatch.code }} · 依据 {{ latestBatch.windText }}（{{ latestBatch.createdAt }}）</dd>
          <dd v-else class="dp-muted">排班员尚未提交批量改派</dd>
        </dl>
      </article>

      <!-- 步骤指引：明确在哪一步确认新线路 -->
      <ol class="dp-steps" data-testid="confirm-steps">
        <li :class="{ done: !!latestBatch }">
          <span class="dp-step-dot">1</span>
          <div>
            查看排班员更正后的现场风力与批量改派批次：
            <strong>{{ latestBatch ? `${latestBatch.windText} / ${latestBatch.code}` : '尚未提交' }}</strong>。
          </div>
        </li>
        <li :class="{ done: !!currentRequest, active: !!latestBatch && !credential }">
          <span class="dp-step-dot">2</span>
          <div>
            到<span class="dp-badge blue">交接列表页</span>找到「{{ shift.name }}」，点击
            <strong>「发出接收请求」</strong>。
            当前请求：
            <span data-testid="current-request-code">{{ currentRequest?.code ?? '未发出' }}</span>
            <button
              v-if="latestBatch && !currentRequest"
              type="button"
              class="dp-link-btn"
              data-testid="send-request-inline"
              @click="sendRequestInline"
            >
              （或在本页补发接收请求）
            </button>
          </div>
        </li>
        <li :class="{ active: !!latestBatch && !credential, done: !!credential }">
          <span class="dp-step-dot">3</span>
          <div>
            <strong>在本页下方「确认新线路」区域：</strong>勾选一条到达
            <strong>{{ shift.scheduledHandover }}</strong> 的合格候选绕线，点击
            <strong data-testid="step3-confirm-label">「确认新线路并领取唯一接班凭据」</strong>按钮。
            系统不会发放继续走原受影响路段的凭据。
          </div>
        </li>
        <li :class="{ done: !!credential }">
          <span class="dp-step-dot">4</span>
          <div>
            领取唯一接班凭据后，到<span class="dp-badge green">步行路线页</span>（或本页凭据卡片入口）
            凭凭据编号查询本班<strong>下一次集合途经的地点</strong>，并在交接记录中回查。
          </div>
        </li>
      </ol>

      <!-- 已领取凭据：只展示一份可执行路线 -->
      <article v-if="credential" class="dp-card" data-testid="credential-ticket-card">
        <h3>本班已领取的可执行路线凭据（唯一一份）</h3>
        <div class="dp-ticket" data-testid="credential-ticket">
          <div class="dp-kv">
            <dt>接班凭据编号</dt>
            <dd><span class="dp-ticket-code" data-testid="credential-code">{{ credential.code }}</span></dd>
            <dt>持据接替人</dt>
            <dd>{{ credential.holder }}</dd>
            <dt>实际接收路线</dt>
            <dd><strong data-testid="credential-route-name">{{ credential.routeName }}</strong>（{{ credential.routeCode }}）</dd>
            <dt>接班交接地点</dt>
            <dd><span class="dp-badge blue" data-testid="credential-handover">{{ credential.handoverLocation }}</span></dd>
            <dt>发放依据</dt>
            <dd>{{ credential.windText }} · 批次 {{ batchCodeOf(credential.batchId) }}</dd>
            <dt>发放时间</dt>
            <dd>{{ credential.issuedAt }}</dd>
          </div>
          <div class="dp-assembly-box" data-testid="ticket-next-assembly">
            下一次集合途经地点：<strong>{{ lookup?.nextAssembly.name ?? '—' }}</strong>
          </div>
          <div class="page-actions" style="margin-top: 10px">
            <RouterLink
              class="btn primary"
              :to="`/route-credential?credential=${credential.code}`"
              data-testid="goto-route-lookup"
            >
              到步行路线页凭凭据查线
            </RouterLink>
            <RouterLink class="btn" to="/handover" data-testid="goto-records">查看交接记录</RouterLink>
          </div>
          <p class="dp-muted" style="margin-bottom: 0">
            每个班次只发放这一份可执行路线；重复确认不会产生第二份凭据。
          </p>
        </div>
      </article>

      <template v-else>
        <!-- 原受影响路线：明确不可领取 -->
        <article class="dp-card" style="margin-bottom: 14px" data-testid="original-route-card">
          <h3>原定路线（已被改派替换）</h3>
          <div class="dp-banner block" data-testid="original-route-blocked">
            「{{ originalRoute?.name }}」途经受风影响路段
            「{{ assignment?.affectedSegmentNames.join('、') || '风口路段' }}」。
            改派提交后，<strong>不能领取继续走这条原受影响路段的凭据</strong>；请在第 3 步确认下方新线路。
          </div>
          <dl class="dp-kv">
            <dt>路线编号</dt><dd>{{ originalRoute?.code }}</dd>
            <dt>走向</dt><dd>{{ originalRoute?.origin }} → {{ originalRoute?.destination }}</dd>
            <dt>原定交接</dt><dd>{{ shift.scheduledHandover }}</dd>
          </dl>
        </article>

        <!-- 第 3 步：候选新线路确认 -->
        <article class="dp-card" data-testid="confirm-route-card">
          <h3>第 3 步：确认新线路（候选均按最新气象与交接地点核定）</h3>

          <div v-if="!latestBatch" class="dp-banner info" data-testid="no-batch-hint">
            排班员还没有提交批量改派。请先到
            <RouterLink class="dp-link-btn" to="/dispatch">批量改派入口</RouterLink>
            更正风力并提交；提交后本页会出现可确认的候选绕线。
          </div>

          <template v-else>
            <p class="dp-muted">
              以下候选中，只有<strong>当前风力下安全</strong>且<strong>交接地点仍为「{{ shift.scheduledHandover }}」</strong>的路线可以确认。
              通向西门的候选虽然路段未受风影响，但会更换接班地点，已被排除。
            </p>

            <div class="dp-grid" style="grid-template-columns: repeat(auto-fit, minmax(280px, 1fr))">
              <div
                v-for="route in eligibleRoutes"
                :key="route.id"
                class="dp-candidate"
                :class="{ selected: selectedRouteId === route.id }"
                :data-testid="`candidate-${route.id}`"
                @click="selectedRouteId = route.id"
              >
                <h4>
                  <input
                    type="radio"
                    name="new-route"
                    :value="route.id"
                    :checked="selectedRouteId === route.id"
                    :data-testid="`select-route-${route.id}`"
                    @click.stop="selectedRouteId = route.id"
                    @change="selectedRouteId = route.id"
                  />
                  {{ route.name }}
                  <span v-if="assignment?.recommendedRouteId === route.id" class="dp-badge green">批次推荐</span>
                </h4>
                <div>
                  <span class="dp-badge green" data-testid="candidate-reach-gate">到达原定交接地点：{{ route.handoverLocation }}</span>
                  <span v-if="takenByOtherShift(route.id)" class="dp-badge amber" style="margin-left: 6px" :data-testid="`route-taken-${route.id}`">
                    {{ takenByOtherShift(route.id) }}
                  </span>
                </div>
                <p class="dp-muted" style="margin: 0">{{ route.note }}</p>
                <ul class="dp-stop-list">
                  <li v-for="stop in route.stops" :key="stop.order">
                    <span class="dp-stop-kind" :class="`kind-${stop.kind}`">{{ stop.kind }}</span>
                    <span>{{ stop.order }}. {{ stop.name }}</span>
                  </li>
                </ul>
              </div>
            </div>

            <div v-if="rejectedRoutes.length" style="margin-top: 14px" data-testid="rejected-candidates">
              <h4 style="margin: 0 0 8px; font-size: 14px; color: #9b1c14">不可确认的候选（含交接地点不符 / 风力受影响）</h4>
              <div v-for="rejected in rejectedRoutes" :key="rejected.routeId" class="dp-banner block" :data-testid="`rejected-route-${rejected.routeId}`" style="margin-bottom: 8px">
                <strong>{{ rejected.routeName }}</strong>：{{ rejected.reason }}
              </div>
            </div>

            <div class="page-actions" style="margin-top: 16px; align-items: center">
              <button
                class="btn primary"
                type="button"
                data-testid="confirm-new-route"
                :disabled="!selectedRouteId || confirming"
                @click="handleConfirm"
              >
                {{ confirming ? '确认中…' : `确认新线路并领取唯一接班凭据${selectedRouteName ? `：${selectedRouteName}` : ''}` }}
              </button>
              <span class="dp-muted" data-testid="confirm-hint">确认后即生成本班唯一一份可执行路线凭据</span>
            </div>
          </template>
        </article>
      </template>
    </template>
  </section>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'

import { dispatchApi } from '@/api/dispatch-service'
import { lookupByCredential } from '@/domain/dispatch'

const route = useRoute()
const state = dispatchApi.state

const successorShifts = state.shifts.filter((item) => item.id === 'noon' || item.id === 'evening')
const shiftId = computed(() => String(route.params.shiftId ?? 'noon'))
const shift = computed(() => state.shifts.find((item) => item.id === shiftId.value))

const latestBatch = computed(() => state.batches[state.batches.length - 1])
const mountedBatchId = ref(latestBatch.value?.id ?? null)
const batchArrivedWhileOpen = computed(() => Boolean(latestBatch.value && latestBatch.value.id !== mountedBatchId.value))

const assignment = computed(() => latestBatch.value?.assignments[shiftId.value])
const originalRoute = computed(() => state.routes.find((item) => item.id === shift.value?.originalRouteId))

const eligibleRoutes = computed(() =>
  (assignment.value?.eligibleRouteIds ?? [])
    .map((id) => state.routes.find((item) => item.id === id))
    .filter((item): item is NonNullable<typeof item> => Boolean(item)),
)
const rejectedRoutes = computed(() => assignment.value?.rejected ?? [])

const credential = computed(() => state.credentials.find((item) => item.shiftId === shiftId.value))
const currentRequest = computed(() => {
  const batch = latestBatch.value
  if (!batch) return undefined
  return state.requests.find((item) => item.shiftId === shiftId.value && item.batchId === batch.id)
})
const lookup = computed(() => {
  if (!credential.value) return null
  const result = lookupByCredential(state, credential.value.code)
  return result.ok ? result : null
})

const selectedRouteId = ref(latestBatch.value?.assignments[shiftId.value]?.recommendedRouteId ?? '')
const confirming = ref(false)
const notice = ref('')
const noticeOk = ref(true)

const selectedRouteName = computed(() => state.routes.find((item) => item.id === selectedRouteId.value)?.name ?? '')

function phaseBadge(phase: string): string {
  if (phase === '已接收') return 'green'
  if (phase === '待确认新线路') return 'amber'
  return 'blue'
}

function batchCodeOf(batchId: string): string {
  return state.batches.find((batch) => batch.id === batchId)?.code ?? batchId
}

function takenByOtherShift(routeId: string): string {
  const other = state.credentials.find((item) => item.routeId === routeId && item.shiftId !== shiftId.value)
  return other ? `${other.shiftName}已先领取此线路安排（${other.code}）` : ''
}

function showNotice(ok: boolean, message: string) {
  noticeOk.value = ok
  notice.value = message
}

function sendRequestInline() {
  const result = dispatchApi.sendReceiveRequest(shiftId.value, '接替页')
  showNotice(result.ok, result.message)
}

function handleConfirm() {
  if (!selectedRouteId.value) {
    showNotice(false, '请先勾选一条候选新线路')
    return
  }
  confirming.value = true
  try {
    const result = dispatchApi.confirmNewRoute(shiftId.value, selectedRouteId.value)
    showNotice(result.ok, result.message)
    if (result.ok) {
      selectedRouteId.value = ''
    }
  } finally {
    confirming.value = false
  }
}
</script>
