/**
 * Mafia: After Dark - Onboarding Screen
 * Focused first-launch identity setup: name, suggested avatar (with optional picker),
 * compact language selector, Continue, and Guest option.
 */

import React, { useState } from 'react';
import {
  View,
  Keyboard,
  TouchableOpacity,
  Modal,
  Pressable,
  StyleSheet,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Stop, Rect } from 'react-native-svg';
import { Text, Input, Button, Icon, Avatar, ScreenContainer } from '../components/primitives';
import { IconName } from '../components/primitives/Icon';
import { NoirScene, AtmosphericVfx } from '../artwork';
import { Theme, Easings } from '../theme';
import { useProfileStore } from '../store/profileStore';
import { markColdSplashPlayed } from './SplashScreen';
import { changeAppLanguage } from '../localization';
import { moderatorService } from '../services/moderatorService';
import { audioService, SOUND_KEYS } from '../services/audioService';
import ReactNativeHapticFeedback from 'react-native-haptic-feedback';
import { SupportedLanguage } from '@mafia-after-dark/shared';

export interface CosmeticAvatar {
  id: string;
  name: string;
  icon: IconName;
  tagline: string;
}

export const COSMETIC_AVATARS: CosmeticAvatar[] = [
  { id: 'phantom', name: 'Phantom', icon: 'mask', tagline: 'Masked figure in the rain' },
  { id: 'stranger', name: 'Stranger', icon: 'account', tagline: 'Unlisted guest at the table' },
  { id: 'guardian', name: 'Guardian', icon: 'shield', tagline: 'Steadfast protector' },
  { id: 'monarch', name: 'Monarch', icon: 'crown', tagline: 'Quiet authority' },
  { id: 'judge', name: 'Judge', icon: 'balance', tagline: 'Weigher of alibis' },
  { id: 'watcher', name: 'Watcher', icon: 'eye', tagline: 'Reads every hesitation' },
  { id: 'marksman', name: 'Marksman', icon: 'target', tagline: 'Precise under pressure' },
  { id: 'keeper', name: 'Keeper', icon: 'lock', tagline: 'Holder of secrets' },
  { id: 'ace', name: 'Ace', icon: 'star', tagline: 'Sharp instinct' },
  { id: 'duelist', name: 'Duelist', icon: 'sword', tagline: 'Never backs down' },
  { id: 'reaper', name: 'Reaper', icon: 'skull', tagline: 'Midnight omen' },
  { id: 'champion', name: 'Champion', icon: 'trophy', tagline: 'Last voice standing' },
];

const LANGUAGES: Array<{ code: SupportedLanguage; nativeName: string }> = [
  { code: 'en', nativeName: 'English' },
  { code: 'hi', nativeName: 'हिन्दी' },
  { code: 'gu', nativeName: 'ગુજરાતી' },
];

export function OnboardingScreen(): React.ReactElement {
  const { initializeProfile, updateLanguage } = useProfileStore();
  const [nickname, setNickname] = useState('');
  const [avatarIndex, setAvatarIndex] = useState(0);
  const [language, setLanguage] = useState<SupportedLanguage>('en');
  const [error, setError] = useState('');
  const [avatarSheetOpen, setAvatarSheetOpen] = useState(false);

  const contentOpacity = useSharedValue(1);
  const animatedStyle = useAnimatedStyle(() => ({
    opacity: contentOpacity.value,
  }));

  const selectedAvatar = COSMETIC_AVATARS[avatarIndex];

  const triggerHaptic = (type: 'selection' | 'impactMedium') => {
    if (useProfileStore.getState().audioSettings?.hapticsEnabled) {
      ReactNativeHapticFeedback.trigger(type, { ignoreAndroidSystemSettings: false });
    }
  };

  const handleLanguageSelect = (code: SupportedLanguage) => {
    setLanguage(code);
    triggerHaptic('selection');
    audioService.playSfx(SOUND_KEYS.SELECT).catch(() => {});
    changeAppLanguage(code).catch(() => {});
    moderatorService.setLanguage(code);
  };

  const handleAvatarSelect = (idx: number) => {
    setAvatarIndex(idx);
    setAvatarSheetOpen(false);
    triggerHaptic('selection');
    audioService.playSfx(SOUND_KEYS.SELECT).catch(() => {});
  };

  const completeOnboarding = (nameOverride?: string) => {
    Keyboard.dismiss();
    const finalName = (nameOverride ?? nickname).trim();
    if (finalName.length < 2 || finalName.length > 20) {
      setError('Enter a name between 2 and 20 characters');
      return;
    }
    setError('');
    triggerHaptic('impactMedium');
    contentOpacity.value = withTiming(0.85, { duration: 120, easing: Easings.smoothOut });
    markColdSplashPlayed();
    initializeProfile(finalName, selectedAvatar.id);
    updateLanguage(language);
  };

  const handleGuest = () => {
    const fallbackName =
      nickname.trim().length >= 2
        ? nickname.trim()
        : `Guest_${Math.floor(100 + Math.random() * 900)}`;
    completeOnboarding(fallbackName);
  };

  const onboardingBackdrop = (
    <View style={{ flex: 1, backgroundColor: Theme.semanticColors.background }}>
      <NoirScene variant="city-skyline" height={240} />
      <AtmosphericVfx variant="rain" height={240} />
      <View style={{ position: 'absolute', top: 120, left: 0, right: 0, height: 140 }}>
        <Svg width="100%" height={140}>
          <Defs>
            <LinearGradient id="onboard_fade" x1="0%" y1="0%" x2="0%" y2="100%">
              <Stop offset="0%" stopColor={Theme.semanticColors.background} stopOpacity="0" />
              <Stop offset="70%" stopColor={Theme.semanticColors.background} stopOpacity="0.88" />
              <Stop offset="100%" stopColor={Theme.semanticColors.background} stopOpacity="1" />
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width="100%" height={140} fill="url(#onboard_fade)" />
        </Svg>
      </View>
    </View>
  );

  return (
    <ScreenContainer
      edges={['top', 'bottom']}
      scroll
      horizontalPadding={Theme.spacing.xl}
      backgroundLayer={onboardingBackdrop}
    >
      <Animated.View style={[styles.root, animatedStyle]}>
        {/* Seamless Noir Identity */}
        <View style={{ paddingTop: Theme.spacing.md, paddingBottom: Theme.spacing.sm }}>
          <Text variant="labelXSmall" style={styles.eyebrow}>
            SECRET SOCIETY
          </Text>
          <Text variant="screenTitle" style={styles.brandTitle}>
            Mafia: After Dark
          </Text>
          <View style={styles.goldRule} />
        </View>

        {/* Compact Language Selector */}
        <View style={styles.section}>
          <Text variant="labelSmall" style={styles.sectionLabel}>
            Language
          </Text>
          <View style={styles.languageRow}>
            {LANGUAGES.map((lang) => {
              const selected = language === lang.code;
              return (
                <TouchableOpacity
                  key={lang.code}
                  style={[styles.languageOption, selected && styles.languageOptionSelected]}
                  onPress={() => handleLanguageSelect(lang.code)}
                  activeOpacity={0.75}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  testID={`onboarding-lang-${lang.code}`}
                >
                  <Text
                    variant="bodySmall"
                    style={{
                      color: selected
                        ? Theme.semanticColors.brandPrimary
                        : Theme.semanticColors.textSecondary,
                      fontWeight: selected ? '600' : '400',
                    }}
                  >
                    {lang.nativeName}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Display Name */}
        <View style={styles.section}>
          <Input
            label="Your Name"
            placeholder="How friends will see you"
            value={nickname}
            onChangeText={(text) => {
              setNickname(text);
              if (error) setError('');
            }}
            maxLength={20}
            error={error || undefined}
            testID="onboarding-name-input"
          />
        </View>

        {/* Suggested Avatar (compact, optional change) */}
        <View style={styles.section}>
          <Text variant="labelSmall" style={styles.sectionLabel}>
            Table Avatar
          </Text>
          <View style={styles.avatarRow}>
            <Avatar
              size="lg"
              avatar={selectedAvatar.id}
              initials={(nickname.trim() || selectedAvatar.name).slice(0, 2)}
            />
            <View style={{ flex: 1 }}>
              <Text variant="body" style={styles.avatarName}>
                {selectedAvatar.name}
              </Text>
              <Text variant="bodyXSmall" style={styles.avatarTagline}>
                {selectedAvatar.tagline}
              </Text>
            </View>
            <Button
              variant="secondary"
              size="sm"
              label="Change Avatar"
              onPress={() => setAvatarSheetOpen(true)}
              testID="onboarding-change-avatar-btn"
            />
          </View>
        </View>

        {/* Primary Continue + Guest Option */}
        <View style={styles.actions}>
          <Button
            variant="primary"
            size="lg"
            fullWidth
            label="Continue"
            onPress={() => completeOnboarding()}
            testID="onboarding-continue-btn"
          />
          <TouchableOpacity
            onPress={handleGuest}
            style={styles.guestButton}
            accessibilityRole="button"
            accessibilityLabel="Continue as Guest"
            testID="onboarding-guest-btn"
          >
            <Text variant="bodySmall" style={styles.guestText}>
              Continue as Guest
            </Text>
          </TouchableOpacity>
        </View>
      </Animated.View>

      {/* Optional Avatar Picker Modal */}
      <Modal
        visible={avatarSheetOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setAvatarSheetOpen(false)}
      >
        <Pressable
          style={styles.modalBackdrop}
          onPress={() => setAvatarSheetOpen(false)}
        >
          <Pressable style={styles.modalSheet} onPress={() => {}}>
            <View style={styles.modalHeader}>
              <View style={{ flex: 1 }}>
                <Text variant="sectionHeading" style={styles.modalTitle}>
                  Choose Avatar
                </Text>
                <Text variant="bodyXSmall" style={styles.modalSubtitle}>
                  Avatars are cosmetic only. Roles are dealt secretly each match.
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => setAvatarSheetOpen(false)}
                hitSlop={12}
                accessibilityRole="button"
                accessibilityLabel="Close avatar picker"
              >
                <Icon name="close" size="lg" color="textSecondary" />
              </TouchableOpacity>
            </View>

            <View style={styles.avatarGrid}>
              {COSMETIC_AVATARS.map((item, idx) => {
                const selected = idx === avatarIndex;
                return (
                  <TouchableOpacity
                    key={item.id}
                    style={[styles.avatarTile, selected && styles.avatarTileSelected]}
                    onPress={() => handleAvatarSelect(idx)}
                    activeOpacity={0.75}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                  >
                    <Icon
                      name={item.icon}
                      size="lg"
                      color={selected ? 'brandPrimary' : 'textSecondary'}
                    />
                    <Text
                      variant="labelXSmall"
                      style={{
                        color: selected
                          ? Theme.semanticColors.brandPrimary
                          : Theme.semanticColors.textSecondary,
                        marginTop: 4,
                      }}
                      numberOfLines={1}
                    >
                      {item.name}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    paddingBottom: Theme.spacing.lg,
  },
  identityBanner: {
    position: 'relative',
    borderRadius: Theme.borderRadius.lg,
    overflow: 'hidden',
    borderWidth: Theme.borderWidth.hairline,
    borderColor: Theme.semanticColors.borderDefault,
    marginBottom: Theme.spacing.xl,
  },
  identityOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    justifyContent: 'center',
    paddingHorizontal: Theme.spacing.lg,
    backgroundColor: 'rgba(11, 13, 17, 0.55)',
  },
  eyebrow: {
    color: Theme.semanticColors.brandPrimary,
    letterSpacing: 1.8,
    marginBottom: Theme.spacing.xs,
  },
  brandTitle: {
    color: Theme.semanticColors.textPrimary,
  },
  goldRule: {
    width: 40,
    height: 1.5,
    backgroundColor: Theme.semanticColors.brandPrimary,
    marginTop: Theme.spacing.sm,
  },
  section: {
    marginBottom: Theme.spacing.xl,
  },
  sectionLabel: {
    color: Theme.semanticColors.textMuted,
    marginBottom: Theme.spacing.sm,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  languageRow: {
    flexDirection: 'row',
    gap: Theme.spacing.sm,
  },
  languageOption: {
    flex: 1,
    minHeight: 48,
    borderRadius: Theme.borderRadius.md,
    borderWidth: Theme.borderWidth.thin,
    borderColor: Theme.semanticColors.borderDefault,
    backgroundColor: Theme.semanticColors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Theme.spacing.sm,
  },
  languageOptionSelected: {
    borderColor: Theme.semanticColors.brandPrimary,
    backgroundColor: Theme.colors.goldTransparent,
  },
  avatarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Theme.spacing.md,
    padding: Theme.spacing.md,
    borderRadius: Theme.borderRadius.md,
    borderWidth: Theme.borderWidth.thin,
    borderColor: Theme.semanticColors.borderDefault,
    backgroundColor: Theme.semanticColors.surface,
  },
  avatarName: {
    color: Theme.semanticColors.textPrimary,
    fontWeight: '600',
  },
  avatarTagline: {
    color: Theme.semanticColors.textTertiary,
    marginTop: 2,
  },
  actions: {
    marginTop: Theme.spacing.md,
    gap: Theme.spacing.md,
  },
  guestButton: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  guestText: {
    color: Theme.semanticColors.textSecondary,
    textDecorationLine: 'underline',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.72)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: Theme.semanticColors.surface,
    borderTopLeftRadius: Theme.borderRadius.xl,
    borderTopRightRadius: Theme.borderRadius.xl,
    borderTopWidth: Theme.borderWidth.thin,
    borderColor: Theme.semanticColors.borderDefault,
    padding: Theme.spacing.xl,
    paddingBottom: Theme.spacing.xxxl,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: Theme.spacing.lg,
    gap: Theme.spacing.md,
  },
  modalTitle: {
    color: Theme.semanticColors.textPrimary,
  },
  modalSubtitle: {
    color: Theme.semanticColors.textTertiary,
    marginTop: 4,
  },
  avatarGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Theme.spacing.sm,
  },
  avatarTile: {
    width: '31%',
    minHeight: 72,
    borderRadius: Theme.borderRadius.md,
    borderWidth: Theme.borderWidth.thin,
    borderColor: Theme.semanticColors.borderDefault,
    backgroundColor: Theme.semanticColors.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Theme.spacing.sm,
  },
  avatarTileSelected: {
    borderColor: Theme.semanticColors.brandPrimary,
    backgroundColor: Theme.colors.goldTransparent,
  },
});

export default OnboardingScreen;
