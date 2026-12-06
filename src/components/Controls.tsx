import { useEffect, useRef, type MouseEvent, type ReactNode } from "react"
import { zh } from "../config/zh-CN"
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

export function Modal({ title, onClose, children, play }: {
  title: string
  onClose: () => void
  children: ReactNode
  play: PlaySound
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const titleId = "dialog-title"

  useEffect(() => {
    const element = dialog.current
    element?.showModal()
    return () => element?.close()
  }, [])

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
