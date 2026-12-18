/**
 * Mafia: After Dark - Join Room Screen
 * Enter room code to join a game
 */

import React, { useState, useRef, useEffect } from 'react';
import { View, Keyboard, TouchableOpacity } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  Easing,
  interpolateColor,
} from 'react-native-reanimated';
import { Box, Text, Input, Button, Icon } from '../components/primitives';
import { Theme, AnimationPresets, Easings } from '../theme';
import { useNavigation } from '@react-navigation/native';
import { socketService } from '../services/socketService';

export function JoinRoomScreen(): React.ReactElement {
  const navigation = useNavigation();
  const [roomCode, setRoomCode] = useState('');
  const [error, setError] = useState('');
  const [joining, setJoining] = useState(false);

  const formOpacity = useSharedValue(0);
  const formTranslateY = useSharedValue(40);
  const inputFocused = useSharedValue(0);
  const errorOpacity = useSharedValue(0);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: formOpacity.value,
    transform: [{ translateY: formTranslateY.value }],
  }));

  const animatedErrorStyle = useAnimatedStyle(() => ({
    opacity: errorOpacity.value,
    height: error ? undefined : 0,
  }));

  const animatedInputBorderStyle = useAnimatedStyle(() => ({
    borderColor: interpolateColor(inputFocused.value, [0, 1], [Theme.semanticColors.borderDefault, Theme.semanticColors.brandPrimary]),
    borderWidth: interpolateColor(inputFocused.value, [0, 1], [Theme.borderWidth.thin, Theme.borderWidth.default]),
  }));

  useEffect(() => {
    formOpacity.value = withTiming(1, { duration: 600, easing: Easings.smoothOut });
    formTranslateY.value = withSpring(0, { damping: 18, stiffness: 150 });
  }, []);

  useEffect(() => {
    if (error) {
      errorOpacity.value = withTiming(1, { duration: 300 });
    } else {
      errorOpacity.value = withTiming(0, { duration: 300 });
    }
  }, [error]);

  const formatRoomCode = (text: string) => {
    const cleaned = text.toUpperCase().replace(/[^A-Z0-9]/g, '');
    const formatted = cleaned.match(/.{1,4}/g)?.join(' ') || cleaned;
    setRoomCode(formatted);
    return formatted;
  };

  const handleJoin = () => {
    Keyboard.dismiss();
    const code = roomCode.replace(/\s/g, '');
    if (code.length < 4) {
      setError('Room code must be at least 4 characters');
      return;
    }
    setError('');
    setJoining(true);
    socketService.joinRoom(code, `Player_${Math.random().toString(36).substr(2, 6)}`);
  };

  const handlePaste = async () => {
    // Would use Clipboard API
  };

  return (
    <View style={{ flex: 1, backgroundColor: Theme.semanticColors.background }}>
      <Box style={{ flex: 1, paddingHorizontal: Theme.spacing.xl, paddingVertical: Theme.spacing.xl, justifyContent: 'center' }}>
        {/* Header */}
        <Box style={{ flexDirection: 'row', alignItems: 'center', gap: Theme.spacing.md, marginBottom: Theme.spacing.xxxl }}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Box w={44} h={44} rounded="round" bg="surfaceElevated" align="center" justify="center">
              <Icon name="chevron-left" size="lg" color="textPrimary" />
            </Box>
          </TouchableOpacity>
          <Box>
            <Text variant="screenTitle" style={{ color: Theme.semanticColors.textPrimary }}>
              Join Room
            </Text>
            <Text variant="labelSmall" style={{ color: Theme.semanticColors.textMuted }}>
              Enter the room code
            </Text>
          </Box>
        </Box>

        <Animated.View style={animatedStyle}>
          {/* Room code display */}
          <Box style={{ alignItems: 'center', marginBottom: Theme.spacing.xl }}>
            <Text variant="labelSmall" style={{ color: Theme.semanticColors.textMuted, textTransform: 'uppercase', letterSpacing: Theme.letterSpacing.wider, marginBottom: Theme.spacing.md }}>
              Room Code
            </Text>
            <Text variant="timerLarge" style={{ color: Theme.semanticColors.textPrimary, letterSpacing: Theme.letterSpacing.widest, fontFamily: Theme.fontFamilies.monoBold }}>
              {roomCode || '— — — —'}
            </Text>
          </Box>

          {/* Input field */}
          <Input
            label="Room Code"
            placeholder="A1B2"
            value={roomCode}
            onChangeText={formatRoomCode}
            autoCapitalize="characters"
            maxLength={19} // 4 chars + 3 spaces + buffer
            style={{ width: '100%', maxWidth: 300 }}
            onFocus={() => { inputFocused.value = withTiming(1, { duration: 150 }); }}
            onBlur={() => { inputFocused.value = withTiming(0, { duration: 150 }); }}
            autoFocus
          />

          {/* Error message */}
          <Animated.View style={animatedErrorStyle}>
            {error && (
              <Box
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: Theme.spacing.sm,
                  padding: Theme.spacing.md,
                  backgroundColor: Theme.semanticColors.status.error + '20',
                  borderRadius: Theme.borderRadius.md,
                  borderWidth: Theme.borderWidth.thin,
                  borderColor: Theme.semanticColors.status.error,
                }}
              >
                <Icon name="alert-circle" size="md" color="status-error" />
                <Text variant="bodySmall" style={{ color: Theme.semanticColors.status.error, flex: 1 }}>
                  {error}
                </Text>
              </Box>
            )}
          </Animated.View>

          {/* Action buttons */}
          <Box style={{ gap: Theme.spacing.md, marginTop: Theme.spacing.xl }}>
            <Button
              variant="primary"
              size="xl"
              fullWidth
              label="Join Room"
              icon={<Icon name="login" size="lg" color="textInverse" />}
              onPress={handleJoin}
              disabled={joining || roomCode.replace(/\s/g, '').length < 4}
              loading={joining}
            />
            <Button
              variant="outline"
              size="md"
              fullWidth
              label="Paste from Clipboard"
              icon={<Icon name="content-paste" size="md" color="brandPrimary" />}
              onPress={handlePaste}
            />
            <Button
              variant="ghost"
              size="md"
              fullWidth
              label="Scan QR Code"
              icon={<Icon name="qrcode-scan" size="md" color="textTertiary" />}
              onPress={() => { /* QR scanner */ }}
            />
          </Box>

          {/* Help text */}
          <Box style={{ marginTop: Theme.spacing.xl, alignItems: 'center' }}>
            <Text variant="bodySmall" style={{ color: Theme.semanticColors.textMuted, textAlign: 'center' }}>
              Room codes are 4-8 characters. Ask the host for the code.
            </Text>
          </Box>
        </Animated.View>
      </Box>
    </View>
  );
}