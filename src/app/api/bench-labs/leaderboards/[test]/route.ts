import { NextResponse } from 'next/server'
import { z } from 'zod'

import { BenchLabsApiError, getLeaderboard } from '@/lib/bench-labs-api'
import { isValidTestCode } from '@/lib/bench-labs-catalog'

const querySchema = z.object({
  variant: z.string().max(60).optional(),
  bucket: z
    .enum(['all', 'plugged-performance', 'plugged-balanced', 'battery'])
    .optional(),
  type: z.enum(['notebook', 'desktop']).optional(),
  key: z.string().max(60).optional(),
  gpu: z.string().max(120).optional(),
  cpuTier: z.enum(['linha-9', 'linha-7', 'linha-5', 'outros']).optional(),
  page: z.coerce.number().int().min(1).max(1000).optional(),
})

export async function GET(
  request: Request,
  context: { params: { test: string } },
) {
  const { test } = context.params
  if (!isValidTestCode(test)) {
    return NextResponse.json(
      { code: 'not_found', message: 'Teste desconhecido.' },
      { status: 404 },
    )
  }

  const { searchParams } = new URL(request.url)
  const raw: Record<string, string | undefined> = {}
  for (const field of [
    'variant',
    'bucket',
    'type',
    'key',
    'gpu',
    'cpuTier',
    'page',
  ] as const) {
    const val = searchParams.get(field)
    if (val !== null && val.trim() !== '') raw[field] = val.trim()
  }

  const parsed = querySchema.safeParse(raw)
  if (!parsed.success) {
    return NextResponse.json(
      { code: 'validation_failed', message: 'Parâmetros de filtro inválidos.' },
      { status: 400 },
    )
  }

  try {
    const data = await getLeaderboard({
      test,
      ...parsed.data,
    })

    return NextResponse.json(data, {
      status: 200,
      headers: {
        'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=120',
      },
    })
  } catch (error) {
    if (error instanceof BenchLabsApiError) {
      const headers: HeadersInit = {}
      if (error.retryAfter) {
        headers['Retry-After'] = String(error.retryAfter)
      }
      return NextResponse.json(
        {
          code: error.code,
          message: error.message,
          retryAfter: error.retryAfter,
        },
        { status: error.status, headers },
      )
    }

    return NextResponse.json(
      {
        code: 'internal_error',
        message: 'Não foi possível carregar o ranking agora.',
      },
      { status: 500 },
    )
  }
}
