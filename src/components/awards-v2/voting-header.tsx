import Image from 'next/image'
import Logo from '@/assets/logo-benchpromos.svg'
import { cn } from '@/lib/utils'

type Status = 'open' | 'submitted' | 'closed' | 'results'

const STATUS_LABEL: Record<Status, string> = {
  open: 'Votação aberta',
  submitted: 'Cédula enviada',
  closed: 'Votação encerrada',
  results: 'Resultado final',
}

/**
 * The awards masthead. "2026" is set like the Bench logo's sticker: Bench Yellow
 * with a hard violet offset shadow. Every state of the page opens with it, so the
 * edition reads the same on the site and on the live reveal.
 */
export function AwardsHero({
  year,
  status,
  lede,
  aside,
}: {
  year: number
  status: Status
  lede: React.ReactNode
  aside?: React.ReactNode
}) {
  return (
    <header className="container pb-12 pt-10 max-sm:px-4 lg:pb-16 lg:pt-14">
      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] lg:items-center">
        <div className="min-w-0">
          <p className="mb-6 inline-flex items-center gap-2 rounded-full bg-card/70 py-1.5 pl-3 pr-4 text-sm font-medium ring-1 ring-foreground/10">
            <span
              aria-hidden
              className={cn(
                'size-2 rounded-full',
                status === 'open' &&
                  'bg-success shadow-[0_0_0_4px_hsl(var(--success)/0.2)]',
                status === 'submitted' && 'bg-primary',
                status === 'closed' && 'bg-muted-foreground',
                status === 'results' && 'bg-primary',
              )}
            />
            {STATUS_LABEL[status]}
          </p>
          <h1 className="font-awards font-extrabold">
            <span className="flex items-center gap-[0.3em] text-4xl leading-none md:text-5xl lg:text-6xl">
              <Image
                src={Logo}
                alt=""
                priority
                className="size-[1.1em] shrink-0 drop-shadow-[0_6px_16px_rgba(0,0,0,0.45)]"
              />
              Bench Awards
            </span>
            <span
              className="mt-3 block text-7xl font-black leading-none text-primary md:text-8xl lg:text-9xl"
              style={{ textShadow: '0.04em 0.04em 0 hsl(var(--secondary))' }}
            >
              {year}
            </span>
          </h1>
          <p className="mt-6 max-w-[54ch] text-pretty text-muted-foreground sm:text-lg">
            {lede}
          </p>
        </div>
        {aside}
      </div>
    </header>
  )
}
