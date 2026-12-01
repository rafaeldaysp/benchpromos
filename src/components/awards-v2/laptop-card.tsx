'use client'

import Image from 'next/image'
import { Check } from 'lucide-react'
import { cn } from '@/lib/utils'
import { optionName, type EnhancedOption } from './types'

interface LaptopCardProps {
  option: EnhancedOption
  isSelected: boolean
  onSelect: () => void
}

/**
 * A nominee. Behaves as a radio inside the category's radiogroup; the yellow ring
 * and the "Seu voto" tag are the only yellow on the page, so a pick reads at a glance.
 */
export function LaptopCard({ option, isSelected, onSelect }: LaptopCardProps) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={isSelected}
      onClick={onSelect}
      className={cn(
        // 16px outer radius = 10px plinth radius + 6px padding.
        'group relative grid h-full grid-cols-[minmax(0,2fr)_minmax(0,3fr)] content-start rounded-2xl bg-card p-1.5 text-left ring-1 transition-[box-shadow,background-color] duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:flex sm:flex-col',
        isSelected
          ? 'shadow-[0_0_0_6px_hsl(var(--primary)/0.12)] ring-2 ring-primary'
          : 'ring-foreground/[0.08] hover:bg-popover hover:ring-foreground/25',
      )}
    >
      <div className="relative aspect-square shrink-0 self-start overflow-hidden rounded-[10px] bg-plinth sm:aspect-[4/3] sm:self-auto">
        <div
          aria-hidden
          className="absolute inset-0 bg-[radial-gradient(ellipse_60%_55%_at_50%_45%,hsl(var(--cat,var(--hue-1))/0.4),transparent_75%)]"
        />
        <Image
          src={option.product.imageUrl || '/placeholder.svg'}
          alt={optionName(option)}
          fill
          sizes="(max-width: 640px) 40vw, (max-width: 1280px) 45vw, 30vw"
          className="object-contain p-3 drop-shadow-[0_16px_20px_rgba(0,0,0,0.5)] transition-transform duration-500 ease-out group-hover:scale-[1.03] sm:p-6"
        />
        {option.badge && (
          <span className="absolute left-2 top-2 max-w-[calc(100%-1rem)] rounded-xl bg-background/80 px-2 py-0.5 text-xs font-medium leading-tight backdrop-blur sm:left-3 sm:top-3 sm:truncate sm:rounded-full sm:px-2.5 sm:py-1">
            {option.badge}
          </span>
        )}
        <span
          aria-hidden
          className={cn(
            'absolute right-2 top-2 flex size-7 items-center justify-center rounded-full bg-primary text-primary-foreground transition-[opacity,transform,filter] duration-300 [transition-timing-function:cubic-bezier(0.2,0,0,1)] sm:right-3 sm:top-3 sm:size-8',
            isSelected
              ? 'scale-100 opacity-100 blur-0'
              : 'scale-[0.25] opacity-0 blur-sm',
          )}
        >
          <Check className="size-4" strokeWidth={3} />
        </span>
      </div>

      {/* On phones the name sits beside the photo and the description runs full
          width below both, so a long description doesn't stretch the photo. */}
      <div className="flex min-w-0 flex-col justify-center px-3 py-2 sm:justify-start sm:px-3.5 sm:pb-0 sm:pt-4">
        {option.brand && (
          <p className="mb-0.5 text-sm font-medium text-violet-soft">
            {option.brand}
          </p>
        )}
        <h3 className="font-awards text-balance text-2xl font-bold leading-[1.02] sm:text-[1.75rem]">
          {optionName(option)}
        </h3>
      </div>

      <div className="col-span-2 flex min-w-0 flex-1 flex-col px-3 pb-2 sm:px-3.5 sm:pb-3">
        {option.subtitle && (
          <p className="mt-1.5 text-pretty text-sm text-muted-foreground sm:mt-2">
            {option.subtitle}
          </p>
        )}
        <span
          className={cn(
            'mt-auto self-start pt-2 text-sm font-semibold transition-colors sm:pt-4',
            isSelected
              ? 'text-primary'
              : 'text-muted-foreground group-hover:text-foreground',
          )}
        >
          {isSelected ? 'Seu voto' : 'Escolher este'}
        </span>
      </div>
    </button>
  )
}
