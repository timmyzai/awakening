import { useCallback, useEffect, useRef, useState } from "react"
import { motion, useReducedMotion } from "motion/react"
import { GameAudio, type Sound } from "./audio"
import { Atmosphere, preloadArt } from "./components/Atmosphere"
import { Button, Modal, PlayerNameDialog } from "./components/Controls"
import { Hub, Mission } from "./components/Quest"
import { Acceptance, Advancement, Apprentice, Completion, Invitation, Opening, Title } from "./components/Story"
import { Icon, Sigil } from "./components/Symbols"
import { isOpening, opening, sceneMusic } from "./config/game.config"
import { zh } from "./config/zh-CN"
import { loadProgress, resumeGame, saveProgress, updateGame, type Action } from "./game"

export function App() {
  const [loaded] = useState(loadProgress)
  const [game, setGame] = useState(() => resumeGame(loaded.progress))
  const latest = useRef(game)
  const [storageAvailable, setStorageAvailable] = useState(loaded.storageAvailable)
  const [departing, setDeparting] = useState(false)
  const portalTimer = useRef<number | undefined>(undefined)
  const [panel, setPanel] = useState<null | "settings" | "reset" | "register" | "rename">(
    () => loaded.progress.introCompleted && !loaded.progress.playerName ? "rename" : null,
  )
  const [visible, setVisible] = useState(() => !document.hidden)
  const content = useRef<HTMLElement>(null)
  const [audio] = useState(() => {
    const player = new GameAudio()
    player.setEnabled(loaded.progress.audioPreference)
    player.setMusic(sceneMusic[game.scene])
    return player
  })
  const systemReduced = useReducedMotion()
  const { progress, scene, visit, missionId } = game
  const reduced = Boolean(systemReduced) || progress.reducedFXPreference
  const gold = scene === "apprentice" || (scene === "hub" && progress.classUnlocked)

  const send = useCallback((action: Action) => {
    const previous = latest.current
    const next = updateGame(previous, action)
    if (previous === next) return true

    let saved = true
    if (previous.progress !== next.progress) {
      saved = saveProgress(next.progress)
      setStorageAvailable(saved)
    }

    if (previous.visit !== next.visit) {
      audio.stopScene()
      audio.setMusic(sceneMusic[next.scene])
    }
    if (previous.progress.audioPreference !== next.progress.audioPreference) {
      audio.setEnabled(next.progress.audioPreference)
    }

    latest.current = next
    setGame(next)
    return saved
  }, [audio])

  const play = useCallback((sound: "hover" | "click") => audio.play(sound), [audio])
  const cue = useCallback((sound: Sound) => audio.play(sound, true), [audio])
  const finish = useCallback(() => { send({ type: "finishScene", visit }) }, [send, visit])
  const skip = useCallback(() => { send({ type: "skip", visit }) }, [send, visit])

  useEffect(() => {
    if (visit > 0) {
      window.scrollTo(0, 0)
      content.current?.focus({ preventScroll: true })
    }

    if (scene === "title") preloadArt("graduation")
    if (isOpening(scene)) preloadArt(opening[scene].next)
    if (scene === "mission" && missionId === 3) preloadArt("advancement")
  }, [visit, scene, missionId])

  useEffect(() => {
    function gesture(event: Event) {
      if (!(event as KeyboardEvent).repeat) audio.activate()
    }
    function visibility() {
      audio.setVisible(!document.hidden)
      setVisible(!document.hidden)
    }

    window.addEventListener("pointerdown", gesture, true)
    window.addEventListener("click", gesture, true)
    window.addEventListener("keydown", gesture, true)
    document.addEventListener("visibilitychange", visibility)
    return () => {
      window.removeEventListener("pointerdown", gesture, true)
      window.removeEventListener("click", gesture, true)
      window.removeEventListener("keydown", gesture, true)
      document.removeEventListener("visibilitychange", visibility)
      window.clearTimeout(portalTimer.current)
      audio.close()
    }
  }, [audio])

  function beginAdventure() {
    if (portalTimer.current !== undefined) return
    audio.activate()
    cue("portal")
    if (reduced) {
      send({ type: "start" })
      return
    }
    setDeparting(true)
    portalTimer.current = window.setTimeout(() => {
      portalTimer.current = undefined
      setDeparting(false)
      send({ type: "start" })
    }, 680 / latest.current.progress.playbackSpeed)
  }

  function start() {
    if (latest.current.progress.playerName) {
      beginAdventure()
    } else {
      setPanel("register")
    }
  }

  function saveName(name: string) {
    send({ type: "savePlayerName", name })
    setPanel(null)
    if (panel === "register") beginAdventure()
  }

  function toggleAudio() {
    audio.activate()
    send({ type: "toggleAudio" })
    if (latest.current.progress.audioPreference) play("click")
  }

  function settingsAction(action: Action) {
    setPanel(null)
    send(action)
  }

  const controls = { finish, skip, play, cue, reduced, rate: progress.playbackSpeed, blocked: !visible || panel !== null }
  const playback = {
    auto: progress.autoAdvance,
    toggleAuto: () => { send({ type: "toggleAutoAdvance" }) },
    toggleSpeed: () => { send({ type: "togglePlaybackSpeed" }) },
  }
  const sceneContent = (() => {
    if (isOpening(scene)) return <Opening scene={scene} playerName={progress.playerName} playback={playback} {...controls} />

    switch (scene) {
      case "title": return <Title start={start} play={play} />
      case "invitation": return <Invitation accept={() => { send({ type: "acceptQuest" }) }} play={play} cue={cue} />
      case "acceptance": return <Acceptance {...controls} />
      case "hub": return <Hub progress={progress} open={id => { send({ type: "openMission", id }) }} play={play} />
      case "mission": return <Mission
        id={missionId}
        progress={progress}
        back={() => { send({ type: "leaveMission" }) }}
        complete={() => { send({ type: "completeMission", id: missionId, time: Date.now() }) }}
        save={value => send({ type: "saveCustomMission", value })}
        play={play} />
      case "completion": return <Completion missionId={missionId} {...controls} />
      case "advancement": return <Advancement {...controls} />
      case "apprentice": return <Apprentice playerName={progress.playerName} playback={playback} {...controls} />
    }
  })()

  return <div className={`game game--${scene} ${gold ? "gold" : ""} ${reduced ? "reduced" : ""} ${departing ? "departing" : ""}`} data-speed={progress.playbackSpeed}>
    <Atmosphere scene={scene} reduced={reduced} gold={gold} />

    <header className="game-header">
      <div className="game-logo"><Sigil /><span>{zh.title}</span></div>
      <div className="header-controls">
        <button type="button" className="icon-button" aria-label={progress.audioPreference ? zh.mute : zh.unmute}
          title={progress.audioPreference ? zh.mute : zh.unmute} onClick={toggleAudio}>
          <Icon name={progress.audioPreference ? "sound" : "mute"} size={20} />
        </button>
        <button type="button" className="icon-button" aria-label={zh.settings} title={zh.settings}
          onClick={() => { play("click"); setPanel("settings") }}><Icon name="settings" size={20} /></button>
      </div>
    </header>

    {!storageAvailable && <aside className="save-warning" role="status">{zh.storageWarning}</aside>}

    <main tabIndex={-1} ref={content} className="game-main">
      <motion.div className="scene-content" key={visit}
        initial={reduced ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: scene === "title" ? 0.75 : 0.34 }}>{sceneContent}</motion.div>
    </main>

    {panel === "settings" && <Modal title={zh.settings} onClose={() => setPanel(null)} play={play}>
      <div className="settings-list">
        <Button className="secondary" play={play} onClick={() => setPanel("rename")}>
          {progress.playerName ? zh.changeName : zh.registration}
        </Button>
        <Button className="secondary" play={play} onClick={toggleAudio}>
          <Icon name={progress.audioPreference ? "sound" : "mute"} size={17} />{progress.audioPreference ? zh.mute : zh.unmute}
        </Button>
        <label className="setting-switch">
          <input type="checkbox" checked={progress.reducedFXPreference} onChange={() => {
            play("click")
            send({ type: "toggleEffects" })
          }} />{zh.effects}
        </label>
        <label className="setting-switch">
          <input type="checkbox" checked={progress.autoAdvance} onChange={() => {
            play("click")
            playback.toggleAuto()
          }} />{zh.playback} · {zh.auto}
        </label>
        <Button className="secondary" play={play} onClick={playback.toggleSpeed}>
          {zh.playback} · {progress.playbackSpeed}×
        </Button>
        {(scene === "hub" || scene === "invitation") && <Button className="secondary" play={play} onClick={() => settingsAction({ type: "replayIntro" })}>{zh.replayIntro}</Button>}
        {scene === "hub" && progress.classUnlocked && <Button className="secondary" play={play} onClick={() => settingsAction({ type: "replayFinal" })}>{zh.replayFinal}</Button>}
        {progress.introCompleted && <Button className="secondary" play={play} onClick={() => setPanel("reset")}>{zh.reset}</Button>}
      </div>
    </Modal>}

    {(panel === "register" || panel === "rename") && <PlayerNameDialog
      name={progress.playerName} starting={panel === "register"} onSave={saveName}
      onClose={() => setPanel(null)} play={play} />}

    {panel === "reset" && <Modal title={zh.reset} onClose={() => setPanel(null)} play={play}>
      <p>{zh.resetQuestion}</p>
      <div className="dialog-actions">
        <Button className="secondary" onClick={() => setPanel(null)} play={play}>{zh.cancel}</Button>
        <Button onClick={() => settingsAction({ type: "resetProgress" })} play={play}>{zh.resetConfirm}</Button>
      </div>
    </Modal>}
  </div>
}
