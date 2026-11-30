'use client'

import { ArrowLeft, ArrowRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { LaptopCard } from './laptop-card'
import { categoryHue } from './hues'
import { categoryNumber, type EnhancedCategory } from './types'

/**
 * A ballot step fills at least the viewport under the site header, so the sticky
 * step bar (pushed down with mt-auto) sits on the bottom edge even when a category
 * has only a few nominees.
 */
export const BALLOT_STEP = 'flex min-h-[calc(100svh-72px)] flex-col'

interface CategoryVotingProps {
  category: EnhancedCategory
  index: number
  total: number
  selectedOptionId: string | undefined
  onVote: (optionId: string) => void
  onNext: () => void
  onBack: () => void
}

export function CategoryVoting({
  category,
  index,
  total,
  selectedOptionId,
  onVote,
  onNext,
  onBack,
}: CategoryVotingProps) {
  const headingId = `categoria-${category.id}`
  const isLast = index === total - 1

  return (
    <section
      aria-labelledby={headingId}
      style={categoryHue(index)}
      className={cn(BALLOT_STEP, 'duration-500 animate-in fade-in')}
    >
      <CategoryHeading
        id={headingId}
        icon={category.icon}
        eyebrow={`Categoria ${categoryNumber(index)} de ${total}`}
        title={category.title}
        description={category.description}
      />

      <div
        role="radiogroup"
        aria-labelledby={headingId}
        className="mb-10 grid gap-4 sm:grid-cols-2 xl:grid-cols-3"
      >
        {category.options.map((option) => (
          <LaptopCard
            key={option.id}
            option={option}
            isSelected={selectedOptionId === option.id}
            onSelect={() => onVote(option.id)}
          />
        ))}
      </div>

      <StepBar
        onBack={onBack}
        backDisabled={index === 0}
        status={
          selectedOptionId
            ? 'Voto salvo na cédula'
            : 'Escolha um notebook para continuar'
        }
        statusActive={!!selectedOptionId}
        nextLabel={isLast ? 'Revisar cédula' : 'Próxima categoria'}
        onNext={onNext}
        nextDisabled={!selectedOptionId}
      />
    </section>
  )
}

/** Sticky step navigation shared by the category and review steps. */
export function StepBar({
  onBack,
  backLabel = 'Anterior',
  backDisabled,
  status,
  statusActive,
  nextLabel,
  nextIcon = <ArrowRight className="size-4" aria-hidden />,
  onNext,
  nextDisabled,
}: {
  onBack: () => void
  backLabel?: string
  backDisabled?: boolean
  status: React.ReactNode
  statusActive?: boolean
  nextLabel: React.ReactNode
  nextIcon?: React.ReactNode
  onNext: () => void
  nextDisabled?: boolean
}) {
  return (
    <div className="sticky bottom-0 z-20 -mx-4 mt-auto border-t border-border bg-background/85 px-4 py-3 backdrop-blur sm:-mx-8 sm:px-8 lg:mx-0 lg:rounded-t-2xl lg:border-x lg:px-4">
      <div className="flex items-center justify-end gap-3 sm:justify-between">
        <Button
          variant="ghost"
          onClick={onBack}
          disabled={backDisabled}
          className="h-11 gap-2 rounded-full px-4 transition-transform active:scale-[0.96]"
        >
          <ArrowLeft className="size-4" aria-hidden />
          <span className="max-sm:sr-only">{backLabel}</span>
        </Button>
        <p
          aria-live="polite"
          className={cn(
            // Phones show this in the progress strip; the site's floating button
            // sits bottom-left, so the bar's actions group on the right there.
            'min-w-0 truncate text-center text-sm max-sm:hidden',
            statusActive ? 'font-medium text-primary' : 'text-muted-foreground',
          )}
        >
          {status}
        </p>
        <Button
          onClick={onNext}
          disabled={nextDisabled}
          className="h-11 gap-2 rounded-full px-5 font-semibold transition-transform active:scale-[0.96]"
        >
          {nextLabel}
          {nextIcon}
        </Button>
      </div>
    </div>
  )
}

/**
 * Category title with its color-coded icon tile on the label row above, so
 * multi-line titles start flush left. Shared by voting and results.
 */
export function CategoryHeading({
  id,
  icon,
  eyebrow,
  title,
  description,
  size = 'lg',
}: {
  id: string
  icon?: string
  eyebrow: string
  title: string
  description?: string
  size?: 'lg' | 'md'
}) {
  return (
    <header className="mb-6 sm:mb-8">
      <div className="mb-2 flex items-center gap-3 sm:mb-3">
        <span
          aria-hidden
          className={cn(
            'flex shrink-0 items-center justify-center rounded-xl bg-[hsl(var(--cat)/0.16)] ring-1 ring-inset ring-[hsl(var(--cat)/0.45)]',
            'size-9 text-lg sm:size-10 sm:text-xl',
          )}
        >
          {icon || '🏆'}
        </span>
        <p className="font-awards text-base font-bold tabular-nums text-[hsl(var(--cat))] sm:text-lg">
          {eyebrow}
        </p>
      </div>
      <h2
        id={id}
        className={cn(
          'font-awards text-balance font-extrabold',
          size === 'lg'
            ? 'text-2xl sm:text-3xl md:text-4xl lg:text-5xl'
            : 'text-xl sm:text-2xl md:text-3xl lg:text-4xl',
          // After the size: tailwind-merge drops a leading-* that precedes text-*.
          'leading-tight',
        )}
      >
        {title}
      </h2>
      {description && (
        <p className="mt-4 max-w-[60ch] text-pretty text-muted-foreground">
          {description}
        </p>
      )}
    </header>
  )
}
