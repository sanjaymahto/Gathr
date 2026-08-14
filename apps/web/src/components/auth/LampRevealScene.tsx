import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { playBulbSound } from './bulbSound'
import { PullStringLamp } from './PullStringLamp'
import './lamp-scene.css'

const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches

type LampRevealSceneProps = {
  children: ReactNode
}

export const LampRevealScene = ({ children }: LampRevealSceneProps) => {
  const [lit, setLit] = useState(() => prefersReducedMotion())
  const [revealed, setRevealed] = useState(() => prefersReducedMotion())
  const [pulling, setPulling] = useState(false)
  const revealTimer = useRef<number | null>(null)
  const pullTimer = useRef<number | null>(null)
  const autoOnTimer = useRef<number | null>(null)
  const panelRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    return () => {
      if (revealTimer.current != null) window.clearTimeout(revealTimer.current)
      if (pullTimer.current != null) window.clearTimeout(pullTimer.current)
      if (autoOnTimer.current != null) window.clearTimeout(autoOnTimer.current)
    }
  }, [])

  useEffect(() => {
    const panel = panelRef.current
    if (!panel) return
    if (revealed) {
      panel.removeAttribute('inert')
    } else {
      panel.setAttribute('inert', '')
    }
  }, [revealed])

  useEffect(() => {
    if (prefersReducedMotion()) return

    // Brief beat so the hanging bulb reads, then lights itself.
    autoOnTimer.current = window.setTimeout(() => {
      void playBulbSound(true)
      setPulling(true)
      pullTimer.current = window.setTimeout(() => setPulling(false), 420)
      setLit(true)
      revealTimer.current = window.setTimeout(() => setRevealed(true), 320)
    }, 300)
  }, [])

  const handlePull = () => {
    if (pulling) return

    const turningOn = !lit
    void playBulbSound(turningOn)

    setPulling(true)
    pullTimer.current = window.setTimeout(() => setPulling(false), 420)

    if (turningOn) {
      setLit(true)
      if (revealTimer.current != null) window.clearTimeout(revealTimer.current)
      revealTimer.current = window.setTimeout(() => setRevealed(true), 320)
      return
    }

    setRevealed(false)
    if (revealTimer.current != null) window.clearTimeout(revealTimer.current)
    revealTimer.current = window.setTimeout(() => setLit(false), 220)
  }

  return (
    <div className="lamp-scene" data-lit={lit}>
      <PullStringLamp lit={lit} pulling={pulling} onPull={handlePull} />

      <div
        ref={panelRef}
        className="lamp-scene__panel"
        data-revealed={revealed}
        aria-hidden={!revealed}
      >
        {children}
      </div>
    </div>
  )
}
