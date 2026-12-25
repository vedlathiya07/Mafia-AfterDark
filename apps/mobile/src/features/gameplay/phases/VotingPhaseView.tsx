/**
 * Mafia: After Dark - Voting & Revoting Phase View
 * Clear candidate selection, Abstain option, server-acknowledged confirmation, and revote tie context.
 */

import React, { useMemo, useState } from 'react';
import { ScrollView, TouchableOpacity, View } from 'react-native';
import { Avatar, Box, Button, Icon, Text } from '../../../components/primitives';
import { Theme } from '../../../theme';
import { PublicMatchPlayerDTO } from '@mafia-after-dark/shared';

interface VotingPhaseViewProps {
  alive: boolean;
  myPlayerId: string | null;
  players: PublicMatchPlayerDTO[];
  candidates: string[];
  revoteActive: boolean;
  submittedVoteTarget: string | 'abstain' | null;
  voteLocked: boolean;
  submissionState: 'idle' | 'selected' | 'submitting' | 'accepted' | 'rejected' | 'expired';
  feedback: string | null;
  onSubmitVote: (targetId: string | 'abstain') => void;
  onLockVote: () => void;
}

export function VotingPhaseView({
  alive,
  myPlayerId,
  players,
  candidates,
  revoteActive,
  submittedVoteTarget,
  voteLocked,
  submissionState,
  feedback,
  onSubmitVote,
  onLockVote,
}: VotingPhaseViewProps): React.ReactElement {
  const [selectedTarget, setSelectedTarget] = useState<string | 'abstain' | null>(submittedVoteTarget);

  const candidatePlayers = useMemo(() => {
    const idSet = new Set(candidates.length > 0 ? candidates : players.filter((p) => p.alive).map((p) => p.id));
    return players.filter((p) => p.alive && idSet.has(p.id) && p.id !== myPlayerId);
  }, [players, candidates, myPlayerId]);

  const effectiveSelected = submittedVoteTarget ?? selectedTarget;
  const selectedName =
    effectiveSelected === 'abstain'
      ? 'Abstain'
      : players.find((p) => p.id === effectiveSelected)?.nickname || null;

  if (!alive) {
    return (
      <Box style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: Theme.spacing.xl, gap: Theme.spacing.md }}>
        <Icon name="eye" size="xxl" color="textSecondary" />
        <Text variant="sectionHeading" style={{ color: Theme.semanticColors.textPrimary, textAlign: 'center' }}>
          Town Vote in Progress
        </Text>
        <Text variant="body" style={{ color: Theme.semanticColors.textSecondary, textAlign: 'center' }}>
          Eliminated players cannot vote. Observing the town decision.
        </Text>
      </Box>
    );
  }

  return (
    <ScrollView
      contentContainerStyle={{ padding: Theme.spacing.lg, gap: Theme.spacing.lg, paddingBottom: Theme.spacing.xxl }}
      showsVerticalScrollIndicator={false}
    >
      <Box style={{ gap: Theme.spacing.xs }}>
        <Text variant="sectionHeading" style={{ color: Theme.semanticColors.textPrimary }}>
          {revoteActive ? 'Tied Vote — Revote' : 'Who do you suspect?'}
        </Text>
        <Text variant="bodySmall" style={{ color: Theme.semanticColors.textSecondary }}>
          {revoteActive
            ? 'A tie occurred. Vote between the tied suspects or abstain. A second tie ends in no elimination.'
            : 'Select a suspect to eliminate today, or choose Abstain.'}
        </Text>
      </Box>

      {submittedVoteTarget && (
        <Box
          style={{
            padding: Theme.spacing.md,
            backgroundColor: Theme.semanticColors.surface,
            borderRadius: Theme.borderRadius.md,
            borderWidth: Theme.borderWidth.default,
            borderColor: Theme.semanticColors.brandPrimary,
            flexDirection: 'row',
            alignItems: 'center',
            gap: Theme.spacing.sm,
          }}
        >
          <Icon name="check-circle" size="md" color="brandPrimary" />
          <Text variant="bodySmall" style={{ color: Theme.semanticColors.textPrimary, flex: 1 }}>
            Vote recorded: {selectedName}. {voteLocked ? 'Locked in.' : 'Lock your vote when ready.'}
          </Text>
          <Box
            style={{
              paddingHorizontal: 8,
              paddingVertical: 3,
              borderWidth: 1,
              borderColor: Theme.semanticColors.brandPrimary,
              borderRadius: Theme.borderRadius.xs,
            }}
          >
            <Text variant="labelXSmall" style={{ color: Theme.semanticColors.brandPrimary, fontWeight: '700' }}>
              {voteLocked ? 'LOCKED' : 'VOTED'}
            </Text>
          </Box>
        </Box>
      )}

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Theme.spacing.sm }}>
        {candidatePlayers.map((player) => {
          const isSelected = effectiveSelected === player.id;
          const largeCards = candidatePlayers.length <= 6;
          return (
            <TouchableOpacity
              key={player.id}
              disabled={Boolean(submittedVoteTarget)}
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
              <Text
                variant="body"
                style={{
                  color: Theme.semanticColors.textPrimary,
                  flex: largeCards ? 0 : 1,
                  fontWeight: isSelected ? '600' : '500',
                  textAlign: largeCards ? 'center' : 'left',
                }}
                numberOfLines={1}
              >
                {player.nickname}
              </Text>
              {isSelected && (
                <View style={largeCards ? { position: 'absolute', top: 10, right: 10 } : undefined}>
                  <Icon name="check" size="sm" color="brandPrimary" />
                </View>
              )}
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Distinct Abstain option */}
      <TouchableOpacity
        disabled={Boolean(submittedVoteTarget)}
        onPress={() => setSelectedTarget('abstain')}
        activeOpacity={0.75}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: Theme.spacing.md,
          padding: Theme.spacing.md,
          backgroundColor:
            effectiveSelected === 'abstain'
              ? Theme.semanticColors.brandPrimary + '20'
              : Theme.semanticColors.surfaceOverlay,
          borderRadius: Theme.borderRadius.md,
          borderWidth: effectiveSelected === 'abstain' ? Theme.borderWidth.default : Theme.borderWidth.thin,
          borderColor:
            effectiveSelected === 'abstain'
              ? Theme.semanticColors.brandPrimary
              : Theme.semanticColors.borderDefault,
        }}
      >
        <Icon name="gavel" size="md" color={effectiveSelected === 'abstain' ? 'brandPrimary' : 'textSecondary'} />
        <View style={{ flex: 1 }}>
          <Text variant="body" style={{ color: Theme.semanticColors.textPrimary }}>
            Abstain
          </Text>
          <Text variant="labelXSmall" style={{ color: Theme.semanticColors.textMuted }}>
            Skip voting for any suspect this round
          </Text>
        </View>
        {effectiveSelected === 'abstain' && <Icon name="check" size="sm" color="brandPrimary" />}
      </TouchableOpacity>

      {feedback && submissionState === 'rejected' && (
        <Text variant="bodySmall" style={{ color: '#E07A5F' }}>
          {feedback}
        </Text>
      )}

      {!submittedVoteTarget ? (
        <Button
          variant="primary"
          size="lg"
          fullWidth
          disabled={!selectedTarget || submissionState === 'submitting'}
          loading={submissionState === 'submitting'}
          label={
            selectedName === 'Abstain'
              ? 'Confirm Abstain'
              : selectedName
              ? `Vote for ${selectedName}`
              : 'Select a Suspect or Abstain'
          }
          onPress={() => {
            if (selectedTarget) {
              onSubmitVote(selectedTarget);
            }
          }}
        />
      ) : !voteLocked ? (
        <Button
          variant="secondary"
          size="lg"
          fullWidth
          label="Lock In Vote"
          onPress={onLockVote}
        />
      ) : null}
    </ScrollView>
  );
}
