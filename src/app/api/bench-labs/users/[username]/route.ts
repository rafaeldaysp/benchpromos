import { NextResponse } from 'next/server'

import { BenchLabsApiError, getUserProfile } from '@/lib/bench-labs-api'

export async function GET(
  _request: Request,
  context: { params: { username: string } },
) {
  const { username } = context.params
  if (!username || username.length > 64) {
    return NextResponse.json(
      { code: 'validation_failed', message: 'Usuário inválido.' },
      { status: 400 },
    )
  }

  try {
    const data = await getUserProfile(username)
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
        message: 'Não foi possível carregar o perfil do usuário.',
      },
      { status: 500 },
    )
  }
}
