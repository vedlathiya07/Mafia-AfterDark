/**
 * Mafia: After Dark - Role Configuration Screen
 * Configure roles for the game
 */

import React, { useState, useEffect } from 'react';
import { View, FlatList, Keyboard, TouchableOpacity } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  Easing,
  interpolateColor,
} from 'react-native-reanimated';
import { Box, Text, Button, Icon, Card, QuantitySelector, RadioGroup, Dropdown } from '../components/primitives';
import { Theme, AnimationPresets, Easings } from '../theme';
import { useNavigation, useRoute } from '@react-navigation/native';
import { socketService } from '../services/socketService';
import { roleRegistry, ROLES } from '@mafia-after-dark/game-engine';
import { RoleId, Faction, RoomSettings, GameMode } from '@mafia-after-dark/shared';
import { RootStackParamList } from '../navigation/types';
import { RouteProp } from '@react-navigation/native';

type RouteParams = RouteProp<RootStackParamList, 'RoleConfiguration'>;

const FACTION_GROUPS = [
  { faction: 'town' as Faction, label: 'Town', color: 'faction-town-primary', icon: 'shield' },
  { faction: 'mafia' as Faction, label: 'Mafia', color: 'faction-mafia-primary', icon: 'mask' },
  { faction: 'neutral' as Faction, label: 'Neutral', color: 'faction-neutral-primary', icon: 'target-account' },
];

export function RoleConfigurationScreen(): React.ReactElement {
  const navigation = useNavigation();
  const route = useRoute<RouteParams>();
  const { roomCode } = route.params;

  const [distributionMethod, setDistributionMethod] = useState<'auto' | 'manual' | 'hybrid'>('auto');
  const [roleCounts, setRoleCounts] = useState<Partial<Record<RoleId, number>>>({});
  const [gameMode, setGameMode] = useState<GameMode>('classic');
  const [playerCount, setPlayerCount] = useState(7);
  const [valid, setValid] = useState(true);
  const [errors, setErrors] = useState<string[]>([]);

  const formOpacity = useSharedValue(0);
  const formTranslateY = useSharedValue(30);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: formOpacity.value,
    transform: [{ translateY: formTranslateY.value }],
  }));

  useEffect(() => {
    formOpacity.value = withTiming(1, { duration: 600, easing: Easings.smoothOut });
    formTranslateY.value = withSpring(0, { damping: 18, stiffness: 150 });

    // Initialize with auto distribution
    updateAutoDistribution();
  }, []);

  const updateAutoDistribution = () => {
    const autoResult = roleRegistry.calculateFactionCounts(
      Object.fromEntries(
        Object.entries(roleRegistry.getDefaultCount).map(([k, v]) => [k, v])
      ) as Record<RoleId, number>
    );
    // Simplified - would use actual distribution logic
    const counts: Partial<Record<RoleId, number>> = {
      citizen: Math.max(0, playerCount - 4),
      police: 1,
      doctor: 1,
      mafia: Math.floor(playerCount / 3.5),
    };
    setRoleCounts(counts);
    validateConfiguration();
  };

  const validateConfiguration = () => {
    const validation = roleRegistry.validateConfiguration(roleCounts, playerCount);
    setValid(validation.valid);
    setErrors(validation.errors);
  };

  const handleRoleCountChange = (roleId: RoleId, count: number) => {
    setRoleCounts(prev => ({ ...prev, [roleId]: count }));
    setTimeout(validateConfiguration, 0);
  };

  const handlePlayerCountChange = (count: number) => {
    setPlayerCount(count);
    if (distributionMethod === 'auto') {
      updateAutoDistribution();
    }
  };

  const handleStartGame = () => {
    if (!valid) return;
    // Send to server
    const settings: Partial<RoomSettings> = {
      gameMode,
      playerCount,
      maxPlayers: playerCount,
      customRoles: roleCounts,
    };
    // socketService.updateRoomSettings(settings);
    navigation.navigate('RoleReveal', { roleId: 'citizen', canSkip: true }); // Placeholder
  };

  return (
    <View style={{ flex: 1, backgroundColor: Theme.semanticColors.background }}>
      <Box style={{ flex: 1, paddingHorizontal: Theme.spacing.xl, paddingVertical: Theme.spacing.xl }}>
        {/* Header */}
        <Box style={{ flexDirection: 'row', alignItems: 'center', gap: Theme.spacing.md, marginBottom: Theme.spacing.xl }}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Box w={44} h={44} rounded="round" bg="surfaceElevated" align="center" justify="center">
              <Icon name="chevron-left" size="lg" color="textPrimary" />
            </Box>
          </TouchableOpacity>
          <Box>
            <Text variant="screenTitle" style={{ color: Theme.semanticColors.textPrimary }}>
              Role Configuration
            </Text>
            <Text variant="labelSmall" style={{ color: Theme.semanticColors.textMuted }}>
              Build your game
            </Text>
          </Box>
        </Box>

        <Animated.ScrollView
          style={animatedStyle}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ gap: Theme.spacing.xl }}
        >
          {/* Distribution method */}
          <Card variant="elevated" style={{ padding: Theme.spacing.lg }}>
            <Text variant="sectionHeading" style={{ marginBottom: Theme.spacing.lg, color: Theme.semanticColors.textPrimary }}>
              Distribution Method
            </Text>
            <RadioGroup
              options={[
                { value: 'auto', label: 'Automatic', description: 'Balanced roles based on player count and game mode' },
                { value: 'manual', label: 'Manual', description: 'Set each role count individually' },
                { value: 'hybrid', label: 'Hybrid', description: 'Lock key roles, auto-fill the rest' },
              ] as const}
              value={distributionMethod}
              onChange={(value: 'auto' | 'manual' | 'hybrid') => setDistributionMethod(value)}
            />
          </Card>

          {/* Game mode & player count */}
          <Card variant="elevated" style={{ padding: Theme.spacing.lg }}>
            <Text variant="sectionHeading" style={{ marginBottom: Theme.spacing.lg, color: Theme.semanticColors.textPrimary }}>
              Game Settings
            </Text>
            <Box style={{ gap: Theme.spacing.md }}>
              <Dropdown<GameMode>
                value={gameMode}
                options={[
                  { value: 'classic', label: 'Classic', description: 'Balanced standard game' },
                  { value: 'quick', label: 'Quick', description: 'Fast-paced 5-7 players' },
                  { value: 'mystery', label: 'Mystery', description: 'Hidden roles' },
                  { value: 'advanced', label: 'Advanced', description: 'Full role set' },
                  { value: 'chaos', label: 'Chaos', description: 'Maximum roles' },
                ]}
                onValueChange={(value) => value !== null && setGameMode(value)}
                placeholder="Game mode"
              />
              <QuantitySelector
                label="Players"
                value={playerCount}
                min={5}
                max={15}
                onChange={handlePlayerCountChange}
                unit="players"
              />
            </Box>
          </Card>

          {/* Faction composition display */}
          <Card variant="outlined" style={{ padding: Theme.spacing.lg }}>
            <Text variant="sectionHeading" style={{ marginBottom: Theme.spacing.lg, color: Theme.semanticColors.textPrimary }}>
              Faction Balance
            </Text>
            <FactionBalanceDisplay roleCounts={roleCounts} playerCount={playerCount} />
          </Card>

          {/* Role list */}
          {FACTION_GROUPS.map((group) => (
            <RoleFactionSection
              key={group.faction}
              group={group}
              roleCounts={roleCounts}
              onChange={handleRoleCountChange}
              editable={distributionMethod !== 'auto'}
            />
          ))}

          {/* Validation errors */}
          {!valid && errors.length > 0 && (
            <Card variant="faction-mafia" style={{ padding: Theme.spacing.lg }}>
              <Text variant="sectionHeading" style={{ marginBottom: Theme.spacing.md, color: Theme.semanticColors.faction.mafia.text }}>
                Configuration Issues
              </Text>
              <Box style={{ gap: Theme.spacing.xs }}>
                {errors.map((error, i) => (
                  <Box key={i} style={{ flexDirection: 'row', alignItems: 'flex-start', gap: Theme.spacing.sm }}>
                    <Icon name="alert-circle" size="sm" color="faction-mafia-text" style={{ marginTop: 2 }} />
                    <Text variant="bodySmall" style={{ color: Theme.semanticColors.faction.mafia.text, flex: 1 }}>
                      {error}
                    </Text>
                  </Box>
                ))}
              </Box>
            </Card>
          )}

          {/* Start button */}
          <Button
            variant="primary"
            size="xl"
            fullWidth
            label="Continue to Role Reveal"
            onPress={handleStartGame}
            disabled={!valid}
          />
        </Animated.ScrollView>
      </Box>
    </View>
  );
}

function FactionBalanceDisplay({ roleCounts, playerCount }: { roleCounts: Partial<Record<RoleId, number>>; playerCount: number }) {
  const factionCounts = roleRegistry.calculateFactionCounts(roleCounts as Record<RoleId, number>);
  const total = Object.values(roleCounts).reduce((a, b) => a + b, 0);

  return (
    <Box style={{ flexDirection: 'row', gap: Theme.spacing.md, flexWrap: 'wrap' }}>
      {FACTION_GROUPS.map((group) => {
        const count = factionCounts[group.faction] || 0;
        const percentage = playerCount > 0 ? Math.round((count / playerCount) * 100) : 0;
        return (
          <Box
            key={group.faction}
            style={{
              flex: 1,
              minWidth: 80,
              padding: Theme.spacing.md,
              backgroundColor: (Theme.semanticColors as any)[group.color] + '15',
              borderRadius: Theme.borderRadius.md,
              borderWidth: Theme.borderWidth.thin,
              borderColor: (Theme.semanticColors as any)[group.color],
              alignItems: 'center',
            }}
          >
            <Box style={{ flexDirection: 'row', alignItems: 'center', gap: Theme.spacing.xs, marginBottom: Theme.spacing.xs }}>
              <Icon name={group.icon as any} size="md" color={group.color as any} />
              <Text variant="labelSmall" style={{ color: (Theme.semanticColors as any)[group.color], fontWeight: '600', textTransform: 'uppercase' }}>
                {group.label}
              </Text>
            </Box>
            <Text variant="numericLarge" style={{ color: (Theme.semanticColors as any)[group.color], fontWeight: '700' }}>
              {count}
            </Text>
            <Text variant="labelSmall" style={{ color: Theme.semanticColors.textMuted }}>
              {percentage}%
            </Text>
          </Box>
        );
      })}
    </Box>
  );
}

function RoleFactionSection({
  group,
  roleCounts,
  onChange,
  editable,
}: {
  group: { faction: Faction; label: string; color: string; icon: string };
  roleCounts: Partial<Record<RoleId, number>>;
  onChange: (roleId: RoleId, count: number) => void;
  editable: boolean;
}) {
  const roles = roleRegistry.getRolesByFaction(group.faction);

  return (
    <Card variant="elevated" style={{ padding: Theme.spacing.lg }}>
      <Box style={{ flexDirection: 'row', alignItems: 'center', gap: Theme.spacing.md, marginBottom: Theme.spacing.lg }}>
        <Box
          w={40}
          h={40}
          rounded="round"
          bg={(Theme.semanticColors as any)[group.color] + '20'}
          align="center"
          justify="center"
        >
          <Icon name={group.icon as any} size="lg" color={group.color as any} />
        </Box>
        <Text variant="sectionHeading" style={{ color: (Theme.semanticColors as any)[group.color] }}>
          {group.label}
        </Text>
      </Box>

      <Box style={{ gap: Theme.spacing.md }}>
        {roles.map((role) => (
          <Box
            key={role.id}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: Theme.spacing.md,
              backgroundColor: Theme.semanticColors.surfaceOverlay,
              borderRadius: Theme.borderRadius.md,
              borderWidth: Theme.borderWidth.thin,
              borderColor: roleCounts[role.id] ? (Theme.semanticColors as any)[group.color] : Theme.semanticColors.borderDefault,
            }}
          >
            <Box style={{ flexDirection: 'row', alignItems: 'center', gap: Theme.spacing.md, flex: 1 }}>
              <Box
                w={40}
                h={40}
                rounded="round"
                bg={(Theme.semanticColors as any)[group.color] + '20'}
                align="center"
                justify="center"
              >
                <Icon name={role.icon as any} size="md" color={group.color as any} />
              </Box>
              <Box style={{ minWidth: 0 }}>
                <Text variant="body" style={{ color: Theme.semanticColors.textPrimary, fontWeight: '500' }}>
                  {role.name}
                </Text>
                <Text variant="bodySmall" style={{ color: Theme.semanticColors.textMuted }}>
                  {role.objective}
                </Text>
              </Box>
            </Box>

            {editable ? (
              <QuantitySelector
                value={roleCounts[role.id] || 0}
                min={0}
                max={role.maxCount || 5}
                onChange={count => onChange(role.id, count)}
                disabled={!editable}
                style={{ minWidth: 140 }}
              />
            ) : (
              <Box
                w={50}
                h={40}
                rounded="md"
                bg={Theme.semanticColors.surfaceOverlay}
                align="center"
                justify="center"
              >
                <Text variant="numericMedium" style={{ color: Theme.semanticColors.textTertiary, fontFamily: Theme.fontFamilies.monoMedium }}>
                  {roleCounts[role.id] || 0}
                </Text>
              </Box>
            )}
          </Box>
        ))}
      </Box>
    </Card>
  );
}