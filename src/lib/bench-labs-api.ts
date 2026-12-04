import 'server-only'

import { unstable_cache } from 'next/cache'

import { env } from '@/env.mjs'
import {
  CPU_TIERS,
  classifyCpuTier,
  isValidTestCode,
  normalizeGpuLabel,
  type BenchLabsBucket,
  type BenchLabsCpuTier,
  type BenchLabsMachineType,
  type BenchLabsModelBucket,
  type BenchLabsTestCode,
  type LeaderboardEntry,
  type LeaderboardFacetOption,
  type LeaderboardVariantCount,
  type ModelDetailResponse,
  type UserProfileResponse,
  type WebLeaderboardResponse,
} from '@/lib/bench-labs-catalog'

const CACHE_TTL_SECONDS = 60
const PAGE_SIZE = 50
const MAX_UPSTREAM_PAGES = 10
const REQUEST_TIMEOUT_MS = 10_000
// Read-only web reader semver: AppVersionGuard only checks version >= minimum,
// so a high sentinel avoids breaking when desktop releases bump the minimum.
const WEB_READER_APP_VERSION = '99.0.0'

export class BenchLabsApiError extends Error {
  readonly status: number
  readonly code: string
  readonly retryAfter?: number

  constructor(
    status: number,
    code: string,
    message: string,
    retryAfter?: number,
  ) {
    super(message)
    this.name = 'BenchLabsApiError'
    this.status = status
    this.code = code
    this.retryAfter = retryAfter
  }
}

function getLabsBaseUrl(): string {
  if (env.BENCH_LABS_API_URL) {
    return env.BENCH_LABS_API_URL.replace(/\/+$/, '')
  }
  try {
    const parsed = new URL(env.NEXT_PUBLIC_API_URL)
    return parsed.origin
  } catch {
    return 'https://api.benchpromos.com.br'
  }
}

// In-memory read-only machine token fallback used only if api-benchpromos has
// not yet been updated to accept server-to-server `api-key` reads directly.
let ephemeralMachineToken: string | null = null
let registeringToken: Promise<string> | null = null

async function registerWebReaderMachine(): Promise<string> {
  const baseUrl = getLabsBaseUrl()
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)

  try {
    const res = await fetch(`${baseUrl}/labs/v1/machines`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Labs-App-Version': WEB_READER_APP_VERSION,
      },
      body: JSON.stringify({
        type: 'desktop',
        manufacturer: 'Bench Promos',
        model: 'Web Reader',
        commercialName: 'Bench Promos Web Reader',
        cpu: { name: 'Bench Web Client' },
        gpu: { name: 'Bench Web Client', vendor: 'other' },
      }),
      cache: 'no-store',
      signal: controller.signal,
    })

    if (!res.ok) {
      const retryHeader = res.headers.get('retry-after')
      const retryAfter = retryHeader ? Number(retryHeader) : undefined
      throw new BenchLabsApiError(
        res.status,
        'machine_register_failed',
        'Não foi possível autenticar a leitura do Bench Labs.',
        Number.isFinite(retryAfter) ? retryAfter : undefined,
      )
    }

    const data = (await res.json()) as { machineToken?: string }
    if (!data.machineToken) {
      throw new BenchLabsApiError(
        502,
        'machine_token_missing',
        'A API do Bench Labs não retornou um token de leitura.',
      )
    }

    ephemeralMachineToken = data.machineToken
    return data.machineToken
  } finally {
    clearTimeout(timeout)
  }
}

async function resolveFallbackMachineToken(
  forceRefresh = false,
): Promise<string> {
  if (ephemeralMachineToken && !forceRefresh) {
    return ephemeralMachineToken
  }
  if (!registeringToken) {
    registeringToken = registerWebReaderMachine().finally(() => {
      registeringToken = null
    })
  }
  return registeringToken
}

async function labsGet<T>(
  path: string,
  options: { useMachineFallback?: boolean; allowRetry?: boolean } = {},
): Promise<T> {
  const { useMachineFallback = false, allowRetry = true } = options
  const baseUrl = getLabsBaseUrl()
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)

  const headers: Record<string, string> = {
    'api-key': env.API_KEY,
    'X-Labs-App-Version': WEB_READER_APP_VERSION,
  }

  if (useMachineFallback || ephemeralMachineToken) {
    headers['X-Labs-Machine'] = await resolveFallbackMachineToken(
      useMachineFallback && !ephemeralMachineToken,
    )
  }

  try {
    const res = await fetch(`${baseUrl}/labs/v1${path}`, {
      method: 'GET',
      headers,
      cache: 'no-store',
      signal: controller.signal,
    })

    // Backwards-compatible fallback: if api-benchpromos still requires a
    // machine token (before deploying server api-key support), auto-register
    // one read-only machine token and retry seamlessly.
    if (res.status === 401 && allowRetry) {
      ephemeralMachineToken = null
      await resolveFallbackMachineToken(true)
      return labsGet<T>(path, { useMachineFallback: true, allowRetry: false })
    }

    if (!res.ok) {
      let code = 'upstream_error'
      let message = 'Não foi possível carregar os dados do Bench Labs.'
      try {
        const body = (await res.json()) as {
          code?: string
          message?: string
        }
        if (body.code) code = body.code
        if (body.message) message = body.message
      } catch {
        // Ignore non-JSON error bodies
      }
      const retryHeader = res.headers.get('retry-after')
      const retryAfter = retryHeader ? Number(retryHeader) : undefined
      throw new BenchLabsApiError(
        res.status,
        code,
        message,
        Number.isFinite(retryAfter) ? retryAfter : undefined,
      )
    }

    return (await res.json()) as T
  } catch (error) {
    if (error instanceof BenchLabsApiError) throw error
    throw new BenchLabsApiError(
      503,
      'network_error',
      'Não foi possível conectar à API do Bench Labs no momento.',
    )
  } finally {
    clearTimeout(timeout)
  }
}

interface UpstreamLeaderboardResponse {
  test: BenchLabsTestCode
  testVersion: number | null
  variant: string | null
  key: string
  unit: string
  higherIsBetter: boolean
  bucket: BenchLabsBucket
  variants: LeaderboardVariantCount[]
  items: LeaderboardEntry[]
  page: number
  pageSize: number
  total: number
}

interface FullBoardSnapshot {
  test: BenchLabsTestCode
  testVersion: number | null
  variant: string | null
  key: string
  unit: string
  higherIsBetter: boolean
  bucket: BenchLabsBucket
  variants: LeaderboardVariantCount[]
  entries: LeaderboardEntry[]
  total: number
}

const pendingBoards = new Map<string, Promise<FullBoardSnapshot>>()

async function fetchFullBoardUncached(
  test: BenchLabsTestCode,
  variant: string,
  bucket: BenchLabsBucket,
  type: BenchLabsMachineType | '',
  key: string,
): Promise<FullBoardSnapshot> {
  const buildPath = (pageNo: number) => {
    const params = new URLSearchParams()
    if (variant) params.set('variant', variant)
    if (bucket && bucket !== 'all') params.set('bucket', bucket)
    if (type) params.set('type', type)
    if (key) params.set('key', key)
    if (pageNo > 1) params.set('page', String(pageNo))
    const qs = params.toString()
    return `/community/leaderboards/tests/${test}${qs ? `?${qs}` : ''}`
  }

  const first = await labsGet<UpstreamLeaderboardResponse>(buildPath(1))
  const totalPages = Math.min(
    MAX_UPSTREAM_PAGES,
    Math.ceil(first.total / (first.pageSize || PAGE_SIZE)),
  )

  let entries = first.items
  if (totalPages > 1) {
    const rest = await Promise.all(
      Array.from({ length: totalPages - 1 }, (_, i) =>
        labsGet<UpstreamLeaderboardResponse>(buildPath(i + 2)),
      ),
    )
    entries = [...first.items, ...rest.flatMap((r) => r.items)]
  }

  return {
    test: first.test,
    testVersion: first.testVersion,
    variant: first.variant,
    key: first.key,
    unit: first.unit,
    higherIsBetter: first.higherIsBetter,
    bucket: first.bucket,
    variants: first.variants,
    entries,
    total: first.total,
  }
}

const getCachedFullBoard = unstable_cache(
  async (
    test: BenchLabsTestCode,
    variant: string,
    bucket: BenchLabsBucket,
    type: BenchLabsMachineType | '',
    key: string,
  ) => {
    const inflightKey = `${test}|${variant}|${bucket}|${type}|${key}`
    const existing = pendingBoards.get(inflightKey)
    if (existing) return existing
    const promise = fetchFullBoardUncached(
      test,
      variant,
      bucket,
      type,
      key,
    ).finally(() => {
      pendingBoards.delete(inflightKey)
    })
    pendingBoards.set(inflightKey, promise)
    return promise
  },
  ['bench-labs-leaderboard-board-v1', getLabsBaseUrl()],
  { revalidate: CACHE_TTL_SECONDS },
)

function gpuSortWeight(label: string): [number, number, number] {
  const s = label.toUpperCase()
  const numMatch = /(\d{4})/.exec(s)
  const modelNum = numMatch ? Number(numMatch[1]) : 0
  const isTiOrXt = /\b(TI|XT|XTX|SUPER)\b/.test(s) ? 1 : 0
  if (s.includes('RADEON') || s.includes('RX ')) return [0, modelNum, isTiOrXt]
  if (s.includes('RTX')) return [1, modelNum, isTiOrXt]
  if (s.includes('GTX')) return [2, modelNum, isTiOrXt]
  if (s.includes('ARC')) return [3, modelNum, isTiOrXt]
  return [4, modelNum, isTiOrXt]
}

function buildFacets(entries: LeaderboardEntry[]) {
  const gpuCounts = new Map<string, number>()
  const cpuTierCounts = new Map<BenchLabsCpuTier, number>()

  for (const entry of entries) {
    const gpuLabel = normalizeGpuLabel(entry.hardware.gpuName)
    gpuCounts.set(gpuLabel, (gpuCounts.get(gpuLabel) ?? 0) + 1)

    const tier = classifyCpuTier(entry.hardware.cpuName)
    cpuTierCounts.set(tier, (cpuTierCounts.get(tier) ?? 0) + 1)
  }

  const gpus: LeaderboardFacetOption[] = Array.from(gpuCounts.entries())
    .sort(([a], [b]) => {
      const wa = gpuSortWeight(a)
      const wb = gpuSortWeight(b)
      if (wa[0] !== wb[0]) return wa[0] - wb[0]
      if (wa[1] !== wb[1]) return wb[1] - wa[1]
      if (wa[2] !== wb[2]) return wb[2] - wa[2]
      return a.localeCompare(b, 'pt-BR')
    })
    .map(([label, count]) => ({
      value: label,
      label,
      count,
    }))

  const cpuTiers: LeaderboardFacetOption[] = CPU_TIERS.map((tier) => ({
    value: tier.id,
    label: tier.label,
    count: cpuTierCounts.get(tier.id) ?? 0,
  })).filter((t) => t.count > 0)

  return { gpus, cpuTiers }
}

export interface GetLeaderboardParams {
  test: string
  variant?: string
  bucket?: BenchLabsBucket
  type?: BenchLabsMachineType
  key?: string
  gpu?: string
  cpuTier?: BenchLabsCpuTier
  page?: number
}

export async function getLeaderboard(
  params: GetLeaderboardParams,
): Promise<WebLeaderboardResponse> {
  const test: BenchLabsTestCode = isValidTestCode(params.test)
    ? params.test
    : 'gpu'
  const bucket: BenchLabsBucket = params.bucket ?? 'all'
  const variant = params.variant ?? ''
  const type = params.type ?? ''
  const key = params.key ?? ''
  const page = Math.max(1, Math.min(1000, params.page ?? 1))

  const board = await getCachedFullBoard(test, variant, bucket, type, key)
  const facets = buildFacets(board.entries)

  const hasHardwareFilter = Boolean(params.gpu || params.cpuTier)
  let filtered = board.entries

  if (params.gpu) {
    const targetGpu = params.gpu.toLowerCase()
    filtered = filtered.filter(
      (entry) =>
        normalizeGpuLabel(entry.hardware.gpuName).toLowerCase() === targetGpu,
    )
  }

  if (params.cpuTier) {
    filtered = filtered.filter(
      (entry) => classifyCpuTier(entry.hardware.cpuName) === params.cpuTier,
    )
  }

  // Recompute competition positions (1, 1, 3...) when filtering by GPU or CPU tier.
  const ranked: LeaderboardEntry[] = hasHardwareFilter
    ? (() => {
        let pos = 0
        return filtered.map((entry, idx) => {
          if (idx === 0 || entry.score !== filtered[idx - 1]!.score) {
            pos = idx + 1
          }
          return { ...entry, position: pos }
        })
      })()
    : filtered

  const total = hasHardwareFilter ? ranked.length : board.total
  const start = (page - 1) * PAGE_SIZE
  const items = ranked.slice(start, start + PAGE_SIZE)
  const podium = page === 1 ? ranked.slice(0, 3) : []

  return {
    test: board.test,
    testVersion: board.testVersion,
    variant: board.variant,
    key: board.key,
    unit: board.unit,
    higherIsBetter: board.higherIsBetter,
    bucket: board.bucket,
    variants: board.variants,
    items,
    podium,
    page,
    pageSize: PAGE_SIZE,
    total,
    totalUnfiltered: board.total,
    facets,
  }
}

const getCachedModelDetail = unstable_cache(
  async (
    slug: string,
    bucket: BenchLabsModelBucket,
  ): Promise<ModelDetailResponse> => {
    const safeSlug = encodeURIComponent(slug)
    const [model, tests] = await Promise.all([
      labsGet<ModelDetailResponse['model']>(`/community/models/${safeSlug}`),
      labsGet<ModelDetailResponse['tests']>(
        `/community/models/${safeSlug}/tests?bucket=${encodeURIComponent(bucket)}`,
      ),
    ])
    return { model, tests }
  },
  ['bench-labs-model-detail-v1', getLabsBaseUrl()],
  { revalidate: CACHE_TTL_SECONDS },
)

export async function getModelDetail(
  slug: string,
  bucket: BenchLabsModelBucket = 'plugged-performance',
): Promise<ModelDetailResponse> {
  return getCachedModelDetail(slug, bucket)
}

const getCachedUserProfile = unstable_cache(
  async (username: string): Promise<UserProfileResponse> => {
    return labsGet<UserProfileResponse>(
      `/community/users/${encodeURIComponent(username)}`,
    )
  },
  ['bench-labs-user-profile-v1', getLabsBaseUrl()],
  { revalidate: CACHE_TTL_SECONDS },
)

export async function getUserProfile(
  username: string,
): Promise<UserProfileResponse> {
  return getCachedUserProfile(username)
}
