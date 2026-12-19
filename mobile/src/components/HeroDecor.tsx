import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '../context/ThemeContext';

const STRIPES = Array.from({ length: 60 }, (_, i) => i);

/**
 * Bande « ruban d'atelier » : fines rayures diagonales ambre posées en bas
 * d'un en-tête, comme le marquage au sol d'un garage.
 */
export function HeroDecor() {
  const { colors } = useTheme();
  return (
    <View pointerEvents="none" style={styles.strip}>
      {STRIPES.map((i) => (
        <View key={i} style={[styles.stripe, { backgroundColor: colors.amber }]} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  strip: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 7,
    flexDirection: 'row',
    overflow: 'hidden',
    opacity: 0.9,
  },
  stripe: {
    width: 9,
    height: 24,
    marginTop: -8,
    marginRight: 11,
    transform: [{ rotate: '35deg' }],
  },
});
