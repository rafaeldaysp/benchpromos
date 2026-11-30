'use client'

import { useRef, useState } from 'react'
import Image from 'next/image'
import { categoryHue } from '@/components/awards-v2/hues'
import { cn } from '@/lib/utils'
import Logo from '@/assets/logo-benchpromos.svg'
import type { RevealCategory, RevealOption } from './reveal-model'

const STAGE_IMAGE_SIZES = '(max-width: 768px) 90vw, 50vw'

/** Broadcast bug (top-left) plus the oversized outlined year behind everything. */
export function Watermark({ year }: { year: number }) {
  return (
    <>
      <div
        aria-hidden
        className="font-awards pointer-events-none absolute bottom-[-0.18em] right-[-0.04em] select-none text-[34cqw] font-black leading-none text-transparent"
        style={{ WebkitTextStroke: '2px hsl(var(--foreground) / 0.045)' }}
      >
        {year}
      </div>
      <div className="pointer-events-none absolute left-6 top-6 z-20 flex select-none items-center gap-3 md:left-10 md:top-8">
        <Image src={Logo} alt="" width={40} height={40} className="size-10" />
        <div className="leading-none">
          <p className="text-[11px] font-medium text-muted-foreground">
            Bench Promos
          </p>
          <p className="font-awards text-xl font-extrabold tracking-wide">
            Awards {year}
          </p>
        </div>
      </div>
    </>
  )
}

/** "Categoria 4 de 21" with one tick per category (the running order is a real sequence). */
export function CategoryCounter({
  index,
  total,
}: {
  index: number
  total: number
}) {
  return (
    <div className="pointer-events-none absolute right-6 top-6 z-20 flex select-none flex-col items-end gap-2 md:right-10 md:top-8">
      <p className="font-awards text-xl font-bold tabular-nums leading-none">
        <span className="text-muted-foreground">Categoria</span>{' '}
        {String(index + 1).padStart(2, '0')}
        <span className="text-muted-foreground"> / {total}</span>
      </p>
      <div className="flex gap-1">
        {Array.from({ length: total }, (_, i) => (
          <span
            key={i}
            className={cn(
              'h-1 rounded-full',
              i < index
                ? 'w-2.5 bg-foreground/50'
                : i === index
                  ? 'w-6 bg-foreground'
                  : 'w-2.5 bg-foreground/15',
            )}
          />
        ))}
      </div>
    </div>
  )
}

/**
 * Nominee photos are transparent cutouts, many of them black laptops, so they get
 * a light source behind them instead of a box: a violet spot (yellow for the winner)
 * and a soft floor shadow.
 */
export function ProductShot({
  option,
  tone = 'violet',
  priority,
  className,
}: {
  option: RevealOption
  tone?: 'violet' | 'winner' | 'dim'
  priority?: boolean
  className?: string
}) {
  return (
    <div className={cn('relative', className)}>
      <div
        aria-hidden
        className={cn(
          'absolute inset-[-8%] rounded-full blur-2xl transition-opacity duration-700',
          tone === 'winner'
            ? 'bg-[radial-gradient(closest-side,hsl(var(--primary)/0.38),hsl(var(--primary)/0.08)_60%,transparent)]'
            : 'bg-[radial-gradient(closest-side,hsl(var(--secondary)/0.45),hsl(var(--secondary)/0.1)_60%,transparent)]',
          tone === 'dim' && 'opacity-30',
        )}
      />
      <div
        aria-hidden
        className="absolute inset-x-[12%] bottom-[2%] h-[9%] rounded-[50%] bg-black/70 blur-xl"
      />
      <Image
        src={option.product.imageUrl || '/placeholder.svg'}
        alt={option.title || option.product.name}
        fill
        priority={priority}
        sizes={STAGE_IMAGE_SIZES}
        className="object-contain drop-shadow-[0_24px_32px_rgba(0,0,0,0.55)]"
      />
    </div>
  )
}

/** Warms the image cache for the next scenes using the same `sizes` they render with. */
export function PrefetchShots({ options }: { options: RevealOption[] }) {
  return (
    <div
      aria-hidden
      className="pointer-events-none fixed left-[-200vw] top-0 h-[50vh] w-[50vw] opacity-0"
    >
      {options.map((option) => (
        <div key={option.id} className="relative size-full">
          <Image
            src={option.product.imageUrl || '/placeholder.svg'}
            alt=""
            fill
            sizes={STAGE_IMAGE_SIZES}
          />
        </div>
      ))}
    </div>
  )
}

/** Lower-third strip naming the category on nominee and winner scenes. */
export function LowerThird({ category }: { category: RevealCategory }) {
  return (
    <div className="flex w-fit items-center gap-3 rounded-full bg-card/80 py-2 pl-2 pr-5 shadow-[var(--awards-shadow)] backdrop-blur">
      <span className="flex size-9 items-center justify-center rounded-full bg-muted text-lg">
        {category.icon || '🏆'}
      </span>
      <span className="text-sm font-semibold">{category.title}</span>
    </div>
  )
}

export function optionName(option: RevealOption) {
  return option.title || option.product.name
}

export function formatPercent(value: number) {
  return `${Math.round(value)}%`
}

export function formatVotes(value: number) {
  return `${value.toLocaleString('pt-BR')} ${value === 1 ? 'voto' : 'votos'}`
}

/**
 * Icon tile + label above a category title. Keeping the icon out of the title
 * lets multi-line titles start flush left.
 */
export function StageEyebrow({
  category,
  index,
  children,
}: {
  category: RevealCategory
  index: number
  children: React.ReactNode
}) {
  return (
    <div className="mb-3 flex items-center gap-3" style={categoryHue(index)}>
      <span
        aria-hidden
        className="flex size-11 items-center justify-center rounded-xl bg-[hsl(var(--cat)/0.16)] text-2xl ring-1 ring-inset ring-[hsl(var(--cat)/0.45)]"
      >
        {category.icon || '🏆'}
      </span>
      <span className="font-awards text-2xl font-bold tabular-nums text-[hsl(var(--cat))]">
        {children}
      </span>
    </div>
  )
}

const LANE_MIN = 0.1
const LANE_MAX = 0.45
const LANE_STEP = 0.01

/** Keeps the camera lane between 10% and 45% of the screen. */
export function clampLaneWidth(value: number) {
  return Math.min(LANE_MAX, Math.max(LANE_MIN, Math.round(value * 1000) / 1000))
}

/**
 * Empty right-hand lane: the live overlays the streamers' cameras here from its
 * own scene settings. Its width is dragged from the handle on its left edge (or
 * set with ←/→ on the focused handle) to match that layout; the handle hides
 * with the rest of the controls so it never shows on stream.
 */
export function CameraLane({
  width,
  onResize,
  handleVisible,
}: {
  width: number
  onResize: (width: number) => void
  handleVisible: boolean
}) {
  const laneRef = useRef<HTMLDivElement>(null)
  const [dragging, setDragging] = useState(false)
  const [px, setPx] = useState<number | null>(null)

  const clamp = clampLaneWidth

  const measure = () => {
    const lane = laneRef.current
    if (lane) setPx(Math.round(lane.getBoundingClientRect().width))
  }

  const onPointerMove = (event: React.PointerEvent) => {
    if (!dragging) return
    const stage = laneRef.current?.parentElement?.getBoundingClientRect()
    if (!stage) return
    onResize(clamp((stage.right - event.clientX) / stage.width))
    measure()
  }

  const showReadout = dragging || px !== null

  return (
    <div
      ref={laneRef}
      style={{ width: `${width * 100}%` }}
      className="relative z-40 h-full shrink-0"
    >
      {dragging && (
        <div
          aria-hidden
          className="absolute inset-0 bg-primary/[0.06] outline-dashed outline-2 -outline-offset-2 outline-primary/50"
        />
      )}
      <div
        role="separator"
        aria-orientation="vertical"
        aria-label="Largura do espaço das câmeras"
        aria-valuemin={LANE_MIN * 100}
        aria-valuemax={LANE_MAX * 100}
        aria-valuenow={Math.round(width * 100)}
        tabIndex={0}
        onPointerDown={(event) => {
          if (event.button !== 0) return
          event.currentTarget.setPointerCapture(event.pointerId)
          setDragging(true)
          measure()
        }}
        onPointerMove={onPointerMove}
        onPointerUp={() => setDragging(false)}
        onPointerCancel={() => setDragging(false)}
        onLostPointerCapture={() => setDragging(false)}
        onPointerEnter={measure}
        onPointerLeave={() => !dragging && setPx(null)}
        onKeyDown={(event) => {
          if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
          // Keep the arrows from also moving the ceremony forward or back.
          event.stopPropagation()
          event.preventDefault()
          onResize(
            clamp(width + (event.key === 'ArrowLeft' ? LANE_STEP : -LANE_STEP)),
          )
          requestAnimationFrame(measure)
        }}
        onFocus={measure}
        onBlur={() => setPx(null)}
        className={cn(
          'group absolute inset-y-0 left-0 flex w-6 -translate-x-1/2 cursor-col-resize touch-none items-center justify-center outline-none transition-opacity duration-300',
          handleVisible || dragging
            ? 'opacity-100'
            : 'pointer-events-none opacity-0',
        )}
      >
        <span
          aria-hidden
          className={cn(
            'absolute inset-y-0 left-1/2 w-px -translate-x-1/2 border-l border-dashed transition-colors',
            dragging
              ? 'border-primary'
              : 'border-foreground/20 group-hover:border-primary/70 group-focus-visible:border-primary/70',
          )}
        />
        <span
          aria-hidden
          className={cn(
            'relative h-12 w-1.5 rounded-full transition-colors',
            dragging
              ? 'bg-primary'
              : 'bg-foreground/40 group-hover:bg-primary group-focus-visible:bg-primary',
          )}
        />
        {showReadout && px !== null && (
          <span className="absolute left-1/2 top-[calc(50%+2.5rem)] -translate-x-1/2 whitespace-nowrap rounded-full bg-card px-3 py-1 text-xs font-medium tabular-nums shadow-[var(--awards-shadow)] ring-1 ring-foreground/10">
            {px}px · {Math.round(width * 100)}%
          </span>
        )}
      </div>
    </div>
  )
}
