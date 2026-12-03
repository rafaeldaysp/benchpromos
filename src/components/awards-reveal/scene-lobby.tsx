'use client'

import { useState } from 'react'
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
    <div className="ceremony-lobby h-full overflow-y-auto px-[6cqw] pb-8 pt-28">
      <div className="min-w-0">
        <div aria-hidden className="ceremony-divider mb-6" />
        <h1 className="ceremony-display">
          <span className="block text-[clamp(2.75rem,7.2cqw,8rem)] leading-[0.94]">
            Bench Awards
          </span>
          <span className="ceremony-gold-type mt-1 block text-[clamp(4.5rem,13.5cqw,14rem)] leading-[0.85]">
            {awards.year}
          </span>
        </h1>

        <p className="mt-7 max-w-[48ch] text-pretty text-base tabular-nums text-muted-foreground">
          {awards.categories.length} categorias · {nominees} indicados ·{' '}
          {votes.toLocaleString('pt-BR')} votos
        </p>

        <div className="mt-8 flex flex-wrap items-center gap-3">
          <Button
            size="lg"
            onClick={onStart}
            disabled={awards.categories.length === 0}
            className="ceremony-primary h-12 gap-2 rounded-full px-6 text-sm font-semibold transition-[transform,box-shadow] active:scale-[0.96]"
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
            <label className="flex items-center gap-2 text-sm text-muted-foreground">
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

        <dl className="ceremony-shortcuts mt-8 grid max-w-lg gap-x-4 gap-y-2 border-t border-primary/15 pt-5 text-xs text-muted-foreground">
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

      <section className="ceremony-running-order flex min-h-0 flex-col rounded-2xl px-4 py-5 sm:px-5">
        <h2 className="ceremony-label mb-2 px-2 text-xs">Ordem da cerimônia</h2>
        <ol className="min-h-0 space-y-1 overflow-y-auto pr-1">
          {awards.categories.map((category, index) => {
            const done = index < revealedCount
            const current = index === resumeAt && !finished
            return (
              <li key={category.id}>
                <button
                  type="button"
                  onClick={() => onJump(index)}
                  className={cn(
                    'grid min-h-11 w-full grid-cols-[1.75rem_1.25rem_minmax(0,1fr)_1rem] items-center gap-2 rounded-lg p-2 text-left transition-[background-color,transform] hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring active:scale-[0.96]',
                    current && 'bg-muted',
                  )}
                >
                  <span className="text-xs font-semibold tabular-nums text-primary">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <span aria-hidden>{category.icon || '🏆'}</span>
                  <span
                    className={cn(
                      'break-words text-sm',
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
