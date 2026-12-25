/**
 * Mafia: After Dark - Join Room Screen
 * Clean code entry, deep-link prefill, and real socket error handling
 */

import React, { useState, useEffect } from 'react';
import { View, Keyboard, TouchableOpacity, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
} from 'react-native-reanimated';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import { Box, Text, Input, Button, Icon, ScreenContainer } from '../components/primitives';
import { Theme, Easings } from '../theme';
import { RootStackParamList } from '../navigation/types';
import { socketService } from '../services/socketService';
import { useProfileStore } from '../store/profileStore';

type RouteParams = RouteProp<RootStackParamList, 'JoinRoom'>;

export function JoinRoomScreen(): React.ReactElement {
  const navigation = useNavigation();
  const route = useRoute<RouteParams>();
  const { t } = useTranslation();
  const { profile } = useProfileStore();

  const [roomCode, setRoomCode] = useState(route.params?.roomCode?.toUpperCase() || '');
  const [error, setError] = useState('');
  const [joining, setJoining] = useState(false);

  const formOpacity = useSharedValue(0);
  const animatedStyle = useAnimatedStyle(() => ({
    opacity: formOpacity.value,
  }));

  useEffect(() => {
    formOpacity.value = withTiming(1, { duration: 280, easing: Easings.smoothOut });

    const unsubJoined = socketService.on('room:joined', ({ room }) => {
      setJoining(false);
      navigation.navigate('Lobby', { roomCode: room.code });
    });

    const unsubError = socketService.on('room:error', (err) => {
      setJoining(false);
      setError(err.message || 'Could not join room');
    });

    return () => {
      unsubJoined();
      unsubError();
    };
  }, [navigation]);

  const handleCodeChange = (text: string) => {
    const cleaned = text.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
    setRoomCode(cleaned);
    if (error) setError('');
  };

  const handlePasteCode = async () => {
    try {
      const Clipboard = require('react-native').Clipboard;
      const text = await Clipboard?.getString?.();
      if (text) {
        handleCodeChange(String(text));
      }
    } catch {
      // Clipboard unavailable
    }
  };

  const handleJoin = async () => {
    Keyboard.dismiss();
    const code = roomCode.trim().toUpperCase();
    if (code.length !== 6) {
      setError('Enter the 6-character room code');
      return;
    }

    setError('');
    setJoining(true);

    try {
      await socketService.connect();
      const nickname = profile?.nickname || `Player_${Math.random().toString(36).slice(2, 6)}`;
      socketService.joinRoom(code, nickname, profile?.avatar);
    } catch {
      setJoining(false);
      setError('Unable to reach game server. Check your server URL in Settings.');
    }
  };

  return (
    <ScreenContainer edges={['top', 'bottom']} scroll>
        {/* Header */}
        <Box style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn} accessibilityLabel="Back">
            <Icon name="chevron-left" size="lg" color="textPrimary" />
          </TouchableOpacity>
          <Box>
            <Text variant="screenTitle" style={{ color: Theme.semanticColors.textPrimary }}>
              {t('home.joinRoom')}
            </Text>
            <Text variant="bodySmall" style={{ color: Theme.semanticColors.textTertiary }}>
              Enter a 6-character room code or open an invite link
            </Text>
          </Box>
        </Box>

        <Animated.View style={[styles.form, animatedStyle]}>
          <Box style={styles.codePreview}>
            <Text variant="labelSmall" style={styles.codeLabel}>
              {t('lobby.roomCode')}
            </Text>
            <Text variant="timerLarge" style={styles.codeDisplay}>
              {roomCode ? roomCode.split('').join(' ') : '— — — — — —'}
            </Text>
          </Box>

          <Input
            label={t('lobby.roomCode')}
            placeholder="ABC123"
            value={roomCode}
            onChangeText={handleCodeChange}
            autoCapitalize="characters"
            autoCorrect={false}
            maxLength={6}
            error={error || undefined}
            testID="join-room-code-input"
          />

          <View style={{ flexDirection: 'row', gap: Theme.spacing.sm }}>
            <Button
              variant="secondary"
              size="md"
              label="Paste Code"
              icon={<Icon name="content-paste" size="sm" color="textPrimary" />}
              onPress={handlePasteCode}
              style={{ flex: 1 }}
              testID="join-room-paste-btn"
            />
          </View>

          <Box style={styles.submitWrap}>
            <Button
              variant="primary"
              size="lg"
              fullWidth
              loading={joining}
              disabled={joining || roomCode.length !== 6}
              label={t('home.joinRoom')}
              onPress={handleJoin}
              testID="join-room-submit-btn"
            />
          </Box>
        </Animated.View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Theme.semanticColors.background,
  },
  inner: {
    flex: 1,
    paddingHorizontal: Theme.spacing.xl,
    paddingTop: Theme.spacing.xxxl,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Theme.spacing.md,
    marginBottom: Theme.spacing.xxxl,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: Theme.borderRadius.md,
    backgroundColor: Theme.semanticColors.surface,
    borderWidth: Theme.borderWidth.thin,
    borderColor: Theme.semanticColors.borderDefault,
    alignItems: 'center',
    justifyContent: 'center',
  },
  form: {
    gap: Theme.spacing.xl,
  },
  codePreview: {
    alignItems: 'center',
    paddingVertical: Theme.spacing.xl,
    borderTopWidth: Theme.borderWidth.hairline,
    borderBottomWidth: Theme.borderWidth.hairline,
    borderColor: Theme.semanticColors.borderDefault,
  },
  codeLabel: {
    color: Theme.semanticColors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 1.5,
    marginBottom: Theme.spacing.sm,
  },
  codeDisplay: {
    color: Theme.semanticColors.brandPrimary,
    fontVariant: ['tabular-nums'],
    letterSpacing: 4,
  },
  submitWrap: {
    marginTop: Theme.spacing.sm,
  },
});
