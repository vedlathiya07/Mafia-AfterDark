/**
 * Mafia: After Dark - How to Play Screen
 * Full-width mobile editorial rulebook with chapter selector and prev/next navigation.
 */

import React, { useState, useMemo } from 'react';
import { View, TouchableOpacity } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Text, Button, Icon, Dropdown, ScreenContainer, Avatar, IconName } from '../components/primitives';
import { RolePortrait } from '../artwork';
import { Theme } from '../theme';

interface ChapterSection {
  id: string;
  title: string;
  icon: IconName;
  summary: string;
  content: string;
}

const CHAPTERS: ChapterSection[] = [
  {
    id: 'basics',
    title: 'The Basics',
    icon: 'information',
    summary: 'Core loop, factions, and how a match unfolds',
    content: `
Mafia: After Dark is a social deduction game played in alternating Night and Day phases.

**Objective**
Eliminate the opposing faction through private night strategy, public discussion, deduction, and voting.

**Factions**
• **Town** - Work together to identify and vote out Mafia and hostile threats.
• **Mafia** - Know each other from the start and secretly eliminate Town members each night.
• **Neutral** - Pursue personal victory conditions independent of Town and Mafia.

**Match Flow**
1. **Role Assignment** - Server secretly assigns roles based on room rules.
2. **Role Reveal** - Private reveal of your role, objective, and ability.
3. **Night Phase** - Active roles choose targets in secret.
4. **Morning** - Night casualties and public clues are announced.
5. **Discussion** - Living players debate, accuse, and share claims.
6. **Voting** - Public vote to eliminate a suspect.
7. **Repeat** - Continue until a faction wins or a draw occurs.
    `.trim(),
  },
  {
    id: 'town_roles',
    title: 'Town Roles',
    icon: 'shield',
    summary: 'Citizen, Police, Doctor, Mayor, Vigilante & Spy',
    content: `
**Citizen** - No night ability. Relies on observation, reading votes, and persuasion.

**Police** - Investigates one living player each night and learns privately whether they are Mafia or Not Mafia.

**Doctor** - Protects one living player from night death. Cannot protect the same player two nights in a row. Can self-protect once per match.

**Mayor** - Starts with normal vote weight (1). May publicly reveal identity during the day to permanently gain +1 vote weight (2 total).

**Vigilante** - Carries 2 bullets. May shoot one player at night, but loses remaining bullets if they eliminate a Town member.

**Spy** - Learns the count of distinct players targeted by hostile night actions each night without seeing identities.
    `.trim(),
  },
  {
    id: 'mafia_roles',
    title: 'Mafia Roles',
    icon: 'mask',
    summary: 'Syndicate coordination and nightly eliminations',
    content: `
**Mafia** - Core syndicate member. Mafia players know their teammates from match start and share a private voice channel during Night.

**Nightly Kill**
Each night, Mafia members vote on one target to eliminate. Only one kill resolves per night; an internal tie results in no Mafia kill.
    `.trim(),
  },
  {
    id: 'neutral_roles',
    title: 'Neutral Roles',
    icon: 'target-account',
    summary: 'Jester, Assassin, Survivor & Executioner',
    content: `
**Jester** - Wins personally if voted out during the day. Being killed at night does not count.

**Assassin** - Independent nightly killer. Wins when all Town and Mafia are eliminated.

**Survivor** - Holds 2 bulletproof vests. May wear one at night for immunity and wins personally if alive at match end.

**Executioner** - Assigned a Town target at match start. Wins personally if that target is voted out; fails if the target dies at night first.
    `.trim(),
  },
  {
    id: 'voting',
    title: 'Voting & Revoting',
    icon: 'ballot',
    summary: 'Plurality votes, ties, abstentions & Mayor weight',
    content: `
During Voting, all living players cast a public ballot or abstain.

**Majority / Plurality** - The candidate with the most votes is eliminated.

**Tie & Revoting** - If top candidates tie, a Revote begins with only the tied candidates eligible.

**Second Tie** - If the revote also ties, no one is eliminated that day.

**Abstention** - Abstaining skips casting against any player without adding votes to candidates.
    `.trim(),
  },
  {
    id: 'phases',
    title: 'Game Phases',
    icon: 'clock',
    summary: 'Server-authoritative timers and voice permissions',
    content: `
**Lobby** - Players gather, test mic, and ready up. Public voice is open.

**Night** - Configurable timer (default 60s). Only Mafia share private night voice; Town & Neutrals act silently.

**Morning** - Moderator narrates night outcomes while players remain muted.

**Discussion** - Living players speak freely; eliminated players are muted or moved to spectator channel.

**Voting & Revoting** - Cast final ballots before the countdown expires.
    `.trim(),
  },
  {
    id: 'victory',
    title: 'Victory Conditions',
    icon: 'trophy',
    summary: 'Team win rules, draws & personal victories',
    content: `
**Town Victory** - All Mafia and hostile Neutrals (Assassin) are eliminated.

**Mafia Victory** - Living Mafia equal or outnumber remaining Town players.

**Assassin Victory** - Assassin is the last standing threat.

**Draw** - Maximum rounds reached or no opposing win path remains.

**Personal Victories** - Jester, Executioner, and Survivor can earn personal wins that are preserved through match end.
    `.trim(),
  },
  {
    id: 'strategy',
    title: 'Strategy Tips',
    icon: 'sparkles',
    summary: 'Practical advice for new and veteran players',
    content: `
**For Town**
• Share Police checks at the right moment—revealing too early invites Mafia eliminations.
• Doctor should protect likely Mafia targets rather than random players.
• Track who pushes or avoids votes on confirmed suspects.

**For Mafia**
• Coordinate consistent alibis during Night before Discussion begins.
• Avoid voting together blindly in every round.

**For Neutrals**
• Jester: Draw subtle suspicion without looking blatantly forced.
• Survivor: Save vests for late rounds when crossfire intensifies.
    `.trim(),
  },
];

function renderFormattedContent(content: string): React.ReactNode {
  const blocks = content.split('\n\n');
  return blocks.map((block, bIdx) => {
    const lines = block.split('\n');
    return (
      <View key={bIdx} style={{ marginBottom: Theme.spacing.md, gap: 6 }}>
        {lines.map((line, lIdx) => {
          const trimmed = line.trim();
          const boldOnlyMatch = trimmed.match(/^\*\*(.+)\*\*$/);
          if (boldOnlyMatch) {
            return (
              <Text
                key={lIdx}
                variant="sectionHeadingSmall"
                style={{ color: Theme.semanticColors.brandPrimary, marginTop: Theme.spacing.xs }}
              >
                {boldOnlyMatch[1]}
              </Text>
            );
          }

          const parts = trimmed.split(/(\*\*[^*]+\*\*)/g);
          return (
            <Text key={lIdx} variant="body" color="textSecondary" style={{ lineHeight: 22 }}>
              {parts.map((part, pIdx) => {
                if (part.startsWith('**') && part.endsWith('**')) {
                  return (
                    <Text
                      key={pIdx}
                      variant="body"
                      style={{ color: Theme.semanticColors.textPrimary, fontWeight: '600' }}
                    >
                      {part.slice(2, -2)}
                    </Text>
                  );
                }
                return part;
              })}
            </Text>
          );
        })}
      </View>
    );
  });
}

const WALKTHROUGH_STEPS = [
  {
    step: 1,
    title: 'Discover Your Secret Role',
    subtitle: 'Confidential Dossier',
    body: 'At match start, tap to unseal your private role. Keep your screen hidden—your faction and ability define your strategy.',
    cta: 'Next: Night Action',
  },
  {
    step: 2,
    title: 'Act Under Cover of Night',
    subtitle: 'Night Phase',
    body: 'Roles like Doctor, Police, and Mafia select a target in secret. Citizens wait quietly for daybreak.',
    cta: 'Next: Morning',
  },
  {
    step: 3,
    title: 'Review Morning News',
    subtitle: 'Dawn & Morning',
    body: 'The city learns whether everyone survived or if someone was eliminated overnight.',
    cta: 'Next: Discuss & Vote',
  },
  {
    step: 4,
    title: 'Discuss & Cast Your Vote',
    subtitle: 'Discussion & Town Vote',
    body: 'Debate clues over voice or chat, then vote to eliminate a suspect—or abstain if unsure.',
    cta: 'Next: Outcome',
  },
  {
    step: 5,
    title: 'Claim Victory',
    subtitle: 'Match Outcome',
    body: 'Town wins by eliminating all Mafia threats. Mafia wins when they equal or outnumber Town. Neutral roles pursue solo goals.',
    cta: 'Finish Walkthrough',
  },
];

export function HowToPlayScreen(): React.ReactElement {
  const navigation = useNavigation();
  const [walkthroughMode, setWalkthroughMode] = useState(true);
  const [walkStep, setWalkStep] = useState(0);
  const [simTarget, setSimTarget] = useState<string | null>(null);
  const [chapterIndex, setChapterIndex] = useState(0);

  const chapter = CHAPTERS[chapterIndex];
  const dropdownOptions = useMemo(
    () =>
      CHAPTERS.map((ch, idx) => ({
        value: ch.id,
        label: `${idx + 1}. ${ch.title}`,
        description: ch.summary,
        icon: <Icon name={ch.icon} size={18} color="brandPrimary" />,
      })),
    []
  );

  return (
    <ScreenContainer
      scroll
      header={
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            paddingHorizontal: Theme.spacing.lg,
            paddingVertical: Theme.spacing.md,
            borderBottomWidth: Theme.borderWidth.hairline,
            borderBottomColor: Theme.semanticColors.borderSubtle,
          }}
        >
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', marginRight: Theme.spacing.sm }}
          >
            <Icon name="arrow-left" size={22} color="textPrimary" />
          </TouchableOpacity>
          <View style={{ flex: 1 }}>
            <Text variant="screenTitleSmall" color="textPrimary">
              How to Play
            </Text>
            <Text variant="bodySmall" color="textSecondary">
              {walkthroughMode
                ? `Quick Walkthrough · Step ${walkStep + 1} of ${WALKTHROUGH_STEPS.length}`
                : `Rules Reference · Chapter ${chapterIndex + 1} of ${CHAPTERS.length}`}
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => {
              setWalkthroughMode((m) => !m);
              setWalkStep(0);
            }}
            style={{ paddingHorizontal: 10, paddingVertical: 6 }}
            testID="how-to-play-mode-toggle"
          >
            <Text variant="labelSmall" color="brandPrimary">
              {walkthroughMode ? 'Full Rules' : 'Walkthrough'}
            </Text>
          </TouchableOpacity>
        </View>
      }
      footer={
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: Theme.spacing.md,
            paddingHorizontal: Theme.spacing.lg,
            paddingTop: Theme.spacing.md,
            paddingBottom: Theme.spacing.sm,
            borderTopWidth: Theme.borderWidth.hairline,
            borderTopColor: Theme.semanticColors.borderDefault,
            backgroundColor: Theme.semanticColors.background,
          }}
        >
          <View style={{ flex: 1 }}>
            <Button
              variant="secondary"
              size="md"
              fullWidth
              label="Previous"
              disabled={walkthroughMode ? walkStep === 0 : chapterIndex === 0}
              onPress={() => {
                if (walkthroughMode) setWalkStep((s) => Math.max(0, s - 1));
                else setChapterIndex((i) => Math.max(0, i - 1));
              }}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Button
              variant="primary"
              size="md"
              fullWidth
              label={
                walkthroughMode
                  ? WALKTHROUGH_STEPS[walkStep].cta
                  : chapterIndex === CHAPTERS.length - 1
                  ? 'Done'
                  : 'Next Chapter'
              }
              onPress={() => {
                if (walkthroughMode) {
                  if (walkStep === WALKTHROUGH_STEPS.length - 1) {
                    setWalkthroughMode(false);
                  } else {
                    setWalkStep((s) => s + 1);
                  }
                } else if (chapterIndex === CHAPTERS.length - 1) {
                  navigation.goBack();
                } else {
                  setChapterIndex((i) => Math.min(CHAPTERS.length - 1, i + 1));
                }
              }}
            />
          </View>
        </View>
      }
    >
      {walkthroughMode ? (
        <View style={{ gap: Theme.spacing.lg, paddingTop: Theme.spacing.sm }}>
          <View style={{ alignItems: 'center', gap: Theme.spacing.md, paddingVertical: Theme.spacing.md }}>
            {walkStep === 0 ? (
              <RolePortrait roleId="police" size={112} />
            ) : walkStep === 1 ? (
              <View style={{ flexDirection: 'row', gap: Theme.spacing.md }}>
                {['Aryan', 'Meet'].map((name) => {
                  const selected = simTarget === name;
                  return (
                    <TouchableOpacity
                      key={name}
                      onPress={() => setSimTarget(name)}
                      style={{
                        padding: Theme.spacing.md,
                        borderRadius: Theme.borderRadius.md,
                        backgroundColor: Theme.semanticColors.surface,
                        borderWidth: selected ? 1.5 : 1,
                        borderColor: selected ? Theme.semanticColors.brandPrimary : Theme.semanticColors.borderDefault,
                        alignItems: 'center',
                        gap: 6,
                        width: 120,
                      }}
                    >
                      <Avatar size="md" avatar={name === 'Aryan' ? 'stranger' : 'guardian'} initials={name.slice(0, 2)} />
                      <Text variant="bodySmall" color="textPrimary">{name}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            ) : walkStep === 2 ? (
              <Icon name="weather-sunrise" size={56} color="brandPrimary" />
            ) : walkStep === 3 ? (
              <Icon name="ballot" size={56} color="brandPrimary" />
            ) : (
              <Icon name="trophy" size={56} color="brandPrimary" />
            )}

            <Text variant="labelSmall" color="brandPrimary" style={{ letterSpacing: 1 }}>
              {WALKTHROUGH_STEPS[walkStep].subtitle.toUpperCase()}
            </Text>
            <Text variant="screenTitleSmall" color="textPrimary" style={{ textAlign: 'center' }}>
              {WALKTHROUGH_STEPS[walkStep].title}
            </Text>
            <Text variant="body" color="textSecondary" style={{ textAlign: 'center', lineHeight: 24 }}>
              {WALKTHROUGH_STEPS[walkStep].body}
            </Text>
            {walkStep === 1 && simTarget ? (
              <Text variant="labelSmall" color="brandPrimary">
                Simulated target selected: {simTarget}
              </Text>
            ) : null}
          </View>
        </View>
      ) : (
      <View style={{ gap: Theme.spacing.lg }}>
        <Dropdown
          label="Chapter"
          value={chapter.id}
          options={dropdownOptions}
          onValueChange={(id) => {
            const idx = CHAPTERS.findIndex((c) => c.id === id);
            if (idx >= 0) setChapterIndex(idx);
          }}
          testID="how-to-play-chapter-dropdown"
        />

        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: Theme.spacing.md,
            paddingBottom: Theme.spacing.md,
            borderBottomWidth: Theme.borderWidth.hairline,
            borderBottomColor: Theme.semanticColors.borderSubtle,
          }}
        >
          <View
            style={{
              width: 40,
              height: 40,
              borderRadius: Theme.borderRadius.md,
              backgroundColor: Theme.semanticColors.brandPrimary + '1A',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Icon name={chapter.icon} size={20} color="brandPrimary" />
          </View>
          <View style={{ flex: 1 }}>
            <Text variant="screenTitleSmall" color="textPrimary">
              {chapter.title}
            </Text>
            <Text variant="bodySmall" color="textMuted">
              {chapter.summary}
            </Text>
          </View>
        </View>

        <View>{renderFormattedContent(chapter.content)}</View>
      </View>
      )}
    </ScreenContainer>
  );
}

export default HowToPlayScreen;
