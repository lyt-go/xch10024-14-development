<template>
  <section class="dp-card" data-testid="dispatch-entry-bar" :data-context="context" style="margin: 0 0 14px; background: #f3f8f4">
    <div style="display: flex; flex-wrap: wrap; gap: 12px; align-items: center; justify-content: space-between">
      <div>
        <h3 style="margin: 0 0 4px">突发大风 · 班次路线批量改派</h3>
        <p class="dp-muted" style="margin: 0">
          按现场气象和步行路线，把尚未出发又受影响的午班、晚班成批改到安全绕行路线；
          早班实际路线保留，未受风影响的线路正常。
        </p>
      </div>
      <div class="page-actions" style="margin: 0">
        <RouterLink class="btn primary" to="/dispatch" data-testid="entry-open-dispatch">
          按现场气象和步行路线批量改派
        </RouterLink>
        <RouterLink class="btn" to="/handover" data-testid="entry-open-handover">交接列表</RouterLink>
        <RouterLink class="btn" to="/successor/noon" data-testid="entry-open-successor">午班接替页</RouterLink>
        <RouterLink class="btn" to="/route-credential" data-testid="entry-open-credential">凭据查路线</RouterLink>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
defineProps<{ context: 'shift' | 'weather' }>()
</script>
