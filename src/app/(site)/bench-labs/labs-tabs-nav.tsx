'use client'

import { Download, FlaskConical, Monitor, Trophy } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

import { BENCH_LABS_DOWNLOAD_URL } from '@/constants/bench-labs'
import { cn } from '@/lib/utils'

export function LabsTabsNav() {
  const pathname = usePathname()
  const isRanking =
    pathname === '/bench-labs/ranking' ||
    pathname.startsWith('/bench-labs/ranking/')

  return (
    <div className="sticky top-[60px] z-30 border-b border-[#292141] bg-[#130E22]/95 backdrop-blur-md">
      <div className="container flex h-[46px] items-center justify-between gap-4 max-sm:px-4 sm:h-[54px]">
        <nav
          aria-label="Navegação do Bench Labs"
          className="flex h-full flex-1 items-center gap-2 sm:flex-initial sm:gap-6"
        >
          <Link
            href="/bench-labs"
            className="hidden items-center gap-2 border-r border-[#292141] pr-4 sm:inline-flex"
          >
            <FlaskConical
              className="size-4 text-[#FFE500]"
              aria-hidden="true"
            />
            <span className="text-sm font-bold tracking-tight text-[#FFE500]">
              Bench Labs
            </span>
          </Link>

          <Link
            href="/bench-labs"
            aria-current={!isRanking ? 'page' : undefined}
            className={cn(
              'relative inline-flex h-full flex-1 items-center justify-center gap-2 px-1 text-[13px] transition-colors sm:flex-initial sm:justify-start',
              !isRanking
                ? 'font-bold text-[#F5F2F9]'
                : 'font-medium text-[#A49FBE] hover:text-[#F5F2F9]',
            )}
          >
            <Monitor
              className={cn(
                'size-3.5 shrink-0',
                !isRanking ? 'text-[#FFE500]' : 'text-[#A49FBE]',
              )}
              aria-hidden="true"
            />
            <span>Sobre o App</span>
            {!isRanking && (
              <span
                aria-hidden="true"
                className="absolute inset-x-2 bottom-0 h-0.5 rounded-full bg-[#FFE500] sm:inset-x-0"
              />
            )}
          </Link>

          <Link
            href="/bench-labs/ranking"
            aria-current={isRanking ? 'page' : undefined}
            className={cn(
              'relative inline-flex h-full flex-1 items-center justify-center gap-2 px-1 text-[13px] transition-colors sm:flex-initial sm:justify-start',
              isRanking
                ? 'font-bold text-[#F5F2F9]'
                : 'font-medium text-[#A49FBE] hover:text-[#F5F2F9]',
            )}
          >
            <Trophy
              className={cn(
                'size-3.5 shrink-0',
                isRanking ? 'text-[#FFE500]' : 'text-[#A49FBE]',
              )}
              aria-hidden="true"
            />
            <span className="sm:hidden">Ranking</span>
            <span className="hidden sm:inline">Ranking da Comunidade</span>
            <span className="hidden rounded-full bg-[#292141] px-2 py-0.5 font-mono text-[11px] font-semibold leading-none text-[#FFE500] sm:inline-flex">
              Novo
            </span>
            {isRanking && (
              <span
                aria-hidden="true"
                className="absolute inset-x-2 bottom-0 h-0.5 rounded-full bg-[#FFE500] sm:inset-x-0"
              />
            )}
          </Link>
        </nav>

        {BENCH_LABS_DOWNLOAD_URL ? (
          <a
            href={BENCH_LABS_DOWNLOAD_URL}
            download="Bench-Labs.exe"
            className="hidden h-[34px] shrink-0 items-center gap-2 rounded-[10px] bg-[#FFE500] px-3.5 text-xs font-bold text-[#0D0919] transition-[background-color,transform] hover:bg-[#FFF05C] active:scale-[0.97] md:inline-flex"
          >
            <Download className="size-3.5" aria-hidden="true" />
            Baixar para Windows
          </a>
        ) : null}
      </div>
    </div>
  )
}
