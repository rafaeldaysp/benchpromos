'use client'

import { gql, useQuery } from '@apollo/client'
import { useAuthHeaders } from '@/components/auth-token-provider'
import { RevealStage } from '@/components/awards-reveal/reveal-stage'
import type { RevealAwards } from '@/components/awards-reveal/reveal-model'

const GET_ALL_AWARDS = gql`
  query GetAllAwardsForReveal {
    allAwards {
      id
      year
      isActive
      showResults
      createdAt
      updatedAt
      categories {
        id
        title
        shortTitle
        icon
        expiredAt
        description
        awardsId
        options {
          id
          title
          brand
          subtitle
          badge
          product {
            id
            imageUrl
            name
          }
          _count {
            votes
          }
        }
      }
    }
  }
`

export function AwardsRevealMain({ onExit }: { onExit: () => void }) {
  const authHeaders = useAuthHeaders()
  const { data, loading, error } = useQuery<{ allAwards: RevealAwards[] }>(
    GET_ALL_AWARDS,
    {
      // Always read fresh counts: the ceremony is the moment the votes are final.
      fetchPolicy: 'network-only',
      context: { headers: { ...authHeaders } },
    },
  )

  if (loading && !data) {
    return (
      <div className="flex h-full items-center justify-center">
        <p className="animate-pulse font-awards text-3xl font-bold text-muted-foreground">
          Preparando o palco…
        </p>
      </div>
    )
  }

  if (error && !data) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-4 p-8 text-center">
        <p className="font-awards text-3xl font-bold">
          Não foi possível carregar os votos
        </p>
        <p className="max-w-md text-muted-foreground">
          {error.message}. Confira se a API está no ar e abra a revelação de
          novo.
        </p>
        <button
          type="button"
          onClick={onExit}
          className="rounded-full bg-muted px-5 py-2.5 text-sm font-medium"
        >
          Fechar
        </button>
      </div>
    )
  }

  return <RevealStage allAwards={data?.allAwards ?? []} onExit={onExit} />
}
