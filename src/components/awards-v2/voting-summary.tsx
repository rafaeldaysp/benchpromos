'use client'

import { Loader2, Send } from 'lucide-react'
import { BallotList } from './ballot-list'
import { BALLOT_STEP, StepBar } from './category-voting'
import type { EnhancedAwards, Vote } from './types'

interface VotingSummaryProps {
  awards: EnhancedAwards
  votes: Vote[]
  onBack: () => void
  onEdit: (categoryIndex: number) => void
  onSubmit: () => void
  isSubmitting?: boolean
}

export function VotingSummary({
  awards,
  votes,
  onBack,
  onEdit,
  onSubmit,
  isSubmitting,
}: VotingSummaryProps) {
  const total = awards.categories.length
  const missing = total - votes.length
  const complete = missing === 0

  return (
    <section
      aria-labelledby="revisao-votos"
      className={`${BALLOT_STEP} duration-500 animate-in fade-in`}
    >
      <header className="mb-8">
        <h2
          id="revisao-votos"
          className="font-awards text-3xl font-extrabold leading-tight md:text-4xl lg:text-5xl"
        >
          Revise seus votos
        </h2>
        <p className="mt-4 max-w-[60ch] text-pretty text-muted-foreground">
          {complete
            ? 'Tudo certo. Confira suas escolhas e envie; dá para trocar qualquer voto antes disso.'
            : `Falta votar em ${missing} ${missing === 1 ? 'categoria' : 'categorias'}. Os votos só podem ser enviados com todas as categorias preenchidas.`}
        </p>
      </header>

      <div className="mb-10">
        <BallotList
          categories={awards.categories}
          votes={votes}
          onEdit={onEdit}
        />
      </div>

      <StepBar
        onBack={onBack}
        backLabel="Voltar"
        status={`${votes.length} de ${total} votadas`}
        statusActive={complete}
        nextLabel={isSubmitting ? 'Enviando…' : 'Enviar votos'}
        nextIcon={
          isSubmitting ? (
            <Loader2 className="size-4 animate-spin" aria-hidden />
          ) : (
            <Send className="size-4" aria-hidden />
          )
        }
        onNext={onSubmit}
        nextDisabled={!complete || isSubmitting}
      />
    </section>
  )
}
