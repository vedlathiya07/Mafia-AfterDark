/**
 * Mafia: After Dark - Avatar Primitive
 * Player avatar with status indicators, faction colors, and speaking animation
 */

import React, { memo } from 'react';
import { ViewStyle, StyleProp, ImageSourcePropType, TouchableOpacity, Image } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withRepeat,
  Easing,
  interpolate,
} from 'react-native-reanimated';
import { Box } from './Box';
import { Icon } from './Icon';
import { Text } from './Text';
import { Theme, SemanticColors } from '../../theme';

export type AvatarSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'xxl';
export type AvatarShape = 'circle' | 'rounded';
export type PlayerStatus = 'alive' | 'eliminated' | 'speaking' | 'muted' | 'host' | 'spectator';

export interface AvatarProps {
  /** Avatar image source */
  source?: ImageSourcePropType;
  /** Alias for source */
  avatar?: ImageSourcePropType;
  /** Fallback initials (if no image) */
  initials?: string;
  /** Avatar size */
  size?: AvatarSize;
  /** Avatar shape */
  shape?: AvatarShape;
  /** Player status for ring indicator */
  status?: PlayerStatus;
  /** Faction for colored ring */
  faction?: 'mafia' | 'town' | 'neutral' | 'unknown';
  /** Custom ring color */
  ringColor?: string;
  /** Show speaking animation */
  isSpeaking?: boolean;
  /** Show online indicator */
  isOnline?: boolean;
  /** Border width */
  borderWidth?: number;
  /** Custom style */
  style?: StyleProp<ViewStyle>;
  /** Test ID */
  testID?: string;
  /** Accessibility label */
  accessibilityLabel?: string;
  /** onPress handler */
  onPress?: () => void;
}

const SIZE_MAP: Record<AvatarSize, number> = {
  xs: 24,
  sm: 32,
  md: 40,
  lg: 56,
  xl: 72,
  xxl: 96,
};

const INITIALS_FONT_SIZE: Record<AvatarSize, number> = {
  xs: 8,
  sm: 11,
  md: 14,
  lg: 20,
  xl: 26,
  xxl: 34,
};

const RING_SIZE: Record<AvatarSize, number> = {
  xs: 4,
  sm: 4,
  md: 4,
  lg: 5,
  xl: 6,
  xxl: 7,
};

const STATUS_DOT_SIZE: Record<AvatarSize, number> = {
  xs: 6,
  sm: 8,
  md: 10,
  lg: 12,
  xl: 14,
  xxl: 16,
};

export const Avatar = memo(
  ({
    source,
    avatar,
    initials = '?',
    size = 'md',
    shape = 'circle',
    status = 'alive',
    faction,
    ringColor,
    isSpeaking = false,
    isOnline = true,
    borderWidth,
    style,
    testID,
    accessibilityLabel,
    onPress,
  }: AvatarProps) => {
    // Only treat object/require assets as Image sources; string avatar IDs fall back to crisp initials
    const rawSource = source ?? avatar;
    const imageSource = rawSource && typeof rawSource === 'object' ? rawSource : undefined;
    const theme = Theme as any;
    const dimension = SIZE_MAP[size];
    const ringWidth = RING_SIZE[size];
    const statusDotSize = STATUS_DOT_SIZE[size];
    const initialsFontSize = INITIALS_FONT_SIZE[size];
    const borderRadius = shape === 'circle' ? dimension / 2 : theme.borderRadius.lg;

    // Speaking animation
    const speakProgress = useSharedValue(0);
    const ringPulse = useSharedValue(0);

    const animatedSpeakStyle = useAnimatedStyle(() => {
      const scale = interpolate(speakProgress.value, [0, 0.5, 1], [1, 1.1, 1]);
      const opacity = interpolate(speakProgress.value, [0, 0.5, 1], [0.4, 1, 0.4]);
      return {
        transform: [{ scale }],
        opacity,
      };
    });

    const animatedRingStyle = useAnimatedStyle(() => {
      const scale = interpolate(ringPulse.value, [0, 1], [1, 1.15]);
      const opacity = interpolate(ringPulse.value, [0, 1], [1, 0.3]);
      return {
        transform: [{ scale }],
        opacity,
      };
    });

    // Start speaking animation
    React.useEffect(() => {
      if (isSpeaking) {
        speakProgress.value = withRepeat(
          withTiming(1, { duration: 1000, easing: Easing.inOut(Easing.quad) }),
          -1,
          true
        );
        ringPulse.value = withRepeat(
          withTiming(1, { duration: 1500, easing: Easing.out(Easing.quad) }),
          -1,
          true
        );
      } else {
        speakProgress.value = withTiming(0, { duration: 300 });
        ringPulse.value = withTiming(0, { duration: 300 });
      }
    }, [isSpeaking]);

    // Determine ring color
    const getRingColor = (): string => {
      if (ringColor) return ringColor;
      if (status === 'speaking') return theme.semanticColors.brandPrimary;
      if (status === 'eliminated') return theme.semanticColors.textDisabled;
      if (status === 'muted') return theme.semanticColors.status.warning;
      if (status === 'host') return theme.semanticColors.brandPrimary;
      if (status === 'spectator') return theme.semanticColors.faction.neutral.primary;
      if (faction === 'mafia') return theme.semanticColors.faction.mafia.primary;
      if (faction === 'town') return theme.semanticColors.faction.town.primary;
      if (faction === 'neutral') return theme.semanticColors.faction.neutral.primary;
      return theme.semanticColors.borderSubtle;
    };

    // Determine status dot color
    const getStatusColor = (): string => {
      if (!isOnline) return theme.semanticColors.textDisabled;
      if (status === 'eliminated') return theme.semanticColors.faction.mafia.primary;
      if (status === 'muted') return theme.semanticColors.status.warning;
      if (status === 'host') return theme.semanticColors.brandPrimary;
      if (status === 'spectator') return theme.semanticColors.faction.neutral.primary;
      return theme.semanticColors.status.success;
    };

    const ringColorResolved = getRingColor();
    const statusColor = getStatusColor();

    const avatarContent = imageSource ? (
      <Image
        source={imageSource}
        style={{
          width: dimension,
          height: dimension,
          borderRadius,
          resizeMode: 'cover',
        }}
      />
    ) : (
      <Box
        w={dimension}
        h={dimension}
        rounded={shape === 'circle' ? 'round' : 'xl'}
        bg="surfaceElevated"
        align="center"
        justify="center"
      >
        <Text
          variant="numericMedium"
          style={{
            fontSize: initialsFontSize,
            color: theme.semanticColors.textPrimary,
            fontWeight: '600',
          }}
        >
          {initials.toUpperCase().slice(0, 2)}
        </Text>
      </Box>
    );

    const content = (
      <Box
        position="relative"
        style={style}
        testID={testID}
        accessibilityLabel={accessibilityLabel}
        accessibilityRole={onPress ? 'button' : 'image'}
        accessibilityState={{ selected: status === 'speaking' }}
      >
        {/* Speaking ring animation */}
        {(isSpeaking || status === 'speaking') && (
          <Animated.View
            style={[
              animatedRingStyle,
              {
                position: 'absolute',
                top: -ringWidth,
                left: -ringWidth,
                right: -ringWidth,
                bottom: -ringWidth,
                borderRadius: borderRadius + ringWidth,
                borderWidth: ringWidth,
                borderColor: ringColorResolved,
                pointerEvents: 'none',
              },
            ]}
          />
        )}

        {/* Main avatar */}
        <Box
          w={dimension}
          h={dimension}
          rounded={shape === 'circle' ? 'round' : 'xl'}
          overflow="hidden"
          borderWidth={borderWidth ?? (status === 'eliminated' ? 2 : 0)}
          borderColor={status === 'eliminated' ? theme.semanticColors.faction.mafia.primary : 'transparent'}
        >
          {avatarContent}
        </Box>

        {/* Status indicator */}
        {(isOnline || status === 'eliminated' || status === 'host' || status === 'spectator') && (
          <Box
            position="absolute"
            right={-2}
            bottom={-2}
            w={statusDotSize}
            h={statusDotSize}
            rounded="round"
            bg={statusColor}
            borderWidth={2}
            borderColor={theme.semanticColors.background}
          />
        )}

        {/* Host badge */}
        {status === 'host' && (
          <Box
            position="absolute"
            top={-4}
            right={-4}
            w={statusDotSize * 1.2}
            h={statusDotSize * 1.2}
            rounded="round"
            bg="brandPrimary"
            borderWidth={2}
            borderColor={theme.semanticColors.background}
            align="center"
            justify="center"
          >
            <Icon name="star" size="xs" color="textInverse" />
          </Box>
        )}

        {/* Spectator badge */}
        {status === 'spectator' && (
          <Box
            position="absolute"
            top={-4}
            left={-4}
            w={statusDotSize * 1.2}
            h={statusDotSize * 1.2}
            rounded="round"
            bg="faction-neutral-primary"
            borderWidth={2}
            borderColor={theme.semanticColors.background}
            align="center"
            justify="center"
          >
            <Icon name="eye" size="xs" color="textInverse" />
          </Box>
        )}

        {/* Muted indicator */}
        {status === 'muted' && (
          <Box
            position="absolute"
            top={-4}
            right={-4}
            w={statusDotSize * 1.2}
            h={statusDotSize * 1.2}
            rounded="round"
            bg="status-warning"
            borderWidth={2}
            borderColor={theme.semanticColors.background}
            align="center"
            justify="center"
          >
            <Icon name="microphone-off" size="xs" color="textInverse" />
          </Box>
        )}

        {/* Eliminated overlay */}
        {status === 'eliminated' && (
          <Box
            position="absolute"
            top={0}
            left={0}
            right={0}
            bottom={0}
            bg="overlay"
            rounded={shape === 'circle' ? 'round' : 'xl'}
            align="center"
            justify="center"
          >
            <Icon name="skull" size={size === 'xs' ? 'xs' : size === 'sm' ? 'sm' : 'md'} color="faction-mafia-primary" />
          </Box>
        )}
      </Box>
    );

    if (onPress) {
      return (
        <TouchableOpacity
          onPress={onPress}
          activeOpacity={0.8}
          accessibilityLabel={accessibilityLabel}
          accessibilityRole="button"
          accessibilityState={{ selected: status === 'speaking' }}
          testID={testID}
        >
          {content}
        </TouchableOpacity>
      );
    }

    return content;
  }
);

Avatar.displayName = 'Avatar';

export default Avatar;