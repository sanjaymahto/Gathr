let sharedContext: AudioContext | null = null

const getContext = () => {
  if (typeof window === 'undefined') return null
  const AudioCtx = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!AudioCtx) return null
  if (!sharedContext || sharedContext.state === 'closed') {
    sharedContext = new AudioCtx()
  }
  return sharedContext
}

const tone = (
  ctx: AudioContext,
  {
    type = 'sine',
    frequency,
    start,
    duration,
    peak = 0.12,
    attack = 0.01,
    release,
  }: {
    type?: OscillatorType
    frequency: number
    start: number
    duration: number
    peak?: number
    attack?: number
    release?: number
  },
) => {
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(frequency, start)
  gain.gain.setValueAtTime(0.0001, start)
  gain.gain.exponentialRampToValueAtTime(peak, start + attack)
  gain.gain.exponentialRampToValueAtTime(0.0001, start + (release ?? duration))
  osc.connect(gain)
  gain.connect(ctx.destination)
  osc.start(start)
  osc.stop(start + duration + 0.02)
}

/** Soft switch click + warm hum when the bulb turns on/off. */
export const playBulbSound = async (turningOn: boolean) => {
  const ctx = getContext()
  if (!ctx) return

  if (ctx.state === 'suspended') {
    try {
      await ctx.resume()
    } catch {
      return
    }
  }

  const now = ctx.currentTime

  // Mechanical click
  tone(ctx, {
    type: 'triangle',
    frequency: turningOn ? 420 : 280,
    start: now,
    duration: 0.06,
    peak: 0.08,
    attack: 0.004,
    release: 0.05,
  })

  if (turningOn) {
    // Soft bloom / hum as light comes on
    tone(ctx, {
      type: 'sine',
      frequency: 180,
      start: now + 0.04,
      duration: 0.35,
      peak: 0.045,
      attack: 0.04,
      release: 0.32,
    })
    tone(ctx, {
      type: 'sine',
      frequency: 360,
      start: now + 0.05,
      duration: 0.28,
      peak: 0.025,
      attack: 0.05,
      release: 0.26,
    })
  } else {
    // Quieter fade-off tick
    tone(ctx, {
      type: 'sine',
      frequency: 140,
      start: now + 0.02,
      duration: 0.18,
      peak: 0.03,
      attack: 0.01,
      release: 0.16,
    })
  }
}
