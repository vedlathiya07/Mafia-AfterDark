/**
 * Mafia: After Dark - Night Phase View
 * Auto-selects single-action roles (Doctor, Police, Mafia, etc.), displays responsive
 * target grid, handles submission states cleanly, and never leaks hidden factions.
 */

import React, { useEffect, useMemo, useState } from 'react';
import { ScrollView, TouchableOpacity, View } from 'react-native';
import { Avatar, Box, Button, Icon, Text } from '../../../components/primitives';
import { Theme } from '../../../theme';
import {
  Faction,
  NightAction,
  NightActionType,
  PublicMatchPlayerDTO,
  RoleId,
} from '@mafia-after-dark/shared';
import { IconName } from '../../../components/primitives/Icon';

interface NightPhaseViewProps {
  myRole: RoleId | null;
  myFaction: Faction | null;
  alive: boolean;
  players: PublicMatchPlayerDTO[];
  availableActions: NightActionType[];
  validTargets: string[];
  submittedAction: NightAction | null;
  submissionState: 'idle' | 'selected' | 'submitting' | 'accepted' | 'rejected' | 'expired';
  feedback: string | null;
  mafiaTeammateIds: string[];
  investigationResults: Array<{ targetId: string; targetName: string; faction: Faction; round: number }>;
  onSubmitAction: (actionType: NightActionType, targetId: string) => void;
}

const ACTION_META: Record<
  NightActionType,
  { title: string; subtitle: string; verb: string; icon: IconName }
> = {
  'doctor-protect': {
    title: 'Who will you protect?',
    subtitle: 'Choose someone to guard tonight. They cannot be eliminated while protected.',
    verb: 'Protect',
    icon: 'shield',
  },
  'police-investigate': {
    title: 'Who will you investigate?',
    subtitle: 'Uncover whether your suspect belongs to Town, Mafia, or Neutral.',
    verb: 'Investigate',
    icon: 'magnify',
  },
  'mafia-kill': {
    title: "Choose tonight's target.",
    subtitle: 'Select a target for the Mafia elimination tonight.',
    verb: 'Eliminate',
    icon: 'dagger',
  },
  'vigilante-kill': {
    title: 'Vigilante Shot',
    subtitle: 'Take a calculated shot tonight (2 bullets max).',
    verb: 'Shoot',
    icon: 'gun',
  },
  'assassin-kill': {
    title: 'Assassinate a Target',
    subtitle: 'Eliminate a player to advance your solo contract.',
    verb: 'Assassinate',
    icon: 'crosshairs',
  },
  'survivor-protect': {
    title: 'Use Bulletproof Vest',
    subtitle: 'Protect yourself tonight (2 vests total).',
    verb: 'Equip Vest',
    icon: 'vest',
  },
  'spy-intel': {
    title: 'Gather Intelligence',
    subtitle: 'Listen in on tonight’s activity.',
    verb: 'Gather Intel',
    icon: 'radio',
  },
  'mayor-reveal': {
    title: 'Prepare Reveal',
    subtitle: 'Reveal your identity as Mayor for double voting power.',
    verb: 'Reveal',
    icon: 'badge-account',
  },
};

export function NightPhaseView({
  alive,
  players,
  availableActions,
  validTargets,
  submittedAction,
  submissionState,
  feedback,
  mafiaTeammateIds,
  investigationResults,
  onSubmitAction,
}: NightPhaseViewProps): React.ReactElement {
  const [selectedAction, setSelectedAction] = useState<NightActionType | null>(
    availableActions.length === 1 ? availableActions[0] : null
  );
  const [selectedTarget, setSelectedTarget] = useState<string | null>(
    submittedAction?.targetId || null
  );

  // Auto-select single available action whenever availableActions updates
  useEffect(() => {
    if (availableActions.length === 1) {
      setSelectedAction(availableActions[0]);
    } else if (availableActions.length === 0) {
      setSelectedAction(null);
    }
  }, [availableActions]);

  // Sync confirmed target
  useEffect(() => {
    if (submittedAction?.targetId) {
      setSelectedTarget(submittedAction.targetId);
    }
  }, [submittedAction]);

  const targetPlayers = useMemo(
    () => players.filter((p) => validTargets.includes(p.id)),
    [players, validTargets]
  );

  const selectedPlayer = useMemo(
    () => players.find((p) => p.id === selectedTarget) || null,
    [players, selectedTarget]
  );

  if (!alive) {
    return (
      <Box style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: Theme.spacing.xl, gap: Theme.spacing.md }}>
        <Icon name="eye" size="xxl" color="textSecondary" />
        <Text variant="sectionHeading" style={{ color: Theme.semanticColors.textPrimary, textAlign: 'center' }}>
          The City Sleeps
        </Text>
        <Text variant="body" style={{ color: Theme.semanticColors.textSecondary, textAlign: 'center' }}>
          You have been eliminated. Wait for morning to hear the night’s outcome.
        </Text>
      </Box>
    );
  }

  if (submittedAction || submissionState === 'accepted') {
    const actionType = submittedAction?.type || selectedAction || 'doctor-protect';
    const meta = ACTION_META[actionType];
    const targetName =
      players.find((p) => p.id === (submittedAction?.targetId || selectedTarget))?.nickname ||
      'Confirmed';
    return (
      <ScrollView contentContainerStyle={{ padding: Theme.spacing.lg, gap: Theme.spacing.lg }}>
        <Box
          style={{
            padding: Theme.spacing.xl,
            backgroundColor: Theme.semanticColors.surface,
            borderRadius: Theme.borderRadius.lg,
            borderWidth: Theme.borderWidth.thin,
            borderColor: Theme.semanticColors.brandPrimary,
            alignItems: 'center',
            gap: Theme.spacing.sm,
          }}
        >
          <Icon name="check-circle" size="xxl" color="brandPrimary" />
          <Text variant="sectionHeading" style={{ color: Theme.semanticColors.textPrimary, textAlign: 'center' }}>
            {meta.verb} Confirmed
          </Text>
          <Text variant="body" style={{ color: Theme.semanticColors.textSecondary, textAlign: 'center' }}>
            Target: {targetName}. Waiting for remaining night actions.
          </Text>
        </Box>
      </ScrollView>
    );
  }

  if (availableActions.length === 0) {
    return (
      <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: Theme.spacing.xl, gap: Theme.spacing.md }}>
        <Box style={{ alignItems: 'center', gap: Theme.spacing.md }}>
          <Icon name="moon-waning-crescent" size="xxl" color="brandPrimary" />
          <Text variant="sectionHeading" style={{ color: Theme.semanticColors.textPrimary, textAlign: 'center' }}>
            The City is Asleep
          </Text>
          <Text variant="body" style={{ color: Theme.semanticColors.textSecondary, textAlign: 'center' }}>
            You have no action tonight. Stay alert for morning announcements.
          </Text>
        </Box>
      </ScrollView>
    );
  }

  const activeMeta = selectedAction ? ACTION_META[selectedAction] : null;
  const requiresTarget = validTargets.length > 0;
  const canConfirm = Boolean(
    selectedAction &&
      (!requiresTarget || selectedTarget) &&
      submissionState !== 'submitting'
  );

  return (
    <ScrollView
      contentContainerStyle={{ padding: Theme.spacing.lg, gap: Theme.spacing.lg, paddingBottom: Theme.spacing.xxl }}
      showsVerticalScrollIndicator={false}
    >
      {/* Multi-action selector only when multiple actions exist */}
      {availableActions.length > 1 && (
        <Box style={{ gap: Theme.spacing.sm }}>
          <Text variant="labelSmall" style={{ color: Theme.semanticColors.textSecondary }}>
            Select Ability
          </Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Theme.spacing.sm }}>
            {availableActions.map((act) => {
              const meta = ACTION_META[act];
              const isSelected = selectedAction === act;
              return (
                <TouchableOpacity
                  key={act}
                  onPress={() => {
                    setSelectedAction(act);
                    setSelectedTarget(null);
                  }}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: Theme.spacing.xs,
                    paddingHorizontal: Theme.spacing.md,
                    paddingVertical: Theme.spacing.sm,
                    backgroundColor: isSelected
                      ? Theme.semanticColors.brandPrimary + '25'
                      : Theme.semanticColors.surface,
                    borderRadius: Theme.borderRadius.md,
                    borderWidth: Theme.borderWidth.thin,
                    borderColor: isSelected
                      ? Theme.semanticColors.brandPrimary
                      : Theme.semanticColors.borderDefault,
                  }}
                >
                  <Icon name={meta.icon} size="sm" color={isSelected ? 'brandPrimary' : 'textSecondary'} />
                  <Text variant="labelSmall" style={{ color: Theme.semanticColors.textPrimary }}>
                    {meta.verb}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </Box>
      )}

      {/* Action instruction */}
      {activeMeta && (
        <Box style={{ gap: Theme.spacing.xs }}>
          <Text variant="sectionHeading" style={{ color: Theme.semanticColors.textPrimary }}>
            {activeMeta.title}
          </Text>
          <Text variant="bodySmall" style={{ color: Theme.semanticColors.textSecondary }}>
            {activeMeta.subtitle}
          </Text>
        </Box>
      )}

      {/* Mafia teammates indicator (private to Mafia only) */}
      {mafiaTeammateIds.length > 0 && (
        <Box
          style={{
            padding: Theme.spacing.md,
            backgroundColor: Theme.semanticColors.faction.mafia.transparent,
            borderRadius: Theme.borderRadius.md,
            borderWidth: Theme.borderWidth.thin,
            borderColor: Theme.semanticColors.faction.mafia.primary,
          }}
        >
          <Text variant="labelSmall" style={{ color: Theme.semanticColors.textPrimary }}>
            Mafia Allies:{' '}
            {mafiaTeammateIds
              .map((id) => players.find((p) => p.id === id)?.nickname || 'Ally')
              .join(', ')}
          </Text>
        </Box>
      )}

      {/* Police prior investigation results */}
      {investigationResults.length > 0 && (
        <Box
          style={{
            padding: Theme.spacing.md,
            backgroundColor: Theme.semanticColors.surface,
            borderRadius: Theme.borderRadius.md,
            borderWidth: Theme.borderWidth.hairline,
            borderColor: Theme.semanticColors.borderDefault,
            gap: Theme.spacing.xs,
          }}
        >
          <Text variant="labelSmall" style={{ color: Theme.semanticColors.brandPrimary }}>
            Previous Investigations
          </Text>
          {investigationResults.map((res, idx) => (
            <Text key={`${res.targetId}-${idx}`} variant="bodySmall" style={{ color: Theme.semanticColors.textSecondary }}>
              Night {res.round}: {res.targetName} — {res.faction.toUpperCase()}
            </Text>
          ))}
        </Box>
      )}

      {/* Adaptive Target Grid */}
      {requiresTarget && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Theme.spacing.sm }}>
          {targetPlayers.map((player) => {
            const isSelected = selectedTarget === player.id;
            const largeCards = targetPlayers.length <= 6;
            return (
              <TouchableOpacity
                key={player.id}
                onPress={() => setSelectedTarget(player.id)}
                activeOpacity={0.75}
                style={{
                  width: '48.5%',
                  flexDirection: largeCards ? 'column' : 'row',
                  alignItems: 'center',
                  justifyContent: largeCards ? 'center' : 'flex-start',
                  gap: Theme.spacing.sm,
                  paddingVertical: largeCards ? Theme.spacing.lg : Theme.spacing.md,
                  paddingHorizontal: Theme.spacing.md,
                  backgroundColor: isSelected
                    ? Theme.semanticColors.brandPrimary + '22'
                    : Theme.semanticColors.surface,
                  borderRadius: Theme.borderRadius.md,
                  borderWidth: isSelected ? Theme.borderWidth.default : Theme.borderWidth.thin,
                  borderColor: isSelected
                    ? Theme.semanticColors.brandPrimary
                    : Theme.semanticColors.borderDefault,
                }}
              >
                <Avatar
                  size={largeCards ? 'lg' : 'sm'}
                  initials={player.initials}
                  avatar={player.avatar as any}
                  status="alive"
                />
                <View style={{ flex: largeCards ? 0 : 1, minWidth: 0, alignItems: largeCards ? 'center' : 'flex-start' }}>
                  <Text
                    variant="body"
                    style={{
                      color: Theme.semanticColors.textPrimary,
                      fontWeight: isSelected ? '600' : '500',
                      textAlign: largeCards ? 'center' : 'left',
                    }}
                    numberOfLines={1}
                  >
                    {player.nickname}
                  </Text>
                </View>
                {isSelected && (
                  <View style={largeCards ? { position: 'absolute', top: 10, right: 10 } : undefined}>
                    <Icon name="check" size="sm" color="brandPrimary" />
                  </View>
                )}
              </TouchableOpacity>
            );
          })}
        </View>
      )}

      {feedback && submissionState === 'rejected' && (
        <Text variant="bodySmall" style={{ color: '#E07A5F' }}>
          {feedback}
        </Text>
      )}

      {selectedAction && (
        <Button
          variant="primary"
          size="lg"
          fullWidth
          disabled={!canConfirm}
          loading={submissionState === 'submitting'}
          label={
            selectedPlayer && activeMeta
              ? `${activeMeta.verb} ${selectedPlayer.nickname}`
              : activeMeta
              ? `Confirm ${activeMeta.verb}`
              : 'Confirm Action'
          }
          onPress={() => {
            if (selectedAction && (!requiresTarget || selectedTarget)) {
              onSubmitAction(selectedAction, selectedTarget || '');
            }
          }}
        />
      )}
    </ScrollView>
  );
}
