# Mafia: After Dark — Design System & Asset Licenses

## 1. Visual Direction
**Theme:** Cinematic noir social deduction — a secret society gathering after midnight.
**Principles:**
- Editorial layouts with clear visual hierarchy and generous negative space.
- Thin hairline separators (`0.5dp`–`1dp`) and structured list rows instead of repetitive rounded cards.
- Restrained corner radii (`4–6dp` small controls, `6–10dp` buttons, `8–12dp` panels, `12–16dp` modal sheets; circular only for avatars and microphone controls).
- Gold (`#C4A36A`) used strictly as an accent, never as the dominant surface color.
- Hidden faction colors are never leaked in public player lists or target selection.
- Zero emojis as UI icons; `MaterialCommunityIcons` used consistently throughout.

## 2. Color Palette
| Token | Hex | Usage |
|---|---|---|
| `obsidian` | `#0D0E11` | Primary background |
| `midnight` | `#14151A` | Primary surface / sheets |
| `graphite` | `#202127` | Elevated surface |
| `antiqueGold` | `#C4A36A` | Primary brand accent & primary CTA |
| `champagne` | `#DCC7A0` | Refined highlights |
| `ivory` | `#E8E2D7` | Primary text |
| `ash` | `#99989D` | Tertiary / muted text |
| `deepWine` | `#54252D` | Mafia faction identity & restrained destructive actions |
| `steelBlue` | `#536779` | Town faction identity & night atmosphere |
| `mutedBronze` | `#8D7757` | Neutral faction identity |

## 3. Typography (Locally Bundled)
- **Display & Headings:** `CormorantGaramond-Regular.ttf`
- **UI, Body & Controls:** `Inter-Regular.ttf` (with `tabular-nums` for countdowns and room codes)
- **Hindi (Devanagari):** `NotoSansDevanagari-Regular.ttf`
- **Gujarati:** `NotoSansGujarati-Regular.ttf`

## 4. Spacing & Motion Tokens
- **Baseline Grid:** `4dp` (`4, 8, 12, 16, 20, 24, 32, 40, 48dp`), `20–24dp` horizontal screen padding.
- **Motion:** Reanimated UI-thread transitions (`80–140ms` button press, `180–280ms` dropdowns, `220–350ms` screen transitions, `400–800ms` phase transitions, `700–1200ms` role reveal), respecting `reducedMotion`.

## 5. Original Artwork
- `apps/mobile/src/artwork/RolePortraits.tsx`: Original chiaroscuro SVG portraits for all 11 roles (`citizen`, `police`, `doctor`, `mayor`, `vigilante`, `spy`, `mafia`, `jester`, `assassin`, `survivor`, `executioner`).
- `apps/mobile/src/artwork/AvatarPortraits.tsx`: Original vintage-noir character bust illustrations for all 13 local avatar IDs (`phantom`, `stranger`, `guardian`, `monarch`, `judge`, `watcher`, `marksman`, `keeper`, `ace`, `duelist`, `reaper`, `champion`, `detective`).
- `apps/mobile/src/artwork/AtmosphericScenes.tsx`: Original noir vector scenes (`city-skyline`, `gathering-table`, `night`, `morning`, `town-victory`, `mafia-victory`, `assassin-victory`, `draw`).

## 6. Third-Party Licenses
- **Cormorant Garamond, Inter, Noto Sans Devanagari, Noto Sans Gujarati:** SIL Open Font License 1.1 (OFL-1.1), bundled locally in `apps/mobile/android/app/src/main/assets/fonts/`.
- **React Native, Reanimated, Gesture Handler, Safe Area Context, Screens, SVG, Skia, MMKV, WebRTC, QRCode SVG, Lucide React Native, Community Slider, Socket.IO Client, Zustand, i18next:** MIT / ISC / Apache-2.0 / BSD-3-Clause open-source licenses.
- **Audio Assets:** 21 original synthesized PCM `.wav` files (`music_home`, `ambience_night`, `sfx_*`) bundled locally in `apps/mobile/android/app/src/main/res/raw/` (project-original, royalty-free).
- **Native Audio & TTS:** Built-in Android SDK (`android.media.*`, `android.speech.tts.TextToSpeech`).
