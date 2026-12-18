/**
 * Mafia: After Dark - Action Panel
 * Night action interface for role-specific actions
 */

import React from 'react';
import { View, FlatList, TouchableOpacity, ScrollView } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  interpolateColor,
  Easing,
} from 'react-native-reanimated';
import { Box, Text, Icon, Avatar, PlayerRow } from '../primitives';
import { Countdown } from '../primitives/Countdown';
import { GameActionButton, ActionButtonVariant } from './GameActionButton';
import { Theme, Easings } from '../../theme';
import { GamePlayer, Faction, NightActionType } from '@mafia-after-dark/shared';
import { IconName } from '../primitives/Icon';

interface ActionPanelProps {
  phase: string;
  role: string;
  validActions: NightActionType[];
  validTargets: string[];
  selectedTarget: string | null;
  onTargetSelect: (targetId: string | null) => void;
  onActionSelect: (actionType: NightActionType | null) => void;
  pendingAction: NightActionType | null;
  actionConfirmed: boolean;
  onConfirm: () => void;
  timeRemaining: number;
  myFaction: Faction;
  players?: GamePlayer[];
}

const ACTION_LABELS: Record<NightActionType, string> = {
  'mafia-kill': 'Eliminate',
  'assassin-kill': 'Assassinate',
  'vigilante-kill': 'Shoot',
  'doctor-protect': 'Protect',
  'survivor-protect': 'Self-Protect',
  'police-investigate': 'Investigate',
  'spy-intel': 'Gather Intel',
  'mayor-reveal': 'Reveal Identity',
};

const ACTION_ICONS: Record<NightActionType, IconName> = {
  'mafia-kill': 'dagger',
  'assassin-kill': 'crosshairs',
  'vigilante-kill': 'gun',
  'doctor-protect': 'shield',
  'survivor-protect': 'vest',
  'police-investigate': 'magnify',
  'spy-intel': 'radio',
  'mayor-reveal': 'badge-account',
};

const ACTION_COLORS: Record<NightActionType, string> = {
  'mafia-kill': '#54252D',
  'assassin-kill': '#8D7757',
  'vigilante-kill': '#536779',
  'doctor-protect': '#536779',
  'survivor-protect': '#8D7757',
  'police-investigate': '#536779',
  'spy-intel': '#C4A36A',
  'mayor-reveal': '#C4A36A',
};

export function ActionPanel({
  role,
  validActions,
  validTargets,
  selectedTarget,
  onTargetSelect,
  onActionSelect,
  pendingAction,
  actionConfirmed,
  onConfirm,
  timeRemaining,
  myFaction,
  players = [],
}: ActionPanelProps): React.ReactElement {
  const panelOpacity = useSharedValue(0);
  const panelTranslateY = useSharedValue(30);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: panelOpacity.value,
    transform: [{ translateY: panelTranslateY.value }],
  }));

  React.useEffect(() => {
    panelOpacity.value = withTiming(1, { duration: 400, easing: Easings.smoothOut });
    panelTranslateY.value = withSpring(0, { damping: 18, stiffness: 150 });
  }, []);

  const getTargetPlayers = () => {
    return players.filter(p => validTargets.includes(p.id));
  };

  const renderTarget = ({ item }: { item: GamePlayer }) => (
    <TouchableOpacity
      onPress={() => onTargetSelect(item.id)}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        padding: Theme.spacing.md,
        backgroundColor: selectedTarget === item.id
          ? ACTION_COLORS[pendingAction!] + '20'
          : Theme.semanticColors.surface,
        borderRadius: Theme.borderRadius.lg,
        borderWidth: Theme.borderWidth.thin,
        borderColor: selectedTarget === item.id
          ? ACTION_COLORS[pendingAction!]
          : Theme.semanticColors.borderDefault,
        marginBottom: Theme.spacing.sm,
      }}
    >
      <Avatar
        size="md"
        initials={item.initials}
        avatar={item.avatar as any}
        faction={item.faction}
        status={item.alive ? 'alive' : 'eliminated'}
      />
      <Box style={{ flex: 1, marginLeft: Theme.spacing.md }}>
        <Text variant="body" style={{ color: Theme.semanticColors.textPrimary }}>
          {item.nickname}
        </Text>
        <Text variant="labelXSmall" style={{ color: Theme.semanticColors.textMuted, textTransform: 'uppercase' }}>
          {getFactionLabel(item.faction)}
        </Text>
      </Box>
      {selectedTarget === item.id && (
        <Icon name="check-circle-outline" size="lg" color={ACTION_COLORS[pendingAction!]} />
      )}
    </TouchableOpacity>
  );

  if (validActions.length === 0) {
    return (
      <Animated.View style={animatedStyle}>
        <Box style={{ padding: Theme.spacing.xl, alignItems: 'center' }}>
          <Icon name="moon-waning-crescent" size="xxl" color="textMuted" />
          <Text variant="sectionHeading" style={{ marginTop: Theme.spacing.lg, color: Theme.semanticColors.textSecondary, textAlign: 'center' }}>
            No Night Action
          </Text>
          <Text variant="body" style={{ color: Theme.semanticColors.textMuted, textAlign: 'center', marginTop: Theme.spacing.md }}>
            Your role has no night action.
          </Text>
        </Box>
      </Animated.View>
    );
  }

  return (
    <Animated.View style={animatedStyle}>
      <Box style={{ padding: Theme.spacing.lg, gap: Theme.spacing.lg }}>
        {/* Phase header */}
        <Box style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: Theme.spacing.md }}>
          <Box style={{ flexDirection: 'row', alignItems: 'center', gap: Theme.spacing.md }}>
            <Box
              w={44}
              h={44}
              rounded="round"
              bg={Theme.semanticColors.faction.mafia.primary + '20'}
              align="center"
              justify="center"
            >
              <Icon name="moon-waning-crescent" size="xl" color="faction-mafia-primary" />
            </Box>
            <Box>
              <Text variant="screenTitle" style={{ color: Theme.semanticColors.textPrimary }}>
                Night Phase
              </Text>
              <Text variant="labelSmall" style={{ color: Theme.semanticColors.textMuted }}>
                Choose your action
              </Text>
            </Box>
          </Box>
        </Box>

        {/* Action selection */}
        <Box style={{ gap: Theme.spacing.sm, marginBottom: Theme.spacing.lg }}>
          <Text variant="sectionHeading" style={{ color: Theme.semanticColors.textSecondary }}>
            Available Actions
          </Text>
          <Box style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Theme.spacing.sm }}>
            {validActions.map((action) => (
              <TouchableOpacity
                key={action}
                onPress={() => {
                  onActionSelect(action);
                  onTargetSelect(null);
                }}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  paddingHorizontal: Theme.spacing.md,
                  paddingVertical: Theme.spacing.sm,
                  backgroundColor: pendingAction === action
                    ? ACTION_COLORS[action] + '30'
                    : Theme.semanticColors.surfaceOverlay,
                  borderRadius: Theme.borderRadius.md,
                  borderWidth: Theme.borderWidth.thin,
                  borderColor: pendingAction === action
                    ? ACTION_COLORS[action]
                    : Theme.semanticColors.borderDefault,
                }}
              >
                <Icon name={ACTION_ICONS[action]} size="md" color={pendingAction === action ? ACTION_COLORS[action] : 'textSecondary'} />
                <Text
                  variant="labelSmall"
                  style={{
                    marginLeft: Theme.spacing.xs,
                    color: pendingAction === action ? ACTION_COLORS[action] : Theme.semanticColors.textPrimary,
                    fontWeight: pendingAction === action ? '600' : '400',
                  }}
                >
                  {ACTION_LABELS[action]}
                </Text>
              </TouchableOpacity>
            ))}
          </Box>
        </Box>

        {/* Target selection */}
        {pendingAction && validTargets.length > 0 && (
          <Box style={{ gap: Theme.spacing.sm, marginBottom: Theme.spacing.lg }}>
            <Text variant="sectionHeading" style={{ color: Theme.semanticColors.textSecondary }}>
              Select Target
            </Text>
            <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: 250 }}>
              <FlatList
                data={getTargetPlayers()}
                renderItem={renderTarget}
                keyExtractor={item => item.id}
                showsVerticalScrollIndicator={false}
              />
            </ScrollView>
          </Box>
        )}

        {/* Action description */}
        {pendingAction && (
          <Box
            style={{
              padding: Theme.spacing.md,
              backgroundColor: ACTION_COLORS[pendingAction] + '15',
              borderRadius: Theme.borderRadius.lg,
              borderWidth: Theme.borderWidth.thin,
              borderColor: ACTION_COLORS[pendingAction] + '40',
            }}
          >
            <Box style={{ flexDirection: 'row', alignItems: 'center', gap: Theme.spacing.md }}>
              <Icon name={ACTION_ICONS[pendingAction]} size="lg" color={ACTION_COLORS[pendingAction]} />
              <Box style={{ flex: 1 }}>
                <Text variant="bodySmall" style={{ color: ACTION_COLORS[pendingAction], fontWeight: '600' }}>
                  {ACTION_LABELS[pendingAction]}
                </Text>
                <Text variant="labelXSmall" style={{ color: Theme.semanticColors.textMuted }}>
                  {getActionDescription(pendingAction)}
                </Text>
              </Box>
              {selectedTarget && (
                <GameActionButton
                  variant="confirm"
                  label={actionConfirmed ? 'Confirmed' : 'Confirm'}
                  onPress={onConfirm}
                  disabled={actionConfirmed}
                  loading={actionConfirmed}
                />
              )}
            </Box>
          </Box>
        )}

        {/* Timer */}
        <Box
          style={{
            padding: Theme.spacing.md,
            backgroundColor: Theme.semanticColors.surfaceOverlay,
            borderRadius: Theme.borderRadius.lg,
            alignItems: 'center',
          }}
        >
          <Countdown duration={timeRemaining} variant="large" />
          <Text variant="labelSmall" style={{ color: Theme.semanticColors.textMuted, marginTop: Theme.spacing.xs }}>
            Time Remaining
          </Text>
        </Box>
      </Box>
    </Animated.View>
  );
}

function getActionDescription(action: NightActionType): string {
  const descriptions: Record<NightActionType, string> = {
    'mafia-kill': 'Mafia collectively chooses a target to eliminate.',
    'assassin-kill': 'Assassin independently eliminates a target.',
    'vigilante-kill': 'Vigilante takes justice into their own hands. Limited bullets.',
    'doctor-protect': 'Protect a player from night attacks. Cannot self-protect consecutively.',
    'survivor-protect': 'Use a bulletproof vest to survive the night. Limited uses.',
    'police-investigate': 'Investigate a player to learn if they are Mafia.',
    'spy-intel': 'Receive intelligence on how many players were targeted.',
    'mayor-reveal': 'Publicly reveal as Mayor to gain double voting power.',
  };
  return descriptions[action] || '';
}

function getFactionLabel(faction: Faction): string {
  switch (faction) {
    case 'town': return 'Town';
    case 'mafia': return 'Mafia';
    case 'neutral': return 'Neutral';
    default: return 'Unknown';
  }
}