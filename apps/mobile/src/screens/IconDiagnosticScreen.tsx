/**
 * Mafia: After Dark - Development-Only Icon Diagnostic Screen
 * Renders every registered icon in ICON_REGISTRY to verify SVG rendering.
 * Excluded from production builds via __DEV__ guard in AppNavigator.
 */

import React from 'react';
import { FlatList, TouchableOpacity, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Icon, REGISTERED_ICON_NAMES, ScreenContainer, Text } from '../components/primitives';
import { Theme } from '../theme';

export function IconDiagnosticScreen(): React.ReactElement {
  const navigation = useNavigation();

  return (
    <ScreenContainer
      header={
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            paddingHorizontal: Theme.spacing.lg,
            paddingVertical: Theme.spacing.md,
            borderBottomWidth: Theme.borderWidth.hairline,
            borderBottomColor: Theme.semanticColors.borderDefault,
          }}
        >
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            style={{ marginRight: Theme.spacing.md }}
          >
            <Icon name="arrow-left" size={22} color={Theme.semanticColors.textPrimary} />
          </TouchableOpacity>
          <View style={{ flex: 1 }}>
            <Text variant="sectionHeading" color="textPrimary">
              Icon Registry Diagnostic
            </Text>
            <Text variant="labelXSmall" color="textSecondary">
              {REGISTERED_ICON_NAMES.length} registered SVG icons (dev only)
            </Text>
          </View>
        </View>
      }
    >
      <FlatList
        data={REGISTERED_ICON_NAMES}
        keyExtractor={(item) => item}
        numColumns={3}
        contentContainerStyle={{ paddingVertical: Theme.spacing.md }}
        renderItem={({ item }) => (
          <View
            style={{
              flex: 1,
              alignItems: 'center',
              paddingVertical: Theme.spacing.md,
              paddingHorizontal: Theme.spacing.xs,
              borderBottomWidth: Theme.borderWidth.hairline,
              borderBottomColor: Theme.semanticColors.borderSubtle,
            }}
          >
            <Icon name={item} size={22} color={Theme.semanticColors.brandPrimary} />
            <Text
              variant="labelXSmall"
              color="textSecondary"
              numberOfLines={1}
              style={{ marginTop: 6, textAlign: 'center', fontSize: 10 }}
            >
              {item}
            </Text>
          </View>
        )}
      />
    </ScreenContainer>
  );
}

export default IconDiagnosticScreen;
