/**
 * Mafia: After Dark - How to Play Screen
 * Comprehensive rules and strategy guide
 */

import React, { useEffect, useState } from 'react';
import { View, ScrollView, StyleSheet, StatusBar, FlatList, TextInput } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  withDelay,
  Easing,
} from 'react-native-reanimated';
import { Box, Text, Button, Icon, Card, Avatar } from '../components/primitives';
import { Theme, AnimationPresets, Easings } from '../theme';
import { useNavigation } from '@react-navigation/native';
import { IconName } from '../components/primitives/Icon';

const SECTIONS = [
  {
    id: 'basics',
    title: 'The Basics',
    icon: 'information',
    content: `
Mafia: After Dark is a social deduction game played in alternating day and night phases.

**Objective**: Eliminate the opposing faction through discussion, deduction, and voting.

**Factions**:
• **Town** (Blue) - Work together to find and eliminate Mafia
• **Mafia** (Red) - Secretly eliminate Town members each night
• **Neutral** (Gold) - Have unique personal victory conditions

**Game Flow**:
1. **Role Assignment** - Roles distributed secretly
2. **Role Reveal** - Private cinematic reveal of your role
3. **Night Phase** - Roles with night abilities act
4. **Morning** - Results announced, eliminations revealed
5. **Discussion** - Players debate and share information
6. **Voting** - Public vote to eliminate a suspect
7. **Repeat** - Until a faction wins or draw occurs
    `.trim(),
  },
  {
    id: 'town_roles',
    title: 'Town Roles',
    icon: 'shield',
    content: `
**Citizen** - No night ability. Relies on discussion, observation, and voting.

**Police** - Each night, investigate one living player. Learn if they are Mafia or Not Mafia.

**Doctor** - Each night, protect one living player from death. Cannot protect same target consecutively. Can self-protect once per game.

**Mayor** - Ordinary vote weight initially. Can publicly reveal identity to gain +1 vote weight (2 total). Reveal is permanent.

**Vigilante** - Has 2 bullets. Each night, may shoot one player. Loses remaining bullets if kills a Town member.

**Spy** - Each night, receives the number of distinct players targeted by hostile actions. Does not learn identities.
    `.trim(),
  },
  {
    id: 'mafia_roles',
    title: 'Mafia Roles',
    icon: 'mask',
    content: `
**Mafia** - Core Mafia role. Each night, Mafia members privately discuss and vote on one target to eliminate. Only one kill per night. Internal tie = no kill.

Mafia members can communicate privately during night phases. They know each other's identities from the start.
    `.trim(),
  },
  {
    id: 'neutral_roles',
    title: 'Neutral Roles',
    icon: 'target-account',
    content: `
**Jester** - Wins personally by being voted out during the day. Does not end the game. Night kill does not count.

**Assassin** - Independent nightly killer. One kill per night. Wins when all Town and Mafia are eliminated. Compatible neutrals may survive.

**Survivor** - Has 2 bulletproof vests. Each night, may use one to become immune to death. Wins personally if alive at game end.

**Executioner** - Assigned a random Town target at game start. Wins personally when that target is voted out. Fails if target dies by other means first.
    `.trim(),
  },
  {
    id: 'voting',
    title: 'Voting & Revoting',
    icon: 'ballot',
    content: `
During the day, all living players publicly vote for a player to eliminate.

**Majority** - Player with most votes is eliminated.

**Tie** - If two or more players tie for most votes, a **Revoting** phase begins.

**Revoting** - Only the tied candidates are eligible. Players vote again between them.

**Second Tie** - If revoting also ties, no one is eliminated that day.

**Abstention** - Players may choose to abstain. Abstentions count toward quorum but not toward any candidate.

**Mayor Reveal** - When Mayor reveals, their vote weight becomes 2.
    `.trim(),
  },
  {
    id: 'phases',
    title: 'Game Phases',
    icon: 'clock',
    content: `
**Lobby** - Players gather, configure settings, ready up.

**Role Assignment** - Server assigns roles based on configuration.

**Role Reveal** - 30-second cinematic reveal. Players confirm understanding.

**Night** - Roles with night abilities select targets. Duration: configurable (default 60s).

**Dawn** - Brief transition. Night actions resolve internally.

**Morning** - Announcements: who died, what happened. Duration: configurable.

**Discussion** - Open debate. Duration: configurable (default 120s).

**Voting** - Public voting. Duration: configurable (default 60s).

**Revoting** - If tie occurred. Duration: configurable (default 45s).

**Elimination** - Result revealed. Duration: brief.

**Win Evaluation** - Server checks victory conditions.

**Results** - Cinematic victory/defeat presentation.

**Rematch** - Option to play again with same room.
    `.trim(),
  },
  {
    id: 'victory',
    title: 'Victory Conditions',
    icon: 'trophy',
    content: `
**Town Victory** - All Mafia and hostile Neutrals (Assassin) eliminated.

**Mafia Victory** - Mafia equal or outnumber remaining Town players.

**Assassin Victory** - Assassin is last standing (or with compatible Neutrals).

**Draw** - Maximum rounds reached, or only Jester/Survivor/Executioner remain with no Town/Mafia.

**Personal Victories** (do not end game):
• **Jester** - Voted out during day
• **Executioner** - Assigned target voted out
• **Survivor** - Alive when game ends

Personal victories are preserved across rounds and shown in final results.
    `.trim(),
  },
  {
    id: 'strategy',
    title: 'Strategy Tips',
    icon: 'sparkles',
    content: `
**For Town**:
• Share investigation results carefully - Mafia may fake claim
• Doctor: Protect confirmed Town or high-value targets
• Vigilante: Only shoot when confident - Town kills hurt
• Spy: Track targeting patterns to identify Mafia
• Vote strategically - splitting votes helps Mafia

**For Mafia**:
• Coordinate night kills - don't waste actions
• Blend in during discussion - act like Town
• Consider fake claiming Police/Doctor
• Watch for Vigilante patterns

**For Neutrals**:
• Jester: Act suspicious but not obvious
• Assassin: Balance aggression with survival
• Survivor: Save vests for critical nights
• Executioner: Build case against target naturally
    `.trim(),
  },
  {
    id: 'communication',
    title: 'Communication',
    icon: 'microphone',
    content: `
**Voice Chat** - Automatic when entering rooms. Muted by default.

**Channels**:
• **Public** - All living players (Day)
• **Mafia** - Mafia members only (Night)
• **Spectator** - Eliminated players (when permitted)
• **System** - Game announcements

**Permissions by Phase**:
• Lobby: Public
• Night: Mafia only (Mafia), Restricted (Others)
• Day: Public (Living), Restricted (Eliminated)
• Voting: Public
• Results: Public

**Text Chat** - Available alongside voice. Channels match voice permissions.
    `.trim(),
  },
];

const SECTION_ICONS: Record<string, IconName> = {
  basics: 'information',
  town_roles: 'shield',
  mafia_roles: 'mask',
  neutral_roles: 'target-account',
  voting: 'ballot',
  phases: 'clock',
  victory: 'trophy',
  strategy: 'sparkles',
  communication: 'microphone',
};

export function HowToPlayScreen(): React.ReactElement {
  const navigation = useNavigation();
  const [selectedSection, setSelectedSection] = useState<string>('basics');
  const [searchQuery, setSearchQuery] = useState('');

  const bgOpacity = useSharedValue(0);
  const sidebarOpacity = useSharedValue(0);
  const contentOpacity = useSharedValue(0);

  const animatedBgStyle = useAnimatedStyle(() => ({ opacity: bgOpacity.value }));
  const animatedSidebarStyle = useAnimatedStyle(() => ({ opacity: sidebarOpacity.value }));
  const animatedContentStyle = useAnimatedStyle(() => ({ opacity: contentOpacity.value }));

  useEffect(() => {
    bgOpacity.value = withTiming(1, { duration: 400, easing: Easings.smoothOut });
    sidebarOpacity.value = withDelay(100, withTiming(1, { duration: 500, easing: Easings.smoothOut }));
    contentOpacity.value = withDelay(200, withTiming(1, { duration: 500, easing: Easings.smoothOut }));
  }, []);

  const currentSection = SECTIONS.find(s => s.id === selectedSection) || SECTIONS[0];

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={Theme.semanticColors.background} translucent />

      <Animated.View style={[animatedBgStyle, styles.background]}>
        <Box style={styles.layout}>
          {/* Sidebar */}
          <Animated.View style={[animatedSidebarStyle, styles.sidebar]}>
            <Box style={styles.sidebarHeader}>
              <Icon name="help-circle" size="xl" color="brandPrimary" />
              <Text variant="sectionHeading" style={{ color: Theme.semanticColors.textPrimary, marginLeft: Theme.spacing.md }}>
                Guide
              </Text>
            </Box>

            <Box style={styles.searchContainer}>
              <Icon name="magnify" size="md" color="textMuted" />
              <TextInput
                placeholder="Search..."
                value={searchQuery}
                onChangeText={setSearchQuery}
                style={styles.searchInput}
                placeholderTextColor={Theme.semanticColors.textMuted}
              />
            </Box>

            <FlatList
              data={SECTIONS}
              renderItem={({ item }) => (
                <TouchableOpacity
                  onPress={() => setSelectedSection(item.id)}
                  style={[
                    styles.sidebarItem,
                    selectedSection === item.id && styles.sidebarItemActive,
                  ]}
                  activeOpacity={0.8}
                >
                  <Icon name={SECTION_ICONS[item.id]} size="md" color={selectedSection === item.id ? 'brandPrimary' : 'textSecondary'} style={{ marginRight: Theme.spacing.md }} />
                  <Text variant="labelSmall" style={{ color: selectedSection === item.id ? Theme.semanticColors.brandPrimary : Theme.semanticColors.textSecondary, fontWeight: selectedSection === item.id ? '600' : '400', flex: 1, textTransform: 'uppercase' }}>
                    {item.title}
                  </Text>
                </TouchableOpacity>
              )}
              keyExtractor={item => item.id}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingBottom: Theme.spacing.lg }}
            />
          </Animated.View>

          {/* Content */}
          <Animated.View style={[animatedContentStyle, styles.content]}>
            <ScrollView
              contentContainerStyle={styles.contentScroll}
              showsVerticalScrollIndicator={false}
            >
              <Box style={styles.contentHeader}>
                <Icon name={SECTION_ICONS[currentSection.id]} size="xl" color="brandPrimary" style={{ marginBottom: Theme.spacing.md }} />
                <Text variant="screenTitle" style={{ color: Theme.semanticColors.textPrimary }}>
                  {currentSection.title}
                </Text>
              </Box>

              <Box style={styles.contentBody}>
                {currentSection.content.split('\n\n').map((paragraph, idx) => (
                  <Box key={idx} style={styles.paragraph}>
                    {paragraph.startsWith('•') ? (
                      <Text variant="body" style={styles.bulletText}>
                        {paragraph}
                      </Text>
                    ) : paragraph.startsWith('**') ? (
                      <Text variant="body" style={styles.boldParagraph}>
                        {paragraph.replace(/\*\*(.*?)\*\*/g, '$1')}
                      </Text>
                    ) : (
                      <Text variant="body" style={styles.normalParagraph}>
                        {paragraph}
                      </Text>
                    )}
                  </Box>
                ))}
              </Box>
            </ScrollView>
          </Animated.View>
        </Box>
      </Animated.View>
    </View>
  );
}

import { TouchableOpacity } from 'react-native';

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Theme.semanticColors.background,
  },
  background: {
    flex: 1,
  },
  layout: {
    flex: 1,
    flexDirection: 'row',
  },
  sidebar: {
    width: 280,
    borderRightWidth: Theme.borderWidth.hairline,
    borderRightColor: Theme.semanticColors.borderDefault,
    backgroundColor: Theme.semanticColors.surface,
    padding: Theme.spacing.lg,
  },
  sidebarHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Theme.spacing.lg,
    paddingBottom: Theme.spacing.md,
    borderBottomWidth: Theme.borderWidth.hairline,
    borderBottomColor: Theme.semanticColors.borderDefault,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Theme.spacing.md,
    paddingHorizontal: Theme.spacing.md,
    paddingVertical: Theme.spacing.sm,
    backgroundColor: Theme.semanticColors.surfaceOverlay,
    borderRadius: Theme.borderRadius.lg,
    borderWidth: Theme.borderWidth.thin,
    borderColor: Theme.semanticColors.borderDefault,
    marginBottom: Theme.spacing.lg,
  },
  searchInput: {
    flex: 1,
    color: Theme.semanticColors.textPrimary,
    fontSize: Theme.fontSizes.bodyMD,
  },
  sidebarItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Theme.spacing.md,
    paddingHorizontal: Theme.spacing.md,
    borderRadius: Theme.borderRadius.md,
  },
  sidebarItemActive: {
    backgroundColor: Theme.semanticColors.brandPrimary + '15',
  },
  content: {
    flex: 1,
    padding: Theme.spacing.xl,
  },
  contentScroll: {
    flexGrow: 1,
    paddingBottom: Theme.spacing.xxxl,
  },
  contentHeader: {
    alignItems: 'center',
    marginBottom: Theme.spacing.xl,
    paddingBottom: Theme.spacing.lg,
    borderBottomWidth: Theme.borderWidth.hairline,
    borderBottomColor: Theme.semanticColors.borderDefault,
  },
  contentBody: {
    gap: Theme.spacing.xl,
  },
  paragraph: {
    marginBottom: Theme.spacing.md,
  },
  normalParagraph: {
    color: Theme.semanticColors.textSecondary,
    lineHeight: 24,
  },
  boldParagraph: {
    color: Theme.semanticColors.textPrimary,
    fontWeight: '600',
    lineHeight: 28,
    marginTop: Theme.spacing.lg,
    marginBottom: Theme.spacing.md,
  },
  bulletText: {
    color: Theme.semanticColors.textSecondary,
    lineHeight: 24,
    marginLeft: Theme.spacing.md,
  },
});