import { useState, type FormEvent } from "react"
import { missionConfig, missionIds, type MissionId } from "../config/game.config"
import { zh } from "../config/zh-CN"
import { activeMission, type CustomMission, type Progress } from "../game"
import { Button, Modal, type PlaySound } from "./Controls"
import { Icon, Sigil } from "./Symbols"

const missionIcons = { 1: "book", 2: "compass", 3: "sword" } as const

export function Hub({ progress, open, play }: {
  progress: Progress
  open: (id: MissionId) => void
  play: PlaySound
}) {
  const count = progress.completedMissionIds.length
  const active = activeMission(progress)

  return <section className={`quest-hub ${progress.classUnlocked ? "quest-hub--complete" : ""}`} aria-labelledby="scene-title">
    <header className="hub-heading">
      <p className="eyebrow"><span />{zh.chapter}</p>
      <h1 id="scene-title">{zh.chamber}</h1>
    </header>

    <div className="hub-hud frame">
      <div className="hero-status">
        <Sigil />
        {progress.playerName
          ? <div><strong>{progress.playerName}</strong><span>{progress.classUnlocked ? zh.apprentice : zh.rookie}</span></div>
          : <div><span>{zh.player}</span><strong>{progress.classUnlocked ? zh.apprentice : zh.rookie}</strong></div>}
      </div>
      <div className="hub-progress">
        <div><span>{zh.progress}</span><strong>{count}<small> / 3</small></strong></div>
        <div className="progress-bars" aria-hidden="true">{missionIds.map(id => <i className={id <= count ? "lit" : ""} key={id} />)}</div>
      </div>
    </div>

    <ol className="quest-path">
      {missionIds.map(id => {
        const mission = missionConfig(id)
        const done = progress.completedMissionIds.includes(id)
        const available = id === active
        const locked = !done && !available
        const status = done ? zh.complete : available ? zh.active : zh.locked
        const title = locked ? zh.unknown : mission.title
        const seal = <>
          <div className="node-orbit"><Sigil ornate /><span><Icon name={locked ? "lock" : done ? "check" : missionIcons[id]} size={23} /></span></div>
          <span className="node-number">{mission.number}</span>
          <strong className="node-name">{title}</strong>
          <span className="node-state">{locked ? zh.requires(zh.stepNames[id - 2]) : status}</span>
        </>
        return <li key={id} className={`quest-node ${locked ? "locked" : done ? "done" : "active"}`}>
          {locked ? <div className="node-control" aria-label={`${mission.number}，${zh.locked}，${zh.requires(zh.stepNames[id - 2])}`}>{seal}</div>
            : <button type="button" className="node-control" onPointerEnter={event => {
              if (event.pointerType === "mouse") play("hover")
            }} onClick={() => {
              play("click")
              open(id)
            }}>{seal}</button>}
        </li>
      })}

      <li className={`quest-node reward ${progress.classUnlocked ? "done" : "locked"}`}>
        <div className="node-control">
          <div className="node-orbit"><Sigil ornate /><span><Icon name={progress.classUnlocked ? "sparkle" : "lock"} size={23} /></span></div>
          <span className="node-number">{zh.hiddenIdentity}</span>
          <strong className="node-name">{progress.classUnlocked ? zh.apprenticeTitle : zh.locked}</strong>
          <span className="node-state">{progress.classUnlocked ? zh.nextChapter : zh.requiresAll}</span>
        </div>
      </li>
    </ol>

    {active && <Button className="primary hub-cta" play={play} onClick={() => open(active)}>{count === 0 ? zh.viewMission : zh.continueAdventure}<Icon name="arrow" size={18} /></Button>}
  </section>
}

function MissionBrief({ play }: { play: PlaySound }) {
  const [copyStatus, setCopyStatus] = useState<"copied" | "manual" | null>(null)
  const { brief } = zh
  const template = [brief.templateName, ...brief.fields.map(([title, prompt]) => `${title}：${prompt}`)].join("\n\n")

  async function copyTemplate() {
    try {
      await navigator.clipboard.writeText(template)
      setCopyStatus("copied")
    } catch {
      setCopyStatus("manual")
    }
  }

  return <section className="mission-brief" aria-labelledby="brief-title">
    <h2 id="brief-title">{brief.title}</h2>
    <p>{brief.introduction}</p>
    <dl>{brief.fields.map(([title, prompt]) => <div key={title}><dt>{title}</dt><dd>{prompt}</dd></div>)}</dl>
    <p>{brief.completion}</p>
    <div className="form-footer">
      <Button className="secondary" play={play} onClick={() => { void copyTemplate() }}>{brief.copy}</Button>
      {copyStatus && <span role="status">{copyStatus === "copied" ? brief.copied : brief.copyUnavailable}</span>}
    </div>
    {copyStatus === "manual" && <textarea readOnly rows={6} aria-label={brief.templateName} value={template}
      onFocus={event => event.currentTarget.select()} />}
  </section>
}

export function Mission({ id, progress, back, complete, save, play }: {
  id: MissionId
  progress: Progress
  back: () => void
  complete: () => void
  save: (value: CustomMission) => boolean
  play: PlaySound
}) {
  const mission = missionConfig(id)
  const done = progress.completedMissionIds.includes(id)
  const [confirm, setConfirm] = useState(false)
  const [draft, setDraft] = useState(progress.customMission03)
  const [status, setStatus] = useState("")

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    play("click")
    setStatus(save(draft) ? zh.saved : zh.transientSave)
  }

  function edit(key: keyof CustomMission, value: string) {
    setDraft({ ...draft, [key]: value })
    setStatus("")
  }

  return <section className="mission-scene" aria-labelledby="scene-title">
    <Button className="ghost mission-back" onClick={back} play={play}><Icon name="back" size={17} />{zh.back}</Button>

    <div className="mission-panel frame">
      <header className="mission-heading">
        <div className="mission-title">
          <p className="eyebrow"><span />{mission.number} · {mission.theme}</p>
          <h1 id="scene-title">{mission.title}</h1>
          <p className="wordmark" lang="en" aria-hidden="true">{mission.english}</p>
        </div>
        <div className="mission-seal"><Sigil ornate /><Icon name={done ? "check" : missionIcons[id]} size={34} /></div>
      </header>

      <div className="mentor-quote">
        <span className="quote-gem" aria-hidden="true"><Icon name="sparkle" size={15} /></span>
        <div><strong>{zh.mentor}</strong><p>{mission.mentor}</p></div>
      </div>

      <div className="objectives">
        <h2>{zh.mission}</h2>
        <ol>{mission.objectives.map(objective => <li key={objective}>{objective}</li>)}</ol>
        <p className="mission-note">{mission.note}</p>
      </div>

      {id === 1 && <MissionBrief play={play} />}

      {id === 3 && <form className="custom-mission" onSubmit={submit}>
        <h2>{zh.customTitle}</h2>
        <label>{zh.customName}<input value={draft.name} onChange={event => edit("name", event.currentTarget.value)} /></label>
        <label>{zh.customDescription}<textarea rows={2} value={draft.description} onChange={event => edit("description", event.currentTarget.value)} /></label>
        <label>{zh.customGoal}<textarea rows={2} value={draft.goal} onChange={event => edit("goal", event.currentTarget.value)} /></label>
        <div className="form-footer">
          <button className="button secondary" type="submit">{zh.saveMission}</button>
          <span role="status">{status}</span>
        </div>
      </form>}

      <footer className="mission-footer">
        {done
          ? <span className="done-badge"><Icon name="check" size={17} />{zh.complete}</span>
          : <Button className="primary" onClick={() => setConfirm(true)} play={play}>{zh.completeMission}<Icon name="check" size={17} /></Button>}
      </footer>
    </div>

    {confirm && <Modal title={zh.completeMission} onClose={() => setConfirm(false)} play={play}>
      <p>{mission.question}</p>
      <div className="dialog-actions">
        <Button className="secondary" onClick={() => setConfirm(false)} play={play}>{mission.back}</Button>
        <Button onClick={complete} play={play}>{zh.confirm}</Button>
      </div>
    </Modal>}
  </section>
}
