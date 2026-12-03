'use client'

import { useState } from 'react'
import * as DialogPrimitive from '@radix-ui/react-dialog'
import { Trophy } from 'lucide-react'
import { Separator } from '@/components/ui/separator'
import { Button } from '@/components/ui/button'
import { AwardsDashboardMain } from './main'
import { AwardsRevealMain } from './reveal-main'

export default function AwardsDashboardPage() {
  const [isRevealOpen, setIsRevealOpen] = useState(false)

  return (
    <>
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h3 className="text-lg font-medium">Awards</h3>
            <p className="text-sm text-muted-foreground">
              Gerencie os prêmios anuais e suas categorias de votação.
            </p>
          </div>
          <Button
            onClick={() => setIsRevealOpen(true)}
            size="lg"
            className="gap-2 transition-transform active:scale-[0.96]"
          >
            <Trophy className="size-4" />
            Abrir revelação
          </Button>
        </div>
        <Separator />
        <AwardsDashboardMain />
      </div>

      {/* Fullscreen stage. Built on the Radix primitive so there's no default close
          button floating over the broadcast; the stage has its own controls. */}
      <DialogPrimitive.Root open={isRevealOpen} onOpenChange={setIsRevealOpen}>
        <DialogPrimitive.Portal>
          <DialogPrimitive.Content
            aria-describedby={undefined}
            className="awards-ceremony fixed inset-0 z-50 outline-none"
          >
            <DialogPrimitive.Title className="sr-only">
              Revelação do Bench Awards
            </DialogPrimitive.Title>
            {isRevealOpen && (
              <AwardsRevealMain onExit={() => setIsRevealOpen(false)} />
            )}
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>
    </>
  )
}
