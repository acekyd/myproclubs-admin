<script setup lang="ts">
import { sections, views, human, summary, type Entry, type Scope, type View } from '~/utils/competitions'

definePageMeta({ layout: 'admin', middleware: ['admin-auth'] })
useHead({ title: 'Tournaments' })
const { adminFetch } = useAdminApi()
const route = useRoute()
const router = useRouter()
const value = (key: string) => String(route.query[key] || '')
const view = computed<View>(() => Object.hasOwn(views, value('view')) ? value('view') as View : 'tournaments')
const section = computed(() => sections.find(s => s.views.some(v => v === view.value)) || sections[0])
const config = computed(() => views[view.value])
const scope = computed(() => {
  const query: Record<string, string> = {}
  if (value('tournament')) query.tournament = value('tournament')
  if (value('season')) query.season = value('season')
  return query
})
const related = computed(() => ['club', 'user', 'match', 'player'].filter(key => value(key)))
type Results = { data: Entry[], total: number, current_page: number, last_page: number }
const context = ref<Scope | null>(null)
const result = ref<Results | null>(null)
const selected = ref<Entry>()
const loading = ref(true)
const failed = ref(false)
const scopeFailed = ref(false)
const search = ref('')
let timer: ReturnType<typeof setTimeout>
let listRequest: AbortController | undefined
let scopeRequest: AbortController | undefined

async function overview() {
  scopeRequest?.abort()
  const controller = scopeRequest = new AbortController()
  scopeFailed.value = false
  context.value = null
  try {
    const res = await adminFetch<Scope>('admin/competitions/overview', { query: scope.value, signal: controller.signal })
    if (!controller.signal.aborted) context.value = res.data
  } catch {
    if (!controller.signal.aborted) scopeFailed.value = true
  }
}
async function load() {
  clearTimeout(timer)
  selected.value = undefined
  search.value = value('q')
  listRequest?.abort()
  const controller = listRequest = new AbortController()
  loading.value = true
  failed.value = false
  try {
    const res = await adminFetch<Results>('admin/competitions', { query: { ...route.query, view: view.value }, signal: controller.signal })
    if (!controller.signal.aborted) result.value = res.data
  } catch {
    if (!controller.signal.aborted) failed.value = true
  } finally {
    if (!controller.signal.aborted) loading.value = false
  }
}
function refresh() {
  overview()
  load()
}
onMounted(refresh)
watch(() => [value('tournament'), value('season')].join('/'), overview)
watch(() => route.fullPath, load)
onBeforeUnmount(() => {
  clearTimeout(timer)
  listRequest?.abort()
  scopeRequest?.abort()
})
function update(changes: Record<string, string | undefined>, replace = false) {
  const query = { ...route.query, page: undefined, ...changes }
  if (replace) router.replace({ query })
  else router.push({ query })
}
function find() {
  clearTimeout(timer)
  timer = setTimeout(() => update({ q: search.value.trim() || undefined }, true), 300)
}
function tab(target: View) {
  return { path: '/tournaments', query: { ...scope.value, view: target, season: ['organisers', 'tournaments'].includes(target) ? undefined : scope.value.season } }
}
const rows = computed(() => result.value?.data.map(row => ({ row, cells: summary(view.value, row) })))
const hints = computed<Record<string, string>>(() => ({
  missing: `No result ${context.value?.missingHours ?? 24} hours after kick-off. Excludes concluded seasons, cancellations, postponements, forfeits and unassigned teams.`,
  unlinked: 'These roster entries have no linked MyProClubs account. External players can still appear in match stats.',
  empty: 'These tournaments have no club entries in any season.'
}))
</script>

<template>
  <div class="mx-auto max-w-[1440px] space-y-3 sm:space-y-5">
    <AdminPageHeader
      class="max-sm:hidden"
      title="Tournaments"
      description="Trace a competition from its first invitation to its final score."
    >
      <template #actions>
        <UButton
          color="neutral"
          variant="outline"
          icon="i-lucide-refresh-cw"
          aria-label="Refresh records"
          :loading="loading"
          @click="refresh"
        />
        <UButton
          to="/tournaments/new"
          icon="i-lucide-plus"
          label="New tournament"
        />
      </template>
    </AdminPageHeader>

    <div class="flex items-center justify-between gap-2 sm:hidden">
      <h2 class="text-xl font-semibold">
        Tournaments
      </h2>
      <UButton
        class="ml-auto"
        size="sm"
        color="neutral"
        variant="outline"
        aria-label="Refresh"
        icon="i-lucide-refresh-cw"
        :loading="loading"
        @click="refresh"
      />
      <UButton
        size="sm"
        to="/tournaments/new"
        icon="i-lucide-plus"
      >
        New
      </UButton>
    </div>
    <div
      v-if="scope.tournament"
      class="flex flex-wrap items-center gap-2 rounded-xl border border-ops-400/30 bg-ops-500/5 p-3 sm:p-4"
    >
      <div class="min-w-0 flex-1 basis-52">
        <NuxtLink
          to="/tournaments"
          class="text-xs text-ops-300 hover:underline"
        >← All tournaments</NuxtLink>
        <h3 class="truncate text-xl font-bold text-white">
          {{ context?.tournament?.name || 'Tournament #' + scope.tournament }}
        </h3>
        <p class="truncate text-sm text-graphite-300">
          {{ context?.tournament?.owner?.email }}
        </p>
      </div>
      <select
        v-if="!['organisers', 'tournaments'].includes(view)"
        class="control max-w-full max-sm:max-w-[48%]"
        aria-label="Season"
        :value="scope.season || ''"
        @change="update({ season: ($event.target as HTMLSelectElement).value || undefined })"
      >
        <option value="">
          All seasons
        </option>
        <option
          v-for="s in context?.seasons"
          :key="s.id"
          :value="s.id"
        >
          {{ s.name }} #{{ s.id }}
        </option>
      </select>
      <UButton
        :to="'/tournaments/' + scope.tournament"
        color="neutral"
        variant="outline"
        icon="i-lucide-settings-2"
      >
        <span class="hidden sm:inline">Manage & message</span><span class="sm:hidden">Manage</span>
      </UButton>
    </div>
    <CompetitionQueues
      :data="context"
      :query="scope"
      :failed="scopeFailed"
    />
    <p
      v-if="scopeFailed"
      class="text-sm text-ops-300"
    >
      Couldn’t load the overview. Check the tournament and season or refresh.
    </p>

    <section class="overflow-hidden rounded-xl border border-white/10 bg-graphite-950/85">
      <nav
        aria-label="Tournament records"
        class="grid grid-cols-2 border-b border-white/10 sm:grid-cols-4"
      >
        <NuxtLink
          v-for="group in sections"
          :key="group.title"
          :to="tab(group.views[0])"
          class="flex items-center justify-center gap-2 border-b-2 px-2 py-2.5 text-sm font-semibold sm:py-4 hover:bg-white/5"
          :class="group.title === section.title ? 'border-ops-400 bg-ops-500/8 text-ops-300' : 'border-transparent text-graphite-300'"
        >
          <UIcon
            :name="group.icon"
            class="size-4"
          /> {{ group.title }}
        </NuxtLink>
      </nav>
      <div class="space-y-2 p-3 sm:space-y-4 sm:p-5">
        <nav
          class="flex flex-wrap gap-1"
          aria-label="Record type"
        >
          <NuxtLink
            v-for="target in section.views"
            v-show="target !== 'notifications' || context?.notifications !== false"
            :key="target"
            :to="tab(target)"
            class="rounded-lg px-2 py-1.5 text-sm hover:bg-white/10 sm:px-3"
            :class="target === view ? 'bg-white/12 text-white' : 'text-graphite-300'"
            :aria-current="target === view ? 'page' : undefined"
          >{{ views[target][0] }}</NuxtLink>
        </nav>
        <div class="flex flex-wrap gap-2">
          <UInput
            v-model="search"
            class="min-w-0 flex-1 basis-full sm:basis-60"
            type="search"
            size="xl"
            icon="i-lucide-search"
            :maxlength="100"
            :aria-label="'Search ' + config[0]"
            :placeholder="config[1].replace(' or ', ', ') + ' or ID'"
            @update:model-value="find"
          />
          <select
            v-if="config[2].length"
            class="control"
            aria-label="Filter records"
            :value="value('filter')"
            @change="update({ filter: ($event.target as HTMLSelectElement).value || undefined })"
          >
            <option value="">
              All {{ config[0].toLowerCase() }}
            </option>
            <option
              v-for="f in config[2]"
              v-show="f !== 'failed' || context?.emailTracking !== false"
              :key="f"
              :value="f"
            >
              {{ human(f) }}
            </option>
          </select>
          <UButton
            color="neutral"
            variant="outline"
            icon="i-lucide-arrow-up-down"
            @click="update({ oldest: value('oldest') ? undefined : '1' })"
          >
            {{ value('oldest') ? 'Oldest first' : 'Newest first' }}
          </UButton>
        </div>
        <div
          v-if="related.length || value('filter') || value('q')"
          class="flex flex-wrap items-center gap-2 text-sm text-graphite-300"
        >
          <UButton
            v-for="key in related"
            :key="key"
            color="neutral"
            variant="subtle"
            trailing-icon="i-lucide-x"
            @click="update({ [key]: undefined })"
          >
            {{ human(key) }} #{{ value(key) }}
          </UButton>
          <span
            v-if="hints[value('filter')]"
            class="flex-1 basis-60"
          >{{ hints[value('filter')] }}</span>
          <NuxtLink
            :to="tab(view)"
            class="text-ops-300 hover:underline"
          >Clear filters</NuxtLink>
        </div>
      </div>
      <div
        v-if="loading"
        class="space-y-3 p-5"
        role="status"
        aria-label="Loading records"
      >
        <USkeleton
          v-for="i in 4"
          :key="i"
          class="h-14"
        />
      </div>
      <div
        v-else-if="failed || !rows?.length"
        class="space-y-3 py-14 text-center"
        role="status"
      >
        <UIcon
          :name="failed ? 'i-lucide-cloud-off' : 'i-lucide-search-x'"
          class="size-7 text-graphite-400"
        />
        <p>{{ failed ? 'Couldn’t load ' + config[0].toLowerCase() : 'No matching ' + config[0].toLowerCase() }}</p>
        <UButton
          v-if="failed"
          variant="soft"
          @click="refresh"
        >
          Try again
        </UButton>
        <UButton
          :to="{ path: '/tournaments', query: { view } }"
          variant="ghost"
        >
          Show all {{ config[0].toLowerCase() }}
        </UButton>
      </div>
      <template v-else-if="result">
        <div
          class="flex justify-between bg-white/4 px-5 py-2 font-mono text-xs text-graphite-300"
          aria-live="polite"
        >
          <span>{{ result.total.toLocaleString() }} {{ result.total === 1 ? 'record' : 'records' }}</span>
          <span>Page {{ result.current_page }} / {{ result.last_page }}</span>
        </div>
        <button
          v-for="{ row, cells } in rows"
          :key="row.tournament_id + '-' + row.id"
          class="record group"
          @click="selected = row"
        >
          <span class="min-w-0">
            <strong class="block truncate text-base text-white group-hover:text-ops-300">{{ cells[0] }}</strong>
            <span class="block truncate text-xs text-graphite-300">#{{ row.id }} · {{ cells[1] }}</span>
          </span>
          <span class="min-w-0 max-sm:col-start-1 max-sm:row-start-2">
            <span class="block truncate">{{ cells[2] }}</span>
            <span class="block truncate text-xs text-graphite-300">{{ cells[3] }}</span>
          </span>
          <span class="text-right font-mono text-xs text-graphite-200 max-sm:col-start-2 max-sm:row-start-2">
            {{ cells[4] }}
            <span
              v-if="row.matches != null"
              class="mt-1 block text-[11px] text-graphite-300"
            >
              {{ row.results }}/{{ row.matches }} results
              <progress
                v-if="row.matches"
                class="mt-1 block h-1 w-full accent-ops-400"
                aria-label="Results recorded"
                :max="row.matches"
                :value="row.results"
              />
            </span>
          </span>
          <span
            class="max-sm:col-start-2 max-sm:row-start-1 justify-self-end rounded-md bg-white/6 px-2 py-1 text-xs"
            :class="['Pending', 'Unlinked', 'Forfeited', 'Declined'].includes(String(cells[5])) ? 'text-ops-300' : 'text-graphite-100'"
          >{{ cells[5] }}</span>
          <UIcon
            name="i-lucide-chevron-right"
            class="size-4 text-graphite-400 group-hover:text-white max-sm:hidden"
          />
        </button>
        <div
          v-if="result.last_page > 1"
          class="flex justify-center p-4"
        >
          <UPagination
            :page="result.current_page"
            :total="result.total"
            :items-per-page="20"
            :sibling-count="0"
            :show-edges="false"
            @update:page="p => update({ page: String(p) })"
          />
        </div>
      </template>
    </section>
    <USlideover
      :open="!!selected"
      title="Record details"
      description="Read-only · All times in UTC"
      @update:open="open => { if (!open) selected = undefined }"
    >
      <template #body>
        <CompetitionDetails
          v-if="selected"
          :row="selected"
          :view="view"
          @click.capture="($event.target as Element).closest('a') && (selected = undefined)"
        />
      </template>
    </USlideover>
  </div>
</template>

<style scoped>
.control {
  background: var(--color-graphite-900);
  border: 1px solid var(--color-graphite-700);
  border-radius: 8px;
  padding: 8px 12px;
  font-size: 14px;
}
.record {
  display: grid;
  width: 100%;
  grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr) 8rem 6rem 1rem;
  align-items: center;
  gap: 12px;
  padding: 16px 20px;
  font-size: 14px;
  text-align: left;
  border-top: 1px solid rgb(255 255 255 / 7%);
  cursor: pointer;
}
.record:hover, .record:focus-visible { background: rgb(255 255 255 / 5%); }
.record:focus-visible { outline: 2px solid var(--color-ops-400); outline-offset: -2px; }
@media (max-width: 639px) {
  .record { grid-template-columns: minmax(0, 1fr) auto; gap: 6px; padding: 14px; }
}
</style>
