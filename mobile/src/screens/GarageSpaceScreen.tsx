import React, { useCallback, useState } from 'react';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { fetchReceivedAppointments, fetchReceivedQuotes } from '../api/client';
import { GradientHeader, headerSegment } from '../components/GradientHeader';
import { BouncyPressable } from '../components/Pressable';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useI18n } from '../i18n';
import { useSync } from '../sync';
import { font, type ThemeColors } from '../theme';
import { MyGarageScreen } from './MyGarageScreen';
import { GarageInboxScreen } from './GarageInboxScreen';

type Section = 'sheet' | 'messages';

export function GarageSpaceScreen() {
  const { user } = useAuth();
  const { colors } = useTheme();
  const { t } = useI18n();
  const styles = React.useMemo(() => createStyles(colors), [colors]);
  const { width } = useWindowDimensions();
  const pad = width < 360 ? 14 : 18;
  const [section, setSection] = useState<Section>('sheet');
  const [pending, setPending] = useState(0);

  const loadPending = useCallback(async () => {
    if (!user) return;
    try {
      const [q, a] = await Promise.all([
        fetchReceivedQuotes(),
        fetchReceivedAppointments(),
      ]);
      setPending(
        q.filter((x) => x.status === 'pending').length +
          a.filter((x) => x.status === 'pending').length
      );
    } catch {
      // badge facultatif
    }
  }, [user]);

  useFocusEffect(
    useCallback(() => {
      loadPending();
    }, [loadPending])
  );

  useSync(['inbox'], () => {
    loadPending();
  });

  // Non connecté : l'écran « Mon garage » affiche déjà l'invitation à se connecter
  if (!user) return <MyGarageScreen />;

  const segments: { key: Section; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
    { key: 'sheet', label: t('spaceSheet'), icon: 'business-outline' },
    { key: 'messages', label: t('spaceMessages'), icon: 'mail-outline' },
  ];

  return (
    <View style={styles.root}>
      <GradientHeader title={t('myGarageTitle')} subtitle={t('myGarageSub')} paddingHorizontal={pad}>
        <View style={headerSegment.bar}>
          {segments.map((s) => {
            const active = section === s.key;
            return (
              <BouncyPressable
                key={s.key}
                onPress={() => setSection(s.key)}
                style={[headerSegment.btn, active && headerSegment.btnActive]}
              >
                <Ionicons
                  name={s.icon}
                  size={16}
                  color={active ? colors.teal : 'rgba(255,255,255,0.85)'}
                />
                <Text style={[headerSegment.text, active && { color: colors.teal }]}>
                  {s.label}
                </Text>
                {s.key === 'messages' && pending > 0 && (
                  <View style={[styles.badge, active && styles.badgeActive]}>
                    <Text style={[styles.badgeText, active && styles.badgeTextActive]}>
                      {pending > 99 ? '99+' : pending}
                    </Text>
                  </View>
                )}
              </BouncyPressable>
            );
          })}
        </View>
      </GradientHeader>

      {/* Les deux vues restent montées pour ne pas perdre un formulaire en cours */}
      <View style={[styles.body, section !== 'sheet' && styles.hidden]}>
        <MyGarageScreen embedded />
      </View>
      <View style={[styles.body, section !== 'messages' && styles.hidden]}>
        <GarageInboxScreen embedded />
      </View>
    </View>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    root: { flex: 1, backgroundColor: colors.bg },
    badge: {
      minWidth: 18,
      height: 18,
      paddingHorizontal: 5,
      borderRadius: 9,
      backgroundColor: colors.danger,
      alignItems: 'center',
      justifyContent: 'center',
    },
    badgeActive: { backgroundColor: colors.teal },
    badgeText: { color: colors.white, fontSize: 10.5, fontWeight: font.extrabold },
    badgeTextActive: { color: colors.white },
    body: { flex: 1 },
    hidden: { display: 'none' },
  });
