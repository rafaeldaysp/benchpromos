import { CheckCircle2, Gift, Mail, Youtube } from 'lucide-react'

// Live ceremony details. Update these each edition.
export const LIVE_WHEN = '11/12 às 19h00'
const LIVE_CHANNEL = 'Lucas Ishii'

interface GiveawayBannerProps {
  hasVoted: boolean
}

/** Prize rules, shown beside the masthead. Sending the ballot is the entry. */
export function GiveawayBanner({ hasVoted }: GiveawayBannerProps) {
  return (
    <aside className="rounded-3xl bg-card p-6 shadow-[var(--awards-shadow)] ring-1 ring-foreground/[0.08] sm:p-8">
      <div className="mb-5 flex items-center gap-4">
        <span
          className={
            hasVoted
              ? 'flex size-12 shrink-0 items-center justify-center rounded-full bg-success/15 text-success'
              : 'flex size-12 shrink-0 items-center justify-center rounded-full bg-secondary/20 text-violet-soft'
          }
        >
          {hasVoted ? (
            <CheckCircle2 className="size-6" />
          ) : (
            <Gift className="size-6" />
          )}
        </span>
        <div>
          <h2 className="font-awards text-2xl font-bold leading-tight sm:text-[1.75rem]">
            {hasVoted ? 'Você está concorrendo' : 'Vote e concorra a prêmios'}
          </h2>
        </div>
      </div>
      <p className="mb-6 text-pretty text-base text-muted-foreground sm:text-lg">
        {hasVoted
          ? 'Sua cédula já conta como inscrição. Agora é só acompanhar a live.'
          : 'Quem envia a cédula concorre automaticamente aos prêmios da live de premiação.'}
      </p>
      <ul className="space-y-4 text-base">
        <li className="flex gap-3">
          <Youtube
            className="mt-0.5 size-5 shrink-0 text-muted-foreground"
            aria-hidden
          />
          <span>
            Live no dia <strong className="font-semibold">{LIVE_WHEN}</strong>,
            no canal <strong className="font-semibold">{LIVE_CHANNEL}</strong>{' '}
            no YouTube.
          </span>
        </li>
        <li className="flex gap-3">
          <Mail
            className="mt-0.5 size-5 shrink-0 text-muted-foreground"
            aria-hidden
          />
          <span>
            Se você for premiado, responda o e-mail com a palavra-chave revelada
            na live.
          </span>
        </li>
      </ul>
    </aside>
  )
}
