'use client'

import { useEffect } from 'react'
import confetti from 'canvas-confetti'
import { BallotList } from './ballot-list'
import { GiveawayBanner } from './giveaway-banner'
import { AwardsHero } from './voting-header'
import type { EnhancedAwards, Vote } from './types'

const CONFETTI_COLORS = ['#FFE500', '#7B3FE4', '#9B6BF2', '#F5F2F9']

interface VotingSuccessProps {
  awards: EnhancedAwards
  votes: Vote[]
  /** Celebrate only right after sending, not on every later visit. */
  justSubmitted?: boolean
}

export function VotingSuccess({
  awards,
  votes,
  justSubmitted,
}: VotingSuccessProps) {
  useEffect(() => {
    if (!justSubmitted) return
    const end = Date.now() + 2200
    const frame = () => {
      const shared = {
        particleCount: 4,
        spread: 60,
        colors: CONFETTI_COLORS,
        disableForReducedMotion: true,
      }
      confetti({ ...shared, angle: 60, origin: { x: 0, y: 0.75 } })
      confetti({ ...shared, angle: 120, origin: { x: 1, y: 0.75 } })
      if (Date.now() < end) requestAnimationFrame(frame)
    }
    frame()
  }, [justSubmitted])

  return (
    <main>
      <AwardsHero
        year={awards.year}
        status="submitted"
        lede="Seus votos foram enviados. Os vencedores de cada categoria serão revelados ao vivo, e você já está concorrendo aos prêmios."
        aside={<GiveawayBanner hasVoted />}
      />
      <section
        aria-labelledby="seus-votos"
        className="container pb-20 max-sm:px-4"
      >
        <div className="mb-6 flex items-baseline justify-between gap-4">
          <h2 id="seus-votos" className="font-awards text-3xl font-extrabold">
            Seus votos
          </h2>
          <p className="text-sm tabular-nums text-muted-foreground">
            {votes.length} {votes.length === 1 ? 'voto' : 'votos'}
          </p>
        </div>
        <BallotList categories={awards.categories} votes={votes} />
      </section>
    </main>
  )
}
