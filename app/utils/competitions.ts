export const sections = [
  { title: 'Competitions', icon: 'i-lucide-trophy', views: ['tournaments', 'seasons', 'prizes'] },
  { title: 'People & clubs', icon: 'i-lucide-users', views: ['organisers', 'clubs', 'players', 'requests', 'invites'] },
  { title: 'Matchday', icon: 'i-lucide-goal', views: ['matches', 'performances', 'changes'] },
  { title: 'Delivery', icon: 'i-lucide-mail', views: ['emails', 'notifications'] }
] as const

export const views = {
  tournaments: ['Tournaments', 'Name, slug, reference or owner', ['public', 'private', 'empty']],
  seasons: ['Seasons', 'Season or tournament', ['open', 'concluded']],
  prizes: ['Prizes', 'Title, trophy or season', []],
  organisers: ['Organisers', 'Name, email, gamer tag or tournament', ['owner', 'admin']],
  clubs: ['Clubs', 'Club, slug, reference or season', ['active', 'disqualified', 'exited']],
  players: ['Players', 'Gamer tag, name, email or club', ['active', 'exited', 'unlinked']],
  requests: ['Join requests', 'Club, requester or reviewer email', ['pending', 'accepted', 'declined']],
  invites: ['Admin invites', 'Email or tournament', ['pending', 'accepted']],
  matches: ['Matches', 'Club, round or season', ['played', 'unplayed', 'missing', 'forfeited']],
  changes: ['Match history', 'Club, editor email or update type', []],
  performances: ['Player stats', 'Gamer tag, name, email or club', []],
  emails: ['Email history', 'Recipient or tournament', []],
  notifications: ['Notifications', 'Recipient, club or event', ['read', 'unread', 'failed']]
} as const
export type View = keyof typeof views
type Manager = { id: number, gamer_tag?: string, email: string }
export type Entry = Record<string, string | number | boolean | null | Manager[] | undefined> & {
  managers?: Manager[]
  matches?: number
  results?: number
  id: number
  tournament: string
  tournament_id: number
  season_id: number | null
  season: string | null
}
export type Scope = {
  tournament: null | { name: string, id: number, reference_id: string, owner?: { email: string } }
  seasons: { id: number, name: string, is_concluded: boolean }[]
  notifications: boolean
  emailTracking: boolean
  missingHours: number
  counts: Record<string, number>
}
export const queues = [
  { key: 'requests', view: 'requests', filter: 'pending', name: 'Pending requests', icon: 'i-lucide-inbox' },
  { key: 'missing', view: 'matches', filter: 'missing', name: 'Missing results', icon: 'i-lucide-timer' },
  { key: 'unlinked', view: 'players', filter: 'unlinked', name: 'Unlinked players', icon: 'i-lucide-user-round-search' },
  { key: 'invites', view: 'invites', filter: 'pending', name: 'Open invites', icon: 'i-lucide-mail-plus' }
] as const

const labels: Record<string, string> = {
  active_season_entries: 'Active club entries this season', results: 'Results recorded', failed: 'Failed email', missing: 'Missing results', empty: 'No clubs', open: 'Not concluded', admin: 'Co-admin',
  user_id: 'Account ID', previous_clubs: 'Previous club IDs', mom: 'Player of the match',
  for_organizer: 'For organiser', played: 'Played', is_second_leg: 'Second leg',
  is_forfeited: 'Forfeit', is_public: 'Public', is_concluded: 'Concluded',
  tournament_type: 'Original format', clubs: 'Club entries', players: 'Roster entries', pending: 'Pending requests'
}
export function human(key: string) {
  return labels[key] || key.replace(/([a-z])([A-Z])/g, '$1 $2').replaceAll('_', ' ').replace(/\bid\b/g, 'ID').replace(/^./, c => c.toUpperCase())
}
const yes = (value: unknown) => value === true || value === 1 || value === '1' || value === 'true'
export function display(key: string, value: unknown): string {
  if (value == null || value === '') return '—'
  if (key === 'previous_clubs' && typeof value === 'string') {
    try {
      const ids = JSON.parse(value)
      if (Array.isArray(ids)) return ids.filter(Boolean).join(', ')
    } catch { return value }
  }
  if (typeof value === 'object') return Object.entries(value).map(([k, v]) => human(k) + ' · ' + display(k, v)).join('\n')
  if (typeof value === 'boolean' || /^(is_|mom$|played$|for_organizer$)/.test(key)) return yes(value) ? 'Yes' : 'No'
  if (/_at$|_date$|scheduled_time|_kickoff$|_deadline$/.test(key)) {
    const raw = String(value).replace(' ', 'T')
    const date = new Date(/Z$|[+-]\d{2}:?\d{2}$/.test(raw) ? raw : raw + 'Z')
    if (!isNaN(+date)) return date.toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC' }) + ' UTC'
  }
  return String(value)
}
export function summary(view: View, r: Entry) {
  const name = [r.first_name, r.last_name].filter(Boolean).join(' ') || r.gamer_tag || r.email
  const player = r.external_gamer_tag || r.gamer_tag || r.player_name || 'Unknown player'
  const club = r.club || 'No club'
  const status = human(String(r.status || 'unknown'))
  const join = (...items: unknown[]) => items.filter(v => v != null && v !== '').join(' · ')
  const date = (key: string) => display(key, r[key]).split(',')[0]
  switch (view) {
    case 'tournaments': return [r.tournament, join(r.reference_id, r.tournament_type), name, r.email, r.seasons + (r.seasons === 1 ? ' season' : ' seasons'), yes(r.is_public) ? 'Public' : 'Private']
    case 'seasons': return [r.season, join(r.format, date('start_date')), r.tournament, r.reference_id, r.clubs + (r.clubs === 1 ? ' club' : ' clubs'), yes(r.is_concluded) ? 'Concluded' : r.registration === 'Open' ? 'Enrolling' : 'Not concluded']
    case 'organisers': return [name, r.email, r.tournament, r.reference_id, date('created_at'), human(String(r.role))]
    case 'players': return [player, join(club, r.position), r.tournament, r.season, r.appearances + (r.appearances === 1 ? ' match' : ' matches'), r.user_id ? status : 'Unlinked']
    case 'clubs': return [club, join(r.platform, r.club_reference), r.tournament, r.season, r.active_players + ' active', status]
    case 'requests': return [club, r.email || name, r.tournament, r.season, date('created_at'), status]
    case 'invites': return [r.email, 'Admin invitation', r.tournament, r.season, date('created_at'), r.accepted_at ? 'Accepted' : 'Pending']
    case 'matches': return [[r.home || 'TBD', r.away || 'TBD'].join(' vs '), join(r.round_name, display('scheduled_time', r.scheduled_time)), r.tournament, r.season, yes(r.played) ? (r.home_goals ?? '–') + ' – ' + (r.away_goals ?? '–') : '—', yes(r.is_forfeited) ? 'Forfeited' : yes(r.played) ? 'Played' : human(String(r.match_status || 'unplayed'))]
    case 'changes': return [[r.home || 'TBD', r.away || 'TBD'].join(' vs '), join('Match #' + r.match_id, r.email), r.tournament, r.season, date('created_at'), human(String(r.update_type || 'Edit'))]
    case 'performances': return [player, join(club, 'Match #' + r.match_id), r.tournament, r.season, join(r.goals + ' G', r.assists + ' A'), 'Rating ' + (r.rating ?? '—')]
    case 'prizes': return [r.title, r.trophy_name, r.tournament, r.season, r.currency ? join(r.currency, r.amount) : '', r.reward_type]
    case 'emails': return [r.email, human(String(r.email_type)), r.tournament, r.season, date('sent_at'), 'Sent']
    case 'notifications': return [r.email, human(String(r.kind)), r.tournament, r.season, r.email_status && 'Mail ' + r.email_status, r.read_at ? 'Read' : 'Unread']
  }
}
