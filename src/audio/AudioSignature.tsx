import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { signatureAudioHandoff, type SignatureAudioPair, type SignatureAudioPoint, type SignatureAudioSample } from '../signature/audio-handoff.ts'
import { twoPointContract } from '../signature/two-point-contract.ts'
import { createJangguOrbit, project } from '../interaction-prototype/model.ts'
import { interactionTuning } from '../interaction-prototype/tuning.ts'
import { tuningPresets } from '../sound/tuning-presets.ts'
import { globalPlayback } from './global-playback.ts'

type DepthSample = SignatureAudioSample & { z?: number }
type DepthPair = Record<'haegeum' | 'janggu', SignatureAudioPoint & { z?: number }>

/** Persistent paint owner. Page owners keep computing the destinations while their paint is borrowed.
 * A page without its own pair gets the points inside the player bar only. */
export function AudioSignature() {
  const surface = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = surface.current!, candidate = canvas.getContext('2d')
    if (!candidate) return
    const context = candidate
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0, previous = 0, width = 0, height = 0, dirty = true
    let points: SignatureAudioPair | null = null, mode: 'page' | 'enter' | 'docked' | 'leave' | 'return' | 'tail' = 'page'
    let modeSince = 0, settled = 0, shown = 1, seek: HTMLElement | null = null, box: DOMRect | null = null
    let player: HTMLElement | null = null, playerBox: DOMRect | null = null
    const histories: Record<'haegeum' | 'janggu', DepthSample[]> = { haegeum: [], janggu: [] }
    const depth = { haegeum: 0, janggu: 0 }, orbit = createJangguOrbit()
    const response = { haegeum: 0, texture: 0 }
    const bowPreset = tuningPresets.HOME_SIGNATURE
    let bowSweep = .16, bowPhrase = -.16, bowRate = .08, bowRange = .2
    let lastTargets: DepthPair | null = null
    const request = () => { if (!frame && !document.hidden) frame = requestAnimationFrame(paint) }
    const invalidate = () => { dirty = true; request() }
    const sizing = new ResizeObserver(invalidate)
    sizing.observe(document.documentElement)
    function measure() {
      dirty = false
      const next = document.querySelector<HTMLElement>('[data-global-audio-progress]')
      if (next !== seek) { if (seek) sizing.unobserve(seek); seek = next; if (seek) sizing.observe(seek) }
      const nextPlayer = next?.closest<HTMLElement>('.album-mini-player') ?? null
      if (nextPlayer !== player) { if (player) sizing.unobserve(player); player = nextPlayer; if (player) sizing.observe(player) }
      if (seek) box = seek.getBoundingClientRect()
      playerBox = player?.getBoundingClientRect() ?? null
      if (width === innerWidth && height === innerHeight) return
      width = innerWidth; height = innerHeight
      const dpr = Math.min(devicePixelRatio || 1, width < 700 ? 1.25 : 1.5)
      canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr)
      context!.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    function copy(pair: SignatureAudioPair) {
      points = { haegeum: { ...pair.haegeum }, janggu: { ...pair.janggu } }
      for (const id of twoPointContract.order) histories[id] = pair[id].trail?.map(sample => ({ ...sample })) ?? [{ x: pair[id].x, y: pair[id].y, time: pair[id].time }]
    }
    function release() {
      signatureAudioHandoff.setActive(false); mode = 'page'; points = null
      histories.haegeum.length = 0; histories.janggu.length = 0
    }
    function playerTargets(now: number, dt: number): DepthPair {
      const signal = globalPlayback.sample(dt), bounds = box!
      // The audio owner already combines energy/phrase and onset/flux, with HOME's live blend.
      for (const id of ['haegeum', 'texture'] as const) {
        const seconds = (signal[id] > response[id] ? bowPreset.attack : bowPreset.release) / 1000
        response[id] += (signal[id] - response[id]) * (1 - Math.exp(-dt / seconds))
      }
      // Bow Contact semantics: integrated reciprocal strokes plus a slower lateral phrase.
      const wantedRate = Math.min(bowPreset.maxSpeed,
        (.35 + bowPreset.activityGain * response.haegeum + response.texture) * bowPreset.reversalResponse)
      const active = Math.min(1, response.haegeum / .015)
      const nextRate = bowRate + (.08 + active * (wantedRate - .08) - bowRate)
        * (1 - Math.exp(-dt / (bowPreset.acceleration / 1000)))
      const travel = (bowRate + nextRate) * .5 * dt * .6
      bowSweep += travel
      bowPhrase += travel * (bowPreset.horizontalActivity + .04 * response.haegeum)
      bowRate = nextRate
      const wantedRange = .2 + active * Math.min(.8, .18 + .62 * Math.sqrt(response.haegeum) + .12 * response.texture)
      bowRange += (wantedRange - bowRange) * (1 - Math.exp(-dt / (bowPreset.rangeResponse / 1000)))
      // Janggu always uses HOME's idle orbit clock; playback alone adds no activity.
      const { phase: beatPhase } = orbit.advance(dt * 1.5, false)
      const cx = bounds.left + bounds.width / 2, cy = bounds.top + bounds.height / 2
      const frame = playerBox ?? bounds
      const halfWidth = Math.max(2, Math.min(bounds.width * .55, cx - frame.left - 8, frame.right - cx - 8))
      const centerY = (frame.top + frame.bottom) / 2, halfHeight = Math.max(2, frame.height / 2 - 8)
      // Anchor at the progress bar while using the full upper/lower space, including the taller mobile player.
      const verticalBias = Math.atanh(Math.max(-.95, Math.min(.95, (cy - centerY) / halfHeight)))
      const sweep = bowSweep * Math.PI * 2, phrase = bowPhrase * Math.PI * 2
      // Separate musical phases around the bar, never playback percentage or note height.
      const local = {
        haegeum: { x: .5 + Math.sin(phrase) * .34 * bowPreset.horizontalRange * bowRange,
          y: .5 - Math.cos(sweep) * .2 * bowPreset.verticalRange * bowRange,
          z: Math.sin(sweep) * interactionTuning.home.depth * bowRange },
        janggu: { x: .5 + Math.sin(beatPhase) * interactionTuning.janggu.idleRange,
          // signal.janggu is already HOME hitDisplacement sampled at media.currentTime.
          y: .5 + (Math.cos(beatPhase * 3) * interactionTuning.janggu.radius * (width <= 600 ? 2 : 1)
            - signal.janggu * interactionTuning.janggu.jumpHeight) / (halfHeight * 3),
          z: Math.sin(beatPhase * 3) * interactionTuning.janggu.depth },
      }
      const targets = {} as DepthPair
      for (const id of twoPointContract.order) {
        const projected = project(local[id], 1, 1)
        const vibration = id === 'haegeum' ? Math.sin(now * .017) * response.texture * .04 : 0
        // Compress toward the actual player edges smoothly; preserve depth without leaving its frame.
        const x = cx + Math.tanh((projected.x - .5) * 2.4) * halfWidth
        const verticalRange = id === 'haegeum' ? 5.5 : 3
        const projectedY = centerY + Math.tanh(verticalBias + (projected.y - .5) * verticalRange + vibration) * halfHeight
        // Scale the complete mobile gesture around the bar, without flattening or cutting its upper arc.
        const y = cy + (projectedY - cy) * (width <= 600 ? .28 : 1)
        // Actual projected target velocity includes musical changes and perspective, not just its phase.
        const prior = lastTargets?.[id], elapsed = prior ? (now - prior.time) / 1000 : 0
        targets[id] = { x, y, z: projected.z, time: now,
          vx: elapsed > 0 && elapsed < .1 ? (x - prior!.x) / elapsed : 0,
          vy: elapsed > 0 && elapsed < .1 ? (y - prior!.y) / elapsed : 0 }
      }
      lastTargets = targets
      return targets
    }
    function follow(point: SignatureAudioPoint, target: SignatureAudioPoint, dt: number, rate: number) {
      // Critically damped position + velocity: changing destination never overwrites outgoing state.
      const decay = Math.exp(-rate * dt)
      for (const [position, velocity] of [['x', 'vx'], ['y', 'vy']] as const) {
        const delta = point[position] - target[position], speed = point[velocity] - target[velocity]
        const step = (speed + rate * delta) * dt
        point[position] = target[position] + target[velocity] * dt + (delta + step) * decay
        point[velocity] = target[velocity] + (speed - rate * step) * decay
      }
    }
    function draw(now: number, append: boolean) {
      context!.clearRect(0, 0, width, height)
      context.save()
      if ((mode === 'docked' || mode === 'leave') && playerBox) {
        // Also contain old trail samples after a responsive resize. Entry/return retain their page handoff.
        context.beginPath(); context.rect(playerBox.left + 3, playerBox.top + 3, playerBox.width - 6, playerBox.height - 6); context.clip()
      }
      for (const id of twoPointContract.order) {
        const history = histories[id], point = points![id], identity = twoPointContract.points[id]
        if (append) history.push({ x: point.x, y: point.y, z: depth[id], time: now })
        while (history.length && (now - history[0].time > twoPointContract.moving.trailMs || history.length > 144)) history.shift()
        context!.strokeStyle = identity.color; context!.lineCap = 'round'
        for (const far of [true, false]) {
          // The far half of each orbit passes behind the progress track; its fill stays readable.
          context!.save()
          if (far && box) {
            context!.beginPath(); context!.rect(0, 0, width, height)
            context!.rect(box.left - 1, box.top + box.height / 2 - 3, box.width + 2, 6)
            context!.clip('evenodd')
          }
          for (let i = 1; i < history.length; i++) {
            const a = history[i - 1], b = history[i]
            if (((b.z ?? 0) < 0) !== far) continue
            const fresh = Math.max(0, 1 - (now - b.time) / twoPointContract.moving.trailMs)
            const near = Math.max(0, Math.min(1, (b.z ?? 0) + .5))
            context!.globalAlpha = fresh ** twoPointContract.moving.fadeExponent * twoPointContract.moving.opacity * (.5 + near * .5) * shown
            context!.lineWidth = Math.max(.15, twoPointContract.moving.trailWidth * fresh * (.65 + near * .7))
            context!.beginPath(); context!.moveTo(a.x, a.y); context!.lineTo(b.x, b.y); context!.stroke()
          }
          context!.restore()
        }
      }
      context.restore()
    }
    function paint(now: number) {
      frame = 0
      if (document.hidden) { previous = 0; return }
      const dt = previous ? Math.min(.04, (now - previous) / 1000) : 1 / 60
      previous = now
      if (dirty || !seek?.isConnected) measure()
      const active = globalPlayback.snapshot().active, page = signatureAudioHandoff.getPagePair()
      if (active && box) {
        if (mode === 'leave') mode = 'docked'
        else if (!page && mode !== 'docked') {
          copy(playerTargets(now, 0)); shown = 0
          signatureAudioHandoff.setActive(true); mode = 'docked'
        } else if (page && mode !== 'enter' && mode !== 'docked') {
          if (!points || mode === 'page') { copy(page); shown = 1 }
          signatureAudioHandoff.setActive(true); mode = 'enter'; modeSince = now; settled = 0
        }
      } else if (!active) {
        if (page && (mode === 'enter' || mode === 'docked')) { mode = 'return'; modeSince = now; settled = 0 }
        else if (!page && mode === 'docked') mode = 'leave'
        // The page took its pair away mid-flight; the next page must not inherit the trail.
        else if (!page && mode !== 'leave') release()
        if (mode === 'leave' && (!playerBox || shown <= 0)) release()
      }
      canvas.dataset.phase = mode
      if (mode === 'page' || !points) { context.clearRect(0, 0, width, height); previous = 0; return }
      if (reduced.matches) {
        context.clearRect(0, 0, width, height)
        histories.haegeum.length = 0; histories.janggu.length = 0
        if (!active) { release(); return }
        for (const [index, id] of twoPointContract.order.entries()) {
          const x = box!.left + box!.width * (index ? .72 : .39), y = box!.top + box!.height / 2 + (index ? 13 : -13)
          points[id] = { x, y, vx: 0, vy: 0, time: now }
          context.fillStyle = twoPointContract.points[id].color; context.globalAlpha = .9; context.fillRect(x - 4, y - 1.8, 8, 3.6)
        }
        // Static mode redraws on media/layout events, never an ambient RAF.
        previous = 0; return
      }
      if (mode === 'tail') {
        draw(now, false)
        if (!histories.haegeum.length && !histories.janggu.length) { mode = 'page'; points = null; previous = 0; return }
      } else {
        const inside = mode === 'docked' || mode === 'leave'
        const targets: DepthPair = mode === 'return' && page ? page : playerTargets(now, dt)
        shown = Math.max(0, Math.min(1, shown + (mode === 'leave' ? -dt : dt) / .25))
        let distance = 0, velocityGap = 0
        for (const id of twoPointContract.order) {
          const point = points[id], target = targets[id]
          const rate = inside ? id === 'janggu' ? 15 : 8 : id === 'haegeum' ? 10 : 11
          // Let the outgoing tangent carry the first part of a new flight before steering inward.
          const steering = inside ? 1 : Math.min(1, .04 + (now - modeSince) / 550)
          follow(point, target, dt, rate * steering)
          depth[id] += ((target.z ?? 0) - depth[id]) * (1 - Math.exp(-8 * dt))
          distance += Math.hypot(point.x - target.x, point.y - target.y)
          velocityGap += Math.hypot(point.vx - target.vx, point.vy - target.vy)
        }
        if (mode === 'enter' && now - modeSince > 1400 && distance < 8) mode = 'docked'
        draw(now, true)
        if (mode === 'return') {
          settled = distance < 2 && velocityGap < 18 ? settled + 1 : 0
          if (settled > 5) {
            signatureAudioHandoff.setActive(false); mode = 'tail'
          }
        }
      }
      request()
    }
    const unsubscribe = globalPlayback.subscribe(invalidate)
    const visibility = () => { previous = 0; if (document.hidden) { cancelAnimationFrame(frame); frame = 0 } else invalidate() }
    window.addEventListener('resize', invalidate); document.addEventListener('visibilitychange', visibility); reduced.addEventListener('change', invalidate)
    invalidate()
    return () => {
      cancelAnimationFrame(frame); sizing.disconnect(); unsubscribe(); signatureAudioHandoff.setActive(false)
      window.removeEventListener('resize', invalidate); document.removeEventListener('visibilitychange', visibility); reduced.removeEventListener('change', invalidate)
      canvas.width = 0; canvas.height = 0
    }
  }, [])
  return createPortal(<canvas ref={surface} className="global-audio-signature" aria-hidden="true"/>, document.body)
}
