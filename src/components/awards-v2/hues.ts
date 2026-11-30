import type { CSSProperties } from 'react'

const HUES = 5

/**
 * Each category gets one of the Amethyst accent colors, cycled by order, exposed
 * as `--cat` so classes can use `text-[hsl(var(--cat))]` and friends.
 */
export function categoryHue(index: number): CSSProperties {
  return { '--cat': `var(--hue-${(index % HUES) + 1})` } as CSSProperties
}

/** Podium color for a place: gold (Bench Yellow), silver, bronze, then violet. */
export function placeColor(place: number) {
  if (place === 1) return 'hsl(var(--primary))'
  if (place === 2) return 'hsl(var(--medal-silver))'
  if (place === 3) return 'hsl(var(--medal-bronze))'
  return 'hsl(var(--violet-soft))'
}
