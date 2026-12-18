/**
 * Mafia: After Dark - Game Action Button
 * Specialized action buttons for night actions, voting, etc.
 */

import React, { memo } from 'react';
import { ViewStyle, StyleProp, ActivityIndicator, TouchableOpacity } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  Easing,
  interpolateColor,
} from 'react-native-reanimated';
import { Box } from '../primitives';
import { Text } from '../primitives';
import { Icon } from '../primitives';
import { Theme, AnimationPresets } from '../../theme';

export type ActionButtonVariant = 'night-action' | 'vote' | 'protect' | 'investigate' | 'attack' | 'confirm' | 'abstain' | 'skip';

interface GameActionButtonProps {
  /** Button variant */
  variant: ActionButtonVariant;
  /** Button label */
  label: string;
  /** Icon */
  icon?: string;
  /** Press handler */
  onPress: () => void;
  /** Selected state */
  selected?: boolean;
  /** Disabled state */
  disabled?: boolean;
  /** Loading state */
  loading?: boolean;
  /** Badge count */
  badge?: number;
  /** Custom style */
  style?: StyleProp<ViewStyle>;
  /** Test ID */
  testID?: string;
  /** Accessibility label */
  accessibilityLabel?: string;
}

const VARIANT_CONFIG: Record<ActionButtonVariant, { bg: string; bgPressed: string; bgSelected: string; text: string; icon: string; border: string }> = {
  'night-action': {
    bg: 'surfaceElevated',
    bgPressed: 'surfaceHigh',
    bgSelected: 'faction-mafia-transparent',
    text: 'textPrimary',
    icon: 'target',
    border: 'borderDefault',
  },
  vote: {
    bg: 'surfaceElevated',
    bgPressed: 'surfaceHigh',
    bgSelected: 'brand-primary-transparent',
    text: 'textPrimary',
    icon: 'ballot',
    border: 'borderDefault',
  },
  protect: {
    bg: 'surfaceElevated',
    bgPressed: 'surfaceHigh',
    bgSelected: 'faction-town-transparent',
    text: 'faction-town-text',
    icon: 'shield',
    border: 'borderDefault',
  },
  investigate: {
    bg: 'surfaceElevated',
    bgPressed: 'surfaceHigh',
    bgSelected: 'faction-town-transparent',
    text: 'faction-town-text',
    icon: 'magnify',
    border: 'borderDefault',
  },
  attack: {
    bg: 'surfaceElevated',
    bgPressed: 'surfaceHigh',
    bgSelected: 'faction-mafia-transparent',
    text: 'faction-mafia-text',
    icon: 'sword',
    border: 'borderDefault',
  },
  confirm: {
    bg: 'brandPrimary',
    bgPressed: 'brandHighlight',
    bgSelected: 'brandPrimary',
    text: 'textInverse',
    icon: 'check',
    border: 'transparent',
  },
  abstain: {
    bg: 'surfaceElevated',
    bgPressed: 'surfaceHigh',
    bgSelected: 'surfaceOverlay',
    text: 'textSecondary',
    icon: 'minus-circle',
    border: 'borderDefault',
  },
  skip: {
    bg: 'surfaceOverlay',
    bgPressed: 'surfaceElevated',
    bgSelected: 'surfaceOverlay',
    text: 'textTertiary',
    icon: 'skip-forward',
    border: 'borderSubtle',
  },
};

export const GameActionButton = memo(
  ({
    variant,
    label,
    icon,
    onPress,
    selected = false,
    disabled = false,
    loading = false,
    badge,
    style,
    testID,
    accessibilityLabel,
  }: GameActionButtonProps) => {
    const theme = Theme as any;
    const config = VARIANT_CONFIG[variant];

    const pressScale = useSharedValue(1);
    const selectScale = useSharedValue(1);
    const bgColor = useSharedValue(theme.semanticColors[config.bg as keyof typeof theme.semanticColors]);
    const borderColor = useSharedValue(theme.semanticColors[config.border as keyof typeof theme.semanticColors]);
    const textColor = useSharedValue(theme.semanticColors[config.text as keyof typeof theme.semanticColors]);

    const animatedStyle = useAnimatedStyle(() => ({
      transform: [{ scale: pressScale.value * selectScale.value }],
      backgroundColor: bgColor.value,
      borderColor: borderColor.value,
    }));

    const animatedTextStyle = useAnimatedStyle(() => ({
      color: textColor.value,
    }));

    const handlePressIn = () => {
      if (disabled || loading) return;
      pressScale.value = withSpring(AnimationPresets.buttonPress.scale, AnimationPresets.buttonPress);
    };

    const handlePressOut = () => {
      if (disabled || loading) return;
      pressScale.value = withSpring(1, AnimationPresets.buttonRelease);
    };

    const handlePress = () => {
      if (disabled || loading) return;
      onPress();
    };

    // Update colors based on selection
    React.useEffect(() => {
      if (selected) {
        bgColor.value = withSpring(theme.semanticColors[config.bgSelected as keyof typeof theme.semanticColors], AnimationPresets.targetSelect);
        borderColor.value = withSpring(theme.semanticColors[config.text as keyof typeof theme.semanticColors], AnimationPresets.targetSelect);
        textColor.value = withSpring(theme.semanticColors[config.text as keyof typeof theme.semanticColors], AnimationPresets.targetSelect);
        selectScale.value = withSpring(1.02, AnimationPresets.targetSelect);
      } else {
        bgColor.value = withSpring(theme.semanticColors[config.bg as keyof typeof theme.semanticColors], AnimationPresets.targetDeselect);
        borderColor.value = withSpring(theme.semanticColors[config.border as keyof typeof theme.semanticColors], AnimationPresets.targetDeselect);
        textColor.value = withSpring(theme.semanticColors[config.text as keyof typeof theme.semanticColors], AnimationPresets.targetDeselect);
        selectScale.value = withSpring(1, AnimationPresets.targetDeselect);
      }
    }, [selected]);

    return (
      <Animated.View style={animatedStyle}>
        <TouchableOpacity
          style={[
            {
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: theme.spacing.sm,
              paddingHorizontal: theme.spacing.lg,
              paddingVertical: theme.spacing.md,
              borderWidth: theme.borderWidth.default,
              borderRadius: theme.borderRadius.md,
              minHeight: theme.heights.buttonMD,
              minWidth: theme.widths.buttonMin,
            },
            style,
          ]}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          onPress={handlePress}
          disabled={disabled || loading}
          activeOpacity={1}
          accessibilityLabel={accessibilityLabel || label}
          accessibilityRole="button"
          accessibilityState={{ selected, disabled: disabled || loading, busy: loading }}
          testID={testID}
        >
          {loading ? (
            <ActivityIndicator size="small" color={theme.semanticColors[config.text as keyof typeof theme.semanticColors]} />
          ) : (
            <>
              <Icon name={(icon || config.icon) as any} size="md" color={config.text as any} />
              <Animated.Text style={[
                {
                  fontSize: theme.fontSizes.buttonMD,
                  fontFamily: theme.typography.buttonMedium.fontFamily,
                  fontWeight: theme.typography.buttonMedium.fontWeight,
                  letterSpacing: theme.typography.buttonMedium.letterSpacing,
                },
                animatedTextStyle,
              ]}>
                {label}
              </Animated.Text>
              {badge && badge > 0 && (
                <Box
                  style={{
                    minWidth: 20,
                    height: 20,
                    borderRadius: 10,
                    backgroundColor: theme.semanticColors[config.text as keyof typeof theme.semanticColors],
                    alignItems: 'center',
                    justifyContent: 'center',
                    paddingHorizontal: 6,
                  }}
                >
                  <Text variant="labelXSmall" style={{ color: theme.semanticColors.surface }}>
                    {badge > 99 ? '99+' : badge}
                  </Text>
                </Box>
              )}
            </>
          )}
        </TouchableOpacity>
      </Animated.View>
    );
  }
);

GameActionButton.displayName = 'GameActionButton';

export default GameActionButton;