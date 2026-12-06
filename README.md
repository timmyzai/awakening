# PROJECT: AWAKENING · 觉醒计划

A cinematic graduation RPG in Simplified Chinese. Step through the awakening gate, meet the mentor, and complete three real-world mentorship quests. Game progress, custom quest notes, and settings are saved in the current browser.

## Run locally

Use Node.js 24 and npm.

```sh
npm ci
npm run dev
npm run build
npm run preview
```

Enter a hero name to start. Story dialogue advances automatically by default, with controls for manual progression and 2× playback. Click, tap, or use Enter or Space to advance manually. The first mission includes a copyable one-page requirements brief to share with the mentor. Change the hero name, audio, effects, and playback preferences in settings.

## Publish on GitHub Pages

Select GitHub Actions in the repository’s Pages settings. The workflow builds on pull requests and publishes the Vite build from the `main` branch. All scene and audio assets use relative, build-managed URLs.

## Scene artwork and music

The five original scene plates in `src/assets/backgrounds/` were made using the built-in ImageGen tool. Each has a compressed landscape image and a portrait crop for phones.

| Plate | Image prompt direction |
| --- | --- |
| Title | A cyan circular gateway suspended between floating basalt ruins and a midnight galaxy |
| Graduation | A faceless hooded traveler approaching an ivory gateway framed by obsidian arches |
| Mentor | An original cloaked silhouette beside an electric blue portal with floating rune fragments |
| Hub | An ancient circular quest chamber suspended above a starfield |
| Awakening | Golden celestial rings and rising dust around a hooded traveler in an obsidian cathedral |

The five original instrumental loops are stored in `src/assets/audio/`. The sound effects are synthesized in the browser.
