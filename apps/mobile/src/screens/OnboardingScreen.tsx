/**
 * Mafia: After Dark - Onboarding Screen
 * Atmospheric player identity setup: language, alias, and named cosmetic avatar.
 */

import React, { useState } from 'react';
import { View, Keyboard, TouchableOpacity, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
} from 'react-native-reanimated';
import { useNavigation } from '@react-navigation/native';
import { Text, Input, Button, Icon, ScreenContainer } from '../components/primitives';
import { IconName } from '../components/primitives/Icon';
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
  const navigation = useNavigation();
  const { initializeProfile, updateLanguage } = useProfileStore();
  const [nickname, setNickname] = useState('');
  const [avatarIndex, setAvatarIndex] = useState(0);
  const [language, setLanguage] = useState<SupportedLanguage>('en');
  const [error, setError] = useState('');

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
    triggerHaptic('selection');
    audioService.playSfx(SOUND_KEYS.SELECT).catch(() => {});
  };

  const completeOnboarding = (nameOverride?: string) => {
    Keyboard.dismiss();
    const finalName = (nameOverride ?? nickname).trim();
    if (finalName.length < 2 || finalName.length > 20) {
      setError('Nickname must be between 2 and 20 characters');
      return;
    }
    setError('');
    triggerHaptic('impactMedium');
    contentOpacity.value = withTiming(0.85, { duration: 120, easing: Easings.smoothOut });
    markColdSplashPlayed();
    initializeProfile(finalName, selectedAvatar.icon);
    updateLanguage(language);
    // AppNavigator automatically switches to the main stack once onboardingCompleted persists
  };

  const handleSkip = () => {
    const fallbackName =
      nickname.trim().length >= 2
        ? nickname.trim()
        : `Guest_${Math.floor(100 + Math.random() * 900)}`;
    completeOnboarding(fallbackName);
  };

  return (
    <ScreenContainer edges={['top', 'bottom']} scroll>
      <Animated.View style={animatedStyle}>
        {/* Header */}
        <View style={styles.headerRow}>
          <View style={{ flex: 1 }}>
            <Text variant="labelSmall" style={styles.eyebrow}>
              Welcome
            </Text>
            <Text variant="screenTitleSmall" style={styles.title}>
              Create Your Identity
            </Text>
          </View>
          <TouchableOpacity
            onPress={handleSkip}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel="Skip setup"
          >
            <Text variant="bodySmall" style={styles.skipText}>
              Skip
            </Text>
          </TouchableOpacity>
        </View>

        {/* Language Selection */}
        <View style={styles.section}>
          <Text variant="labelSmall" style={styles.sectionLabel}>
            Language
          </Text>
          <View style={styles.languageRowWrap}>
            {LANGUAGES.map((lang) => {
              const selected = language === lang.code;
              return (
                <TouchableOpacity
                  key={lang.code}
                  style={[styles.languageOption, selected && styles.languageOptionSelected]}
                  onPress={() => handleLanguageSelect(lang.code)}
                  activeOpacity={0.75}
                >
                  <Text
                    variant="bodySmall"
                    style={{
                      color: selected
                        ? Theme.semanticColors.brandPrimary
                        : Theme.semanticColors.textPrimary,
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

        {/* Nickname */}
        <View style={styles.section}>
          <Input
            label="Player Name"
            placeholder="Enter your table nickname"
            value={nickname}
            onChangeText={(text) => {
              setNickname(text);
              if (error) setError('');
            }}
            maxLength={20}
            error={error || undefined}
          />
        </View>

        {/* Avatar Selection */}
        <View style={styles.section}>
          <Text variant="labelSmall" style={styles.sectionLabel}>
            Choose Your Avatar
          </Text>
          <Text variant="bodyXSmall" style={styles.avatarHelper}>
            Your avatar represents you in multiplayer rooms. It does not affect your assigned gameplay role.
          </Text>

          {/* Selected Avatar Preview */}
          <View style={styles.previewBanner}>
            <View style={styles.previewIconBox}>
              <Icon name={selectedAvatar.icon} size={24} color="brandPrimary" />
            </View>
            <View style={{ flex: 1 }}>
              <Text variant="body" style={{ color: Theme.semanticColors.textPrimary, fontWeight: '600' }}>
                {selectedAvatar.name}
              </Text>
              <Text variant="bodyXSmall" style={{ color: Theme.semanticColors.textMuted }}>
                {selectedAvatar.tagline}
              </Text>
            </View>
          </View>

          <View style={styles.avatarGrid}>
            {COSMETIC_AVATARS.map((item, idx) => {
              const selected = avatarIndex === idx;
              return (
                <TouchableOpacity
                  key={item.id}
                  style={[styles.avatarCell, selected && styles.avatarCellSelected]}
                  onPress={() => handleAvatarSelect(idx)}
                  activeOpacity={0.75}
                  accessibilityRole="button"
                  accessibilityLabel={`Select avatar ${item.name}`}
                  accessibilityState={{ selected }}
                >
                  <Icon
                    name={item.icon}
                    size={22}
                    color={selected ? 'brandPrimary' : 'textSecondary'}
                  />
                  <Text
                    variant="labelXSmall"
                    numberOfLines={1}
                    style={{
                      marginTop: 6,
                      color: selected
                        ? Theme.semanticColors.brandPrimary
                        : Theme.semanticColors.textSecondary,
                      fontWeight: selected ? '600' : '400',
                    }}
                  >
                    {item.name}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        <View style={styles.footer}>
          <Button
            variant="primary"
            size="lg"
            fullWidth
            label="Enter Mafia: After Dark"
            onPress={() => completeOnboarding()}
          />
        </View>
      </Animated.View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Theme.spacing.xl,
  },
  eyebrow: {
    color: Theme.semanticColors.brandPrimary,
    marginBottom: 2,
  },
  title: {
    color: Theme.semanticColors.textPrimary,
  },
  skipText: {
    color: Theme.semanticColors.textSecondary,
  },
  section: {
    marginBottom: Theme.spacing.xl,
  },
  sectionLabel: {
    color: Theme.semanticColors.textSecondary,
    marginBottom: Theme.spacing.xs,
  },
  avatarHelper: {
    color: Theme.semanticColors.textMuted,
    marginBottom: Theme.spacing.md,
    lineHeight: 18,
  },
  languageRowWrap: {
    flexDirection: 'row',
    gap: Theme.spacing.sm,
    marginTop: Theme.spacing.xs,
  },
  languageOption: {
    flex: 1,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Theme.borderRadius.md,
    borderWidth: Theme.borderWidth.thin,
    borderColor: Theme.semanticColors.borderSubtle,
    backgroundColor: Theme.semanticColors.surface,
  },
  languageOptionSelected: {
    borderColor: Theme.semanticColors.brandPrimary,
    backgroundColor: Theme.semanticColors.brandPrimary + '1A',
  },
  previewBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Theme.spacing.md,
    padding: Theme.spacing.md,
    borderRadius: Theme.borderRadius.md,
    backgroundColor: Theme.semanticColors.surface,
    borderWidth: Theme.borderWidth.hairline,
    borderColor: Theme.semanticColors.borderDefault,
    marginBottom: Theme.spacing.md,
  },
  previewIconBox: {
    width: 44,
    height: 44,
    borderRadius: Theme.borderRadius.md,
    backgroundColor: Theme.semanticColors.brandPrimary + '1F',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Theme.spacing.sm,
  },
  avatarCell: {
    width: '31.5%',
    minHeight: 72,
    paddingVertical: Theme.spacing.sm,
    paddingHorizontal: Theme.spacing.xs,
    borderRadius: Theme.borderRadius.md,
    backgroundColor: Theme.semanticColors.surface,
    borderWidth: Theme.borderWidth.thin,
    borderColor: Theme.semanticColors.borderSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarCellSelected: {
    borderColor: Theme.semanticColors.brandPrimary,
    backgroundColor: Theme.semanticColors.brandPrimary + '1A',
  },
  footer: {
    marginTop: Theme.spacing.sm,
    marginBottom: Theme.spacing.lg,
  },
});

export default OnboardingScreen;
