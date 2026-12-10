// Sound package for the awards reveal: Web Audio API stingers for ceremony cues
// plus the background theme track played from `/awards/awards.mp3`. Both are
// initialized lazily on the first presenter click (browsers block audio before a gesture).

const THEME_SRC = '/awards/awards.mp3?v=3'
const MASTER_GAIN = 0.7
const THEME_VOLUME = 0.55
const THEME_FADE_MS = 2500

type Ctx = {
  ctx: AudioContext
  master: GainNode
  reverb: GainNode
  brassCurve: Float32Array
  noise: AudioBuffer
}

let shared: Ctx | null = null
let theme: HTMLAudioElement | null = null
let fadeTimer: number | null = null
let fadeFactor = 1
let volume = 1
let muted = false

function clampVolume(value: number) {
  return Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 1
}

function effectiveVolume() {
  return muted ? 0 : volume
}

function syncAudio() {
  const level = effectiveVolume()
  if (shared) {
    const { ctx, master } = shared
    master.gain.cancelScheduledValues(ctx.currentTime)
    master.gain.setTargetAtTime(MASTER_GAIN * level, ctx.currentTime, 0.015)
  }
  if (theme) {
    theme.muted = level <= 0
    theme.volume = Math.min(1, Math.max(0, THEME_VOLUME * volume * fadeFactor))
  }
}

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
    audio.volume = THEME_VOLUME * volume
    audio.muted = effectiveVolume() <= 0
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
    master.gain.value = MASTER_GAIN * effectiveVolume()
    // A gentle limiter so stacked stingers never clip on stream.
    const limiter = ctx.createDynamicsCompressor()
    limiter.threshold.value = -10
    limiter.ratio.value = 8
    master.connect(limiter).connect(ctx.destination)

    const noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
    const data = noise.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1

    // Lush 3.4s stereo arena impulse response for trumpets and metallic shimmer.
    const irLen = Math.floor(ctx.sampleRate * 3.4)
    const ir = ctx.createBuffer(2, irLen, ctx.sampleRate)
    for (let ch = 0; ch < 2; ch++) {
      const channel = ir.getChannelData(ch)
      let prev = 0
      for (let i = 0; i < irLen; i++) {
        const decay = Math.pow(1 - i / irLen, 2.1)
        const white = (Math.random() * 2 - 1) * decay
        prev = prev * 0.52 + white * 0.48
        channel[i] = prev
      }
    }
    const convolver = ctx.createConvolver()
    convolver.buffer = ir
    const reverb = ctx.createGain()
    reverb.gain.value = 0.4
    reverb.connect(convolver).connect(master)

    // Gentle asymmetric waveshaper curve for bright, metallic trumpet brassiness.
    const curveLen = 1024
    const brassCurve = new Float32Array(curveLen)
    for (let i = 0; i < curveLen; i++) {
      const x = (i * 2) / curveLen - 1
      brassCurve[i] = Math.tanh(x * 2.4) + 0.08 * Math.tanh(x * 4.5)
    }

    shared = { ctx, master, reverb, brassCurve, noise }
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
  if (effectiveVolume() <= 0) return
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
    syncAudio()
  },

  setVolume(value: number) {
    volume = clampVolume(value)
    syncAudio()
  },

  /** Starts or restarts the ceremony theme song from the beginning. */
  playTheme() {
    const audio = getTheme()
    if (!audio) return
    cancelFade()
    fadeFactor = 1
    syncAudio()
    rewind(audio)
    void audio.play().catch(() => {
      // Autoplay blocked or interrupted by an immediate stop.
    })
  },

  /** Gently fades the ceremony theme song out to silence, then stops and rewinds it. */
  fadeOutTheme(durationMs = THEME_FADE_MS) {
    if (!theme || theme.paused || theme.ended) {
      cancelFade()
      fadeFactor = 1
      return
    }
    cancelFade()
    const audio = theme
    const startFactor = fadeFactor
    if (startFactor <= 0 || durationMs <= 0) {
      audio.pause()
      rewind(audio)
      fadeFactor = 1
      syncAudio()
      return
    }
    const startedAt = performance.now()
    fadeTimer = window.setInterval(() => {
      const progress = Math.min(1, (performance.now() - startedAt) / durationMs)
      fadeFactor = Math.max(0, startFactor * (1 - progress) * (1 - progress))
      audio.volume = Math.min(
        1,
        Math.max(0, THEME_VOLUME * volume * fadeFactor),
      )
      if (progress >= 1) {
        cancelFade()
        audio.pause()
        rewind(audio)
        fadeFactor = 1
        syncAudio()
      }
    }, 40)
  },

  /** Stops the ceremony theme song and rewinds it to the start. */
  stopTheme() {
    cancelFade()
    fadeFactor = 1
    if (!theme) return
    theme.pause()
    rewind(theme)
    syncAudio()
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
    if (effectiveVolume() <= 0) return () => {}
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

  /**
   * The winner: ~5.8s epic awards fanfare with struck-steel anvil & bronze gong hits,
   * roaring brass horns, a heroic multi-phrase trumpet section call with vibrato,
   * timpani thunder, and cascading metallic chimes in stereo arena reverb.
   */
  fanfare() {
    play((c) => {
      const { ctx } = c
      const now = ctx.currentTime

      const route = (node: AudioNode, pan = 0, wet = 0.75) => {
        let out: AudioNode = node
        if (typeof ctx.createStereoPanner === 'function') {
          const panner = ctx.createStereoPanner()
          panner.pan.setValueAtTime(pan, now)
          node.connect(panner)
          out = panner
        }
        out.connect(c.master)
        if (wet > 0) {
          const send = ctx.createGain()
          send.gain.value = wet
          out.connect(send).connect(c.reverb)
        }
      }

      // Expressive 3-voice trumpet section: lip-scoop attack, brass waveshaper,
      // resonant brass bell formant (~1.65 kHz), and delayed vibrato on held notes.
      const trumpet = (
        freq: number,
        {
          at = 0,
          duration = 0.5,
          peak = 0.12,
          pan = 0,
          bright = 6200,
          vibrato,
        }: {
          at?: number
          duration?: number
          peak?: number
          pan?: number
          bright?: number
          vibrato?: boolean
        } = {},
      ) => {
        const useVibrato = vibrato ?? duration >= 0.45
        const t = now + at
        const attack = 0.028
        const release = Math.min(0.65, Math.max(0.14, duration * 0.35))
        const holdEnd = t + Math.max(attack + 0.02, duration)

        const shaper = ctx.createWaveShaper()
        shaper.curve = c.brassCurve

        const lp = ctx.createBiquadFilter()
        lp.type = 'lowpass'
        lp.Q.value = 2.4
        lp.frequency.setValueAtTime(480, t)
        lp.frequency.exponentialRampToValueAtTime(bright, t + 0.04)
        lp.frequency.exponentialRampToValueAtTime(
          Math.max(1800, bright * 0.46),
          holdEnd + release,
        )

        const formant = ctx.createBiquadFilter()
        formant.type = 'peaking'
        formant.frequency.value = 1650
        formant.Q.value = 1.5
        formant.gain.value = 5

        const gain = ctx.createGain()
        gain.gain.setValueAtTime(0.0001, t)
        gain.gain.exponentialRampToValueAtTime(peak, t + attack)
        gain.gain.setValueAtTime(peak * 0.92, holdEnd)
        gain.gain.exponentialRampToValueAtTime(0.0001, holdEnd + release)

        shaper.connect(lp).connect(formant).connect(gain)
        route(gain, pan, 0.85)

        let lfo: OscillatorNode | null = null
        let lfoGain: GainNode | null = null
        if (useVibrato) {
          lfo = ctx.createOscillator()
          lfoGain = ctx.createGain()
          lfo.type = 'sine'
          lfo.frequency.value = 5.4
          lfoGain.gain.setValueAtTime(0.0001, t)
          lfoGain.gain.setValueAtTime(0.0001, t + 0.24)
          lfoGain.gain.linearRampToValueAtTime(14, t + 0.65)
          lfo.connect(lfoGain)
          lfo.start(t)
          lfo.stop(holdEnd + release + 0.08)
        }

        const voices: [number, number][] = [
          [-10, 0],
          [0, 0.008],
          [10, 0.015],
        ]
        voices.forEach(([detune, lag]) => {
          const osc = ctx.createOscillator()
          osc.type = 'sawtooth'
          const vt = t + lag
          // Brief brass lip-scoop up into the note pitch.
          osc.frequency.setValueAtTime(freq * 0.985, vt)
          osc.frequency.exponentialRampToValueAtTime(freq, vt + 0.025)
          osc.detune.setValueAtTime(detune, vt)
          if (lfoGain) lfoGain.connect(osc.detune)
          osc.connect(shaper)
          osc.start(vt)
          osc.stop(holdEnd + release + 0.08)
        })
      }

      // Low orchestral horn/trombone foundation with wide stereo detune.
      const lowHorn = (
        freq: number,
        { at = 0, duration = 2.6, peak = 0.11, cutoff = 2800 } = {},
      ) => {
        const t = now + at
        const attack = 0.05
        const release = 0.95
        const holdEnd = t + duration

        const lp = ctx.createBiquadFilter()
        lp.type = 'lowpass'
        lp.Q.value = 1.8
        lp.frequency.setValueAtTime(280, t)
        lp.frequency.exponentialRampToValueAtTime(cutoff, t + 0.14)
        lp.frequency.exponentialRampToValueAtTime(900, holdEnd + release)

        const gain = ctx.createGain()
        gain.gain.setValueAtTime(0.0001, t)
        gain.gain.exponentialRampToValueAtTime(peak, t + attack)
        gain.gain.setValueAtTime(peak * 0.85, holdEnd)
        gain.gain.exponentialRampToValueAtTime(0.0001, holdEnd + release)

        lp.connect(gain)
        route(gain, 0, 0.8)
        ;[-8, 8].forEach((detune, idx) => {
          const osc = ctx.createOscillator()
          osc.type = 'sawtooth'
          osc.frequency.setValueAtTime(freq, t)
          osc.detune.setValueAtTime(detune, t)
          if (typeof ctx.createStereoPanner === 'function') {
            const p = ctx.createStereoPanner()
            p.pan.setValueAtTime(idx === 0 ? -0.45 : 0.45, t)
            osc.connect(p).connect(lp)
          } else {
            osc.connect(lp)
          }
          osc.start(t)
          osc.stop(holdEnd + release + 0.08)
        })
      }

      // Hard struck-steel anvil / sword clang: resonant steel modal resonators + FM bite.
      const metallicAnvil = (at = 0, peak = 0.24, pan = 0) => {
        const t = now + at

        // Sharp transient exciting a bank of high-Q inharmonic steel resonators.
        const modes = [910, 1480, 2310, 3580, 5120, 7450]
        modes.forEach((freq, i) => {
          const src = ctx.createBufferSource()
          src.buffer = c.noise
          const bp = ctx.createBiquadFilter()
          bp.type = 'bandpass'
          bp.frequency.setValueAtTime(freq, t)
          bp.Q.value = 24
          const g = ctx.createGain()
          const ring = 1.6 / (1 + i * 0.35)
          env(ctx, g.gain, t, peak * (0.65 / (1 + i * 0.2)), 0.002, ring)
          src.connect(bp).connect(g)
          route(g, pan + (i % 2 === 0 ? -0.2 : 0.2), 1)
          src.start(t, Math.random())
          src.stop(t + ring + 0.08)
        })

        // High-index FM metallic clank on the strike instant.
        const carrier = ctx.createOscillator()
        const mod = ctx.createOscillator()
        const modGain = ctx.createGain()
        const out = ctx.createGain()
        carrier.type = 'triangle'
        mod.type = 'sine'
        carrier.frequency.setValueAtTime(1174.66, t)
        mod.frequency.setValueAtTime(1174.66 * 2.756, t)
        modGain.gain.setValueAtTime(4800, t)
        modGain.gain.exponentialRampToValueAtTime(1, t + 0.38)
        env(ctx, out.gain, t, peak * 0.7, 0.002, 1.35)
        mod.connect(modGain).connect(carrier.frequency)
        carrier.connect(out)
        route(out, pan, 1)
        carrier.start(t)
        mod.start(t)
        carrier.stop(t + 1.45)
        mod.stop(t + 1.45)
      }

      // Deep bronze orchestral gong / tam-tam bloom.
      const metallicGong = (at = 0, baseFreq = 146.83, peak = 0.22) => {
        const t = now + at
        const partials: [number, number, number][] = [
          [1.0, 0.55, 3.6],
          [1.38, 0.4, 3.1],
          [1.76, 0.34, 2.7],
          [2.34, 0.28, 2.2],
          [2.89, 0.22, 1.8],
          [4.12, 0.14, 1.3],
        ]
        partials.forEach(([ratio, amp, decay], i) => {
          const osc = ctx.createOscillator()
          const mod = ctx.createOscillator()
          const modGain = ctx.createGain()
          const g = ctx.createGain()
          osc.type = 'sine'
          mod.type = 'sine'
          const f = baseFreq * ratio
          osc.frequency.setValueAtTime(f, t)
          mod.frequency.setValueAtTime(f * 1.414, t)
          modGain.gain.setValueAtTime(f * 1.8, t)
          modGain.gain.exponentialRampToValueAtTime(1, t + decay * 0.65)
          env(ctx, g.gain, t, peak * amp, 0.025, decay)
          mod.connect(modGain).connect(osc.frequency)
          osc.connect(g)
          route(g, i % 2 === 0 ? -0.3 : 0.3, 1)
          osc.start(t)
          mod.start(t)
          osc.stop(t + decay + 0.1)
          mod.stop(t + decay + 0.1)
        })
      }

      // Gleaming metallic bell / tubular chime.
      const metallicChime = (
        freq: number,
        at: number,
        peak = 0.09,
        pan = 0,
      ) => {
        const t = now + at
        const carrier = ctx.createOscillator()
        const mod = ctx.createOscillator()
        const modGain = ctx.createGain()
        const out = ctx.createGain()
        carrier.frequency.setValueAtTime(freq, t)
        mod.frequency.setValueAtTime(freq * 2.414, t)
        modGain.gain.setValueAtTime(freq * 2.2, t)
        modGain.gain.exponentialRampToValueAtTime(1, t + 0.25)
        env(ctx, out.gain, t, peak, 0.002, 2.3)
        mod.connect(modGain).connect(carrier.frequency)
        carrier.connect(out)
        route(out, pan, 1)
        carrier.start(t)
        mod.start(t)
        carrier.stop(t + 2.4)
        mod.stop(t + 2.4)
      }

      // Thunderous timpani + sub-bass impact.
      const timpaniHit = (at: number, freq = 73.42, peak = 0.72) => {
        tone(c, {
          at,
          freq: freq * 1.9,
          glideTo: freq * 0.55,
          peak,
          attack: 0.004,
          release: 1.35,
        })
        tone(c, {
          at,
          freq: freq * 3,
          glideTo: freq,
          type: 'triangle',
          peak: peak * 0.45,
          attack: 0.003,
          release: 0.45,
        })
      }

      // Crash cymbal wash.
      const cymbalCrash = (at: number, peak = 0.24, release = 2.8) => {
        noiseBurst(c, {
          at,
          peak,
          attack: 0.004,
          release,
          type: 'highpass',
          from: 4200,
        })
        noiseBurst(c, {
          at,
          peak: peak * 0.6,
          attack: 0.006,
          release: release * 0.75,
          type: 'bandpass',
          from: 2900,
          to: 1800,
          q: 3,
        })
      }

      // === BEAT 1 (0.00s): MASSIVE METALLIC IMPACT + OPENING TRUMPET CALL ===
      timpaniHit(0, 73.42, 0.8)
      metallicAnvil(0, 0.26, -0.15)
      metallicGong(0, 146.83, 0.22)
      cymbalCrash(0, 0.26, 2.6)

      // Roaring low horns & trombones (D2 - A2 - D3)
      lowHorn(73.42, { at: 0, duration: 2.35, peak: 0.13 })
      lowHorn(110.0, { at: 0, duration: 2.35, peak: 0.1 })
      lowHorn(146.83, { at: 0, duration: 2.35, peak: 0.12 })

      // Phrase 1: D5! — A4 - D5 — F#5!
      trumpet(587.33, { at: 0.0, duration: 0.26, peak: 0.14, pan: -0.1 })
      trumpet(293.66, { at: 0.0, duration: 0.26, peak: 0.08, pan: 0.2 })
      trumpet(440.0, { at: 0.27, duration: 0.12, peak: 0.11, pan: -0.1 })
      trumpet(587.33, { at: 0.41, duration: 0.12, peak: 0.12, pan: -0.1 })
      trumpet(739.99, { at: 0.55, duration: 0.36, peak: 0.14, pan: 0.05 })
      trumpet(440.0, { at: 0.55, duration: 0.36, peak: 0.09, pan: -0.25 })
      metallicChime(1479.98, 0.55, 0.08, 0.3)

      // === BEAT 2 (0.94s): SOARING HEROIC CLIMB ===
      timpaniHit(0.94, 82.41, 0.65)
      metallicAnvil(0.94, 0.2, 0.2)
      cymbalCrash(0.94, 0.18, 2.0)

      // A5!! (harmonized D5 + F#5) — G5 - A5 — B5!!
      trumpet(880.0, { at: 0.94, duration: 0.6, peak: 0.15, pan: 0 })
      trumpet(587.33, { at: 0.94, duration: 0.6, peak: 0.1, pan: -0.3 })
      trumpet(739.99, { at: 0.94, duration: 0.6, peak: 0.09, pan: 0.3 })
      metallicChime(1760.0, 0.94, 0.09, -0.35)

      trumpet(783.99, { at: 1.58, duration: 0.2, peak: 0.12, pan: -0.1 })
      trumpet(880.0, { at: 1.82, duration: 0.2, peak: 0.13, pan: 0.1 })

      // Dramatic B5 lift with double timpani push into the grand crown
      timpaniHit(2.06, 98.0, 0.62)
      timpaniHit(2.28, 110.0, 0.7)
      trumpet(987.77, { at: 2.06, duration: 0.38, peak: 0.15, pan: 0 })
      trumpet(783.99, { at: 2.06, duration: 0.38, peak: 0.1, pan: -0.3 })
      trumpet(587.33, { at: 2.06, duration: 0.38, peak: 0.09, pan: 0.3 })
      metallicAnvil(2.06, 0.18, -0.25)

      // === BEAT 3 (2.48s -> 5.8s): GRAND FINALE CROWN ===
      timpaniHit(2.48, 73.42, 0.85)
      metallicAnvil(2.48, 0.28, 0)
      metallicGong(2.48, 146.83, 0.28)
      cymbalCrash(2.48, 0.3, 3.4)

      // Colossal full-orchestra brass chord sustaining through 5.6s
      lowHorn(73.42, { at: 2.48, duration: 2.6, peak: 0.15, cutoff: 3400 })
      lowHorn(110.0, { at: 2.48, duration: 2.6, peak: 0.12, cutoff: 3400 })
      lowHorn(146.83, { at: 2.48, duration: 2.6, peak: 0.14, cutoff: 3800 })
      lowHorn(220.0, { at: 2.48, duration: 2.6, peak: 0.11, cutoff: 4200 })

      // Screaming heroic lead trumpet on D6 + rich section harmony (D5, F#5, A5)
      trumpet(1174.66, {
        at: 2.48,
        duration: 2.55,
        peak: 0.15,
        pan: 0,
        bright: 7200,
        vibrato: true,
      })
      trumpet(880.0, {
        at: 2.48,
        duration: 2.55,
        peak: 0.11,
        pan: -0.35,
        bright: 6400,
        vibrato: true,
      })
      trumpet(739.99, {
        at: 2.48,
        duration: 2.55,
        peak: 0.1,
        pan: 0.35,
        bright: 6000,
        vibrato: true,
      })
      trumpet(587.33, {
        at: 2.48,
        duration: 2.55,
        peak: 0.1,
        pan: 0,
        bright: 5600,
        vibrato: false,
      })

      // Sparkling metallic gold chimes cascading over the sustained crown
      metallicChime(1174.66, 2.52, 0.11, -0.4)
      metallicChime(1760.0, 2.78, 0.095, 0.4)
      metallicChime(2349.32, 3.08, 0.08, -0.45)
      metallicChime(2959.96, 3.4, 0.065, 0.45)
      metallicChime(3520.0, 3.78, 0.055, 0)
    })
  },

  /** Small UI tick for stepping back or jumping. */
  tick() {
    play((c) =>
      tone(c, { freq: 1400, type: 'triangle', peak: 0.05, release: 0.08 }),
    )
  },
}
