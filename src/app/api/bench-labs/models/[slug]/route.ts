import { NextResponse } from 'next/server'

import { BenchLabsApiError, getModelDetail } from '@/lib/bench-labs-api'

export async function GET(
  _request: Request,
  context: { params: { slug: string } },
) {
  const { slug } = context.params
  if (!slug || slug.length > 160) {
    return NextResponse.json(
      { code: 'validation_failed', message: 'Modelo inválido.' },
      { status: 400 },
    )
  }

  try {
    const data = await getModelDetail(slug)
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
        message: 'Não foi possível carregar os detalhes do modelo.',
      },
      { status: 500 },
    )
  }
}
