import { isOpening, missionIds, opening, type MissionId, type Scene } from "./config/game.config"

export interface CustomMission {
  name: string
  description: string
  goal: string
}

export interface Progress {
  version: 1
  playerName: string
  introCompleted: boolean
  questAccepted: boolean
  completedMissionIds: MissionId[]
  missionCompletionTimestamps: Partial<Record<MissionId, number>>
  customMission03: CustomMission
  classUnlocked: boolean
  audioPreference: boolean
  reducedFXPreference: boolean
  autoAdvance: boolean
  playbackSpeed: 1 | 2
}

export interface Game {
  scene: Scene
  visit: number
  progress: Progress
  missionId: MissionId
  replay: boolean
}

export type Action =
  | { type: "start" }
  | { type: "savePlayerName"; name: string }
  | { type: "finishScene"; visit: number }
  | { type: "skip"; visit: number }
  | { type: "acceptQuest" }
  | { type: "openMission"; id: MissionId }
  | { type: "leaveMission" }
  | { type: "completeMission"; id: MissionId; time: number }
  | { type: "saveCustomMission"; value: CustomMission }
  | { type: "toggleAudio" }
  | { type: "toggleEffects" }
  | { type: "toggleAutoAdvance" }
  | { type: "togglePlaybackSpeed" }
  | { type: "replayIntro" }
  | { type: "replayFinal" }
  | { type: "resetProgress" }

const storageKey = "awakening.progress"
const emptyMission: CustomMission = { name: "", description: "", goal: "" }

export const maxNameLength = 16
const nameCharacters = new Intl.Segmenter("zh-CN", { granularity: "grapheme" })

export function playerNameLength(name: string): number {
  return Array.from(nameCharacters.segment(name)).length
}

export function newProgress(): Progress {
  return {
    version: 1,
    playerName: "",
    introCompleted: false,
    questAccepted: false,
    completedMissionIds: [],
    missionCompletionTimestamps: {},
    customMission03: { ...emptyMission },
    classUnlocked: false,
    audioPreference: true,
    reducedFXPreference: false,
    autoAdvance: true,
    playbackSpeed: 1,
  }
}

export function loadProgress(): { progress: Progress; storageAvailable: boolean } {
  let raw: string | null
  const progress = newProgress()
  try {
    raw = localStorage.getItem(storageKey)
  } catch {
    return { progress, storageAvailable: false }
  }

  try {
    const data = JSON.parse(raw ?? "null")
    if (data?.version !== 1) return { progress, storageAvailable: true }

    progress.questAccepted = data.questAccepted === true
    progress.introCompleted = progress.questAccepted || data.introCompleted === true
    progress.audioPreference = data.audioPreference !== false
    progress.reducedFXPreference = data.reducedFXPreference === true
    if (typeof data.playerName === "string" && playerNameLength(data.playerName.trim()) <= maxNameLength) {
      progress.playerName = data.playerName.trim()
    }
    progress.autoAdvance = data.autoAdvance !== false
    progress.playbackSpeed = data.playbackSpeed === 2 ? 2 : 1

    if (progress.questAccepted && Array.isArray(data.completedMissionIds)) {
      for (const id of missionIds) {
        if (!data.completedMissionIds.includes(id)) break
        progress.completedMissionIds.push(id)
        const time = data.missionCompletionTimestamps?.[id]
        if (typeof time === "number" && Number.isFinite(time) && time > 0) {
          progress.missionCompletionTimestamps[id] = time
        }
      }
    }

    progress.classUnlocked = progress.completedMissionIds.length === missionIds.length
    if (progress.completedMissionIds.length >= 2) {
      for (const key of Object.keys(emptyMission) as (keyof CustomMission)[]) {
        const value = data.customMission03?.[key]
        if (typeof value === "string") progress.customMission03[key] = value
      }
    }
  } catch {
    return { progress: newProgress(), storageAvailable: true }
  }
  return { progress, storageAvailable: true }
}

export function saveProgress(progress: Progress): boolean {
  try {
    localStorage.setItem(storageKey, JSON.stringify(progress))
    return true
  } catch {
    return false
  }
}

export function activeMission(progress: Progress): MissionId | undefined {
  return missionIds[progress.completedMissionIds.length]
}

export function resumeGame(progress: Progress): Game {
  return {
    progress,
    scene: progress.questAccepted ? "hub" : progress.introCompleted ? "invitation" : "title",
    visit: 0,
    missionId: activeMission(progress) ?? 3,
    replay: false,
  }
}

function enter(game: Game, scene: Scene, changes: Partial<Game> = {}): Game {
  return { ...game, scene, visit: game.visit + 1, ...changes }
}

function arriveAtInvitation(game: Game): Game {
  if (game.replay && game.progress.questAccepted) return enter(game, "hub", { replay: false })
  return enter(game, "invitation", {
    replay: false,
    progress: { ...game.progress, introCompleted: true },
  })
}

function finishScene(game: Game, skip: boolean): Game {
  const { scene } = game
  if (isOpening(scene)) {
    const next = opening[scene].next
    return skip || next === "invitation" ? arriveAtInvitation(game) : enter(game, next)
  }

  switch (scene) {
    case "acceptance": return enter(game, "hub")
    case "completion":
      return enter(game, game.missionId === 3 ? "advancement" : "hub")
    case "advancement": return enter(game, "apprentice")
    case "apprentice": return enter(game, "hub", { replay: false })
    default: return game
  }
}

export function updateGame(game: Game, action: Action): Game {
  const { scene, progress, missionId } = game
  switch (action.type) {
    case "start":
      return scene === "title" && progress.playerName ? enter(game, "graduation") : game
    case "savePlayerName": {
      const playerName = action.name.trim()
      return playerName && playerNameLength(playerName) <= maxNameLength && playerName !== progress.playerName
        ? { ...game, progress: { ...progress, playerName } }
        : game
    }
    case "finishScene":
    case "skip":
      return action.visit === game.visit ? finishScene(game, action.type === "skip") : game
    case "acceptQuest":
      return scene === "invitation" && !progress.questAccepted
        ? enter(game, "acceptance", { progress: { ...progress, questAccepted: true } })
        : game
    case "openMission":
      return scene === "hub" && action.id <= progress.completedMissionIds.length + 1
        ? enter(game, "mission", { missionId: action.id })
        : game
    case "leaveMission":
      return scene === "mission" ? enter(game, "hub") : game
    case "completeMission": {
      if (scene !== "mission" || missionId !== action.id || action.id !== activeMission(progress)) return game
      const completedMissionIds = [...progress.completedMissionIds, action.id]
      return enter(game, "completion", {
        progress: {
          ...progress,
          completedMissionIds,
          missionCompletionTimestamps: { ...progress.missionCompletionTimestamps, [action.id]: action.time },
          classUnlocked: completedMissionIds.length === missionIds.length,
        },
      })
    }
    case "saveCustomMission":
      return scene === "mission" && missionId === 3
        ? { ...game, progress: { ...progress, customMission03: action.value } }
        : game
    case "toggleAudio":
      return { ...game, progress: { ...progress, audioPreference: !progress.audioPreference } }
    case "toggleEffects":
      return { ...game, progress: { ...progress, reducedFXPreference: !progress.reducedFXPreference } }
    case "toggleAutoAdvance":
      return { ...game, progress: { ...progress, autoAdvance: !progress.autoAdvance } }
    case "togglePlaybackSpeed":
      return { ...game, progress: { ...progress, playbackSpeed: progress.playbackSpeed === 1 ? 2 : 1 } }
    case "replayIntro":
      return scene === "hub" || scene === "invitation" ? enter(game, "graduation", { replay: true }) : game
    case "replayFinal":
      return scene === "hub" && progress.classUnlocked ? enter(game, "advancement", { replay: true }) : game
    case "resetProgress":
      return enter(game, "title", {
        replay: false,
        missionId: 1,
        progress: {
          ...newProgress(),
          playerName: progress.playerName,
          audioPreference: progress.audioPreference,
          reducedFXPreference: progress.reducedFXPreference,
          autoAdvance: progress.autoAdvance,
          playbackSpeed: progress.playbackSpeed,
        },
      })
  }
}
