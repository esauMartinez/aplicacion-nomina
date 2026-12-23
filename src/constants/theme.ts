/**
 * There are many other ways to style your app. For example, [Nativewind](https://www.nativewind.dev/), [Tamagui](https://tamagui.dev/), [unistyles](https://unistyl.es/), etc.
 */

import '@/global.css';

import { Platform } from 'react-native';

/** Mismos colores que el cliente web de sistema-nomina (DESIGN.md). Solo modo claro. */
export const Colors = {
  text: '#171717', // tinta
  textSecondary: '#737373', // gris-tenue
  label: '#404040', // gris-etiqueta
  background: '#fafafa', // papel-gris
  backgroundElement: '#ffffff', // blanco-hoja: tarjetas e inputs
  backgroundSelected: '#f5f5f5', // neutral-100
  line: '#e5e5e5', // gris-linea
  border: '#d4d4d4', // gris-borde
  accent: '#1d6f42', // verde de marca (brand-600)
  accentWash: '#f0f8f3', // verde-wash (brand-50)
  okText: '#047857',
  okBg: '#ecfdf5',
  pendienteText: '#92400e',
  pendienteBg: '#fffbeb',
  errorText: '#b91c1c',
  errorBg: '#fef2f2',
} as const;

export type ThemeColor = keyof typeof Colors;

export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: 'system-ui',
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: 'ui-serif',
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: 'ui-rounded',
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;

/** Figtree, la tipografía del cliente web (se carga en src/app/_layout.tsx) */
export const Figtree = {
  regular: 'Figtree_400Regular',
  medium: 'Figtree_500Medium',
  semibold: 'Figtree_600SemiBold',
  bold: 'Figtree_700Bold',
} as const;
