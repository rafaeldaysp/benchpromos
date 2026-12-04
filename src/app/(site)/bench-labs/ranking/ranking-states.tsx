'use client'

import { AlertCircle, Download, FlaskConical, RefreshCw } from 'lucide-react'

import { BENCH_LABS_DOWNLOAD_URL } from '@/constants/bench-labs'

export function RankingSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Carregando ranking"
      className="flex flex-col gap-6"
    >
      {/* Podium skeleton */}
      <div className="grid gap-4 md:grid-cols-3">
        {[0, 1, 2].map((idx) => (
          <div
            key={idx}
            className="flex animate-pulse flex-col gap-4 rounded-[18px] border border-[#292141] bg-[#1B1430] p-6"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="size-8 rounded-full bg-[#292141]" />
                <div className="h-3.5 w-20 rounded-full bg-[#292141]" />
              </div>
              <div className="h-5 w-20 rounded-full bg-[#241B3D]" />
            </div>
            <div className="flex flex-col gap-2">
              <div className="h-5 w-36 rounded-md bg-[#31274D]" />
              <div className="h-3.5 w-44 rounded-md bg-[#241B3D]" />
              <div className="h-3.5 w-40 rounded-md bg-[#241B3D]" />
            </div>
            <div className="flex items-center justify-between border-t border-white/[0.06] pt-3">
              <div className="h-8 w-28 rounded-md bg-[#2E2548]" />
              <div className="h-6 w-24 rounded-full bg-[#241B3D]" />
            </div>
          </div>
        ))}
      </div>

      {/* Rows skeleton */}
      <div className="flex flex-col gap-2">
        {[0, 1, 2, 3, 4].map((idx) => (
          <div
            key={idx}
            style={{ opacity: Math.max(0.4, 1 - idx * 0.14) }}
            className="flex animate-pulse items-center justify-between gap-4 rounded-[14px] border border-[#292141] bg-[#1B1430] px-5 py-4"
          >
            <div className="flex items-center gap-5">
              <div className="h-4 w-7 rounded bg-[#292141]" />
              <div className="flex flex-col gap-2">
                <div className="h-4 w-32 rounded bg-[#31274D]" />
                <div className="h-3 w-52 rounded bg-[#241B3D]" />
              </div>
            </div>
            <div className="h-5 w-20 rounded bg-[#2E2548]" />
          </div>
        ))}
      </div>
    </div>
  )
}

interface RankingEmptyStateProps {
  hasFilters: boolean
  onClearFilters: () => void
}

export function RankingEmptyState({
  hasFilters,
  onClearFilters,
}: RankingEmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-[18px] border border-dashed border-[#352C51] bg-[#1B1430] px-6 py-16 text-center">
      <div className="flex size-12 items-center justify-center rounded-[14px] border border-[#352C51] bg-[#241B3D]">
        <FlaskConical className="size-5 text-[#FFE500]" aria-hidden="true" />
      </div>
      <h3 className="text-lg font-bold text-[#F5F2F9]">
        {hasFilters
          ? 'Nenhum computador encontrado com esses filtros'
          : 'Ninguém enviou este teste ainda'}
      </h3>
      <p className="max-w-md text-pretty text-sm text-[#A49FBE]">
        {hasFilters
          ? 'Tente remover algum filtro de placa de vídeo, processador ou modo de energia para ver mais resultados da comunidade.'
          : 'Seja o primeiro da comunidade a enviar uma nota para este teste usando o Bench Labs para Windows.'}
      </p>
      <div className="mt-2 flex flex-wrap items-center justify-center gap-2.5">
        {hasFilters && (
          <button
            type="button"
            onClick={onClearFilters}
            className="inline-flex h-10 items-center justify-center rounded-[10px] border border-[#352C51] bg-[#241B3D] px-4 text-xs font-semibold text-[#F5F2F9] transition-colors hover:border-[#4A2F86] hover:bg-[#2E234B]"
          >
            Limpar filtros
          </button>
        )}
        {BENCH_LABS_DOWNLOAD_URL && (
          <a
            href={BENCH_LABS_DOWNLOAD_URL}
            download="Bench-Labs.exe"
            className="inline-flex h-10 items-center justify-center gap-2 rounded-[10px] bg-[#FFE500] px-4 text-xs font-bold text-[#0D0919] transition-colors hover:bg-[#FFF05C]"
          >
            <Download className="size-3.5" aria-hidden="true" />
            Baixar Bench Labs
          </a>
        )}
      </div>
    </div>
  )
}

interface RankingErrorStateProps {
  message: string
  retryAfter?: number
  onRetry: () => void
}

export function RankingErrorState({
  message,
  retryAfter,
  onRetry,
}: RankingErrorStateProps) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-[18px] border border-[#FF5C7A]/30 bg-[#1B1430] px-6 py-16 text-center">
      <div className="flex size-12 items-center justify-center rounded-[14px] border border-[#FF5C7A]/30 bg-[#FF5C7A]/10">
        <AlertCircle className="size-5 text-[#FF5C7A]" aria-hidden="true" />
      </div>
      <h3 className="text-lg font-bold text-[#F5F2F9]">
        Não foi possível carregar o ranking
      </h3>
      <p className="max-w-md text-pretty text-sm text-[#A49FBE]">
        {message}
        {retryAfter
          ? ` Aguarde cerca de ${retryAfter}s antes de tentar novamente.`
          : ''}
      </p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-2 inline-flex h-10 items-center justify-center gap-2 rounded-[10px] bg-[#7B3FE4] px-5 text-xs font-bold text-white transition-colors hover:bg-[#8C54EE]"
      >
        <RefreshCw className="size-3.5" aria-hidden="true" />
        Tentar novamente
      </button>
    </div>
  )
}
