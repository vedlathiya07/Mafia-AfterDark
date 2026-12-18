/**
 * Mafia: After Dark - Onboarding Screen
 * Restrained atmospheric setup: language, nickname, and sigil avatar (no emojis)
 */

import React, { useState } from 'react';
import { View, Keyboard, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
} from 'react-native-reanimated';
import { useNavigation } from '@react-navigation/native';
import { Box, Text, Input, Button, Icon } from '../components/primitives';
import { IconName } from '../components/primitives/Icon';
import { Theme, Easings } from '../theme';
import { useProfileStore } from '../store/profileStore';
import { changeAppLanguage } from '../localization';
import { moderatorService } from '../services/moderatorService';
import { SupportedLanguage } from '@mafia-after-dark/shared';

const AVATAR_ICONS: IconName[] = [
  'mask',
  'account',
  'shield',
  'crown',
  'balance',
  'eye',
  'target',
  'lock',
  'star',
  'sword',
  'skull',
  'trophy',
];

const LANGUAGES: Array<{ code: SupportedLanguage; name: string; nativeName: string }> = [
  { code: 'en', name: 'English', nativeName: 'English' },
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी' },
  { code: 'gu', name: 'Gujarati', nativeName: 'ગુજરાતી' },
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

  const handleLanguageSelect = (code: SupportedLanguage) => {
    setLanguage(code);
    changeAppLanguage(code).catch(() => {});
    moderatorService.setLanguage(code);
  };

  const completeOnboarding = (nameOverride?: string) => {
    Keyboard.dismiss();
    const finalName = (nameOverride ?? nickname).trim();
    if (finalName.length < 2 || finalName.length > 20) {
      setError('Nickname must be between 2 and 20 characters');
      return;
    }
    setError('');
    contentOpacity.value = withTiming(0.85, { duration: 120, easing: Easings.smoothOut });
    initializeProfile(finalName, AVATAR_ICONS[avatarIndex]);
    updateLanguage(language);
    navigation.navigate('Home');
  };

  const handleSkip = () => {
    const fallbackName = nickname.trim().length >= 2 ? nickname.trim() : `Guest_${Math.floor(100 + Math.random() * 900)}`;
    completeOnboarding(fallbackName);
  };

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Animated.View style={animatedStyle}>
          {/* Header */}
          <View style={styles.headerRow}>
            <View>
              <Text variant="labelSmall" style={styles.eyebrow}>
                Initiation
              </Text>
              <Text variant="screenTitle" style={styles.title}>
                Enter the Society
              </Text>
            </View>
            <TouchableOpacity onPress={handleSkip} hitSlop={12} accessibilityRole="button" accessibilityLabel="Skip setup">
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
            <View style={styles.languageList}>
              {LANGUAGES.map((lang) => {
                const selected = language === lang.code;
                return (
                  <TouchableOpacity
                    key={lang.code}
                    style={[styles.languageRow, selected && styles.languageRowSelected]}
                    onPress={() => handleLanguageSelect(lang.code)}
                    activeOpacity={0.7}
                  >
                    <View>
                      <Text variant="body" style={styles.languageNative}>{lang.nativeName}</Text>
                      <Text variant="labelSmall" style={styles.languageName}>{lang.name}</Text>
                    </View>
                    {selected && <Icon name="check" size="md" color="brandPrimary" />}
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* Nickname */}
          <View style={styles.section}>
            <Input
              label="Alias"
              placeholder="Choose your table name"
              value={nickname}
              onChangeText={(text) => {
                setNickname(text);
                if (error) setError('');
              }}
              maxLength={20}
              error={error || undefined}
            />
          </View>

          {/* Sigil / Avatar */}
          <View style={styles.section}>
            <Text variant="labelSmall" style={styles.sectionLabel}>
              Insignia
            </Text>
            <View style={styles.avatarGrid}>
              {AVATAR_ICONS.map((iconName, idx) => {
                const selected = avatarIndex === idx;
                return (
                  <TouchableOpacity
                    key={iconName}
                    style={[styles.avatarCell, selected && styles.avatarCellSelected]}
                    onPress={() => setAvatarIndex(idx)}
                    activeOpacity={0.75}
                    accessibilityRole="button"
                    accessibilityLabel={`Select insignia ${iconName}`}
                  >
                    <Icon
                      name={iconName}
                      size="lg"
                      color={selected ? 'brandPrimary' : 'textSecondary'}
                    />
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          <Box style={styles.footer}>
            <Button
              variant="primary"
              size="lg"
              fullWidth
              label="Continue"
              onPress={() => completeOnboarding()}
            />
          </Box>
        </Animated.View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Theme.semanticColors.background,
  },
  scrollContent: {
    paddingHorizontal: Theme.spacing.xl,
    paddingTop: Theme.spacing.xxxl,
    paddingBottom: Theme.spacing.xxxl,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: Theme.spacing.xxl,
  },
  eyebrow: {
    color: Theme.semanticColors.brandPrimary,
    textTransform: 'uppercase',
    letterSpacing: 1.5,
    marginBottom: Theme.spacing.xs,
  },
  title: {
    color: Theme.semanticColors.textPrimary,
  },
  skipText: {
    color: Theme.semanticColors.textTertiary,
    paddingTop: Theme.spacing.xs,
  },
  section: {
    marginBottom: Theme.spacing.xxl,
  },
  sectionLabel: {
    color: Theme.semanticColors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 1.2,
    marginBottom: Theme.spacing.sm,
  },
  languageList: {
    borderTopWidth: Theme.borderWidth.hairline,
    borderTopColor: Theme.semanticColors.borderDefault,
  },
  languageRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: Theme.spacing.md,
    borderBottomWidth: Theme.borderWidth.hairline,
    borderBottomColor: Theme.semanticColors.borderDefault,
  },
  languageRowSelected: {
    borderBottomColor: Theme.semanticColors.brandPrimary,
  },
  languageNative: {
    color: Theme.semanticColors.textPrimary,
  },
  languageName: {
    color: Theme.semanticColors.textMuted,
  },
  avatarGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Theme.spacing.sm,
  },
  avatarCell: {
    width: 52,
    height: 52,
    borderRadius: Theme.borderRadius.md,
    backgroundColor: Theme.semanticColors.surface,
    borderWidth: Theme.borderWidth.thin,
    borderColor: Theme.semanticColors.borderDefault,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarCellSelected: {
    borderColor: Theme.semanticColors.brandPrimary,
    backgroundColor: Theme.semanticColors.surfaceElevated,
  },
  footer: {
    marginTop: Theme.spacing.md,
  },
});
