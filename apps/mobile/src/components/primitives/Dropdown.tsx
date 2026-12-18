/**
 * Mafia: After Dark - Dropdown Primitive
 * Reliable modal-backed selection sheet with Reanimated motion and safe-area support.
 * Uses React Native Modal so options never clip inside ScrollViews or Card containers.
 */

import React, { forwardRef, useState, useEffect } from 'react';
import {
  View,
  ViewStyle,
  TextStyle,
  StyleProp,
  Keyboard,
  TouchableOpacity,
  Modal,
  ScrollView,
  Pressable,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
} from 'react-native-reanimated';
import { Box } from './Box';
import { Text } from './Text';
import { Icon } from './Icon';
import { Theme, AnimationPresets } from '../../theme';

export interface DropdownOption<T = string> {
  value: T;
  label: string;
  description?: string;
  icon?: React.ReactNode;
  disabled?: boolean;
}

export interface DropdownProps<T = string> {
  /** Selected value */
  value: T | null;
  /** Options array */
  options: DropdownOption<T>[];
  /** Value change handler */
  onValueChange: (value: T | null) => void;
  /** Placeholder text */
  placeholder?: string;
  /** Label */
  label?: string;
  /** Error message */
  error?: string;
  /** Helper text */
  helperText?: string;
  /** Disabled state */
  disabled?: boolean;
  /** Required indicator */
  required?: boolean;
  /** Kept for API compatibility; always uses reliable Modal sheet on mobile */
  useBottomSheet?: boolean;
  /** Max height of dropdown menu */
  maxHeight?: number;
  /** Custom container style */
  style?: StyleProp<ViewStyle>;
  /** Custom trigger style */
  triggerStyle?: StyleProp<ViewStyle>;
  /** Custom text style */
  textStyle?: StyleProp<TextStyle>;
  /** Custom label style */
  labelStyle?: StyleProp<TextStyle>;
  /** Custom error style */
  errorStyle?: StyleProp<TextStyle>;
  /** Custom helper text style */
  helperTextStyle?: StyleProp<TextStyle>;
  /** Test ID */
  testID?: string;
  /** Accessibility label */
  accessibilityLabel?: string;
  /** Render custom option */
  renderOption?: (option: DropdownOption<T>, isSelected: boolean) => React.ReactNode;
}

function DropdownComponent<T = string>(
  {
    value,
    options,
    onValueChange,
    placeholder = 'Select...',
    label,
    error,
    helperText,
    disabled = false,
    required = false,
    maxHeight = 360,
    style,
    triggerStyle,
    textStyle,
    labelStyle,
    errorStyle,
    helperTextStyle,
    testID,
    accessibilityLabel,
    renderOption,
  }: DropdownProps<T>,
  _ref: React.ForwardedRef<any>
) {
  const theme = Theme as any;
  const insets = useSafeAreaInsets();
  const [isOpen, setIsOpen] = useState(false);

  const sheetTranslateY = useSharedValue(240);
  const chevronRotate = useSharedValue(0);

  const animatedSheetStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: sheetTranslateY.value }],
  }));

  const animatedChevronStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${chevronRotate.value}deg` }],
  }));

  useEffect(() => {
    if (isOpen) {
      sheetTranslateY.value = 240;
      sheetTranslateY.value = withSpring(0, AnimationPresets.bottomSheetEnter);
      chevronRotate.value = withTiming(180, { duration: 180 });
    } else {
      chevronRotate.value = withTiming(0, { duration: 180 });
    }
  }, [isOpen, sheetTranslateY, chevronRotate]);

  const isSelected = (optionValue: T) => value !== null && value === optionValue;
  const selectedOption = options.find((opt) => isSelected(opt.value));
  const displayValue = selectedOption?.label || placeholder;

  const openMenu = () => {
    if (disabled) return;
    Keyboard.dismiss();
    setIsOpen(true);
  };

  const closeMenu = () => {
    setIsOpen(false);
  };

  const handleOptionPress = (optionValue: T) => {
    onValueChange(optionValue);
    closeMenu();
  };

  return (
    <Box style={style} testID={testID}>
      {label ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: theme.spacing.xs }}>
          <Text
            variant="label"
            style={[
              { color: error ? theme.semanticColors.status.error : theme.semanticColors.textSecondary },
              labelStyle,
            ]}
          >
            {label}
          </Text>
          {required ? (
            <Text variant="label" style={{ color: theme.semanticColors.status.error, marginLeft: 4 }}>
              *
            </Text>
          ) : null}
        </View>
      ) : null}

      <TouchableOpacity
        style={[
          {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            minHeight: theme.heights.inputMD,
            paddingHorizontal: theme.spacing.md,
            paddingVertical: theme.spacing.sm,
            backgroundColor: theme.semanticColors.surface,
            borderRadius: theme.borderRadius.md,
            borderWidth: theme.borderWidth.thin,
            borderColor: error
              ? theme.semanticColors.status.error
              : isOpen
              ? theme.semanticColors.brandPrimary
              : theme.semanticColors.borderDefault,
            opacity: disabled ? 0.5 : 1,
          },
          triggerStyle,
        ]}
        onPress={openMenu}
        disabled={disabled}
        activeOpacity={0.75}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel || label}
        accessibilityState={{ expanded: isOpen, disabled }}
        testID={testID ? `${testID}-trigger` : undefined}
      >
        <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', marginRight: theme.spacing.sm }}>
          {selectedOption?.icon ? (
            <View style={{ marginRight: theme.spacing.sm }}>{selectedOption.icon}</View>
          ) : null}
          <Text
            variant="body"
            numberOfLines={1}
            style={[
              {
                color: selectedOption
                  ? theme.semanticColors.textPrimary
                  : theme.semanticColors.textMuted,
              },
              textStyle,
            ]}
          >
            {displayValue}
          </Text>
        </View>

        <Animated.View style={animatedChevronStyle}>
          <Icon
            name="chevron-down"
            size={18}
            color={error ? theme.semanticColors.status.error : theme.semanticColors.textSecondary}
          />
        </Animated.View>
      </TouchableOpacity>

      {error ? (
        <Text
          variant="bodyXSmall"
          style={[{ color: theme.semanticColors.status.error, marginTop: theme.spacing.xs }, errorStyle]}
        >
          {error}
        </Text>
      ) : null}

      {helperText && !error ? (
        <Text
          variant="bodyXSmall"
          style={[{ color: theme.semanticColors.textMuted, marginTop: theme.spacing.xs }, helperTextStyle]}
        >
          {helperText}
        </Text>
      ) : null}

      <Modal
        visible={isOpen}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={closeMenu}
      >
        <View style={{ flex: 1, justifyContent: 'flex-end' }}>
          <Pressable
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              backgroundColor: theme.semanticColors.overlay,
            }}
            onPress={closeMenu}
          />

          <Animated.View
            style={[
              animatedSheetStyle,
              {
                backgroundColor: theme.semanticColors.surface,
                borderTopLeftRadius: theme.borderRadius.xl,
                borderTopRightRadius: theme.borderRadius.xl,
                borderTopWidth: theme.borderWidth.hairline,
                borderTopColor: theme.semanticColors.borderDefault,
                paddingBottom: Math.max(insets.bottom, theme.spacing.md),
                maxHeight: '72%',
              },
            ]}
          >
            <View style={{ alignItems: 'center', paddingVertical: theme.spacing.sm }}>
              <View
                style={{
                  width: 36,
                  height: 4,
                  borderRadius: 2,
                  backgroundColor: theme.semanticColors.borderDefault,
                }}
              />
            </View>

            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingHorizontal: theme.spacing.lg,
                paddingBottom: theme.spacing.md,
                borderBottomWidth: theme.borderWidth.hairline,
                borderBottomColor: theme.semanticColors.borderSubtle,
              }}
            >
              <Text variant="sectionHeadingSmall" color="textPrimary">
                {label || placeholder}
              </Text>
              <TouchableOpacity
                onPress={closeMenu}
                hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                accessibilityLabel="Close menu"
              >
                <Icon name="close" size={20} color="textSecondary" />
              </TouchableOpacity>
            </View>

            <ScrollView
              style={{ maxHeight }}
              bounces={false}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              {options.map((option, index) => {
                const selected = isSelected(option.value);
                return (
                  <TouchableOpacity
                    key={String(option.value)}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      paddingHorizontal: theme.spacing.lg,
                      paddingVertical: theme.spacing.md,
                      minHeight: 52,
                      backgroundColor: selected
                        ? theme.semanticColors.brandPrimary + '16'
                        : 'transparent',
                      borderBottomWidth: index < options.length - 1 ? theme.borderWidth.hairline : 0,
                      borderBottomColor: theme.semanticColors.borderSubtle,
                      opacity: option.disabled ? 0.45 : 1,
                    }}
                    onPress={() => !option.disabled && handleOptionPress(option.value)}
                    disabled={option.disabled}
                    activeOpacity={0.7}
                    accessibilityRole="menuitem"
                    accessibilityState={{ selected, disabled: option.disabled }}
                    testID={testID ? `${testID}-option-${String(option.value)}` : undefined}
                  >
                    {renderOption ? (
                      renderOption(option, selected)
                    ) : (
                      <>
                        {option.icon ? (
                          <View style={{ marginRight: theme.spacing.md, width: 24, alignItems: 'center' }}>
                            {option.icon}
                          </View>
                        ) : null}
                        <View style={{ flex: 1, marginRight: theme.spacing.sm }}>
                          <Text
                            variant="body"
                            style={{
                              color: selected
                                ? theme.semanticColors.brandPrimary
                                : theme.semanticColors.textPrimary,
                              fontWeight: selected ? '600' : '400',
                            }}
                          >
                            {option.label}
                          </Text>
                          {option.description ? (
                            <Text
                              variant="bodyXSmall"
                              style={{ color: theme.semanticColors.textMuted, marginTop: 2 }}
                            >
                              {option.description}
                            </Text>
                          ) : null}
                        </View>
                        {selected ? (
                          <Icon name="check" size={18} color="brandPrimary" />
                        ) : null}
                      </>
                    )}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </Animated.View>
        </View>
      </Modal>
    </Box>
  );
}

export const Dropdown = forwardRef(DropdownComponent) as <T = string>(
  props: DropdownProps<T> & { ref?: React.Ref<any> }
) => React.ReactElement;

export default Dropdown;
