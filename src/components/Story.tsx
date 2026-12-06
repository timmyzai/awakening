import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react"
import type { Sound } from "../audio"
import { missionConfig, opening, timing, type MissionId, type OpeningScene } from "../config/game.config"
import { zh } from "../config/zh-CN"
import { Button, type PlaySound } from "./Controls"
import { Impact, TransitTunnel } from "./Atmosphere"
import { Icon, Sigil } from "./Symbols"

interface SceneControls {
  finish: () => void
  skip: () => void
  play: PlaySound
  cue: (sound: Sound) => void
  reduced: boolean
  rate: 1 | 2
  blocked: boolean
}

interface Playback {
  auto: boolean
  toggleAuto: () => void
  toggleSpeed: () => void
}

function usePlaybackTimer(callback: () => void, duration: number | null, rate: number, paused: boolean, step = 0) {
  const target = useRef(callback)
  const clock = useRef({ step, elapsed: 0 })
  useEffect(() => { target.current = callback }, [callback])
  useEffect(() => {
    if (clock.current.step !== step) clock.current = { step, elapsed: 0 }
    if (duration === null || paused) return
    const start = performance.now()
    const id = window.setTimeout(() => target.current(), Math.max(0, duration - clock.current.elapsed) / rate)
    return () => {
      window.clearTimeout(id)
      clock.current.elapsed += (performance.now() - start) * rate
    }
  }, [duration, paused, rate, step])
}

export function Title({ start, play }: { start: () => void; play: PlaySound }) {
  return <section className="title-scene" aria-labelledby="scene-title">
    <div className="title-core">
      <div className="title-mark"><span /><Sigil /><span /></div>
      <div className="wordmark" lang="en" aria-hidden="true">{zh.wordmark}</div>
      <h1 id="scene-title">{zh.title}</h1>
      <p className="title-tagline">{zh.tagline}</p>
      <Button className="primary hero-button" onClick={start} play={play}>
        <Icon name="sparkle" size={18} /><span>{zh.start}</span><Icon name="arrow" size={18} />
      </Button>
    </div>
    <footer className="title-footer">
      <span className="chapter-label"><i />{zh.chapter}</span>
      <span className="footer-rune" aria-hidden="true">◇</span>
      <span className="title-status"><i />{zh.signal}</span>
    </footer>
  </section>
}

function StoryFrame({ children, play, skip }: {
  children: ReactNode
  play: PlaySound
  skip: () => void
}) {
  return <section className="story-shell" aria-labelledby="scene-title">
    <div className="letterbox" aria-hidden="true" />
    {children}
    <div className="skip-control">
      <Button className="ghost" onClick={skip} play={play}>{zh.skip}<Icon name="arrow" size={15} /></Button>
    </div>
  </section>
}

function Dialogue({ lines, speaker, heading, subtitle, mark, reduced, cue, play, finish, finalLabel, nominal, playback, rate, blocked }: {
  lines: readonly string[]
  speaker: string
  heading: string
  subtitle?: ReactNode
  mark?: ReactNode
  reduced: boolean
  cue: (sound: Sound) => void
  play: PlaySound
  finish: () => void
  finalLabel?: string
  nominal: number
  playback: Playback
  rate: 1 | 2
  blocked: boolean
}) {
  const [line, setLine] = useState(0)
  const [visible, setVisible] = useState(0)
  const shown = Array.from(lines[line])
  const ready = reduced || visible >= shown.length
  const advanceRef = useRef<() => void>(() => {})

  useEffect(() => {
    if (blocked || reduced || visible >= shown.length) return
    const id = window.setTimeout(() => {
      setVisible(visible + 1)
      if (visible % 3 === 0) cue("type")
    }, 46 / rate)
    return () => window.clearTimeout(id)
  }, [blocked, cue, rate, reduced, shown.length, visible])

  function advance() {
    if (!ready) {
      setVisible(shown.length)
      return
    }
    if (line === lines.length - 1) {
      finish()
      return
    }
    setLine(line + 1)
    setVisible(0)
  }

  useEffect(() => {
    advanceRef.current = advance
  })

  const readingTime = Math.max(1850, nominal / lines.length - (reduced ? 0 : shown.length * 46))
  usePlaybackTimer(advance, ready ? readingTime : null, rate, !playback.auto || blocked, line)

  useEffect(() => {
    function handleKey(event: KeyboardEvent) {
      if (event.repeat || event.altKey || event.ctrlKey || event.metaKey || document.querySelector("dialog[open]")) return
      if ((event.target as HTMLElement | null)?.closest("button, input, textarea, a, [contenteditable]")) return
      if (event.key !== "Enter" && event.key !== " ") return
      event.preventDefault()
      play("click")
      advanceRef.current()
    }
    window.addEventListener("keydown", handleKey)
    return () => window.removeEventListener("keydown", handleKey)
  }, [play])

  return <div className="story-copy">
    {mark && <div className="story-mark">{mark}</div>}
    <p className="eyebrow"><span />{speaker}</p>
    <h1 id="scene-title">{heading}</h1>
    {subtitle && <p className="story-subtitle">{subtitle}</p>}
    <div className="dialogue frame" onClick={event => {
      if ((event.target as Element).closest("button, .playback-group")) return
      play("click")
      advance()
    }}>
      <div className="playback-group" role="group" aria-label={zh.playback}>
        <button type="button" className="playback-toggle" data-active={playback.auto} title={playback.auto ? zh.pauseAuto : zh.autoPlay}
          aria-label={playback.auto ? zh.pauseAuto : zh.autoPlay} onClick={() => {
            play("click")
            playback.toggleAuto()
          }}><i className="auto-indicator" aria-hidden="true" />{playback.auto ? zh.auto : zh.manual}</button>
        <button type="button" className="playback-toggle rate-control" data-active={rate === 2}
          title={rate === 1 ? zh.doubleSpeed : zh.normalSpeed} aria-label={rate === 1 ? zh.doubleSpeed : zh.normalSpeed}
          onClick={() => { play("click"); playback.toggleSpeed() }}><Icon name="fastForward" size={14} /><span>{rate}×</span></button>
      </div>
      <p className="sr-only" aria-live="polite">{lines[line]}</p>
      <p aria-hidden="true" className="dialogue-text">{ready ? lines[line] : shown.slice(0, visible).join("")}<span className="dialogue-caret" /></p>
      <div className="dialogue-controls">
        <div className="dialogue-dots" aria-hidden="true">{lines.map((_, index) => <i key={index} className={index <= line ? "lit" : ""} />)}</div>
        <Button className="ghost" play={play} onClick={advance}>{line === lines.length - 1 && finalLabel ? finalLabel : zh.continue}<Icon name="arrow" size={16} /></Button>
      </div>
    </div>
  </div>
}

export function Opening({ scene, finish, skip, play, cue, reduced, rate, blocked, playback, playerName }: SceneControls & {
  scene: OpeningScene
  playerName: string
  playback: Playback
}) {
  usePlaybackTimer(finish, scene === "event" ? (reduced ? 2100 : opening[scene].pacing) : null, rate, !playback.auto || blocked)

  useEffect(() => {
    const introCue = { graduation: "complete", transition: "charge", awakening: "notify", event: "reveal", mentor: "portal" } as const
    cue(introCue[scene])
  }, [cue, scene])

  if (scene === "transition") {
    return <WorldEntry finish={finish} skip={skip} play={play} cue={cue} reduced={reduced}
      rate={rate} blocked={blocked} playback={playback} playerName={playerName} />
  }

  if (scene === "event") {
    return <StoryFrame play={play} skip={skip}>
      <Impact />
      <div className="ceremony ceremony--event">
        <Sigil ornate />
        <p className="eyebrow">{zh.event}</p>
        <h1 id="scene-title">{zh.eventName}</h1>
        <Button className="ghost" play={play} onClick={finish}>{zh.continue}<Icon name="arrow" size={16} /></Button>
      </div>
    </StoryFrame>
  }

  const lines = opening[scene].lines

  return <StoryFrame play={play} skip={skip}>
    {scene === "awakening" && <Impact />}
    <Dialogue
      heading={scene === "graduation" ? zh.graduation : scene === "mentor" ? zh.mentor : zh.awakening}
      speaker={scene === "graduation" ? zh.achievement : scene === "mentor" ? zh.mentorLevel : zh.system}
      subtitle={scene === "graduation" ? `「${zh.graduate}」` : scene === "mentor" ? <span lang="en" aria-hidden="true">{zh.mentorEnglish}</span> : undefined}
      mark={scene === "graduation" ? <Sigil ornate /> : undefined}
      lines={scene === "graduation" && playerName ? [zh.welcome(playerName), ...lines.slice(1)] : lines}
      nominal={opening[scene].pacing} playback={playback} rate={rate} blocked={blocked}
      play={play} cue={cue} reduced={reduced} finish={finish} />
  </StoryFrame>
}

const entryBeats = [
  { duration: 850, sound: "notify" },
  { duration: 950, sound: "notify" },
  { duration: 950, sound: "notify" },
  { duration: 650, sound: "portal" },
  { duration: 950, sound: "reveal" },
  { duration: 1750, sound: null },
] as const

function WorldEntry({ finish, skip, play, cue, reduced, rate, blocked, playback, playerName }: SceneControls & {
  playerName: string
  playback: Playback
}) {
  const [step, setStep] = useState(0)
  const arrived = step >= 5
  const reconstructing = step === 4
  const beat = entryBeats[step]
  const copy = zh.worldEntry

  usePlaybackTimer(() => {
    if (arrived) {
      finish()
      return
    }
    setStep(step + 1)
    if (beat.sound) cue(beat.sound)
  }, beat.duration * (reduced ? 0.65 : 1), rate, blocked || (arrived && !playback.auto), step)

  return <StoryFrame play={play} skip={skip}>
    <div className={`world-entry ${arrived ? "world-entry--arrival" : reconstructing ? "world-entry--rebuild" : ""}`}>
      {!reduced && step < 4 && <TransitTunnel rate={rate} blocked={blocked} />}
      {reconstructing && !reduced && <div className="world-flash" aria-hidden="true" />}
      {step >= 4 && !reduced && <div className="world-pixels" aria-hidden="true" />}

      <div className="world-entry-content">
        <Sigil ornate />
        <p className="eyebrow">{copy.signal}</p>
        <h1 id="scene-title">{arrived ? copy.arrived : zh.transition}</h1>
        <p aria-live="polite">{arrived ? copy.welcome(playerName) : reconstructing ? copy.reconstructing : copy.syncing}</p>
        {arrived && <Button className="primary" play={play} onClick={finish}>{copy.enter}<Icon name="arrow" size={16} /></Button>}
      </div>

      <ul className="sense-checks frame" aria-label={copy.syncing}>
        {copy.senses.map((sense, index) => <li key={sense}>
          <span>{sense}</span><strong className={step > index ? "sense-ready" : ""}>
            {step > index ? <><Icon name="check" size={14} />{copy.confirmed}</> : copy.calibrating}
          </strong>
        </li>)}
      </ul>
    </div>
  </StoryFrame>
}

export function Invitation({ accept, play, cue }: { accept: () => void; play: PlaySound; cue: (sound: Sound) => void }) {
  useEffect(() => { cue("reveal") }, [cue])

  return <section className="invitation" aria-labelledby="scene-title">
    <div className="frame invite-panel">
      <div className="invite-art" aria-hidden="true"><i /><Sigil ornate /><i /></div>
      <p className="eyebrow">{zh.invitation}</p>
      <h1 id="scene-title">{zh.title}</h1>
      <dl className="invite-details">{zh.invitationDetails.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
      <dl className="invite-rules">{zh.questRules.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
      <Button className="primary" onClick={accept} play={play}><Icon name="sparkle" size={16} />{zh.accept}<Icon name="arrow" size={16} /></Button>
    </div>
  </section>
}

export function Acceptance({ finish, skip, play, cue, reduced, rate, blocked }: SceneControls) {
  usePlaybackTimer(finish, reduced ? 1050 : timing.accept, rate, blocked)
  useEffect(() => { cue("accept") }, [cue])

  return <StoryFrame play={play} skip={skip}>
    <Impact />
    <div className="ceremony">
      <Sigil ornate />
      <p className="eyebrow">{zh.adventure}</p>
      <h1 id="scene-title">{zh.accepted}</h1>
    </div>
  </StoryFrame>
}

export function Completion({ missionId, finish, skip, play, cue, reduced, rate, blocked }: SceneControls & { missionId: MissionId }) {
  const [unlocked, setUnlocked] = useState(false)
  const [count, setCount] = useState(missionId - 1)

  useEffect(() => { cue("complete") }, [cue])
  usePlaybackTimer(() => setCount(missionId), count !== missionId ? (reduced ? 270 : 920) : null, rate, blocked)
  usePlaybackTimer(() => {
    setUnlocked(true)
    cue("shatter")
  }, missionId < 3 && !unlocked ? (reduced ? 700 : timing.nextMission) : null, rate, blocked)
  usePlaybackTimer(finish, reduced ? 1550 : timing.missionComplete, rate, blocked)

  return <StoryFrame play={play} skip={skip}>
    <Impact key={unlocked ? "unlock" : "complete"} />
    <div className="ceremony">
      {unlocked && <div className="shatter" aria-hidden="true">{Array.from({ length: 10 }, (_, index) => <i key={index} style={{ "--angle": `${index * 36}deg` } as CSSProperties} />)}</div>}
      <div className="completion-seal">
        <Sigil ornate />
        {missionId < 3 && !unlocked && <div className="next-lock" aria-hidden="true"><Icon name="lock" size={22} /></div>}
      </div>
      <p className="eyebrow" lang="en" aria-hidden="true">{unlocked ? zh.unlockedEnglish : zh.missionCompleteEnglish}</p>
      <h1 id="scene-title">{unlocked ? zh.unlocked : zh.missionComplete}</h1>
      <p>{missionConfig(unlocked ? missionId === 1 ? 2 : 3 : missionId).title}</p>
      <span className="sequence-count" aria-label={zh.progress}>{count} / 3</span>
    </div>
  </StoryFrame>
}

const advancementBeats = [
  { duration: 2300, sound: "notify" },
  { duration: 2600, sound: "charge" },
  { duration: 3500, sound: "advance" },
] as const

export function Advancement({ finish, skip, play, cue, reduced, rate, blocked }: SceneControls) {
  const [step, setStep] = useState(0)
  const beat = advancementBeats[step]
  useEffect(() => { cue("charge") }, [cue])
  usePlaybackTimer(() => {
    setStep(step + 1)
    cue(beat.sound)
  }, beat ? beat.duration * (reduced ? 0.42 : 1) : null, rate, blocked, step)
  usePlaybackTimer(finish, reduced ? 5300 : timing.advancement, rate, blocked)

  return <StoryFrame play={play} skip={skip}>
    {step === 3 && <Impact power="gold" />}
    <div className={`ceremony advancement ${step === 3 ? "advancement-reveal" : ""}`}>
      <Sigil ornate />
      <p className="eyebrow">{step === 3 ? zh.success : zh.system}</p>
      <h1 id="scene-title">{step === 3 ? zh.apprenticeTitle : zh.classAdvancement}</h1>
      <p aria-live="polite">{step === 3 ? zh.classUnlocked : zh.story.classAdvancement[step]}</p>
      {step === 3 && <p className="wordmark" lang="en" aria-hidden="true">{zh.classEnglish}</p>}
    </div>
  </StoryFrame>
}

export function Apprentice({ finish, skip, play, cue, reduced, rate, blocked, playback, playerName }: SceneControls & {
  playback: Playback
  playerName: string
}) {
  const lines = zh.story.apprentice
  return <StoryFrame play={play} skip={skip}>
    <Dialogue speaker={zh.mentor} heading={zh.apprenticeTitle} subtitle={`${zh.rookie} → ${zh.apprentice}`}
      lines={playerName ? [zh.farewell(playerName), ...lines.slice(1)] : lines} mark={<Sigil ornate />}
      nominal={15_000} playback={playback} rate={rate} blocked={blocked}
      play={play} cue={cue} reduced={reduced} finish={finish} finalLabel={zh.next} />
  </StoryFrame>
}
