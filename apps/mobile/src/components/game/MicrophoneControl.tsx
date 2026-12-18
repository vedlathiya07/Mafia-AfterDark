/**
 * Mafia: After Dark - Microphone Control
 * Main microphone mute/unmute button with voice status
 */

import React, { useEffect } from 'react';
import { Box, Icon, Text } from '../primitives';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  Easing,
  interpolateColor,
} from 'react-native-reanimated';
import { Theme, Easings } from '../../theme';

interface MicrophoneControlProps {
  muted: boolean;
  connected: boolean;
  speaking: boolean;
  onToggle: () => void;
  permission: 'public' | 'private' | 'restricted' | 'moderator';
  size?: 'sm' | 'md' | 'lg';
}

export function MicrophoneControl({
  muted,
  connected,
  speaking,
  onToggle,
  permission,
  size = 'md',
}: MicrophoneControlProps): React.ReactElement {
  const pulseScale = useSharedValue(1);
  const ringScale = useSharedValue(0);
  const ringOpacity = useSharedValue(0);
  const buttonScale = useSharedValue(1);

  const animatedButtonStyle = useAnimatedStyle(() => ({
    transform: [{ scale: buttonScale.value }],
  }));

  const animatedPulseStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulseScale.value }],
    opacity: speaking ? interpolateColor(pulseScale.value, [1, 1.2], [0.6, 0]) : 0,
  }));

  const animatedRingStyle = useAnimatedStyle(() => ({
    transform: [{ scale: ringScale.value }],
    opacity: ringOpacity.value,
  }));

  // Speaking animation
  useEffect(() => {
    if (speaking && !muted && connected) {
      pulseScale.value = withTiming(1.3, { duration: 800, easing: Easing.linear }, () => {
        pulseScale.value = withTiming(1, { duration: 800, easing: Easing.linear });
      });
    } else {
      pulseScale.value = 1;
    }
  }, [speaking, muted, connected]);

  // Connection ring animation
  useEffect(() => {
    if (connected) {
      ringScale.value = withTiming(1, { duration: 500, easing: Easings.smoothOut });
      ringOpacity.value = withTiming(0.3, { duration: 500, easing: Easings.smoothOut });
    } else {
      ringScale.value = withTiming(0, { duration: 300, easing: Easings.smoothIn });
      ringOpacity.value = withTiming(0, { duration: 300, easing: Easings.smoothIn });
    }
  }, [connected]);

  // Press animation
  const handlePressIn = () => {
    buttonScale.value = withTiming(0.9, { duration: 100, easing: Easings.smoothIn });
  };

  const handlePressOut = () => {
    buttonScale.value = withSpring(1, { damping: 15, stiffness: 150 });
  };

  const sizes = {
    sm: { button: 48, icon: 'md', label: 'labelXSmall', pulse: 56, ring: 64 },
    md: { button: 64, icon: 'lg', label: 'labelSmall', pulse: 72, ring: 84 },
    lg: { button: 80, icon: 'xl', label: 'labelSmall', pulse: 90, ring: 104 },
  } as const;

  const s = sizes[size];
  const iconSize = s.icon;
  const textVariant = s.label;
  const bgColor = muted
    ? Theme.semanticColors.surfaceOverlay
    : connected
    ? Theme.semanticColors.faction.mafia.primary + '20'
    : Theme.semanticColors.surfaceOverlay;

  const borderColor = muted
    ? Theme.semanticColors.borderDefault
    : connected
    ? Theme.semanticColors.faction.mafia.primary
    : Theme.semanticColors.status.warning;

  const iconColor = muted
    ? Theme.semanticColors.textMuted
    : Theme.semanticColors.faction.mafia.primary;

  const permissionColors = {
    public: Theme.semanticColors.faction.town.primary,
    private: Theme.semanticColors.faction.mafia.primary,
    restricted: Theme.semanticColors.status.warning,
    moderator: Theme.semanticColors.brandPrimary,
  };

  return (
    <Box style={{ alignItems: 'center', gap: Theme.spacing.sm }}>
      {/* Connection ring */}
      <Animated.View style={animatedRingStyle}>
        <Box
          w={s.ring}
          h={s.ring}
          rounded="round"
          style={{
            position: 'absolute',
            borderWidth: 2,
            borderColor: permissionColors[permission],
            opacity: ringOpacity.value,
          }}
        />
      </Animated.View>

      {/* Speaking pulse */}
      <Animated.View style={animatedPulseStyle}>
        <Box
          w={s.pulse}
          h={s.pulse}
          rounded="round"
          style={{
            position: 'absolute',
            backgroundColor: Theme.semanticColors.faction.mafia.primary,
            opacity: 0.3,
          }}
        />
      </Animated.View>

      {/* Main button */}
      <Animated.View style={animatedButtonStyle}>
        <TouchableOpacity
          onPress={onToggle}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          style={{
            width: s.button,
            height: s.button,
            borderRadius: s.button / 2,
            backgroundColor: bgColor,
            borderWidth: 2,
            borderColor: borderColor,
            alignItems: 'center',
            justifyContent: 'center',
            shadowColor: muted ? 'transparent' : Theme.semanticColors.faction.mafia.primary,
            shadowOffset: { width: 0, height: 0 },
            shadowOpacity: muted ? 0 : 0.4,
            shadowRadius: 15,
            elevation: muted ? 0 : 8,
          }}
          accessibilityLabel={muted ? 'Unmute microphone' : 'Mute microphone'}
          accessibilityState={{ selected: !muted }}
        >
          <Icon name={muted ? 'microphone-off' : 'microphone'} size={iconSize} color={iconColor} />
        </TouchableOpacity>
      </Animated.View>

      {/* Status label */}
      <Text
        variant={textVariant}
        style={{
          color: muted
            ? Theme.semanticColors.textMuted
            : connected
            ? Theme.semanticColors.textPrimary
            : Theme.semanticColors.status.warning,
          fontWeight: '600',
          textTransform: 'uppercase',
          letterSpacing: Theme.letterSpacing.wide,
        }}
      >
        {muted ? 'Muted' : connected ? 'Live' : 'Connecting'}
      </Text>

      {/* Permission badge */}
      <Box
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: Theme.spacing.xs,
          paddingHorizontal: Theme.spacing.sm,
          paddingVertical: 2,
          backgroundColor: permissionColors[permission] + '20',
          borderRadius: Theme.borderRadius.xs,
          borderWidth: Theme.borderWidth.hairline,
          borderColor: permissionColors[permission],
        }}
      >
        <Icon
          name={
            permission === 'public' ? 'account-multiple' :
            permission === 'private' ? 'crossbow' :
            permission === 'restricted' ? 'lock' : 'gavel'
          }
          size="xs"
          color={permissionColors[permission]}
        />
        <Text
          variant="labelXSmall"
          style={{ color: permissionColors[permission], fontWeight: '600', textTransform: 'uppercase' }}
        >
          {permission}
        </Text>
      </Box>
    </Box>
  );
}

import { TouchableOpacity } from 'react-native';