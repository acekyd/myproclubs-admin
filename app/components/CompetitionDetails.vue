<script setup lang="ts">
import { display, human, summary, views, type Entry, type View } from '~/utils/competitions'

const props = defineProps<{ row: Entry, view: View }>()
const description = computed(() => summary(props.view, props.row))
function link(view: View, extra: Record<string, unknown> = {}, global = false) {
  const { tournament_id, season_id } = props.row
  const query: Record<string, string> = { view }
  if (!global) {
    query.tournament = String(tournament_id)
    if (season_id && !['organisers', 'tournaments'].includes(view)) query.season = String(season_id)
  }
  for (const [k, v] of Object.entries(extra)) query[k] = String(v)
  return { path: '/tournaments', query }
}
const fields = computed(() => Object.entries(props.row).filter(([key, value]) => value != null && value !== '' && !['tournament', 'season', 'slug', 'reference_id', 'managers', 'matches', 'results', 'registration', 'change_summary'].includes(key)
  && !(key === 'id' && ['organisers', 'tournaments', 'seasons'].includes(props.view))
  && !(key === 'active_season_entries' && !props.row.season_id) && display(key, value)))
</script>

<template>
  <div class="space-y-6 text-sm">
    <div>
      <p class="mb-1 font-mono text-xs text-ops-300">
        {{ views[view][0] }} / #{{ row.id }}
      </p>
      <h3 class="wrap-anywhere text-2xl font-bold text-white">
        {{ description[0] }}
      </h3>
      <p class="wrap-anywhere text-graphite-300">
        {{ [description[1], description[5]].filter(Boolean).join(' · ') }}
      </p>
    </div>
    <div
      v-if="view === 'seasons'"
      class="rounded-lg bg-white/5 p-3"
    >
      <p class="font-semibold">
        Registration · {{ row.registration }}
      </p>
      <p class="mt-1 text-graphite-300">
        {{ row.clubs }} clubs{{ row.club_capacity ? ' / ' + row.club_capacity + ' places' : '' }} · {{ row.pending }} pending requests
      </p>
    </div>
    <div
      v-if="view === 'changes'"
      class="space-y-2 rounded-lg bg-white/5 p-3"
    >
      <p class="font-semibold">
        Match #{{ row.match_id }} · {{ row.email }}
      </p>
      <p
        v-if="row.previous_home_goals != null || row.new_home_goals != null"
        class="font-mono"
      >
        {{ row.previous_home_goals ?? '–' }} – {{ row.previous_away_goals ?? '–' }} → {{ row.new_home_goals ?? '–' }} – {{ row.new_away_goals ?? '–' }}
      </p>
      <p
        v-if="row.change_summary"
        class="whitespace-pre-line wrap-anywhere"
      >
        {{ row.change_summary }}
      </p>
    </div>
    <div
      v-if="view === 'requests' && row.season_id"
      class="rounded-lg bg-white/5 p-3"
    >
      <p class="font-semibold">
        {{ row.active_season_entries ? 'Club is active this season' : 'No active club entry this season' }}
      </p>
      <p class="mt-1 text-graphite-300">
        {{ row.decided_at ? 'Reviewed by ' + (row.decided_by || 'unknown user') : 'No decision timestamp recorded' }}
      </p>
    </div>
    <div class="space-y-3 rounded-xl border border-white/10 bg-white/3 p-4">
      <NuxtLink
        :to="link('seasons')"
        class="block wrap-anywhere font-semibold text-ops-300 hover:underline"
      >
        {{ row.tournament }} <UIcon name="i-lucide-arrow-up-right" />
      </NuxtLink>
      <p class="wrap-anywhere text-xs text-graphite-300">
        {{ [row.reference_id, row.slug, row.season].filter(Boolean).join(' · ') }}
      </p>
      <NuxtLink
        v-if="row.matches != null"
        :to="link('matches')"
        class="block rounded-lg bg-black/15 p-3 hover:bg-black/25"
      >
        <span class="flex items-center justify-between text-xs">
          <span>Results recorded</span>
          <span class="font-mono">{{ row.results }} / {{ row.matches }}</span>
        </span>
        <progress
          v-if="row.matches"
          class="mt-2 block h-1.5 w-full accent-ops-400"
          :max="row.matches"
          :value="row.results"
          aria-label="Results recorded"
        />
        <p
          v-else
          class="mt-1 text-xs text-graphite-300"
        >No matches created</p>
      </NuxtLink>
      <div class="flex flex-wrap gap-2">
        <UButton
          v-for="target in (['seasons', 'organisers', 'clubs', 'players', 'requests', 'matches'] as const)"
          :key="target"
          :to="link(target)"
          color="neutral"
          variant="subtle"
          size="sm"
        >
          {{ views[target][0] }}
        </UButton>
        <UButton
          :to="'/tournaments/' + row.tournament_id"
          size="sm"
          color="neutral"
          variant="outline"
          icon="i-lucide-settings-2"
        >
          Manage & message
        </UButton>
      </div>
    </div>
    <div
      v-if="row.user_id || row.club_id || row.decided_by_user_id || view === 'matches' || view === 'players' || view === 'invites' || view === 'emails'"
      class="flex flex-wrap gap-2"
    >
      <template v-if="row.user_id">
        <UButton
          :to="'/users/' + row.user_id"
          icon="i-lucide-user-round"
          variant="soft"
        >
          Account #{{ row.user_id }}
        </UButton>
        <UButton
          :to="link('organisers', { user: row.user_id }, true)"
          variant="soft"
        >
          Organising history
        </UButton>
        <UButton
          :to="link('players', { user: row.user_id }, true)"
          variant="soft"
        >
          Playing history
        </UButton>
      </template>
      <UButton
        v-if="row.decided_by_user_id"
        :to="'/users/' + row.decided_by_user_id"
        variant="soft"
      >
        Reviewer #{{ row.decided_by_user_id }}
      </UButton>
      <template v-if="row.club_id">
        <UButton
          :to="'/clubs/' + row.club_id"
          icon="i-lucide-shield"
          variant="soft"
        >
          Club #{{ row.club_id }}
        </UButton>
        <UButton
          :to="link('players', { club: row.club_id })"
          variant="soft"
        >
          Club roster
        </UButton>
        <UButton
          :to="link('matches', { club: row.club_id })"
          variant="soft"
        >
          Club matches
        </UButton>
        <UButton
          :to="link('requests', { club: row.club_id }, true)"
          variant="soft"
        >
          Request history
        </UButton>
      </template>
      <template v-if="view === 'matches'">
        <UButton
          v-if="row.home_id"
          :to="'/clubs/' + row.home_id"
          variant="soft"
        >
          Home club
        </UButton>
        <UButton
          v-if="row.away_id"
          :to="'/clubs/' + row.away_id"
          variant="soft"
        >
          Away club
        </UButton>
        <UButton
          :to="link('performances', { match: row.id })"
          variant="soft"
        >
          Match stats
        </UButton>
        <UButton
          :to="link('changes', { match: row.id })"
          variant="soft"
        >
          Match history
        </UButton>
      </template>
      <UButton
        v-if="view === 'players'"
        :to="link('performances', { player: row.id })"
        variant="soft"
      >
        Player stats
      </UButton>
      <UButton
        v-if="view === 'invites' && row.email"
        :to="link('emails', { q: row.email })"
        variant="soft"
      >
        Email history
      </UButton>
      <UButton
        v-if="view === 'emails' && row.email"
        :to="link('invites', { q: row.email })"
        variant="soft"
      >
        Check invites
      </UButton>
    </div>
    <div
      v-if="row.managers"
      class="space-y-2"
    >
      <h4 class="font-semibold">
        Current club managers
      </h4>
      <p
        v-if="!row.managers.length"
        class="text-graphite-300"
      >
        No manager linked to this club.
      </p>
      <NuxtLink
        v-for="manager in row.managers"
        :key="manager.id"
        :to="'/users/' + manager.id"
        class="block wrap-anywhere text-ops-300 hover:underline"
      >
        {{ manager.gamer_tag || '#' + manager.id }} · {{ manager.email }}
        <span
          v-if="manager.id === row.user_id"
          class="text-graphite-300"
        > · Requester</span>
      </NuxtLink>
    </div>
    <dl class="divide-y divide-white/8">
      <div
        v-for="[key, value] in fields"
        :key="key"
        class="grid grid-cols-[38%_1fr] gap-3 py-2.5"
      >
        <dt class="text-graphite-300">
          {{ human(key) }}
        </dt>
        <dd class="text-right font-mono text-xs leading-5 whitespace-pre-line text-white wrap-anywhere">
          {{ display(key, value) }}
        </dd>
      </div>
    </dl>
  </div>
</template>
