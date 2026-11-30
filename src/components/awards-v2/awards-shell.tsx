import { cn } from '@/lib/utils'

/**
 * Scopes the Amethyst palette to the awards pages, whatever
 * theme the rest of the site is in. The stage lights behind the masthead are the page's only
 * decoration.
 */
export function AwardsShell({
  children,
  className,
}: {
  children: React.ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        'awards-amethyst relative isolate min-h-[calc(100vh-60px)] overflow-x-clip',
        className,
      )}
    >
      {/* Two stage lights: violet over the masthead, a warm orange spill on the right. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[52rem] bg-[radial-gradient(ellipse_60%_70%_at_25%_-10%,hsl(var(--secondary)/0.4),transparent_70%),radial-gradient(ellipse_40%_45%_at_90%_25%,hsl(var(--hue-2)/0.16),transparent_70%),radial-gradient(ellipse_35%_40%_at_60%_60%,hsl(var(--hue-5)/0.08),transparent_70%)]"
      />
      {children}
    </div>
  )
}
