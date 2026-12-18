/**
 * Mafia: After Dark - Voting Card
 * Voting interface with candidate selection and confirmation
 */

import React, { useState, useEffect } from 'react';
import { View, FlatList } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  Easing,
} from 'react-native-reanimated';
import { Box, Text, Button, Icon, Avatar } from '../primitives';
import { Countdown } from '../primitives/Countdown';
import { Theme, Easings } from '../../theme';

interface Candidate {
  id: string;
  name: string;
  avatar?: any;
  initials: string;
  isSelf?: boolean;
  alive: boolean;
}

interface VotingCardProps {
  candidates: Candidate[];
  myVote: string | null;
  voteWeight: number;
  revoteActive: boolean;
  tiedCandidates: string[];
  onVote: (targetId: string | 'abstain') => void;
  onConfirm: () => void;
  timeRemaining: number;
  disabled?: boolean;
}

export function VotingCard({
  candidates,
  myVote,
  voteWeight,
  revoteActive,
  tiedCandidates,
  onVote,
  onConfirm,
  timeRemaining,
  disabled = false,
}: VotingCardProps): React.ReactElement {
  const cardOpacity = useSharedValue(0);
  const cardTranslateY = useSharedValue(30);
  const candidateOpacities = useSharedValue<Record<string, { opacity: number; translateX: number }>>({});

  const animatedCardStyle = useAnimatedStyle(() => ({
    opacity: cardOpacity.value,
    transform: [{ translateY: cardTranslateY.value }],
  }));

  React.useEffect(() => {
    cardOpacity.value = withTiming(1, { duration: 400, easing: Easings.smoothOut });
    cardTranslateY.value = withSpring(0, { damping: 18, stiffness: 150 });

    // Stagger candidate animations
    const newOpacities: Record<string, { opacity: number; translateX: number }> = {};
    candidates.forEach((candidate, index) => {
      newOpacities[candidate.id] = { opacity: 0, translateX: 30 };
      setTimeout(() => {
        newOpacities[candidate.id] = { opacity: 1, translateX: 0 };
        candidateOpacities.value = { ...candidateOpacities.value, [candidate.id]: newOpacities[candidate.id] };
      }, 200 + index * 80);
    });
    candidateOpacities.value = newOpacities;
  }, [candidates, revoteActive]);

  const handleVote = (targetId: string | 'abstain') => {
    if (disabled) return;
    onVote(targetId);
  };

  const isTied = (candidateId: string) => tiedCandidates.includes(candidateId);

  const renderCandidate = ({ item }: { item: Candidate }) => {
    const opacity = candidateOpacities.value[item.id]?.opacity ?? 1;
    const translateX = candidateOpacities.value[item.id]?.translateX ?? 0;

    return (
      <Animated.View
        style={[
          {
            opacity,
            transform: [{ translateX }],
          },
        ]}
      >
        <TouchableOpacity
          onPress={() => handleVote(item.id)}
          disabled={disabled || !item.alive || (revoteActive && !isTied(item.id))}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            padding: Theme.spacing.md,
            backgroundColor: myVote === item.id
              ? Theme.semanticColors.brandPrimary + '20'
              : Theme.semanticColors.surface,
            borderRadius: Theme.borderRadius.lg,
            borderWidth: Theme.borderWidth.thin,
            borderColor: myVote === item.id
              ? Theme.semanticColors.brandPrimary
              : (!item.alive || (revoteActive && !isTied(item.id)))
                ? Theme.semanticColors.borderDefault
                : Theme.semanticColors.borderDefault,
            opacity: !item.alive || (revoteActive && !isTied(item.id)) ? 0.5 : 1,
          }}
        >
          <Avatar
            size="md"
            initials={item.initials}
            avatar={item.avatar}
            status={item.alive ? 'alive' : 'eliminated'}
          />
          <Box style={{ flex: 1, marginLeft: Theme.spacing.md }}>
            <Box style={{ flexDirection: 'row', alignItems: 'center', gap: Theme.spacing.sm }}>
              <Text variant="body" style={{ color: Theme.semanticColors.textPrimary }}>
                {item.name}{item.isSelf && ' (You)'}
              </Text>
              {myVote === item.id && (
                <Icon name="check-circle-outline" size="md" color="brandPrimary" />
              )}
              {revoteActive && isTied(item.id) && (
                <Box
                  style={{
                    paddingHorizontal: Theme.spacing.xs,
                    paddingVertical: 1,
                    backgroundColor: Theme.semanticColors.status.warning + '20',
                    borderRadius: Theme.borderRadius.xs,
                  }}
                >
                  <Text variant="labelXSmall" style={{ color: Theme.semanticColors.status.warning, fontWeight: '600', textTransform: 'uppercase' }}>
                    Tied
                  </Text>
                </Box>
              )}
            </Box>
            {!item.alive && (
              <Text variant="labelXSmall" style={{ color: Theme.semanticColors.textMuted }}>
                Eliminated
              </Text>
            )}
            {revoteActive && !isTied(item.id) && (
              <Text variant="labelXSmall" style={{ color: Theme.semanticColors.textMuted }}>
                Not eligible for revote
              </Text>
            )}
          </Box>
          {myVote !== item.id && item.alive && !(revoteActive && !isTied(item.id)) && (
            <Icon name="chevron-right" size="md" color="textMuted" />
          )}
        </TouchableOpacity>
      </Animated.View>
    );
  };

  return (
    <Animated.View style={animatedCardStyle}>
      <Box style={{ padding: Theme.spacing.lg, gap: Theme.spacing.lg }}>

        {/* Header */}
        <Box style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: Theme.spacing.md }}>
          <Box style={{ flexDirection: 'row', alignItems: 'center', gap: Theme.spacing.md }}>
            <Box
              w={44}
              h={44}
              rounded="round"
              bg={Theme.semanticColors.brandPrimary + '20'}
              align="center"
              justify="center"
            >
              <Icon name={revoteActive ? 'refresh' : 'ballot'} size="xl" color="brandPrimary" />
            </Box>
            <Box>
              <Text variant="screenTitle" style={{ color: Theme.semanticColors.textPrimary }}>
                {revoteActive ? 'Revoting' : 'Voting'}
              </Text>
              <Text variant="labelSmall" style={{ color: Theme.semanticColors.textMuted }}>
                {revoteActive ? 'Tie breaker - vote for tied candidates' : 'Choose a player to eliminate'}
              </Text>
            </Box>
          </Box>
          <Countdown duration={timeRemaining} variant="compact" />
        </Box>

        {/* Vote weight indicator */}
        {voteWeight > 1 && (
          <Box
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: Theme.spacing.sm,
              padding: Theme.spacing.sm,
              backgroundColor: Theme.semanticColors.brandPrimary + '15',
              borderRadius: Theme.borderRadius.md,
              borderWidth: Theme.borderWidth.thin,
              borderColor: Theme.semanticColors.brandPrimary + '40',
            }}
          >
            <Icon name="numeric-2-box" size="lg" color="brandPrimary" />
            <Text variant="bodySmall" style={{ color: Theme.semanticColors.brandPrimary, fontWeight: '600' }}>
              Your vote counts as {voteWeight} (Mayor revealed)
            </Text>
          </Box>
        )}

        {/* Revote notice */}
        {revoteActive && tiedCandidates.length > 0 && (
          <Box
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: Theme.spacing.sm,
              padding: Theme.spacing.sm,
              backgroundColor: Theme.semanticColors.status.warning + '15',
              borderRadius: Theme.borderRadius.md,
              borderWidth: Theme.borderWidth.thin,
              borderColor: Theme.semanticColors.status.warning + '40',
            }}
          >
            <Icon name="alert-circle" size="lg" color="status.warning" />
            <Text variant="bodySmall" style={{ color: Theme.semanticColors.status.warning, flex: 1 }}>
              Revoting between tied candidates only
            </Text>
          </Box>
        )}

        {/* Candidates */}
        <Box style={{ gap: Theme.spacing.sm, marginBottom: Theme.spacing.md }}>
          <Text variant="sectionHeading" style={{ color: Theme.semanticColors.textSecondary }}>
            Candidates
          </Text>
          <FlatList
            data={candidates}
            renderItem={renderCandidate}
            keyExtractor={item => item.id}
            showsVerticalScrollIndicator={false}
          />
        </Box>

        {/* Abstain option */}
        <TouchableOpacity
          onPress={() => handleVote('abstain')}
          disabled={disabled}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            padding: Theme.spacing.md,
            backgroundColor: myVote === 'abstain' || myVote === null
              ? Theme.semanticColors.surfaceOverlay
              : Theme.semanticColors.surface,
            borderRadius: Theme.borderRadius.lg,
            borderWidth: Theme.borderWidth.thin,
            borderColor: myVote === 'abstain' || myVote === null
              ? Theme.semanticColors.brandPrimary
              : Theme.semanticColors.borderDefault,
            marginBottom: Theme.spacing.lg,
          }}
        >
          <Box
            w={44}
            h={44}
            rounded="round"
            bg={myVote === 'abstain' || myVote === null ? 'brandPrimary' : 'surfaceOverlay'}
            align="center"
            justify="center"
            style={{ marginRight: Theme.spacing.md }}
          >
            <Icon name="minus-circle" size="lg" color={myVote === 'abstain' || myVote === null ? 'textInverse' : 'textMuted'} />
          </Box>
          <Box style={{ flex: 1 }}>
            <Text variant="body" style={{ color: Theme.semanticColors.textPrimary }}>
              Abstain
            </Text>
            <Text variant="labelSmall" style={{ color: Theme.semanticColors.textMuted }}>
              Do not vote for anyone
            </Text>
          </Box>
          {(myVote === 'abstain' || myVote === null) && (
            <Icon name="check-circle-outline" size="md" color="brandPrimary" />
          )}
        </TouchableOpacity>

        {/* Confirm button */}
        {myVote !== null && myVote !== undefined && !disabled && (
          <Button
            variant="primary"
            size="xl"
            fullWidth
            label="Confirm Vote"
            icon={<Icon name="check" size="lg" />}
            onPress={onConfirm}
            loading={false}
          />
        )}

        {/* Vote status */}
        {myVote !== null && myVote !== undefined && (
          <Box
            style={{
              padding: Theme.spacing.md,
              backgroundColor: Theme.semanticColors.brandPrimary + '10',
              borderRadius: Theme.borderRadius.lg,
              borderWidth: Theme.borderWidth.thin,
              borderColor: Theme.semanticColors.brandPrimary + '30',
            }}
          >
            <Box style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Box style={{ flexDirection: 'row', alignItems: 'center', gap: Theme.spacing.sm }}>
                <Icon name={myVote === 'abstain' ? 'minus-circle' : 'account-check'} size="md" color="brandPrimary" />
                <Text variant="body" style={{ color: Theme.semanticColors.textPrimary }}>
                  {myVote === 'abstain' ? 'Abstaining' : `Voted for ${candidates.find(c => c.id === myVote)?.name || 'Unknown'}`}
                </Text>
              </Box>
              {voteWeight > 1 && (
                <Text variant="labelSmall" style={{ color: Theme.semanticColors.brandPrimary, fontWeight: '600' }}>
                  Weight: {voteWeight}
                </Text>
              )}
            </Box>
          </Box>
        )}
      </Box>
    </Animated.View>
  );
}

import { TouchableOpacity } from 'react-native';