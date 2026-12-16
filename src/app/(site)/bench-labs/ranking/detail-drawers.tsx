'use client'

import {
  AlertCircle,
  ArrowRight,
  Cpu,
  FlaskConical,
  Gamepad2,
  Laptop,
  Monitor,
  RefreshCw,
  User as UserIcon,
} from 'lucide-react'
import Link from 'next/link'
import * as React from 'react'

import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import {
  formatScoreValue,
  formatUnitLabel,
  formatVariantLabel,
  getScoreMeta,
  getTestMeta,
  normalizeGpuLabel,
  type BenchLabsModelBucket,
  type LeaderboardEntry,
  type ModelDetailResponse,
  type UserProfileResponse,
} from '@/lib/bench-labs-catalog'
import { cn } from '@/lib/utils'

const MODEL_BUCKETS: { value: BenchLabsModelBucket; label: string }[] = [
  { value: 'plugged', label: 'Na tomada' },
  { value: 'battery', label: 'Na bateria' },
]

interface ModelDetailDrawerProps {
  slug: string | null
  initialName?: string
  activeTestCode: string
  boardEntries: LeaderboardEntry[]
  onClose: () => void
  onSelectUser: (username: string) => void
}

export function ModelDetailDrawer({
  slug,
  initialName,
  activeTestCode,
  boardEntries,
  onClose,
  onSelectUser,
}: ModelDetailDrawerProps) {
  const [bucket, setBucket] = React.useState<BenchLabsModelBucket>('plugged')
  const [data, setData] = React.useState<ModelDetailResponse | null>(null)
  const [loading, setLoading] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const [reloadNonce, setReloadNonce] = React.useState(0)

  React.useEffect(() => {
    if (!slug) return
    const controller = new AbortController()
    setLoading(true)
    setError(null)

    fetch(
      `/api/bench-labs/models/${encodeURIComponent(slug)}?bucket=${encodeURIComponent(bucket)}`,
      { signal: controller.signal },
    )
      .then(async (res) => {
        const body = (await res.json()) as ModelDetailResponse & {
          message?: string
        }
        if (!res.ok) {
          throw new Error(
            body.message || 'Não foi possível carregar este modelo.',
          )
        }
        setData(body)
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === 'AbortError') return
        setError(
          err instanceof Error
            ? err.message
            : 'Não foi possível carregar este modelo.',
        )
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })

    return () => controller.abort()
  }, [slug, bucket, reloadNonce])

  React.useEffect(() => {
    if (!slug) {
      setData(null)
      setError(null)
      setBucket('plugged')
    }
  }, [slug])

  const topContributors = React.useMemo(() => {
    if (!slug) return []
    return boardEntries.filter((e) => e.model.slug === slug).slice(0, 3)
  }, [boardEntries, slug])

  // Keep only the highest testVersion per (test, variant) as recommended by §7.4.
  const dedupedTests = React.useMemo(() => {
    if (!data) return []
    const byKey = new Map<
      string,
      ModelDetailResponse['tests']['items'][number]
    >()
    for (const item of data.tests.items) {
      const k = `${item.test}::${item.variant}`
      const existing = byKey.get(k)
      if (!existing || item.testVersion > existing.testVersion) {
        byKey.set(k, item)
      }
    }
    return Array.from(byKey.values()).sort((a, b) => {
      if (a.test === activeTestCode && b.test !== activeTestCode) return -1
      if (b.test === activeTestCode && a.test !== activeTestCode) return 1
      return b.machines - a.machines
    })
  }, [data, activeTestCode])

  const model = data?.model
  const isNotebook = (model?.type || '').toUpperCase() !== 'DESKTOP'
  const shortGpu = model ? normalizeGpuLabel(model.gpuName) : null

  return (
    <Sheet open={Boolean(slug)} onOpenChange={(open) => !open && onClose()}>
      <SheetContent
        side="right"
        className="flex w-full flex-col gap-0 overflow-hidden border-l border-[#352C51] bg-[#130D22] p-0 text-[#F5F2F9] sm:max-w-[540px] [&>button]:right-5 [&>button]:top-5 [&>button]:flex [&>button]:size-9 [&>button]:items-center [&>button]:justify-center [&>button]:rounded-[10px] [&>button]:border [&>button]:border-[#292141] [&>button]:bg-[#1B1430] [&>button]:text-[#A49FBE] [&>button]:opacity-100 [&>button]:hover:border-[#4A2F86] [&>button]:hover:text-[#F5F2F9]"
      >
        <SheetHeader className="shrink-0 space-y-1.5 border-b border-[#292141] px-6 pb-5 pr-16 pt-6 text-left">
          <div className="flex items-center gap-2">
            <span className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-[#C4B5FD]">
              Modelo da comunidade
            </span>
            {model && (
              <span className="inline-flex items-center gap-1 rounded-full border border-[#352C51] bg-[#241B3D] px-2 py-0.5 text-[11px] font-semibold text-[#FFE500]">
                {isNotebook ? (
                  <Laptop className="size-3" aria-hidden="true" />
                ) : (
                  <Monitor className="size-3" aria-hidden="true" />
                )}
                {isNotebook ? 'Notebook' : 'Desktop'}
              </span>
            )}
          </div>
          <SheetTitle className="text-left text-2xl font-extrabold tracking-tight text-[#F5F2F9]">
            {model?.displayName ?? initialName ?? 'Carregando modelo…'}
          </SheetTitle>
          <SheetDescription className="text-left text-[13px] text-[#A49FBE]">
            {model
              ? `${model.manufacturer ? `${model.manufacturer} · ` : ''}${model.machines} ${model.machines === 1 ? 'máquina avaliada' : 'máquinas distintas avaliadas'} na comunidade`
              : 'Consultando ficha e medianas da comunidade'}
          </SheetDescription>
        </SheetHeader>

        <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-6 py-5">
          {loading && !data ? (
            <div className="flex flex-col gap-4">
              <div className="h-32 animate-pulse rounded-[14px] border border-[#292141] bg-[#1B1430]" />
              <div className="h-10 animate-pulse rounded-xl bg-[#1B1430]" />
              <div className="h-16 animate-pulse rounded-xl bg-[#1B1430]" />
              <div className="h-16 animate-pulse rounded-xl bg-[#1B1430]" />
            </div>
          ) : error ? (
            <div className="flex flex-col items-center justify-center gap-3 rounded-[14px] border border-[#FF5C7A]/30 bg-[#1B1430] px-5 py-8 text-center">
              <AlertCircle
                className="size-6 text-[#FF5C7A]"
                aria-hidden="true"
              />
              <p className="text-sm font-semibold text-[#F5F2F9]">{error}</p>
              <button
                type="button"
                onClick={() => setReloadNonce((n) => n + 1)}
                className="inline-flex h-9 items-center gap-2 rounded-[10px] bg-[#7B3FE4] px-4 text-xs font-bold text-white transition-colors hover:bg-[#8C54EE]"
              >
                <RefreshCw className="size-3.5" aria-hidden="true" />
                Tentar novamente
              </button>
            </div>
          ) : model ? (
            <>
              {/* Common Hardware */}
              <div className="flex flex-col gap-3 rounded-[14px] border border-[#292141] bg-[#1B1430] p-4">
                <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-[#7C7599]">
                  Configuração mais comum
                </p>
                <dl className="flex flex-col gap-2 text-[13px]">
                  <div className="flex items-start justify-between gap-4">
                    <dt className="shrink-0 text-[#A49FBE]">Processador</dt>
                    <dd className="text-right font-semibold text-[#F5F2F9]">
                      {model.cpuName}
                    </dd>
                  </div>
                  <div className="flex items-start justify-between gap-4">
                    <dt className="shrink-0 text-[#A49FBE]">Placa de vídeo</dt>
                    <dd className="text-right font-semibold text-[#F5F2F9]">
                      {model.gpuName}
                      {model.common.gpuTgpW
                        ? ` · ${model.common.gpuTgpW} W`
                        : ''}
                    </dd>
                  </div>
                  {(model.common.ramGb || model.common.storageGb) && (
                    <div className="flex items-start justify-between gap-4">
                      <dt className="shrink-0 text-[#A49FBE]">
                        Memória &amp; SSD
                      </dt>
                      <dd className="text-right font-mono text-xs font-semibold text-[#E2DCF5]">
                        {[
                          model.common.ramGb
                            ? `${model.common.ramGb} GB RAM`
                            : null,
                          model.common.storageGb
                            ? model.common.storageGb >= 1000
                              ? `${Math.round((model.common.storageGb / 1000) * 10) / 10} TB SSD`
                              : `${model.common.storageGb} GB SSD`
                            : null,
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </dd>
                    </div>
                  )}
                </dl>
              </div>

              {/* Median scores across tests */}
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-[#F5F2F9]">
                    Medianas por teste
                  </h3>
                  <span className="font-mono text-[11px] text-[#7C7599]">
                    faixa P25–P75
                  </span>
                </div>

                <div
                  role="tablist"
                  aria-label="Energia do modelo"
                  className="flex items-center gap-1 rounded-xl border border-[#292141] bg-[#1B1430] p-1"
                >
                  {MODEL_BUCKETS.filter(
                    // Desktops never run on battery.
                    (b) =>
                      b.value !== 'battery' || data?.model.type !== 'DESKTOP',
                  ).map((b) => {
                    const active = bucket === b.value
                    return (
                      <button
                        key={b.value}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setBucket(b.value)}
                        className={cn(
                          'flex h-8 flex-1 items-center justify-center rounded-lg text-xs transition-colors',
                          active
                            ? 'bg-[#7B3FE4] font-bold text-white'
                            : 'font-medium text-[#A49FBE] hover:text-[#F5F2F9]',
                        )}
                      >
                        {b.label}
                      </button>
                    )
                  })}
                </div>

                {loading ? (
                  <div className="flex flex-col gap-2">
                    <div className="h-16 animate-pulse rounded-xl bg-[#1B1430]" />
                    <div className="h-16 animate-pulse rounded-xl bg-[#1B1430]" />
                  </div>
                ) : dedupedTests.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-[#352C51] bg-[#1B1430] px-4 py-6 text-center text-xs text-[#A49FBE]">
                    Nenhum resultado aceito nesta condição de energia ainda.
                  </div>
                ) : (
                  <div className="flex flex-col gap-2">
                    {dedupedTests.map((item) => {
                      const meta = getTestMeta(item.test)
                      const unit = item.unit || meta.primaryScore.shortUnit
                      const isCurrent = item.test === activeTestCode
                      const variantLabel = formatVariantLabel(item.variant)
                      return (
                        <div
                          key={`${item.test}-${item.variant}-${item.testVersion}`}
                          className={cn(
                            'flex items-center justify-between gap-3 rounded-xl border bg-[#1B1430] px-3.5 py-3',
                            isCurrent
                              ? 'border-[#FFE500]/35'
                              : 'border-[#292141]',
                          )}
                        >
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-[13px] font-bold text-[#F5F2F9]">
                                {meta.label}
                                {variantLabel ? ` · ${variantLabel}` : ''}
                              </span>
                              {item.fewResults && (
                                <span className="rounded-full bg-[#FF8A3D]/15 px-2 py-0.5 text-[10px] font-semibold text-[#FF8A3D]">
                                  poucos testes
                                </span>
                              )}
                            </div>
                            <p className="mt-0.5 font-mono text-[11px] text-[#A49FBE]">
                              {item.machines}{' '}
                              {item.machines === 1 ? 'máquina' : 'máquinas'} ·
                              P25 {formatScoreValue(item.p25, unit)} – P75{' '}
                              {formatScoreValue(item.p75, unit)}
                              {!item.higherIsBetter ? ' · menor é melhor' : ''}
                            </p>
                          </div>
                          <div className="flex shrink-0 items-baseline gap-1">
                            <span
                              className={cn(
                                'font-mono font-extrabold tabular-nums',
                                isCurrent
                                  ? 'text-lg text-[#FFE500]'
                                  : 'text-base text-[#F5F2F9]',
                              )}
                            >
                              {formatScoreValue(item.median, unit)}
                            </span>
                            <span className="text-[11px] font-medium text-[#A49FBE]">
                              {formatUnitLabel(unit)}
                            </span>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>

              {/* Top contributors in current board */}
              {topContributors.length > 0 && (
                <div className="flex flex-col gap-2.5">
                  <h3 className="text-sm font-bold text-[#F5F2F9]">
                    Melhores envios deste modelo no ranking atual
                  </h3>
                  <div className="flex flex-col gap-2">
                    {topContributors.map((entry, idx) => {
                      const testMeta = getTestMeta(activeTestCode)
                      const unit = testMeta.primaryScore.shortUnit
                      const medalClass =
                        idx === 0
                          ? 'bg-[#FFE500] text-[#0D0919]'
                          : idx === 1
                            ? 'bg-[#C9C6DA] text-[#0D0919]'
                            : 'bg-[#E0915A] text-[#0D0919]'
                      return (
                        <div
                          key={`${entry.position}-${entry.finishedAt}`}
                          className="flex items-center justify-between gap-3 rounded-[10px] border border-[#292141] bg-[#1B1430] px-3.5 py-2.5"
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            <span
                              className={cn(
                                'flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-extrabold',
                                medalClass,
                              )}
                            >
                              {entry.position}
                            </span>
                            {entry.user ? (
                              <button
                                type="button"
                                onClick={() =>
                                  onSelectUser(entry.user!.username)
                                }
                                className="truncate text-[13px] font-bold text-[#F5F2F9] underline-offset-2 hover:text-[#FFE500] hover:underline"
                              >
                                {entry.user.username}
                              </button>
                            ) : (
                              <span className="text-[13px] italic text-[#A49FBE]">
                                Anônimo
                              </span>
                            )}
                          </div>
                          <span
                            className={cn(
                              'shrink-0 font-mono text-[13px] font-bold tabular-nums',
                              idx === 0 ? 'text-[#FFE500]' : 'text-[#F5F2F9]',
                            )}
                          >
                            {formatScoreValue(entry.score, unit)}{' '}
                            {formatUnitLabel(unit)}
                          </span>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}
            </>
          ) : null}
        </div>

        {/* Footer CTA */}
        <div className="shrink-0 border-t border-[#292141] bg-[#130D22] px-6 py-4">
          <Link
            href={isNotebook ? '/notebooks' : '/benchmarks'}
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#FFE500] px-4 text-[13px] font-bold text-[#0D0919] transition-[background-color,transform] hover:bg-[#FFF05C] active:scale-[0.98]"
          >
            <span>
              {isNotebook && shortGpu
                ? `Ver ofertas de notebooks no Bench Promos`
                : 'Explorar benchmarks e ofertas no Bench Promos'}
            </span>
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
          <p className="mt-2 text-center text-xs text-[#7C7599]">
            Clique em um nome de usuário para ver todos os testes enviados por
            ele
          </p>
        </div>
      </SheetContent>
    </Sheet>
  )
}

interface UserProfileDrawerProps {
  username: string | null
  onClose: () => void
  onSelectModel: (slug: string, displayName: string) => void
}

export function UserProfileDrawer({
  username,
  onClose,
  onSelectModel,
}: UserProfileDrawerProps) {
  const [data, setData] = React.useState<UserProfileResponse | null>(null)
  const [loading, setLoading] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const [reloadNonce, setReloadNonce] = React.useState(0)

  React.useEffect(() => {
    if (!username) {
      setData(null)
      setError(null)
      return
    }
    const controller = new AbortController()
    setLoading(true)
    setError(null)

    fetch(`/api/bench-labs/users/${encodeURIComponent(username)}`, {
      signal: controller.signal,
    })
      .then(async (res) => {
        const body = (await res.json()) as UserProfileResponse & {
          message?: string
        }
        if (!res.ok) {
          throw new Error(
            body.message || 'Não foi possível carregar este perfil.',
          )
        }
        setData(body)
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === 'AbortError') return
        setError(
          err instanceof Error
            ? err.message
            : 'Não foi possível carregar este perfil.',
        )
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })

    return () => controller.abort()
  }, [username, reloadNonce])

  const formatDate = (iso: string) => {
    const parsed = new Date(iso)
    if (Number.isNaN(parsed.getTime())) return ''
    return new Intl.DateTimeFormat('pt-BR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(parsed)
  }

  return (
    <Sheet open={Boolean(username)} onOpenChange={(open) => !open && onClose()}>
      <SheetContent
        side="right"
        className="flex w-full flex-col gap-0 overflow-hidden border-l border-[#352C51] bg-[#130D22] p-0 text-[#F5F2F9] sm:max-w-[540px] [&>button]:right-5 [&>button]:top-5 [&>button]:flex [&>button]:size-9 [&>button]:items-center [&>button]:justify-center [&>button]:rounded-[10px] [&>button]:border [&>button]:border-[#292141] [&>button]:bg-[#1B1430] [&>button]:text-[#A49FBE] [&>button]:opacity-100 [&>button]:hover:border-[#4A2F86] [&>button]:hover:text-[#F5F2F9]"
      >
        <SheetHeader className="shrink-0 space-y-1.5 border-b border-[#292141] px-6 pb-5 pr-16 pt-6 text-left">
          <div className="flex items-center gap-2">
            <UserIcon className="size-3.5 text-[#C4B5FD]" aria-hidden="true" />
            <span className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-[#C4B5FD]">
              Perfil da comunidade
            </span>
          </div>
          <SheetTitle className="text-left text-2xl font-extrabold tracking-tight text-[#F5F2F9]">
            {data?.username ?? username ?? 'Carregando perfil…'}
          </SheetTitle>
          <SheetDescription className="text-left text-[13px] text-[#A49FBE]">
            {data
              ? `${data.tests.length} ${data.tests.length === 1 ? 'teste público' : 'testes públicos'}${data.games.length > 0 ? ` · ${data.games.length} registros em jogos` : ''}`
              : 'Últimos resultados públicos enviados pelo Bench Labs'}
          </SheetDescription>
        </SheetHeader>

        <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-6 py-5">
          {loading && !data ? (
            <div className="flex flex-col gap-3">
              <div className="h-16 animate-pulse rounded-xl bg-[#1B1430]" />
              <div className="h-16 animate-pulse rounded-xl bg-[#1B1430]" />
              <div className="h-16 animate-pulse rounded-xl bg-[#1B1430]" />
            </div>
          ) : error ? (
            <div className="flex flex-col items-center justify-center gap-3 rounded-[14px] border border-[#FF5C7A]/30 bg-[#1B1430] px-5 py-8 text-center">
              <AlertCircle
                className="size-6 text-[#FF5C7A]"
                aria-hidden="true"
              />
              <p className="text-sm font-semibold text-[#F5F2F9]">{error}</p>
              <button
                type="button"
                onClick={() => setReloadNonce((n) => n + 1)}
                className="inline-flex h-9 items-center gap-2 rounded-[10px] bg-[#7B3FE4] px-4 text-xs font-bold text-white transition-colors hover:bg-[#8C54EE]"
              >
                <RefreshCw className="size-3.5" aria-hidden="true" />
                Tentar novamente
              </button>
            </div>
          ) : data ? (
            <>
              <div className="flex flex-col gap-2.5">
                <div className="flex items-center gap-2">
                  <FlaskConical
                    className="size-4 text-[#FFE500]"
                    aria-hidden="true"
                  />
                  <h3 className="text-sm font-bold text-[#F5F2F9]">
                    Testes enviados
                  </h3>
                </div>
                {data.tests.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-[#352C51] bg-[#1B1430] px-4 py-6 text-center text-xs text-[#A49FBE]">
                    Nenhum teste público registrado ainda.
                  </div>
                ) : (
                  <div className="flex flex-col gap-2">
                    {data.tests.map((item, idx) => {
                      const testMeta = getTestMeta(item.test)
                      const scoreMeta = getScoreMeta(item.test, item.scoreKey)
                      const variantLabel = formatVariantLabel(item.variant)
                      return (
                        <div
                          key={`${item.test}-${item.variant}-${item.finishedAt}-${idx}`}
                          className="flex items-center justify-between gap-3 rounded-xl border border-[#292141] bg-[#1B1430] px-3.5 py-3"
                        >
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="text-[13px] font-bold text-[#F5F2F9]">
                                {testMeta.label}
                              </span>
                              {variantLabel && (
                                <span className="rounded-full bg-[#241B3D] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#C4B5FD]">
                                  {variantLabel}
                                </span>
                              )}
                            </div>
                            <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-[#A49FBE]">
                              {item.model ? (
                                <button
                                  type="button"
                                  onClick={() =>
                                    onSelectModel(
                                      item.model!.slug,
                                      item.model!.displayName,
                                    )
                                  }
                                  className="max-w-full whitespace-normal break-words text-left text-[#C4B5FD] underline underline-offset-2 hover:text-[#FFE500]"
                                >
                                  {item.model.displayName}
                                </button>
                              ) : (
                                <span className="inline-flex items-center gap-1">
                                  <Cpu className="size-3" aria-hidden="true" />
                                  Máquina registrada
                                </span>
                              )}
                              <span>·</span>
                              <span>{formatDate(item.finishedAt)}</span>
                            </div>
                          </div>
                          <div className="flex shrink-0 items-baseline gap-1">
                            <span className="font-mono text-base font-bold tabular-nums text-[#FFE500]">
                              {formatScoreValue(
                                item.score,
                                scoreMeta.shortUnit,
                              )}
                            </span>
                            <span className="text-[11px] font-medium text-[#A49FBE]">
                              {formatUnitLabel(scoreMeta.shortUnit)}
                            </span>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>

              {data.games.length > 0 && (
                <div className="flex flex-col gap-2.5">
                  <div className="flex items-center gap-2">
                    <Gamepad2
                      className="size-4 text-[#C4B5FD]"
                      aria-hidden="true"
                    />
                    <h3 className="text-sm font-bold text-[#F5F2F9]">
                      Benchmarks em jogos
                    </h3>
                  </div>
                  <div className="flex flex-col gap-2">
                    {data.games.slice(0, 15).map((g, idx) => (
                      <div
                        key={`${g.configKey}-${g.finishedAt}-${idx}`}
                        className="flex items-center justify-between gap-3 rounded-xl border border-[#292141] bg-[#1B1430] px-3.5 py-2.5"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-[13px] font-semibold text-[#F5F2F9]">
                            {g.game?.name ?? 'Jogo'}
                          </p>
                          <p className="truncate text-xs text-[#A49FBE]">
                            {g.model?.displayName ?? 'Computador'} ·{' '}
                            {formatDate(g.finishedAt)}
                          </p>
                        </div>
                        <div className="shrink-0 text-right">
                          <div className="font-mono text-sm font-bold tabular-nums text-[#F5F2F9]">
                            {formatScoreValue(g.avgFps, 'fps')} fps
                          </div>
                          {g.low1Fps !== null && (
                            <div className="font-mono text-[10px] text-[#A49FBE]">
                              1% low {formatScoreValue(g.low1Fps, 'fps')}
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          ) : null}
        </div>
      </SheetContent>
    </Sheet>
  )
}
