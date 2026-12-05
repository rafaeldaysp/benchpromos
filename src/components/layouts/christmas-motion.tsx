'use client'

import { Pause, Play } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'

export function ChristmasMotion() {
  const [paused, setPaused] = useState(false)
  const action = paused ? 'Retomar efeitos de Natal' : 'Pausar efeitos de Natal'
  const Icon = paused ? Play : Pause

  return (
    <>
      <Button
        type="button"
        size="icon"
        variant="outline"
        aria-label={action}
        title={action}
        onClick={() => setPaused((value) => !value)}
        className="christmas-motion-toggle size-10 shrink-0 transition-transform active:scale-[0.96]"
      >
        <Icon aria-hidden="true" />
      </Button>
      <div
        aria-hidden="true"
        className="christmas-effects"
        data-paused={paused ? '' : undefined}
      >
        <div className="christmas-snow">
          <span className="christmas-flurries" />
          <span className="christmas-flurries christmas-flurries-near" />
          <span className="christmas-star" />
          <span className="christmas-star" />
          <span className="christmas-star" />
          <span className="christmas-star" />
        </div>
        <span className="christmas-sleigh" />
      </div>
    </>
  )
}
