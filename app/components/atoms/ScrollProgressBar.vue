<script setup lang="ts">
import { colourOf } from '@vandervennet/gesso/components/brush.js'

const props = defineProps<{
  totalEvents: number
  currentEventIndex: number
  webmentionCount?: number
}>()

const canvasContainer = ref<HTMLDivElement | null>(null)
// The canvas is the browser's own: a 2D context and requestAnimationFrame are all the sea needs.
let canvas: HTMLCanvasElement | null = null
let context: CanvasRenderingContext2D | null = null
let width = 0
let density = 1
let frame = 0
let lastFrameAt = 0
let resizeObserver: ResizeObserver | null = null

// The colours are the sea chart's own tokens (--sea-*, on .progress-bar in main.css), mixed
// from the theme's pigments. Most of them change after dark and hold light-dark(day, night),
// which a canvas can't paint with, so Gesso's colourOf asks the browser which colour the page
// has now. That is OKLCH; a 1px canvas turns it into RGB. Read again whenever the colour
// scheme changes.
type Rgba = [number, number, number, number]
const TOKENS = {
  seaFar: '--sea-far',
  seaMid: '--sea-mid',
  seaNear: '--sea-near',
  crest: '--sea-crest',
  sand: '--sea-sand',
  frond: '--sea-frond',
  frondShade: '--sea-frond-shade',
  trunk: '--sea-trunk',
  hull: '--sea-hull',
  sail: '--sea-sail',
  fin: '--sea-fin',
  finLight: '--sea-fin-light',
  deep: '--sea-deep',
  lantern: '--sea-lantern',
} as const
const palette = {} as Record<keyof typeof TOKENS, Rgba>
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
const darkSystem = window.matchMedia('(prefers-color-scheme: dark)')

// One island is painted once, and stamped along the sea every frame.
const ISLAND = { width: 48, height: 44, originX: 24, originY: 36 }
let islandSprite: HTMLCanvasElement | null = null

const readPalette = function () {
  const host = canvasContainer.value
  const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
  if (!host || !ctx) return
  for (const [name, token] of Object.entries(TOKENS) as [keyof typeof TOKENS, string][]) {
    ctx.clearRect(0, 0, 1, 1)
    ctx.fillStyle = colourOf(host, token)
    ctx.fillRect(0, 0, 1, 1)
    const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data
    palette[name] = [r ?? 0, g ?? 0, b ?? 0, (a ?? 255) / 255]
  }
  islandSprite = null
  redraw()
}

const paint = function ([r, g, b, a]: Rgba, alpha = 1): string {
  return `rgb(${r} ${g} ${b} / ${a * alpha})`
}

// An island with its palm: ochre sand, a terracotta trunk that leans a little, and fronds in
// two greens, the darker ones behind.
const paintIsland = function (density: number): HTMLCanvasElement {
  const sprite = document.createElement('canvas')
  sprite.width = ISLAND.width * density
  sprite.height = ISLAND.height * density
  const ctx = sprite.getContext('2d')
  if (!ctx) return sprite

  ctx.scale(density, density)
  ctx.translate(ISLAND.originX, ISLAND.originY)
  ctx.lineCap = 'round'

  ctx.fillStyle = paint(palette.sand)
  ctx.beginPath()
  ctx.ellipse(0, 4, 17, 9, 0, Math.PI, Math.PI * 2)
  ctx.fill()

  const crown = { x: 2.5, y: -21 }
  ctx.strokeStyle = paint(palette.trunk)
  ctx.lineWidth = 2.6
  ctx.beginPath()
  ctx.moveTo(-1, -3)
  ctx.bezierCurveTo(0.5, -9, -2, -15, crown.x, crown.y)
  ctx.stroke()

  // each frond: the angle it leaves the crown at, and how long it is. It droops towards its tip.
  const frond = function (degrees: number, length: number): void {
    const angle = degrees * Math.PI / 180
    const dx = Math.cos(angle)
    const dy = Math.sin(angle)
    ctx.beginPath()
    ctx.moveTo(crown.x, crown.y)
    ctx.quadraticCurveTo(
      crown.x + dx * length * 0.6, crown.y + dy * length * 0.6 - 3,
      crown.x + dx * length, crown.y + dy * length + length * 0.42,
    )
    ctx.stroke()
  }

  ctx.lineWidth = 3
  ctx.strokeStyle = paint(palette.frondShade)
  for (const [degrees, length] of [[-158, 10], [-88, 9], [-24, 10]] as const) frond(degrees, length)
  ctx.strokeStyle = paint(palette.frond)
  for (const [degrees, length] of [[178, 11], [-128, 12], [-55, 12], [2, 11]] as const) frond(degrees, length)

  return sprite
}

// The sea is three bands of water. The islands stand behind the middle one, the boat and the
// sharks behind the nearest, so everything sits in the water and not on it.
interface Wave { y: number, height: number, length: number, speed: number, phase: number, light: number }
const HEIGHT = 60
const ISLAND_Y = 36
const WAVES: Record<'far' | 'mid' | 'near', Wave> = {
  far: { y: 34, height: 2.4, length: 46, speed: 0.6, phase: 0, light: 0.6 },
  mid: { y: 39, height: 3, length: 36, speed: 0.9, phase: 2, light: 0.45 },
  near: { y: 45, height: 3.4, length: 28, speed: 1.2, phase: 4, light: 0.35 },
}

// where the boat is going, and where it is on the way there
let targetEventIndex = 0
let animatedEventIndex = 0

// While the sea moves, the next frame paints whatever changed. With reduced motion there is
// no next frame, so a change paints one itself.
const redraw = function (): void {
  if (reducedMotion.matches) draw(performance.now())
}

const draw = function (now: number): void {
  const ctx = context
  if (!ctx) return

  // the boat covers 12% of what is left every sixtieth of a second, whatever the screen's rate
  const elapsed = Math.min(now - lastFrameAt, 100) / (1000 / 60)
  lastFrameAt = now
  animatedEventIndex += (targetEventIndex - animatedEventIndex) * (1 - Math.pow(0.88, elapsed))

  const time = reducedMotion.matches ? 0 : now / 1000 * 1.2
  ctx.setTransform(density, 0, 0, density, 0, 0)
  ctx.clearRect(0, 0, width, HEIGHT)

  if (props.totalEvents <= 1) return

  // One swell: a long wave with a shorter one riding on it, so it doesn't look ruled.
  const swell = function (x: number, wave: Wave): number {
    return wave.y
      + Math.sin(x / wave.length + time * wave.speed + wave.phase) * wave.height
      + Math.sin(x / (wave.length * 0.37) + time * wave.speed * 1.7 + wave.phase * 2.3) * wave.height * 0.3
  }

  // A band of water from its swell down to the bottom, then light on the top of each
  // wave: short strokes, like a brush that was lifted.
  const paintWater = function (wave: Wave, colour: Rgba): void {
    const step = 4
    ctx.fillStyle = paint(colour)
    ctx.beginPath()
    ctx.moveTo(0, HEIGHT)
    for (let x = 0; x < width + step; x += step) ctx.lineTo(x, swell(x, wave))
    ctx.lineTo(width + step, HEIGHT)
    ctx.fill()

    ctx.strokeStyle = paint(palette.crest, wave.light)
    ctx.lineWidth = 1.25
    ctx.lineCap = 'round'
    ctx.beginPath()
    let lifted = true
    for (let x = 0; x < width + step; x += step) {
      const y = swell(x, wave)
      const crest = y < wave.y - wave.height * 0.55
      if (crest && lifted) ctx.moveTo(x, y)
      else if (!lifted) ctx.lineTo(x, y)
      lifted = !crest
    }
    ctx.stroke()
  }

  // on a narrow screen the islands move closer together and get smaller, so they never overlap
  const margin = Math.min(60, width * 0.08)
  const pointSpacing = (width - margin * 2) / (props.totalEvents - 1)
  const islandScale = Math.min(1, pointSpacing / 40)

  paintWater(WAVES.far, palette.seaFar)

  // Islands: in full colour once the boat has reached them, faint while they are still
  // ahead, as if seen through haze. Reached islands also have coconuts, so it isn't
  // colour alone.
  islandSprite ??= paintIsland(density)
  for (let i = 0; i < props.totalEvents; i++) {
    const reached = i <= props.currentEventIndex

    ctx.save()
    ctx.translate(margin + i * pointSpacing, ISLAND_Y)
    ctx.scale(islandScale, islandScale)
    ctx.globalAlpha = reached ? 1 : 0.55
    ctx.drawImage(islandSprite, -ISLAND.originX, -ISLAND.originY, ISLAND.width, ISLAND.height)
    if (reached) {
      ctx.fillStyle = paint(palette.hull)
      for (const [x, y] of [[1.2, -19.6], [3.8, -19.2], [2.6, -17.6]] as const) {
        ctx.beginPath()
        ctx.arc(x, y, 1.5, 0, Math.PI * 2)
        ctx.fill()
      }
    }
    ctx.restore()
  }

  paintWater(WAVES.mid, palette.seaMid)

  // Sharks, one per webmention, swimming to the right, each at its own pace and size. What
  // is above the water comes first: the dorsal fin, swept back, with light on its leading
  // edge, and the tip of the tail, which beats from side to side. On a narrow screen they
  // shrink with the islands.
  const sharkScale = Math.max(0.7, islandScale)
  const sharks = Array.from({ length: props.webmentionCount || 0 }, (_, i) => {
    const pace = 46 + ((i * 37) % 5) * 9
    const x = ((i * 230 + time * pace) % (width + 160)) - 80
    return {
      x,
      y: swell(x, WAVES.near) + 1,
      size: (0.85 + ((i * 53) % 4) * 0.08) * sharkScale,
      beat: Math.sin(time * 5 + i * 2) * 1.5,
    }
  })

  for (const shark of sharks) {
    ctx.save()
    ctx.translate(shark.x, shark.y)
    ctx.scale(shark.size, shark.size)

    ctx.fillStyle = paint(palette.fin)
    ctx.beginPath()
    ctx.moveTo(9, 2)
    ctx.quadraticCurveTo(4, -9, -4, -15)
    ctx.quadraticCurveTo(-3, -6, -8, 2)
    ctx.fill()

    ctx.fillStyle = paint(palette.finLight)
    ctx.beginPath()
    ctx.moveTo(9, 2)
    ctx.quadraticCurveTo(4, -9, -4, -15)
    ctx.quadraticCurveTo(1, -7, 4, 2)
    ctx.fill()

    ctx.fillStyle = paint(palette.fin)
    ctx.beginPath()
    ctx.moveTo(-21 + shark.beat, 2)
    ctx.quadraticCurveTo(-25 + shark.beat, -3, -30 + shark.beat * 1.6, -8)
    ctx.quadraticCurveTo(-27 + shark.beat, -2, -27 + shark.beat, 2)
    ctx.fill()

    ctx.restore()
  }

  // The boat lies off the island it has reached, on the nearest wave, and leans with it.
  const boatScale = Math.max(0.7, islandScale) * 1.1
  const boatX = margin + animatedEventIndex * pointSpacing - 18 * islandScale
  const boatY = swell(boatX, WAVES.near)

  ctx.save()
  ctx.translate(boatX, boatY - 1)
  ctx.rotate(Math.atan((swell(boatX + 6, WAVES.near) - swell(boatX - 6, WAVES.near)) / 12))
  ctx.scale(boatScale, boatScale)

  // mast and yard
  ctx.strokeStyle = paint(palette.trunk)
  ctx.lineCap = 'round'
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.lineTo(0, -20)
  ctx.moveTo(-7.5, -18.5)
  ctx.lineTo(7.5, -18.5)
  ctx.stroke()

  // a square sail, full of wind
  ctx.fillStyle = paint(palette.sail)
  ctx.beginPath()
  ctx.moveTo(-7, -18)
  ctx.lineTo(7, -18)
  ctx.quadraticCurveTo(10, -12, 7, -6)
  ctx.lineTo(-7, -6)
  ctx.quadraticCurveTo(-4, -12, -7, -18)
  ctx.fill()

  // the hull of a galley: low in the middle, high at stern and prow
  ctx.fillStyle = paint(palette.hull)
  ctx.beginPath()
  ctx.moveTo(-14, -6)
  ctx.quadraticCurveTo(-11, 5, -3, 5)
  ctx.lineTo(5, 5)
  ctx.quadraticCurveTo(12, 4, 15, -7)
  ctx.quadraticCurveTo(10, -1, 4, -1)
  ctx.lineTo(-5, -1)
  ctx.quadraticCurveTo(-11, -1, -14, -6)
  ctx.fill()

  // after dark there is a lantern at the prow; by day its colour is transparent
  if (palette.lantern[3] > 0) {
    ctx.fillStyle = paint(palette.lantern, 0.22)
    ctx.beginPath()
    ctx.arc(15, -9, 6, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = paint(palette.lantern)
    ctx.beginPath()
    ctx.arc(15, -9, 1.8, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()

  paintWater(WAVES.near, palette.seaNear)

  // What is under the water comes last, on top of the nearest wave: the shadow of each
  // shark's body, and the water its fin parts.
  for (const shark of sharks) {
    ctx.save()
    ctx.translate(shark.x, shark.y)
    ctx.scale(shark.size, shark.size)

    ctx.fillStyle = paint(palette.deep, 0.45)
    ctx.beginPath()
    ctx.moveTo(23, 6)
    ctx.quadraticCurveTo(6, 0.5, -12, 4)
    ctx.quadraticCurveTo(-22, 6, -30 + shark.beat, 4)
    ctx.quadraticCurveTo(-20, 9, -6, 10.5)
    ctx.quadraticCurveTo(12, 11, 23, 6)
    ctx.fill()

    ctx.strokeStyle = paint(palette.crest, 0.6)
    ctx.lineWidth = 1
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.moveTo(10, 2.5)
    ctx.quadraticCurveTo(13, 0.5, 17, 2.5)
    ctx.moveTo(-9, 2)
    ctx.quadraticCurveTo(-13, 0.5, -18, 2.5)
    ctx.stroke()

    ctx.restore()
  }
}

const loop = function (now: number): void {
  draw(now)
  frame = requestAnimationFrame(loop)
}

// the canvas is as wide as the page and as sharp as the screen
const fit = function (): void {
  if (!canvas || !canvasContainer.value) return
  width = canvasContainer.value.offsetWidth
  if (density !== (window.devicePixelRatio || 1)) {
    density = window.devicePixelRatio || 1
    islandSprite = null
  }
  canvas.width = Math.round(width * density)
  canvas.height = Math.round(HEIGHT * density)
  redraw()
}

watch(() => props.currentEventIndex, (newIndex) => {
  targetEventIndex = newIndex
  // with reduced motion nothing animates: the boat is simply at the new island
  if (reducedMotion.matches) {
    animatedEventIndex = newIndex
    redraw()
  }
}, { immediate: true })

watch(() => [props.totalEvents, props.webmentionCount], redraw)

onMounted(() => {
  const host = canvasContainer.value
  if (!host) return

  canvas = document.createElement('canvas')
  canvas.style.cssText = `display: block; inline-size: 100%; block-size: ${HEIGHT}px`
  context = canvas.getContext('2d')
  host.append(canvas)

  targetEventIndex = props.currentEventIndex
  animatedEventIndex = props.currentEventIndex

  readPalette()
  document.addEventListener('gesso:schemechange', readPalette)
  darkSystem.addEventListener('change', readPalette)

  resizeObserver = new ResizeObserver(fit)
  resizeObserver.observe(host)
  fit()

  // the waves never stop; people who ask for less motion get a still picture
  if (reducedMotion.matches) draw(performance.now())
  else frame = requestAnimationFrame(loop)
})

onBeforeUnmount(() => {
  document.removeEventListener('gesso:schemechange', readPalette)
  darkSystem.removeEventListener('change', readPalette)
  resizeObserver?.disconnect()
  cancelAnimationFrame(frame)
  canvas?.remove()
  canvas = null
  context = null
})
</script>

<template>
  <!-- decoration: where you are in the story is in the page itself -->
  <div ref="canvasContainer" class="progress-bar" aria-hidden="true"/>
</template>
