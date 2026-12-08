'use client'

import { useEffect, useRef } from 'react'
import Image from 'next/image'
import { motion, useIsPresent, useReducedMotion } from 'framer-motion'
import { Trophy } from 'lucide-react'
import type { RankedOption, RevealAwards, RevealCategory } from './reveal-model'
import { rankOptions } from './reveal-model'
import { placeColor } from '@/components/awards-v2/hues'
import {
  LowerThird,
  StageEyebrow,
  ProductShot,
  formatPercent,
  formatVotes,
  optionName,
} from './stage-parts'

const EASE_OUT = [0.2, 0, 0, 1] as const

function useEntrance() {
  const reduce = useReducedMotion()
  return (delay = 0, distance = 24) =>
    reduce
      ? {
          initial: { opacity: 0 },
          animate: { opacity: 1 },
          transition: { duration: 0.3, delay },
        }
      : {
          initial: { opacity: 0, y: distance, filter: 'blur(8px)' },
          animate: { opacity: 1, y: 0, filter: 'blur(0px)' },
          transition: { duration: 0.7, delay, ease: EASE_OUT },
        }
}

/* ------------------------------------------------------------------ title */

export function SceneTitle({
  category,
  index,
  paused,
  duration,
  onDone,
}: {
  category: RevealCategory
  index: number
  paused: boolean
  duration: number
  onDone: () => void
}) {
  const enter = useEntrance()
  useAutoAdvance({ duration, paused, onDone })

  return (
    <div className="ceremony-title-scene flex h-full flex-col items-center justify-center overflow-y-auto px-[8cqw] text-center">
      <motion.div {...enter(0.35, 0)}>
        <StageEyebrow category={category}>
          Categoria {String(index + 1).padStart(2, '0')}
        </StageEyebrow>
      </motion.div>
      <motion.h2
        {...enter(0.45)}
        className="ceremony-display ceremony-title-name max-w-[19ch] break-words text-[clamp(2.5rem,7.5cqw,8rem)] leading-[1.02]"
      >
        {category.title}
      </motion.h2>
      {category.description && (
        <motion.p
          {...enter(0.55)}
          className="mt-6 max-w-[52ch] text-pretty text-lg text-muted-foreground md:text-xl"
        >
          {category.description}
        </motion.p>
      )}
      <motion.p
        {...enter(0.65)}
        className="ceremony-label mt-8 text-xs tabular-nums"
      >
        {category.options.length}{' '}
        {category.options.length === 1 ? 'indicado' : 'indicados'}
      </motion.p>
    </div>
  )
}

export function SceneInterlude({
  opening = false,
  paused,
  duration,
  onDone,
}: {
  opening?: boolean
  paused: boolean
  duration: number
  onDone: () => void
}) {
  const enter = useEntrance()
  useAutoAdvance({ duration, paused, onDone })

  return (
    <div className="ceremony-interlude relative grid size-full place-items-center overflow-y-auto px-[7cqw]">
      <div className="relative my-auto flex w-full min-w-0 flex-col items-center text-center">
        <motion.h2
          {...enter(0.14, 24)}
          className="ceremony-display ceremony-interlude-title"
        >
          <span className="ceremony-interlude-prefix block">
            {opening ? 'O Bench Awards está' : 'Próxima'}
          </span>{' '}
          <span className="ceremony-interlude-main ceremony-gold-type block">
            {opening ? 'começando' : 'categoria'}
          </span>
        </motion.h2>
        <div aria-hidden className="ceremony-interlude-rule" />
      </div>
    </div>
  )
}

/* --------------------------------------------------------------- nominee */

/** Drives the story-style progress bar without re-rendering every frame. */
function useAutoAdvance({
  duration,
  paused,
  onDone,
}: {
  duration: number
  paused: boolean
  onDone: () => void
}) {
  const barRef = useRef<HTMLDivElement>(null)
  const elapsed = useRef(0)
  const done = useRef(onDone)
  done.current = onDone
  // Stop counting once the scene starts leaving, so a step the host just
  // chose isn't overridden by the outgoing nominee finishing its timer.
  const isPresent = useIsPresent()
  const stopped = paused || !isPresent

  useEffect(() => {
    if (stopped) return
    let frame = 0
    let last = performance.now()
    const tickFrame = (now: number) => {
      elapsed.current += now - last
      last = now
      const progress = Math.min(1, elapsed.current / duration)
      if (barRef.current) barRef.current.style.transform = `scaleX(${progress})`
      if (progress >= 1) {
        done.current()
        return
      }
      frame = requestAnimationFrame(tickFrame)
    }
    frame = requestAnimationFrame(tickFrame)
    return () => cancelAnimationFrame(frame)
  }, [duration, stopped])

  return barRef
}

export function SceneNominee({
  category,
  nominee,
  paused,
  duration,
  onDone,
}: {
  category: RevealCategory
  nominee: number
  paused: boolean
  duration: number
  onDone: () => void
}) {
  const enter = useEntrance()
  const reduce = useReducedMotion()
  const option = category.options[nominee]
  const barRef = useAutoAdvance({ duration, paused, onDone })

  return (
    <div className="ceremony-feature grid h-full gap-6 px-[6cqw] pb-4 pt-28">
      <div className="ceremony-feature-layout grid items-center">
        <motion.div
          initial={
            reduce
              ? { opacity: 0 }
              : { opacity: 0, x: 80, scale: 0.94, filter: 'blur(14px)' }
          }
          animate={{ opacity: 1, x: 0, scale: 1, filter: 'blur(0px)' }}
          transition={{ duration: 0.9, ease: EASE_OUT }}
          className="ceremony-feature-shot relative"
        >
          <ProductShot option={option} priority className="size-full" />
        </motion.div>

        <div className="min-w-0">
          <div className="mb-8 flex gap-1.5" aria-hidden>
            {category.options.map((o, i) => (
              <div
                key={o.id}
                className="h-1 flex-1 overflow-hidden rounded-full bg-foreground/15"
              >
                {i < nominee ? (
                  <div className="size-full bg-foreground/70" />
                ) : i === nominee ? (
                  <div
                    ref={barRef}
                    className="size-full origin-left scale-x-0 bg-foreground/90"
                  />
                ) : null}
              </div>
            ))}
          </div>
          <motion.p
            {...enter(0.25)}
            className="font-awards mb-4 text-2xl font-semibold tabular-nums text-muted-foreground"
          >
            Indicado {nominee + 1} de {category.options.length}
          </motion.p>
          {option.brand && (
            <motion.p
              {...enter(0.35)}
              className="mb-2 text-xl font-medium text-primary"
            >
              {option.brand}
            </motion.p>
          )}
          <motion.h3
            {...enter(0.45, 36)}
            className="ceremony-display break-words text-[clamp(2.5rem,5.8cqw,6.5rem)] leading-[0.96]"
          >
            {optionName(option)}
          </motion.h3>
          {option.subtitle && (
            <motion.p
              {...enter(0.6)}
              className="mt-5 max-w-[44ch] text-pretty text-lg text-muted-foreground md:text-xl"
            >
              {option.subtitle}
            </motion.p>
          )}
          {option.badge && (
            <motion.span
              {...enter(0.7)}
              className="mt-6 inline-flex rounded-full bg-primary/10 px-3 py-1 text-sm font-medium text-primary"
            >
              {option.badge}
            </motion.span>
          )}
        </div>
      </div>
      <motion.div {...enter(0.8, 12)}>
        <LowerThird category={category} />
      </motion.div>
    </div>
  )
}

/* ---------------------------------------------------------------- winner */

function CountUp({ value, delay }: { value: number; delay: number }) {
  const ref = useRef<HTMLSpanElement>(null)
  const reduce = useReducedMotion()

  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (reduce) {
      el.textContent = formatPercent(value)
      return
    }
    let frame = 0
    const start = performance.now() + delay * 1000
    const duration = 1400
    const step = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - start) / duration))
      const eased = 1 - Math.pow(1 - t, 4)
      el.textContent = formatPercent(value * eased)
      if (t < 1) frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [value, delay, reduce])

  return (
    <span ref={ref} className="tabular-nums">
      0%
    </span>
  )
}

export function SceneWinner({ category }: { category: RevealCategory }) {
  const enter = useEntrance()
  const reduce = useReducedMotion()
  const ranked = rankOptions(category.options)
  const winner = ranked[0]
  if (!winner) return null
  const tiedWith = ranked.filter(
    (o) => o.id !== winner.id && o.votes === winner.votes,
  )
  const total = ranked.reduce((sum, o) => sum + o.votes, 0)

  return (
    <div className="ceremony-feature ceremony-feature-winner grid h-full gap-6 px-[6cqw] pb-4 pt-28">
      <div className="ceremony-feature-layout grid items-center">
        <div className="min-w-0">
          <motion.p
            {...enter(0.2)}
            className="ceremony-label mb-5 inline-flex items-center gap-3 text-sm"
          >
            <Trophy className="size-6" strokeWidth={1.5} aria-hidden />
            Vencedor
          </motion.p>
          {winner.brand && (
            <motion.p
              {...enter(0.35)}
              className="mb-2 text-xl font-medium text-muted-foreground"
            >
              {winner.brand}
            </motion.p>
          )}
          <motion.h3
            {...enter(0.45, 40)}
            className="ceremony-display break-words text-[clamp(2.75rem,6.4cqw,7.5rem)] leading-[0.95]"
          >
            {optionName(winner)}
          </motion.h3>
          <motion.div
            {...enter(0.7)}
            className="mt-[clamp(1rem,5cqh,3rem)] flex flex-wrap items-end gap-x-6 gap-y-1"
          >
            <p className="ceremony-display ceremony-gold-type text-[clamp(3.5rem,8cqw,8.5rem)] leading-[0.9]">
              <CountUp value={winner.percentage} delay={0.8} />
            </p>
            <p className="pb-2 text-lg text-muted-foreground">
              {formatVotes(winner.votes)}
              <br />
              de {total.toLocaleString('pt-BR')} na categoria
            </p>
          </motion.div>
          {tiedWith.length > 0 && (
            <motion.p
              {...enter(0.9)}
              className="mt-5 text-lg font-medium text-primary"
            >
              Empate técnico com {tiedWith.map(optionName).join(' e ')}
            </motion.p>
          )}
        </div>

        <motion.div
          initial={
            reduce
              ? { opacity: 0 }
              : { opacity: 0, scale: 0.8, y: 40, filter: 'blur(16px)' }
          }
          animate={{ opacity: 1, scale: 1, y: 0, filter: 'blur(0px)' }}
          transition={{ duration: 1.1, ease: EASE_OUT }}
          className="ceremony-feature-shot relative"
        >
          <ProductShot
            option={winner}
            tone="winner"
            priority
            className="size-full"
          />
        </motion.div>
      </div>
      <motion.div {...enter(1, 12)}>
        <LowerThird category={category} />
      </motion.div>
    </div>
  )
}

/* ------------------------------------------------------------ scoreboard */

function ScoreRow({ option, index }: { option: RankedOption; index: number }) {
  const reduce = useReducedMotion()
  const delay = 0.2 + index * 0.12

  return (
    <motion.li
      initial={reduce ? { opacity: 0 } : { opacity: 0, x: -24 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.5, delay, ease: EASE_OUT }}
      className="grid grid-cols-[3.5rem_5rem_minmax(0,1fr)] items-center gap-5 md:grid-cols-[4.5rem_7rem_minmax(0,1fr)_minmax(0,1.2fr)_7rem]"
    >
      <span
        className="font-awards text-5xl font-black tabular-nums md:text-6xl"
        style={{ color: placeColor(option.place) }}
      >
        {option.place}º
      </span>
      <div className="relative aspect-[4/3]">
        <Image
          src={option.product.imageUrl || '/placeholder.svg'}
          alt=""
          fill
          sizes="112px"
          className="object-contain"
        />
      </div>
      <div className="min-w-0">
        {option.brand && (
          <p className="text-sm text-muted-foreground">{option.brand}</p>
        )}
        <p className="font-awards truncate text-xl font-bold md:text-2xl">
          {optionName(option)}
        </p>
      </div>
      <div className="col-span-3 h-3 overflow-hidden rounded-full bg-foreground/10 md:col-span-1">
        <motion.div
          className="h-full rounded-full"
          style={{ backgroundColor: placeColor(option.place) }}
          initial={{ width: 0 }}
          animate={{ width: `${option.percentage}%` }}
          transition={{
            duration: reduce ? 0 : 1,
            delay: delay + 0.2,
            ease: EASE_OUT,
          }}
        />
      </div>
      <p className="col-span-3 text-right md:col-span-1">
        <span className="font-awards text-3xl font-extrabold tabular-nums">
          {formatPercent(option.percentage)}
        </span>
        <span className="block text-sm tabular-nums text-muted-foreground">
          {formatVotes(option.votes)}
        </span>
      </p>
    </motion.li>
  )
}

export function SceneScoreboard({
  category,
  index,
}: {
  category: RevealCategory
  index: number
}) {
  const enter = useEntrance()
  const ranked = rankOptions(category.options)
  const total = ranked.reduce((sum, o) => sum + o.votes, 0)

  return (
    <div className="mx-auto flex size-full max-w-6xl flex-col overflow-y-auto px-[6cqw] pb-4 pt-28">
      <motion.div {...enter(0)} className="mt-auto">
        <StageEyebrow category={category}>
          Resultado da categoria {String(index + 1).padStart(2, '0')}
        </StageEyebrow>
      </motion.div>
      <motion.h3
        {...enter(0.08)}
        className="ceremony-display mb-8 text-[clamp(2.25rem,5cqw,5rem)] leading-[0.96]"
      >
        {category.title}
      </motion.h3>
      <ol className="space-y-6">
        {ranked.map((option, index) => (
          <ScoreRow key={option.id} option={option} index={index} />
        ))}
      </ol>
      <motion.p
        {...enter(0.4 + ranked.length * 0.12)}
        className="mb-auto mt-8 text-muted-foreground"
      >
        {total.toLocaleString('pt-BR')} votos na categoria
      </motion.p>
    </div>
  )
}

/* ---------------------------------------------------------------- finale */

export function SceneFinale({ awards }: { awards: RevealAwards }) {
  const enter = useEntrance()
  const reduce = useReducedMotion()

  return (
    <div className="flex h-full flex-col overflow-y-auto px-[5cqw] pb-8 pt-28">
      <motion.h2
        {...enter(0)}
        className="ceremony-display mb-2 text-[clamp(2.5rem,6cqw,6rem)] leading-[0.96]"
      >
        Os campeões de {awards.year}
      </motion.h2>
      <motion.p {...enter(0.1)} className="mb-10 text-lg text-muted-foreground">
        Escolhidos por quem acompanha o Bench Promos. Obrigado por votar.
      </motion.p>
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(200px,1fr))] gap-x-6 gap-y-8">
        {awards.categories.map((category, index) => {
          const winner = rankOptions(category.options)[0]
          if (!winner) return null
          return (
            <motion.li
              key={category.id}
              initial={reduce ? { opacity: 0 } : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.5,
                delay: 0.2 + index * 0.05,
                ease: EASE_OUT,
              }}
              className="min-w-0"
            >
              <p className="truncate text-sm text-muted-foreground">
                <span aria-hidden className="mr-1.5">
                  {category.icon}
                </span>
                {category.shortTitle || category.title}
              </p>
              <div className="relative my-2 aspect-[4/3]">
                <Image
                  src={winner.product.imageUrl || '/placeholder.svg'}
                  alt=""
                  fill
                  sizes="240px"
                  className="object-contain drop-shadow-[0_12px_16px_rgba(0,0,0,0.5)]"
                />
              </div>
              <p className="font-awards line-clamp-2 text-xl font-bold leading-tight">
                {optionName(winner)}
              </p>
            </motion.li>
          )
        })}
      </ul>
    </div>
  )
}
