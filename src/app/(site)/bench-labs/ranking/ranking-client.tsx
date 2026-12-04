'use client'

import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Download,
  FlaskConical,
  X,
  Zap,
} from 'lucide-react'
import Link from 'next/link'
import * as React from 'react'

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { BENCH_LABS_DOWNLOAD_URL } from '@/constants/bench-labs'
import {
  CPU_TIERS,
  EXTRA_TESTS,
  HEAVY_TESTS,
  POWER_BUCKETS,
  PRIMARY_TESTS,
  formatCpuShort,
  formatHardwareChips,
  formatScoreValue,
  formatUnitLabel,
  formatVariantLabel,
  getPowerBadge,
  getTestMeta,
  normalizeGpuLabel,
  type BenchLabsBucket,
  type BenchLabsCpuTier,
  type BenchLabsMachineType,
  type BenchLabsTestCode,
  type LeaderboardEntry,
  type WebLeaderboardResponse,
} from '@/lib/bench-labs-catalog'
import { cn } from '@/lib/utils'

import { ModelDetailDrawer, UserProfileDrawer } from './detail-drawers'
import {
  RankingEmptyState,
  RankingErrorState,
  RankingSkeleton,
} from './ranking-states'

export interface RankingFiltersState {
  test: BenchLabsTestCode
  variant: string
  bucket: BenchLabsBucket
  type: BenchLabsMachineType | ''
  key: string
  gpu: string
  cpuTier: BenchLabsCpuTier | ''
  page: number
}

interface RankingClientProps {
  initialFilters: RankingFiltersState
  initialData: WebLeaderboardResponse | null
  initialError?: { message: string; retryAfter?: number } | null
}

function PowerBadge({
  power,
  compact = false,
}: {
  power: LeaderboardEntry['power']
  compact?: boolean
}) {
  const badge = getPowerBadge(power)
  const toneClasses = {
    performance: 'border-[#3DDC97]/30 bg-[#3DDC97]/[0.12] text-[#3DDC97]',
    balanced: 'border-[#9B6BF2]/30 bg-[#9B6BF2]/[0.14] text-[#C4B5FD]',
    battery: 'border-[#FF8A3D]/30 bg-[#FF8A3D]/[0.14] text-[#FF8A3D]',
    muted: 'border-[#352C51] bg-[#241B3D] text-[#A49FBE]',
  }[badge.tone]

  if (compact) {
    const textColor = {
      performance: 'text-[#3DDC97]',
      balanced: 'text-[#C4B5FD]',
      battery: 'text-[#FF8A3D]',
      muted: 'text-[#A49FBE]',
    }[badge.tone]
    return (
      <span className={cn('text-[10px] font-semibold', textColor)}>
        {badge.label}
      </span>
    )
  }

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border px-2.5 py-1 text-[11px] font-semibold leading-none',
        toneClasses,
      )}
    >
      {badge.label}
    </span>
  )
}

function buildPageNumbers(
  current: number,
  totalPages: number,
): (number | '...')[] {
  if (totalPages <= 6) {
    return Array.from({ length: totalPages }, (_, i) => i + 1)
  }
  const pages: (number | '...')[] = [1]
  if (current > 3) pages.push('...')
  const start = Math.max(2, current - 1)
  const end = Math.min(totalPages - 1, current + 1)
  for (let p = start; p <= end; p++) pages.push(p)
  if (current < totalPages - 2) pages.push('...')
  pages.push(totalPages)
  return pages
}

export function RankingClient({
  initialFilters,
  initialData,
  initialError = null,
}: RankingClientProps) {
  const [filters, setFilters] =
    React.useState<RankingFiltersState>(initialFilters)
  const [data, setData] = React.useState<WebLeaderboardResponse | null>(
    initialData,
  )
  const [loading, setLoading] = React.useState(!initialData && !initialError)
  const [error, setError] = React.useState<{
    message: string
    retryAfter?: number
  } | null>(initialError)
  const [reloadNonce, setReloadNonce] = React.useState(0)

  const [selectedModel, setSelectedModel] = React.useState<{
    slug: string
    name: string
  } | null>(null)
  const [selectedUser, setSelectedUser] = React.useState<string | null>(null)

  const didMount = React.useRef(false)

  // Sync filters to URL query params without triggering full route reload.
  React.useEffect(() => {
    const params = new URLSearchParams()
    if (filters.test !== 'gpu') params.set('teste', filters.test)
    if (filters.variant) params.set('versao', filters.variant)
    if (filters.bucket !== 'all') params.set('energia', filters.bucket)
    if (filters.type) params.set('tipo', filters.type)
    if (filters.key) params.set('chave', filters.key)
    if (filters.gpu) params.set('gpu', filters.gpu)
    if (filters.cpuTier) params.set('cpu', filters.cpuTier)
    if (filters.page > 1) params.set('pagina', String(filters.page))

    const qs = params.toString()
    const nextUrl = qs ? `/bench-labs/ranking?${qs}` : '/bench-labs/ranking'
    window.history.replaceState(null, '', nextUrl)
  }, [filters])

  // Fetch leaderboard on filter changes or retry.
  React.useEffect(() => {
    if (!didMount.current) {
      didMount.current = true
      if (initialData || initialError) return
    }

    const controller = new AbortController()
    setLoading(true)
    setError(null)

    const params = new URLSearchParams()
    if (filters.variant) params.set('variant', filters.variant)
    if (filters.bucket !== 'all') params.set('bucket', filters.bucket)
    if (filters.type) params.set('type', filters.type)
    if (filters.key) params.set('key', filters.key)
    if (filters.gpu) params.set('gpu', filters.gpu)
    if (filters.cpuTier) params.set('cpuTier', filters.cpuTier)
    if (filters.page > 1) params.set('page', String(filters.page))

    const qs = params.toString()
    fetch(
      `/api/bench-labs/leaderboards/${encodeURIComponent(filters.test)}${qs ? `?${qs}` : ''}`,
      { signal: controller.signal },
    )
      .then(async (res) => {
        const body = (await res.json()) as WebLeaderboardResponse & {
          message?: string
          retryAfter?: number
        }
        if (!res.ok) {
          throw {
            message:
              body.message ||
              'Muitas consultas em sequência ou falha temporária na API do Bench Labs.',
            retryAfter: body.retryAfter,
          }
        }
        setData(body)
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === 'AbortError') return
        setData(null)
        if (err && typeof err === 'object' && 'message' in err) {
          const typed = err as { message: string; retryAfter?: number }
          setError({
            message: typed.message,
            retryAfter: typed.retryAfter,
          })
          return
        }
        setError({
          message:
            'Falha temporária ao carregar o ranking. Tente novamente em instantes.',
        })
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })

    return () => controller.abort()
  }, [filters, reloadNonce, initialData, initialError])

  const testMeta = getTestMeta(filters.test)
  const isExtraTestSelected = testMeta.group !== 'primary'
  const scoreOptions = [testMeta.primaryScore, ...testMeta.secondaryScores]
  const activeKey = data?.key || filters.key || testMeta.primaryScore.key
  const activeUnit = data?.unit || testMeta.primaryScore.shortUnit
  const higherIsBetter =
    data?.higherIsBetter ?? testMeta.primaryScore.higherIsBetter
  const activeVariant = data?.variant ?? filters.variant

  const visibleVariants = React.useMemo(
    () => (data?.variants ?? []).filter((v) => v.variant !== ''),
    [data?.variants],
  )

  const hasActiveHardwareFilters = Boolean(
    filters.type || filters.gpu || filters.cpuTier || filters.bucket !== 'all',
  )

  const handleSelectTest = (nextTest: BenchLabsTestCode) => {
    setFilters({
      test: nextTest,
      variant: '',
      bucket: filters.bucket,
      type: filters.type,
      key: '',
      gpu: '',
      cpuTier: '',
      page: 1,
    })
  }

  const handleClearFilters = () => {
    setFilters((prev) => ({
      ...prev,
      bucket: 'all',
      type: '',
      gpu: '',
      cpuTier: '',
      page: 1,
    }))
  }

  const handlePageChange = (nextPage: number) => {
    setFilters((prev) => ({
      ...prev,
      page: nextPage,
    }))
    if (typeof window !== 'undefined') {
      const reducedMotion = window.matchMedia(
        '(prefers-reduced-motion: reduce)',
      ).matches
      window.scrollTo({
        top: 0,
        behavior: reducedMotion ? 'auto' : 'smooth',
      })
    }
  }

  const podium = data?.podium ?? []
  const listItems =
    data && data.page === 1 ? data.items.slice(3) : (data?.items ?? [])
  const totalPages = data
    ? Math.max(1, Math.ceil(data.total / (data.pageSize || 50)))
    : 1
  const rangeStart =
    data && data.total > 0 ? (data.page - 1) * data.pageSize + 1 : 0
  const rangeEnd = data ? Math.min(data.page * data.pageSize, data.total) : 0

  const selectedCpuTierLabel = filters.cpuTier
    ? CPU_TIERS.find((t) => t.id === filters.cpuTier)?.shortLabel
    : null

  // Always keep currently selected GPU/CPU values in the Select options so
  // Radix SelectValue never renders blank when combined filters yield 0 items.
  const gpuOptions = React.useMemo(() => {
    const base = data?.facets.gpus ?? []
    if (!filters.gpu) return base
    const exists = base.some(
      (g) => g.value.toLowerCase() === filters.gpu.toLowerCase(),
    )
    if (exists) return base
    return [{ value: filters.gpu, label: filters.gpu, count: 0 }, ...base]
  }, [data?.facets.gpus, filters.gpu])

  const cpuOptions = React.useMemo(() => {
    const base = data?.facets.cpuTiers ?? []
    if (!filters.cpuTier) return base
    const exists = base.some((t) => t.value === filters.cpuTier)
    if (exists) return base
    const meta = CPU_TIERS.find((t) => t.id === filters.cpuTier)
    return [
      {
        value: filters.cpuTier,
        label: meta?.label ?? filters.cpuTier,
        count: 0,
      },
      ...base,
    ]
  }, [data?.facets.cpuTiers, filters.cpuTier])

  const filterSummaryText = React.useMemo(() => {
    if (!data || error) return null
    const machineWord = data.total === 1 ? 'computador' : 'computadores'
    if (
      filters.gpu ||
      filters.cpuTier ||
      filters.type ||
      filters.bucket !== 'all'
    ) {
      const qualifiers: string[] = []
      if (filters.gpu) qualifiers.push(`com ${filters.gpu}`)
      if (selectedCpuTierLabel) qualifiers.push(selectedCpuTierLabel)
      if (filters.type === 'notebook') qualifiers.push('Notebooks')
      if (filters.type === 'desktop') qualifiers.push('Desktops')
      const suffix = qualifiers.length > 0 ? ` ${qualifiers.join(' · ')}` : ''
      return `${data.total} ${machineWord}${suffix} · posições dentro deste filtro`
    }
    return `${data.total} ${machineWord} · posições no ranking geral`
  }, [
    data,
    error,
    filters.gpu,
    filters.cpuTier,
    filters.type,
    filters.bucket,
    selectedCpuTierLabel,
  ])

  const totalMachinesPillCount = error ? 0 : (data?.totalUnfiltered ?? 0)

  return (
    <main className="relative min-h-[calc(100vh-114px)] bg-[#0D0919] text-[#F5F2F9]">
      {/* Subtle top amethyst glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-80 bg-[radial-gradient(ellipse_at_top,rgba(123,63,228,0.14),transparent_65%)]"
      />

      <div className="container relative flex flex-col gap-6 py-7 pb-16 max-sm:px-4 sm:py-9">
        {/* Page Header */}
        <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="flex flex-col gap-1.5">
            <p className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-[#C4B5FD]">
              COMUNIDADE · RANKINGS
            </p>
            <h1 className="text-[28px] font-extrabold leading-tight -tracking-wide text-[#F5F2F9] sm:text-[36px] sm:leading-[42px]">
              {testMeta.rankingTitle}
            </h1>
            <p className="text-sm text-[#A49FBE] sm:text-[15px]">
              A melhor nota de cada computador e quem enviou pelo Bench Labs
            </p>
          </div>

          {!error && data && totalMachinesPillCount > 0 && (
            <div className="inline-flex w-fit shrink-0 items-center gap-2 rounded-full border border-[#292141] bg-[#1B1430] px-3.5 py-2">
              <span
                aria-hidden="true"
                className="size-2 rounded-full bg-[#3DDC97]"
              />
              <span className="font-mono text-xs font-medium tabular-nums text-[#C4B5FD]">
                {hasActiveHardwareFilters
                  ? `${new Intl.NumberFormat('pt-BR').format(data.total)} de ${new Intl.NumberFormat('pt-BR').format(totalMachinesPillCount)} máquinas`
                  : `${new Intl.NumberFormat('pt-BR').format(totalMachinesPillCount)} ${totalMachinesPillCount === 1 ? 'máquina enviada' : 'máquinas enviadas'}`}
              </span>
            </div>
          )}
        </header>

        {/* Filter Controls */}
        <section
          aria-label="Filtros do ranking"
          className="flex flex-col gap-3.5"
        >
          {/* Row 1: Tests */}
          <div className="flex items-center gap-2.5 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
            <span className="hidden w-11 shrink-0 text-[13px] font-medium text-[#A49FBE] sm:inline">
              Teste
            </span>
            {PRIMARY_TESTS.map((t) => {
              const active = filters.test === t.code
              return (
                <button
                  key={t.code}
                  type="button"
                  onClick={() => handleSelectTest(t.code)}
                  aria-pressed={active}
                  className={cn(
                    'inline-flex h-[34px] shrink-0 items-center rounded-full px-4 text-xs transition-colors sm:h-[38px] sm:px-[18px] sm:text-[13px]',
                    active
                      ? 'bg-[#FFE500] font-bold text-[#0D0919]'
                      : 'border border-[#292141] bg-[#1B1430] font-semibold text-[#F5F2F9] hover:border-[#4A2F86] hover:bg-[#241B3D]',
                  )}
                >
                  <span className="sm:hidden">{t.shortLabel}</span>
                  <span className="hidden sm:inline">{t.label}</span>
                </button>
              )
            })}

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className={cn(
                    'inline-flex h-[34px] shrink-0 items-center justify-between gap-3 rounded-full px-4 text-xs font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#FFE500] sm:h-[38px] sm:min-w-[176px] sm:text-[13px]',
                    isExtraTestSelected
                      ? 'border-2 border-[#FFE500] bg-[#1E1635] text-[#FFE500]'
                      : 'border border-[#352C51] bg-[#1B1430] text-[#F5F2F9] hover:border-[#4A2F86]',
                  )}
                >
                  <span className="truncate">
                    {isExtraTestSelected ? testMeta.label : 'Mais testes'}
                  </span>
                  <ChevronDown
                    className={cn(
                      'size-3.5 shrink-0',
                      isExtraTestSelected ? 'text-[#FFE500]' : 'text-[#A49FBE]',
                    )}
                    aria-hidden="true"
                  />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="start"
                className="w-64 rounded-[14px] border border-[#3A2F5C] bg-[#161026] p-1.5 text-[#F5F2F9] shadow-[0_24px_48px_-12px_rgba(0,0,0,0.85)]"
              >
                {EXTRA_TESTS.map((t) => {
                  const active = filters.test === t.code
                  return (
                    <DropdownMenuItem
                      key={t.code}
                      onSelect={() => handleSelectTest(t.code)}
                      className={cn(
                        'flex cursor-pointer items-center justify-between rounded-lg px-3 py-2 text-[13px] focus:bg-[#292141] focus:text-[#FFE500]',
                        active
                          ? 'bg-[#292141] font-semibold text-[#FFE500]'
                          : 'font-medium text-[#F5F2F9]',
                      )}
                    >
                      <span>{t.label}</span>
                      <span className="font-mono text-[11px] text-[#7C7599]">
                        {t.primaryScore.shortUnit}
                        {!t.primaryScore.higherIsBetter ? ' ↓' : ''}
                      </span>
                    </DropdownMenuItem>
                  )
                })}
                <DropdownMenuSeparator className="my-1.5 bg-[#292141]" />
                <DropdownMenuLabel className="px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-widest text-[#7C7599]">
                  Perfis pesados
                </DropdownMenuLabel>
                {HEAVY_TESTS.map((t) => {
                  const active = filters.test === t.code
                  return (
                    <DropdownMenuItem
                      key={t.code}
                      onSelect={() => handleSelectTest(t.code)}
                      className={cn(
                        'flex cursor-pointer items-center justify-between rounded-lg px-3 py-2 text-[13px] focus:bg-[#292141] focus:text-[#FFE500]',
                        active
                          ? 'bg-[#292141] font-semibold text-[#FFE500]'
                          : 'font-medium text-[#F5F2F9]',
                      )}
                    >
                      <span>{t.label}</span>
                      <span className="font-mono text-[11px] text-[#7C7599]">
                        {t.primaryScore.shortUnit}
                        {!t.primaryScore.higherIsBetter ? ' ↓' : ''}
                      </span>
                    </DropdownMenuItem>
                  )
                })}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          {/* Row 2: Machine Type + GPU + CPU + Power Mode */}
          <div className="flex flex-col gap-2.5 lg:flex-row lg:flex-wrap lg:items-center lg:gap-3">
            {/* Segmented Machine Type */}
            <div
              role="group"
              aria-label="Tipo de computador"
              className="flex shrink-0 items-center gap-0.5 rounded-xl border border-[#292141] bg-[#151026] p-1"
            >
              {(
                [
                  { value: '', label: 'Todos' },
                  { value: 'notebook', label: 'Notebooks' },
                  { value: 'desktop', label: 'Desktops' },
                ] as const
              ).map((option) => {
                const active = filters.type === option.value
                return (
                  <button
                    key={option.label}
                    type="button"
                    aria-pressed={active}
                    onClick={() =>
                      setFilters((prev) => ({
                        ...prev,
                        type: option.value,
                        gpu: '',
                        cpuTier: '',
                        page: 1,
                      }))
                    }
                    className={cn(
                      'flex h-[34px] flex-1 items-center justify-center rounded-lg px-3.5 text-xs transition-colors sm:flex-initial sm:text-[13px]',
                      active
                        ? 'bg-[#2C224A] font-bold text-[#FFE500]'
                        : 'font-medium text-[#A49FBE] hover:text-[#F5F2F9]',
                    )}
                  >
                    {option.label}
                  </button>
                )
              })}
            </div>

            <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center sm:gap-3">
              {/* GPU Select */}
              <Select
                value={filters.gpu || '__all__'}
                onValueChange={(val) =>
                  setFilters((prev) => ({
                    ...prev,
                    gpu: val === '__all__' ? '' : val,
                    page: 1,
                  }))
                }
              >
                <SelectTrigger
                  aria-label="Filtrar por placa de vídeo"
                  className={cn(
                    'h-[38px] w-full gap-2 rounded-full px-3.5 text-xs sm:h-[42px] sm:w-[248px] sm:px-4 sm:text-[13px] [&>span]:truncate',
                    filters.gpu
                      ? 'border-[#FFE500]/60 bg-[#1E1635] font-bold text-[#FFE500]'
                      : 'border-[#292141] bg-[#151026] font-medium text-[#F5F2F9] hover:border-[#3A2F5C]',
                  )}
                >
                  <SelectValue placeholder="Placas de vídeo" />
                </SelectTrigger>
                <SelectContent className="max-h-80 rounded-[14px] border-[#3A2F5C] bg-[#161026] text-[#F5F2F9]">
                  <SelectItem
                    value="__all__"
                    className="rounded-lg focus:bg-[#292141] focus:text-[#FFE500]"
                  >
                    Todas as placas de vídeo
                  </SelectItem>
                  {gpuOptions.map((gpu) => (
                    <SelectItem
                      key={gpu.value}
                      value={gpu.value}
                      className="rounded-lg focus:bg-[#292141] focus:text-[#FFE500]"
                    >
                      {gpu.label} ({gpu.count})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {/* CPU Family Select */}
              <Select
                value={filters.cpuTier || '__all__'}
                onValueChange={(val) =>
                  setFilters((prev) => ({
                    ...prev,
                    cpuTier: val === '__all__' ? '' : (val as BenchLabsCpuTier),
                    page: 1,
                  }))
                }
              >
                <SelectTrigger
                  aria-label="Filtrar por linha de processador"
                  className={cn(
                    'h-[38px] w-full gap-2 rounded-full px-3.5 text-xs sm:h-[42px] sm:w-[256px] sm:px-4 sm:text-[13px] [&>span]:truncate',
                    filters.cpuTier
                      ? 'border-[#FFE500]/60 bg-[#1E1635] font-bold text-[#FFE500]'
                      : 'border-[#292141] bg-[#151026] font-medium text-[#F5F2F9] hover:border-[#3A2F5C]',
                  )}
                >
                  <SelectValue placeholder="Processadores" />
                </SelectTrigger>
                <SelectContent className="rounded-[14px] border-[#3A2F5C] bg-[#161026] text-[#F5F2F9]">
                  <SelectItem
                    value="__all__"
                    className="rounded-lg focus:bg-[#292141] focus:text-[#FFE500]"
                  >
                    Todos os processadores
                  </SelectItem>
                  {cpuOptions.map((tier) => (
                    <SelectItem
                      key={tier.value}
                      value={tier.value}
                      className="rounded-lg focus:bg-[#292141] focus:text-[#FFE500]"
                    >
                      {tier.label} ({tier.count})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {/* Power Mode Select */}
              <Select
                value={filters.bucket}
                onValueChange={(val) =>
                  setFilters((prev) => ({
                    ...prev,
                    bucket: val as BenchLabsBucket,
                    page: 1,
                  }))
                }
              >
                <SelectTrigger
                  aria-label="Filtrar por modo de energia"
                  className={cn(
                    'col-span-2 h-[38px] w-full gap-2 rounded-full px-3.5 text-xs sm:col-span-1 sm:h-[42px] sm:w-auto sm:min-w-[252px] sm:px-4 sm:text-[13px]',
                    filters.bucket !== 'all'
                      ? 'border-[#FFE500]/60 bg-[#1E1635] font-bold text-[#FFE500]'
                      : 'border-[#292141] bg-[#151026] font-medium text-[#F5F2F9] hover:border-[#3A2F5C]',
                  )}
                >
                  <span className="flex min-w-0 items-center gap-2 truncate">
                    <Zap
                      className={cn(
                        'size-3.5 shrink-0',
                        filters.bucket !== 'all'
                          ? 'text-[#FFE500]'
                          : 'text-[#A49FBE]',
                      )}
                      aria-hidden="true"
                    />
                    <span className="truncate">
                      <SelectValue />
                    </span>
                  </span>
                </SelectTrigger>
                <SelectContent className="rounded-[14px] border-[#3A2F5C] bg-[#161026] text-[#F5F2F9]">
                  {POWER_BUCKETS.map((b) => (
                    <SelectItem
                      key={b.value}
                      value={b.value}
                      className="rounded-lg focus:bg-[#292141] focus:text-[#FFE500]"
                    >
                      {b.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Row 3: Variant sub-tabs + Secondary score switch + Filter summary */}
          <div className="flex flex-col justify-between gap-3 pt-0.5 lg:flex-row lg:items-center">
            <div className="flex flex-wrap items-center gap-2.5">
              {visibleVariants.length > 1 && (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="hidden text-[13px] font-medium text-[#A49FBE] sm:inline">
                    Versão do teste
                  </span>
                  {visibleVariants.map((v) => {
                    const active = v.variant === activeVariant
                    return (
                      <button
                        key={v.variant}
                        type="button"
                        aria-pressed={active}
                        onClick={() =>
                          setFilters((prev) => ({
                            ...prev,
                            variant: v.variant,
                            gpu: '',
                            cpuTier: '',
                            page: 1,
                          }))
                        }
                        className={cn(
                          'inline-flex h-[32px] items-center gap-1.5 rounded-full px-3.5 text-xs transition-colors sm:h-[34px] sm:text-[13px]',
                          active
                            ? 'bg-[#FFE500] font-bold text-[#0D0919]'
                            : 'border border-[#292141] bg-[#1B1430] font-semibold text-[#F5F2F9] hover:border-[#4A2F86]',
                        )}
                      >
                        <span>{formatVariantLabel(v.variant)}</span>
                        <span
                          className={cn(
                            'font-mono text-[11px] tabular-nums sm:text-xs',
                            active ? 'text-[#0D0919]/65' : 'text-[#A49FBE]',
                          )}
                        >
                          {v.machines}
                        </span>
                      </button>
                    )
                  })}
                </div>
              )}

              {scoreOptions.length > 1 && (
                <div
                  role="group"
                  aria-label="Métrica do ranking"
                  className="inline-flex items-center gap-0.5 rounded-full border border-[#292141] bg-[#151026] p-1"
                >
                  {scoreOptions.map((opt) => {
                    const active = activeKey === opt.key
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        aria-pressed={active}
                        onClick={() =>
                          setFilters((prev) => ({
                            ...prev,
                            key: opt.key,
                            page: 1,
                          }))
                        }
                        className={cn(
                          'rounded-full px-3 py-1 text-xs transition-colors',
                          active
                            ? 'bg-[#FFE500] font-bold text-[#0D0919]'
                            : 'font-semibold text-[#A49FBE] hover:text-[#F5F2F9]',
                        )}
                      >
                        {opt.label} ({opt.shortUnit}
                        {!opt.higherIsBetter ? ' ↓' : ''})
                      </button>
                    )
                  })}
                </div>
              )}
            </div>

            {!error && (
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-xs sm:text-[13px]">
                {filterSummaryText && (
                  <span
                    className={cn(
                      'font-medium',
                      hasActiveHardwareFilters
                        ? 'text-[#C4B5FD]'
                        : 'text-[#A49FBE]',
                    )}
                  >
                    {filterSummaryText}
                  </span>
                )}
                {data && (
                  <span
                    className={cn(
                      'inline-flex items-center rounded-full border px-2 py-0.5 font-mono text-[11px] font-semibold leading-none',
                      higherIsBetter
                        ? 'border-[#3DDC97]/25 bg-[#3DDC97]/10 text-[#3DDC97]'
                        : 'border-[#FFE500]/30 bg-[#FFE500]/10 text-[#FFE500]',
                    )}
                  >
                    {higherIsBetter ? 'maior é melhor' : 'menor é melhor'}
                  </span>
                )}
                {hasActiveHardwareFilters && (
                  <button
                    type="button"
                    onClick={handleClearFilters}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#3A2F5C] bg-[#241B3D] px-3 py-1 text-xs font-semibold text-[#F5F2F9] transition-colors hover:border-[#FFE500]/50 hover:text-[#FFE500]"
                  >
                    <X className="size-3 text-[#FFE500]" aria-hidden="true" />
                    Limpar filtros
                  </button>
                )}
              </div>
            )}
          </div>
        </section>

        {/* Main Data Area */}
        {loading && !data ? (
          <RankingSkeleton />
        ) : error ? (
          <RankingErrorState
            message={error.message}
            retryAfter={error.retryAfter}
            onRetry={() => setReloadNonce((n) => n + 1)}
          />
        ) : !data || data.items.length === 0 ? (
          <RankingEmptyState
            hasFilters={hasActiveHardwareFilters}
            onClearFilters={handleClearFilters}
          />
        ) : (
          <div
            className={cn(
              'flex flex-col gap-6 transition-opacity duration-200',
              loading && 'pointer-events-none opacity-60',
            )}
          >
            {/* Top 3 Podium (shown on Page 1) */}
            {podium.length > 0 && (
              <>
                {/* Desktop & Tablet 3-Column Podium */}
                <section
                  aria-label="Pódio dos 3 melhores resultados"
                  className="hidden gap-4 md:grid md:grid-cols-3"
                >
                  {podium.map((entry, idx) => {
                    const medal =
                      idx === 0
                        ? {
                            label: '1º LUGAR',
                            circle:
                              'bg-gradient-to-br from-[#FFF066] to-[#E6B800] text-[#0D0919]',
                            labelColor: 'text-[#FFE500]',
                            scoreColor: 'text-[#FFE500]',
                            card: 'border-[#FFE500]/45 bg-gradient-to-br from-[#271E3E] via-[#171127] to-[#1A142D] shadow-[0_14px_36px_-14px_rgba(255,229,0,0.22)]',
                          }
                        : idx === 1
                          ? {
                              label: '2º LUGAR',
                              circle:
                                'bg-gradient-to-br from-[#E2E0EC] to-[#A9A4BD] text-[#0D0919]',
                              labelColor: 'text-[#C9C6DA]',
                              scoreColor: 'text-[#F5F2F9]',
                              card: 'border-[#C9C6DA]/30 bg-gradient-to-br from-[#211A36] to-[#161025]',
                            }
                          : {
                              label: '3º LUGAR',
                              circle:
                                'bg-gradient-to-br from-[#F0A976] to-[#B86B35] text-[#0D0919]',
                              labelColor: 'text-[#E0915A]',
                              scoreColor: 'text-[#F5F2F9]',
                              card: 'border-[#E0915A]/35 bg-gradient-to-br from-[#24192E] to-[#161025]',
                            }
                    const hwChips = formatHardwareChips(entry.hardware)

                    return (
                      <article
                        key={`${entry.position}-${entry.model.slug}-${entry.finishedAt}`}
                        className={cn(
                          'flex min-w-0 flex-col justify-between gap-4 rounded-[18px] border p-6 transition-transform duration-150 hover:-translate-y-0.5',
                          medal.card,
                        )}
                      >
                        <div className="flex min-w-0 flex-col gap-4">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2.5">
                              <span
                                className={cn(
                                  'flex size-[34px] shrink-0 items-center justify-center rounded-full text-base font-extrabold',
                                  medal.circle,
                                )}
                              >
                                {entry.position}
                              </span>
                              <span
                                className={cn(
                                  'font-mono text-xs font-bold tracking-widest',
                                  medal.labelColor,
                                )}
                              >
                                {medal.label}
                              </span>
                            </div>
                            <PowerBadge power={entry.power} />
                          </div>

                          <div className="flex min-w-0 flex-col gap-1.5">
                            <div className="flex flex-wrap items-center gap-2">
                              {entry.user ? (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setSelectedUser(entry.user!.username)
                                  }
                                  className="max-w-full break-words text-left text-xl font-extrabold tracking-tight text-[#F5F2F9] underline-offset-4 hover:text-[#FFE500] hover:underline"
                                >
                                  {entry.user.username}
                                </button>
                              ) : (
                                <span className="text-xl font-bold italic text-[#A49FBE]">
                                  Anônimo
                                </span>
                              )}
                              <span className="shrink-0 rounded-full border border-[#3A2F5C] bg-[#261E3F] px-2.5 py-0.5 text-[11px] font-semibold text-[#C4B5FD]">
                                {entry.hardware.type === 'desktop'
                                  ? 'Desktop'
                                  : 'Notebook'}
                              </span>
                            </div>

                            <button
                              type="button"
                              onClick={() =>
                                setSelectedModel({
                                  slug: entry.model.slug,
                                  name: entry.model.displayName,
                                })
                              }
                              className="max-w-full whitespace-normal break-words text-left text-sm font-medium leading-snug text-[#D8D2EC] underline decoration-[#D8D2EC]/50 underline-offset-4 transition-colors hover:text-[#FFE500] hover:decoration-[#FFE500]"
                            >
                              {entry.model.displayName}
                            </button>

                            <p className="break-words text-[13px] leading-snug text-[#A49FBE]">
                              {formatCpuShort(entry.hardware.cpuName)} ·{' '}
                              {normalizeGpuLabel(entry.hardware.gpuName)}
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-baseline justify-between gap-2 border-t border-white/[0.08] pt-3">
                          <div className="flex items-baseline gap-1.5">
                            <span
                              className={cn(
                                'font-mono text-[32px] font-extrabold tabular-nums leading-none -tracking-wide',
                                medal.scoreColor,
                              )}
                            >
                              {formatScoreValue(entry.score, activeUnit)}
                            </span>
                            <span className="text-[13px] font-medium text-[#A49FBE]">
                              {formatUnitLabel(activeUnit, true)}
                            </span>
                          </div>
                          {hwChips && (
                            <span className="rounded-full border border-[#352C51] bg-[#241B3D] px-2.5 py-1 font-mono text-[11px] font-semibold text-[#E2DCF5]">
                              {hwChips}
                            </span>
                          )}
                        </div>
                      </article>
                    )
                  })}
                </section>

                {/* Mobile Podium: Featured 1st + Compact 2nd & 3rd */}
                <section
                  aria-label="Pódio dos 3 melhores resultados"
                  className="flex flex-col gap-2.5 md:hidden"
                >
                  {podium[0] && (
                    <article className="flex flex-col gap-3 rounded-2xl border border-[#FFE500]/45 bg-gradient-to-br from-[#271E3E] to-[#171127] p-4">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="flex size-7 items-center justify-center rounded-full bg-gradient-to-br from-[#FFF066] to-[#E6B800] text-sm font-extrabold text-[#0D0919]">
                            {podium[0].position}
                          </span>
                          <span className="font-mono text-[11px] font-bold tracking-[0.08em] text-[#FFE500]">
                            1º LUGAR
                          </span>
                        </div>
                        <PowerBadge power={podium[0].power} />
                      </div>

                      <div className="flex min-w-0 flex-col gap-1">
                        <div className="flex flex-wrap items-center gap-2">
                          {podium[0].user ? (
                            <button
                              type="button"
                              onClick={() =>
                                setSelectedUser(podium[0]!.user!.username)
                              }
                              className="max-w-full break-words text-left text-[17px] font-extrabold text-[#F5F2F9]"
                            >
                              {podium[0].user.username}
                            </button>
                          ) : (
                            <span className="text-[17px] font-bold italic text-[#A49FBE]">
                              Anônimo
                            </span>
                          )}
                          <span className="shrink-0 rounded-full border border-[#3A2F5C] bg-[#261E3F] px-2 py-0.5 text-[10px] font-semibold text-[#C4B5FD]">
                            {podium[0].hardware.type === 'desktop'
                              ? 'Desktop'
                              : 'Notebook'}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setSelectedModel({
                              slug: podium[0]!.model.slug,
                              name: podium[0]!.model.displayName,
                            })
                          }
                          className="max-w-full whitespace-normal break-words text-left text-[13px] font-medium leading-snug text-[#D8D2EC] underline underline-offset-2"
                        >
                          {podium[0].model.displayName}
                        </button>
                        <p className="break-words text-xs leading-snug text-[#A49FBE]">
                          {formatCpuShort(podium[0].hardware.cpuName)} ·{' '}
                          {normalizeGpuLabel(podium[0].hardware.gpuName)}
                        </p>
                      </div>

                      <div className="flex items-baseline justify-between gap-2 border-t border-white/[0.08] pt-2.5">
                        <div className="flex items-baseline gap-1.5">
                          <span className="font-mono text-[26px] font-extrabold tabular-nums leading-none text-[#FFE500]">
                            {formatScoreValue(podium[0].score, activeUnit)}
                          </span>
                          <span className="text-xs font-medium text-[#A49FBE]">
                            {formatUnitLabel(activeUnit)}
                          </span>
                        </div>
                        {formatHardwareChips(podium[0].hardware) && (
                          <span className="rounded-full border border-[#352C51] bg-[#241B3D] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#E2DCF5]">
                            {formatHardwareChips(podium[0].hardware)}
                          </span>
                        )}
                      </div>
                    </article>
                  )}

                  {podium.length > 1 && (
                    <div className="grid grid-cols-2 gap-2.5">
                      {podium.slice(1, 3).map((entry, idx) => {
                        const isSecond = idx === 0
                        return (
                          <article
                            key={`${entry.position}-${entry.model.slug}-${entry.finishedAt}`}
                            className={cn(
                              'flex min-w-0 flex-col justify-between gap-2.5 rounded-[14px] border bg-[#1B1430] p-3',
                              isSecond
                                ? 'border-[#C9C6DA]/30'
                                : 'border-[#E0915A]/30',
                            )}
                          >
                            <div className="flex min-w-0 flex-col gap-2">
                              <div className="flex items-center gap-1.5">
                                <span
                                  className={cn(
                                    'flex size-[22px] shrink-0 items-center justify-center rounded-full text-xs font-extrabold text-[#0D0919]',
                                    isSecond ? 'bg-[#C9C6DA]' : 'bg-[#E0915A]',
                                  )}
                                >
                                  {entry.position}
                                </span>
                                <span
                                  className={cn(
                                    'font-mono text-[10px] font-bold',
                                    isSecond
                                      ? 'text-[#C9C6DA]'
                                      : 'text-[#E0915A]',
                                  )}
                                >
                                  {isSecond ? '2º LUGAR' : '3º LUGAR'}
                                </span>
                              </div>
                              <div className="flex min-w-0 flex-col gap-0.5">
                                {entry.user ? (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setSelectedUser(entry.user!.username)
                                    }
                                    className="max-w-full break-words text-left text-sm font-bold text-[#F5F2F9]"
                                  >
                                    {entry.user.username}
                                  </button>
                                ) : (
                                  <span className="truncate text-sm font-semibold italic text-[#A49FBE]">
                                    Anônimo
                                  </span>
                                )}
                                <button
                                  type="button"
                                  onClick={() =>
                                    setSelectedModel({
                                      slug: entry.model.slug,
                                      name: entry.model.displayName,
                                    })
                                  }
                                  className="max-w-full whitespace-normal break-words text-left text-[11px] leading-snug text-[#A49FBE] underline decoration-[#A49FBE]/40 underline-offset-2"
                                >
                                  {entry.model.displayName}
                                </button>
                              </div>
                            </div>
                            <div className="flex items-baseline gap-1 font-mono text-lg font-extrabold tabular-nums text-[#F5F2F9]">
                              <span>
                                {formatScoreValue(entry.score, activeUnit)}
                              </span>
                              <span className="font-sans text-[11px] font-medium text-[#A49FBE]">
                                {formatUnitLabel(activeUnit)}
                              </span>
                            </div>
                          </article>
                        )
                      })}
                    </div>
                  )}
                </section>
              </>
            )}

            {/* Ranked List (4th+ on Page 1, all items on Page 2+) */}
            {listItems.length > 0 && (
              <section
                aria-label="Lista completa de resultados"
                className="flex flex-col gap-2"
              >
                {/* Desktop Column Header */}
                <div className="hidden items-center gap-4 px-5 pb-1 text-xs font-semibold text-[#7C7599] md:flex">
                  <div className="w-[52px] shrink-0">Pos.</div>
                  <div className="min-w-0 flex-1">Quem enviou</div>
                  <div className="w-[148px] shrink-0">Hardware</div>
                  <div className="w-[128px] shrink-0">Modo</div>
                  <div className="w-[148px] shrink-0 text-right">Nota</div>
                </div>

                {/* Mobile Column Header */}
                <div className="flex items-center justify-between px-1 text-[11px] font-semibold text-[#7C7599] md:hidden">
                  <span>Pos. · Quem enviou</span>
                  <span>Nota</span>
                </div>

                {listItems.map((entry, idx) => {
                  const hwChips = formatHardwareChips(entry.hardware)
                  return (
                    <article
                      key={`${entry.position}-${entry.model.slug}-${entry.finishedAt}-${idx}`}
                      className="flex items-center gap-3 rounded-xl border border-[#292141] bg-[#1B1430] px-3.5 py-3 transition-colors hover:border-[#3A2F5C] hover:bg-[#201838] md:gap-4 md:rounded-[14px] md:px-5 md:py-3.5"
                    >
                      {/* Position */}
                      <div className="w-6 shrink-0 font-mono text-sm font-bold tabular-nums text-[#A49FBE] md:w-[52px] md:text-base">
                        {entry.position}
                      </div>

                      {/* User + Model + CPU/GPU */}
                      <div className="flex min-w-0 flex-1 flex-col gap-1">
                        <div className="flex flex-wrap items-center gap-2">
                          {entry.user ? (
                            <button
                              type="button"
                              onClick={() =>
                                setSelectedUser(entry.user!.username)
                              }
                              className="truncate text-left text-[13px] font-bold text-[#F5F2F9] underline-offset-2 hover:text-[#FFE500] hover:underline md:text-[15px]"
                            >
                              {entry.user.username}
                            </button>
                          ) : (
                            <span className="text-[13px] font-semibold italic text-[#A49FBE] md:text-[15px]">
                              Anônimo
                            </span>
                          )}
                          <span className="rounded-full border border-[#352C51] bg-[#241B3D] px-2 py-0.5 text-[10px] font-medium text-[#C4B5FD] md:text-[11px]">
                            {entry.hardware.type === 'desktop'
                              ? 'Desktop'
                              : 'Notebook'}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 text-[11px] leading-snug text-[#A49FBE] md:text-[13px]">
                          <button
                            type="button"
                            onClick={() =>
                              setSelectedModel({
                                slug: entry.model.slug,
                                name: entry.model.displayName,
                              })
                            }
                            className="max-w-full whitespace-normal break-words text-left font-medium text-[#C4B5FD] underline decoration-[#C4B5FD]/40 underline-offset-2 transition-colors hover:text-[#FFE500] hover:decoration-[#FFE500]"
                          >
                            {entry.model.displayName}
                          </button>
                          <span className="break-words">
                            · {formatCpuShort(entry.hardware.cpuName)} ·{' '}
                            {normalizeGpuLabel(entry.hardware.gpuName)}
                          </span>
                        </div>
                      </div>

                      {/* Desktop Hardware Lane */}
                      <div className="hidden w-[148px] shrink-0 items-center md:flex">
                        {hwChips ? (
                          <span className="rounded-full border border-[#352C51] bg-[#241B3D] px-2.5 py-1 font-mono text-[11px] font-semibold text-[#E2DCF5]">
                            {hwChips}
                          </span>
                        ) : (
                          <span className="font-mono text-xs text-[#5E5778]">
                            —
                          </span>
                        )}
                      </div>

                      {/* Desktop Power Mode Lane */}
                      <div className="hidden w-[128px] shrink-0 items-center md:flex">
                        <PowerBadge power={entry.power} />
                      </div>

                      {/* Score Lane */}
                      <div className="flex shrink-0 flex-col items-end gap-0.5 md:w-[148px] md:flex-row md:items-baseline md:justify-end md:gap-1.5">
                        <span className="font-mono text-[15px] font-bold tabular-nums text-[#F5F2F9] md:text-lg">
                          {formatScoreValue(entry.score, activeUnit)}
                        </span>
                        <span className="hidden text-xs font-medium text-[#A49FBE] md:inline">
                          {formatUnitLabel(activeUnit)}
                        </span>
                        <span className="md:hidden">
                          <PowerBadge power={entry.power} compact />
                        </span>
                      </div>
                    </article>
                  )
                })}
              </section>
            )}

            {/* Pagination */}
            {data.total > 0 && (
              <nav
                aria-label="Paginação do ranking"
                className="flex flex-col items-center justify-between gap-3 pt-2 sm:flex-row"
              >
                <p className="text-[13px] text-[#A49FBE]">
                  Mostrando{' '}
                  <strong className="font-semibold text-[#F5F2F9]">
                    {rangeStart}–{rangeEnd}
                  </strong>{' '}
                  de{' '}
                  <strong className="font-semibold text-[#F5F2F9]">
                    {data.total}
                  </strong>{' '}
                  {data.total === 1 ? 'computador' : 'computadores'}
                </p>

                {totalPages > 1 && (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={data.page <= 1}
                      onClick={() =>
                        handlePageChange(Math.max(1, data.page - 1))
                      }
                      className="inline-flex h-9 items-center gap-1 rounded-[10px] border border-[#292141] bg-[#1B1430] px-3 text-[13px] font-semibold text-[#F5F2F9] transition-colors hover:border-[#4A2F86] disabled:cursor-not-allowed disabled:border-[#241B3D] disabled:bg-[#151026] disabled:text-[#5E5778]"
                    >
                      <ChevronLeft className="size-4" aria-hidden="true" />
                      <span>Anterior</span>
                    </button>

                    <div className="hidden items-center gap-1.5 sm:flex">
                      {buildPageNumbers(data.page, totalPages).map(
                        (item, idx) =>
                          item === '...' ? (
                            <span
                              key={`ellipsis-${idx}`}
                              className="flex size-9 items-center justify-center text-sm text-[#7C7599]"
                            >
                              …
                            </span>
                          ) : (
                            <button
                              key={item}
                              type="button"
                              aria-current={
                                item === data.page ? 'page' : undefined
                              }
                              onClick={() => handlePageChange(item)}
                              className={cn(
                                'flex size-9 items-center justify-center rounded-[10px] font-mono text-[13px] font-bold transition-colors',
                                item === data.page
                                  ? 'bg-[#FFE500] text-[#0D0919]'
                                  : 'border border-[#292141] bg-[#1B1430] text-[#F5F2F9] hover:border-[#4A2F86]',
                              )}
                            >
                              {item}
                            </button>
                          ),
                      )}
                    </div>

                    <button
                      type="button"
                      disabled={data.page >= totalPages}
                      onClick={() =>
                        handlePageChange(Math.min(totalPages, data.page + 1))
                      }
                      className="inline-flex h-9 items-center gap-1 rounded-[10px] border border-[#352C51] bg-[#1B1430] px-3 text-[13px] font-semibold text-[#F5F2F9] transition-colors hover:border-[#4A2F86] disabled:cursor-not-allowed disabled:border-[#241B3D] disabled:bg-[#151026] disabled:text-[#5E5778]"
                    >
                      <span>Próxima</span>
                      <ChevronRight className="size-4" aria-hidden="true" />
                    </button>
                  </div>
                )}
              </nav>
            )}
          </div>
        )}

        {/* Submit / Download CTA Banner */}
        <section className="mt-2 flex flex-col items-start justify-between gap-5 rounded-[18px] border border-[#3A2A66] bg-gradient-to-br from-[#21163A] to-[#161028] p-6 sm:flex-row sm:items-center sm:px-7">
          <div className="flex items-start gap-4 sm:items-center">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-[#FFE500]/30 bg-[#FFE500]/[0.12] text-[#FFE500]">
              <FlaskConical className="size-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-base font-bold text-[#F5F2F9]">
                Quer ver o seu notebook ou PC neste ranking?
              </h2>
              <p className="mt-0.5 text-pretty text-[13px] text-[#A49FBE]">
                Rode os testes no Bench Labs para Windows e compartilhe a melhor
                nota da sua máquina com a comunidade.
              </p>
            </div>
          </div>

          <div className="flex w-full flex-col gap-2.5 sm:w-auto sm:shrink-0 sm:flex-row sm:items-center">
            <Link
              href="/bench-labs"
              className="inline-flex h-[42px] items-center justify-center whitespace-nowrap rounded-xl border border-[#352C51] bg-[#241B3D] px-4 text-[13px] font-semibold text-[#F5F2F9] transition-colors hover:border-[#4A2F86] hover:bg-[#2D224A]"
            >
              Conhecer o app
            </Link>
            {BENCH_LABS_DOWNLOAD_URL && (
              <a
                href={BENCH_LABS_DOWNLOAD_URL}
                download="Bench-Labs.exe"
                className="inline-flex h-[42px] items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[#FFE500] px-4 text-[13px] font-bold text-[#0D0919] transition-[background-color,transform] hover:bg-[#FFF05C] active:scale-[0.98]"
              >
                <Download className="size-4 shrink-0" aria-hidden="true" />
                Baixar Bench Labs
              </a>
            )}
          </div>
        </section>
      </div>

      {/* Interactive Drill-Down Drawers */}
      <ModelDetailDrawer
        slug={selectedModel?.slug ?? null}
        initialName={selectedModel?.name}
        activeTestCode={filters.test}
        boardEntries={data?.items ?? []}
        onClose={() => setSelectedModel(null)}
        onSelectUser={(username) => {
          setSelectedModel(null)
          setSelectedUser(username)
        }}
      />

      <UserProfileDrawer
        username={selectedUser}
        onClose={() => setSelectedUser(null)}
        onSelectModel={(slug, displayName) => {
          setSelectedUser(null)
          setSelectedModel({ slug, name: displayName })
        }}
      />
    </main>
  )
}
