import React from 'react';
import { Text as RNText, TextInput as RNTextInput, type TextInputProps, type TextProps } from 'react-native';

/**
 * The only Text and TextInput the app uses. The phone's "larger text" setting
 * still grows the type, but only up to this factor: past it, badges, buttons
 * and the entry code broke out of their boxes (MOBILE-APP-PLAN MA-Q3).
 */
export const FONT_SCALE_MAX = 1.2;

export const Text = React.forwardRef<React.ComponentRef<typeof RNText>, TextProps>((props, ref) => (
  <RNText maxFontSizeMultiplier={FONT_SCALE_MAX} {...props} ref={ref} />
));
Text.displayName = 'Text';

export const TextInput = React.forwardRef<React.ComponentRef<typeof RNTextInput>, TextInputProps>((props, ref) => (
  <RNTextInput maxFontSizeMultiplier={FONT_SCALE_MAX} {...props} ref={ref} />
));
TextInput.displayName = 'TextInput';
