/**
 * Mafia: After Dark - Settings Screen
 * Clean structured preferences with hairline separators (no card-per-setting bloat).
 */

import React, { useState } from 'react';
import { View, TouchableOpacity } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import { Text, Button, Icon, Slider, Input, Switch, ScreenContainer } from '../components/primitives';
import { Theme } from '../theme';
import { useProfileStore } from '../store/profileStore';
import { audioService, SOUND_KEYS } from '../services/audioService';
import { changeAppLanguage } from '../localization';
import { moderatorService } from '../services/moderatorService';
import { socketService } from '../services/socketService';
import { SupportedLanguage } from '@mafia-after-dark/shared';

const LANGUAGES: Array<{ code: SupportedLanguage; name: string; nativeName: string }> = [
  { code: 'en', name: 'English', nativeName: 'English' },
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी' },
  { code: 'gu', name: 'Gujarati', nativeName: 'ગુજરાતી' },
];

export function SettingsScreen(): React.ReactElement {
  const navigation = useNavigation();
  const { t } = useTranslation();
  const { audioSettings, updateAudioSettings, profile, updateLanguage } = useProfileStore();
  const [serverUrlInput, setServerUrlInput] = useState(socketService.getServerUrl());
  const [serverSaved, setServerSaved] = useState(false);
  const [showAdvancedConnection, setShowAdvancedConnection] = useState(false);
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
      setServerSaved(true);
      setTimeout(() => setServerSaved(false), 2000);
    }
  };

  const handleVolumeChange = async (key: keyof typeof audioSettings, value: number) => {
    const clampedValue = Math.max(0, Math.min(1, value));
    const newSettings = { ...audioSettings, [key]: clampedValue };
    await updateAudioSettings(newSettings);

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

  return (
    <ScreenContainer
      edges={['top']}
      scroll
      header={
        <View
          style={{
            paddingHorizontal: Theme.spacing.lg,
            paddingTop: Theme.spacing.md,
            paddingBottom: Theme.spacing.md,
            borderBottomWidth: Theme.borderWidth.hairline,
            borderBottomColor: Theme.semanticColors.borderSubtle,
          }}
        >
          <Text variant="screenTitleSmall" color="textPrimary">
            {t('home.settings')}
          </Text>
          <Text variant="bodySmall" color="textSecondary" style={{ marginTop: 2 }}>
            {t('settings.subtitle', { defaultValue: 'Audio, language, accessibility & server connection' })}
          </Text>
        </View>
      }
    >
      <View style={{ gap: Theme.spacing.xl }}>
        {/* Language */}
        <View>
          <Text variant="sectionHeadingSmall" color="brandPrimary" style={{ marginBottom: Theme.spacing.sm }}>
            {t('settings.language')}
          </Text>
          {LANGUAGES.map((lang, idx) => {
            const selected = currentLanguage === lang.code;
            return (
              <TouchableOpacity
                key={lang.code}
                testID={`settings-lang-${lang.code}`}
                onPress={() => handleLanguageChange(lang.code)}
                activeOpacity={0.7}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  paddingVertical: Theme.spacing.md,
                  borderBottomWidth: idx < LANGUAGES.length - 1 ? Theme.borderWidth.hairline : 0,
                  borderBottomColor: Theme.semanticColors.borderSubtle,
                }}
              >
                <View>
                  <Text variant="body" color={selected ? 'brandPrimary' : 'textPrimary'}>
                    {lang.nativeName}
                  </Text>
                  <Text variant="bodyXSmall" color="textMuted">
                    {lang.name}
                  </Text>
                </View>
                {selected ? <Icon name="check" size={18} color="brandPrimary" /> : null}
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Audio & Narration */}
        <View
          style={{
            paddingTop: Theme.spacing.md,
            borderTopWidth: Theme.borderWidth.hairline,
            borderTopColor: Theme.semanticColors.borderSubtle,
            gap: Theme.spacing.md,
          }}
        >
          <Text variant="sectionHeadingSmall" color="brandPrimary">
            {t('settings.audio')}
          </Text>

          <View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
              <Text variant="body" color="textPrimary">{t('settings.musicVolume')}</Text>
              <Text variant="bodySmall" color="textSecondary">
                {Math.round((audioSettings?.musicVolume ?? 0.6) * 100)}%
              </Text>
            </View>
            <Slider
              value={audioSettings?.musicVolume ?? 0.6}
              onValueChange={(v) => handleVolumeChange('musicVolume', v)}
            />
          </View>

          <View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
              <Text variant="body" color="textPrimary">{t('settings.sfxVolume')}</Text>
              <Text variant="bodySmall" color="textSecondary">
                {Math.round((audioSettings?.sfxVolume ?? 0.8) * 100)}%
              </Text>
            </View>
            <Slider
              value={audioSettings?.sfxVolume ?? 0.8}
              onValueChange={(v) => handleVolumeChange('sfxVolume', v)}
            />
          </View>

          <View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
              <Text variant="body" color="textPrimary">{t('settings.moderatorVolume')}</Text>
              <Text variant="bodySmall" color="textSecondary">
                {Math.round((audioSettings?.moderatorVolume ?? 0.9) * 100)}%
              </Text>
            </View>
            <Slider
              value={audioSettings?.moderatorVolume ?? 0.9}
              onValueChange={(v) => handleVolumeChange('moderatorVolume', v)}
            />
          </View>

          <View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
              <Text variant="body" color="textPrimary">{t('settings.voiceVolume')}</Text>
              <Text variant="bodySmall" color="textSecondary">
                {Math.round((audioSettings?.voiceVolume ?? 1.0) * 100)}%
              </Text>
            </View>
            <Slider
              value={audioSettings?.voiceVolume ?? 1.0}
              onValueChange={(v) => handleVolumeChange('voiceVolume', v)}
            />
          </View>

          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingVertical: Theme.spacing.sm,
            }}
          >
            <View style={{ flex: 1, marginRight: Theme.spacing.md }}>
              <Text variant="body" color="textPrimary">{t('settings.reducedMotion')}</Text>
              <Text variant="bodyXSmall" color="textMuted">Minimize transition and reveal animations</Text>
            </View>
            <Switch
              value={audioSettings?.reducedMotion ?? false}
              onValueChange={(val) => updateAudioSettings({ ...audioSettings, reducedMotion: val })}
              accessibilityLabel="Reduced Motion"
            />
          </View>

          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingVertical: Theme.spacing.sm,
            }}
          >
            <View style={{ flex: 1, marginRight: Theme.spacing.md }}>
              <Text variant="body" color="textPrimary">Haptic Feedback</Text>
              <Text variant="bodyXSmall" color="textMuted">Subtle tactile confirmation on actions</Text>
            </View>
            <Switch
              value={audioSettings?.hapticsEnabled ?? true}
              onValueChange={(val) => updateAudioSettings({ ...audioSettings, hapticsEnabled: val })}
              accessibilityLabel="Haptic Feedback"
            />
          </View>

          <Button
            variant="secondary"
            size="sm"
            label="Test Audio Cue"
            icon={<Icon name="volume-high" size={16} color="textPrimary" />}
            onPress={() => {
              audioService.playSfx(SOUND_KEYS.BUTTON_PRESS).catch(() => {});
            }}
          />
        </View>

        {/* Advanced Connection Settings (collapsible for developer/LAN overrides) */}
        <View
          style={{
            paddingTop: Theme.spacing.md,
            borderTopWidth: Theme.borderWidth.hairline,
            borderTopColor: Theme.semanticColors.borderSubtle,
            gap: Theme.spacing.md,
          }}
        >
          <TouchableOpacity
            onPress={() => setShowAdvancedConnection((prev) => !prev)}
            activeOpacity={0.7}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              minHeight: 44,
            }}
          >
            <View>
              <Text variant="sectionHeadingSmall" color="brandPrimary">
                Advanced Connection Settings
              </Text>
              <Text variant="bodyXSmall" color="textMuted">
                Optional custom server address for local QA testing
              </Text>
            </View>
            <Icon
              name={showAdvancedConnection ? 'chevron-up' : 'chevron-down'}
              size={20}
              color="textSecondary"
            />
          </TouchableOpacity>

          {showAdvancedConnection ? (
            <View style={{ gap: Theme.spacing.md }}>
              <Input
                label="Server URL"
                placeholder="https://your-server.onrender.com"
                value={serverUrlInput}
                onChangeText={setServerUrlInput}
                autoCapitalize="none"
                autoCorrect={false}
              />
              <Button
                variant="secondary"
                size="md"
                label={serverSaved ? 'Server URL Updated' : 'Save Server URL'}
                onPress={handleSaveServerUrl}
              />
            </View>
          ) : null}
        </View>

        {/* Dev-only Icon Diagnostic */}
        {__DEV__ ? (
          <View
            style={{
              paddingTop: Theme.spacing.md,
              borderTopWidth: Theme.borderWidth.hairline,
              borderTopColor: Theme.semanticColors.borderSubtle,
            }}
          >
            <Button
              variant="ghost"
              size="sm"
              label="Open Icon Registry Diagnostic (Dev)"
              onPress={() => navigation.navigate('IconDiagnostic')}
            />
          </View>
        ) : null}
      </View>
    </ScreenContainer>
  );
}

export default SettingsScreen;
