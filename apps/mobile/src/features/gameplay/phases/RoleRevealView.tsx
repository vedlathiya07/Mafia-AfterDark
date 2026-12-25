/**
 * Mafia: After Dark - Private Role Reveal View
 * Confidential noir dossier with tap-to-unseal, original RolePortrait artwork,
 * tap-to-conceal privacy protection, and auto-conceal on app backgrounding.
 */

import React, { useEffect, useState } from 'react';
import { AppState, ScrollView, TouchableOpacity, View, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
} from 'react-native-reanimated';
import { Box, Button, Icon, Text } from '../../../components/primitives';
import { RolePortrait } from '../../../artwork';
import { Theme, Easings } from '../../../theme';
import { RoleId } from '@mafia-after-dark/shared';
import { getFactionColor, getRoleData } from '../../../utils/roleDisplay';
import { audioService, SOUND_KEYS } from '../../../services/audioService';
import { useProfileStore } from '../../../store/profileStore';
import ReactNativeHapticFeedback from 'react-native-haptic-feedback';

interface RoleRevealViewProps {
  myRole: RoleId | null;
  acknowledged: boolean;
  onAcknowledge: () => void;
}

export function RoleRevealView({
  myRole,
  acknowledged,
  onAcknowledge,
}: RoleRevealViewProps): React.ReactElement {
  const [unsealed, setUnsealed] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const reducedMotion = useProfileStore((s) => s.audioSettings?.reducedMotion ?? false);

  const revealScale = useSharedValue(0.95);
  const revealOpacity = useSharedValue(1);

  const animatedCardStyle = useAnimatedStyle(() => ({
    transform: [{ scale: revealScale.value }],
    opacity: revealOpacity.value,
  }));

  // Auto-conceal if app goes to background to protect privacy
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'background' || state === 'inactive') {
        setUnsealed(false);
      }
    });
    return () => sub.remove();
  }, []);

  const handleUnseal = () => {
    setUnsealed(true);
    audioService.playSfx(SOUND_KEYS.ROLE_REVEAL).catch(() => {});
    if (useProfileStore.getState().audioSettings?.hapticsEnabled) {
      ReactNativeHapticFeedback.trigger('impactMedium', { ignoreAndroidSystemSettings: false });
    }
    if (!reducedMotion) {
      revealScale.value = 0.94;
      revealOpacity.value = 0.4;
      revealScale.value = withSpring(1, { damping: 16, stiffness: 160 });
      revealOpacity.value = withTiming(1, { duration: 280, easing: Easings.smoothOut });
    } else {
      revealScale.value = 1;
      revealOpacity.value = 1;
    }
  };

  if (!myRole) {
    return (
      <Box style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: Theme.spacing.xl, gap: Theme.spacing.md }}>
        <Icon name="lock" size="xxl" color="brandPrimary" />
        <Text variant="sectionHeading" style={{ color: Theme.semanticColors.textPrimary, textAlign: 'center' }}>
          Dealing Identities...
        </Text>
        <Text variant="bodySmall" style={{ color: Theme.semanticColors.textSecondary, textAlign: 'center' }}>
          Assigning secret roles for this match.
        </Text>
      </Box>
    );
  }

  const role = getRoleData(myRole);
  const factionColor = getFactionColor(role.faction);
  const factionLabel =
    role.faction === 'town' ? 'Town' : role.faction === 'mafia' ? 'Mafia' : 'Neutral';

  if (!unsealed) {
    return (
      <ScrollView
        contentContainerStyle={styles.scrollCenter}
        showsVerticalScrollIndicator={false}
      >
        <Text variant="labelSmall" style={styles.eyebrow}>
          CONFIDENTIAL DOSSIER — KEEP SCREEN PRIVATE
        </Text>

        <TouchableOpacity
          onPress={handleUnseal}
          activeOpacity={0.85}
          style={styles.sealedEnvelope}
          accessibilityRole="button"
          accessibilityLabel="Tap to unseal your secret role"
          testID="role-reveal-unseal-btn"
        >
          <View style={styles.waxSeal}>
            <Icon name="lock" size="xl" color="textInverse" />
          </View>
          <Text variant="screenTitleSmall" style={styles.sealedTitle}>
            Your Identity Awaits
          </Text>
          <Text variant="bodySmall" style={styles.sealedSub}>
            Make sure no one else is looking at your screen, then tap to open your dossier.
          </Text>
          <View style={styles.unsealCta}>
            <Icon name="eye" size="sm" color="brandPrimary" />
            <Text variant="label" style={{ color: Theme.semanticColors.brandPrimary }}>
              Tap to Unseal Role
            </Text>
          </View>
        </TouchableOpacity>
      </ScrollView>
    );
  }

  return (
    <ScrollView
      contentContainerStyle={styles.scrollContainer}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.topRow}>
        <Text variant="labelSmall" style={styles.eyebrow}>
          CONFIDENTIAL DOSSIER
        </Text>
        <TouchableOpacity
          onPress={() => setUnsealed(false)}
          style={styles.concealBtn}
          accessible={true}
          accessibilityRole="button"
          accessibilityLabel="Conceal role"
          testID="role-reveal-conceal-btn"
        >
          <Icon name="eye-off" size="sm" color="textSecondary" />
          <Text variant="labelXSmall" style={{ color: Theme.semanticColors.textSecondary }}>
            Conceal
          </Text>
        </TouchableOpacity>
      </View>

      <Animated.View style={[styles.dossierCard, { borderColor: factionColor }, animatedCardStyle]}>
        <View style={styles.portraitWrap}>
          <RolePortrait roleId={myRole} size={112} />
        </View>

        <Text variant="roleName" style={styles.roleTitle}>
          {role.name}
        </Text>

        <View style={[styles.factionTag, { borderColor: factionColor }]}>
          <Text variant="labelSmall" style={{ color: factionColor, textTransform: 'uppercase', letterSpacing: 1 }}>
            {factionLabel}
          </Text>
        </View>

        <View style={styles.divider} />

        <View style={styles.infoBlock}>
          <Text variant="labelXSmall" style={styles.infoLabel}>
            OBJECTIVE
          </Text>
          <Text variant="body" style={styles.infoText}>
            {role.objective}
          </Text>
        </View>

        <View style={styles.infoBlock}>
          <Text variant="labelXSmall" style={styles.infoLabel}>
            ABILITY
          </Text>
          <Text variant="bodySmall" style={styles.infoText}>
            {role.ability}
          </Text>
        </View>

        {role.restrictions ? (
          <TouchableOpacity
            onPress={() => setShowDetails((prev) => !prev)}
            style={styles.moreDetailsToggle}
            accessibilityRole="button"
          >
            <Text variant="labelSmall" style={{ color: Theme.semanticColors.brandPrimary }}>
              {showDetails ? 'Hide Details' : 'More Details'}
            </Text>
            <Icon
              name={showDetails ? 'chevron-up' : 'chevron-down'}
              size="sm"
              color="brandPrimary"
            />
          </TouchableOpacity>
        ) : null}

        {showDetails && role.restrictions ? (
          <View style={styles.detailsBox}>
            <Text variant="labelXSmall" style={styles.infoLabel}>
              RESTRICTIONS & NOTES
            </Text>
            <Text variant="bodySmall" style={styles.detailsText}>
              {role.restrictions}
            </Text>
          </View>
        ) : null}
      </Animated.View>

      <Button
        variant={acknowledged ? 'secondary' : 'primary'}
        size="lg"
        fullWidth
        label={acknowledged ? 'Waiting for Night Phase...' : 'I Understand My Role'}
        onPress={onAcknowledge}
        testID="role-reveal-ack-btn"
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollCenter: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: Theme.spacing.lg,
    gap: Theme.spacing.lg,
  },
  scrollContainer: {
    padding: Theme.spacing.lg,
    gap: Theme.spacing.lg,
    paddingBottom: Theme.spacing.xxl,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  eyebrow: {
    color: Theme.semanticColors.brandPrimary,
    letterSpacing: 1.2,
    textAlign: 'center',
  },
  concealBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: Theme.spacing.sm,
    paddingVertical: 6,
    borderRadius: Theme.borderRadius.sm,
    backgroundColor: Theme.semanticColors.surface,
    borderWidth: Theme.borderWidth.hairline,
    borderColor: Theme.semanticColors.borderDefault,
  },
  sealedEnvelope: {
    padding: Theme.spacing.xxl,
    borderRadius: Theme.borderRadius.lg,
    backgroundColor: Theme.semanticColors.surface,
    borderWidth: Theme.borderWidth.thin,
    borderColor: Theme.semanticColors.brandPrimary,
    alignItems: 'center',
    gap: Theme.spacing.md,
  },
  waxSeal: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: Theme.semanticColors.brandPrimary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Theme.spacing.xs,
  },
  sealedTitle: {
    color: Theme.semanticColors.textPrimary,
    textAlign: 'center',
  },
  sealedSub: {
    color: Theme.semanticColors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
  },
  unsealCta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Theme.spacing.xs,
    marginTop: Theme.spacing.sm,
    paddingHorizontal: Theme.spacing.lg,
    paddingVertical: Theme.spacing.sm,
    borderRadius: Theme.borderRadius.md,
    borderWidth: Theme.borderWidth.thin,
    borderColor: Theme.semanticColors.brandPrimary,
    backgroundColor: Theme.colors.goldTransparent,
  },
  dossierCard: {
    padding: Theme.spacing.xl,
    borderRadius: Theme.borderRadius.lg,
    backgroundColor: Theme.semanticColors.surface,
    borderWidth: Theme.borderWidth.thin,
    gap: Theme.spacing.md,
  },
  portraitWrap: {
    alignItems: 'center',
    marginBottom: Theme.spacing.xs,
  },
  roleTitle: {
    color: Theme.semanticColors.textPrimary,
    textAlign: 'center',
  },
  factionTag: {
    alignSelf: 'center',
    paddingHorizontal: Theme.spacing.md,
    paddingVertical: 4,
    borderRadius: Theme.borderRadius.xs,
    borderWidth: Theme.borderWidth.thin,
    backgroundColor: Theme.semanticColors.surfaceElevated,
  },
  divider: {
    height: Theme.borderWidth.hairline,
    backgroundColor: Theme.semanticColors.borderDefault,
    marginVertical: Theme.spacing.xs,
  },
  infoBlock: {
    gap: 4,
  },
  infoLabel: {
    color: Theme.semanticColors.textMuted,
    letterSpacing: 1,
  },
  infoText: {
    color: Theme.semanticColors.textPrimary,
  },
  moreDetailsToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: Theme.spacing.xs,
  },
  detailsBox: {
    padding: Theme.spacing.md,
    borderRadius: Theme.borderRadius.md,
    backgroundColor: Theme.semanticColors.surfaceElevated,
    gap: 4,
  },
  detailsText: {
    color: Theme.semanticColors.textSecondary,
  },
});
