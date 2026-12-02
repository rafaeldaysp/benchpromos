import { BallotList } from './ballot-list'
import { AwardsHero } from './voting-header'
import type { EnhancedAwards, Vote } from './types'

interface VotingClosedProps {
  awards: EnhancedAwards
  votes: Vote[]
}

export function VotingClosed({ awards, votes }: VotingClosedProps) {
  const hasVoted = votes.length > 0

  return (
    <main>
      <AwardsHero
        year={awards.year}
        status="closed"
        lede={`A votação de ${awards.year} terminou. Os vencedores serão revelados ao vivo e publicados aqui logo depois.`}
      />
      <section
        aria-labelledby="seus-votos"
        className="container pb-20 max-sm:px-4"
      >
        {hasVoted ? (
          <>
            <h2
              id="seus-votos"
              className="font-awards mb-6 text-3xl font-extrabold"
            >
              Seus votos
            </h2>
            <BallotList categories={awards.categories} votes={votes} />
          </>
        ) : (
          <div className="max-w-xl border-t border-border pt-8">
            <h2 id="seus-votos" className="font-awards text-2xl font-bold">
              Você não votou nesta edição
            </h2>
            <p className="mt-2 text-muted-foreground">
              Acompanhe a live para ver os vencedores. A votação do próximo ano
              abre aqui mesmo.
            </p>
          </div>
        )}
      </section>
    </main>
  )
}
