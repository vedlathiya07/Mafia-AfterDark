/**
 * Mafia: After Dark - Shared Gameplay Control Bar
 * Unified 3-column bottom bar across all gameplay phases:
 * 1. Microphone (Unmute / Mute / Connecting / Restricted / Reconnecting / Permission)
 * 2. Chat (with subtle unread dot)
 * 3. My Role (confidential dossier trigger)
 *
 * Design rules:
 * - Single continuous dark surface with subtle top separator
 * - No individual button cards, no pills, no capsule badges, no displaced circles
 * - Consistent 24dp icons, 13-14sp labels, >= 48dp touch targets
 */

import React, { useEffect, useState } from 'react';
import { TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { useTranslation } from 'react-i18next';
import { Icon, Text } from '../primitives';
import { Theme } from '../../theme';

export type MicControlState =
  | 'unmuted'
  | 'muted'
  | 'connecting'
  | 'restricted'
  | 'reconnecting'
  | 'permission-required';

export interface GameplayControlBarProps {
  micMuted: boolean;
  micConnected: boolean;
  micSpeaking: boolean;
  voicePermission: 'public' | 'private' | 'restricted' | 'moderator';
  voiceConnectionState?: 'idle' | 'connecting' | 'connected' | 'reconnecting' | 'permission-required' | 'restricted' | 'unavailable' | 'error';
  unreadChatCount: number;
  hasRole: boolean;
  onToggleMic: () => void;
  onOpenChat: () => void;
  onOpenRole: () => void;
  reducedMotion?: boolean;
}

function resolveMicState(props: GameplayControlBarProps): MicControlState {
  if (props.voicePermission === 'restricted' || props.voiceConnectionState === 'restricted') {
    return 'restricted';
  }
  if (props.voiceConnectionState === 'permission-required') {
    return 'permission-required';
  }
  if (props.voiceConnectionState === 'connecting') {
    return 'connecting';
  }
  if (props.voiceConnectionState === 'reconnecting') {
    return 'reconnecting';
  }
  if (!props.micConnected && props.micMuted) {
    return 'muted';
  }
  return props.micMuted ? 'muted' : 'unmuted';
}

function VoiceWaveform({ active, reducedMotion }: { active: boolean; reducedMotion: boolean }): React.ReactElement | null {
  const b1 = useSharedValue(0.4);
  const b2 = useSharedValue(0.8);
  const b3 = useSharedValue(0.5);

  useEffect(() => {
    if (active && !reducedMotion) {
      b1.value = withRepeat(
        withSequence(withTiming(1, { duration: 220 }), withTiming(0.35, { duration: 220 })),
        -1,
        true
      );
      b2.value = withRepeat(
        withSequence(withTiming(0.4, { duration: 180 }), withTiming(1, { duration: 180 })),
        -1,
        true
      );
      b3.value = withRepeat(
        withSequence(withTiming(0.95, { duration: 250 }), withTiming(0.3, { duration: 250 })),
        -1,
        true
      );
    } else {
      b1.value = 0.4;
      b2.value = 0.7;
      b3.value = 0.5;
    }
  }, [active, reducedMotion, b1, b2, b3]);

  const s1 = useAnimatedStyle(() => ({ transform: [{ scaleY: b1.value }] }));
  const s2 = useAnimatedStyle(() => ({ transform: [{ scaleY: b2.value }] }));
  const s3 = useAnimatedStyle(() => ({ transform: [{ scaleY: b3.value }] }));

  if (!active) return null;

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2, height: 14, marginLeft: 4 }}>
      <Animated.View style={[{ width: 2.5, height: 12, backgroundColor: Theme.colors.champagne }, s1]} />
      <Animated.View style={[{ width: 2.5, height: 14, backgroundColor: Theme.colors.champagne }, s2]} />
      <Animated.View style={[{ width: 2.5, height: 10, backgroundColor: Theme.colors.champagne }, s3]} />
    </View>
  );
}

export function GameplayControlBar(props: GameplayControlBarProps): React.ReactElement {
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  const [restrictedHint, setRestrictedHint] = useState<string | null>(null);
  const micState = resolveMicState(props);

  const micMeta = (() => {
    switch (micState) {
      case 'unmuted':
        return {
          icon: 'microphone' as const,
          label: t('gameplay.mute'),
          color: Theme.colors.champagne,
          a11y: 'Microphone live. Tap to mute.',
        };
      case 'connecting':
        return {
          icon: 'microphone' as const,
          label: 'Connecting',
          color: Theme.colors.warningLight,
          a11y: 'Voice connecting.',
        };
      case 'reconnecting':
        return {
          icon: 'microphone' as const,
          label: 'Reconnecting',
          color: Theme.colors.warningLight,
          a11y: 'Voice reconnecting.',
        };
      case 'restricted':
        return {
          icon: 'microphone-off' as const,
          label: 'Restricted',
          color: Theme.semanticColors.textTertiary,
          a11y: 'Voice is restricted in this phase.',
        };
      case 'permission-required':
        return {
          icon: 'microphone-off' as const,
          label: 'Permission',
          color: Theme.colors.warningLight,
          a11y: 'Microphone permission required. Tap to enable.',
        };
      case 'muted':
      default:
        return {
          icon: 'microphone-off' as const,
          label: t('gameplay.unmute'),
          color: Theme.semanticColors.textSecondary,
          a11y: 'Microphone muted. Tap to unmute.',
        };
    }
  })();

  const handleMicPress = () => {
    if (micState === 'restricted') {
      setRestrictedHint('Voice is paused for your role during this phase.');
      setTimeout(() => setRestrictedHint(null), 2600);
      return;
    }
    props.onToggleMic();
  };

  return (
    <View
      testID="gameplay-control-bar"
      style={{
        backgroundColor: 'rgba(13, 15, 20, 0.96)',
        borderTopWidth: 1,
        borderTopColor: 'rgba(203, 166, 106, 0.16)',
        paddingBottom: Math.max(insets.bottom, 10),
        paddingLeft: insets.left,
        paddingRight: insets.right,
      }}
    >
      {restrictedHint ? (
        <View
          style={{
            paddingHorizontal: Theme.spacing.lg,
            paddingTop: Theme.spacing.xs,
            alignItems: 'center',
          }}
        >
          <Text
            style={{
              fontSize: 12,
              color: Theme.colors.champagne,
              fontFamily: Theme.fontFamilies.uiMedium,
            }}
          >
            {restrictedHint}
          </Text>
        </View>
      ) : null}

      <View
        style={{
          minHeight: 70,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-around',
          paddingHorizontal: Theme.spacing.sm,
        }}
      >
        {/* 1. Microphone */}
        <TouchableOpacity
          testID="control-bar-mic"
          onPress={handleMicPress}
          activeOpacity={0.7}
          accessibilityRole="button"
          accessibilityLabel={micMeta.a11y}
          style={{
            flex: 1,
            minHeight: 56,
            alignItems: 'center',
            justifyContent: 'center',
            paddingVertical: 8,
            gap: 5,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', height: 26 }}>
            <Icon name={micMeta.icon} size="md" color={micMeta.color as any} />
            <VoiceWaveform
              active={micState === 'unmuted' && props.micSpeaking}
              reducedMotion={Boolean(props.reducedMotion)}
            />
          </View>
          <Text
            style={{
              fontSize: 13,
              lineHeight: 16,
              fontFamily: Theme.fontFamilies.uiMedium,
              color: micMeta.color,
            }}
            numberOfLines={1}
          >
            {micMeta.label}
          </Text>
        </TouchableOpacity>

        {/* 2. Chat */}
        <TouchableOpacity
          testID="control-bar-chat"
          onPress={props.onOpenChat}
          activeOpacity={0.7}
          accessibilityRole="button"
          accessibilityLabel={
            props.unreadChatCount > 0 ? `Chat, ${props.unreadChatCount} messages` : 'Open Chat'
          }
          style={{
            flex: 1,
            minHeight: 56,
            alignItems: 'center',
            justifyContent: 'center',
            paddingVertical: 8,
            gap: 5,
          }}
        >
          <View style={{ height: 26, justifyContent: 'center', alignItems: 'center' }}>
            <Icon name="forum" size="md" color="ivory" />
            {props.unreadChatCount > 0 && (
              <View
                style={{
                  position: 'absolute',
                  top: 0,
                  right: -8,
                  width: 8,
                  height: 8,
                  borderRadius: 4,
                  backgroundColor: Theme.colors.antiqueGold,
                }}
              />
            )}
          </View>
          <Text
            style={{
              fontSize: 13,
              lineHeight: 16,
              fontFamily: Theme.fontFamilies.uiMedium,
              color: Theme.semanticColors.textPrimary,
            }}
            numberOfLines={1}
          >
            {t('gameplay.chat')}
          </Text>
        </TouchableOpacity>

        {/* 3. My Role */}
        <TouchableOpacity
          testID="control-bar-role"
          onPress={props.onOpenRole}
          disabled={!props.hasRole}
          activeOpacity={0.7}
          accessibilityRole="button"
          accessibilityLabel="Open My Role dossier"
          style={{
            flex: 1,
            minHeight: 56,
            alignItems: 'center',
            justifyContent: 'center',
            paddingVertical: 8,
            gap: 5,
            opacity: props.hasRole ? 1 : 0.4,
          }}
        >
          <View style={{ height: 26, justifyContent: 'center', alignItems: 'center' }}>
            <Icon name="shield" size="md" color="brandPrimary" />
          </View>
          <Text
            style={{
              fontSize: 13,
              lineHeight: 16,
              fontFamily: Theme.fontFamilies.uiMedium,
              color: Theme.colors.antiqueGold,
            }}
            numberOfLines={1}
          >
            My Role
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

export default GameplayControlBar;
