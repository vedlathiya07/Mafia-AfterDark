/**
 * Mafia: After Dark - Settings Screen
 * Configuration for audio, accessibility, and preferences
 */

import React, { useEffect, useRef } from 'react';
import { View, ScrollView, StyleSheet, StatusBar, Switch } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  withDelay,
  Easing,
} from 'react-native-reanimated';
import { Box, Text, Button, Icon, Card, Slider, Input } from '../components/primitives';
import { Theme, AnimationPresets, Easings } from '../theme';
import { useProfileStore } from '../store/profileStore';
import { audioService, SOUND_KEYS } from '../services/audioService';
import { changeAppLanguage } from '../localization';
import { moderatorService } from '../services/moderatorService';
import { socketService } from '../services/socketService';
import { SupportedLanguage } from '@mafia-after-dark/shared';

export function SettingsScreen(): React.ReactElement {
  const { audioSettings, updateAudioSettings, profile, updateLanguage } = useProfileStore();
  const [serverUrlInput, setServerUrlInput] = React.useState(socketService.getServerUrl());
  const currentLanguage = profile?.language || 'en';

  const handleLanguageChange = (code: SupportedLanguage) => {
    updateLanguage(code);
    changeAppLanguage(code).catch(() => {});
    moderatorService.setLanguage(code);
  };

  const handleSaveServerUrl = () => {
    const trimmed = serverUrlInput.trim();
    if (trimmed) {
      socketService.setServerUrl(trimmed);
    }
  };

  const bgOpacity = useSharedValue(0);
  const sectionsOpacity = useSharedValue(0);
  const sectionsTranslateY = useSharedValue(30);

  const animatedBgStyle = useAnimatedStyle(() => ({ opacity: bgOpacity.value }));
  const animatedSectionsStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: sectionsTranslateY.value }],
    opacity: sectionsOpacity.value,
  }));

  useEffect(() => {
    bgOpacity.value = withTiming(1, { duration: 400, easing: Easings.smoothOut });
    sectionsTranslateY.value = withDelay(200, withSpring(0, { damping: 18, stiffness: 150 }));
    sectionsOpacity.value = withDelay(200, withTiming(1, { duration: 500, easing: Easings.smoothOut }));
  }, []);

  const handleVolumeChange = async (key: keyof typeof audioSettings, value: number) => {
    const clampedValue = Math.max(0, Math.min(1, value));
    const newSettings = { ...audioSettings, [key]: clampedValue };
    await updateAudioSettings(newSettings);

    // Apply to audio service
    switch (key) {
      case 'musicVolume':
        await audioService.setMusicVolume(clampedValue);
        break;
      case 'sfxVolume':
        await audioService.setSfxVolume(clampedValue);
        break;
      case 'moderatorVolume':
        await audioService.setNarrationVolume(clampedValue);
        break;
      case 'voiceVolume':
        await audioService.setVoiceVolume(clampedValue);
        break;
    }
  };

  const handleTestSound = async (soundKey: string) => {
    await audioService.playSfx(soundKey);
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={Theme.semanticColors.background} translucent />

      <Animated.View style={[animatedBgStyle, styles.background]}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Audio Settings */}
          <Animated.View style={animatedSectionsStyle}>
            <Box style={styles.sectionCard}>
              <Box style={{ flexDirection: 'row', alignItems: 'center', gap: Theme.spacing.md, marginBottom: Theme.spacing.lg }}>
                <Box
                  w={44}
                  h={44}
                  rounded="round"
                  bg={Theme.semanticColors.brandPrimary + '15'}
                  align="center"
                  justify="center"
                >
                  <Icon name="volume-high" size="xl" color="brandPrimary" />
                </Box>
                <Text variant="sectionHeading" style={{ color: Theme.semanticColors.textPrimary }}>
                  Audio
                </Text>
              </Box>

              <Box style={styles.volumeControl}>
                <Box style={styles.volumeLabel}>
                  <Icon name="music" size="md" color="textSecondary" />
                  <Text variant="body" style={{ color: Theme.semanticColors.textPrimary, marginLeft: Theme.spacing.sm, flex: 1 }}>
                    Music Volume
                  </Text>
                  <Text variant="labelSmall" style={{ color: Theme.semanticColors.textMuted }}>
                    {Math.round(audioSettings.musicVolume * 100)}%
                  </Text>
                </Box>
                <Slider
                  value={audioSettings.musicVolume}
                  onValueChange={(v) => handleVolumeChange('musicVolume', v)}
                  min={0}
                  max={1}
                  step={0.05}
                  trackColor={{ active: Theme.semanticColors.brandPrimary, inactive: Theme.semanticColors.borderDefault }}
                  thumbColor={Theme.semanticColors.brandPrimary}
                  style={styles.slider}
                />
                <Button
                  variant="ghost"
                  size="sm"
                  label="Test"
                  onPress={() => handleTestSound(SOUND_KEYS.MUSIC_LOBBY)}
                />
              </Box>

              <Box style={styles.volumeControl}>
                <Box style={styles.volumeLabel}>
                  <Icon name="bell-ring" size="md" color="textSecondary" />
                  <Text variant="body" style={{ color: Theme.semanticColors.textPrimary, marginLeft: Theme.spacing.sm, flex: 1 }}>
                    Sound Effects
                  </Text>
                  <Text variant="labelSmall" style={{ color: Theme.semanticColors.textMuted }}>
                    {Math.round(audioSettings.sfxVolume * 100)}%
                  </Text>
                </Box>
                <Slider
                  value={audioSettings.sfxVolume}
                  onValueChange={(v) => handleVolumeChange('sfxVolume', v)}
                  min={0}
                  max={1}
                  step={0.05}
                  trackColor={{ active: Theme.semanticColors.faction.town.primary, inactive: Theme.semanticColors.borderDefault }}
                  thumbColor={Theme.semanticColors.faction.town.primary}
                  style={styles.slider}
                />
                <Button
                  variant="ghost"
                  size="sm"
                  label="Test"
                  onPress={() => handleTestSound(SOUND_KEYS.BUTTON_PRESS)}
                />
              </Box>

              <Box style={styles.volumeControl}>
                <Box style={styles.volumeLabel}>
                  <Icon name="account-voice" size="md" color="textSecondary" />
                  <Text variant="body" style={{ color: Theme.semanticColors.textPrimary, marginLeft: Theme.spacing.sm, flex: 1 }}>
                    Moderator Narration
                  </Text>
                  <Text variant="labelSmall" style={{ color: Theme.semanticColors.textMuted }}>
                    {Math.round(audioSettings.moderatorVolume * 100)}%
                  </Text>
                </Box>
                <Slider
                  value={audioSettings.moderatorVolume}
                  onValueChange={(v) => handleVolumeChange('moderatorVolume', v)}
                  min={0}
                  max={1}
                  step={0.05}
                  trackColor={{ active: Theme.semanticColors.faction.neutral.primary, inactive: Theme.semanticColors.borderDefault }}
                  thumbColor={Theme.semanticColors.faction.neutral.primary}
                  style={styles.slider}
                />
                <Button
                  variant="ghost"
                  size="sm"
                  label="Test"
                  onPress={() => handleTestSound(SOUND_KEYS.MOD_GAME_START)}
                />
              </Box>

              <Box style={styles.volumeControl}>
                <Box style={styles.volumeLabel}>
                  <Icon name="microphone" size="md" color="textSecondary" />
                  <Text variant="body" style={{ color: Theme.semanticColors.textPrimary, marginLeft: Theme.spacing.sm, flex: 1 }}>
                    Voice Chat Playback
                  </Text>
                  <Text variant="labelSmall" style={{ color: Theme.semanticColors.textMuted }}>
                    {Math.round(audioSettings.voiceVolume * 100)}%
                  </Text>
                </Box>
                <Slider
                  value={audioSettings.voiceVolume}
                  onValueChange={(v) => handleVolumeChange('voiceVolume', v)}
                  min={0}
                  max={1}
                  step={0.05}
                  trackColor={{ active: Theme.semanticColors.faction.mafia.primary, inactive: Theme.semanticColors.borderDefault }}
                  thumbColor={Theme.semanticColors.faction.mafia.primary}
                  style={styles.slider}
                />
              </Box>
            </Box>
          </Animated.View>

          {/* Voice Settings */}
          <Animated.View style={animatedSectionsStyle}>
            <Box style={styles.sectionCard}>
              <Box style={{ flexDirection: 'row', alignItems: 'center', gap: Theme.spacing.md, marginBottom: Theme.spacing.lg }}>
                <Box
                  w={44}
                  h={44}
                  rounded="round"
                  bg={Theme.semanticColors.faction.mafia.primary + '15'}
                  align="center"
                  justify="center"
                >
                  <Icon name="microphone" size="xl" color="faction-mafia-primary" />
                </Box>
                <Text variant="sectionHeading" style={{ color: Theme.semanticColors.textPrimary }}>
                  Voice Communication
                </Text>
              </Box>

              <SettingToggle
                title="Auto Join Voice"
                description="Automatically connect to voice chat when entering a room"
                value={true}
                onChange={() => {}}
              />

              <SettingToggle
                title="Push to Talk"
                description="Hold to speak instead of voice activation"
                value={false}
                onChange={() => {}}
              />

              <SettingToggle
                title="Noise Suppression"
                description="Filter background noise during voice chat"
                value={true}
                onChange={() => {}}
              />

              <SettingToggle
                title="Echo Cancellation"
                description="Remove audio echo from voice chat"
                value={true}
                onChange={() => {}}
              />

              <SettingItem
                title="Audio Output"
                description="Speaker"
                trailing={
                  <Box style={{ flexDirection: 'row', alignItems: 'center', gap: Theme.spacing.sm }}>
                    <Icon name="speaker" size="md" color="textSecondary" />
                    <Icon name="chevron-right" size="sm" color="textMuted" />
                  </Box>
                }
                onPress={() => {}}
              />

              <SettingItem
                title="Input Device"
                description="Default"
                trailing={
                  <Box style={{ flexDirection: 'row', alignItems: 'center', gap: Theme.spacing.sm }}>
                    <Icon name="microphone" size="md" color="textSecondary" />
                    <Icon name="chevron-right" size="sm" color="textMuted" />
                  </Box>
                }
                onPress={() => {}}
              />
            </Box>
          </Animated.View>

          {/* Accessibility */}
          <Animated.View style={animatedSectionsStyle}>
            <Box style={styles.sectionCard}>
              <Box style={{ flexDirection: 'row', alignItems: 'center', gap: Theme.spacing.md, marginBottom: Theme.spacing.lg }}>
                <Box
                  w={44}
                  h={44}
                  rounded="round"
                  bg={Theme.semanticColors.faction.neutral.primary + '15'}
                  align="center"
                  justify="center"
                >
                  <Icon name="human-handsup" size="xl" color="faction-neutral-primary" />
                </Box>
                <Text variant="sectionHeading" style={{ color: Theme.semanticColors.textPrimary }}>
                  Accessibility
                </Text>
              </Box>

              <SettingToggle
                title="Reduced Motion"
                description="Minimize animations and transitions"
                value={false}
                onChange={() => {}}
              />

              <SettingToggle
                title="High Contrast"
                description="Increase color contrast for better visibility"
                value={false}
                onChange={() => {}}
              />

              <SettingToggle
                title="Larger Text"
                description="Increase text size throughout the app"
                value={false}
                onChange={() => {}}
              />

              <SettingItem
                title="Animation Intensity"
                description="Normal"
                trailing={
                  <Box style={{ flexDirection: 'row', alignItems: 'center', gap: Theme.spacing.sm }}>
                    <Text variant="labelSmall" style={{ color: Theme.semanticColors.textSecondary }}>Normal</Text>
                    <Icon name="chevron-right" size="sm" color="textMuted" />
                  </Box>
                }
                onPress={() => {}}
              />
            </Box>
          </Animated.View>

          {/* Language & Localization */}
          <Animated.View style={animatedSectionsStyle}>
            <Box style={styles.sectionCard}>
              <Box style={{ flexDirection: 'row', alignItems: 'center', gap: Theme.spacing.md, marginBottom: Theme.spacing.lg }}>
                <Box
                  w={44}
                  h={44}
                  rounded="round"
                  bg={Theme.semanticColors.faction.town.primary + '15'}
                  align="center"
                  justify="center"
                >
                  <Icon name="translate" size="xl" color="faction-town-primary" />
                </Box>
                <Text variant="sectionHeading" style={{ color: Theme.semanticColors.textPrimary }}>
                  Language
                </Text>
              </Box>

              <SettingItem
                title="English"
                description="Default"
                trailing={
                  <Box style={{ flexDirection: 'row', alignItems: 'center', gap: Theme.spacing.sm }}>
                    {currentLanguage === 'en' ? (
                      <Icon name="check" size="md" color="brandPrimary" />
                    ) : (
                      <Icon name="chevron-right" size="sm" color="textMuted" />
                    )}
                  </Box>
                }
                onPress={() => handleLanguageChange('en')}
              />

              <SettingItem
                title="हिन्दी (Hindi)"
                description="हिंदी"
                trailing={
                  <Box style={{ flexDirection: 'row', alignItems: 'center', gap: Theme.spacing.sm }}>
                    {currentLanguage === 'hi' ? (
                      <Icon name="check" size="md" color="brandPrimary" />
                    ) : (
                      <Icon name="chevron-right" size="sm" color="textMuted" />
                    )}
                  </Box>
                }
                onPress={() => handleLanguageChange('hi')}
              />

              <SettingItem
                title="ગુજરાતી (Gujarati)"
                description="ગુજરાતી"
                trailing={
                  <Box style={{ flexDirection: 'row', alignItems: 'center', gap: Theme.spacing.sm }}>
                    {currentLanguage === 'gu' ? (
                      <Icon name="check" size="md" color="brandPrimary" />
                    ) : (
                      <Icon name="chevron-right" size="sm" color="textMuted" />
                    )}
                  </Box>
                }
                onPress={() => handleLanguageChange('gu')}
              />
            </Box>
          </Animated.View>

          {/* Connection Settings */}
          <Animated.View style={animatedSectionsStyle}>
            <Box style={styles.sectionCard}>
              <Text variant="sectionHeading" style={{ color: Theme.semanticColors.textPrimary, marginBottom: Theme.spacing.md }}>
                Server Connection
              </Text>
              <Input
                label="Server URL"
                placeholder="http://192.168.1.x:3000"
                value={serverUrlInput}
                onChangeText={setServerUrlInput}
                autoCapitalize="none"
                autoCorrect={false}
              />
              <Box style={{ marginTop: Theme.spacing.md }}>
                <Button variant="secondary" size="sm" label="Save Server URL" onPress={handleSaveServerUrl} />
              </Box>
            </Box>
          </Animated.View>

          {/* Data Management */}
          <Animated.View style={animatedSectionsStyle}>
            <Box style={styles.sectionCard}>
              <Box style={{ flexDirection: 'row', alignItems: 'center', gap: Theme.spacing.md, marginBottom: Theme.spacing.lg }}>
                <Box
                  w={44}
                  h={44}
                  rounded="round"
                  bg={Theme.semanticColors.status.warning + '15'}
                  align="center"
                  justify="center"
                >
                  <Icon name="database" size="xl" color="status-warning" />
                </Box>
                <Text variant="sectionHeading" style={{ color: Theme.semanticColors.textPrimary }}>
                  Data Management
                </Text>
              </Box>

              <SettingItem
                title="Export Data"
                description="Save profile, stats, and history to file"
                trailing={
                  <Icon name="download" size="md" color="textSecondary" />
                }
                onPress={() => {}}
              />

              <SettingItem
                title="Import Data"
                description="Restore from a backup file"
                trailing={
                  <Icon name="upload" size="md" color="textSecondary" />
                }
                onPress={() => {}}
              />

              <SettingItem
                title="Clear All Data"
                description="Permanently delete local profile and history"
                trailing={
                  <Icon name="trash-can" size="md" color="status-error" />
                }
                onPress={() => {}}
                destructive={true}
              />
            </Box>
          </Animated.View>

          {/* About */}
          <Animated.View style={animatedSectionsStyle}>
            <Box style={styles.sectionCard}>
              <Box style={{ flexDirection: 'row', alignItems: 'center', gap: Theme.spacing.md, marginBottom: Theme.spacing.lg }}>
                <Box
                  w={44}
                  h={44}
                  rounded="round"
                  bg={Theme.semanticColors.brandPrimary + '15'}
                  align="center"
                  justify="center"
                >
                  <Icon name="information" size="xl" color="brandPrimary" />
                </Box>
                <Text variant="sectionHeading" style={{ color: Theme.semanticColors.textPrimary }}>
                  About
                </Text>
              </Box>

              <Box style={styles.aboutItem}>
                <Text variant="body" style={{ color: Theme.semanticColors.textSecondary }}>
                  Version
                </Text>
                <Text variant="body" style={{ color: Theme.semanticColors.textPrimary, fontWeight: '600' }}>
                  1.0.0
                </Text>
              </Box>

              <Box style={styles.aboutItem}>
                <Text variant="body" style={{ color: Theme.semanticColors.textSecondary }}>
                  Build
                </Text>
                <Text variant="body" style={{ color: Theme.semanticColors.textPrimary, fontWeight: '600' }}>
                  1
                </Text>
              </Box>

              <Box style={styles.aboutItem}>
                <Text variant="body" style={{ color: Theme.semanticColors.textSecondary }}>
                  Engine
                </Text>
                <Text variant="body" style={{ color: Theme.semanticColors.textPrimary, fontWeight: '600' }}>
                  React Native 0.74.5
                </Text>
              </Box>

              <SettingItem
                title="How to Play"
                description="Learn the rules and strategies"
                trailing={
                  <Icon name="help-circle" size="md" color="textSecondary" />
                }
                onPress={() => {}}
              />

              <SettingItem
                title="Privacy Policy"
                description="View our data practices"
                trailing={
                  <Icon name="database" size="md" color="textSecondary" />
                }
                onPress={() => {}}
              />

              <SettingItem
                title="Credits"
                description="Acknowledgments and licenses"
                trailing={
                  <Icon name="account-group" size="md" color="textSecondary" />
                }
                onPress={() => {}}
              />
            </Box>
          </Animated.View>

          <Box h={Theme.spacing.xxxl} />
        </ScrollView>
      </Animated.View>
    </View>
  );
}

interface SettingToggleProps {
  title: string;
  description: string;
  value: boolean;
  onChange: (value: boolean) => void;
}

function SettingToggle({ title, description, value, onChange }: SettingToggleProps) {
  return (
    <Box style={styles.settingRow}>
      <Box style={{ flex: 1 }}>
        <Text variant="body" style={{ color: Theme.semanticColors.textPrimary }}>
          {title}
        </Text>
        <Text variant="labelSmall" style={{ color: Theme.semanticColors.textMuted, marginTop: 2 }}>
          {description}
        </Text>
      </Box>
      <Switch
        value={value}
        onValueChange={onChange}
        thumbColor={value ? Theme.semanticColors.brandPrimary : Theme.semanticColors.textMuted}
        trackColor={{ false: Theme.semanticColors.borderDefault, true: Theme.semanticColors.brandPrimary + '40' }}
      />
    </Box>
  );
}

interface SettingItemProps {
  title: string;
  description: string;
  trailing?: React.ReactNode;
  onPress: () => void;
  destructive?: boolean;
}

function SettingItem({ title, description, trailing, onPress, destructive = false }: SettingItemProps) {
  return (
    <TouchableOpacity
      onPress={onPress}
      style={styles.settingItem}
      activeOpacity={0.7}
    >
      <Box style={{ flex: 1 }}>
        <Text variant="body" style={{ color: destructive ? Theme.semanticColors.status.error : Theme.semanticColors.textPrimary }}>
          {title}
        </Text>
        <Text variant="labelSmall" style={{ color: Theme.semanticColors.textMuted, marginTop: 2 }}>
          {description}
        </Text>
      </Box>
      {trailing}
      <Icon name="chevron-right" size="sm" color="textMuted" />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Theme.semanticColors.background,
  },
  background: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: Theme.spacing.lg,
    paddingBottom: Theme.spacing.xxxl,
  },
  sectionCard: {
    padding: Theme.spacing.lg,
    backgroundColor: Theme.semanticColors.surface,
    borderRadius: Theme.borderRadius.xl,
    borderWidth: Theme.borderWidth.thin,
    borderColor: Theme.semanticColors.borderDefault,
    marginBottom: Theme.spacing.lg,
  },
  volumeControl: {
    marginBottom: Theme.spacing.xl,
  },
  volumeLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Theme.spacing.md,
    marginBottom: Theme.spacing.md,
  },
  slider: {
    flex: 1,
    marginRight: Theme.spacing.md,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Theme.spacing.md,
    borderBottomWidth: Theme.borderWidth.hairline,
    borderBottomColor: Theme.semanticColors.borderDefault,
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: Theme.spacing.md,
    borderBottomWidth: Theme.borderWidth.hairline,
    borderBottomColor: Theme.semanticColors.borderDefault,
  },
  aboutItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: Theme.spacing.md,
    borderBottomWidth: Theme.borderWidth.hairline,
    borderBottomColor: Theme.semanticColors.borderDefault,
  },
});

import { TouchableOpacity } from 'react-native';