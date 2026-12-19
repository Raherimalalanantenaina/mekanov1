import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Linking,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useIsFocused, useNavigation, type NavigationProp, type ParamListBase } from '@react-navigation/native';
import { MekanoLogo } from '../components/MekanoLogo';
import { HeroDecor } from '../components/HeroDecor';
import { RegisterWizard } from '../components/RegisterWizard';
import { BouncyPressable } from '../components/Pressable';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useI18n } from '../i18n';
import { useAppConfig } from '../appConfig';
import { font, fonts, radii, shadow, type ThemeColors } from '../theme';
import type { Garage } from '../types';
import { notify } from '../components/Notifier';

type Styles = ReturnType<typeof createStyles>;

function Field({
  icon,
  styles,
  colors,
  ...props
}: React.ComponentProps<typeof TextInput> & {
  icon: keyof typeof Ionicons.glyphMap;
  styles: Styles;
  colors: ThemeColors;
}) {
  return (
    <View style={styles.field}>
      <Ionicons name={icon} size={17} color={colors.faint} />
      <TextInput
        placeholderTextColor={colors.faint}
        style={styles.fieldInput}
        {...props}
      />
    </View>
  );
}

/** Préférences : langue (lignes avec drapeau + radio) et apparence. */
function Preferences({ styles, colors }: { styles: Styles; colors: ThemeColors }) {
  const { lang, setLang, t } = useI18n();
  const { mode, setMode } = useTheme();

  const langs = [
    { key: 'fr' as const, flag: '🇫🇷', label: 'Français' },
    { key: 'mg' as const, flag: '🇲🇬', label: 'Malagasy' },
  ];

  return (
    <View style={{ alignSelf: 'stretch' }}>
      <Text style={styles.prefLabel}>{t('language')}</Text>
      <View style={styles.optionList}>
        {langs.map((l, i) => {
          const active = lang === l.key;
          return (
            <BouncyPressable
              key={l.key}
              onPress={() => setLang(l.key)}
              style={[styles.optionRow, i > 0 && styles.optionRowBorder]}
            >
              <Text style={styles.optionFlag}>{l.flag}</Text>
              <Text
                style={[styles.optionLabel, active && styles.optionLabelActive]}
              >
                {l.label}
              </Text>
              <View style={[styles.radio, active && styles.radioActive]}>
                {active && (
                  <Ionicons name="checkmark" size={12} color={colors.white} />
                )}
              </View>
            </BouncyPressable>
          );
        })}
      </View>

      <Text style={styles.prefLabel}>{t('appearance')}</Text>
      <View style={styles.segment}>
        {(
          [
            { key: 'light' as const, icon: 'sunny-outline' as const, label: t('light') },
            { key: 'dark' as const, icon: 'moon-outline' as const, label: t('dark') },
          ]
        ).map((m) => {
          const active = mode === m.key;
          return (
            <BouncyPressable
              key={m.key}
              onPress={() => setMode(m.key)}
              style={[styles.segmentBtn, active && styles.segmentBtnActive]}
            >
              <Ionicons
                name={m.icon}
                size={15}
                color={active ? colors.white : colors.muted}
              />
              <Text
                style={[styles.segmentText, active && styles.segmentTextActive]}
              >
                {m.label}
              </Text>
            </BouncyPressable>
          );
        })}
      </View>
    </View>
  );
}

/** Contact support défini dans le site super admin (masqué s'il est vide). */
function SupportLink({ styles }: { styles: Styles }) {
  const { t } = useI18n();
  const { support } = useAppConfig().config;
  const target = support.phone
    ? `tel:${support.phone}`
    : support.email
      ? `mailto:${support.email}`
      : null;
  if (!target) return null;
  return (
    <Text style={styles.switch} onPress={() => Linking.openURL(target)}>
      {t('support')} · {support.phone || support.email}
    </Text>
  );
}

export function GarageAuthScreen() {
  const { user, login, logout, offline } = useAuth();
  const { t } = useI18n();
  const { colors, gradients } = useTheme();
  const isFocused = useIsFocused();
  const navigation = useNavigation<NavigationProp<ParamListBase>>();
  const styles = React.useMemo(() => createStyles(colors), [colors]);
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const pad = width < 360 ? 16 : 24;

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('garage@mekano.app');
  const [password, setPassword] = useState('garage123');
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (offline) {
      notify.warning(t('offlineTitle'), t('loginNeedsNet'));
      return;
    }
    setBusy(true);
    try {
      await login(email.trim(), password);
    } catch (e) {
      notify.error(t('error'), e instanceof Error ? e.message : t('fail'));
    } finally {
      setBusy(false);
    }
  };

  const onRegistered = (garage: Garage | null) => {
    setMode('login');
    if (garage?.status === 'pending') notify.alert(t('registerSentTitle'), t('registerSentText'), undefined, { kind: 'success', icon: 'hourglass-outline' });
    else notify.alert(t('registerDoneTitle'), t('registerDoneText'), undefined, { kind: 'success' });
    navigation.navigate('Publier');
  };

  /* ===== Connecté ===== */
  if (user) {
    return (
      <View style={styles.root}>
        {isFocused && <StatusBar barStyle="light-content" />}
        <LinearGradient
          colors={gradients.hero}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.band, { height: insets.top + 230 }]}
        >
          <HeroDecor />
        </LinearGradient>
        <ScrollView
          contentContainerStyle={[
            styles.scroll,
            { paddingTop: insets.top + 96, paddingHorizontal: pad },
          ]}
        >
          <View style={styles.card}>
            <View style={styles.avatarRing}>
              <MekanoLogo size={64} showWordmark={false} />
            </View>
            <Text style={styles.cardTitle}>{t('garageSpace')}</Text>
            <View style={styles.profileRow}>
              <Ionicons name="person-circle" size={40} color={colors.teal} />
              <View>
                <Text style={styles.profileName}>{user.fullName}</Text>
                <Text style={styles.profileEmail}>{user.email}</Text>
              </View>
            </View>
            {user.status === 'pending' ? (
              <View style={[styles.rolePill, styles.rolePillPending]}>
                <Ionicons name="hourglass-outline" size={13} color={colors.amberDark} />
                <Text style={[styles.roleText, { color: colors.amberDark }]}>
                  {t('accountPendingPill')}
                </Text>
              </View>
            ) : (
              <View style={styles.rolePill}>
                <Ionicons name="shield-checkmark" size={13} color={colors.teal} />
                <Text style={styles.roleText}>{t('accountApprovedPill')}</Text>
              </View>
            )}

            <Preferences styles={styles} colors={colors} />
            <SupportLink styles={styles} />

            <BouncyPressable onPress={() => logout()} style={styles.logoutBtn}>
              <Ionicons name="log-out-outline" size={17} color={colors.danger} />
              <Text style={styles.logoutText}>{t('logout')}</Text>
            </BouncyPressable>
          </View>
        </ScrollView>
      </View>
    );
  }

  /* ===== Login / inscription ===== */
  return (
    <View style={styles.root}>
      {isFocused && <StatusBar barStyle="light-content" />}
      <LinearGradient
        colors={gradients.hero}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.band, { height: insets.top + 230 }]}
      >
        <HeroDecor />
      </LinearGradient>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
        <ScrollView
          contentContainerStyle={[
            styles.scroll,
            { paddingTop: insets.top + 30, paddingHorizontal: pad },
          ]}
          keyboardShouldPersistTaps="handled"
        >
          <MekanoLogo size={80} light />

          <View style={[styles.card, { marginTop: 28 }]}>
            <Text style={styles.cardTitle}>
              {mode === 'login' ? t('loginTitle') : t('registerTitle')}
            </Text>
            <Text style={styles.cardSub}>{t('ownersOnly')}</Text>

            {mode === 'register' ? (
              <RegisterWizard onDone={onRegistered} />
            ) : (
            <>
            <Field
              icon="mail-outline"
              placeholder={t('email')}
              autoCapitalize="none"
              keyboardType="email-address"
              value={email}
              onChangeText={setEmail}
              styles={styles}
              colors={colors}
            />
            <Field
              icon="lock-closed-outline"
              placeholder={t('password')}
              secureTextEntry
              value={password}
              onChangeText={setPassword}
              styles={styles}
              colors={colors}
            />

            <BouncyPressable
              onPress={submit}
              disabled={busy}
              style={[styles.submitWrap, busy && { opacity: 0.6 }]}
            >
              <View style={styles.submit}>
                <Text style={styles.submitText}>{t('signIn')}</Text>
                <Ionicons name="arrow-forward" size={17} color={colors.tealDeep} />
              </View>
            </BouncyPressable>
            </>
            )}

            <Text
              style={styles.switch}
              onPress={() => setMode(mode === 'login' ? 'register' : 'login')}
            >
              {mode === 'login' ? t('switchToRegister') : t('switchToLogin')}
            </Text>

            <Preferences styles={styles} colors={colors} />
            <SupportLink styles={styles} />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    root: { flex: 1, backgroundColor: colors.bg },
    band: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      borderBottomLeftRadius: radii.xl,
      borderBottomRightRadius: radii.xl,
      overflow: 'hidden',
    },
    avatarRing: {
      marginTop: -58,
      padding: 6,
      borderRadius: 26,
      backgroundColor: colors.card,
      ...shadow.card,
    },
    scroll: { flexGrow: 1, paddingBottom: 40 },
    card: {
      backgroundColor: colors.card,
      borderRadius: radii.xl,
      padding: 24,
      alignItems: 'center',
      ...shadow.card,
    },
    cardTitle: {
      fontFamily: fonts.display,
      fontSize: 20,
      color: colors.ink,
      marginTop: 10,
      textAlign: 'center',
    },
    cardSub: {
      color: colors.muted,
      fontSize: 13,
      marginTop: 4,
      marginBottom: 18,
      textAlign: 'center',
    },
    field: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      alignSelf: 'stretch',
      backgroundColor: colors.field,
      paddingHorizontal: 16,
      height: 54,
      borderRadius: 16,
      marginBottom: 12,
    },
    fieldInput: { flex: 1, color: colors.ink, fontSize: 14.5 },
    submitWrap: {
      alignSelf: 'stretch',
      borderRadius: radii.pill,
      overflow: 'hidden',
      marginTop: 6,
    },
    submit: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      paddingVertical: 16,
      backgroundColor: colors.amber,
      borderRadius: radii.pill,
    },
    submitText: {
      color: colors.tealDeep,
      fontWeight: font.extrabold,
      fontSize: 15,
    },
    switch: {
      marginTop: 18,
      color: colors.teal,
      fontWeight: font.bold,
      fontSize: 13.5,
    },
    profileRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      marginTop: 14,
    },
    profileName: { fontWeight: font.extrabold, color: colors.ink, fontSize: 15 },
    profileEmail: { color: colors.muted, fontSize: 12.5, marginTop: 1 },
    rolePill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      backgroundColor: colors.tealSoft,
      borderRadius: radii.pill,
      paddingHorizontal: 13,
      paddingVertical: 7,
      marginTop: 16,
    },
    rolePillPending: { backgroundColor: colors.amberSoft },
    roleText: { color: colors.teal, fontWeight: font.bold, fontSize: 12.5 },

    // Préférences
    prefLabel: {
      marginTop: 20,
      marginBottom: 8,
      color: colors.faint,
      fontSize: 11.5,
      fontWeight: font.extrabold,
      textTransform: 'uppercase',
      letterSpacing: 0.8,
    },
    optionList: {
      alignSelf: 'stretch',
      backgroundColor: colors.field,
      borderRadius: radii.md,
      overflow: 'hidden',
    },
    optionRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      paddingHorizontal: 14,
      paddingVertical: 13,
    },
    optionRowBorder: {
      borderTopWidth: 1,
      borderTopColor: colors.line,
    },
    optionFlag: { fontSize: 17 },
    optionLabel: {
      flex: 1,
      color: colors.muted,
      fontSize: 14,
      fontWeight: font.semibold,
    },
    optionLabelActive: { color: colors.ink, fontWeight: font.extrabold },
    radio: {
      width: 20,
      height: 20,
      borderRadius: 10,
      borderWidth: 1.5,
      borderColor: colors.faint,
      alignItems: 'center',
      justifyContent: 'center',
    },
    radioActive: {
      backgroundColor: colors.teal,
      borderColor: colors.teal,
    },
    segment: {
      flexDirection: 'row',
      alignSelf: 'stretch',
      backgroundColor: colors.field,
      borderRadius: radii.pill,
      padding: 4,
      gap: 4,
    },
    segmentBtn: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      paddingVertical: 9,
      borderRadius: radii.pill,
    },
    segmentBtnActive: { backgroundColor: colors.teal },
    segmentText: {
      color: colors.muted,
      fontWeight: font.bold,
      fontSize: 13,
    },
    segmentTextActive: { color: colors.white },
    logoutBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 7,
      marginTop: 24,
      backgroundColor: colors.dangerSoft,
      borderRadius: radii.md,
      paddingHorizontal: 20,
      paddingVertical: 12,
    },
    logoutText: { color: colors.danger, fontWeight: font.bold, fontSize: 14 },
  });
