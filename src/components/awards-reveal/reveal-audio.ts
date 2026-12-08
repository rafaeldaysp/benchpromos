// Sound package for the awards reveal: Web Audio API stingers for ceremony cues
// plus the background theme track played from `/awards/awards.mp3`. Both are
// initialized lazily on the first presenter click (browsers block audio before a gesture).

const THEME_SRC = '/awards/awards.mp3'
const THEME_VOLUME = 0.55
const THEME_FADE_MS = 2500

type Ctx = {
  ctx: AudioContext
  master: GainNode
  noise: AudioBuffer
}

let shared: Ctx | null = null
let theme: HTMLAudioElement | null = null
let fadeTimer: number | null = null
let muted = false

function cancelFade() {
  if (fadeTimer !== null) {
    window.clearInterval(fadeTimer)
    fadeTimer = null
  }
}

function getTheme(): HTMLAudioElement | null {
  if (typeof window === 'undefined') return null
  if (!theme) {
    const audio = new Audio(THEME_SRC)
    audio.preload = 'auto'
    audio.volume = THEME_VOLUME
    audio.muted = muted
    theme = audio
  }
  return theme
}

function rewind(audio: HTMLAudioElement) {
  if (audio.currentTime === 0) return
  try {
    audio.currentTime = 0
  } catch {
    // Metadata not ready yet; playback starts from 0 anyway.
  }
}

function getCtx(): Ctx | null {
  if (typeof window === 'undefined') return null
  if (!shared) {
    const AC =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext
    if (!AC) return null
    const ctx = new AC()
    const master = ctx.createGain()
    master.gain.value = 0.7
    // A gentle limiter so stacked stingers never clip on stream.
    const limiter = ctx.createDynamicsCompressor()
    limiter.threshold.value = -10
    limiter.ratio.value = 8
    master.connect(limiter).connect(ctx.destination)

    const noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
    const data = noise.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1

    shared = { ctx, master, noise }
  }
  if (shared.ctx.state === 'suspended') void shared.ctx.resume()
  return shared
}

function env(
  ctx: AudioContext,
  gain: AudioParam,
  at: number,
  peak: number,
  attack: number,
  release: number,
) {
  gain.cancelScheduledValues(at)
  gain.setValueAtTime(0.0001, at)
  gain.exponentialRampToValueAtTime(peak, at + attack)
  gain.exponentialRampToValueAtTime(0.0001, at + attack + release)
}

function tone(
  c: Ctx,
  {
    freq,
    type = 'sine',
    at = 0,
    peak = 0.3,
    attack = 0.01,
    release = 0.4,
    glideTo,
    filter,
  }: {
    freq: number
    type?: OscillatorType
    at?: number
    peak?: number
    attack?: number
    release?: number
    glideTo?: number
    filter?: number
  },
) {
  const t = c.ctx.currentTime + at
  const osc = c.ctx.createOscillator()
  const gain = c.ctx.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(freq, t)
  if (glideTo)
    osc.frequency.exponentialRampToValueAtTime(glideTo, t + attack + release)
  env(c.ctx, gain.gain, t, peak, attack, release)
  let node: AudioNode = osc
  if (filter) {
    const lp = c.ctx.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.value = filter
    osc.connect(lp)
    node = lp
  }
  node.connect(gain).connect(c.master)
  osc.start(t)
  osc.stop(t + attack + release + 0.05)
}

function noiseBurst(
  c: Ctx,
  {
    at = 0,
    peak = 0.2,
    attack = 0.005,
    release = 0.2,
    type = 'bandpass',
    from = 1200,
    to,
    q = 1,
  }: {
    at?: number
    peak?: number
    attack?: number
    release?: number
    type?: BiquadFilterType
    from?: number
    to?: number
    q?: number
  },
) {
  const t = c.ctx.currentTime + at
  const src = c.ctx.createBufferSource()
  src.buffer = c.noise
  const filter = c.ctx.createBiquadFilter()
  filter.type = type
  filter.Q.value = q
  filter.frequency.setValueAtTime(from, t)
  if (to)
    filter.frequency.exponentialRampToValueAtTime(to, t + attack + release)
  const gain = c.ctx.createGain()
  env(c.ctx, gain.gain, t, peak, attack, release)
  src.connect(filter).connect(gain).connect(c.master)
  src.start(t, Math.random())
  src.stop(t + attack + release + 0.05)
}

function play(fn: (c: Ctx) => void) {
  if (muted) return
  const c = getCtx()
  if (c) fn(c)
}

export const revealAudio = {
  /** Unlocks audio; call from the first presenter click. */
  prime() {
    getCtx()
  },

  setMuted(value: boolean) {
    muted = value
    if (theme) theme.muted = value
  },

  /** Starts or restarts the ceremony theme song from the beginning. */
  playTheme() {
    const audio = getTheme()
    if (!audio) return
    cancelFade()
    audio.volume = THEME_VOLUME
    audio.muted = muted
    rewind(audio)
    void audio.play().catch(() => {
      // Autoplay blocked or interrupted by an immediate stop.
    })
  },

  /** Gently fades the ceremony theme song out to silence, then stops and rewinds it. */
  fadeOutTheme(durationMs = THEME_FADE_MS) {
    if (!theme || theme.paused || theme.ended) {
      cancelFade()
      return
    }
    cancelFade()
    const audio = theme
    const startVolume = audio.volume
    if (startVolume <= 0 || durationMs <= 0) {
      audio.pause()
      rewind(audio)
      audio.volume = THEME_VOLUME
      return
    }
    const startedAt = performance.now()
    fadeTimer = window.setInterval(() => {
      const progress = Math.min(1, (performance.now() - startedAt) / durationMs)
      audio.volume = Math.max(0, startVolume * (1 - progress) * (1 - progress))
      if (progress >= 1) {
        cancelFade()
        audio.pause()
        rewind(audio)
        audio.volume = THEME_VOLUME
      }
    }, 40)
  },

  /** Stops the ceremony theme song and rewinds it to the start. */
  stopTheme() {
    cancelFade()
    if (!theme) return
    theme.pause()
    rewind(theme)
    theme.volume = THEME_VOLUME
  },

  isThemePlaying() {
    return Boolean(theme && !theme.paused && !theme.ended)
  },

  /** Category title card: a rising air sweep into a low hit with a bright shimmer. */
  categoryStinger() {
    play((c) => {
      noiseBurst(c, {
        peak: 0.18,
        attack: 0.45,
        release: 0.25,
        from: 300,
        to: 4000,
        q: 0.8,
      })
      tone(c, {
        at: 0.5,
        freq: 120,
        glideTo: 42,
        peak: 0.6,
        attack: 0.005,
        release: 0.7,
      })
      noiseBurst(c, {
        at: 0.5,
        peak: 0.25,
        release: 0.3,
        type: 'lowpass',
        from: 900,
      })
      ;[659.25, 987.77, 1318.5].forEach((f, i) =>
        tone(c, {
          at: 0.52 + i * 0.03,
          freq: f,
          type: 'triangle',
          peak: 0.07,
          release: 1.4,
        }),
      )
    })
  },

  /** Each nominee: a soft two-note pluck over a short sub thump. */
  nominee() {
    play((c) => {
      tone(c, { freq: 90, glideTo: 50, peak: 0.35, release: 0.25 })
      tone(c, { freq: 783.99, type: 'triangle', peak: 0.12, release: 0.5 })
      tone(c, {
        at: 0.08,
        freq: 1174.66,
        type: 'triangle',
        peak: 0.09,
        release: 0.6,
      })
      noiseBurst(c, {
        peak: 0.05,
        release: 0.15,
        type: 'highpass',
        from: 6000,
      })
    })
  },

  /** Snare roll that builds for `seconds`; returns a stop function. */
  drumroll(seconds: number) {
    if (muted) return () => {}
    const c = getCtx()
    if (!c) return () => {}
    const start = c.ctx.currentTime
    const bus = c.ctx.createGain()
    bus.gain.setValueAtTime(0.25, start)
    bus.gain.linearRampToValueAtTime(1, start + seconds)
    bus.connect(c.master)

    const sources: AudioBufferSourceNode[] = []
    const step = 0.045
    for (let at = 0; at < seconds; at += step) {
      const t = start + at
      const src = c.ctx.createBufferSource()
      src.buffer = c.noise
      const bp = c.ctx.createBiquadFilter()
      bp.type = 'bandpass'
      bp.frequency.value = 1800 + Math.random() * 400
      bp.Q.value = 0.9
      const g = c.ctx.createGain()
      const accent = Math.random() * 0.06
      env(c.ctx, g.gain, t, 0.16 + accent, 0.002, 0.06)
      src.connect(bp).connect(g).connect(bus)
      src.start(t, Math.random())
      src.stop(t + 0.1)
      sources.push(src)
    }
    return () => {
      const now = c.ctx.currentTime
      bus.gain.cancelScheduledValues(now)
      bus.gain.setTargetAtTime(0.0001, now, 0.03)
      sources.forEach((s) => {
        try {
          s.stop(now + 0.1)
        } catch {
          // already stopped
        }
      })
    }
  },

  /** A runner-up placement lands: cymbal tap and a warm chord. */
  placement() {
    play((c) => {
      noiseBurst(c, { peak: 0.12, release: 0.9, type: 'highpass', from: 7000 })
      tone(c, { freq: 70, glideTo: 45, peak: 0.4, release: 0.4 })
      ;[392, 493.88, 587.33].forEach((f) =>
        tone(c, {
          freq: f,
          type: 'sine',
          peak: 0.08,
          attack: 0.02,
          release: 1.2,
        }),
      )
    })
  },

  /** The winner: crash, boom and a brass-ish fanfare climbing to a held chord. */
  fanfare() {
    play((c) => {
      noiseBurst(c, { peak: 0.3, release: 2.4, type: 'highpass', from: 5000 })
      tone(c, { freq: 110, glideTo: 38, peak: 0.8, release: 1.1 })
      const brass = (freq: number, at: number, release: number, peak = 0.11) =>
        tone(c, {
          freq,
          at,
          type: 'sawtooth',
          peak,
          attack: 0.04,
          release,
          filter: 2400,
        })
      // C - E - G arpeggio, then a held C major chord with the octave on top.
      brass(523.25, 0.05, 0.2)
      brass(659.25, 0.2, 0.2)
      brass(783.99, 0.35, 0.25)
      ;[523.25, 659.25, 783.99, 1046.5].forEach((f) =>
        brass(f, 0.55, 2.2, 0.09),
      )
      ;[1567.98, 2093].forEach((f, i) =>
        tone(c, {
          at: 0.6 + i * 0.05,
          freq: f,
          type: 'triangle',
          peak: 0.04,
          release: 2,
        }),
      )
    })
  },

  /** Small UI tick for stepping back or jumping. */
  tick() {
    play((c) =>
      tone(c, { freq: 1400, type: 'triangle', peak: 0.05, release: 0.08 }),
    )
  },
}
