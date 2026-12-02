import Link from 'next/link'
import {
  CheckCircle2,
  Gift,
  KeyRound,
  Mail,
  RotateCcw,
  Trophy,
  Vote,
  Youtube,
  type LucideIcon,
} from 'lucide-react'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'

// Live ceremony details. Update these each edition.
export const LIVE_WHEN = '11/12 às 19h00'
const LIVE_DATE = '11/12/2026'
const LIVE_CHANNEL = 'Lucas Ishii'
const GIVEAWAYS_HREF = '/sorteios'

interface GiveawayBannerProps {
  hasVoted: boolean
}

function Item({
  icon: Icon,
  children,
}: {
  icon: LucideIcon
  children: React.ReactNode
}) {
  return (
    <li className="flex gap-3">
      <Icon
        aria-hidden
        className="mt-0.5 size-5 shrink-0 text-muted-foreground"
      />
      <span className="text-pretty">{children}</span>
    </li>
  )
}

// Both panels share one grid cell so the card keeps the height of the taller
// one: switching tabs never moves the masthead beside it.
const PANEL =
  'col-start-1 row-start-1 mt-0 data-[state=inactive]:invisible data-[state=inactive]:block'

/**
 * Prize card beside the masthead: how to take part, and the rules of the prize
 * draw at the live. Sending the ballot is the entry.
 */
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
        <h2 className="font-awards text-2xl font-bold leading-tight sm:text-[1.75rem]">
          {hasVoted ? 'Você está concorrendo' : 'Vote e concorra a prêmios'}
        </h2>
      </div>

      <Tabs defaultValue="how">
        <TabsList className="mb-5 grid h-11 w-full grid-cols-2 rounded-full bg-background/60 p-1 ring-1 ring-foreground/[0.06]">
          <TabsTrigger
            value="how"
            className="h-9 rounded-full text-sm data-[state=active]:bg-muted data-[state=active]:shadow-none"
          >
            Como participar
          </TabsTrigger>
          <TabsTrigger
            value="rules"
            className="h-9 rounded-full text-sm data-[state=active]:bg-muted data-[state=active]:shadow-none"
          >
            Regras
          </TabsTrigger>
        </TabsList>

        <div className="grid">
          <TabsContent value="how" forceMount className={PANEL}>
            <p className="mb-5 text-pretty text-base text-muted-foreground sm:text-lg">
              {hasVoted
                ? 'Seus votos já contam como inscrição. Agora é só acompanhar a live.'
                : 'Quem envia os votos concorre automaticamente aos prêmios da live de premiação.'}
            </p>
            <ul className="space-y-4 text-base">
              <Item icon={Youtube}>
                Live no dia{' '}
                <strong className="font-semibold">{LIVE_WHEN}</strong>, no canal{' '}
                <strong className="font-semibold">{LIVE_CHANNEL}</strong> no
                YouTube.
              </Item>
              <Item icon={Mail}>
                Se você for premiado, responda o e-mail com a palavra-chave
                revelada na live.
              </Item>
            </ul>
          </TabsContent>

          <TabsContent value="rules" forceMount className={PANEL}>
            <ul className="space-y-3 text-[15px] leading-snug">
              <Item icon={Vote}>
                Exclusiva para quem enviar os votos do Bench Awards.
              </Item>
              <Item icon={Youtube}>
                Ao vivo em{' '}
                <strong className="font-semibold">{LIVE_DATE}</strong>, a partir
                das 19h, no canal{' '}
                <strong className="font-semibold">{LIVE_CHANNEL}</strong>.
              </Item>
              <Item icon={KeyRound}>
                Uma palavra-chave é divulgada na live. O premiado recebe um
                e-mail e precisa respondê-lo com ela. Pequenos erros de
                digitação valem, se a palavra ainda for reconhecível.
              </Item>
              <Item icon={RotateCcw}>
                Sem a palavra-chave correta, é feita uma nova premiação.
              </Item>
              <Item icon={Trophy}>
                Cada participante ganha no máximo um prêmio. Se for premiado de
                novo, vale só o primeiro e outra pessoa é premiada.
              </Item>
            </ul>
          </TabsContent>
        </div>
      </Tabs>

      {hasVoted && (
        <Link
          href={GIVEAWAYS_HREF}
          className="mt-6 inline-flex h-11 items-center gap-2 rounded-full bg-secondary/20 px-5 text-sm font-semibold ring-1 ring-inset ring-secondary/40 transition-[background-color,transform] duration-150 hover:bg-secondary/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring active:scale-[0.96]"
        >
          <Gift aria-hidden className="size-4 text-violet-soft" />
          Ver prêmios e regulamento completo
        </Link>
      )}
    </aside>
  )
}
