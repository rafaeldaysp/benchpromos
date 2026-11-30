import Image from 'next/image'
import { cn } from '@/lib/utils'
import { categoryHue } from './hues'
import {
  categoryNumber,
  findVotedOption,
  optionName,
  type EnhancedCategory,
  type Vote,
} from './types'

/**
 * One row per category with the visitor's pick. Read-only by default; pass
 * `onEdit` to turn the trailing slot into a "change vote" action (review step).
 */
export function BallotList({
  categories,
  votes,
  onEdit,
}: {
  categories: EnhancedCategory[]
  votes: Vote[]
  onEdit?: (categoryIndex: number) => void
}) {
  return (
    <ol className="divide-y divide-border border-y border-border">
      {categories.map((category, index) => {
        const option = findVotedOption(category, votes)
        return (
          <li
            key={category.id}
            style={categoryHue(index)}
            className="grid grid-cols-[2.25rem_4.5rem_minmax(0,1fr)] items-center gap-x-4 gap-y-2 py-4 sm:grid-cols-[2.5rem_6rem_minmax(0,1fr)_auto]"
          >
            <span className="font-awards text-xl font-bold tabular-nums text-[hsl(var(--cat))]">
              {categoryNumber(index)}
            </span>
            <div className="relative aspect-[4/3] rounded-lg bg-plinth">
              {option ? (
                <Image
                  src={option.product.imageUrl || '/placeholder.svg'}
                  alt=""
                  fill
                  sizes="96px"
                  className="object-contain p-1.5"
                />
              ) : (
                <span
                  aria-hidden
                  className="absolute inset-0 flex items-center justify-center text-xl"
                >
                  {category.icon || '🏆'}
                </span>
              )}
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm text-muted-foreground">
                {category.title}
              </p>
              <p
                className={cn(
                  'truncate',
                  option
                    ? 'font-awards text-xl font-bold leading-tight'
                    : 'text-base font-medium text-muted-foreground',
                )}
              >
                {option ? optionName(option) : 'Sem voto'}
              </p>
            </div>
            {onEdit && (
              <button
                type="button"
                onClick={() => onEdit(index)}
                className={cn(
                  'col-span-3 h-10 justify-self-start rounded-full px-4 text-sm font-medium transition-[background-color,transform] active:scale-[0.96] sm:col-span-1 sm:justify-self-end',
                  option
                    ? 'text-muted-foreground hover:bg-muted hover:text-foreground'
                    : 'bg-primary text-primary-foreground',
                )}
              >
                {option ? 'Trocar' : 'Votar'}
              </button>
            )}
          </li>
        )
      })}
    </ol>
  )
}
