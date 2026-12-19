import React from 'react';
import { StatusBar, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useIsFocused } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../context/ThemeContext';
import { font, fonts, radii } from '../theme';
import { HeroDecor } from './HeroDecor';

/**
 * En-tête d'écran en dégradé (couleurs choisies dans le site admin), coins
 * arrondis en bas. Titre et sous-titre en blanc ; `children` se place
 * dessous (onglets, recherche…). La barre d'état passe en clair tant que
 * l'écran est affiché.
 */
export function GradientHeader({
  title,
  subtitle,
  children,
  paddingHorizontal = 18,
  style,
}: {
  title: string;
  subtitle?: string;
  children?: React.ReactNode;
  paddingHorizontal?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const { gradients } = useTheme();
  const insets = useSafeAreaInsets();
  const isFocused = useIsFocused();
  return (
    <LinearGradient
      colors={gradients.hero}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[styles.wrap, { paddingTop: insets.top + 20, paddingHorizontal }, style]}
    >
      {isFocused && <StatusBar barStyle="light-content" />}
      <HeroDecor />
      <Text style={styles.title}>{title}</Text>
      {!!subtitle && <Text style={styles.sub}>{subtitle}</Text>}
      {children ? <View style={styles.children}>{children}</View> : null}
    </LinearGradient>
  );
}

/** Styles d'un sélecteur à onglets posé sur l'en-tête en dégradé. */
export const headerSegment = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    gap: 6,
    padding: 5,
    borderRadius: radii.pill,
    backgroundColor: 'rgba(0,0,0,0.18)',
  },
  btn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: radii.pill,
  },
  btnActive: { backgroundColor: '#FFFFFF' },
  text: { color: 'rgba(255,255,255,0.85)', fontWeight: font.bold, fontSize: 13 },
});

const styles = StyleSheet.create({
  wrap: {
    paddingBottom: 22,
    borderBottomLeftRadius: radii.xl,
    borderBottomRightRadius: radii.xl,
    overflow: 'hidden',
  },
  title: {
    color: '#FFFFFF',
    fontFamily: fonts.display,
    fontSize: 26,
    lineHeight: 32,
  },
  sub: { color: 'rgba(255,255,255,0.78)', fontSize: 13.5, marginTop: 5, lineHeight: 19 },
  children: { marginTop: 18 },
});
