# MAFIA: AFTER DARK
## Complete React Native Game — Master Development and Creative Direction

## 1. Your responsibility

Act as a senior React Native developer, multiplayer game architect, professional mobile game designer, UI/UX specialist, motion designer, sound designer, security engineer and QA engineer.

Design and develop a complete, production-quality mobile multiplayer social deduction game named:

**Mafia: After Dark**

**Tagline: Trust no one. Survive the night.**

This application is intended for friend groups, hostel students, parties, reunions, trips and people who want to play together remotely.

The goal is not to create another basic Mafia game. Create a distinctive, memorable social gaming experience that people genuinely enjoy and want to return to.

The application must feel like it was designed by an experienced professional game design studio.

The visual quality, interaction quality, animations, gameplay accuracy and consistency must be significantly better than typical AI-generated applications.

Do not deliver a prototype, MVP, static design, demonstration or partially functioning application.

Implement the complete product.

---

# PART A — PLATFORM AND ARCHITECTURE

## 2. Non-negotiable platform requirements

Build a genuine standalone **React Native mobile application using TypeScript**.

Primary platform: Android.

Maintain iOS compatibility wherever practical.

The application must be installable on physical Android devices and suitable for Google Play Store distribution.

Strictly prohibited:

- React + Vite website.
- Browser-based gameplay.
- PWA implementation.
- WebView wrapper.
- React Native Web as a substitute for native mobile development.
- Capacitor or Cordova.
- HTML/CSS-based mobile screens.
- Converting a website into an APK.

Use React Native CLI or an appropriate Expo development-build architecture with full native module support.

Do not depend on Expo Go.

Choose stable and mutually compatible dependency versions after checking the official compatibility requirements.

You are free to select any appropriate native libraries that improve design quality, performance, reliability and user interaction.

---

## 3. Recommended technical architecture

Use the following technology stack where appropriate:

| Requirement | Preferred technology |
|---|---|
| Mobile framework | React Native |
| Language | TypeScript |
| Navigation | React Navigation |
| Animations | React Native Reanimated |
| Gestures | React Native Gesture Handler |
| Advanced visual effects | React Native Skia |
| Character animations | Rive or Lottie where suitable |
| SVG artwork | react-native-svg |
| Icons | React Native Vector Icons |
| State management | Zustand |
| Bottom sheets | Compatible native bottom sheet library |
| Multiplayer | Socket.IO |
| Backend | Node.js + TypeScript |
| Voice chat | Native WebRTC |
| Local storage | MMKV or AsyncStorage |
| Secure storage | Android Keystore / iOS Keychain-backed storage |
| Localization | i18next |
| Audio | Appropriate native audio libraries |
| Moderator | Native TTS or bundled narration |
| Haptic feedback | Native haptic feedback |
| Testing | Jest, Vitest, React Native Testing Library |

Select alternatives when they demonstrably improve the result.

Do not install unnecessary libraries merely to make the technology stack look advanced.

Use a modular architecture:

```text
Mafia-After-Dark/
  apps/
    mobile/
      android/
      ios/
      src/
        components/
        screens/
        navigation/
        theme/
        animations/
        artwork/
        audio/
        voice/
        services/
        hooks/
        store/
        storage/
        localization/
        utilities/
    server/
  packages/
    shared/
    game-engine/
  assets/
    characters/
    illustrations/
    textures/
    fonts/
    audio/
    icons/
  tests/
  docs/
  .github/
    workflows/
```

Keep the game engine independent of the React Native interface.

Make the server the authoritative source for all multiplayer game state.

---

## 4. Data storage and infrastructure

Do not use an external persistent database.

Do not introduce Firebase, MongoDB, Supabase, PostgreSQL or similar services.

Do not require registration, email addresses, passwords or phone numbers.

Persist the following locally on each player's device:

- Profile.
- Nickname.
- Avatar.
- Achievements.
- Personal statistics.
- Match history.
- Character mastery.
- Unlocked cosmetics.
- Language.
- Audio preferences.
- Favorite configurations.
- Tutorial completion.

Store session recovery credentials securely.

Use server RAM for active rooms, roles, actions, votes, timers, temporary messages and game state.

Prioritize genuinely free hosting for the backend.

Do not purchase services or activate paid resources without authorization.

Document the unavoidable limitation that server restarts destroy active rooms when using an exclusively in-memory architecture.

---

# PART B — CREATIVE DIRECTION AND VISUAL DESIGN

## 5. Establish a distinctive visual identity

The application must have a professionally art-directed cinematic noir theme.

Do not merely apply a dark background and gold buttons to a generic mobile application template.

The design should evoke:

- A mysterious city after midnight.
- Underground meetings.
- Secret identities.
- Vintage detective investigations.
- Suspense.
- Strategic deception.
- Sophisticated criminal drama.
- Classic noir cinema with contemporary mobile usability.

The application should feel elegant, atmospheric and mature without becoming visually overwhelming.

Take inspiration from the presentation quality of premium narrative games, cinematic strategy games, mystery games and professionally designed entertainment applications.

Do not directly copy another game's artwork, interface or branding.

Create a recognizable original identity for Mafia: After Dark.

The game theme must influence every screen, not only the home page.

---

## 6. Strict anti-AI-generated design requirements

This is one of the most important requirements.

The final application must not look like a generic AI-generated UI.

Avoid the following design patterns:

- Excessive pill-shaped buttons.
- Pill-shaped tabs.
- Unnecessary chips and badges.
- Capsule-shaped dropdowns.
- Repetitive floating cards.
- Excessive rounded rectangles.
- Large empty cards containing little information.
- Every section enclosed within a card.
- Generic red and green success/failure buttons.
- Excessive gradients.
- Purple-blue AI-style gradients.
- Excessive glassmorphism.
- Oversized generic headings.
- Random decorative icons.
- Dashboard-style home screens.
- Repetitive three-column statistics layouts.
- Unnecessary labels such as Premium, Smart or AI-Powered.
- Excessive shadows and glowing outlines.
- Generic celebration confetti.
- Randomly animated decorative elements.
- Excessive uppercase labels.
- Identical layouts on every screen.
- Emojis anywhere in the application-generated interface.

Do not use these common generic patterns simply because component libraries provide them by default.

Create intentional layouts with proper alignment, typography, visual rhythm and hierarchy.

Use a combination of:

- Editorial typography.
- Structured lists.
- Fine separators.
- Purposeful asymmetry.
- Framed illustrations.
- Full-width compositions.
- Layered backgrounds.
- Carefully placed ornaments.
- Restrained metallic details.
- Custom interactive controls.
- Cinematic scene composition.

Every screen should have a specific design purpose.

Do not sacrifice usability to make a screen visually unconventional.

---

## 7. Color system

Use the following foundation and refine individual shades when required to achieve excellent contrast and visual balance.

| Color | Hex | Purpose |
|---|---|---|
| Obsidian | `#0D0E11` | Deep background |
| Midnight | `#14151A` | Primary surface |
| Graphite | `#202127` | Elevated surfaces |
| Antique Gold | `#C4A36A` | Primary brand accent |
| Champagne | `#DCC7A0` | Refined highlights |
| Ivory | `#E8E2D7` | Primary text |
| Ash | `#99989D` | Secondary text |
| Deep Wine | `#54252D` | Mafia visual identity |
| Steel Blue | `#536779` | Town visual identity |
| Muted Bronze | `#8D7757` | Neutral visual identity |

Use subtle warm and cool variations depending on the current game phase.

### Button and feedback colors

Do not use generic bright green buttons for successful actions or bright red buttons for failed actions.

Instead:

- Primary actions: antique gold with appropriate contrasting text.
- Secondary actions: dark neutral surfaces or understated outlines.
- Confirmed actions: check icon, typography and subtle gold feedback.
- Errors: readable muted warning accents and explanatory messages.
- Destructive actions: restrained deep wine accents with clear labels.
- Selected items: refined borders, contrast changes and contextual indicators.
- Disabled items: clear muted styling that remains understandable.

Victory and defeat must have their own cinematic presentation instead of generic green and red screens.

Do not eliminate meaningful status colors completely. Use them sparingly when necessary for accessibility, connection warnings or important gameplay information.

Never communicate meaning using color alone.

---

## 8. Typography and visual hierarchy

Create a sophisticated typography system.

Use an elegant, cinematic display typeface for selected headings and branding.

Potential directions:

- Cormorant Garamond.
- Cinzel.
- Playfair Display.
- Other suitable licensed editorial serif fonts.

Use a highly readable sans-serif typeface for gameplay, settings, buttons and descriptions.

Potential directions:

- Inter.
- Manrope.
- DM Sans.
- Other suitable professional fonts.

Use appropriate Hindi and Gujarati typefaces, such as compatible Noto font families.

Do not use decorative serif fonts for every line of text.

Define consistent typography tokens for:

- Brand title.
- Screen title.
- Cinematic announcement.
- Section heading.
- Body.
- Secondary information.
- Button text.
- Numeric information.
- Countdown timers.
- Role descriptions.

Maintain appropriate font weights, line heights and letter spacing.

Use tabular numerals for timers and statistics where supported.

Avoid unnecessarily large typography that wastes screen space.

Support device text scaling and all three supported languages.

---

## 9. Component design system

Build a centralized reusable design system instead of independently styling every screen.

Create consistent primitives for:

- Primary button.
- Secondary button.
- Text action.
- Icon button.
- Screen header.
- Back button.
- Input field.
- Dropdown.
- Bottom sheet.
- Dialog.
- Role selector.
- Quantity selector.
- Radio selection.
- Checkbox.
- Toggle.
- Slider.
- List row.
- Section divider.
- Player row.
- Player avatar.
- Character card.
- Countdown.
- Notification banner.
- Connection indicator.
- Loading state.
- Empty state.
- Error state.
- Microphone control.
- Game phase indicator.

Use restrained corner radii.

Suggested design direction:

- Small controls: 4–8 dp corner radius.
- Main buttons: approximately 8–12 dp.
- Panels: approximately 10–16 dp where appropriate.
- Circular shapes: avatars, microphone controls and genuinely circular interactions.

These are design guides, not rigid values.

Avoid fully rounded capsule shapes for ordinary controls.

Use standardized heights, spacing, icon alignment and touch targets.

All components must look like they belong to the same game.

---

## 10. Theme-matched dropdowns, menus and bottom sheets

Do not use generic browser-style selectors or default-looking dropdowns that break the noir theme.

Develop custom, accessible native selection components.

Apply them to:

- Game mode.
- Language.
- Player capacity.
- Night duration.
- Discussion duration.
- Voting duration.
- Spectator permissions.
- Role reveal settings.
- Voice settings.
- Advanced rules.

Dropdown design:

- Structured rectangular selection field.
- Clear label.
- Selected value.
- Appropriate vector chevron.
- Refined dark surface.
- Thin, understated border.
- Smooth opening and closing transition.
- Animated chevron rotation.
- Proper selected option indicator.
- Clear pressed state.
- Consistent typography.

Use anchored menus for short selections.

Use beautifully designed bottom sheets for longer option lists or mobile interactions where appropriate.

Bottom sheets should include:

- A subtle drag handle.
- Proper heading.
- Readable options.
- Descriptions only when necessary.
- Smooth gesture-controlled opening and dismissal.
- Natural spring animation.
- Correct safe-area handling.
- Accessible focus behavior.

Avoid pill-shaped options inside dropdowns.

Do not turn every selection into a bottom sheet when a simpler interaction is more appropriate.

---

## 11. Iconography

Strictly do not use emojis for interface elements.

Use React Native Vector Icons as the primary icon system.

Select appropriate icons from compatible families, including:

- MaterialCommunityIcons.
- Ionicons.
- Feather.
- FontAwesome.
- Other suitable vector icon families.

When an appropriate thematic icon is unavailable, use licensed custom SVG artwork or another compatible vector library.

Create a consistent icon mapping system.

Use meaningful icons for:

- Mafia.
- Police.
- Doctor.
- Citizen.
- Voting.
- Investigation.
- Protection.
- Night.
- Morning.
- Voice communication.
- Spectators.
- Rooms.
- Invitations.
- Achievements.
- Settings.
- Connection states.

Do not mix unrelated icon styles without purpose.

Use themed illustrations for character identity rather than relying exclusively on ordinary interface icons.

Ensure icon-only buttons have accessible labels.

---

# PART C — SCREEN DESIGN AND EXPERIENCE

## 12. Splash screen and onboarding

Create a short, memorable brand introduction.

Visual direction:

- Obsidian background.
- Subtle atmospheric lighting.
- Original Mafia: After Dark wordmark.
- Restrained metallic gold treatment.
- Cinematic logo reveal.
- Brief atmospheric audio when appropriate.

Do not force users to watch a lengthy splash animation on every launch.

Onboarding must be minimal:

- Enter nickname.
- Choose avatar.
- Select language if necessary.
- Continue.

Do not create a long generic onboarding carousel.

Teach advanced functionality contextually.

Returning players should reach the home screen immediately or resume their active match.

---

## 13. Home screen

The home screen must feel like the entrance to a mysterious game world.

Create an immersive composition featuring an original cinematic noir city illustration.

Possible elements:

- Rainy streets.
- Silhouetted buildings.
- Dim streetlights.
- Window lighting.
- Slow-moving fog.
- Subtle foreground and background depth.
- Gentle parallax.

Avoid turning the home page into a dashboard full of cards.

Establish clear hierarchy:

1. Mafia: After Dark identity.
2. Create Room.
3. Join Room.
4. Resume Match when applicable.
5. Secondary navigation.

Present player identity elegantly.

Do not overcrowd the home screen with statistics.

Create a visually distinctive primary action treatment using restrained gold details.

Use simple secondary actions for How to Play and character discovery.

Navigation should provide easy access to:

- Home.
- Role Library.
- Profile.
- Settings.

Use a consistent native navigation system without floating pill-shaped navigation bars.

During active matches, hide unnecessary main navigation.

---

## 14. Create Room and Join Room

Create Room must be fast and straightforward.

Allow players to select:

- Game mode.
- Room name where appropriate.
- Player configuration.
- Additional rules.

Provide sensible default settings so new hosts can create a room quickly.

Place advanced settings behind a clearly organized expandable section or separate configuration screen.

Do not overwhelm the user with every setting simultaneously.

Join Room should contain:

- A clearly styled room-code input.
- Paste support.
- QR scanner option.
- Invitation link handling.
- Clear loading and error feedback.

Use appropriate keyboard behavior.

Automatically format room codes without disrupting input.

Provide meaningful messages for invalid, expired, locked or full rooms.

---

## 15. Multiplayer lobby

The lobby is one of the most important screens.

It must feel like a gathering of players before a secret meeting.

Design a refined composition containing:

- Room identity.
- Room code.
- Copy and share actions.
- Player count.
- Player list.
- Readiness.
- Host identity.
- Microphone state.
- Speaking indicators.
- Game configuration summary.
- Start Game action.

Use a clearly organized player list rather than wrapping every participant inside a large generic card.

Display player avatars using consistent original artwork.

Show host status with a small relevant vector icon or understated label.

Do not use excessive status pills.

Show readiness through understandable text, checkmarks and subtle styling.

Animate players entering and leaving naturally.

Provide the host with access to room settings and player management.

Keep the microphone button easily accessible.

Automatically connect voice communication when a player enters the room.

The lobby should feel alive, even while players wait for friends.

---

## 16. Game mode selection

Implement six game modes:

- Classic Mafia.
- Quick Match.
- Mystery Mode.
- Advanced Mode.
- Chaos Mode.
- Custom Mode.

Give every mode a distinctive visual identity within the same design system.

Use atmospheric illustrations or editorial compositions that explain the nature of each mode.

Avoid six identical boxes with different icons.

Clearly show:

- Mode name.
- Short description.
- Complexity.
- Typical gameplay characteristics.

Use a theme-matched selection indicator rather than a green selected badge.

Allow users to understand each mode without reading long instructions.

---

## 17. Role library and role configuration

Create an attractive character library with cohesive original noir character portraits.

The library should feel like a confidential collection of character dossiers.

Each character should have:

- Original portrait.
- Role name.
- Faction.
- Objective.
- Ability.
- Restrictions.
- Difficulty where useful.

All character illustrations must share consistent:

- Art style.
- Lighting.
- Composition.
- Texture.
- Color grading.
- Level of detail.

For role configuration, prioritize efficient interaction rather than excessive artwork.

Provide:

- Role selection.
- Increment and decrement controls.
- Automatic distribution.
- Manual distribution.
- Hybrid distribution.
- Assigned role count.
- Remaining player positions.
- Faction composition.
- Compatibility feedback.

Use refined rectangular quantity controls.

Do not use brightly colored green/red validation panels.

Use clear explanations, icons and understated warning treatments.

When changing role counts, animate the numerical updates and faction composition naturally.

Keep the Start Game action disabled when the configuration is invalid, with an understandable explanation.

---

## 18. Private role reveal

Create a premium cinematic reveal sequence.

Suggested sequence:

1. The scene gradually darkens.
2. A concealed character card enters.
3. The player reveals the card through an intuitive tap or gesture.
4. The character portrait emerges through cinematic lighting.
5. The role name appears with elegant typography.
6. Faction, objective and ability are revealed.
7. The player confirms understanding.

Use native card-flip or carefully designed reveal animations.

Use subtle haptic feedback and a thematic sound effect.

Different factions may have different lighting and atmospheric accents.

Do not use generic spinning cards or excessive glowing effects.

Make the animation memorable while keeping the role information immediately understandable.

Allow the reveal sequence to be skipped.

Allow players to revisit their role information privately.

---

## 19. Unified gameplay interface

Create one cohesive gameplay experience that adapts to the current phase.

The main gameplay interface should provide:

- Current phase.
- Round number.
- Synchronized timer.
- Current objective.
- Private role access.
- Player list.
- Available actions.
- Microphone control.
- Communication access.
- Connection status.

Avoid navigating between many unrelated screens for each gameplay action.

Use animated scene transitions while maintaining familiar control locations.

Preserve orientation and interaction consistency.

Never expose hidden information during transitions or loading states.

### Night phase

Create a quiet, suspenseful visual environment.

Use:

- Deep midnight surfaces.
- Restrained cool lighting.
- Subtle moving shadows.
- Atmospheric sound.
- Focused role-specific instructions.

Show valid targets clearly.

Animate target selection with subtle border changes, haptic feedback and visual emphasis.

Do not use excessive colored selection boxes.

### Morning phase

Transition smoothly from darkness into warm early-morning lighting.

Present important events through a cinematic announcement sequence.

Use clean typography and relevant illustrations.

Do not display generic notification cards stacked across the screen.

### Discussion phase

Prioritize player visibility and communication.

Display speaking indicators clearly.

Keep the interface calm and readable.

Do not allow ambient effects to distract from conversation.

### Voting phase

Create a focused, serious voting experience.

Clearly identify available candidates.

Provide:

- Candidate selection.
- Confirmation.
- Abstention.
- Timer.
- Relevant voting status.

Animate selection, confirmation and result presentation.

Do not use large generic green confirmation buttons or red elimination buttons.

### Revoting

Clearly explain why a second vote is occurring.

Show only eligible tied candidates.

Retain the established voting design rather than introducing a completely unrelated screen.

### Elimination

Use a restrained dramatic character transition.

Present the elimination result clearly.

Respect configured role-reveal permissions.

Avoid graphic violence and generic red failure screens.

---

## 20. Spectator experience

Eliminated players should remain engaged.

Provide a polished spectator interface that includes:

- Current game phase.
- Remaining participants.
- Public game events.
- Spectator chat or voice when permitted.
- Additional information according to host settings.

Make it obvious that the player is spectating.

Do not use intrusive overlays or repeated reminders that they have lost.

Ensure unauthorized information is never sent to limited spectators.

---

## 21. Results and cinematic ending

The results screen must be one of the most memorable parts of the application.

Create different visual compositions for:

- Town victory.
- Mafia victory.
- Assassin victory.
- Draw.
- Personal neutral achievements.

Avoid:

- Generic green victory screen.
- Generic red defeat screen.
- Trophy emoji.
- Repetitive confetti animation.
- Ordinary dashboard statistics presentation.

Instead, use:

- Faction-specific atmospheric lighting.
- Cinematic typography.
- Original character artwork.
- A carefully composed final scene.
- Smooth character identity reveals.
- Elegant match awards.
- Relevant music.
- Subtle motion.

Provide:

- Winning faction.
- Personal result.
- Full role reveal.
- Match timeline.
- Achievements.
- Secret mission results.
- Important actions.
- Play Again.

Make rematching a prominent, effortless action.

Encourage the group to play another round naturally.

---

## 22. Profile, achievements and settings

Design the profile as a personal character dossier.

Include:

- Avatar.
- Nickname.
- Current title.
- Matches played.
- Wins and losses.
- Role mastery.
- Achievements.
- Match history.
- Unlocked cosmetics.

Avoid turning the profile into a generic business analytics dashboard.

Use meaningful statistics and refined visualizations only where they improve understanding.

Settings must be simple, consistent and well organized.

Include:

- Language.
- Music volume.
- Sound effects volume.
- Moderator volume.
- Voice playback volume.
- Microphone settings.
- Haptics.
- Animation intensity.
- Reduced motion.
- Profile management.
- Local data export/import.
- Help and game rules.

Use themed sliders, toggles, dropdowns and section separators.

Do not use default-looking controls that clash with the game's identity.

---

# PART D — ANIMATIONS, INTERACTIONS AND SOUND

## 23. Comprehensive motion design system

Animations are a major part of this application's identity.

Implement rich, polished animations wherever they improve interaction, feedback, atmosphere or storytelling.

Do not simply add the same fade-in animation to every screen.

Create a centralized motion system containing:

- Duration tokens.
- Easing curves.
- Spring configurations.
- Stagger timing.
- Shared transitions.
- Interaction animations.
- Cinematic sequences.
- Reduced-motion alternatives.

Use approximate timing guidelines:

| Interaction | Suggested duration |
|---|---:|
| Button feedback | 80–140 ms |
| Selection feedback | 140–220 ms |
| Toggle transition | 150–220 ms |
| Dropdown transition | 180–280 ms |
| Notification entrance | 200–300 ms |
| Screen transition | 220–350 ms |
| Bottom sheet transition | 250–400 ms |
| Character reveal | 700–1,200 ms |
| Phase transition | 400–800 ms |
| Cinematic results | 1–2 seconds, skippable |

Adjust based on the actual interaction.

Use springs for physical interactions and carefully selected easing for cinematic sequences.

Animations should feel natural, premium and responsive.

### Microinteractions

Animate:

- Button presses.
- Icon changes.
- Checkbox selection.
- Toggle state changes.
- Dropdown expansion.
- Chevron rotation.
- Quantity increments.
- Input focus.
- Copy room code.
- Share actions.
- Player readiness.
- Avatar selection.
- Role selection.
- Tabs.
- Navigation.
- Connection restoration.
- Notifications.
- Achievement unlocks.

### Gameplay animations

Animate:

- Player entry and departure.
- Role reveal.
- Countdown progression.
- Night and morning changes.
- Target selection.
- Action confirmation.
- Voting.
- Revoting.
- Elimination.
- Spectator transition.
- Match completion.
- Character reveals.
- Rematch transitions.

### Atmospheric animations

Where appropriate, implement:

- Slow-moving fog.
- Layered city backgrounds.
- Subtle lighting changes.
- Ambient particles.
- Window light movement.
- Gentle illustration parallax.
- Shadow movement.
- Environmental transitions.

Use React Native Skia, Reanimated or optimized native rendering when beneficial.

Avoid running every atmospheric effect simultaneously.

Ensure animations remain responsive during network activity.

Never delay essential game logic while decorative animations are playing.

---

## 24. Haptic feedback

Use subtle native haptic feedback for:

- Important button presses.
- Selection changes.
- Role reveal.
- Confirming a vote.
- Submitting a night action.
- Copying invitations.
- Achievement completion.
- Important phase changes.

Use different feedback intensities when appropriate.

Do not vibrate the device for every minor animation.

Allow users to disable haptics.

Ensure consistent behavior across compatible Android and iOS devices.

---

## 25. Sound design and atmosphere

Develop a cohesive noir sound identity.

Include:

- Subtle lobby ambience.
- Midnight ambience.
- Morning ambience.
- Character reveal sound.
- Soft interaction sounds.
- Player joining sound.
- Action confirmation.
- Countdown warnings.
- Voting sounds.
- Elimination sound.
- Faction-specific victory music.
- Restrained defeat or draw music.

Use original or properly licensed audio.

Avoid cheap or exaggerated game sound effects.

Sound must complement the sophisticated visual identity.

Automatically reduce background music during voice conversations and moderator narration.

Prevent overlapping duplicate sounds.

Provide independent volume controls.

Handle audio focus, interruptions, device changes and app backgrounding correctly.

---

# PART E — COMPLETE GAMEPLAY FUNCTIONALITY

## 26. Finalized character roles

Implement exactly these eleven starting roles.

### Town faction

| Role | Ability |
|---|---|
| Citizen | Discussion and voting |
| Police | Privately investigates one eligible player each night |
| Doctor | Protects one eligible player each night |
| Mayor | Can publicly reveal identity and gain additional voting power |
| Vigilante | Performs limited independent night attacks |
| Spy | Receives limited private night intelligence |

### Mafia faction

| Role | Ability |
|---|---|
| Mafia | Collectively selects one target each night |

### Neutral faction

| Role | Ability |
|---|---|
| Jester | Wins personally by being eliminated through public voting |
| Assassin | Independent hostile role with its own victory condition |
| Survivor | Attempts to remain alive until the match ends |
| Executioner | Attempts to get an assigned Town target voted out |

Completely exclude:

- Bodyguard.
- Godfather.
- Blackmailer.
- Framer.

Do not include excluded roles in artwork, translations, presets, documentation or game configuration.

Implement every role through a modular role registry.

Define precise abilities, restrictions, valid targets, action priorities, communication permissions and victory conditions.

---

## 27. Default role rules

Use the following game conventions.

Police:

- Investigates one other living player each night.
- Receives Mafia or Not Mafia information privately.
- Cannot investigate eliminated players.

Doctor:

- Protects one living player per night.
- Can protect themselves once per match by default.
- Cannot protect the same target on consecutive nights by default.
- Protection blocks eligible attacks during that night.
- Does not prevent voting elimination.

Mayor:

- Ordinary vote weight before publicly revealing identity.
- Two votes after revealing identity by default.
- Cannot perform actions after elimination.

Vigilante:

- Two attacks per match by default.
- Can skip attacks.
- Loses remaining attack ability after successfully eliminating a Town member by default.

Spy:

- Receives limited intelligence about the number of distinct players targeted by hostile attacks.
- Does not receive attacker identities or exact targets by default.

Mafia:

- One collective attack per night.
- Private Mafia communication at night.
- Internal target voting.
- Internal voting tie results in no attack by default.

Jester:

- Personal victory only through valid public-vote elimination.
- Does not immediately end the entire match.

Assassin:

- Independent nightly attack.
- Default maximum of one Assassin.
- Wins when opposing living factions have been eliminated, subject to compatible neutral roles.

Survivor:

- Two optional self-protection uses by default.
- Personal victory if alive when the match ends.

Executioner:

- Privately assigned a valid Town target.
- Wins personally when that target is voted out.
- Objective fails if the target is eliminated through another mechanism first.

Document all exact rule interactions.

Support configurable variants only when properly validated and tested.

---

## 28. Multiplayer rooms and role distribution

Support private real-time online rooms.

Players must be able to:

- Create a room.
- Join using room code.
- Share invitation links.
- Share or scan QR codes.
- Join friends remotely.
- Play together physically.

Support dynamic player counts.

Do not hardcode the entire game to a small fixed player limit.

Enforce practical configurable capacity limits based on actual infrastructure and voice performance.

Implement three role distribution methods:

1. Automatic.
2. Manual.
3. Hybrid.

The host can choose which roles are included and specify quantities.

If quantities are not specified, calculate suitable allocations based on player count and selected roles.

Never silently remove selected roles or introduce unselected roles.

Prevent invalid configurations and immediate-win starting conditions.

Assign roles privately using secure server-side randomness.

Freeze the configuration when the game starts.

The host must not be able to see or manipulate private roles.

---

## 29. Game state machine

Implement a deterministic server-authoritative game engine.

Required lifecycle:

```text
LOBBY
    ↓
ROLE ASSIGNMENT
    ↓
PRIVATE ROLE REVEAL
    ↓
NIGHT ACTIONS
    ↓
NIGHT RESOLUTION
    ↓
MORNING ANNOUNCEMENT
    ↓
DISCUSSION
    ↓
VOTING
    ↓
REVOTING IF REQUIRED
    ↓
ELIMINATION RESOLUTION
    ↓
WIN EVALUATION
    ↓
NEXT NIGHT OR GAME RESULTS
    ↓
REMATCH
```

Evaluate victory conditions after both night resolution and public elimination.

Use authoritative server deadlines.

Handle duplicate, stale and delayed events correctly.

The client must never independently calculate secret role assignments, final voting results or victory conditions.

Resolve night actions simultaneously using documented deterministic rules.

Handle:

- Multiple attacks.
- Multiple protections.
- Simultaneous eliminations.
- Ability exhaustion.
- Friendly fire.
- Conflicting targets.
- Missed actions.
- Invalid submissions.
- Weighted votes.
- Abstentions.
- Neutral personal victories.
- Stalemates.
- Draws.

Do not allow network arrival order to determine game outcomes.

---

## 30. Voting and winning conditions

Voting rules:

- Eligible living players can vote.
- Mayor voting weight is enforced by the server.
- Abstention is supported.
- Confirmed votes are locked.
- Missed votes count as abstentions.
- Highest valid positive vote total determines elimination.
- Tied candidates enter a revote.
- A second tie results in no elimination.
- No positive votes results in no elimination.

Winning conditions:

- Town wins when all Mafia and hostile independent threats are eliminated, with Town remaining.
- Classic Mafia wins when living Mafia equal or outnumber all remaining non-Mafia players.
- Advanced Mafia wins under the documented effective-voting-power convention when no hostile independent threat remains.
- Assassin wins when opposing factions are eliminated and only compatible neutral players may remain.
- Jester, Survivor and Executioner can achieve personal victories alongside primary faction outcomes.

Handle simultaneous elimination and neutral-only outcomes correctly.

Use a configurable maximum round count and appropriate draw detection.

Do not create infinite matches.

---

## 31. Automatic moderator

The game must operate without a human moderator.

The automatic moderator manages:

- Role distribution.
- Night and day phases.
- Timers.
- Instructions.
- Action resolution.
- Announcements.
- Voting.
- Elimination.
- Winning conditions.

Support:

- English.
- Hindi.
- Gujarati.

Use native speech synthesis or appropriately licensed bundled narration.

Do not require paid AI services.

Public announcements must not reveal secret roles or unauthorized information.

Every spoken announcement must have a readable text equivalent.

Audio must never block gameplay.

---

# PART F — VOICE AND SOCIAL COMMUNICATION

## 32. Native room voice chat

Voice chat is mandatory.

When a player successfully creates or joins a room, automatically connect them to the authorized voice channel.

Do not require a separate Join Voice button.

Use genuine native WebRTC.

Respect microphone permissions and user consent.

Default to muted on first use.

Provide exactly one primary microphone mute/unmute control.

The microphone control must:

- Remain easily accessible.
- Use suitable vector microphone icons.
- Provide instant visual feedback.
- Preserve the user's mute preference.
- Animate state changes smoothly.
- Clearly indicate unavailable or restricted communication.

Use restrained visual speaking indicators around player avatars.

Do not use giant green rings or generic status badges.

Automatically manage voice permissions:

| Phase | Voice permissions |
|---|---|
| Lobby | Public room voice |
| Role reveal | Restricted |
| Night | Private Mafia voice |
| Morning | Moderator priority |
| Discussion | Living-player public voice |
| Voting | According to configuration |
| Spectator | Separate authorized channel |
| Results | Public room voice |

Never expose Mafia membership through public speaking indicators or signaling metadata.

Handle native permissions, echo cancellation, noise suppression, Bluetooth, headphones, speaker routing, audio focus and interruptions.

Use authenticated signaling.

Evaluate SFU-based infrastructure for larger rooms and stronger media isolation.

If using peer-to-peer mesh, enforce a tested safe capacity and document its security and scalability limitations.

Support STUN/TURN as appropriate.

Do not claim fully enforced private voice isolation when the chosen architecture cannot guarantee it.

If voice fails, preserve text communication and gameplay.

Never record conversations.

---

## 33. Text chat

Implement:

- Public lobby chat.
- Public discussion chat.
- Private Mafia chat.
- Spectator chat.
- System announcements.

Design chat to match the noir interface.

Do not create a generic messaging application inside the game.

Use readable text, clear sender information, subtle timestamps and proper message grouping.

Enforce channel permissions on the server.

Prevent unauthorized messages, flooding, oversized payloads and impersonated system messages.

Handle the native keyboard correctly.

---

# PART G — REPLAYABILITY AND RELIABILITY

## 34. Random events and secret missions

Implement optional random events such as:

- City Blackout.
- Emergency Trial.
- Anonymous Tip.
- Double Investigation.
- Silent Night.

Every event must have explicit, deterministic rules.

Do not generate fabricated clues or arbitrary outcomes.

Implement optional secret missions that complement the player's primary objective.

Missions must never force players to sabotage their faction.

Reward completion through local achievements, titles or cosmetics.

Never introduce pay-to-win advantages.

---

## 35. Make players genuinely want to return

Build replayability through enjoyable gameplay and memorable social interactions.

Include:

- Six game modes.
- Eleven playable roles.
- Custom role combinations.
- Optional random events.
- Secret missions.
- Character mastery.
- Achievements.
- Unlockable avatars.
- Profile customization.
- Favorite configurations.
- Match history.
- Personal statistics.
- Meaningful awards.
- Shareable match summaries.
- One-tap rematches.

Use meaningful post-match recognition such as:

- Most Accurate Voter.
- Master Detective.
- Successful Protector.
- Silent Strategist.
- Midnight Survivor.
- Mission Accomplished.

Base awards on actual game data.

Do not fabricate achievements or statistics.

Make rematches extremely convenient.

Do not use artificial scarcity, manipulative notifications, forced login streaks or addictive gambling mechanics.

The application's appeal should come from its atmosphere, social interaction, quality and unpredictability.

---

## 36. Spectator and role-reveal permissions

Allow the host to configure spectator information.

Support:

- Limited spectators.
- Full-information spectators.
- Separate spectator communication.
- Configurable role revelation after elimination.

Default to limited spectator information.

Eliminated players cannot perform living-player actions.

Late joiners may enter as spectators when permitted.

Do not send hidden information to unauthorized clients and simply hide it visually.

---

## 37. Reconnection and mobile lifecycle

Reconnection must work reliably.

Handle:

- Network loss.
- App backgrounding.
- Screen locking.
- App force-close and reopen.
- Wi-Fi to mobile-data switching.
- Socket reconnection.
- Duplicate sessions.
- Host disconnection.

Use secure session recovery credentials.

Restore:

- Original player identity.
- Original role.
- Current phase.
- Alive or eliminated status.
- Remaining time.
- Submitted actions.
- Submitted votes.
- Communication permissions.

Do not create duplicate players.

Do not restart expired turns.

Do not assign new roles when reconnecting.

Use authoritative state snapshots.

Automatically migrate host privileges if required.

If the server loses the room, explain the problem clearly instead of showing infinite loading.

---

# PART H — PERFORMANCE, ACCESSIBILITY AND SECURITY

## 38. Performance requirements

Make the application smooth, responsive and efficient.

Target 60 FPS animations on capable devices.

Use native/UI-thread animations wherever practical.

Optimize:

- List rendering.
- Component rerenders.
- Network payloads.
- Character artwork.
- Image sizes.
- Audio assets.
- Font loading.
- Socket listeners.
- Timers.
- WebRTC resources.
- Background effects.
- Memory usage.
- Startup time.
- Battery consumption.

Pause expensive atmospheric animations when screens are not visible.

Use adaptive visual quality where appropriate.

Do not remove essential animations simply to compensate for poorly optimized architecture.

Do not introduce unnecessary animation delays.

Measure actual performance where tooling permits.

---

## 39. Accessibility and usability

Support:

- Readable text contrast.
- Accessible labels.
- Screen reader support.
- Large touch targets.
- Device font scaling.
- Reduced motion.
- Adjustable sound.
- Haptic preferences.
- Color-independent status indicators.
- Native safe areas.
- Different screen sizes.
- Keyboard-aware layouts.
- Correct Android back-button behavior.

Every player should understand what to do without needing external instructions.

Do not prioritize visual complexity over gameplay clarity.

---

## 40. Security and anti-cheating

Treat every client as untrusted.

The server must validate:

- Room membership.
- Session credentials.
- Player identity.
- Phase permissions.
- Valid targets.
- Ability usage.
- Votes.
- Host privileges.
- Communication access.
- Match identifiers.
- State revisions.

Implement secure random identifiers, rate limiting, payload validation and appropriate production transport security.

Never expose complete secret game state to unauthorized players.

Prevent duplicate requests and race conditions.

Use separate authorized state projections for public, private, Mafia, spectator and post-game information.

Do not store sensitive credentials in plain local preferences.

Do not commit secrets, signing credentials or authentication tokens.

---

# PART I — DESIGN REVIEW AND DEVELOPMENT EXECUTION

## 41. Mandatory visual quality review

Do not consider a screen complete simply because it renders without errors.

Review every screen using this checklist:

- Does it visibly belong to Mafia: After Dark?
- Does it look professionally art-directed?
- Does it avoid generic AI-generated styling?
- Are the typography and spacing consistent?
- Is the primary action obvious?
- Are buttons and selectors appropriately sized?
- Are unnecessary pills and badges absent?
- Are icons meaningful?
- Are dropdowns consistent with the theme?
- Are animations purposeful?
- Is the screen comfortable to use?
- Is important information immediately readable?
- Does it work with Hindi and Gujarati text?
- Does it remain usable on a small Android screen?
- Are loading and error states equally polished?
- Does it feel consistent with the rest of the application?

If a screen fails these criteria, improve it before moving forward.

Maintain visual consistency without forcing every screen into the same layout.

Create a development-only component gallery or visual reference system where useful.

Use rendered screenshots or other supported inspection tools when available.

Do not launch an emulator solely for visual review.

If physical rendering cannot be verified, clearly identify that limitation and provide design references and a physical-device review checklist.

---

## 42. GitHub and independent implementation workflow

Use a separate workspace or dedicated branch for this Claude implementation so it does not overwrite the existing Antigravity implementation.

Repository:

https://github.com/vedlathiya07/Mafia-After-Dark.git

Recommended branch:

`claude-native-edition`

Before modifying files:

- Inspect the workspace.
- Verify the repository remote.
- Verify Git status.
- Preserve existing implementations and commits.
- Do not overwrite Antigravity's branch.
- Do not force-push.
- Do not merge implementations automatically.

If building from scratch for an independent comparison, use an isolated implementation workspace with the same product requirements.

Automatically create meaningful Git commits after validated milestones.

Push the dedicated branch when authorized credentials are available.

Use professional conventional commit messages.

Examples:

- `chore: initialize native mobile architecture`
- `feat: establish cinematic noir design system`
- `feat: implement native animated game experience`
- `feat: implement authoritative multiplayer engine`
- `feat: integrate native room voice communication`
- `feat: implement advanced role interactions`
- `perf: optimize native animations and rendering`
- `test: validate multiplayer game scenarios`
- `build: generate Android release artifacts`

Verify actual Git results.

Do not falsely report successful commits or pushes.

---

## 43. Development order

Complete the project in validated phases.

### Phase 1 — Creative foundation

Establish branding, art direction, theme tokens, typography, components, iconography and motion design.

### Phase 2 — Native application foundation

Configure React Native, Android, navigation, storage, permissions and shared architecture.

### Phase 3 — Multiplayer infrastructure

Implement real rooms, sessions, Socket.IO communication, invitations and host management.

### Phase 4 — Game engine

Implement all roles, modes, phase transitions, action resolution, voting and victory conditions.

### Phase 5 — Complete mobile interface

Implement every required screen and interface state using the established design system.

### Phase 6 — Communication and audio

Implement native WebRTC, text chat, moderator narration, sound design and audio routing.

### Phase 7 — Reliability and replayability

Implement reconnection, spectator permissions, missions, events, achievements and rematches.

### Phase 8 — Cinematic refinement

Polish character artwork, screen transitions, microinteractions, atmospheric effects, haptics and game results.

### Phase 9 — Comprehensive quality assurance

Audit security, game logic, mobile lifecycle, animations, performance, translations and UI consistency.

### Phase 10 — Release preparation

Configure production backend connectivity, generate signed Android artifacts and finalize documentation.

After each phase:

1. Validate the implementation.
2. Fix identified problems.
3. Review design consistency.
4. Run relevant tests.
5. Commit meaningful changes.
6. Push when authorized.
7. Continue implementation.

Do not stop after creating a plan or implementing a few attractive screens.

---

## 44. Automated testing

Implement comprehensive tests covering:

- Every playable role.
- All six game modes.
- Automatic, manual and hybrid distribution.
- Invalid role combinations.
- Night action resolution.
- Simultaneous attacks.
- Multiple protections.
- Weighted voting.
- Revoting.
- Neutral victories.
- Faction victories.
- Draws.
- Room lifecycle.
- Duplicate requests.
- Unauthorized actions.
- Reconnection.
- Host migration.
- Voice permissions.
- Microphone state.
- Native lifecycle.
- Local storage.
- Rematches.
- Localization.
- Navigation and component behavior.

Do not rely entirely on mocked multiplayer interactions.

Test the actual server with multiple independent clients.

Do not claim real-device voice or rendering tests passed unless they were actually performed.

Run lint, type checking, unit tests, integration tests and native release compilation.

---

## 45. Free hosting and release builds

Prepare a real production-compatible backend deployment configuration.

Verify current free-tier hosting capabilities, WebSocket support, sleep behavior and resource restrictions.

The production mobile application must not use localhost, emulator addresses or temporary LAN addresses as its production server endpoint.

Use secure production networking.

Do not activate paid infrastructure.

After completing development, generate:

1. Signed Android release APK.
2. Signed Android release AAB.

Do not use an emulator.

The APK will be manually tested on a physical Android device.

The AAB will be used for potential Google Play Store distribution.

Configure secure release signing.

Do not commit keystores or signing passwords.

Generate a professional original application icon and native splash screen.

Report the exact output paths, application ID, version, artifact sizes and signing verification.

If hosting or signing credentials are unavailable, complete all unaffected work and clearly report the blocker.

---

## 46. Final acceptance requirements

The project is complete only when:

- It is a genuine React Native mobile game.
- It does not require a browser or WebView.
- All eleven roles are implemented.
- Removed roles are completely absent.
- All six game modes function.
- Real online rooms function.
- Automatic moderation functions.
- Custom role distribution functions.
- Voice connects automatically when entering rooms.
- A single consistent microphone button functions.
- Public and private communication permissions are enforced.
- Reconnection and host migration function.
- Spectator permissions function.
- Voting and revoting function.
- Winning conditions are accurate.
- Events and missions are functional.
- Local profiles and achievements are functional.
- English, Hindi and Gujarati are supported.
- The interface uses no application-generated emojis.
- Unnecessary pill-shaped controls are absent.
- Generic red/green success and failure styling is absent.
- Dropdowns and bottom sheets match the theme.
- Every screen has professional visual hierarchy.
- Animations are purposeful and optimized.
- The entire application follows a cohesive noir design system.
- No external persistent database is required.
- No mandatory registration is required.
- No advertisements or monetization are included.
- Android release compilation succeeds.
- APK and AAB artifacts are generated where signing permits.
- Actual test results and remaining limitations are documented.

---

## 47. Final implementation report

When finished, provide:

- Completed functionality.
- Architecture decisions.
- Design system overview.
- Screen inventory.
- Animation and interaction inventory.
- Character artwork approach.
- Voice architecture.
- Multiplayer test results.
- Game engine test results.
- Build verification.
- Measured performance where available.
- Production backend status.
- APK and AAB file paths.
- Git branch and commit hashes.
- Git push status.
- Remaining limitations.
- Physical-device testing checklist.

Do not invent test results, deployment success or completed functionality.

---

# FINAL CREATIVE INSTRUCTION

Do not develop Mafia: After Dark as if it were an ordinary utility application with a dark theme.

Develop it as a premium cinematic mobile game with an original visual identity.

Every interaction should feel intentional.

Every animation should have a purpose.

Every screen should reflect the atmosphere of Mafia.

Every component should belong to the same design language.

Avoid generic AI-generated visual patterns, unnecessary pills, brightly colored success/failure buttons, repetitive cards and inconsistent styling.

Use professional composition, excellent typography, carefully designed artwork, refined native animations, cinematic audio and smooth transitions.

Make the game immediately understandable to beginners while offering strategic depth to experienced players.

Prioritize genuine enjoyment and reliable functionality so groups of friends naturally want to return and play again.

Do not ask unnecessary questions that can be resolved from this specification.

Make appropriate architectural and creative decisions independently, document important trade-offs, and execute the complete implementation.

Begin by establishing the visual identity, native architecture and implementation plan, then proceed through all development phases until the complete application is delivered.