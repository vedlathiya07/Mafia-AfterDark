/**
 * Mafia: After Dark - Dropdown Primitive
 * Theme-aware dropdown with anchored menu or bottom sheet
 */

import React, { forwardRef, useState, useRef, useEffect } from 'react';
import {
  ViewStyle,
  TextStyle,
  StyleProp,
  TouchableOpacityProps,
  Keyboard,
  Platform,
  TouchableOpacity,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  Easing,
} from 'react-native-reanimated';
import { Box } from './Box';
import { Text } from './Text';
import { Icon } from './Icon';
import { Button } from './Button';
import { Theme, AnimationPresets, SemanticSpacingKey } from '../../theme';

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
  /** Use bottom sheet on mobile (default: true for >5 options) */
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

const DROPDOWN_THRESHOLD = 5;

function DropdownComponent<T = string>({
  value,
  options,
  onValueChange,
  placeholder = 'Select...',
  label,
  error,
  helperText,
  disabled = false,
  required = false,
  useBottomSheet,
  maxHeight = 280,
  style,
  triggerStyle,
  textStyle,
  labelStyle,
  errorStyle,
  helperTextStyle,
  testID,
  accessibilityLabel,
  renderOption,
}: DropdownProps<T>) {
    const theme = Theme as any;
    const [isOpen, setIsOpen] = useState(false);
    const [focused, setFocused] = useState(false);
    const dropdownRef = useRef<any>(null);
    const shouldUseBottomSheet = useBottomSheet ?? (options.length > DROPDOWN_THRESHOLD);

    const isSelected = (optionValue: T) => value !== null && value === optionValue;

    const opacity = useSharedValue(0);
    const translateY = useSharedValue(-10);
    const chevronRotate = useSharedValue(0);

    const animatedMenuStyle = useAnimatedStyle(() => ({
      opacity: opacity.value,
      transform: [{ translateY: translateY.value }],
    }));

    const animatedChevronStyle = useAnimatedStyle(() => ({
      transform: [{ rotate: `${chevronRotate.value}deg` }],
    }));

    const openMenu = () => {
      if (disabled) return;
      Keyboard.dismiss();
      setIsOpen(true);
      setFocused(true);
      opacity.value = withTiming(1, { duration: AnimationPresets.dropdownTransition.duration, easing: AnimationPresets.dropdownTransition.easing });
      translateY.value = withSpring(0, AnimationPresets.dropdownTransition);
      chevronRotate.value = withSpring(180, AnimationPresets.dropdownTransition);
    };

    const closeMenu = () => {
      opacity.value = withTiming(0, { duration: AnimationPresets.dropdownTransition.duration, easing: AnimationPresets.dropdownTransition.easing });
      translateY.value = withSpring(-10, AnimationPresets.dropdownTransition);
      chevronRotate.value = withSpring(0, AnimationPresets.dropdownTransition);
      setTimeout(() => {
        setIsOpen(false);
        setFocused(false);
      }, AnimationPresets.dropdownTransition.duration);
    };

    const handleOptionPress = (optionValue: T) => {
      onValueChange(optionValue);
      closeMenu();
    };

    const handleOverlayPress = () => {
      closeMenu();
    };

    // Close on outside press
    useEffect(() => {
      const handleKeyDown = (event: any) => {
        if (event.key === 'Escape' || event.key === 'Backspace') {
          closeMenu();
        }
      };

      if (Platform.OS === 'android') {
        const backHandler = require('react-native').BackHandler;
        backHandler.addEventListener('hardwareBackPress', closeMenu);
        return () => backHandler.removeEventListener('hardwareBackPress', closeMenu);
      }
    }, []);

    const selectedOption = options.find(opt => isSelected(opt.value));
    const displayValue = selectedOption?.label || placeholder;

    const borderColor = error
      ? theme.semanticColors.borderError
      : focused || isOpen
      ? theme.semanticColors.borderFocus
      : theme.semanticColors.borderSubtle;

    const triggerBg = disabled ? theme.semanticColors.surfaceOverlay : 'transparent';

    return (
      <Box style={style} testID={testID ? `${testID}-container` : undefined}>
        {label && (
          <Text variant="labelSmall" style={[{ marginBottom: theme.spacing.xs }, labelStyle]}>
            {label}
            {required && <Text variant="labelSmall" style={{ color: theme.semanticColors.status.error, marginLeft: 4 }}>✱</Text>}
          </Text>
        )}

        <TouchableOpacity
          ref={dropdownRef}
          style={[
            {
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingHorizontal: theme.spacing.md,
              paddingVertical: theme.spacing.sm,
              backgroundColor: triggerBg,
              borderWidth: theme.borderWidth.thin,
              borderColor,
              borderRadius: theme.borderRadius.md,
              minHeight: theme.heights.inputMD,
            },
            triggerStyle,
          ]}
          onPress={openMenu}
          disabled={disabled}
          accessibilityRole="combobox"
          accessibilityState={{ expanded: isOpen, disabled }}
          accessibilityLabel={accessibilityLabel || label}
          testID={testID}
        >
          <Text
            variant={selectedOption ? 'body' : 'body'}
            style={[
              {
                color: selectedOption ? theme.semanticColors.textPrimary : theme.semanticColors.textMuted,
                flex: 1,
              },
              textStyle,
            ]}
            numberOfLines={1}
          >
            {displayValue}
          </Text>
          <Animated.View style={animatedChevronStyle}>
            <Icon name="chevron-down" size="sm" color={disabled ? 'textDisabled' : 'textTertiary'} />
          </Animated.View>
        </TouchableOpacity>

        {isOpen && !shouldUseBottomSheet && (
          <Animated.View
            style={[
              animatedMenuStyle,
              {
                position: 'absolute',
                top: '100%',
                left: 0,
                right: 0,
                marginTop: theme.spacing.xs,
                backgroundColor: theme.semanticColors.surface,
                borderWidth: theme.borderWidth.thin,
                borderColor: theme.semanticColors.borderDefault,
                borderRadius: theme.borderRadius.lg,
                maxHeight,
                zIndex: theme.zIndex.dropdown,
                shadowColor: theme.semanticColors.shadow,
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: 0.3,
                shadowRadius: 8,
                elevation: 8,
              },
            ]}
          >
            <Box
              style={{ maxHeight }}
              overflow="hidden"
            >
              {options.map((option, index) => (
                <TouchableOpacity
                  key={String(option.value)}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    paddingHorizontal: theme.spacing.md,
                    paddingVertical: theme.spacing.sm,
                    backgroundColor: isSelected(option.value)
                      ? theme.semanticColors.brandPrimary + '20'
                      : 'transparent',
                    borderBottomWidth: index < options.length - 1 ? theme.borderWidth.hairline : 0,
                    borderBottomColor: theme.semanticColors.borderSubtle,
                  }}
                  onPress={() => !option.disabled && handleOptionPress(option.value)}
                  disabled={option.disabled}
                  accessibilityRole="menuitem"
                  accessibilityState={{ selected: isSelected(option.value), disabled: option.disabled }}
                >
                  {option.icon && (
                    <Box style={{ marginRight: theme.spacing.sm, width: 24, alignItems: 'center' }}>
                      {option.icon}
                    </Box>
                  )}
                  <Box flex={1}>
                    <Text
                      variant="body"
                      style={{
                        color: option.disabled
                          ? theme.semanticColors.textDisabled
                          : isSelected(option.value)
                          ? theme.semanticColors.brandPrimary
                          : theme.semanticColors.textPrimary,
                        fontWeight: isSelected(option.value) ? '600' : '400',
                      }}
                    >
                      {option.label}
                    </Text>
                    {option.description && (
                      <Text
                        variant="bodyXSmall"
                        style={{ color: theme.semanticColors.textMuted, marginTop: 2 }}
                      >
                        {option.description}
                      </Text>
                    )}
                  </Box>
                  {isSelected(option.value) && (
                    <Icon name="check" size="sm" color="brandPrimary" />
                  )}
                </TouchableOpacity>
              ))}
            </Box>
          </Animated.View>
        )}

        {isOpen && shouldUseBottomSheet && (
          <BottomSheetDropdown
            isOpen={isOpen}
            onClose={closeMenu}
            options={options}
            value={value}
            onValueChange={handleOptionPress}
            placeholder={placeholder}
            testID={testID}
            renderOption={renderOption}
          />
        )}

        {(error || helperText) && (
          <Text
            variant="bodyXSmall"
            style={[
              {
                color: error
                  ? theme.semanticColors.status.error
                  : theme.semanticColors.textMuted,
                marginTop: theme.spacing.xs,
              },
              error ? errorStyle : helperTextStyle,
            ]}
          >
            {error || helperText}
          </Text>
        )}
      </Box>
    );
  }

export const Dropdown = DropdownComponent;

// Bottom Sheet Dropdown Component
interface BottomSheetDropdownProps<T = string> {
  isOpen: boolean;
  onClose: () => void;
  options: DropdownOption<T>[];
  value: T | null;
  onValueChange: (value: T) => void;
  placeholder: string;
  testID?: string;
  renderOption?: (option: DropdownOption<T>, isSelected: boolean) => React.ReactNode;
}

const BottomSheetDropdown = <T = string>({
  isOpen,
  onClose,
  options,
  value,
  onValueChange,
  placeholder,
  testID,
  renderOption,
}: BottomSheetDropdownProps<T>) => {
  const theme = Theme as any;
  const [height, setHeight] = useState(0);

  const translateY = useSharedValue(theme.heights.buttonLG * 2);
  const overlayOpacity = useSharedValue(0);

  const animatedSheetStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

  const animatedOverlayStyle = useAnimatedStyle(() => ({
    opacity: overlayOpacity.value,
  }));

  useEffect(() => {
    if (isOpen) {
      overlayOpacity.value = withTiming(1, { duration: AnimationPresets.bottomSheetEnter.overlayDuration });
      translateY.value = withSpring(0, AnimationPresets.bottomSheetEnter);
    } else {
      overlayOpacity.value = withTiming(0, { duration: AnimationPresets.bottomSheetExit.overlayDuration });
      translateY.value = withSpring(theme.heights.buttonLG * 2, AnimationPresets.bottomSheetExit);
      setTimeout(onClose, AnimationPresets.bottomSheetExit.duration);
    }
  }, [isOpen]);

  if (!isOpen && translateY.value > 0) return null;

  const isSelected = (optionValue: T) => value !== null && value === optionValue;

  return (
    <Animated.View
      style={animatedOverlayStyle}
      pointerEvents={isOpen ? 'auto' : 'none'}
    >
      <TouchableOpacity
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: theme.semanticColors.overlay,
        }}
        onPress={onClose}
        importantForAccessibility="no-hide-descendants"
      />
      <Animated.View
        style={[
          animatedSheetStyle,
          {
            position: 'absolute',
            bottom: 0,
            left: 0,
            right: 0,
            backgroundColor: theme.semanticColors.surface,
            borderTopLeftRadius: theme.borderRadius.xxl,
            borderTopRightRadius: theme.borderRadius.xxl,
            maxHeight: '80%',
            zIndex: theme.zIndex.bottomSheet,
            shadowColor: theme.semanticColors.shadowStrong,
            shadowOffset: { width: 0, height: -4 },
            shadowOpacity: 0.4,
            shadowRadius: 16,
            elevation: 16,
          },
        ]}
        onLayout={e => setHeight(e.nativeEvent.layout.height)}
      >
        {/* Drag handle */}
        <Box align="center" py={theme.spacing.sm}>
          <Box
            w={40}
            h={4}
            rounded="round"
            bg="borderDefault"
          />
        </Box>

        {/* Title */}
        <Box px={theme.spacing.lg} pb={theme.spacing.md}>
          <Text variant="sectionHeading" style={{ color: theme.semanticColors.textPrimary }}>
            {placeholder}
          </Text>
        </Box>

        {/* Options */}
        <Box style={{ maxHeight: height - 120, flex: 1 }}>
          {options.map((option, index) => (
            <TouchableOpacity
              key={String(option.value)}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                paddingHorizontal: theme.spacing.lg,
                paddingVertical: theme.spacing.md,
                backgroundColor: isSelected(option.value)
                  ? theme.semanticColors.brandPrimary + '15'
                  : 'transparent',
              }}
              onPress={() => !option.disabled && onValueChange(option.value)}
              disabled={option.disabled}
              accessibilityRole="menuitem"
              accessibilityState={{ selected: isSelected(option.value), disabled: option.disabled }}
            >
              {renderOption ? (
                renderOption(option, isSelected(option.value))
              ) : (
                <>
                  {option.icon && (
                    <Box style={{ marginRight: theme.spacing.md, width: 28, alignItems: 'center' }}>
                      {option.icon}
                    </Box>
                  )}
                  <Box flex={1}>
                    <Text
                      variant="body"
                      style={{
                        color: option.disabled
                          ? theme.semanticColors.textDisabled
                          : isSelected(option.value)
                          ? theme.semanticColors.brandPrimary
                          : theme.semanticColors.textPrimary,
                        fontWeight: isSelected(option.value) ? '600' : '400',
                      }}
                    >
                      {option.label}
                    </Text>
                    {option.description && (
                      <Text
                        variant="bodySmall"
                        style={{ color: theme.semanticColors.textMuted, marginTop: 2 }}
                      >
                        {option.description}
                      </Text>
                    )}
                  </Box>
                  {isSelected(option.value) && (
                    <Icon name="check" size="md" color="brandPrimary" />
                  )}
                </>
              )}
            </TouchableOpacity>
          ))}
        </Box>
      </Animated.View>
    </Animated.View>
  );
};

export default Dropdown;