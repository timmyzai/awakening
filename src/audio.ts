import type { Music } from "./config/game.config"

const musicFiles = import.meta.glob<string>("./assets/audio/*.mp3", {
  eager: true,
  query: "?url",
  import: "default",
})

const sound = {
  hover: [[740, 0, 0.07, 0.09]],
  click: [[430, 0, 0.10, 0.24], [860, 0.025, 0.13, 0.14]],
  type: [[980, 0, 0.027, 0.028]],
  notify: [[440, 0, 0.28, 0.19], [660, 0.10, 0.38, 0.16]],
  reveal: [[392, 0, 0.42, 0.18], [588, 0.09, 0.53, 0.16], [784, 0.18, 0.58, 0.16]],
  charge: [[52, 0, 1.05, 0.34], [190, 0.22, 0.79, 0.16], [442, 0.48, 0.54, 0.12]],
  portal: [[75, 0, 0.93, 0.39], [285, 0.11, 0.66, 0.15], [426, 0.31, 0.51, 0.12]],
  accept: [[145, 0, 0.46, 0.31], [440, 0.08, 0.48, 0.21], [659, 0.2, 0.57, 0.18]],
  complete: [[262, 0, 0.54, 0.24], [392, 0.08, 0.59, 0.21], [523, 0.17, 0.66, 0.23], [784, 0.27, 0.62, 0.14]],
  shatter: [[138, 0, 0.28, 0.32], [1012, 0.02, 0.18, 0.13], [1462, 0.07, 0.24, 0.11], [1872, 0.12, 0.31, 0.09]],
  advance: [[66, 0, 0.84, 0.33], [294, 0.1, 1.0, 0.24], [440, 0.22, 1.0, 0.21], [587, 0.34, 1.1, 0.18], [880, 0.46, 1.1, 0.15]],
} as const

export type Sound = keyof typeof sound

interface Track {
  source: AudioBufferSourceNode
  gain: GainNode
}

export class GameAudio {
  private context: AudioContext | undefined
  private master: GainNode | undefined
  private track: Track | undefined
  private music: Music = "opening"
  private currentMusic: Music | undefined
  private request = 0
  private enabled = true
  private visible = !document.hidden
  private buffers = new Map<Music, Promise<AudioBuffer>>()
  private voices = new Set<OscillatorNode>()
  private lastType = -1

  activate() {
    try {
      if (!this.context) {
        this.context = new AudioContext()
        this.master = this.context.createGain()
        this.master.gain.value = this.enabled && this.visible ? 0.65 : 0
        const limiter = this.context.createDynamicsCompressor()
        limiter.threshold.value = -16
        limiter.ratio.value = 5
        this.master.connect(limiter).connect(this.context.destination)
      }

      if (this.context.state === "running") {
        this.playMusic()
      } else {
        void this.context.resume().then(() => this.playMusic()).catch(() => {})
      }
    } catch {
      return
    }
  }

  setMusic(music: Music) {
    this.music = music
    this.playMusic()
  }

  setEnabled(enabled: boolean) {
    this.enabled = enabled
    this.updateOutput()
  }

  setVisible(visible: boolean) {
    this.visible = visible
    this.updateOutput()
  }

  private updateOutput() {
    if (!this.context || !this.master) return
    const audible = this.enabled && this.visible
    this.master.gain.setTargetAtTime(audible ? 0.65 : 0, this.context.currentTime, 0.035)
    if (audible) this.playMusic()
  }

  private playMusic() {
    const context = this.context
    const music = this.music
    if (!context || !this.master || !this.enabled || !this.visible || context.state !== "running" || music === this.currentMusic) return

    this.currentMusic = music
    const request = ++this.request
    let buffer = this.buffers.get(music)
    if (!buffer) {
      buffer = fetch(musicFiles[`./assets/audio/${music}.mp3`])
        .then(response => {
          if (!response.ok) throw new Error("Could not load music")
          return response.arrayBuffer()
        })
        .then(raw => context.decodeAudioData(raw))
      this.buffers.set(music, buffer)
    }

    void buffer.then(decoded => {
      if (request !== this.request || !this.master) return

      const start = context.currentTime
      if (this.track) {
        const { gain, source } = this.track
        if (typeof gain.gain.cancelAndHoldAtTime === "function") {
          gain.gain.cancelAndHoldAtTime(start)
        } else {
          const current = gain.gain.value
          gain.gain.cancelScheduledValues(start)
          gain.gain.setValueAtTime(current, start)
        }
        gain.gain.linearRampToValueAtTime(0, start + 0.7)
        source.stop(start + 0.73)
      }

      const gain = context.createGain()
      gain.gain.setValueAtTime(0, start)
      gain.gain.linearRampToValueAtTime(0.38, start + 0.8)
      gain.connect(this.master)
      const source = context.createBufferSource()
      source.buffer = decoded
      source.loop = true
      source.connect(gain)
      source.onended = () => {
        source.disconnect()
        gain.disconnect()
      }
      source.start()
      this.track = { source, gain }
    }).catch(() => {
      this.buffers.delete(music)
      if (request === this.request) this.currentMusic = undefined
    })
  }

  play(cue: Sound, sceneVoice = false) {
    const context = this.context
    const master = this.master
    if (!context || !master || context.state === "closed" || !this.enabled || !this.visible) return
    const now = context.currentTime
    if (cue === "type") {
      if (now - this.lastType < 0.095) return
      this.lastType = now
    }

    for (const [frequency, delay, length, volume] of sound[cue]) {
      const start = now + delay
      const oscillator = context.createOscillator()
      const gain = context.createGain()
      oscillator.type = cue === "shatter" ? "triangle" : "sine"
      oscillator.frequency.setValueAtTime(frequency, start)
      if (cue === "portal" || cue === "charge") {
        oscillator.frequency.exponentialRampToValueAtTime(frequency * (cue === "portal" ? 0.53 : 1.8), start + length)
      }
      gain.gain.setValueAtTime(0.001, start)
      gain.gain.exponentialRampToValueAtTime(volume, start + Math.min(length / 3, 0.07))
      gain.gain.exponentialRampToValueAtTime(0.001, start + length)
      oscillator.connect(gain).connect(master)
      oscillator.onended = () => {
        this.voices.delete(oscillator)
        oscillator.disconnect()
        gain.disconnect()
      }
      if (sceneVoice) this.voices.add(oscillator)
      oscillator.start(start)
      oscillator.stop(start + length)
    }
  }

  stopScene() {
    for (const voice of this.voices) voice.stop()
    this.voices.clear()
  }

  close() {
    this.request++
    this.stopScene()
    void this.context?.close().catch(() => {})
    this.context = undefined
    this.master = undefined
  }
}
