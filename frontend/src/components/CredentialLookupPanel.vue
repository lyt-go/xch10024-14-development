<template>
  <section class="dp-card" data-testid="credential-lookup-panel">
    <h3>接班凭据查线（步行路线）</h3>
    <p class="dp-muted">
      输入班次实际领到的<span class="dp-badge green">接班凭据编号</span>，即可按凭据关联的实际接收路线，
      查到这一班下一次集合途经的地点。午班、晚班凭据各自独立，可分别回查。
    </p>

    <form class="dp-form-row" @submit.prevent="runLookup">
      <label class="dp-field" style="flex: 1; min-width: 220px">
        <span>接班凭据编号</span>
        <input
          v-model="code"
          data-testid="credential-code-input"
          placeholder="例如 CRED-NOON-001"
          autocomplete="off"
          @input="lookup = null"
        />
      </label>
      <button class="btn primary" type="submit" data-testid="lookup-credential">查询路线与集合点</button>
    </form>

    <div v-if="credentials.length" class="dp-chips" style="margin-top: 10px">
      <span class="dp-muted" style="align-self: center">已发放凭据：</span>
      <button
        v-for="credential in credentials"
        :key="credential.code"
        type="button"
        class="dp-chip"
        :data-testid="`credential-chip-${credential.code}`"
        @click="fillAndLookup(credential.code)"
      >
        {{ credential.shiftName }} · {{ credential.code }}
      </button>
    </div>

    <p v-if="errorMessage" class="dp-error" data-testid="lookup-error">{{ errorMessage }}</p>

    <div v-if="lookup" class="dp-lookup-result" data-testid="lookup-result">
      <div class="dp-ticket" style="margin-top: 12px">
        <div class="dp-kv">
          <dt>接班凭据</dt>
          <dd><span class="dp-ticket-code" data-testid="result-credential-code">{{ lookup.credential.code }}</span></dd>
          <dt>班次 / 接替人</dt>
          <dd>{{ lookup.credential.shiftName }} · {{ lookup.credential.holder }}</dd>
          <dt>实际接收路线</dt>
          <dd>
            <strong data-testid="result-route-name">{{ lookup.route.name }}</strong>
            （{{ lookup.route.code }}，{{ lookup.route.lengthKm }} 公里）
          </dd>
          <dt>实际接班地点</dt>
          <dd><span class="dp-badge blue" data-testid="result-handover">{{ lookup.credential.handoverLocation }}</span>（与原定交接地点一致）</dd>
          <dt>改派气象</dt>
          <dd>{{ lookup.credential.windText }}</dd>
          <dt>发放时间</dt>
          <dd>{{ lookup.credential.issuedAt }}</dd>
        </div>

        <div class="dp-assembly-box" data-testid="next-assembly">
          这一班下一次集合途经的地点：
          <strong data-testid="next-assembly-name">{{ lookup.nextAssembly.name }}</strong>
          <span class="dp-muted">（{{ lookup.route.name }}第 {{ lookup.nextAssembly.order }} 站 · {{ lookup.nextAssembly.kind }}站）</span>
        </div>

        <ul class="dp-stop-list" data-testid="result-stop-list">
          <li v-for="stop in lookup.route.stops" :key="stop.order">
            <span class="dp-stop-kind" :class="`kind-${stop.kind}`">{{ stop.kind }}</span>
            <span><strong>{{ stop.order }}. {{ stop.name }}</strong><span v-if="stop.note" class="dp-muted"> — {{ stop.note }}</span></span>
          </li>
        </ul>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'

import { dispatchApi } from '@/api/dispatch-service'
import type { CredentialLookup } from '@/domain/dispatch'

const props = defineProps<{ initialCode?: string }>()

const code = ref(props.initialCode ?? '')
const lookup = ref<CredentialLookup | null>(null)
const errorMessage = ref('')

const credentials = computed(() => dispatchApi.state.credentials)

function runLookup() {
  errorMessage.value = ''
  const result = dispatchApi.lookup(code.value)
  if (result.ok) {
    lookup.value = result
  } else {
    lookup.value = null
    errorMessage.value = result.message
  }
}

function fillAndLookup(nextCode: string) {
  code.value = nextCode
  runLookup()
}

watch(
  () => props.initialCode,
  (value) => {
    if (value) {
      code.value = value
      runLookup()
    }
  },
)

if (props.initialCode) {
  runLookup()
}

defineExpose({ runLookup })
</script>
