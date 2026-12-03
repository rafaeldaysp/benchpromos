import type {
  Awards,
  AwardsCategory,
  AwardsCategoryOption,
  Product,
} from '@/types'

export type RevealOption = AwardsCategoryOption & { product: Product }

export type RevealCategory = AwardsCategory & { options: RevealOption[] }

export type RevealAwards = Awards & { categories: RevealCategory[] }

export type RankedOption = RevealOption & {
  votes: number
  percentage: number
  /** 1-based; tied nominees share a place. */
  place: number
}

/**
 * Where the ceremony is. Per category the flow is:
 * title → nominees (one vignette each) → lineup (runners-up placed one by one)
 * → winner → scoreboard. An interlude previews the next category before its
 * title. `finale` closes the show with every winner.
 */
export type RevealStep =
  | { kind: 'lobby' }
  | { kind: 'title'; category: number }
  | { kind: 'nominee'; category: number; nominee: number }
  | { kind: 'lineup'; category: number; placed: number }
  | { kind: 'winner'; category: number }
  | { kind: 'scoreboard'; category: number }
  | { kind: 'interlude'; category: number }
  | { kind: 'finale' }

export function rankOptions(options: RevealOption[]): RankedOption[] {
  const total = options.reduce((sum, o) => sum + (o._count?.votes ?? 0), 0)
  const sorted = options
    .map((option, order) => ({
      option,
      order,
      votes: option._count?.votes ?? 0,
    }))
    .sort((a, b) => b.votes - a.votes || a.order - b.order)

  let place = 0
  let lastVotes = -1
  return sorted.map(({ option, votes }, index) => {
    if (votes !== lastVotes) place = index + 1
    lastVotes = votes
    return {
      ...option,
      votes,
      place,
      percentage: total > 0 ? (votes / total) * 100 : 0,
    }
  })
}

/**
 * Runners-up placed in the lineup before the winner reveal, worst first. The
 * last two nominees are always decided together by the winner reveal, so the
 * room never knows the winner by elimination, and nominees tied for first are
 * never placed as runners-up.
 */
export function placementsBeforeWinner(ranked: Pick<RankedOption, 'place'>[]) {
  const coWinners = ranked.filter((option) => option.place === 1).length
  return Math.max(0, Math.min(ranked.length - 2, ranked.length - coWinners))
}

function placementsFor(category: RevealCategory) {
  return placementsBeforeWinner(rankOptions(category.options))
}

export function next(step: RevealStep, awards: RevealAwards): RevealStep {
  const count = awards.categories.length
  switch (step.kind) {
    case 'lobby':
      return count > 0 ? { kind: 'title', category: 0 } : step
    case 'title':
      return awards.categories[step.category].options.length > 0
        ? { kind: 'nominee', category: step.category, nominee: 0 }
        : { kind: 'scoreboard', category: step.category }
    case 'nominee': {
      const options = awards.categories[step.category].options.length
      return step.nominee < options - 1
        ? { ...step, nominee: step.nominee + 1 }
        : { kind: 'lineup', category: step.category, placed: 0 }
    }
    case 'lineup':
      return step.placed < placementsFor(awards.categories[step.category])
        ? { ...step, placed: step.placed + 1 }
        : { kind: 'winner', category: step.category }
    case 'winner':
      return { kind: 'scoreboard', category: step.category }
    case 'scoreboard':
      return step.category < count - 1
        ? { kind: 'interlude', category: step.category + 1 }
        : { kind: 'finale' }
    case 'interlude':
      return { kind: 'title', category: step.category }
    case 'finale':
      return step
  }
}

export function previous(step: RevealStep, awards: RevealAwards): RevealStep {
  const count = awards.categories.length
  switch (step.kind) {
    case 'lobby':
      return step
    case 'title':
      return step.category > 0
        ? { kind: 'interlude', category: step.category }
        : { kind: 'lobby' }
    case 'interlude':
      return { kind: 'scoreboard', category: step.category - 1 }
    case 'nominee':
      return step.nominee > 0
        ? { ...step, nominee: step.nominee - 1 }
        : { kind: 'title', category: step.category }
    case 'lineup':
      return step.placed > 0
        ? { ...step, placed: step.placed - 1 }
        : {
            kind: 'nominee',
            category: step.category,
            nominee: awards.categories[step.category].options.length - 1,
          }
    case 'winner': {
      const category = awards.categories[step.category]
      // A category without nominees goes straight from title to scoreboard.
      if (category.options.length === 0)
        return { kind: 'title', category: step.category }
      return {
        kind: 'lineup',
        category: step.category,
        placed: placementsFor(category),
      }
    }
    case 'scoreboard':
      return awards.categories[step.category].options.length > 0
        ? { kind: 'winner', category: step.category }
        : { kind: 'title', category: step.category }
    case 'finale':
      return count > 0
        ? { kind: 'scoreboard', category: count - 1 }
        : { kind: 'lobby' }
  }
}

/** Categories whose winner has been shown, given the current step. */
export function revealedCategoryCount(step: RevealStep, count: number) {
  switch (step.kind) {
    case 'lobby':
      return 0
    case 'finale':
      return count
    case 'winner':
    case 'scoreboard':
      return step.category + 1
    default:
      return step.category
  }
}

const STORAGE_PREFIX = 'bench-awards-reveal:v2:'

const STEP_KINDS: RevealStep['kind'][] = [
  'lobby',
  'title',
  'nominee',
  'lineup',
  'winner',
  'scoreboard',
  'interlude',
  'finale',
]

export function loadStep(awards: RevealAwards): RevealStep {
  if (typeof window === 'undefined') return { kind: 'lobby' }
  try {
    const raw = window.localStorage.getItem(STORAGE_PREFIX + awards.id)
    if (!raw) return { kind: 'lobby' }
    const stored = JSON.parse(raw) as RevealStep & { interlude?: boolean }
    const step: RevealStep =
      stored?.kind === 'title' && stored.interlude === true
        ? { kind: 'interlude', category: stored.category }
        : stored
    if (!step || typeof step !== 'object' || !STEP_KINDS.includes(step.kind))
      return { kind: 'lobby' }
    // Drop progress that no longer fits the data (e.g. a category was removed).
    if ('category' in step) {
      if (!Number.isInteger(step.category)) return { kind: 'lobby' }
      const category = awards.categories[step.category]
      if (!category) return { kind: 'lobby' }
      const empty = category.options.length === 0
      if (step.kind === 'interlude' && step.category === 0)
        return { kind: 'lobby' }
      if (
        empty &&
        step.kind !== 'title' &&
        step.kind !== 'scoreboard' &&
        step.kind !== 'interlude'
      )
        return { kind: 'lobby' }
      if (
        step.kind === 'nominee' &&
        (!Number.isInteger(step.nominee) || !category.options[step.nominee])
      )
        return { kind: 'lobby' }
      if (
        step.kind === 'lineup' &&
        (!Number.isInteger(step.placed) ||
          step.placed < 0 ||
          step.placed > placementsFor(category))
      )
        return { kind: 'lobby' }
    }
    return step
  } catch {
    return { kind: 'lobby' }
  }
}

export function saveStep(awardsId: string, step: RevealStep) {
  try {
    // Older versions can resume an interlude at the upcoming title.
    const stored =
      step.kind === 'interlude'
        ? { kind: 'title', category: step.category, interlude: true }
        : step
    window.localStorage.setItem(
      STORAGE_PREFIX + awardsId,
      JSON.stringify(stored),
    )
  } catch {
    // storage full or disabled: the ceremony still runs, it just won't resume
  }
}

export function clearStep(awardsId: string) {
  try {
    window.localStorage.removeItem(STORAGE_PREFIX + awardsId)
  } catch {
    // ignore
  }
}
