/**
 * Mafia: After Dark - Icon Primitive
 * Consistent icon component using React Native Vector Icons
 */

import React from 'react';
import { TextStyle, StyleProp } from 'react-native';
import MCIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { Theme } from '../../theme';

export type IconName =
  // Navigation
  | 'chevron-left'
  | 'chevron-right'
  | 'chevron-up'
  | 'chevron-down'
  | 'menu'
  | 'close'
  | 'home'
  | 'arrow-left'
  | 'arrow-right'

  // Game actions
  | 'play'
  | 'pause'
  | 'stop'
  | 'refresh'
  | 'settings'
  | 'cog'
  | 'information'
  | 'help-circle'
  | 'login'
  | 'gamepad-variant'
  | 'replay'
  | 'music'
  | 'bell-ring'
  | 'translate'

  // Players & roles
  | 'account'
  | 'account-group'
  | 'account-multiple'
  | 'account-search'
  | 'account-plus'
  | 'account-minus'
  | 'account-check'
  | 'account-remove'
  | 'account-off'
  | 'account-edit'
  | 'account-voice'
  | 'shield'
  | 'shield-check'
  | 'shield-off'
  | 'sword'
  | 'crosshairs'
  | 'target'
  | 'eye'
  | 'eye-off'
  | 'eye-plus'
  | 'magnify'
  | 'badge-account'
  | 'badge-account-alert'
  | 'crown'

  // Mafia/Town/Neutral
  | 'skull'
  | 'skull-crossbones'
  | 'mask'
  | 'mask-off'
  | 'police-badge'
  | 'stethoscope'
  | 'gavel'
  | 'crossbow'
  | 'spy'
  | 'theater'
  | 'run'
  | 'target-account'

  // Communication
  | 'microphone'
  | 'microphone-off'
  | 'microphone-outline'
  | 'microphone-settings'
  | 'volume-high'
  | 'volume-off'
  | 'volume-mute'
  | 'chat'
  | 'chat-outline'
  | 'chat-processing'
  | 'message'
  | 'message-outline'
  | 'message-alert'
  | 'speaker'

  // Room & Social
  | 'qr-code'
  | 'qrcode-scan'
  | 'share'
  | 'share-variant'
  | 'link'
  | 'link-variant'
  | 'content-copy'
  | 'content-paste'
  | 'lock'
  | 'lock-open'
  | 'key'
  | 'door-open'
  | 'door-closed'
  | 'exit-to-app'
  | 'human-handsup'
  | 'database'

  // Status
  | 'check'
  | 'check-circle'
  | 'check-circle-outline'
  | 'close-circle'
  | 'close-circle-outline'
  | 'alert-circle'
  | 'alert-circle-outline'
  | 'information-circle'
  | 'information-circle-outline'
  | 'clock'
  | 'clock-outline'
  | 'timer'
  | 'timer-outline'
  | 'calendar'
  | 'calendar-clock'

  // Achievements & Progression
  | 'trophy'
  | 'trophy-outline'
  | 'star'
  | 'star-outline'
  | 'star-half'
  | 'award'
  | 'medal'
  | 'flag'
  | 'flag-outline'
  | 'chart-line'
  | 'chart-bar'

  // UI
  | 'dots-horizontal'
  | 'dots-vertical'
  | 'more-horizontal'
  | 'more-vertical'
  | 'grid'
  | 'view-list'
  | 'view-grid'
  | 'filter'
  | 'filter-outline'
  | 'sort'
  | 'sort-variant'
  | 'search'
  | 'magnify'
  | 'plus'
  | 'minus'
  | 'plus-circle'
  | 'minus-circle'
  | 'pencil'
  | 'pencil-outline'
  | 'trash-can'
  | 'trash-can-outline'
  | 'download'
  | 'upload'
  | 'cloud-download'
  | 'cloud-upload'

  // Additional icons used in components
  | 'moon-waning-crescent'
  | 'ballot'
  | 'forum'
  | 'weather-sunny'
  | 'hourglass'
  | 'circle-outline'
  | 'sparkles'
  | 'weather-night'
  | 'city'
  | 'code-braces'
  | 'book-open'
  | 'weather-sunrise'
  | 'numeric-1-box'
  | 'numeric-2-box'
  | 'numeric-3-box'
  | 'numeric-4-box'
  | 'numeric-5-box'
  | 'numeric-6-box'
  | 'numeric-7-box'
  | 'numeric-8-box'
  | 'numeric-9-box'
  | 'numeric-10-box'
  | 'crossbow'
  | 'dagger'
  | 'balance'
  | 'heart'
  | 'heart-off'
  | 'skull-crossbones'
  | 'theater'
  | 'run'
  | 'radio'
  | 'vest'
  | 'gun'
  | 'send'
  | 'minus-circle'
  | 'account-check'
  | 'arrow-right'
  | 'qr-code'
  | 'qrcode-scan'
  | 'share'
  | 'share-variant'
  | 'link'
  | 'link-variant'
  | 'content-copy'
  | 'content-paste'
  | 'lock'
  | 'lock-open'
  | 'key'
  | 'door-open'
  | 'door-closed'
  | 'exit-to-app'
  | 'human-handsup'
  | 'database'

  // Status
  | 'check'
  | 'check-circle'
  | 'check-circle-outline'
  | 'close-circle'
  | 'close-circle-outline'
  | 'alert-circle'
  | 'alert-circle-outline'
  | 'information-circle'
  | 'information-circle-outline'
  | 'clock'
  | 'clock-outline'
  | 'timer'
  | 'timer-outline'
  | 'calendar'
  | 'calendar-clock'

  // Achievements & Progression
  | 'trophy'
  | 'trophy-outline'
  | 'star'
  | 'star-outline'
  | 'star-half'
  | 'award'
  | 'medal'
  | 'flag'
  | 'flag-outline'
  | 'chart-line'
  | 'chart-bar'

  // UI
  | 'dots-horizontal'
  | 'dots-vertical'
  | 'more-horizontal'
  | 'more-vertical'
  | 'grid'
  | 'view-list'
  | 'view-grid'
  | 'filter'
  | 'filter-outline'
  | 'sort'
  | 'sort-variant'
  | 'search'
  | 'magnify'
  | 'plus'
  | 'minus'
  | 'plus-circle'
  | 'minus-circle'
  | 'pencil'
  | 'pencil-outline'
  | 'trash-can'
  | 'trash-can-outline'
  | 'download'
  | 'upload'
  | 'cloud-download'
  | 'cloud-upload'

  // Additional icons used in components
  | 'moon-waning-crescent'
  | 'ballot'
  | 'forum'
  | 'weather-sunny'
  | 'hourglass'
  | 'circle-outline'
  | 'sparkles'
  | 'weather-night'
  | 'city'
  | 'code-braces'
  | 'book-open'
  | 'weather-sunrise'
  | 'numeric-1-box'
  | 'numeric-2-box'
  | 'numeric-3-box'
  | 'numeric-4-box'
  | 'numeric-5-box'
  | 'numeric-6-box'
  | 'numeric-7-box'
  | 'numeric-8-box'
  | 'numeric-9-box'
  | 'numeric-10-box'
  | 'crossbow'
  | 'dagger'
  | 'balance'
  | 'heart'
  | 'heart-off'
  | 'skull-crossbones'
  | 'theater'
  | 'run'
  | 'radio'
  | 'vest'
  | 'gun'
  | 'send'
  | 'minus-circle'
  | 'account-check';

export interface IconProps {
  /** Icon name from MaterialCommunityIcons */
  name: IconName;
  /** Icon size */
  size?: number | keyof Theme['iconSizes'];
  /** Theme-aware color */
  color?: keyof Theme['semanticColors'] | string;
  /** Opacity (0-1) */
  opacity?: number;
  /** Custom style */
  style?: StyleProp<TextStyle>;
  /** Test ID */
  testID?: string;
  /** Accessibility label */
  accessibilityLabel?: string;
}

const resolveSize = (size: number | keyof Theme['iconSizes'] | undefined, theme: Theme): number => {
  if (size === undefined) return theme.iconSizes.md;
  if (typeof size === 'number') return size;
  return theme.iconSizes[size];
};

const resolveColor = (color: keyof Theme['semanticColors'] | string | undefined, theme: Theme): string => {
  if (color === undefined) return theme.semanticColors.textPrimary;
  if (color in theme.semanticColors) {
    const value = theme.semanticColors[color as keyof Theme['semanticColors']];
    if (typeof value === 'string') return value;
  }
  return color;
};

export const Icon = React.memo(
  ({ name, size, color, opacity, style, testID, accessibilityLabel }: IconProps) => {
    const theme = Theme as any;
    const resolvedSize = resolveSize(size, theme);
    const resolvedColor = resolveColor(color, theme);

    return (
      <MCIcons
        name={name}
        size={resolvedSize}
        color={resolvedColor}
        style={[{ opacity }, style]}
        testID={testID}
        accessibilityLabel={accessibilityLabel}
        accessibilityRole="image"
      />
    );
  }
);

Icon.displayName = 'Icon';

export default Icon;