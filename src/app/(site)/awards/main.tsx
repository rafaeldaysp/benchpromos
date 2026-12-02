'use client'

import { useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { gql, useMutation } from '@apollo/client'
import { toast } from 'sonner'
import { LoginPopup } from '@/components/login-popup'
import { CategoryVoting } from '@/components/awards-v2/category-voting'
import { GiveawayBanner } from '@/components/awards-v2/giveaway-banner'
import { AwardsHero } from '@/components/awards-v2/voting-header'
import { VotingClosed } from '@/components/awards-v2/voting-closed'
import { VotingProgress } from '@/components/awards-v2/voting-progress'
import { VotingResults } from '@/components/awards-v2/voting-results'
import { VotingSuccess } from '@/components/awards-v2/voting-success'
import { VotingSummary } from '@/components/awards-v2/voting-summary'
import type { EnhancedAwards, Vote } from '@/components/awards-v2/types'
import type { AwardsCategoryOption, AwardsCategoryOptionVote } from '@/types'

export type { EnhancedAwards, Vote }

const VOTE_ON_AWARDS_CATEGORIES = gql`
  mutation VoteOnAwardsCategories($votes: [VoteOnAwardsCategoryInput!]!) {
    voteOnAwardsCategories(votes: $votes) {
      votes {
        id
        userId
        awardsCategoryOptionId
      }
    }
  }
`

interface BenchAwardsProps {
  awards: EnhancedAwards
  myVotes: (AwardsCategoryOptionVote & {
    awardsCategoryOption: AwardsCategoryOption
  })[]
  token?: string
}

export function BenchAwards({ awards, myVotes, token }: BenchAwardsProps) {
  const router = useRouter()
  const ballotRef = useRef<HTMLDivElement>(null)

  const [votes, setVotes] = useState<Vote[]>(() =>
    awards.categories.flatMap((category) => {
      const voted = category.options.find((option) =>
        myVotes.some((vote) => vote.awardsCategoryOptionId === option.id),
      )
      return voted ? [{ categoryId: category.id, optionId: voted.id }] : []
    }),
  )
  const [currentStep, setCurrentStep] = useState(0)
  // Only a complete ballot counts as sent: someone whose ballot is missing a
  // category (e.g. one added later) lands back on the ballot to finish it.
  const [isSubmitted, setIsSubmitted] = useState(
    () => votes.length > 0 && votes.length === awards.categories.length,
  )
  const [justSubmitted, setJustSubmitted] = useState(false)
  const [openLoginPopup, setOpenLoginPopup] = useState(false)

  const [submitVotes, { loading: isSubmitting }] = useMutation(
    VOTE_ON_AWARDS_CATEGORIES,
    {
      onError(error) {
        toast.error(error.message)
      },
      onCompleted() {
        setIsSubmitted(true)
        setJustSubmitted(true)
        toast.success('Votos enviados!')
        window.scrollTo({ top: 0, behavior: 'smooth' })
        router.refresh()
      },
      context: { headers: { Authorization: `Bearer ${token}` } },
      refetchQueries: ['GetMyAwardsVotes'],
    },
  )

  if (awards.showResults) return <VotingResults awards={awards} votes={votes} />
  if (!awards.isActive) return <VotingClosed awards={awards} votes={votes} />
  if (isSubmitted) {
    return (
      <VotingSuccess
        awards={awards}
        votes={votes}
        justSubmitted={justSubmitted}
      />
    )
  }

  const total = awards.categories.length
  const isReview = currentStep === total
  const category = awards.categories[currentStep]

  const goTo = (step: number) => {
    setCurrentStep(Math.max(0, Math.min(total, step)))
    // Bring the ballot's top into view, but don't yank the page if it's already there.
    const top = ballotRef.current?.getBoundingClientRect().top ?? 0
    if (top < 0) {
      ballotRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }

  const handleVote = (categoryId: string, optionId: string) => {
    if (!token) {
      setOpenLoginPopup(true)
      return
    }
    setVotes((prev) => [
      ...prev.filter((v) => v.categoryId !== categoryId),
      { categoryId, optionId },
    ])
  }

  const handleSubmit = async () => {
    if (!token) {
      setOpenLoginPopup(true)
      return
    }
    if (votes.length !== total) {
      toast.error('Vote em todas as categorias antes de enviar seus votos.')
      return
    }
    await submitVotes({
      variables: {
        votes: votes.map((vote) => ({ awardsCategoryOptionId: vote.optionId })),
      },
    })
  }

  return (
    <main>
      {openLoginPopup && (
        <LoginPopup open={openLoginPopup} setOpen={setOpenLoginPopup} />
      )}

      <AwardsHero
        year={awards.year}
        status="open"
        lede={`Escolha os melhores produtos de ${awards.year} em cada uma das ${total} categorias. Seus votos só serão contabilizados depois que você clicar em “Enviar votos”, no final.`}
        aside={<GiveawayBanner hasVoted={false} />}
      />

      <div
        ref={ballotRef}
        className="container scroll-mt-[72px] pb-16 max-sm:px-4 lg:grid lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-12"
      >
        <VotingProgress
          currentStep={currentStep}
          categories={awards.categories}
          votes={votes}
          onJump={goTo}
        />

        <div className="min-w-0">
          {isReview ? (
            <VotingSummary
              awards={awards}
              votes={votes}
              onBack={() => goTo(total - 1)}
              onEdit={goTo}
              onSubmit={handleSubmit}
              isSubmitting={isSubmitting}
            />
          ) : (
            <CategoryVoting
              key={category.id}
              category={category}
              index={currentStep}
              total={total}
              selectedOptionId={
                votes.find((v) => v.categoryId === category.id)?.optionId
              }
              onVote={(optionId) => handleVote(category.id, optionId)}
              onNext={() => goTo(currentStep + 1)}
              onBack={() => goTo(currentStep - 1)}
            />
          )}
        </div>
      </div>
    </main>
  )
}
