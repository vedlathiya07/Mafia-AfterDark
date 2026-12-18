// Global type declarations for Mafia: After Dark

declare module 'react-native-vector-icons/MaterialCommunityIcons' {
  import { Component } from 'react';
  import { TextProps } from 'react-native';

  interface IconProps extends TextProps {
    name: string;
    size?: number;
    color?: string;
  }

  export default class MaterialCommunityIcons extends Component<IconProps> {}
}

declare module 'react-native-vector-icons/*' {
  import { Component } from 'react';
  import { TextProps } from 'react-native';

  interface IconProps extends TextProps {
    name: string;
    size?: number;
    color?: string;
  }

  export default class VectorIcons extends Component<IconProps> {}
}

// Extend React Native types
declare namespace ReactNative {
  interface ViewStyle {
    borderWidth?: number;
    borderColor?: string | number;
  }
}