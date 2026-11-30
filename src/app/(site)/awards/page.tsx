import { gql } from '@apollo/client'
import { getCurrentUserToken } from '@/app/_actions/user'
import { AwardsShell } from '@/components/awards-v2/awards-shell'
import { getClient } from '@/lib/apollo'
import {
  type AwardsCategoryOption,
  type AwardsCategoryOptionVote,
} from '@/types'
import { BenchAwards, type EnhancedAwards } from './main'

const GET_AWARDS = gql`
  query GetAwardsEditions {
    allAwards {
      id
      year
      isActive
      showResults
      categories {
        id
        title
        shortTitle
        icon
        expiredAt
        description
        options {
          id
          title
          brand
          subtitle
          badge
          awardsCategoryId
          productId
          product {
            id
            name
            imageUrl
          }
          _count {
            votes
          }
        }
      }
    }
  }
`

const GET_MY_VOTES = gql`
  query GetMyAwardsVotes {
    myAwardsVotes {
      id
      userId
      awardsCategoryOptionId
      awardsCategoryOption {
        awardsCategoryId
      }
    }
  }
`

type MyVote = AwardsCategoryOptionVote & {
  awardsCategoryOption: AwardsCategoryOption
}

export default async function AwardsPage() {
  const token = await getCurrentUserToken()

  // Editions and the visitor's votes don't depend on each other: fetch both at once
  // and keep only the votes that belong to the edition on display.
  const [{ data }, myVotesResult] = await Promise.all([
    getClient().query<{ allAwards: EnhancedAwards[] }>({ query: GET_AWARDS }),
    token
      ? getClient().query<{ myAwardsVotes: MyVote[] }>({
          query: GET_MY_VOTES,
          context: { headers: { Authorization: `Bearer ${token}` } },
          errorPolicy: 'ignore',
        })
      : Promise.resolve(null),
  ])

  // allAwards comes ordered by year, newest first.
  const awards = data?.allAwards?.[0]

  if (!awards) {
    return (
      <AwardsShell>
        <div className="mx-auto flex min-h-[70vh] max-w-xl flex-col justify-center px-6">
          <h1 className="font-awards text-6xl font-extrabold leading-[0.9]">
            Bench Awards
          </h1>
          <p className="mt-4 text-lg text-muted-foreground">
            A próxima edição ainda não começou. Quando a votação abrir, ela
            aparece aqui.
          </p>
        </div>
      </AwardsShell>
    )
  }

  const optionIds = new Set(
    awards.categories.flatMap((category) => category.options.map((o) => o.id)),
  )
  const myVotes = (myVotesResult?.data?.myAwardsVotes ?? []).filter((vote) =>
    optionIds.has(vote.awardsCategoryOptionId),
  )

  return (
    <AwardsShell>
      <BenchAwards awards={awards} myVotes={myVotes} token={token} />
    </AwardsShell>
  )
}
