'use client'

import { Check } from 'lucide-react'
import { cn } from '@/lib/utils'
import { categoryHue } from './hues'
import { categoryNumber, type EnhancedCategory, type Vote } from './types'

interface VotingProgressProps {
  currentStep: number
  categories: EnhancedCategory[]
  votes: Vote[]
  onJump: (step: number) => void
}

/**
 * The ballot's running order. On desktop it's a sticky rail you can jump around
 * in; on mobile it collapses to a progress strip under the site header.
 */
export function VotingProgress({
  currentStep,
  categories,
  votes,
  onJump,
}: VotingProgressProps) {
  const total = categories.length
  const voted = new Set(votes.map((v) => v.categoryId))
  const isReview = currentStep === total
  const percent = total > 0 ? (voted.size / total) * 100 : 0

  return (
    <>
      <div className="sticky top-[60px] z-20 -mx-4 mb-6 border-b border-border bg-background/85 px-4 py-3 backdrop-blur sm:-mx-8 sm:px-8 lg:hidden">
        <div className="mb-2 flex items-baseline justify-between text-sm">
          <span className="font-medium">
            {isReview
              ? 'Revisão dos votos'
              : `Categoria ${currentStep + 1} de ${total}`}
          </span>
          <span className="tabular-nums text-muted-foreground">
            {voted.size} de {total} votadas
          </span>
        </div>
        <div className="h-1 overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-primary transition-[width] duration-500 ease-out"
            style={{ width: `${percent}%` }}
          />
        </div>
      </div>

      <nav aria-label="Categorias da votação" className="hidden lg:block">
        <div className="sticky top-[84px] flex max-h-[calc(100vh-108px)] flex-col">
          <div className="mb-4 pr-2">
            <p className="font-awards text-2xl font-bold">Seus votos</p>
            <p className="mb-3 text-sm tabular-nums text-muted-foreground">
              {voted.size} de {total} categorias votadas
            </p>
            <div className="h-1 overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-primary transition-[width] duration-500 ease-out"
                style={{ width: `${percent}%` }}
              />
            </div>
          </div>
          <ol className="-ml-3 min-h-0 flex-1 space-y-0.5 overflow-y-auto pb-6 pr-2">
            {categories.map((category, index) => {
              const isCurrent = index === currentStep
              const hasVote = voted.has(category.id)
              return (
                <li key={category.id} style={categoryHue(index)}>
                  <button
                    type="button"
                    onClick={() => onJump(index)}
                    aria-current={isCurrent ? 'step' : undefined}
                    className={cn(
                      'grid min-h-10 w-full grid-cols-[1.75rem_minmax(0,1fr)_1rem] items-center gap-2 rounded-lg px-3 py-2 text-left text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                      isCurrent
                        ? 'bg-muted text-foreground'
                        : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground',
                    )}
                  >
                    <span className="font-awards text-base font-bold tabular-nums text-[hsl(var(--cat))]">
                      {categoryNumber(index)}
                    </span>
                    <span className="truncate">
                      {category.shortTitle || category.title}
                    </span>
                    {hasVote && (
                      <Check
                        className="size-4 text-primary"
                        aria-label="votada"
                      />
                    )}
                  </button>
                </li>
              )
            })}
            <li className="pt-2">
              <button
                type="button"
                onClick={() => onJump(total)}
                aria-current={isReview ? 'step' : undefined}
                className={cn(
                  'flex min-h-10 w-full items-center rounded-lg px-3 py-2 text-left text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  isReview ? 'bg-muted' : 'hover:bg-muted/60',
                )}
              >
                Revisar e enviar
              </button>
            </li>
          </ol>
        </div>
      </nav>
    </>
  )
}
