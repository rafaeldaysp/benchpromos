import Image from 'next/image'
import Link from 'next/link'
import { gql } from '@apollo/client'
import { CalendarDays } from 'lucide-react'
import Logo from '@/assets/logo-benchpromos.svg'
import { getClient } from '@/lib/apollo'
import { cn } from '@/lib/utils'
import { LIVE_WHEN } from './giveaway-banner'

const GET_AWARDS_BANNER = gql`
  query GetAwardsBanner {
    allAwards {
      id
      year
      isActive
      showResults
      categories {
        id
        options {
          id
          product {
            id
            imageUrl
          }
        }
      }
    }
  }
`

const GET_MY_BANNER_VOTES = gql`
  query GetMyAwardsBannerVotes {
    myAwardsVotes {
      id
      awardsCategoryOptionId
    }
  }
`

type BannerAwards = {
  id: string
  year: number
  isActive: boolean
  showResults: boolean
  categories: {
    id: string
    options: { id: string; product: { id: string; imageUrl: string | null } }[]
  }[]
}

type Status = 'open' | 'submitted' | 'closed' | 'results'

export type AwardsBannerData = {
  year: number
  status: Status
  categoryCount: number
  shots: { id: string; imageUrl: string }[]
}

const LINEUP_SIZE = 5

/**
 * The current edition as the home banner needs it, or null when there's nothing
 * to promote (no edition, last year's edition, or the API is down: the home page
 * must never fail because of the banner).
 */
export async function getAwardsBanner(
  token?: string,
): Promise<AwardsBannerData | null> {
  try {
    const [{ data }, votesResult] = await Promise.all([
      getClient().query<{ allAwards: BannerAwards[] }>({
        query: GET_AWARDS_BANNER,
        errorPolicy: 'ignore',
      }),
      token
        ? getClient().query<{
            myAwardsVotes: { id: string; awardsCategoryOptionId: string }[]
          }>({
            query: GET_MY_BANNER_VOTES,
            context: { headers: { Authorization: `Bearer ${token}` } },
            errorPolicy: 'ignore',
          })
        : Promise.resolve(null),
    ])

    // allAwards comes ordered by year, newest first.
    const awards = data?.allAwards?.[0]
    if (!awards || awards.categories.length === 0) return null
    if (awards.year < new Date().getFullYear()) return null

    const votedOptions = new Set(
      (votesResult?.data?.myAwardsVotes ?? []).map(
        (vote) => vote.awardsCategoryOptionId,
      ),
    )
    const submitted = awards.categories.every((category) =>
      category.options.some((option) => votedOptions.has(option.id)),
    )

    const status: Status = awards.showResults
      ? 'results'
      : !awards.isActive
        ? 'closed'
        : submitted
          ? 'submitted'
          : 'open'

    return {
      year: awards.year,
      status,
      categoryCount: awards.categories.length,
      shots: pickLineup(awards.categories),
    }
  } catch {
    return null
  }
}

/**
 * One nominee from categories spread across the running order, so the lineup
 * shows the range of the edition instead of five laptops. Always the first
 * option of each category: picking by votes would leak the standings.
 */
function pickLineup(categories: BannerAwards['categories']) {
  const seen = new Set<string>()
  const pool = categories.flatMap((category) => {
    const option = category.options.find(
      (o) => o.product.imageUrl && !seen.has(o.product.id),
    )
    if (!option?.product.imageUrl) return []
    seen.add(option.product.id)
    return [{ id: option.id, imageUrl: option.product.imageUrl }]
  })
  const count = Math.min(LINEUP_SIZE, pool.length)
  return Array.from(
    { length: count },
    (_, i) => pool[Math.floor((i * pool.length) / count)],
  )
}

const COPY: Record<
  Status,
  {
    label: string
    cta: string
    lede: (year: number, count: number) => string
  }
> = {
  open: {
    label: 'Votação aberta',
    cta: 'Votar agora',
    lede: (year, count) =>
      `Escolha os melhores produtos de ${year} em ${count} categorias e concorra a prêmios.`,
  },
  submitted: {
    label: 'Cédula enviada',
    cta: 'Ver minha cédula',
    lede: () =>
      'Seu voto está registrado e você já está concorrendo aos prêmios.',
  },
  closed: {
    label: 'Votação encerrada',
    cta: 'Ver indicados',
    lede: (_, count) =>
      `A votação terminou. Os vencedores das ${count} categorias saem na live.`,
  },
  results: {
    label: 'Resultado final',
    cta: 'Ver vencedores',
    lede: (_, count) =>
      `Os vencedores das ${count} categorias já foram revelados.`,
  },
}

// Lineup slot sizes by distance from the center nominee: the middle one stands
// in front and the outer ones step back into the dark.
// Phones get the three center nominees only, a size up.
const SLOT = [
  'z-30 w-[46%] sm:w-[34%]',
  'z-20 -mx-[5%] w-[34%] brightness-[0.8] sm:-mx-[4%] sm:w-[25%]',
  'z-10 w-[19%] brightness-[0.55] max-sm:hidden',
]

/**
 * Home page banner for the awards, in the awards' own Amethyst palette whatever
 * theme the site is in: the masthead's yellow "2026" sticker on the left, a
 * lineup of nominees on a lit stage on the right.
 */
export function AwardsHomeBanner({
  data,
  className,
}: {
  data: AwardsBannerData
  className?: string
}) {
  const { year, status, categoryCount, shots } = data
  const copy = COPY[status]
  const center = (shots.length - 1) / 2

  return (
    <Link
      href="/awards"
      className={cn(
        'awards-amethyst group relative isolate block overflow-hidden rounded-3xl shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08),0_24px_48px_-20px_rgba(13,9,25,0.55)] outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
        className,
      )}
    >
      {/* Stage lights: violet from above the lineup, a warm orange spill at the edge. */}
      <div
        aria-hidden
        className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_42%_95%_at_74%_-5%,hsl(var(--secondary)/0.5),transparent_72%),radial-gradient(ellipse_30%_60%_at_102%_100%,hsl(var(--hue-2)/0.16),transparent_70%),radial-gradient(ellipse_40%_80%_at_0%_0%,hsl(var(--secondary)/0.14),transparent_70%)] max-lg:bg-[radial-gradient(ellipse_90%_55%_at_50%_-5%,hsl(var(--secondary)/0.45),transparent_75%)]"
      />

      <div className="grid gap-4 px-5 pb-6 pt-2 sm:px-8 sm:pb-8 sm:pt-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:items-center lg:gap-8 lg:py-6 lg:pl-10 lg:pr-6">
        <div className="min-w-0 lg:py-4">
          <p className="inline-flex items-center gap-2 rounded-full bg-card/70 py-1 pl-2.5 pr-3.5 text-[13px] font-medium ring-1 ring-foreground/10">
            <span
              aria-hidden
              className={cn(
                'size-2 rounded-full',
                status === 'open' &&
                  'bg-success shadow-[0_0_0_3px_hsl(var(--success)/0.2)]',
                status === 'submitted' && 'bg-primary',
                status === 'closed' && 'bg-muted-foreground',
                status === 'results' && 'bg-primary',
              )}
            />
            {copy.label}
          </p>

          <h2 className="font-awards mt-4 text-[1.75rem] font-extrabold leading-none sm:text-4xl">
            <Image
              src={Logo}
              alt=""
              className="mr-[0.25em] inline-block size-[1.1em] align-[-0.24em] drop-shadow-[0_4px_12px_rgba(0,0,0,0.45)]"
            />
            Bench Awards{' '}
            <span
              className="whitespace-nowrap text-[1.3em] font-black text-primary"
              style={{ textShadow: '0.045em 0.045em 0 hsl(var(--secondary))' }}
            >
              {year}
            </span>
          </h2>

          <p className="mt-3 max-w-[44ch] text-pretty text-[15px] leading-relaxed text-muted-foreground sm:text-base">
            {copy.lede(year, categoryCount)}
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3">
            <span className="inline-flex h-11 items-center rounded-full bg-primary px-6 text-[15px] font-semibold text-primary-foreground shadow-[0_6px_20px_-6px_hsl(var(--primary)/0.55)] transition-[background-color,transform] duration-150 ease-out group-hover:bg-[hsl(54_100%_64%)] group-active:scale-[0.96] max-sm:w-full max-sm:justify-center">
              {copy.cta}
            </span>
            {status !== 'results' && (
              <span className="inline-flex items-center gap-2 text-sm text-muted-foreground">
                <CalendarDays aria-hidden className="size-4 text-violet-soft" />
                <span>
                  Live de premiação em{' '}
                  <strong className="font-semibold text-foreground">
                    {LIVE_WHEN}
                  </strong>
                </span>
              </span>
            )}
          </div>
        </div>

        {shots.length > 0 && (
          <div
            aria-hidden
            className="relative -order-1 h-32 sm:h-48 lg:order-none lg:h-60"
          >
            {/* The floor the nominees stand on. */}
            <div className="absolute inset-x-[6%] bottom-0 h-10 rounded-[50%] bg-[radial-gradient(closest-side,hsl(var(--secondary)/0.45),transparent)] blur-md" />
            <ul className="absolute inset-0 flex items-end justify-center pb-3">
              {shots.map((shot, i) => {
                const distance = Math.round(Math.abs(i - center))
                return (
                  <li
                    key={shot.id}
                    className={cn(
                      'relative aspect-[4/3] shrink-0 duration-700 ease-out animate-in fade-in-0 slide-in-from-bottom-3 fill-mode-both motion-reduce:animate-none',
                      SLOT[Math.min(distance, SLOT.length - 1)],
                    )}
                    style={{ animationDelay: `${120 + distance * 110}ms` }}
                  >
                    <div
                      className="relative size-full transition-transform duration-300 ease-out group-hover:-translate-y-1.5 motion-reduce:transition-none"
                      style={{ transitionDelay: `${distance * 40}ms` }}
                    >
                      <div className="absolute inset-x-[14%] bottom-[-2%] h-[12%] rounded-[50%] bg-black/70 blur-md" />
                      <Image
                        src={shot.imageUrl}
                        alt=""
                        fill
                        sizes="(max-width: 1024px) 34vw, 260px"
                        className="object-contain object-bottom drop-shadow-[0_14px_18px_rgba(0,0,0,0.5)]"
                      />
                    </div>
                  </li>
                )
              })}
            </ul>
          </div>
        )}
      </div>
    </Link>
  )
}
