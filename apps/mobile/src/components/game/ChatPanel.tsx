/**
 * Mafia: After Dark - Chat Panel
 * In-game chat with channel support and voice integration
 */

import React, { useRef, useEffect, useState } from 'react';
import { View, FlatList, Keyboard, TextInput, ScrollView, TouchableOpacity } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  Easing,
} from 'react-native-reanimated';
import { Box, Text, Button, Icon, Avatar } from '../primitives';
import { Theme, Easings } from '../../theme';
import { ChatMessage, ChatChannel } from '@mafia-after-dark/shared';
import { IconName } from '../primitives/Icon';

interface ChatPanelProps {
  messages: ChatMessage[];
  activeChannel: ChatChannel;
  onChannelChange: (channel: ChatChannel) => void;
  onSendMessage: () => void;
  inputValue: string;
  onInputChange: (value: string) => void;
  voicePermission: 'public' | 'private' | 'restricted' | 'moderator';
  myPlayerId: string | null;
  speakingPlayers: Set<string>;
  microphoneMuted: boolean;
  onMicToggle: () => void;
}

const CHANNELS: { id: ChatChannel; label: string; icon: IconName; color: string }[] = [
  { id: 'public', label: 'All', icon: 'account-multiple', color: '#536779' },
  { id: 'mafia', label: 'Mafia', icon: 'crossbow', color: '#54252D' },
  { id: 'spectator', label: 'Spectator', icon: 'eye', color: '#8D7757' },
  { id: 'system', label: 'System', icon: 'information', color: '#C4A36A' },
];

export function ChatPanel({
  messages,
  activeChannel,
  onChannelChange,
  onSendMessage,
  inputValue,
  onInputChange,
  voicePermission,
  myPlayerId,
  speakingPlayers,
  microphoneMuted,
  onMicToggle,
}: ChatPanelProps): React.ReactElement {
  const listRef = useRef<FlatList<ChatMessage> | null>(null);
  const [showChannels, setShowChannels] = useState(false);
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  const messagesEndRef = useRef<View | null>(null);
  const inputOpacity = useSharedValue(1);
  const inputTranslateY = useSharedValue(0);

  const animatedInputStyle = useAnimatedStyle(() => ({
    opacity: inputOpacity.value,
    transform: [{ translateY: inputTranslateY.value }],
  }));

  useEffect(() => {
    const showSubscription = Keyboard.addListener('keyboardDidShow', (e) => {
      setKeyboardHeight(e.endCoordinates.height);
      inputTranslateY.value = withTiming(-e.endCoordinates.height, { duration: 250, easing: Easings.smoothOut });
    });
    const hideSubscription = Keyboard.addListener('keyboardDidHide', () => {
      setKeyboardHeight(0);
      inputTranslateY.value = withTiming(0, { duration: 250, easing: Easings.smoothOut });
    });
    return () => {
      showSubscription.remove();
      hideSubscription.remove();
    };
  }, []);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollToEnd({ animated: true });
    }
  }, [messages]);

  const scrollToBottom = () => {
    if (listRef.current) {
      listRef.current.scrollToEnd({ animated: true });
    }
  };

  const renderMessage = ({ item }: { item: ChatMessage }) => {
    const isOwn = item.senderId === myPlayerId;
    const isSystem = item.system;
    const channelColor = CHANNELS.find(c => c.id === item.channel)?.color || Theme.semanticColors.textPrimary;

    return (
      <Box
        style={{
          flexDirection: 'row',
          paddingHorizontal: Theme.spacing.md,
          paddingVertical: Theme.spacing.sm,
          marginHorizontal: Theme.spacing.md,
          marginVertical: Theme.spacing.xs,
          backgroundColor: isOwn
            ? Theme.semanticColors.brandPrimary + '15'
            : isSystem
            ? Theme.semanticColors.surfaceOverlay
            : 'transparent',
          borderRadius: Theme.borderRadius.md,
          alignSelf: isOwn ? 'flex-end' : 'flex-start',
          maxWidth: '85%',
        }}
      >
        {!isOwn && !isSystem && (
          <Avatar
            size="xs"
            initials={item.senderName.slice(0, 2).toUpperCase()}
            style={{ marginRight: Theme.spacing.sm, marginTop: 2 }}
          />
        )}
        <Box style={{ flex: 1, maxWidth: '80%' }}>
          <Box style={{ flexDirection: 'row', alignItems: 'center', gap: Theme.spacing.xs, marginBottom: 2 }}>
            {!isOwn && !isSystem && (
              <Text variant="labelXSmall" style={{ color: Theme.semanticColors.textSecondary, fontWeight: '600' }}>
                {item.senderName}
              </Text>
            )}
            {item.senderRole && (
              <Box
                style={{
                  paddingHorizontal: Theme.spacing.xs,
                  paddingVertical: 1,
                  backgroundColor: channelColor + '20',
                  borderRadius: Theme.borderRadius.xs,
                }}
              >
                <Text variant="labelXSmall" style={{ color: channelColor, fontWeight: '600', textTransform: 'uppercase' }}>
                  {item.senderRole}
                </Text>
              </Box>
            )}
            <Text variant="labelXSmall" style={{ color: Theme.semanticColors.textMuted }}>
              {new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </Text>
          </Box>
          <Text
            variant={isSystem ? 'bodySmall' : 'body'}
            style={{
              color: isSystem ? Theme.semanticColors.textMuted : Theme.semanticColors.textPrimary,
              fontStyle: isSystem ? 'italic' : 'normal',
            }}
          >
            {item.message}
          </Text>
        </Box>
        {isOwn && (
          <Avatar
            size="xs"
            initials={myPlayerId ? 'Y' : '?'}
            style={{ marginLeft: Theme.spacing.sm, marginTop: 2 }}
          />
        )}
      </Box>
    );
  };

  const channelColor = CHANNELS.find(c => c.id === activeChannel)?.color || Theme.semanticColors.brandPrimary;

  return (
    <Box style={{ flex: 1, flexDirection: 'column', backgroundColor: Theme.semanticColors.background }}>
      {/* Channel tabs */}
      <Box
        style={{
          flexDirection: 'row',
          gap: Theme.spacing.xs,
          paddingHorizontal: Theme.spacing.md,
          paddingVertical: Theme.spacing.sm,
          backgroundColor: Theme.semanticColors.surface,
          borderBottomWidth: Theme.borderWidth.hairline,
          borderBottomColor: Theme.semanticColors.borderDefault,
        }}
      >
        {CHANNELS
          .filter(c => {
            if (c.id === 'mafia') return voicePermission === 'private' || voicePermission === 'public';
            if (c.id === 'spectator') return voicePermission === 'restricted';
            return true;
          })
          .map((channel) => (
            <TouchableOpacity
              key={channel.id}
              onPress={() => onChannelChange(channel.id)}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: Theme.spacing.xs,
                paddingHorizontal: Theme.spacing.md,
                paddingVertical: Theme.spacing.xs,
                backgroundColor: activeChannel === channel.id
                  ? channel.color + '30'
                  : Theme.semanticColors.surfaceOverlay,
                borderRadius: Theme.borderRadius.md,
                borderWidth: Theme.borderWidth.thin,
                borderColor: activeChannel === channel.id ? channel.color : 'transparent',
              }}
            >
              <Icon name={channel.icon} size="sm" color={activeChannel === channel.id ? channel.color : 'textMuted'} />
              <Text
                variant="labelSmall"
                style={{
                  color: activeChannel === channel.id ? channel.color : Theme.semanticColors.textMuted,
                  fontWeight: activeChannel === channel.id ? '600' : '400',
                }}
              >
                {channel.label}
              </Text>
            </TouchableOpacity>
          ))}
      </Box>

      {/* Messages */}
      <FlatList
        ref={listRef}
        data={messages}
        renderItem={renderMessage}
        keyExtractor={(item, index) => item.id || index.toString()}
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: Theme.spacing.lg }}
        showsVerticalScrollIndicator={false}
        inverted={false}
        ListFooterComponent={<Box ref={messagesEndRef} style={{ height: 20 }} />}
        onContentSizeChange={scrollToBottom}
      />

      {/* Voice status */}
      <Box
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: Theme.spacing.md,
          paddingHorizontal: Theme.spacing.md,
          paddingVertical: Theme.spacing.sm,
          backgroundColor: Theme.semanticColors.surface,
          borderTopWidth: Theme.borderWidth.hairline,
          borderTopColor: Theme.semanticColors.borderDefault,
        }}
      >
        <Button
          variant={microphoneMuted ? 'ghost' : 'primary'}
          size="sm"
          icon={<Icon name={microphoneMuted ? 'microphone-off' : 'microphone'} size="md" />}
          label={microphoneMuted ? 'Muted' : 'Live'}
          onPress={onMicToggle}
        />
        <Box style={{ flex: 1 }}>
          <Text variant="labelSmall" style={{ color: voicePermission === 'restricted' ? 'status.warning' : 'textSecondary' }}>
            {getVoicePermissionLabel(voicePermission)}
          </Text>
          {speakingPlayers.size > 0 && (
            <Text variant="labelXSmall" style={{ color: Theme.semanticColors.brandPrimary }}>
              {speakingPlayers.size} speaking
            </Text>
          )}
        </Box>
      </Box>

      {/* Input */}
      <Animated.View style={[animatedInputStyle, { paddingHorizontal: Theme.spacing.md, paddingVertical: Theme.spacing.sm }]}>
        <Box style={{ flexDirection: 'row', alignItems: 'center', gap: Theme.spacing.sm }}>
          <Box style={{ flex: 1, flexDirection: 'row', alignItems: 'center', backgroundColor: Theme.semanticColors.surfaceOverlay, borderRadius: Theme.borderRadius.lg, paddingHorizontal: Theme.spacing.md }}>
            <TextInput
              placeholder={`Message (${activeChannel})...`}
              value={inputValue}
              onChangeText={onInputChange}
              style={{ flex: 1, paddingVertical: Theme.spacing.sm, color: Theme.semanticColors.textPrimary }}
              maxLength={500}
              multiline={false}
              returnKeyType="send"
              onSubmitEditing={onSendMessage}
              placeholderTextColor={Theme.semanticColors.textMuted}
            />
          </Box>
          <Button
            variant="primary"
            size="md"
            icon={<Icon name="arrow-right" size="md" />}
            onPress={onSendMessage}
            disabled={!inputValue.trim()}
          />
        </Box>
      </Animated.View>
    </Box>
  );
}

function getVoicePermissionLabel(permission: 'public' | 'private' | 'restricted' | 'moderator'): string {
  switch (permission) {
    case 'public': return 'Public voice chat';
    case 'private': return 'Private Mafia voice';
    case 'restricted': return 'Voice restricted';
    case 'moderator': return 'Moderator only';
    default: return 'Unknown';
  }
}