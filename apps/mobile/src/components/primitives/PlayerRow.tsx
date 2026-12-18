/**
 * Mafia: After Dark - PlayerRow Primitive
 * Player display row for lobby, gameplay, and results
 */

import React, { memo } from 'react';
import { ViewStyle, StyleProp, ImageSourcePropType, TouchableOpacity } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  Easing,
  interpolateColor,
} from 'react-native-reanimated';
import { Box } from './Box';
import { Text } from './Text';
import { Icon, IconName } from './Icon';
import { Avatar } from './Avatar';
import { Button } from './Button';
import { Theme, AnimationPresets } from '../../theme';

export type PlayerRowVariant = 'lobby' | 'gameplay' | 'results' | 'compact' | 'selection';
export type PlayerRole = 'mafia' | 'town' | 'neutral' | 'unknown' | 'spectator';

export interface PlayerRowProps {
  /** Player ID */
  playerId: string;
  /** Player name */
  name: string;
  /** Avatar source */
  avatar?: ImageSourcePropType;
  /** Fallback initials */
  initials?: string;
  /** Player role/faction */
  role?: PlayerRole;
  /** Current status */
  status?: 'alive' | 'eliminated' | 'speaking' | 'muted' | 'host' | 'spectator' | 'ready' | 'not-ready';
  /** Variant determines layout */
  variant?: PlayerRowVariant;
  /** Show microphone button */
  showMic?: boolean;
  /** Microphone muted state */
  micMuted?: boolean;
  /** Microphone press handler */
  onMicPress?: () => void;
  /** Show ready indicator */
  showReady?: boolean;
  /** Ready state */
  ready?: boolean;
  /** On ready toggle */
  onReadyToggle?: () => void;
  /** Show role badge */
  showRole?: boolean;
  /** Custom action button */
  action?: {
    label: string;
    onPress: () => void;
    variant?: 'primary' | 'secondary' | 'destructive';
  };
  /** Custom style */
  style?: StyleProp<ViewStyle>;
  /** Test ID */
  testID?: string;
  /** Accessibility label */
  accessibilityLabel?: string;
  /** onPress handler for entire row */
  onPress?: () => void;
}

const getStatusConfig = (status: PlayerRowProps['status'], theme: typeof Theme) => {
  switch (status) {
    case 'eliminated':
      return { color: theme.semanticColors.faction.mafia.primary, label: 'Eliminated', icon: 'skull' };
    case 'speaking':
      return { color: theme.semanticColors.brandPrimary, label: 'Speaking', icon: 'microphone' };
    case 'muted':
      return { color: theme.semanticColors.status.warning, label: 'Muted', icon: 'microphone-off' };
    case 'host':
      return { color: theme.semanticColors.brandPrimary, label: 'Host', icon: 'star' };
    case 'spectator':
      return { color: theme.semanticColors.faction.neutral.primary, label: 'Spectator', icon: 'eye' };
    case 'ready':
      return { color: theme.semanticColors.status.success, label: 'Ready', icon: 'check-circle' };
    case 'not-ready':
      return { color: theme.semanticColors.textMuted, label: 'Not Ready', icon: 'clock-outline' };
    default:
      return { color: theme.semanticColors.status.success, label: 'Alive', icon: 'check-circle' };
  }
};

const getRoleConfig = (role: PlayerRole, theme: typeof Theme) => {
  switch (role) {
    case 'mafia':
      return { color: theme.semanticColors.faction.mafia.primary, label: 'Mafia', icon: 'mask' };
    case 'town':
      return { color: theme.semanticColors.faction.town.primary, label: 'Town', icon: 'shield' };
    case 'neutral':
      return { color: theme.semanticColors.faction.neutral.primary, label: 'Neutral', icon: 'target-account' };
    case 'spectator':
      return { color: theme.semanticColors.faction.neutral.primary, label: 'Spectator', icon: 'eye' };
    default:
      return { color: theme.semanticColors.textMuted, label: 'Unknown', icon: 'help-circle' };
  }
};

export const PlayerRow = memo(
  ({
    playerId,
    name,
    avatar,
    initials,
    role,
    status = 'alive',
    variant = 'lobby',
    showMic = false,
    micMuted = false,
    onMicPress,
    showReady = false,
    ready = false,
    onReadyToggle,
    showRole = false,
    action,
    style,
    testID,
    accessibilityLabel,
    onPress,
  }: PlayerRowProps) => {
    const theme = Theme as any;
    const [pressed, setPressed] = React.useState(false);

    const pressScale = useSharedValue(1);
    const bgOpacity = useSharedValue(0);

    const animatedStyle = useAnimatedStyle(() => ({
      transform: [{ scale: pressScale.value }],
      backgroundColor: interpolateColor(bgOpacity.value, [0, 1], ['transparent', theme.semanticColors.surfaceOverlay]),
    }));

    const statusConfig = getStatusConfig(status, theme);
    const roleConfig = role ? getRoleConfig(role, theme) : null;

    const handlePressIn = () => {
      pressScale.value = withSpring(0.98, AnimationPresets.buttonPress);
      bgOpacity.value = withTiming(1, { duration: 100 });
      setPressed(true);
    };

    const handlePressOut = () => {
      pressScale.value = withSpring(1, AnimationPresets.buttonRelease);
      bgOpacity.value = withTiming(0, { duration: 100 });
      setPressed(false);
    };

    const handlePress = () => {
      onPress?.();
    };

    // Determine avatar size based on variant
    const avatarSizeMap = {
      lobby: 'md' as const,
      gameplay: 'md' as const,
      results: 'lg' as const,
      compact: 'sm' as const,
      selection: 'md' as const,
    };

    const avatarSize = avatarSizeMap[variant];

    return (
      <Animated.View style={animatedStyle}>
        <TouchableOpacity
          style={[
            {
              flexDirection: 'row',
              alignItems: 'center',
              gap: theme.spacing.md,
              paddingVertical: theme.spacing.sm,
              paddingHorizontal: variant === 'compact' ? 0 : theme.spacing.md,
              borderRadius: theme.borderRadius.md,
              backgroundColor: 'transparent',
            },
            style,
          ]}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          onPress={handlePress}
          disabled={!onPress}
          activeOpacity={1}
          accessibilityLabel={accessibilityLabel || `${name}, ${statusConfig.label}`}
          accessibilityRole={onPress ? 'button' : 'none'}
          testID={testID}
        >
          {/* Avatar */}
          <Avatar
            source={avatar}
            initials={initials || name.slice(0, 2).toUpperCase()}
            size={avatarSize}
            status={['alive', 'eliminated', 'speaking', 'muted', 'host', 'spectator'].includes(status) ? status as 'alive' | 'eliminated' | 'speaking' | 'muted' | 'host' | 'spectator' : 'alive'}
            faction={['mafia', 'town', 'neutral', 'unknown'].includes(role || '') ? role as 'mafia' | 'town' | 'neutral' | 'unknown' : 'unknown'}
            isSpeaking={status === 'speaking'}
            testID={testID ? `${testID}-avatar` : undefined}
          />

          {/* Name & Info */}
          <Box flex={1} style={{ minWidth: 0 }}>
            <Box style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm, flexWrap: 'wrap' }}>
              <Text
                variant={variant === 'compact' ? 'bodySmall' : 'body'}
                style={{
                  color: theme.semanticColors.textPrimary,
                  fontWeight: '500',
                  flexShrink: 1,
                }}
                numberOfLines={1}
              >
                {name}
              </Text>

              {/* Host badge */}
              {status === 'host' && (
                <Box
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 4,
                    paddingHorizontal: theme.spacing.xs,
                    paddingVertical: 2,
                    backgroundColor: theme.semanticColors.brandPrimary + '20',
                    borderRadius: theme.borderRadius.xs,
                  }}
                >
                  <Icon name="star" size="xs" color="brandPrimary" />
                  <Text variant="labelXSmall" style={{ color: theme.semanticColors.brandPrimary }}>
                    Host
                  </Text>
                </Box>
              )}

              {/* Role badge */}
              {showRole && role && role !== 'unknown' && roleConfig && (
                <Box
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 4,
                    paddingHorizontal: theme.spacing.xs,
                    paddingVertical: 2,
                    backgroundColor: roleConfig.color + '20',
                    borderRadius: theme.borderRadius.xs,
                  }}
                >
                  <Icon name={roleConfig.icon as IconName} size="xs" color={roleConfig.color} />
                  <Text variant="labelXSmall" style={{ color: roleConfig.color }}>
                    {roleConfig.label}
                  </Text>
                </Box>
              )}
            </Box>

            {/* Status */}
            {variant !== 'compact' && (
              <Box style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm, marginTop: 2 }}>
                <Icon name={statusConfig.icon as IconName} size="xs" color={statusConfig.color} />
                <Text variant="labelSmall" style={{ color: statusConfig.color }}>
                  {statusConfig.label}
                </Text>

                {/* Ready indicator */}
                {showReady && (
                  <Box
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 4,
                      paddingHorizontal: theme.spacing.xs,
                      paddingVertical: 2,
                      backgroundColor: ready
                        ? theme.semanticColors.status.success + '20'
                        : theme.semanticColors.textMuted + '20',
                      borderRadius: theme.borderRadius.xs,
                    }}
                  >
                    <Icon
                      name={ready ? 'check-circle' : 'clock-outline'}
                      size="xs"
                      color={ready ? 'status-success' : 'textMuted'}
                    />
                    <Text
                      variant="labelXSmall"
                      style={{ color: ready ? theme.semanticColors.status.success : theme.semanticColors.textMuted }}
                    >
                      {ready ? 'Ready' : 'Waiting'}
                    </Text>
                  </Box>
                )}
              </Box>
            )}
          </Box>

          {/* Trailing actions */}
          <Box style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm }}>
            {/* Microphone button */}
            {showMic && (
              <Button
                variant={micMuted ? 'ghost' : 'primary'}
                size="sm"
                icon={<Icon name={micMuted ? 'microphone-off' : 'microphone'} size="sm" color="textInverse" />}
                onPress={onMicPress}
                disabled={status === 'eliminated' || status === 'spectator'}
                testID={testID ? `${testID}-mic` : undefined}
                accessibilityLabel={micMuted ? 'Unmute microphone' : 'Mute microphone'}
              />
            )}

            {/* Ready toggle */}
            {showReady && onReadyToggle && variant === 'lobby' && status !== 'host' && (
              <Button
                variant={ready ? 'primary' : 'outline'}
                size="sm"
                label={ready ? 'Ready' : 'Not Ready'}
                onPress={onReadyToggle}
                testID={testID ? `${testID}-ready` : undefined}
              />
            )}

            {/* Custom action */}
            {action && (
              <Button
                variant={action.variant || 'secondary'}
                size="sm"
                label={action.label}
                onPress={action.onPress}
                testID={testID ? `${testID}-action` : undefined}
              />
            )}
          </Box>
        </TouchableOpacity>
      </Animated.View>
    );
  }
);

PlayerRow.displayName = 'PlayerRow';

export default PlayerRow;