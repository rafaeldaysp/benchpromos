import { CheckCircle2, Gift, Mail, Youtube } from 'lucide-react'

// Live ceremony details. Update these each edition.
const LIVE_WHEN = '11/12 às 19h00'
const LIVE_CHANNEL = 'Lucas Ishii'

interface GiveawayBannerProps {
  hasVoted: boolean
}

/** Giveaway rules, shown beside the masthead. Sending the ballot is the entry. */
export function GiveawayBanner({ hasVoted }: GiveawayBannerProps) {
  return (
    <aside className="rounded-2xl bg-card p-6 shadow-[var(--awards-shadow)] ring-1 ring-foreground/[0.08]">
      <div className="mb-4 flex items-center gap-3">
        <span
          className={
            hasVoted
              ? 'flex size-10 items-center justify-center rounded-full bg-success/15 text-success'
              : 'flex size-10 items-center justify-center rounded-full bg-secondary/20 text-violet-soft'
          }
        >
          {hasVoted ? (
            <CheckCircle2 className="size-5" />
          ) : (
            <Gift className="size-5" />
          )}
        </span>
        <div>
          <h2 className="font-awards text-xl font-bold leading-tight">
            {hasVoted ? 'Você está no sorteio' : 'Vote e concorra no sorteio'}
          </h2>
        </div>
      </div>
      <p className="mb-4 text-sm text-muted-foreground">
        {hasVoted
          ? 'Sua cédula já conta como inscrição. Agora é só acompanhar a live.'
          : 'Quem envia a cédula entra automaticamente no sorteio da live de premiação.'}
      </p>
      <ul className="space-y-3 text-sm">
        <li className="flex gap-3">
          <Youtube
            className="mt-0.5 size-4 shrink-0 text-muted-foreground"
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
            className="mt-0.5 size-4 shrink-0 text-muted-foreground"
            aria-hidden
          />
          <span>
            Se você for sorteado, responda o e-mail com a palavra-chave revelada
            na live.
          </span>
        </li>
      </ul>
    </aside>
  )
}
