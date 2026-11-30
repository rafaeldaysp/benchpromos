'use client'

import { useEffect, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { placeColor } from '@/components/awards-v2/hues'
import { cn } from '@/lib/utils'
import {
  placementsBeforeWinner,
  rankOptions,
  type RankedOption,
  type RevealCategory,
} from './reveal-model'
import {
  ProductShot,
  StageEyebrow,
  formatPercent,
  formatVotes,
  optionName,
} from './stage-parts'

export type Suspense = {
  /** Option the spotlight lands on. */
  targetId: string
  kind: 'placement' | 'winner'
  place: number
  duration: number
}

/**
 * Hop times for a spotlight that starts fast and slows down, ending on `target`.
 * Returns [delayMs, contenderIndex] pairs.
 */
function spotlightPath(contenders: number, target: number, duration: number) {
  const times: number[] = []
  let gap = 90
  let at = 0
  while (at + gap < duration - 250) {
    at += gap
    times.push(at)
    gap *= 1.13
  }
  const start =
    (((target - (times.length - 1)) % contenders) + contenders) % contenders
  return times.map((time, hop) => [time, (start + hop) % contenders] as const)
}

function placeLabel(place: number) {
  return `${place}º lugar`
}

export function SceneLineup({
  category,
  index,
  placed,
  suspense,
}: {
  category: RevealCategory
  index: number
  placed: number
  suspense: Suspense | null
}) {
  const reduce = useReducedMotion()
  const ranked = rankOptions(category.options)
  const byId = new Map(ranked.map((o) => [o.id, o]))
  // The bottom `placed` of the ranking already have their plate.
  const placedIds = new Set(
    ranked.slice(ranked.length - placed).map((o) => o.id),
  )
  const contenders = category.options.filter((o) => !placedIds.has(o.id))
  const [lit, setLit] = useState<string | null>(null)

  useEffect(() => {
    if (!suspense) {
      setLit(null)
      return
    }
    if (reduce) {
      setLit(suspense.targetId)
      return
    }
    const target = contenders.findIndex((o) => o.id === suspense.targetId)
    const timers = spotlightPath(
      contenders.length,
      Math.max(0, target),
      suspense.duration,
    ).map(([delay, index]) =>
      window.setTimeout(() => setLit(contenders[index].id), delay),
    )
    setLit(contenders[0]?.id ?? null)
    return () => timers.forEach(window.clearTimeout)
    // contenders is derived from props that can't change while suspense runs
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [suspense, reduce])

  const nextPlacement = ranked[ranked.length - 1 - placed]
  // The nominee placed most recently holds the spotlight until the next reveal.
  const latest = placed > 0 ? ranked[ranked.length - placed] : null
  const winnerNext = placed >= placementsBeforeWinner(ranked)
  const columns = Math.min(category.options.length, 6)

  return (
    <div className="flex h-full flex-col px-[5cqw] pb-4 pt-28">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-x-10 gap-y-4">
        <div>
          <StageEyebrow category={category} index={index}>
            Categoria {String(index + 1).padStart(2, '0')}
          </StageEyebrow>
          <h3 className="font-awards max-w-[20ch] text-balance text-[clamp(2.25rem,4.5cqw,4.5rem)] font-extrabold leading-[0.98]">
            {category.title}
          </h3>
        </div>

        <div className="min-w-64" aria-live="polite">
          {suspense ? (
            <>
              <p className="font-awards mb-2 text-3xl font-extrabold">
                {suspense.kind === 'winner'
                  ? 'Revelando o vencedor…'
                  : `Revelando o ${placeLabel(suspense.place)}…`}
              </p>
              <div className="h-1.5 overflow-hidden rounded-full bg-foreground/15">
                <div
                  key={suspense.targetId + suspense.kind}
                  className={cn(
                    'h-full origin-left rounded-full',
                    suspense.kind === 'winner' ? 'bg-primary' : 'bg-foreground',
                  )}
                  style={{
                    animation: `awards-fill ${suspense.duration}ms linear forwards`,
                  }}
                />
              </div>
            </>
          ) : (
            <>
              {latest && (
                <motion.p
                  key={latest.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4, ease: [0.2, 0, 0, 1] }}
                  className="font-awards mb-1 text-3xl font-extrabold"
                  style={{ color: placeColor(latest.place) }}
                >
                  {placeLabel(latest.place)}: {optionName(latest)}
                </motion.p>
              )}
              <p className="font-awards text-3xl font-bold text-muted-foreground">
                {winnerNext
                  ? `A seguir: o vencedor entre ${contenders.length} finalistas`
                  : `A seguir: ${placeLabel(nextPlacement.place)}`}
              </p>
            </>
          )}
        </div>
      </div>

      <ul
        className="grid min-h-0 flex-1 items-end gap-6"
        style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
      >
        {category.options.map((option, index) => {
          const result = byId.get(option.id) as RankedOption
          const isPlaced = placedIds.has(option.id)
          const isLit = lit === option.id
          const isLatest = !suspense && latest?.id === option.id
          const isFinalist = !suspense && winnerNext && !isPlaced
          const medal = placeColor(result.place)
          const dimmed =
            (isPlaced && !isLatest) || (suspense !== null && !isLit)

          return (
            <motion.li
              key={option.id}
              initial={reduce ? { opacity: 0 } : { opacity: 0, y: 32 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.6,
                delay: index * 0.1,
                ease: [0.2, 0, 0, 1],
              }}
              className="flex h-full min-h-0 flex-col"
            >
              <div
                className={cn(
                  'relative min-h-[160px] flex-1 transition-[opacity,transform,filter] duration-200',
                  dimmed && 'opacity-40 saturate-50',
                  (isLit || isLatest) && !reduce && 'scale-[1.04]',
                )}
              >
                {isLatest && (
                  <div
                    aria-hidden
                    className="absolute inset-[-6%] rounded-full opacity-60 blur-3xl"
                    style={{
                      background: `radial-gradient(closest-side, ${medal}, transparent)`,
                    }}
                  />
                )}
                <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex justify-center">
                  <AnimatePresence>
                    {(isLatest || isFinalist) && (
                      <motion.span
                        key={isLatest ? 'place' : 'finalist'}
                        initial={
                          reduce
                            ? { opacity: 0 }
                            : { opacity: 0, scale: 0.6, y: 10 }
                        }
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.9 }}
                        transition={{
                          type: 'spring',
                          duration: 0.5,
                          bounce: 0.3,
                        }}
                        className={cn(
                          'font-awards whitespace-nowrap rounded-full px-4 py-1.5 font-extrabold shadow-[var(--awards-shadow)]',
                          isLatest
                            ? 'text-2xl text-background'
                            : 'bg-secondary text-xl text-secondary-foreground',
                        )}
                        style={
                          isLatest ? { backgroundColor: medal } : undefined
                        }
                      >
                        {isLatest ? placeLabel(result.place) : 'Finalista'}
                      </motion.span>
                    )}
                  </AnimatePresence>
                </div>
                {isLit && (
                  <div
                    aria-hidden
                    className={cn(
                      'absolute inset-x-[10%] bottom-0 top-[-30%] rounded-b-full blur-2xl',
                      suspense?.kind === 'winner'
                        ? 'bg-[linear-gradient(to_bottom,transparent,hsl(var(--primary)/0.22))]'
                        : 'bg-[linear-gradient(to_bottom,transparent,hsl(var(--foreground)/0.18))]',
                    )}
                  />
                )}
                <ProductShot
                  option={option}
                  tone={isPlaced && !isLatest ? 'dim' : 'violet'}
                  className="size-full"
                />
              </div>

              <div
                className={cn(
                  'mt-4 min-w-0 transition-opacity duration-200',
                  dimmed && 'opacity-60',
                )}
              >
                {option.brand && (
                  <p className="truncate text-sm text-muted-foreground">
                    {option.brand}
                  </p>
                )}
                <p className="font-awards line-clamp-2 min-h-[2.5em] text-[clamp(1.125rem,1.6cqw,1.75rem)] font-bold leading-tight">
                  {optionName(option)}
                </p>
              </div>

              <div className="mt-4 h-[5.5rem]">
                <AnimatePresence initial={false}>
                  {isPlaced && (
                    <motion.div
                      initial={
                        reduce
                          ? { opacity: 0 }
                          : { opacity: 0, y: 12, filter: 'blur(6px)' }
                      }
                      animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                      exit={{ opacity: 0, y: 6 }}
                      transition={{ duration: 0.5, ease: [0.2, 0, 0, 1] }}
                      className="flex items-end gap-4 border-t-2 pt-3"
                      style={{ borderColor: medal }}
                    >
                      <span
                        className="font-awards text-5xl font-black tabular-nums leading-none"
                        style={{ color: medal }}
                      >
                        {result.place}º
                      </span>
                      <span className="pb-0.5 text-sm leading-snug text-muted-foreground">
                        <span className="font-awards block text-2xl font-bold tabular-nums text-foreground">
                          {formatPercent(result.percentage)}
                        </span>
                        {formatVotes(result.votes)}
                      </span>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </motion.li>
          )
        })}
      </ul>
    </div>
  )
}
