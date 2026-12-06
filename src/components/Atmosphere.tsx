import { useEffect, useRef } from "react"
import { motion } from "motion/react"
import type { Scene } from "../config/game.config"
import { Sigil } from "./Symbols"
import title from "../assets/backgrounds/title.webp"
import titlePortrait from "../assets/backgrounds/title-portrait.webp"

const assets = import.meta.glob<string>("../assets/backgrounds/*.webp", {
  eager: true,
  query: "?url",
  import: "default",
})

const artByScene = {
  title: "title",
  graduation: "graduation",
  transition: "hub",
  awakening: "title",
  event: "mentor",
  mentor: "mentor",
  invitation: "hub",
  acceptance: "hub",
  hub: "hub",
  mission: "hub",
  completion: "hub",
  advancement: "awakening",
  apprentice: "awakening",
} satisfies Record<Scene, string>

export function preloadArt(scene: Scene) {
  const suffix = matchMedia("(max-width: 640px) and (orientation: portrait)").matches ? "-portrait" : ""
  const image = new Image()
  image.src = assets[`../assets/backgrounds/${artByScene[scene]}${suffix}.webp`]
}

function ParticleField({ gold }: { gold: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const element = canvas.current
    const context = element?.getContext("2d")
    if (!element || !context) return

    let width = 0
    let height = 0
    let frame = 0
    let previous = 0
    let slowFrames = 0
    let density = 1
    let pointerX = 0
    let pointerY = 0
    const mobile = matchMedia("(pointer: coarse)").matches
    const particles = Array.from({ length: mobile ? 45 : 105 }, () => ({
      x: Math.random(),
      y: Math.random(),
      depth: 0.2 + Math.random() * 0.8,
      phase: Math.random() * Math.PI * 2,
    }))

    function resize() {
      if (!element || !context) return
      width = element.clientWidth
      height = element.clientHeight
      const scale = Math.min(devicePixelRatio, mobile ? 1.15 : 1.5)
      element.width = Math.round(width * scale)
      element.height = Math.round(height * scale)
      context.setTransform(scale, 0, 0, scale, 0, 0)
    }

    function draw(time: number) {
      if (!context) return
      const elapsed = previous ? time - previous : 16
      previous = time
      slowFrames = elapsed > 25 ? slowFrames + 1 : Math.max(0, slowFrames - 1)
      if (slowFrames > 23) {
        density = Math.max(0.45, density - 0.15)
        slowFrames = 0
      }

      const delta = Math.min(elapsed, 34)
      context.clearRect(0, 0, width, height)
      context.fillStyle = gold ? "#ffdb91" : "#9be7ff"

      for (let index = 0; index < Math.floor(particles.length * density); index++) {
        const p = particles[index]
        p.y -= delta * (gold ? 0.00009 : 0.00004) * p.depth
        if (p.y < -0.02) {
          p.y = 1.02
          p.x = Math.random()
        }
        const x = p.x * width + Math.sin(time * 0.0005 + p.phase) * 11 + pointerX * p.depth * 15
        const y = p.y * height + pointerY * p.depth * 11
        const radius = 0.55 + p.depth * 1.25
        context.globalAlpha = (0.27 + Math.sin(time * 0.0012 + p.phase) * 0.19) * p.depth
        context.fillRect(x, y, radius, radius)
      }
      frame = requestAnimationFrame(draw)
    }

    function point(event: globalThis.PointerEvent) {
      if (event.pointerType !== "mouse") return
      pointerX = (event.clientX / Math.max(width, 1)) * 2 - 1
      pointerY = (event.clientY / Math.max(height, 1)) * 2 - 1
    }

    function pageVisibility() {
      cancelAnimationFrame(frame)
      previous = 0
      if (!document.hidden) frame = requestAnimationFrame(draw)
    }

    resize()
    pageVisibility()
    window.addEventListener("resize", resize)
    window.addEventListener("pointermove", point, { passive: true })
    document.addEventListener("visibilitychange", pageVisibility)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener("resize", resize)
      window.removeEventListener("pointermove", point)
      document.removeEventListener("visibilitychange", pageVisibility)
    }
  }, [gold])

  return <canvas ref={canvas} className="particles" aria-hidden="true" />
}

export function Atmosphere({ scene, reduced, gold }: { scene: Scene; reduced: boolean; gold: boolean }) {
  const layer = useRef<HTMLDivElement>(null)
  const art = artByScene[scene]
  const src = art === "title" ? title : assets[`../assets/backgrounds/${art}.webp`]
  const portrait = art === "title" ? titlePortrait : assets[`../assets/backgrounds/${art}-portrait.webp`]

  useEffect(() => {
    function track(event: globalThis.PointerEvent) {
      if (reduced || event.pointerType !== "mouse" || !layer.current) return
      const x = (event.clientX / innerWidth - 0.5) * 14
      const y = (event.clientY / innerHeight - 0.5) * 10
      layer.current.style.setProperty("--parallax-x", `${x}px`)
      layer.current.style.setProperty("--parallax-y", `${y}px`)
    }

    window.addEventListener("pointermove", track, { passive: true })
    return () => window.removeEventListener("pointermove", track)
  }, [reduced])

  return <div className={`atmosphere atmosphere--${scene}`} ref={layer} aria-hidden="true">
    <motion.picture className="scene-art" key={art}
      initial={reduced ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: scene === "title" ? 1.2 : 0.58 }}>
      <source media="(max-width: 640px) and (orientation: portrait)" srcSet={portrait} />
      <img src={src} alt="" fetchPriority={scene === "title" ? "high" : "auto"} />
    </motion.picture>
    <div className="scene-scrim" />
    <div className="horizon" />
    {(scene === "title" || scene === "awakening" || scene === "advancement") && <div className="magic-orbit"><Sigil ornate /></div>}
    {!reduced && <ParticleField gold={gold} />}
  </div>
}

export function Impact({ power = "normal" }: { power?: "normal" | "gold" }) {
  return <div className={`impact impact--${power}`} aria-hidden="true"><i /><i /><i /></div>
}

const tunnelColors = ["#5ce6ff", "#8278ff", "#ee72ff", "#77ffc9", "#ffd487", "#61a3ff"]

export function TransitTunnel({ rate, blocked }: { rate: 1 | 2; blocked: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const elapsed = useRef(0)

  useEffect(() => {
    const element = canvas.current
    const context = element?.getContext("2d")
    if (!element || !context) return

    let width = 0
    let height = 0
    let frame = 0
    let last = 0
    const mobile = matchMedia("(pointer: coarse)").matches

    function resize() {
      if (!element || !context) return
      width = element.clientWidth
      height = element.clientHeight
      const density = Math.min(devicePixelRatio, mobile ? 1.2 : 1.5)
      element.width = Math.round(width * density)
      element.height = Math.round(height * density)
      context.setTransform(density, 0, 0, density, 0, 0)
    }

    function draw(now: number) {
      if (!context) return
      if (last && !blocked) elapsed.current += Math.min(now - last, 34) * rate
      last = now
      const time = elapsed.current
      const radius = Math.hypot(width, height) * 0.58
      const acceleration = 0.00031 + Math.min(time, 3300) * 0.000000085
      context.clearRect(0, 0, width, height)
      context.save()
      context.translate(width / 2, height * 0.45)
      context.rotate(Math.sin(time / 1200) * 0.12)

      for (let index = 0; index < 8; index++) {
        const depth = (index / 8 + time * acceleration) % 1
        const distance = radius * depth ** 2.6
        context.globalAlpha = depth * (1 - depth) * 0.7
        context.strokeStyle = tunnelColors[index % tunnelColors.length]
        context.lineWidth = 1
        context.beginPath()
        for (let side = 0; side < 6; side++) {
          const angle = side * Math.PI / 3 + Math.PI / 6
          context.lineTo(Math.cos(angle) * distance, Math.sin(angle) * distance * 0.8)
        }
        context.closePath()
        context.stroke()
      }

      const streaks = mobile ? 71 : 128
      for (let index = 0; index < streaks; index++) {
        const angle = index * 2.39996
        const depth = (index * 0.618034 + time * acceleration * (1 + index % 5 * 0.09)) % 1
        const distance = radius * depth ** 2.2
        const tail = Math.max(0, distance - (radius * (0.08 + depth * 0.13)))
        const x = Math.cos(angle)
        const y = Math.sin(angle)
        const color = tunnelColors[index % tunnelColors.length]
        context.globalAlpha = Math.min(0.8, depth * (1 - depth) * 2.8)
        context.strokeStyle = color
        context.fillStyle = color
        context.lineWidth = 0.7 + depth * 2.1
        context.beginPath()
        context.moveTo(x * tail, y * tail)
        context.lineTo(x * distance, y * distance)
        context.stroke()
        if (index % 6 === 0) context.fillRect(x * distance, y * distance, 2.5 + depth * 6, 1.5 + depth * 2)
      }
      context.restore()
      if (!blocked) frame = requestAnimationFrame(draw)
    }

    function drawAtSize() {
      resize()
      if (blocked) draw(performance.now())
    }

    drawAtSize()
    if (!blocked) frame = requestAnimationFrame(draw)
    window.addEventListener("resize", drawAtSize)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener("resize", drawAtSize)
    }
  }, [blocked, rate])

  return <canvas className="transit-tunnel" ref={canvas} aria-hidden="true" />
}
