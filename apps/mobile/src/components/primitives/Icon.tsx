/**
 * Mafia: After Dark - Icon Primitive
 * Strongly-typed central SVG icon registry powered by lucide-react-native.
 * Eliminates missing font glyphs and '?' fallback characters across Android/iOS.
 */

import React from 'react';
import { View, StyleProp, ViewStyle } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';
import {
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ChevronDown,
  Menu,
  X,
  Home,
  ArrowLeft,
  ArrowRight,
  Play,
  Pause,
  Square,
  RefreshCw,
  Settings,
  Info,
  HelpCircle,
  LogIn,
  Gamepad2,
  RotateCcw,
  Music,
  BellRing,
  Languages,
  User,
  Users,
  UserSearch,
  UserPlus,
  UserMinus,
  UserCheck,
  UserX,
  UserPen,
  Mic,
  MicOff,
  Shield,
  ShieldCheck,
  ShieldOff,
  Sword,
  Crosshair,
  Target,
  Eye,
  EyeOff,
  Search,
  BadgeAlert,
  Crown,
  Skull,
  VenetianMask,
  Stethoscope,
  Gavel,
  Volume2,
  VolumeX,
  MessageSquare,
  MessageSquareMore,
  MessageSquareWarning,
  Speaker,
  QrCode,
  ScanLine,
  Share2,
  Link,
  Copy,
  ClipboardPaste,
  Lock,
  LockOpen,
  KeyRound,
  DoorOpen,
  DoorClosed,
  LogOut,
  Hand,
  Database,
  Check,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Clock,
  Timer,
  Calendar,
  CalendarClock,
  Trophy,
  Star,
  StarHalf,
  Award,
  Medal,
  Flag,
  TrendingUp,
  BarChart3,
  MoreHorizontal,
  MoreVertical,
  LayoutGrid,
  List,
  Filter,
  ArrowUpDown,
  Plus,
  Minus,
  PlusCircle,
  MinusCircle,
  Pencil,
  Trash2,
  Download,
  Upload,
  CloudDownload,
  CloudUpload,
  Moon,
  Vote,
  MessagesSquare,
  Sun,
  Hourglass,
  Circle,
  Sparkles,
  Building2,
  Code2,
  BookOpen,
  Sunrise,
  Scale,
  Heart,
  HeartOff,
  Radio,
  Shirt,
  Send,
  Footprints,
  Drama,
  Hash,
} from 'lucide-react-native';
import { Theme } from '../../theme';

export const ICON_REGISTRY = {
  // Navigation
  'chevron-left': ChevronLeft,
  'chevron-right': ChevronRight,
  'chevron-up': ChevronUp,
  'chevron-down': ChevronDown,
  'menu': Menu,
  'close': X,
  'home': Home,
  'arrow-left': ArrowLeft,
  'arrow-right': ArrowRight,

  // Game actions
  'play': Play,
  'pause': Pause,
  'stop': Square,
  'refresh': RefreshCw,
  'settings': Settings,
  'cog': Settings,
  'information': Info,
  'help-circle': HelpCircle,
  'login': LogIn,
  'gamepad-variant': Gamepad2,
  'replay': RotateCcw,
  'music': Music,
  'bell-ring': BellRing,
  'translate': Languages,

  // Players & roles
  'account': User,
  'account-group': Users,
  'account-multiple': Users,
  'account-search': UserSearch,
  'account-plus': UserPlus,
  'account-minus': UserMinus,
  'account-check': UserCheck,
  'account-remove': UserX,
  'account-off': UserX,
  'account-edit': UserPen,
  'account-voice': Mic,
  'shield': Shield,
  'shield-check': ShieldCheck,
  'shield-off': ShieldOff,
  'sword': Sword,
  'crosshairs': Crosshair,
  'target': Target,
  'eye': Eye,
  'eye-off': EyeOff,
  'eye-plus': Eye,
  'magnify': Search,
  'badge-account': UserCheck,
  'badge-account-alert': BadgeAlert,
  'crown': Crown,

  // Mafia / Town / Neutral
  'skull': Skull,
  'skull-crossbones': Skull,
  'mask': VenetianMask,
  'mask-off': VenetianMask,
  'police-badge': ShieldCheck,
  'stethoscope': Stethoscope,
  'gavel': Gavel,
  'crossbow': Crosshair,
  'spy': Eye,
  'theater': Drama,
  'run': Footprints,
  'target-account': Target,

  // Communication
  'microphone': Mic,
  'microphone-off': MicOff,
  'microphone-outline': Mic,
  'microphone-settings': Mic,
  'volume-high': Volume2,
  'volume-off': VolumeX,
  'volume-mute': VolumeX,
  'chat': MessageSquare,
  'chat-outline': MessageSquare,
  'chat-processing': MessageSquareMore,
  'message': MessageSquare,
  'message-outline': MessageSquare,
  'message-alert': MessageSquareWarning,
  'speaker': Speaker,

  // Room & Social
  'qr-code': QrCode,
  'qrcode-scan': ScanLine,
  'share': Share2,
  'share-variant': Share2,
  'link': Link,
  'link-variant': Link,
  'content-copy': Copy,
  'content-paste': ClipboardPaste,
  'lock': Lock,
  'lock-open': LockOpen,
  'key': KeyRound,
  'door-open': DoorOpen,
  'door-closed': DoorClosed,
  'exit-to-app': LogOut,
  'human-handsup': Hand,
  'database': Database,

  // Status
  'check': Check,
  'check-circle': CheckCircle2,
  'check-circle-outline': CheckCircle2,
  'close-circle': XCircle,
  'close-circle-outline': XCircle,
  'alert-circle': AlertCircle,
  'alert-circle-outline': AlertCircle,
  'information-circle': Info,
  'information-circle-outline': Info,
  'clock': Clock,
  'clock-outline': Clock,
  'timer': Timer,
  'timer-outline': Timer,
  'calendar': Calendar,
  'calendar-clock': CalendarClock,

  // Achievements & Progression
  'trophy': Trophy,
  'trophy-outline': Trophy,
  'star': Star,
  'star-outline': Star,
  'star-half': StarHalf,
  'award': Award,
  'medal': Medal,
  'flag': Flag,
  'flag-outline': Flag,
  'chart-line': TrendingUp,
  'chart-bar': BarChart3,

  // UI
  'dots-horizontal': MoreHorizontal,
  'dots-vertical': MoreVertical,
  'more-horizontal': MoreHorizontal,
  'more-vertical': MoreVertical,
  'grid': LayoutGrid,
  'view-list': List,
  'view-grid': LayoutGrid,
  'filter': Filter,
  'filter-outline': Filter,
  'sort': ArrowUpDown,
  'sort-variant': ArrowUpDown,
  'search': Search,
  'plus': Plus,
  'minus': Minus,
  'plus-circle': PlusCircle,
  'minus-circle': MinusCircle,
  'pencil': Pencil,
  'pencil-outline': Pencil,
  'trash-can': Trash2,
  'trash-can-outline': Trash2,
  'download': Download,
  'upload': Upload,
  'cloud-download': CloudDownload,
  'cloud-upload': CloudUpload,

  // Additional icons used in components
  'moon-waning-crescent': Moon,
  'ballot': Vote,
  'forum': MessagesSquare,
  'weather-sunny': Sun,
  'hourglass': Hourglass,
  'circle-outline': Circle,
  'sparkles': Sparkles,
  'weather-night': Moon,
  'city': Building2,
  'code-braces': Code2,
  'book-open': BookOpen,
  'weather-sunrise': Sunrise,
  'numeric-1-box': Hash,
  'numeric-2-box': Hash,
  'numeric-3-box': Hash,
  'numeric-4-box': Hash,
  'numeric-5-box': Hash,
  'numeric-6-box': Hash,
  'numeric-7-box': Hash,
  'numeric-8-box': Hash,
  'numeric-9-box': Hash,
  'numeric-10-box': Hash,
  'dagger': Sword,
  'balance': Scale,
  'heart': Heart,
  'heart-off': HeartOff,
  'radio': Radio,
  'vest': Shirt,
  'gun': Crosshair,
  'send': Send,
} satisfies Record<string, LucideIcon>;

export type IconName = keyof typeof ICON_REGISTRY;

export const REGISTERED_ICON_NAMES = Object.keys(ICON_REGISTRY) as IconName[];

export interface IconProps {
  /** Strongly-typed icon name from ICON_REGISTRY */
  name: IconName;
  /** Icon size */
  size?: number | keyof Theme['iconSizes'];
  /** Theme-aware color */
  color?: keyof Theme['semanticColors'] | string;
  /** Stroke width */
  strokeWidth?: number;
  /** Opacity (0-1) */
  opacity?: number;
  /** Custom style */
  style?: StyleProp<ViewStyle>;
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
  ({
    name,
    size,
    color,
    strokeWidth = 1.75,
    opacity,
    style,
    testID,
    accessibilityLabel,
  }: IconProps) => {
    const theme = Theme as any;
    const resolvedSize = resolveSize(size, theme);
    const resolvedColor = resolveColor(color, theme);
    const LucideComponent = ICON_REGISTRY[name];

    if (!LucideComponent) {
      if (__DEV__) {
        console.warn(`[Icon] Unregistered icon name "${String(name)}"`);
      }
      return (
        <View
          style={[{ width: resolvedSize, height: resolvedSize, opacity }, style]}
          testID={testID}
          accessibilityLabel={accessibilityLabel || String(name)}
          accessibilityRole="image"
        />
      );
    }

    return (
      <View
        style={[{ width: resolvedSize, height: resolvedSize, alignItems: 'center', justifyContent: 'center', opacity }, style]}
        testID={testID}
        accessibilityLabel={accessibilityLabel}
        accessibilityRole="image"
      >
        <LucideComponent
          size={resolvedSize}
          color={resolvedColor}
          strokeWidth={strokeWidth}
        />
      </View>
    );
  }
);

Icon.displayName = 'Icon';

export default Icon;
