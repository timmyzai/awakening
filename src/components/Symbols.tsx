import { useId } from "react"

const paths = {
  sound: "M3 9v6h4l5 4V5L7 9H3Z M16 9a4 4 0 0 1 0 6 M19 6a8 8 0 0 1 0 12",
  mute: "M3 9v6h4l5 4V5L7 9H3Z M16 9l5 6 M21 9l-5 6",
  settings: "M12 2v3 M12 19v3 M2 12h3 M19 12h3 M5 5l2 2 M17 17l2 2 M19 5l-2 2 M7 17l-2 2 M12 5l7 7-7 7-7-7Z M12 10l2 2-2 2-2-2Z",
  arrow: "M4 12h15 M13 6l6 6-6 6",
  fastForward: "m5 6 6 6-6 6m8-12 6 6-6 6",
  back: "M20 12H5 M11 6l-6 6 6 6",
  lock: "M8 11V8a4 4 0 1 1 8 0v3 M6 11h12v9H6z M12 14v3",
  check: "m5 12 5 5L20 7",
  close: "m6 6 12 12 M18 6 6 18",
  sparkle: "M12 2l2.7 7.3L22 12l-7.3 2.7L12 22l-2.7-7.3L2 12l7.3-2.7Z",
  book: "M3 5h6l3 2 3-2h6v14h-6l-3 2-3-2H3z M12 7v14",
  compass: "M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18Z M16 8l-2.5 5.5L8 16l2.5-5.5L16 8Z",
  sword: "m6 18 4-4 M4 15l5 5 M9 13l8-8 4-2-2 4-8 8z M4 21l2-2",
} as const

type IconName = keyof typeof paths

export function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name]} /></svg>
}

export function Sigil({ className = "", ornate = false }: { className?: string; ornate?: boolean }) {
  const id = useId()
  return (
    <svg viewBox="0 0 180 180" className={`sigil ${className}`} fill="none" aria-hidden="true">
      <defs><linearGradient id={id} x2="1" y2="1"><stop stopColor="currentColor" stopOpacity=".95" /><stop offset="1" stopColor="currentColor" stopOpacity=".23" /></linearGradient></defs>
      <g stroke={`url(#${id})`}>
        {ornate && <>
          <circle cx="90" cy="90" r="83" strokeWidth=".7" strokeDasharray="3 5 1 5" />
          <circle cx="90" cy="90" r="74" strokeWidth=".65" />
          <circle cx="90" cy="90" r="66" strokeWidth=".55" strokeDasharray="28 7" />
          <path d="M90 16l64 111H26L90 16Zm0 148L26 53h128L90 164Z" strokeWidth=".6" opacity=".6" />
        </>}
        <path d="M90 33l55 57-55 57-55-57Z M90 48l41 42-41 42-41-42Z" strokeWidth="1.3" />
        <path d="M90 60l10 20 20 10-20 10-10 20-10-20-20-10 20-10Z" strokeWidth="1.6" />
        <path d="M90 72l6 12 12 6-12 6-6 12-6-12-12-6 12-6Z" fill="currentColor" fillOpacity=".7" strokeWidth=".5" />
        <path d="M90 24v12m0 108v12M24 90h12m108 0h12" strokeWidth="1.6" />
      </g>
    </svg>
  )
}
