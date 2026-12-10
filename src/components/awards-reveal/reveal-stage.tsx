'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import confetti from 'canvas-confetti'
import {
  ChevronLeft,
  LayoutList,
  Maximize,
  Minimize,
  Pause,
  Play,
  Video,
  VideoOff,
  Volume1,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react'
import { Slider } from '@/components/ui/slider'
import { cn } from '@/lib/utils'
import { revealAudio } from './reveal-audio'
import {
  clearStep,
  loadStep,
  next,
  placementsBeforeWinner,
  previous,
  rankOptions,
  revealedCategoryCount,
  saveStep,
  type RevealAwards,
  type RevealStep,
} from './reveal-model'
import { SceneLineup, type Suspense } from './scene-lineup'
import { SceneLobby } from './scene-lobby'
import {
  SceneFinale,
  SceneInterlude,
  SceneNominee,
  SceneScoreboard,
  SceneTitle,
  SceneWinner,
} from './scenes'
import {
  CameraLane,
  CategoryCounter,
  clampLaneWidth,
  PrefetchShots,
  Watermark,
} from './stage-parts'
import './reveal-gold.css'

const INTERLUDE_MS = 5000
const TITLE_MS = 4000
const NOMINEE_MS = 5000
const PLACEMENT_SUSPENSE_MS = 2600
const WINNER_SUSPENSE_MS = 4200
const IDLE_MS = 2500
const MUTED_KEY = 'bench-awards-reveal:muted'
const VOLUME_KEY = 'bench-awards-reveal:volume'
const VOLUME_DEFAULT = 1
const CAMERAS_KEY = 'bench-awards-reveal:cameras'
const CAMERA_WIDTH_KEY = 'bench-awards-reveal:camera-width'
const CAMERA_WIDTH_DEFAULT = 0.2
function readSetting(key: string) {
  try {
    return typeof window === 'undefined'
      ? null
      : window.localStorage.getItem(key)
  } catch {
    return null
  }
}

/** Persists a stage setting; private mode or a full quota just skips it. */
function writeSetting(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value)
  } catch {
    // the setting still applies for this session
  }
}

const CONFETTI_COLORS = ['#F8D898', '#D6A255', '#AE7743', '#FFF2D5']

export function RevealStage({
  allAwards,
  onExit,
}: {
  allAwards: RevealAwards[]
  onExit: () => void
}) {
  const editions = useMemo(
    () => [...allAwards].sort((a, b) => b.year - a.year),
    [allAwards],
  )
  const [editionId, setEditionId] = useState(editions[0]?.id)
  const awards = editions.find((a) => a.id === editionId) ?? editions[0]

  if (!awards) {
    return (
      <div className="flex h-full items-center justify-center p-8 text-center">
        <div>
          <p className="font-awards text-4xl font-extrabold">
            Nenhuma edição para revelar
          </p>
          <p className="mt-2 text-muted-foreground">
            Crie uma edição do Bench Awards com categorias e indicados no
            painel.
          </p>
          <button
            type="button"
            onClick={onExit}
            className="mt-6 rounded-full bg-muted px-5 py-2.5 text-sm font-medium"
          >
            Fechar
          </button>
        </div>
      </div>
    )
  }

  return (
    <Ceremony
      key={awards.id}
      awards={awards}
      editions={editions.map(({ id, year }) => ({ id, year }))}
      onSelectEdition={setEditionId}
      onExit={onExit}
    />
  )
}

function primaryLabel(
  step: RevealStep,
  awards: RevealAwards,
  suspense: Suspense | null,
) {
  if (suspense) return 'Revelando…'
  switch (step.kind) {
    case 'lobby':
      return 'Começar'
    case 'title':
      return 'Ver indicados'
    case 'nominee':
      return step.nominee < awards.categories[step.category].options.length - 1
        ? 'Próximo indicado'
        : 'Ver todos juntos'
    case 'lineup': {
      const ranked = rankOptions(awards.categories[step.category].options)
      return step.placed < placementsBeforeWinner(ranked)
        ? `Revelar ${ranked[ranked.length - 1 - step.placed].place}º lugar`
        : 'Revelar o vencedor'
    }
    case 'winner':
      return 'Ver placar'
    case 'scoreboard':
      return step.category < awards.categories.length - 1
        ? 'Próxima categoria'
        : 'Encerrar com os campeões'
    case 'interlude':
      return step.category === 0 ? 'Primeira categoria' : 'Apresentar categoria'
    case 'finale':
      return 'Voltar ao início'
  }
}

function sceneKey(step: RevealStep) {
  switch (step.kind) {
    case 'nominee':
      return `nominee-${step.category}-${step.nominee}`
    case 'lobby':
    case 'finale':
      return step.kind
    default:
      return `${step.kind}-${step.category}`
  }
}

function Ceremony({
  awards,
  editions,
  onSelectEdition,
  onExit,
}: {
  awards: RevealAwards
  editions: { id: string; year: number }[]
  onSelectEdition: (id: string) => void
  onExit: () => void
}) {
  const reduce = useReducedMotion()
  const rootRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const confettiRef = useRef<confetti.CreateTypes | null>(null)
  const suspenseTimer = useRef<number>()
  const stopDrumroll = useRef<() => void>(() => {})
  const idleTimer = useRef<number>()

  // The ceremony always opens on the lobby; `saved` is where "Continuar" resumes.
  const [step, setStep] = useState<RevealStep>({ kind: 'lobby' })
  const [saved, setSaved] = useState<RevealStep>(() => loadStep(awards))
  const [suspense, setSuspense] = useState<Suspense | null>(null)
  const [paused, setPaused] = useState(false)
  const [muted, setMuted] = useState(() => readSetting(MUTED_KEY) === '1')
  const [volume, setVolume] = useState(() => {
    const raw = readSetting(VOLUME_KEY)
    if (raw === null) return VOLUME_DEFAULT
    const parsed = Number(raw)
    return Number.isFinite(parsed)
      ? Math.min(1, Math.max(0, parsed))
      : VOLUME_DEFAULT
  })
  const lastVolumeRef = useRef(volume > 0 ? volume : VOLUME_DEFAULT)
  // On by default: the reveal is made for the live, where three cameras share the screen.
  const [cameras, setCameras] = useState(() => readSetting(CAMERAS_KEY) !== '0')
  // Share of the screen kept free for the cameras, dragged to match the live layout.
  const [cameraWidth, setCameraWidth] = useState(() => {
    const stored = Number(readSetting(CAMERA_WIDTH_KEY))
    return stored > 0 ? clampLaneWidth(stored) : CAMERA_WIDTH_DEFAULT
  })
  const [controlsHidden, setControlsHidden] = useState(false)
  const [idle, setIdle] = useState(false)
  const [fullscreen, setFullscreen] = useState(false)

  const categoryCount = awards.categories.length

  useEffect(() => {
    revealAudio.setMuted(muted)
    writeSetting(MUTED_KEY, muted ? '1' : '0')
  }, [muted])

  useEffect(() => {
    revealAudio.setVolume(volume)
    writeSetting(VOLUME_KEY, String(volume))
    if (volume > 0) lastVolumeRef.current = volume
  }, [volume])

  const handleVolumeChange = useCallback((nextVolume: number) => {
    const clamped = Math.min(1, Math.max(0, nextVolume))
    setVolume(clamped)
    setMuted(clamped === 0)
  }, [])

  const toggleMute = useCallback(() => {
    setMuted((wasMuted) => {
      if (wasMuted || volume === 0) {
        if (volume === 0) setVolume(lastVolumeRef.current || VOLUME_DEFAULT)
        return false
      }
      return true
    })
  }, [volume])

  useEffect(() => {
    writeSetting(CAMERAS_KEY, cameras ? '1' : '0')
  }, [cameras])

  useEffect(() => {
    writeSetting(CAMERA_WIDTH_KEY, String(cameraWidth))
  }, [cameraWidth])

  useEffect(() => {
    if (!canvasRef.current) return
    const instance = confetti.create(canvasRef.current, {
      resize: true,
      useWorker: true,
    })
    confettiRef.current = instance
    return () => {
      instance.reset()
      confettiRef.current = null
    }
  }, [])

  // Leave nothing running if the dialog closes mid-reveal.
  useEffect(
    () => () => {
      window.clearTimeout(suspenseTimer.current)
      window.clearTimeout(idleTimer.current)
      stopDrumroll.current()
      revealAudio.stopTheme()
    },
    [],
  )

  useEffect(() => {
    const onChange = () =>
      setFullscreen(document.fullscreenElement === rootRef.current)
    document.addEventListener('fullscreenchange', onChange)
    return () => document.removeEventListener('fullscreenchange', onChange)
  }, [])

  const celebrate = useCallback(
    (big: boolean) => {
      const fire = confettiRef.current
      if (!fire || reduce) return
      const end = Date.now() + (big ? 2600 : 1400)
      const frame = () => {
        fire({
          particleCount: 3,
          angle: 60,
          spread: 60,
          origin: { x: 0, y: 0.83 },
          colors: CONFETTI_COLORS,
          disableForReducedMotion: true,
        })
        fire({
          particleCount: 3,
          angle: 120,
          spread: 60,
          origin: { x: 1, y: 0.83 },
          colors: CONFETTI_COLORS,
          disableForReducedMotion: true,
        })
        if (Date.now() < end) requestAnimationFrame(frame)
      }
      frame()
    },
    [reduce],
  )

  const go = useCallback(
    (target: RevealStep, how: 'forward' | 'back' | 'jump') => {
      setStep(target)
      if (target.kind !== 'lobby') {
        saveStep(awards.id, target)
        setSaved(target)
      }
      if (how === 'back') {
        revealAudio.tick()
        return
      }
      if (target.kind === 'interlude') {
        if (how === 'forward') revealAudio.playTheme()
        else revealAudio.tick()
      } else if (target.kind === 'title') {
        if (!revealAudio.isThemePlaying()) revealAudio.playTheme()
        revealAudio.categoryStinger()
      } else if (target.kind === 'nominee' && how === 'forward') {
        revealAudio.nominee()
      } else if (target.kind === 'lineup') {
        revealAudio.fadeOutTheme()
        revealAudio.tick()
      } else if (target.kind === 'finale') {
        revealAudio.fadeOutTheme(800)
        revealAudio.fanfare()
        celebrate(true)
      } else {
        revealAudio.tick()
      }
    },
    [awards.id, celebrate],
  )

  const advance = useCallback(() => {
    if (suspense) return
    revealAudio.prime()
    if (step.kind === 'finale') {
      go({ kind: 'lobby' }, 'jump')
      return
    }
    if (step.kind !== 'lineup') {
      go(next(step, awards), 'forward')
      return
    }

    const ranked = rankOptions(awards.categories[step.category].options)
    const isWinner = step.placed >= placementsBeforeWinner(ranked)
    const target = isWinner
      ? ranked[0]
      : ranked[ranked.length - 1 - step.placed]
    const duration = isWinner ? WINNER_SUSPENSE_MS : PLACEMENT_SUSPENSE_MS

    setSuspense({
      targetId: target.id,
      kind: isWinner ? 'winner' : 'placement',
      place: target.place,
      duration,
    })
    stopDrumroll.current = revealAudio.drumroll(duration / 1000)
    suspenseTimer.current = window.setTimeout(() => {
      stopDrumroll.current()
      stopDrumroll.current = () => {}
      setSuspense(null)
      if (isWinner) {
        revealAudio.fanfare()
        celebrate(true)
      } else {
        revealAudio.placement()
      }
      const target = next(step, awards)
      setStep(target)
      saveStep(awards.id, target)
      setSaved(target)
    }, duration)
  }, [awards, celebrate, go, step, suspense])

  const back = useCallback(() => {
    if (suspense || step.kind === 'lobby') return
    go(previous(step, awards), 'back')
  }, [awards, go, step, suspense])

  const toggleFullscreen = useCallback(() => {
    if (document.fullscreenElement) void document.exitFullscreen()
    else void rootRef.current?.requestFullscreen?.()
  }, [])

  const start = useCallback(() => {
    revealAudio.prime()
    if (saved.kind === 'lobby') {
      go(next(saved, awards), 'forward')
    } else {
      if (
        saved.kind === 'interlude' ||
        saved.kind === 'title' ||
        saved.kind === 'nominee'
      ) {
        revealAudio.playTheme()
      }
      go(saved, 'jump')
    }
  }, [awards, go, saved])

  const reset = useCallback(() => {
    clearStep(awards.id)
    setSaved({ kind: 'lobby' })
  }, [awards.id])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement
      if (target.closest('button, a, input, select, textarea, [role="slider"]'))
        return
      if (event.metaKey || event.ctrlKey || event.altKey) return

      switch (event.key) {
        case ' ':
        case 'ArrowRight':
        case 'PageDown':
          event.preventDefault()
          if (!event.repeat) {
            if (step.kind === 'lobby') start()
            else advance()
          }
          break
        case 'ArrowLeft':
        case 'PageUp':
          event.preventDefault()
          back()
          break
        case 'p':
        case 'P':
          setPaused((value) => !value)
          break
        case 'm':
        case 'M':
          toggleMute()
          break
        case 'f':
        case 'F':
          toggleFullscreen()
          break
        case 'c':
        case 'C':
          setCameras((value) => !value)
          break
        case 'h':
        case 'H':
          setControlsHidden((value) => !value)
          break
        case 'l':
        case 'L':
          if (!suspense) go({ kind: 'lobby' }, 'jump')
          break
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [
    advance,
    back,
    go,
    start,
    step.kind,
    suspense,
    toggleFullscreen,
    toggleMute,
  ])

  const wake = useCallback(() => {
    setIdle(false)
    window.clearTimeout(idleTimer.current)
    idleTimer.current = window.setTimeout(() => setIdle(true), IDLE_MS)
  }, [])

  const inCategory =
    'category' in step ? awards.categories[step.category] : undefined
  const upcoming =
    'category' in step
      ? awards.categories[step.category + 1]
      : awards.categories[0]
  const winnerLight = step.kind === 'winner' || suspense?.kind === 'winner'
  const revealedCount = revealedCategoryCount(saved, categoryCount)
  const resumeAt =
    saved.kind === 'lobby'
      ? null
      : saved.kind === 'finale'
        ? categoryCount - 1
        : saved.category

  return (
    <div
      ref={rootRef}
      onPointerMove={wake}
      className={cn(
        'awards-ceremony relative flex size-full overflow-hidden',
        idle && step.kind !== 'lobby' && 'cursor-none',
      )}
    >
      {/* The stage: every scene sizes against this box (container units), so
          it shrinks cleanly when the camera lane takes the right side. */}
      <div
        className="ceremony-stage relative h-full min-w-0 flex-1 [container-type:size]"
        data-scene={step.kind}
      >
        <div aria-hidden className="ceremony-backdrop" />
        <div
          aria-hidden
          className={cn(
            'ceremony-winner-light',
            winnerLight && 'ceremony-winner-light-active',
          )}
        />
        <Watermark year={awards.year} />
        {inCategory && 'category' in step && step.kind !== 'interlude' && (
          <CategoryCounter index={step.category} total={categoryCount} />
        )}

        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={sceneKey(step)}
            className="ceremony-scene absolute inset-0 z-10"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{
              opacity: 0,
              y: reduce ? 0 : -8,
              transition: { duration: reduce ? 0.15 : 0.25 },
            }}
            transition={{ duration: reduce ? 0.15 : 0.3 }}
          >
            {step.kind === 'lobby' && (
              <SceneLobby
                awards={awards}
                editions={editions}
                onSelectEdition={onSelectEdition}
                revealedCount={revealedCount}
                resumeAt={resumeAt}
                onStart={start}
                onJump={(category) => {
                  revealAudio.prime()
                  revealAudio.playTheme()
                  go({ kind: 'title', category }, 'jump')
                }}
                onReset={reset}
              />
            )}
            {step.kind === 'title' && inCategory && (
              <SceneTitle
                category={inCategory}
                index={step.category}
                paused={paused}
                duration={TITLE_MS}
                onDone={advance}
              />
            )}
            {step.kind === 'nominee' && inCategory && (
              <SceneNominee
                category={inCategory}
                nominee={step.nominee}
                paused={paused}
                duration={NOMINEE_MS}
                onDone={advance}
              />
            )}
            {step.kind === 'lineup' && inCategory && (
              <SceneLineup
                category={inCategory}
                index={step.category}
                placed={step.placed}
                suspense={suspense}
              />
            )}
            {step.kind === 'winner' && inCategory && (
              <SceneWinner category={inCategory} />
            )}
            {step.kind === 'scoreboard' && inCategory && (
              <SceneScoreboard category={inCategory} index={step.category} />
            )}
            {step.kind === 'interlude' && (
              <SceneInterlude
                opening={step.category === 0}
                paused={paused}
                duration={INTERLUDE_MS}
                onDone={advance}
              />
            )}
            {step.kind === 'finale' && <SceneFinale awards={awards} />}
          </motion.div>
        </AnimatePresence>

        {step.kind !== 'lobby' && (
          <PrefetchShots
            options={[
              ...(inCategory?.options ?? []),
              ...(upcoming?.options ?? []),
            ]}
          />
        )}

        <ControlBar
          hidden={controlsHidden}
          faded={idle && step.kind !== 'lobby'}
          step={step}
          label={primaryLabel(step, awards, suspense)}
          busy={suspense !== null}
          paused={paused}
          muted={muted}
          volume={volume}
          cameras={cameras}
          fullscreen={fullscreen}
          onLobby={() => !suspense && go({ kind: 'lobby' }, 'jump')}
          onBack={back}
          onPrimary={step.kind === 'lobby' ? start : advance}
          onTogglePause={() => setPaused((v) => !v)}
          onToggleMute={toggleMute}
          onVolumeChange={handleVolumeChange}
          onToggleCameras={() => setCameras((v) => !v)}
          onToggleFullscreen={toggleFullscreen}
          onExit={onExit}
        />
        <canvas
          ref={canvasRef}
          aria-hidden
          className="pointer-events-none absolute inset-0 z-30 size-full"
        />
      </div>

      {cameras && (
        <CameraLane
          width={cameraWidth}
          onResize={setCameraWidth}
          handleVisible={!controlsHidden && !(idle && step.kind !== 'lobby')}
        />
      )}
    </div>
  )
}

function ControlButton({
  label,
  shortcut,
  onClick,
  disabled,
  children,
}: {
  label: string
  shortcut?: string
  onClick: () => void
  disabled?: boolean
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={shortcut ? `${label} (${shortcut})` : label}
      onClick={onClick}
      disabled={disabled}
      // Mouse clicks shouldn't move focus, so Space keeps meaning "advance".
      onMouseDown={(e) => e.preventDefault()}
      className="flex size-10 items-center justify-center rounded-full text-muted-foreground transition-[color,background-color,transform] hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring active:scale-[0.96] disabled:pointer-events-none disabled:opacity-40"
    >
      {children}
    </button>
  )
}

function VolumeControl({
  muted,
  volume,
  onToggleMute,
  onVolumeChange,
}: {
  muted: boolean
  volume: number
  onToggleMute: () => void
  onVolumeChange: (volume: number) => void
}) {
  const pointerDragRef = useRef(false)
  const effective = muted ? 0 : volume
  const percent = Math.round(effective * 100)
  const Icon = effective === 0 ? VolumeX : effective < 0.5 ? Volume1 : Volume2

  return (
    <div className="flex items-center gap-1 rounded-full pr-2.5 transition-colors hover:bg-muted/50">
      <ControlButton
        label={effective === 0 ? 'Ligar som' : 'Desligar som'}
        shortcut="M"
        onClick={onToggleMute}
      >
        <Icon className="size-[18px]" />
      </ControlButton>
      <div
        className="flex h-10 w-20 items-center sm:w-24"
        onPointerDown={() => {
          pointerDragRef.current = true
        }}
      >
        <Slider
          aria-label="Volume do som"
          value={[percent]}
          min={0}
          max={100}
          step={1}
          onValueChange={([value]) => {
            if (typeof value === 'number') onVolumeChange(value / 100)
          }}
          onValueCommit={() => {
            if (!pointerDragRef.current) return
            pointerDragRef.current = false
            // Return Space to "advance" after adjusting volume with mouse.
            requestAnimationFrame(() => {
              const active = document.activeElement
              if (
                active instanceof HTMLElement &&
                active.getAttribute('role') === 'slider'
              ) {
                active.blur()
              }
            })
          }}
          className="cursor-pointer"
        />
      </div>
      <span className="w-8 select-none text-right text-[11px] font-medium tabular-nums text-muted-foreground">
        {percent}%
      </span>
    </div>
  )
}

function ControlBar({
  hidden,
  faded,
  step,
  label,
  busy,
  paused,
  muted,
  volume,
  cameras,
  fullscreen,
  onLobby,
  onBack,
  onPrimary,
  onTogglePause,
  onToggleMute,
  onVolumeChange,
  onToggleCameras,
  onToggleFullscreen,
  onExit,
}: {
  hidden: boolean
  faded: boolean
  step: RevealStep
  label: string
  busy: boolean
  paused: boolean
  muted: boolean
  volume: number
  cameras: boolean
  fullscreen: boolean
  onLobby: () => void
  onBack: () => void
  onPrimary: () => void
  onTogglePause: () => void
  onToggleMute: () => void
  onVolumeChange: (volume: number) => void
  onToggleCameras: () => void
  onToggleFullscreen: () => void
  onExit: () => void
}) {
  const inLobby = step.kind === 'lobby'

  return (
    <div
      className={cn(
        'ceremony-controls absolute inset-x-0 z-40 flex justify-center px-3 transition-[opacity,transform] duration-300',
        hidden && 'pointer-events-none translate-y-4 opacity-0',
        !hidden &&
          faded &&
          'opacity-20 focus-within:opacity-100 hover:opacity-100',
      )}
    >
      <div className="ceremony-control-panel flex items-center gap-1 rounded-full bg-card/90 p-1.5 shadow-[var(--awards-shadow)] ring-1 ring-primary/20 backdrop-blur">
        {!inLobby && (
          <>
            <ControlButton
              label="Categorias"
              shortcut="L"
              onClick={onLobby}
              disabled={busy}
            >
              <LayoutList className="size-[18px]" />
            </ControlButton>
            <ControlButton
              label="Voltar"
              shortcut="←"
              onClick={onBack}
              disabled={busy}
            >
              <ChevronLeft className="size-5" />
            </ControlButton>
            <button
              type="button"
              onClick={onPrimary}
              disabled={busy}
              onMouseDown={(e) => e.preventDefault()}
              title={`${label} (Espaço)`}
              className="ceremony-primary mx-1 min-h-10 rounded-full px-5 text-sm font-semibold text-primary-foreground transition-[transform,opacity,box-shadow] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card active:scale-[0.96] disabled:opacity-70"
            >
              {label}
            </button>
            {(step.kind === 'interlude' ||
              step.kind === 'title' ||
              step.kind === 'nominee') && (
              <ControlButton
                label={
                  paused
                    ? 'Continuar avanço automático'
                    : 'Pausar avanço automático'
                }
                shortcut="P"
                onClick={onTogglePause}
              >
                {paused ? (
                  <Play className="size-[18px]" />
                ) : (
                  <Pause className="size-[18px]" />
                )}
              </ControlButton>
            )}
          </>
        )}
        <VolumeControl
          muted={muted}
          volume={volume}
          onToggleMute={onToggleMute}
          onVolumeChange={onVolumeChange}
        />
        <ControlButton
          label={
            cameras
              ? 'Ocultar espaço das câmeras'
              : 'Mostrar espaço das câmeras'
          }
          shortcut="C"
          onClick={onToggleCameras}
        >
          {cameras ? (
            <Video className="size-[18px]" />
          ) : (
            <VideoOff className="size-[18px]" />
          )}
        </ControlButton>
        <ControlButton
          label={fullscreen ? 'Sair da tela cheia' : 'Tela cheia'}
          shortcut="F"
          onClick={onToggleFullscreen}
        >
          {fullscreen ? (
            <Minimize className="size-[18px]" />
          ) : (
            <Maximize className="size-[18px]" />
          )}
        </ControlButton>
        <ControlButton label="Fechar revelação" shortcut="Esc" onClick={onExit}>
          <X className="size-[18px]" />
        </ControlButton>
      </div>
    </div>
  )
}
