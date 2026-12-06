import { useEffect, useRef, useState, type FormEvent, type MouseEvent, type ReactNode, type RefObject } from "react"
import { zh } from "../config/zh-CN"
import { maxNameLength, playerNameLength } from "../game"
import { Icon } from "./Symbols"

export type PlaySound = (cue: "hover" | "click") => void

interface ButtonProps {
  children: ReactNode
  onClick: () => void
  play: PlaySound
  className?: string
  disabled?: boolean
}

export function Button({ children, onClick, play, className = "primary", disabled }: ButtonProps) {
  return <button type="button" className={`button ${className}`} disabled={disabled} onPointerEnter={event => {
    if (event.pointerType === "mouse") play("hover")
  }} onClick={() => {
    play("click")
    onClick()
  }}>{children}</button>
}

export function Modal({ title, onClose, children, play, initialFocus }: {
  title: string
  onClose: () => void
  children: ReactNode
  play: PlaySound
  initialFocus?: RefObject<HTMLElement | null>
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const titleId = "dialog-title"

  useEffect(() => {
    const element = dialog.current
    element?.showModal()
    initialFocus?.current?.focus()
    return () => element?.close()
  }, [initialFocus])

  function clickBackdrop(event: MouseEvent<HTMLDialogElement>) {
    if (event.target === event.currentTarget) onClose()
  }

  return <dialog ref={dialog} className="dialog" aria-labelledby={titleId} onClick={clickBackdrop} onCancel={event => {
    event.preventDefault()
    onClose()
  }}>
    <div className="dialog-content frame">
      <button type="button" className="icon-button dialog-close" aria-label={zh.close} onClick={() => {
        play("click")
        onClose()
      }}><Icon name="close" /></button>
      <h2 id={titleId}>{title}</h2>
      {children}
    </div>
  </dialog>
}

export function PlayerNameDialog({ name, starting, onSave, onClose, play }: {
  name: string
  starting: boolean
  onSave: (name: string) => void
  onClose: () => void
  play: PlaySound
}) {
  const [value, setValue] = useState(name)
  const [error, setError] = useState("")
  const input = useRef<HTMLInputElement>(null)
  const hint = error || zh.nameHint

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const trimmed = value.trim()
    const length = playerNameLength(trimmed)
    if (length < 1 || length > maxNameLength) {
      setError(length < 1 ? zh.nameRequired : zh.nameTooLong)
      return
    }
    play("click")
    onSave(trimmed)
  }

  return <Modal title={name ? zh.changeName : zh.registration} onClose={onClose} play={play} initialFocus={input}>
    {starting && <p>{zh.namePrompt}</p>}
    <form className="name-form" onSubmit={submit}>
      <label className="field-label">
        {zh.playerName}
        <input ref={input} value={value} aria-invalid={Boolean(error)} aria-describedby="player-name-hint"
          onChange={event => { setValue(event.currentTarget.value); setError("") }} />
      </label>
      <p id="player-name-hint" role={error ? "alert" : undefined}>{hint}</p>
      <div className="dialog-actions">
        <Button className="secondary" onClick={onClose} play={play}>{zh.cancel}</Button>
        <button className="button primary" type="submit">{starting ? zh.start : zh.saveName}</button>
      </div>
    </form>
  </Modal>
}
