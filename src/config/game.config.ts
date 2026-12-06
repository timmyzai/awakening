import { zh } from "./zh-CN"

export const missionIds = [1, 2, 3] as const
export type MissionId = typeof missionIds[number]

export const sceneMusic = {
  title: "opening",
  graduation: "opening",
  transition: "suspense",
  awakening: "suspense",
  event: "suspense",
  mentor: "system",
  invitation: "system",
  acceptance: "system",
  hub: "hub",
  mission: "hub",
  completion: "hub",
  advancement: "final",
  apprentice: "final",
} as const

export type Scene = keyof typeof sceneMusic
export type Music = typeof sceneMusic[Scene]

export const opening = {
  graduation: { next: "transition", pacing: 17_000, lines: zh.story.graduation },
  transition: { next: "awakening", pacing: 6_000 },
  awakening: { next: "event", pacing: 14_000, lines: zh.story.awakening },
  event: { next: "mentor", pacing: 6_000 },
  mentor: { next: "invitation", pacing: 21_000, lines: zh.story.mentor },
} as const

export type OpeningScene = keyof typeof opening
export const isOpening = (scene: Scene): scene is OpeningScene => Object.hasOwn(opening, scene)

export const missionConfig = (id: MissionId) => ({
  ...zh.missions[id - 1],
  number: zh.stepNames[id - 1],
  order: String(id).padStart(2, "0"),
})

export const timing = {
  accept: 1900,
  missionComplete: 3400,
  nextMission: 1700,
  advancement: 12_500,
}
