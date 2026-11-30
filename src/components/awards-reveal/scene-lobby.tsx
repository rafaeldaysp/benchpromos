'use client'

import { useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { Check, Play, RotateCcw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import type { RevealAwards } from './reveal-model'

const SHORTCUTS: [string, string][] = [
  ['Espaço ou →', 'avançar'],
  ['←', 'voltar'],
  ['P', 'pausar os indicados'],
  ['M', 'som'],
  ['F', 'tela cheia'],
  ['H', 'esconder controles'],
  ['C', 'espaço das câmeras'],
  ['L', 'voltar para cá'],
]

export function SceneLobby({
  awards,
  editions,
  onSelectEdition,
  revealedCount,
  resumeAt,
  onStart,
  onJump,
  onReset,
}: {
  awards: RevealAwards
  editions: { id: string; year: number }[]
  onSelectEdition: (id: string) => void
  revealedCount: number
  /** Category the ceremony stopped at, if any progress was saved. */
  resumeAt: number | null
  onStart: () => void
  onJump: (category: number) => void
  onReset: () => void
}) {
  const reduce = useReducedMotion()
  const [confirmReset, setConfirmReset] = useState(false)
  const nominees = awards.categories.reduce(
    (sum, c) => sum + c.options.length,
    0,
  )
  const votes = awards.categories.reduce(
    (sum, c) => sum + c.options.reduce((s, o) => s + (o._count?.votes ?? 0), 0),
    0,
  )
  const finished =
    revealedCount === awards.categories.length && awards.categories.length > 0

  return (
    <div className="grid h-full gap-12 overflow-y-auto px-[6cqw] pb-10 pt-32 lg:grid-cols-[1fr_minmax(22rem,30rem)] lg:overflow-hidden">
      <div className="flex flex-col justify-center">
        <motion.h1
          initial={
            reduce
              ? { opacity: 0 }
              : { opacity: 0, y: 40, filter: 'blur(10px)' }
          }
          animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
          transition={{ duration: 0.9, ease: [0.2, 0, 0, 1] }}
          className="font-awards font-black leading-[0.8]"
        >
          <span className="block text-[clamp(3rem,7cqw,7rem)] leading-[0.9]">
            Bench Awards
          </span>
          <span className="mb-[-0.06em] mt-[0.04em] block text-[clamp(7rem,19cqw,19rem)] tabular-nums leading-[0.78]">
            {awards.year}
          </span>
        </motion.h1>

        <p className="mt-6 max-w-[48ch] text-pretty text-lg text-muted-foreground">
          {awards.categories.length} categorias, {nominees} indicados e{' '}
          {votes.toLocaleString('pt-BR')} votos.{' '}
          {resumeAt !== null && !finished
            ? `A cerimônia parou na categoria ${resumeAt + 1}.`
            : 'Os resultados só aparecem quando você revelar cada categoria.'}
        </p>

        <div className="mt-8 flex flex-wrap items-center gap-3">
          <Button
            size="lg"
            onClick={onStart}
            disabled={awards.categories.length === 0}
            className="h-12 gap-2 rounded-full px-6 text-base font-semibold transition-transform active:scale-[0.96]"
          >
            <Play className="size-4 fill-current" aria-hidden />
            {finished
              ? 'Ver os campeões'
              : resumeAt !== null
                ? `Continuar da categoria ${resumeAt + 1}`
                : 'Começar a cerimônia'}
          </Button>

          {resumeAt !== null &&
            (confirmReset ? (
              <span className="flex items-center gap-2">
                <Button
                  variant="destructive"
                  size="lg"
                  className="h-12 rounded-full px-5"
                  onClick={() => {
                    setConfirmReset(false)
                    onReset()
                  }}
                >
                  Apagar progresso
                </Button>
                <Button
                  variant="ghost"
                  size="lg"
                  className="h-12 rounded-full"
                  onClick={() => setConfirmReset(false)}
                >
                  Cancelar
                </Button>
              </span>
            ) : (
              <Button
                variant="ghost"
                size="lg"
                className="h-12 gap-2 rounded-full text-muted-foreground"
                onClick={() => setConfirmReset(true)}
              >
                <RotateCcw className="size-4" aria-hidden />
                Recomeçar do zero
              </Button>
            ))}

          {editions.length > 1 && (
            <label className="ml-auto flex items-center gap-2 text-sm text-muted-foreground">
              Edição
              <select
                value={awards.id}
                onChange={(e) => onSelectEdition(e.target.value)}
                className="h-10 rounded-full border border-input bg-card px-3 text-foreground"
              >
                {editions.map((edition) => (
                  <option key={edition.id} value={edition.id}>
                    {edition.year}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>

        <dl className="mt-12 grid max-w-xl grid-cols-2 gap-x-6 gap-y-2 text-sm text-muted-foreground">
          {SHORTCUTS.map(([key, action]) => (
            <div key={key} className="flex items-center gap-3">
              <dt>
                <kbd className="rounded-md bg-muted px-2 py-0.5 text-xs font-semibold text-foreground">
                  {key}
                </kbd>
              </dt>
              <dd>{action}</dd>
            </div>
          ))}
        </dl>
      </div>

      <section
        aria-label="Ordem das categorias"
        className="flex min-h-0 flex-col"
      >
        <p className="mb-3 text-sm text-muted-foreground">
          Ordem da cerimônia. Clique para ir direto a uma categoria.
        </p>
        <ol className="min-h-0 flex-1 space-y-1 overflow-y-auto pr-2">
          {awards.categories.map((category, index) => {
            const done = index < revealedCount
            const current = index === resumeAt && !finished
            return (
              <li key={category.id}>
                <button
                  type="button"
                  onClick={() => onJump(index)}
                  className={cn(
                    'grid w-full grid-cols-[2.25rem_1.75rem_minmax(0,1fr)_1.25rem] items-center gap-2 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    current && 'bg-muted',
                  )}
                >
                  <span className="font-awards text-lg font-bold tabular-nums text-muted-foreground">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <span aria-hidden>{category.icon || '🏆'}</span>
                  <span
                    className={cn(
                      'truncate text-sm',
                      done && 'text-muted-foreground',
                    )}
                  >
                    {category.title}
                  </span>
                  {done ? (
                    <Check
                      className="size-4 text-success"
                      aria-label="Revelada"
                    />
                  ) : current ? (
                    <span
                      className="size-2 justify-self-center rounded-full bg-primary"
                      aria-label="Atual"
                    />
                  ) : null}
                </button>
              </li>
            )
          })}
        </ol>
      </section>
    </div>
  )
}
