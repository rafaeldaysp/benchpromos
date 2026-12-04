import { type Metadata } from 'next'

import { BenchLabsApiError, getLeaderboard } from '@/lib/bench-labs-api'
import {
  isValidTestCode,
  type BenchLabsBucket,
  type BenchLabsCpuTier,
  type BenchLabsMachineType,
  type BenchLabsTestCode,
  type WebLeaderboardResponse,
} from '@/lib/bench-labs-catalog'

import { RankingClient, type RankingFiltersState } from './ranking-client'

export const metadata: Metadata = {
  title: 'Ranking da Comunidade · Bench Labs',
  description:
    'Confira o ranking da comunidade do Bench Labs: as melhores notas de GPU, CPU, Memória, SSD, IA e produtividade enviadas por notebooks e desktops reais.',
  openGraph: {
    title: 'Ranking da Comunidade · Bench Labs',
    description:
      'Compare a melhor nota de cada computador e descubra o desempenho real de notebooks e desktops testados no Bench Labs.',
  },
}

const VALID_BUCKETS = new Set<BenchLabsBucket>([
  'all',
  'plugged-performance',
  'plugged-balanced',
  'battery',
])
const VALID_CPU_TIERS = new Set<BenchLabsCpuTier>([
  'linha-9',
  'linha-7',
  'linha-5',
  'outros',
])

function readSingle(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value
}

export default async function BenchLabsRankingPage({
  searchParams,
}: {
  searchParams: Record<string, string | string[] | undefined>
}) {
  const rawTest = readSingle(searchParams.teste)
  const test: BenchLabsTestCode =
    rawTest && isValidTestCode(rawTest) ? rawTest : 'gpu'

  const rawBucket = readSingle(searchParams.energia) as
    | BenchLabsBucket
    | undefined
  const bucket: BenchLabsBucket =
    rawBucket && VALID_BUCKETS.has(rawBucket) ? rawBucket : 'all'

  const rawType = readSingle(searchParams.tipo)
  const type: BenchLabsMachineType | '' =
    rawType === 'notebook' || rawType === 'desktop' ? rawType : ''

  const rawCpu = readSingle(searchParams.cpu) as BenchLabsCpuTier | undefined
  const cpuTier: BenchLabsCpuTier | '' =
    rawCpu && VALID_CPU_TIERS.has(rawCpu) ? rawCpu : ''

  const variant = readSingle(searchParams.versao)?.trim() || ''
  const key = readSingle(searchParams.chave)?.trim() || ''
  const gpu = readSingle(searchParams.gpu)?.trim() || ''
  const rawPage = Number(readSingle(searchParams.pagina))
  const page =
    Number.isInteger(rawPage) && rawPage >= 1 && rawPage <= 1000 ? rawPage : 1

  const initialFilters: RankingFiltersState = {
    test,
    variant,
    bucket,
    type,
    key,
    gpu,
    cpuTier,
    page,
  }

  let initialData: WebLeaderboardResponse | null = null
  let initialError: { message: string; retryAfter?: number } | null = null

  try {
    initialData = await getLeaderboard({
      test,
      variant: variant || undefined,
      bucket,
      type: type || undefined,
      key: key || undefined,
      gpu: gpu || undefined,
      cpuTier: cpuTier || undefined,
      page,
    })
  } catch (error) {
    if (error instanceof BenchLabsApiError) {
      initialError = {
        message: error.message,
        retryAfter: error.retryAfter,
      }
    } else {
      initialError = {
        message:
          'Não foi possível conectar à API do Bench Labs agora. Tente novamente em instantes.',
      }
    }
  }

  return (
    <RankingClient
      initialFilters={initialFilters}
      initialData={initialData}
      initialError={initialError}
    />
  )
}
