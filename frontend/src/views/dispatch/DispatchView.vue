<template>
  <section class="page" data-page="dispatch" data-testid="dispatch-page">
    <header class="page-head">
      <div>
        <h2>大风班次 · 批量改派调度台</h2>
        <p class="page-desc">
          按<span class="dp-badge amber">现场气象</span>与<span class="dp-badge green">步行路线</span>，
          把「尚未出发又受影响」的待发班次成批改到安全绕行路线，并把新的路线安排交给每个班次的接替人。
          早班已出发，实际路线保留；未受风影响的线路仍正常。
        </p>
      </div>
      <div class="page-actions">
        <RouterLink class="btn" to="/handover" data-testid="goto-handover">交接列表页</RouterLink>
        <RouterLink class="btn" to="/route-credential" data-testid="goto-route-credential">凭据查路线</RouterLink>
        <button class="btn ghost" type="button" data-testid="reset-dispatch" @click="handleReset">
          {{ resetArmed ? '再点一次确认重置剧本' : '重置演示场景' }}
        </button>
      </div>
    </header>

    <div v-if="message" class="dp-banner" :class="messageOk ? 'ok' : 'block'" data-testid="dispatch-message">
      {{ message }}
    </div>

    <div class="dp-grid">
      <!-- 第 1 步：更正风力 -->
      <article class="dp-card" data-testid="weather-correction-card">
        <h3><span class="dp-step-no">1</span>更正现场风力</h3>
        <p class="dp-muted">
          最新气象记录：<strong>{{ current.windText }}</strong>（{{ current.observedAt }}，{{ current.cloud }}）。
          排班员根据现场情况更正风力后，改派范围按最新风力重新判定。
        </p>
        <div class="dp-chips" data-testid="wind-quick-picks">
          <button
            v-for="level in [5, 6, 7, 8]"
            :key="level"
            type="button"
            class="dp-chip"
            :class="{ active: Number(windInput) === level }"
            :data-testid="`wind-chip-${level}`"
            @click="windInput = String(level)"
          >
            {{ windLabel(level) }}
          </button>
          <button type="button" class="dp-chip" data-testid="correct-wind-8" @click="quickCorrect(8)">
            一键更正为 8级（大风）
          </button>
        </div>
        <form class="dp-form-row" @submit.prevent="saveCorrection">
          <label class="dp-field">
            <span>风力等级（级）</span>
            <input v-model="windInput" data-testid="wind-level-input" inputmode="numeric" placeholder="如 8" style="width: 110px" />
          </label>
          <label class="dp-field" style="flex: 1; min-width: 180px">
            <span>云量记录（可选）</span>
            <input v-model="cloudInput" data-testid="cloud-input" placeholder="如：乌云密布" />
          </label>
          <label class="dp-field" style="flex: 1; min-width: 200px">
            <span>更正说明（可选）</span>
            <input v-model="noteInput" data-testid="wind-note-input" placeholder="如：风口阵风达8级，路段封闭" />
          </label>
          <button class="btn primary" type="submit" data-testid="save-wind-correction">保存风力更正</button>
        </form>
        <p v-if="windError" class="dp-error" data-testid="wind-error">{{ windError }}</p>
      </article>

      <!-- 第 2 步：范围预览 -->
      <article class="dp-card" data-testid="batch-preview-card">
        <h3><span class="dp-step-no">2</span>按气象与路线预览改派范围</h3>
        <p class="dp-muted">判定口径：风力达到路段阈值即受影响；改派范围只含<strong>尚未出发且原定路线受影响</strong>的班次。</p>
        <div data-testid="batch-preview">
          <p style="margin: 6px 0">
            当前判定风力：<span class="dp-badge" :class="preview.weather.windLevel >= 6 ? 'red' : 'amber'">{{ preview.weather.windText }}</span>
            <span class="dp-badge gray" style="margin-left: 6px">{{ preview.weather.kind }}记录 {{ preview.weather.id }}</span>
          </p>
          <p style="margin: 10px 0 4px; font-size: 13px; font-weight: 700; color: #163e32">纳入批量改派（{{ preview.scopeShiftIds.length }}）</p>
          <div v-if="preview.scopeShiftIds.length" class="dp-chips" style="margin: 4px 0">
            <span v-for="id in preview.scopeShiftIds" :key="id" class="dp-badge green" :data-testid="`scope-shift-${id}`">
              {{ shiftName(id) }} · 原定 {{ assignment(id)?.originalRouteName }}（{{ assignment(id)?.affectedSegmentNames.join('、') }}）
            </span>
          </div>
          <p v-else class="dp-muted">当前风力下没有受影响的待发班次；请先把风力更正到能触发路段风险的等级（风口路段阈值 6 级）。</p>

          <p style="margin: 12px 0 4px; font-size: 13px; font-weight: 700; color: #163e32">不改派 / 排除（{{ preview.exclusions.length }}）</p>
          <ul class="dp-stop-list" data-testid="exclusion-list">
            <li v-for="item in preview.exclusions" :key="item.shiftId" :data-testid="`exclusion-${item.shiftId}`">
              <span class="dp-badge gray">{{ item.name }}</span>
              <span class="dp-muted">{{ item.reason }}</span>
            </li>
          </ul>
        </div>
      </article>

      <!-- 第 3 步：提交 -->
      <article class="dp-card" data-testid="batch-submit-card">
        <h3><span class="dp-step-no">3</span>提交批量改派，交给接替人</h3>
        <p class="dp-muted">
          提交后为每个纳入班次生成合格候选新线路（自动排除交接地点不一致的候选），
          各班接替人即可在<span class="dp-badge blue">交接列表页</span>发出接收请求，并在<span class="dp-badge blue">接替页</span>确认新线路。
        </p>
        <button class="btn primary" type="button" data-testid="submit-batch" :disabled="submitting" @click="handleSubmit">
          {{ submitting ? '提交中…' : '提交批量改派' }}
        </button>
        <RouterLink v-if="lastBatch" class="btn" style="margin-left: 8px" to="/handover" data-testid="after-submit-goto-handover">
          去交接列表通知接替人
        </RouterLink>
        <div v-if="lastBatch" style="margin-top: 12px" data-testid="last-batch">
          <dl class="dp-kv">
            <dt>最新批次</dt><dd><strong>{{ lastBatch.code }}</strong>（{{ lastBatch.createdAt }}）</dd>
            <dt>依据气象</dt><dd>{{ lastBatch.windText }} · {{ lastBatch.weatherId }}{{ lastBatch.corrected ? '（含风力更正）' : '' }}</dd>
            <dt>改派班次</dt><dd>{{ lastBatch.scopeShiftIds.map(shiftName).join('、') }}</dd>
            <dt>批次状态</dt><dd><span class="dp-badge green">已提交 · 等待接替人接收</span></dd>
          </dl>
        </div>
      </article>
    </div>

    <div class="dp-grid" style="margin-top: 14px">
      <article class="dp-card">
        <h3>各班候选新线路核定结果</h3>
        <div v-for="id in preview.scopeShiftIds" :key="id" style="margin-bottom: 14px" :data-testid="`plan-assignment-${id}`">
          <h4 style="margin: 0 0 6px; font-size: 14px; color: #163e32">
            {{ shiftName(id) }} · 原定交接地点「{{ assignment(id)?.scheduledHandover }}」保持不变
          </h4>
          <div class="dp-table-wrap">
            <table class="dp-table" style="min-width: 560px">
              <thead>
                <tr><th>候选路线</th><th>交接地点</th><th>当前风力判定</th><th>是否可改派</th></tr>
              </thead>
              <tbody>
                <tr v-for="route in candidateRows(id)" :key="route.id" :data-testid="`plan-candidate-${route.id}`">
                  <td>{{ route.name }}<br /><span class="dp-muted">{{ route.code }} · {{ route.lengthKm }}km</span></td>
                  <td>{{ route.handoverLocation }}</td>
                  <td>{{ routeSafety(route.id) }}</td>
                  <td>
                    <span v-if="assignment(id)?.eligibleRouteIds.includes(route.id)" class="dp-badge green">合格 · 可确认</span>
                    <span v-else class="dp-badge red">排除</span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <p v-for="rejected in assignment(id)?.rejected ?? []" :key="rejected.routeId" class="dp-error" style="margin: 6px 0 0" :data-testid="`plan-reject-${rejected.routeId}`">
            排除「{{ rejected.routeName }}」：{{ rejected.reason }}
          </p>
        </div>
        <p v-if="!preview.scopeShiftIds.length" class="dp-muted">提交改派后，这里会列出每个班次的候选核定结果。</p>
      </article>

      <article class="dp-card">
        <h3>操作流水</h3>
        <ul class="dp-timeline" data-testid="dispatch-events">
          <li v-for="event in [...state.events].reverse()" :key="event.id" :data-testid="`event-${event.id}`">
            <div><strong>{{ event.action }}</strong> · {{ event.actor }}</div>
            <div class="dp-timeline-at">{{ event.at }}</div>
            <div class="dp-muted">{{ event.detail }}</div>
          </li>
        </ul>
      </article>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'

import { dispatchApi } from '@/api/dispatch-service'
import { parseWindLevel, windLevelText } from '@/domain/dispatch'
import type { RouteDef } from '@/domain/dispatch'

const state = dispatchApi.state
const windInput = ref(String(dispatchApi.currentWeather.windLevel))
const cloudInput = ref('')
const noteInput = ref('')
const windError = ref('')
const message = ref('')
const messageOk = ref(true)
const submitting = ref(false)
const resetArmed = ref(false)
let resetTimer: ReturnType<typeof setTimeout> | undefined

const current = computed(() => [...state.weather].sort((a, b) => b.seq - a.seq)[0])
const preview = computed(() => dispatchApi.preview())
const lastBatch = computed(() => state.batches[state.batches.length - 1])

function windLabel(level: number) {
  return windLevelText(level)
}

function shiftName(shiftId: string): string {
  return state.shifts.find((shift) => shift.id === shiftId)?.name ?? shiftId
}

function assignment(shiftId: string) {
  return preview.value.assignments[shiftId]
}

function candidateRows(shiftId: string): RouteDef[] {
  const ids = new Set([
    ...(assignment(shiftId)?.eligibleRouteIds ?? []),
    ...(assignment(shiftId)?.rejected.map((item) => item.routeId) ?? []),
  ])
  return state.routes.filter((route) => ids.has(route.id))
}

function routeSafety(routeId: string): string {
  const route = state.routes.find((item) => item.id === routeId)
  if (!route) return '—'
  const hit = route.segmentIds
    .map((segId) => state.segments.find((seg) => seg.id === segId))
    .filter((seg): seg is NonNullable<typeof seg> => Boolean(seg))
    .find((seg) => current.value.windLevel >= seg.exposureWind)
  return hit ? `受影响（${hit.name}）` : '安全'
}

function saveCorrection() {
  windError.value = ''
  message.value = ''
  const level = parseWindLevel(windInput.value)
  if (!Number.isFinite(level) || level < 0 || level > 12) {
    windError.value = '请填写 0–12 之间的风力等级（如 8 或 8级）'
    return
  }
  const result = dispatchApi.correctWind({
    windLevel: level,
    cloud: cloudInput.value.trim() || undefined,
    note: noteInput.value.trim() || undefined,
    correctedBy: '排班员',
  })
  messageOk.value = result.ok
  message.value = result.message
  if (result.ok) {
    windInput.value = String(level)
    cloudInput.value = ''
    noteInput.value = ''
  }
}

function quickCorrect(level: number) {
  windInput.value = String(level)
  const result = dispatchApi.correctWind({
    windLevel: level,
    windText: windLevelText(level),
    correctedBy: '排班员',
    note: `排班员现场更正风力为${windLevelText(level)}：风口路段阵风超限，待发班次需批量改派。`,
  })
  messageOk.value = result.ok
  message.value = result.message
}

function handleSubmit() {
  submitting.value = true
  message.value = ''
  try {
    const result = dispatchApi.submitBatch('排班员')
    messageOk.value = result.ok
    message.value = result.message
  } finally {
    submitting.value = false
  }
}

function handleReset() {
  if (!resetArmed.value) {
    resetArmed.value = true
    resetTimer = setTimeout(() => (resetArmed.value = false), 4000)
    return
  }
  if (resetTimer) clearTimeout(resetTimer)
  dispatchApi.reset()
  resetArmed.value = false
  windInput.value = String(dispatchApi.currentWeather.windLevel)
  message.value = '演示场景已重置为初始状态'
  messageOk.value = true
}
</script>
