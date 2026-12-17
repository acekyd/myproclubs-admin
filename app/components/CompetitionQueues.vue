<script setup lang="ts">
import { queues, type Scope } from '~/utils/competitions'

defineProps<{ data?: Scope | null, query?: Record<string, string>, failed?: boolean }>()
</script>

<template>
  <div class="grid grid-cols-2 overflow-hidden rounded-xl border border-white/10 bg-graphite-900/80 lg:grid-cols-4">
    <NuxtLink
      v-for="item in queues"
      :key="item.key"
      :to="{ path: '/tournaments', query: { ...query, view: item.view, filter: item.filter, oldest: '1' } }"
      class="group flex items-center justify-between gap-1 px-3 py-2 sm:gap-2 sm:p-4 hover:bg-white/5 focus-visible:outline-offset-[-3px]"
    >
      <div class="max-sm:flex max-sm:items-center max-sm:gap-2">
        <div class="sm:mb-1 flex items-center gap-2">
          <UIcon
            :name="item.icon"
            class="size-4 text-ops-300 max-sm:hidden"
          />
          <span class="font-mono text-lg sm:text-xl text-white">{{ failed ? '—' : data?.counts[item.key]?.toLocaleString() ?? '…' }}</span>
        </div>
        <span class="text-xs sm:text-sm text-graphite-200">{{ item.name }}</span>
      </div>
      <UIcon
        name="i-lucide-chevron-right"
        class="max-sm:hidden size-4 shrink-0 text-graphite-400 group-hover:text-white"
      />
    </NuxtLink>
  </div>
</template>
