export type BenchLabsTestCode =
  | 'gpu'
  | 'cpu'
  | 'jogos'
  | 'memoria'
  | 'ssd'
  | 'stress'
  | 'video'
  | 'ia'
  | 'arquitetura'
  | 'render3d'
  | 'p_arquitetura'
  | 'p_odonto'
  | 'p_engenharia'
  | 'p_programacao'
  | 'p_design'
  | 'p_video'

export type BenchLabsBucket =
  | 'all'
  | 'plugged-performance'
  | 'plugged-balanced'
  | 'battery'

export type BenchLabsModelBucket = Exclude<BenchLabsBucket, 'all'>

export type BenchLabsMachineType = 'notebook' | 'desktop'

export type BenchLabsCpuTier = 'linha-9' | 'linha-7' | 'linha-5' | 'outros'

export interface BenchLabsScoreOption {
  key: string
  label: string
  unit: string
  shortUnit: string
  higherIsBetter: boolean
}

export interface BenchLabsTestMeta {
  code: BenchLabsTestCode
  label: string
  shortLabel: string
  rankingTitle: string
  group: 'primary' | 'extra' | 'heavy'
  primaryScore: BenchLabsScoreOption
  secondaryScores: BenchLabsScoreOption[]
}

export const BENCH_LABS_TESTS: BenchLabsTestMeta[] = [
  {
    code: 'gpu',
    label: 'GPU',
    shortLabel: 'GPU',
    rankingTitle: 'Ranking de GPU',
    group: 'primary',
    primaryScore: {
      key: 'nota',
      label: 'Nota',
      unit: 'pontos',
      shortUnit: 'pts',
      higherIsBetter: true,
    },
    secondaryScores: [],
  },
  {
    code: 'cpu',
    label: 'CPU',
    shortLabel: 'CPU',
    rankingTitle: 'Ranking de CPU',
    group: 'primary',
    primaryScore: {
      key: 'multi',
      label: 'Multi-core',
      unit: 'pontos',
      shortUnit: 'pts',
      higherIsBetter: true,
    },
    secondaryScores: [
      {
        key: 'single',
        label: 'Single-core',
        unit: 'pontos',
        shortUnit: 'pts',
        higherIsBetter: true,
      },
    ],
  },
  {
    code: 'jogos',
    label: 'CPU para jogos',
    shortLabel: 'CPU jogos',
    rankingTitle: 'Ranking de CPU para jogos',
    group: 'primary',
    primaryScore: {
      key: 'sps',
      label: 'Simulações/s',
      unit: 'sims/s',
      shortUnit: 'sims/s',
      higherIsBetter: true,
    },
    secondaryScores: [],
  },
  {
    code: 'memoria',
    label: 'Memória',
    shortLabel: 'Memória',
    rankingTitle: 'Ranking de Memória',
    group: 'primary',
    primaryScore: {
      key: 'leitura',
      label: 'Leitura',
      unit: 'GB/s',
      shortUnit: 'GB/s',
      higherIsBetter: true,
    },
    secondaryScores: [
      {
        key: 'latencia',
        label: 'Latência',
        unit: 'ns',
        shortUnit: 'ns',
        higherIsBetter: false,
      },
    ],
  },
  {
    code: 'ssd',
    label: 'SSD',
    shortLabel: 'SSD',
    rankingTitle: 'Ranking de SSD',
    group: 'primary',
    primaryScore: {
      key: 'carregamento_s',
      label: 'Carregamento',
      unit: 's',
      shortUnit: 's',
      higherIsBetter: false,
    },
    secondaryScores: [],
  },
  {
    code: 'stress',
    label: 'Stress total',
    shortLabel: 'Stress',
    rankingTitle: 'Ranking de Stress total',
    group: 'extra',
    primaryScore: {
      key: 'minutos',
      label: 'Duração estável',
      unit: 'min',
      shortUnit: 'min',
      higherIsBetter: true,
    },
    secondaryScores: [],
  },
  {
    code: 'video',
    label: 'Edição de vídeo',
    shortLabel: 'Vídeo',
    rankingTitle: 'Ranking de Edição de vídeo',
    group: 'extra',
    primaryScore: {
      key: 'export_4k_s',
      label: 'Exportação 4K',
      unit: 's',
      shortUnit: 's',
      higherIsBetter: false,
    },
    secondaryScores: [],
  },
  {
    code: 'ia',
    label: 'IA no notebook',
    shortLabel: 'IA',
    rankingTitle: 'Ranking de IA no notebook',
    group: 'extra',
    primaryScore: {
      key: 'palavras_8b',
      label: 'Palavras/s (8B)',
      unit: 'pal/s',
      shortUnit: 'pal/s',
      higherIsBetter: true,
    },
    secondaryScores: [],
  },
  {
    code: 'arquitetura',
    label: 'Arquitetura e Engenharia',
    shortLabel: 'Arquitetura',
    rankingTitle: 'Ranking de Arquitetura e Engenharia',
    group: 'extra',
    primaryScore: {
      key: 'bim_s',
      label: 'Tempo BIM',
      unit: 's',
      shortUnit: 's',
      higherIsBetter: false,
    },
    secondaryScores: [],
  },
  {
    code: 'render3d',
    label: '3D e animação',
    shortLabel: '3D',
    rankingTitle: 'Ranking de 3D e animação',
    group: 'extra',
    primaryScore: {
      key: 'render_placa_s',
      label: 'Renderização',
      unit: 's',
      shortUnit: 's',
      higherIsBetter: false,
    },
    secondaryScores: [],
  },
  {
    code: 'p_arquitetura',
    label: 'Pesado: Arquitetura',
    shortLabel: 'Pesado: Arq.',
    rankingTitle: 'Ranking · Pesado: Arquitetura',
    group: 'heavy',
    primaryScore: {
      key: 'nav_condominio',
      label: 'Navegação',
      unit: 'fps',
      shortUnit: 'fps',
      higherIsBetter: true,
    },
    secondaryScores: [],
  },
  {
    code: 'p_odonto',
    label: 'Pesado: Odontologia',
    shortLabel: 'Pesado: Odonto',
    rankingTitle: 'Ranking · Pesado: Odontologia',
    group: 'heavy',
    primaryScore: {
      key: 'cbct_fps',
      label: 'CBCT',
      unit: 'fps',
      shortUnit: 'fps',
      higherIsBetter: true,
    },
    secondaryScores: [],
  },
  {
    code: 'p_engenharia',
    label: 'Pesado: Engenharia',
    shortLabel: 'Pesado: Eng.',
    rankingTitle: 'Ranking · Pesado: Engenharia',
    group: 'heavy',
    primaryScore: {
      key: 'fea_it_s',
      label: 'Simulação FEA',
      unit: 'it/s',
      shortUnit: 'it/s',
      higherIsBetter: true,
    },
    secondaryScores: [],
  },
  {
    code: 'p_programacao',
    label: 'Pesado: Programação',
    shortLabel: 'Pesado: Dev',
    rankingTitle: 'Ranking · Pesado: Programação',
    group: 'heavy',
    primaryScore: {
      key: 'build_s',
      label: 'Build',
      unit: 's',
      shortUnit: 's',
      higherIsBetter: false,
    },
    secondaryScores: [],
  },
  {
    code: 'p_design',
    label: 'Pesado: Design',
    shortLabel: 'Pesado: Design',
    rankingTitle: 'Ranking · Pesado: Design',
    group: 'heavy',
    primaryScore: {
      key: 'filtro_medio_s',
      label: 'Filtro médio',
      unit: 's',
      shortUnit: 's',
      higherIsBetter: false,
    },
    secondaryScores: [],
  },
  {
    code: 'p_video',
    label: 'Pesado: Vídeo',
    shortLabel: 'Pesado: Vídeo',
    rankingTitle: 'Ranking · Pesado: Vídeo',
    group: 'heavy',
    primaryScore: {
      key: 'export_30min_s',
      label: 'Exportação 30 min',
      unit: 's',
      shortUnit: 's',
      higherIsBetter: false,
    },
    secondaryScores: [],
  },
]

export const PRIMARY_TESTS = BENCH_LABS_TESTS.filter(
  (t) => t.group === 'primary',
)
export const EXTRA_TESTS = BENCH_LABS_TESTS.filter((t) => t.group === 'extra')
export const HEAVY_TESTS = BENCH_LABS_TESTS.filter((t) => t.group === 'heavy')

export const TEST_BY_CODE = new Map<BenchLabsTestCode, BenchLabsTestMeta>(
  BENCH_LABS_TESTS.map((t) => [t.code, t]),
)

export function isValidTestCode(value: string): value is BenchLabsTestCode {
  return TEST_BY_CODE.has(value as BenchLabsTestCode)
}

export function getTestMeta(code: string): BenchLabsTestMeta {
  return TEST_BY_CODE.get(code as BenchLabsTestCode) ?? BENCH_LABS_TESTS[0]!
}

export function getScoreMeta(testCode: string, key?: string | null) {
  const test = getTestMeta(testCode)
  if (!key) return test.primaryScore
  return (
    [test.primaryScore, ...test.secondaryScores].find((s) => s.key === key) ??
    test.primaryScore
  )
}

export const POWER_BUCKETS: {
  value: BenchLabsBucket
  label: string
  shortLabel: string
}[] = [
  { value: 'all', label: 'Energia: Todos', shortLabel: 'Todos' },
  {
    value: 'plugged-performance',
    label: 'Na tomada · Desempenho',
    shortLabel: 'Desempenho',
  },
  {
    value: 'plugged-balanced',
    label: 'Na tomada · Equilibrado',
    shortLabel: 'Equilibrado',
  },
  { value: 'battery', label: 'Na bateria', shortLabel: 'Na bateria' },
]

export const CPU_TIERS: {
  id: BenchLabsCpuTier
  label: string
  shortLabel: string
}[] = [
  {
    id: 'linha-9',
    label: 'Linha 9 · Core i9, Ultra 9, Ryzen 9',
    shortLabel: 'Linha 9',
  },
  {
    id: 'linha-7',
    label: 'Linha 7 · Core i7, Ultra 7, Ryzen 7',
    shortLabel: 'Linha 7',
  },
  {
    id: 'linha-5',
    label: 'Linha 5 · Core i5, Ultra 5, Ryzen 5',
    shortLabel: 'Linha 5',
  },
  { id: 'outros', label: 'Outros', shortLabel: 'Outros' },
]

export function classifyCpuTier(cpuName: string): BenchLabsCpuTier {
  const s = cpuName.toLowerCase()
  if (
    /\b(i9|ultra\s*9|ryzen\s*(?:ai\s*(?:max\+?\s*)?)?9|threadripper|xeon)\b/.test(
      s,
    )
  ) {
    return 'linha-9'
  }
  if (/\b(i7|ultra\s*7|ryzen\s*(?:ai\s*(?:max\+?\s*)?)?7)\b/.test(s)) {
    return 'linha-7'
  }
  if (/\b(i5|ultra\s*5|ryzen\s*(?:ai\s*)?5)\b/.test(s)) {
    return 'linha-5'
  }
  return 'outros'
}

export function normalizeGpuLabel(gpuName: string): string {
  const cleaned = gpuName
    .replace(/\bNVIDIA\b/gi, '')
    .replace(/\bGeForce\b/gi, '')
    .replace(/\bAMD\b/gi, '')
    .replace(/\bIntel(?:\(R\))?\b/gi, 'Intel')
    .replace(/\bLaptop\s+GPU\b/gi, '')
    .replace(/\bMobile\b/gi, '')
    .replace(/\bMax-Q\b/gi, '')
    .replace(/\b\d+\s*GB\b/gi, '')
    .replace(/\bPCIe\b/gi, '')
    .replace(/\s*\([^)]*\)/g, '')
    .replace(/\s+/g, ' ')
    .trim()

  if (!cleaned) return gpuName.trim() || 'Placa não identificada'
  return cleaned
}

export function formatCpuShort(cpuName: string): string {
  return cpuName
    .replace(/\bIntel(?:\(R\))?\s*Core(?:\(TM\))?\s*/gi, '')
    .replace(/\bAMD\s*/gi, '')
    .replace(/\bProcessor\b/gi, '')
    .replace(/\bwith\s+Radeon.*$/i, '')
    .replace(/\b\d+(?:th|st|nd|rd)\s+Gen\b/gi, '')
    .replace(/\s+/g, ' ')
    .trim()
}

export function formatVariantLabel(variant: string): string {
  if (!variant) return ''
  const v = variant.toLowerCase().trim()
  if (v === 'qhd-60') return 'QHD · 60 s'
  if (v === 'qhd-300') return 'QHD · 300 s'
  if (v === 'fhd-60') return 'FHD · 60 s'
  if (v === 'fhd-300') return 'FHD · 300 s'
  if (v === '4k-60') return '4K · 60 s'
  if (v === 'rapido') return 'Rápido'
  if (v === 'completo') return 'Completo'
  if (/^\d+$/.test(v)) return `${v} min`

  const qhdMatch = /^(qhd|fhd|uhd|4k)-(\d+)$/.exec(v)
  if (qhdMatch) {
    return `${qhdMatch[1]!.toUpperCase()} · ${qhdMatch[2]} s`
  }

  return variant
    .replace(/[-_]+/g, ' · ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
}

export function formatScoreValue(value: number, unit: string): string {
  if (!Number.isFinite(value)) return '—'
  const u = unit.toLowerCase()
  const isIntegerLike = u === 'pts' || u === 'pontos' || Math.abs(value) >= 100
  return new Intl.NumberFormat('pt-BR', {
    minimumFractionDigits: isIntegerLike ? 0 : 1,
    maximumFractionDigits: isIntegerLike ? 0 : 1,
  }).format(isIntegerLike ? Math.round(value) : value)
}

export function formatUnitLabel(unit: string, long = false): string {
  const u = unit.toLowerCase()
  if (u === 'pts') return long ? 'pontos' : 'pts'
  if (u === 'words/s') return 'pal/s'
  return unit
}

export function getPowerBadge(power: {
  profile: string
  onCharger: boolean | null
}): {
  label: string
  tone: 'performance' | 'balanced' | 'battery' | 'muted'
} {
  if (power.onCharger === false) {
    return { label: 'Na bateria', tone: 'battery' }
  }
  const p = power.profile.toLowerCase()
  if (p === 'performance') {
    return { label: 'Desempenho', tone: 'performance' }
  }
  if (p === 'balanced') {
    return { label: 'Equilibrado', tone: 'balanced' }
  }
  if (p === 'efficiency') {
    return { label: 'Eficiência', tone: 'muted' }
  }
  return { label: 'Padrão', tone: 'muted' }
}

export function formatHardwareChips(hardware: {
  gpuTgpW: number | null
  ramGb: number | null
}): string | null {
  const parts: string[] = []
  if (hardware.gpuTgpW && hardware.gpuTgpW > 0) {
    parts.push(`${Math.round(hardware.gpuTgpW)} W`)
  }
  if (hardware.ramGb && hardware.ramGb > 0) {
    parts.push(`${Math.round(hardware.ramGb)} GB`)
  }
  return parts.length > 0 ? parts.join(' · ') : null
}

// --- Shared API DTOs ---

export interface LeaderboardEntry {
  position: number
  score: number
  scores: Record<string, number>
  user: { username: string } | null
  model: { slug: string; displayName: string }
  hardware: {
    type: BenchLabsMachineType
    cpuName: string
    gpuName: string
    gpuTgpW: number | null
    ramGb: number | null
  }
  power: {
    profile: string
    onCharger: boolean | null
  }
  finishedAt: string
  appVersion: string
}

export interface LeaderboardVariantCount {
  variant: string
  machines: number
}

export interface LeaderboardFacetOption {
  value: string
  label: string
  count: number
}

export interface WebLeaderboardResponse {
  test: BenchLabsTestCode
  testVersion: number | null
  variant: string | null
  key: string
  unit: string
  higherIsBetter: boolean
  bucket: BenchLabsBucket
  variants: LeaderboardVariantCount[]
  items: LeaderboardEntry[]
  podium: LeaderboardEntry[]
  page: number
  pageSize: number
  total: number
  totalUnfiltered: number
  facets: {
    gpus: LeaderboardFacetOption[]
    cpuTiers: LeaderboardFacetOption[]
  }
}

export interface ModelDetailResponse {
  model: {
    slug: string
    displayName: string
    type: 'NOTEBOOK' | 'DESKTOP' | string
    manufacturer: string | null
    commercialName: string | null
    cpuName: string
    gpuName: string
    machines: number
    common: {
      ramGb: number | null
      storageGb: number | null
      gpuTgpW: number | null
    }
  }
  tests: {
    bucket: BenchLabsModelBucket
    items: {
      test: string
      testVersion: number
      variant: string
      key: string | null
      unit: string | null
      higherIsBetter: boolean
      median: number
      p25: number
      p75: number
      machines: number
      fewResults: boolean
    }[]
  }
}

export interface UserProfileResponse {
  username: string
  tests: {
    test: string
    testVersion: number
    variant: string
    scoreKey: string
    score: number
    finishedAt: string
    model: { slug: string; displayName: string } | null
  }[]
  games: {
    game: { slug: string; name: string } | null
    configKey: string
    avgFps: number
    low1Fps: number | null
    finishedAt: string
    model: { slug: string; displayName: string } | null
  }[]
}
