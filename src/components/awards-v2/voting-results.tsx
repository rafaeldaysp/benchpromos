import Image from 'next/image'
import { Trophy } from 'lucide-react'
import { cn } from '@/lib/utils'
import { CategoryHeading } from './category-voting'
import { categoryHue, placeColor } from './hues'
import { AwardsHero } from './voting-header'
import {
  categoryNumber,
  optionName,
  type EnhancedAwards,
  type EnhancedCategory,
  type Vote,
} from './types'

interface VotingResultsProps {
  awards: EnhancedAwards
  votes: Vote[]
}

function rank(category: EnhancedCategory) {
  const total = category.options.reduce(
    (sum, o) => sum + (o._count?.votes ?? 0),
    0,
  )
  const sorted = category.options
    .map((option, order) => ({
      option,
      order,
      votes: option._count?.votes ?? 0,
      percentage: total > 0 ? ((option._count?.votes ?? 0) / total) * 100 : 0,
    }))
    .sort((a, b) => b.votes - a.votes || a.order - b.order)
  // Tied nominees share a place, matching the live reveal (1º, 1º, 3º).
  let place = 0
  const ranked = sorted.map((entry, index) => {
    if (index === 0 || entry.votes !== sorted[index - 1].votes)
      place = index + 1
    return { ...entry, place }
  })
  return { total, ranked }
}

function YourVote() {
  return (
    <span className="inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-xs font-semibold text-primary ring-1 ring-primary/60">
      Seu voto
    </span>
  )
}

function CategoryResult({
  category,
  index,
  userVote,
}: {
  category: EnhancedCategory
  index: number
  userVote?: string
}) {
  const { total, ranked } = rank(category)
  const winner = ranked[0]
  if (!winner) return null
  const tied = ranked[1]?.place === 1

  return (
    <article
      id={`categoria-${category.id}`}
      aria-labelledby={`resultado-${category.id}`}
      style={categoryHue(index)}
      className="grid scroll-mt-20 gap-6 border-t border-border py-8 sm:gap-8 sm:py-10 lg:grid-cols-2 lg:gap-14"
    >
      <div className="min-w-0">
        <CategoryHeading
          id={`resultado-${category.id}`}
          icon={category.icon}
          eyebrow={`Categoria ${categoryNumber(index)}`}
          title={category.title}
          size="md"
        />

        {/* Phones: photo beside the details, so the winner fits in one glance. */}
        <div className="grid grid-cols-[7.5rem_minmax(0,1fr)] items-center gap-4 sm:grid-cols-2 sm:gap-6">
          <div className="relative aspect-square overflow-hidden rounded-xl bg-plinth sm:aspect-[4/3] sm:rounded-2xl">
            <div
              aria-hidden
              className="absolute inset-0 bg-[radial-gradient(ellipse_60%_55%_at_50%_50%,hsl(var(--primary)/0.22),transparent_75%)]"
            />
            <Image
              src={winner.option.product.imageUrl || '/placeholder.svg'}
              alt={optionName(winner.option)}
              fill
              sizes="(max-width: 640px) 120px, 30vw"
              className="object-contain p-3 drop-shadow-[0_16px_20px_rgba(0,0,0,0.5)] sm:p-6"
            />
          </div>
          <div className="min-w-0">
            <p className="font-awards mb-1 inline-flex items-center gap-1.5 text-base font-extrabold text-primary sm:mb-2 sm:text-xl">
              <Trophy className="size-4" aria-hidden />
              {tied ? 'Empate técnico' : 'Vencedor'}
            </p>
            {winner.option.brand && (
              <p className="text-xs text-muted-foreground sm:text-sm">
                {winner.option.brand}
              </p>
            )}
            <p className="font-awards text-balance text-xl font-extrabold leading-tight sm:text-2xl md:text-3xl">
              {optionName(winner.option)}
            </p>
            <p className="mt-2 flex items-baseline gap-2 sm:mt-4 sm:gap-3">
              <span className="font-awards text-3xl font-extrabold tabular-nums leading-none text-primary sm:text-5xl">
                {Math.round(winner.percentage)}%
              </span>
              <span className="text-xs text-muted-foreground sm:text-sm">
                dos votos
              </span>
            </p>
            {winner.option.id === userVote && (
              <p className="mt-3 sm:mt-4">
                <YourVote />
              </p>
            )}
          </div>
        </div>
      </div>

      <div className="min-w-0 lg:self-center">
        <ol className="space-y-4 sm:space-y-5">
          {ranked.map(({ option, votes, percentage, place }) => (
            <li
              key={option.id}
              className="grid grid-cols-[1.75rem_3.5rem_minmax(0,1fr)] items-center gap-x-3 sm:grid-cols-[2.75rem_5.5rem_minmax(0,1fr)] sm:gap-x-4"
            >
              <span
                className="font-awards text-xl font-extrabold tabular-nums sm:text-3xl"
                style={{ color: placeColor(place) }}
              >
                {place}º
              </span>
              <div className="relative aspect-square rounded-lg bg-plinth sm:aspect-[4/3]">
                <Image
                  src={option.product.imageUrl || '/placeholder.svg'}
                  alt=""
                  fill
                  sizes="(max-width: 640px) 56px, 88px"
                  className="object-contain p-1 sm:p-1.5"
                />
              </div>
              <div className="min-w-0">
                {/* The "your vote" tag rides on the brand line so the name keeps the full width. */}
                <div className="flex min-h-5 items-center gap-2">
                  {option.brand && (
                    <p className="truncate text-xs text-muted-foreground">
                      {option.brand}
                    </p>
                  )}
                  {option.id === userVote && option.id !== winner.option.id && (
                    <YourVote />
                  )}
                </div>
                <p className="font-awards line-clamp-2 text-base font-bold leading-snug sm:text-lg">
                  {optionName(option)}
                </p>
                <div className="mt-1.5 flex items-center gap-3 sm:mt-2">
                  <div className="h-1.5 min-w-10 flex-1 overflow-hidden rounded-full bg-muted sm:h-2">
                    <div
                      className={cn(
                        'h-full rounded-full',
                        place === 1 ? 'bg-primary' : 'bg-[hsl(var(--cat))]',
                      )}
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                  <span className="flex w-[7.5rem] shrink-0 items-baseline justify-end gap-1.5 whitespace-nowrap text-sm tabular-nums sm:w-28 sm:gap-2">
                    <span className="font-semibold">
                      {Math.round(percentage)}%
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {votes.toLocaleString('pt-BR')} votos
                    </span>
                  </span>
                </div>
              </div>
            </li>
          ))}
        </ol>
        <p className="mt-5 text-sm tabular-nums text-muted-foreground sm:mt-6">
          {total.toLocaleString('pt-BR')} votos na categoria
        </p>
      </div>
    </article>
  )
}

export function VotingResults({ awards, votes }: VotingResultsProps) {
  const totalVotes = awards.categories.reduce(
    (sum, category) =>
      sum + category.options.reduce((s, o) => s + (o._count?.votes ?? 0), 0),
    0,
  )

  return (
    <main>
      <AwardsHero
        year={awards.year}
        status="results"
        lede={`Os campeões de ${awards.year}, escolhidos em ${totalVotes.toLocaleString('pt-BR')} votos de quem acompanha o Bench Promos.`}
      />
      <section
        aria-label="Resultados por categoria"
        className="container pb-20 max-sm:px-4"
      >
        {awards.categories.map((category, index) => (
          <CategoryResult
            key={category.id}
            category={category}
            index={index}
            userVote={votes.find((v) => v.categoryId === category.id)?.optionId}
          />
        ))}
      </section>
    </main>
  )
}
