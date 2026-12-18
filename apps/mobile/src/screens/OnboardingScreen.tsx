/**
 * Mafia: After Dark - Onboarding Screen
 * Minimal onboarding: nickname, avatar, language
 */

import React, { useState, useRef } from 'react';
import { View, Keyboard, ScrollView } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  Easing,
  interpolateColor,
} from 'react-native-reanimated';
import { Box, Text, Input, Button, Icon, Avatar } from '../components/primitives';
import { Theme, AnimationPresets, Easings } from '../theme';
import { useProfileStore } from '../store/profileStore';
import { useNavigation } from '@react-navigation/native';
import { useFocusEffect } from '@react-navigation/native';

const AVATARS = [
  '🕴️', '🕵️', '👮', '🎭', '🤵', '👩‍💼', '🧙', '🦸',
  '🦹', '👻', '🎩', '🕶️', '🧥', '🎪', '🃏', '🎲',
];

const LANGUAGES = [
  { code: 'en', name: 'English', nativeName: 'English' },
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी' },
  { code: 'gu', name: 'Gujarati', nativeName: 'ગુજરાતી' },
];

export function OnboardingScreen(): React.ReactElement {
  const navigation = useNavigation();
  const { initializeProfile, updateLanguage } = useProfileStore();
  const [step, setStep] = useState(0);
  const [nickname, setNickname] = useState('');
  const [avatarIndex, setAvatarIndex] = useState(0);
  const [language, setLanguage] = useState('en');
  const [error, setError] = useState('');

  const stepOpacity = useSharedValue(1);
  const stepTranslateX = useSharedValue(0);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: stepOpacity.value,
    transform: [{ translateX: stepTranslateX.value }],
  }));

  useFocusEffect(React.useCallback(() => {
    // Reset animation on focus
    stepOpacity.value = withTiming(1, { duration: AnimationPresets.screenPush.duration, easing: AnimationPresets.screenPush.easing });
    stepTranslateX.value = withSpring(0, AnimationPresets.screenPush);
    return () => {};
  }, []));

  const goNext = () => {
    Keyboard.dismiss();

    if (step === 0) {
      if (!nickname.trim()) {
        setError('Please enter a nickname');
        return;
      }
      if (nickname.trim().length < 2) {
        setError('Nickname must be at least 2 characters');
        return;
      }
      if (nickname.trim().length > 20) {
        setError('Nickname must be less than 20 characters');
        return;
      }
      setError('');
      animateStepTransition(1);
    } else if (step === 1) {
      animateStepTransition(2);
    } else if (step === 2) {
      // Complete onboarding
      initializeProfile(nickname.trim(), AVATARS[avatarIndex]);
      updateLanguage(language as any);
      navigation.navigate('Home');
    }
  };

  const goBack = () => {
    if (step > 0) {
      animateStepTransition(step - 1, true);
    }
  };

  const animateStepTransition = (newStep: number, reverse = false) => {
    stepOpacity.value = withTiming(0, { duration: 200, easing: Easings.smoothIn });
    stepTranslateX.value = withTiming(reverse ? -50 : 50, { duration: 200, easing: Easings.smoothIn });

    setTimeout(() => {
      setStep(newStep);
      stepTranslateX.value = reverse ? 50 : -50;
      stepOpacity.value = withTiming(1, { duration: 300, easing: Easings.smoothOut });
      stepTranslateX.value = withSpring(0, AnimationPresets.screenPush);
    }, 200);
  };

  const steps = [
    renderNicknameStep,
    renderAvatarStep,
    renderLanguageStep,
  ];

  return (
    <View style={{ flex: 1, backgroundColor: Theme.semanticColors.background }}>
      <Box style={{ flex: 1, paddingHorizontal: Theme.spacing.xl, paddingVertical: Theme.spacing.xl }}>
        {/* Progress indicator */}
        <Box style={{ flexDirection: 'row', gap: Theme.spacing.sm, marginBottom: Theme.spacing.xxl, justifyContent: 'center' }}>
          {steps.map((_, i) => (
            <Animated.View
              key={i}
              style={[
                {
                  width: i === step ? 32 : 8,
                  height: 8,
                  borderRadius: 4,
                  backgroundColor: i <= step ? Theme.semanticColors.brandPrimary : Theme.semanticColors.borderDefault,
                },
              ]}
            />
          ))}
        </Box>

        {/* Step content */}
        <Animated.View style={animatedStyle}>
          {steps[step]()}
        </Animated.View>

        {/* Navigation buttons */}
        <Box style={{ marginTop: Theme.spacing.xxl, flexDirection: 'row', justifyContent: 'space-between' }}>
          <Button
            variant="ghost"
            size="md"
            label={step === 0 ? 'Skip' : 'Back'}
            onPress={step === 0 ? () => { initializeProfile('Player'); navigation.navigate('Home'); } : goBack}
            disabled={step === 0}
          />
          <Button
            variant="primary"
            size="lg"
            label={step === steps.length - 1 ? 'Begin' : 'Continue'}
            onPress={goNext}
            disabled={step === 0 && !nickname.trim()}
          />
        </Box>

        {error && (
          <Box
            style={{
              marginTop: Theme.spacing.md,
              padding: Theme.spacing.md,
              backgroundColor: Theme.semanticColors.status.error + '20',
              borderRadius: Theme.borderRadius.md,
              borderWidth: Theme.borderWidth.thin,
              borderColor: Theme.semanticColors.status.error,
            }}
          >
            <Text variant="bodySmall" style={{ color: Theme.semanticColors.status.error, textAlign: 'center' }}>
              {error}
            </Text>
          </Box>
        )}
      </Box>
    </View>
  );

  function renderNicknameStep() {
    return (
      <Box style={{ alignItems: 'center' }}>
        <Text variant="screenTitle" style={{ textAlign: 'center', marginBottom: Theme.spacing.xs }}>
          Enter the Shadows
        </Text>
        <Text variant="body" style={{ color: Theme.semanticColors.textTertiary, textAlign: 'center', marginBottom: Theme.spacing.xxl }}>
          What should we call you in the city?
        </Text>
        <Input
          label="Nickname"
          placeholder="Enter your name"
          value={nickname}
          onChangeText={setNickname}
          autoCapitalize="words"
          maxLength={20}
          style={{ width: '100%', maxWidth: 300 }}
          autoFocus={true}
        />
      </Box>
    );
  }

  function renderAvatarStep() {
    return (
      <Box style={{ alignItems: 'center' }}>
        <Text variant="screenTitle" style={{ textAlign: 'center', marginBottom: Theme.spacing.xs }}>
          Choose Your Face
        </Text>
        <Text variant="body" style={{ color: Theme.semanticColors.textTertiary, textAlign: 'center', marginBottom: Theme.spacing.xxl }}>
          How will the city recognize you?
        </Text>

        <Box
          w={120}
          h={120}
          rounded="round"
          bg="surfaceElevated"
          align="center"
          justify="center"
          style={{
            marginBottom: Theme.spacing.xl,
            borderWidth: 3,
            borderColor: Theme.semanticColors.brandPrimary,
            shadowColor: Theme.semanticColors.brandPrimary,
            shadowOffset: { width: 0, height: 0 },
            shadowOpacity: 0.3,
            shadowRadius: 20,
            elevation: 10,
          }}
        >
          <Text style={{ fontSize: 60 }}>{AVATARS[avatarIndex]}</Text>
        </Box>

        <Box style={{ width: '100%', marginBottom: Theme.spacing.lg }}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: Theme.spacing.lg, gap: Theme.spacing.md }}
          >
            {AVATARS.map((emoji, i) => (
              <TouchableOpacity
                key={i}
                onPress={() => setAvatarIndex(i)}
                style={{
                  width: 70,
                  height: 70,
                  borderRadius: 35,
                  backgroundColor: i === avatarIndex ? Theme.semanticColors.brandPrimary + '30' : Theme.semanticColors.surfaceElevated,
                  borderWidth: i === avatarIndex ? 3 : 1,
                  borderColor: i === avatarIndex ? Theme.semanticColors.brandPrimary : Theme.semanticColors.borderDefault,
                  alignItems: 'center',
                  justifyContent: 'center',
                  transform: [{ scale: i === avatarIndex ? 1.1 : 1 }],
                }}
              >
                <Text style={{ fontSize: 32 }}>{emoji}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </Box>
      </Box>
    );
  }

  function renderLanguageStep() {
    return (
      <Box style={{ alignItems: 'center' }}>
        <Text variant="screenTitle" style={{ textAlign: 'center', marginBottom: Theme.spacing.xs }}>
          Select Language
        </Text>
        <Text variant="body" style={{ color: Theme.semanticColors.textTertiary, textAlign: 'center', marginBottom: Theme.spacing.xxl }}>
          Choose your preferred language
        </Text>

        <Box style={{ width: '100%', gap: Theme.spacing.md }}>
          {LANGUAGES.map((lang) => (
            <TouchableOpacity
              key={lang.code}
              onPress={() => setLanguage(lang.code)}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                padding: Theme.spacing.md,
                backgroundColor: language === lang.code ? Theme.semanticColors.brandPrimary + '20' : Theme.semanticColors.surfaceElevated,
                borderRadius: Theme.borderRadius.md,
                borderWidth: language === lang.code ? 2 : 1,
                borderColor: language === lang.code ? Theme.semanticColors.brandPrimary : Theme.semanticColors.borderDefault,
              }}
            >
              <Box
                w={44}
                h={44}
                rounded="round"
                bg={language === lang.code ? 'brandPrimary' : 'surfaceOverlay'}
                align="center"
                justify="center"
                style={{ marginRight: Theme.spacing.md }}
              >
                <Text variant="labelSmall" style={{ color: language === lang.code ? Theme.semanticColors.textInverse : Theme.semanticColors.textSecondary }}>
                  {lang.code.toUpperCase()}
                </Text>
              </Box>
              <Box flex={1}>
                <Text variant="body" style={{ color: Theme.semanticColors.textPrimary }}>
                  {lang.name}
                </Text>
                <Text variant="bodySmall" style={{ color: Theme.semanticColors.textMuted }}>
                  {lang.nativeName}
                </Text>
              </Box>
              {language === lang.code && (
                <Icon name="check" size="md" color="brandPrimary" />
              )}
            </TouchableOpacity>
          ))}
        </Box>
      </Box>
    );
  }
}

// Import TouchableOpacity
import { TouchableOpacity } from 'react-native';