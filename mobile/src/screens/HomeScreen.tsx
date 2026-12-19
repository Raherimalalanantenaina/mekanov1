import React, { useCallback, useMemo, useState } from 'react';
import {
  FlatList,
  Image,
  Linking,
  RefreshControl,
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
import { useFocusEffect, useIsFocused, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Location from 'expo-location';
import { fetchGarages, getFavorites, toggleFavorite, trackGarage } from '../api/client';
import { CategoryIcon } from '../components/CategoryIcon';
import { GarageCard, GarageCardSkeleton } from '../components/GarageCard';
import { OfflineBanner } from '../components/OfflineBanner';
import { BouncyPressable } from '../components/Pressable';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { isOpenNow } from '../hours';
import { useI18n } from '../i18n';
import { configText, garageFeatures, useAppConfig } from '../appConfig';
import { localized } from '../serviceCatalog';
import { font, fonts, radii, shadow, type ThemeColors } from '../theme';
import type { Garage } from '../types';
import type { RootStackParamList } from '../navigation/types';
import { notify } from '../components/Notifier';
import { useSync } from '../sync';

type SortMode = 'distance' | 'rating';

export function HomeScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { offline, refreshConnectivity } = useAuth();
  const { t, lang } = useI18n();
  const { colors, gradients } = useTheme();
  const isFocused = useIsFocused();
  const { config, catalog, logoUri } = useAppConfig();
  const styles = React.useMemo(() => createStyles(colors), [colors]);
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const pad = width < 360 ? 14 : 18;

  const [q, setQ] = useState('');
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [activeService, setActiveService] = useState<string | null>(null);
  const [garages, setGarages] = useState<Garage[]>([]);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [syncedAt, setSyncedAt] = useState<string | null>(null);
  const [isOfflineData, setIsOfflineData] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sort, setSort] = useState<SortMode>('distance');
  const [onlyOpen, setOnlyOpen] = useState(false);
  const [onlyFav, setOnlyFav] = useState(false);

  const load = useCallback(
    async (query?: string) => {
      setError(null);
      await refreshConnectivity();
      try {
        let coords: { lat?: number; lng?: number } = {};
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status === 'granted') {
          const pos = await Location.getCurrentPositionAsync({
            accuracy: Location.Accuracy.Balanced,
          });
          coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        }
        const [data, favs] = await Promise.all([
          fetchGarages({
            q: query ?? q,
            category: activeCategory ?? undefined,
            service: activeService ?? undefined,
            ...coords,
          }),
          getFavorites(),
        ]);
        setGarages(data.garages);
        setFavorites(favs);
        setSyncedAt(data.syncedAt);
        setIsOfflineData(data.offline);
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Erreur de chargement');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [q, activeCategory, activeService, refreshConnectivity]
  );

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      load();
    }, [load])
  );

  // Garage validé, fiche modifiée, offre activée… : rechargement discret
  useSync(['garages'], () => load());

  const search = (text = q) => {
    setLoading(true);
    load(text);
  };

  // Le changement de filtre recrée `load`, que useFocusEffect relance
  const applyCategory = (id: string | null) => {
    setActiveCategory((prev) => (id === null || prev === id ? null : id));
    setActiveService(null);
  };

  const currentCategory = catalog.find((c) => c.id === activeCategory);

  const onToggleFav = async (id: string) => {
    setFavorites(await toggleFavorite(id));
  };

  const displayed = useMemo(() => {
    let list = [...garages];
    if (onlyOpen) list = list.filter((g) => isOpenNow(g));
    if (onlyFav) list = list.filter((g) => favorites.includes(g.id));
    list.sort((a, b) =>
      sort === 'rating'
        ? (b.rating ?? 0) - (a.rating ?? 0)
        : (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity)
    );
    return list;
  }, [garages, onlyOpen, onlyFav, favorites, sort]);

  const openDetail = (g: Garage) => navigation.navigate('GarageDetail', { id: g.id });
  const callGarage = (g: Garage) => {
    trackGarage(g.id, 'call');
    Linking.openURL(`tel:${g.phone}`);
  };
  const onSos = () => {
    const open = displayed.filter((g) => isOpenNow(g));
    const target = open[0] ?? displayed[0];
    if (!target) {
      notify.warning('SOS', t('sosNone'));
      return;
    }
    const phone = garageFeatures(target).phone ? target.phone : '';
    notify.alert(
      t('sos'),
      `${target.name}${target.distanceKm != null ? ` · ${target.distanceKm.toFixed(1)} km` : ''}`,
      [
        { text: t('see'), onPress: () => openDetail(target) },
        ...(phone ? [{ text: t('call'), onPress: () => callGarage(target) }] : []),
        { text: t('cancel'), style: 'cancel' as const },
      ],
      { kind: 'error', icon: 'medkit' }
    );
  };

  const filtersActive = onlyOpen || onlyFav || sort === 'rating';

  // Bonjour / Bonsoir selon l'heure du téléphone
  const hour = new Date().getHours();
  const greeting = hour >= 18 || hour < 4 ? t('greetEvening') : t('greetMorning');

  // Carrousel : les garages ouverts les plus proches, seulement sans filtre
  const nearbyOpen = useMemo(() => displayed.filter((g) => isOpenNow(g)).slice(0, 6), [displayed]);
  const showNearby =
    !loading && nearbyOpen.length >= 2 && !filtersActive && !q && !activeCategory;

  // Cartes de catégories : couleurs qui alternent, comme des étiquettes d'atelier
  const catPalette = [
    { bg: colors.teal, fg: colors.white },
    { bg: colors.amber, fg: colors.tealDeep },
    { bg: colors.tealDeep, fg: colors.white },
    { bg: colors.card, fg: colors.teal },
  ];

  const listHeader = (
    <View>
      <Text style={styles.section}>{t('needTitle')}</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={{ marginHorizontal: -pad }}
        contentContainerStyle={{ gap: 10, paddingHorizontal: pad, paddingVertical: 4 }}
      >
        {[null, ...catalog].map((c, i) => {
          const active = c ? activeCategory === c.id : activeCategory === null;
          const dimmed = activeCategory !== null && !active;
          const tone = catPalette[i % catPalette.length];
          return (
            <BouncyPressable
              key={c?.id ?? '__all'}
              onPress={() => applyCategory(c?.id ?? null)}
              style={[styles.catCard, { backgroundColor: tone.bg }, dimmed && { opacity: 0.45 }]}
            >
              {c ? (
                <CategoryIcon category={c} size={26} color={tone.fg} />
              ) : (
                <Ionicons name="apps" size={24} color={tone.fg} />
              )}
              <Text style={[styles.catLabel, { color: tone.fg }]} numberOfLines={2}>
                {c ? localized(c, lang) : t('allSubtypes')}
              </Text>
              {active && activeCategory !== null && (
                <View style={styles.catCheck}>
                  <Ionicons name="checkmark" size={13} color={colors.white} />
                </View>
              )}
            </BouncyPressable>
          );
        })}
      </ScrollView>

      {currentCategory && currentCategory.subtypes.length > 0 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{ marginHorizontal: -pad, marginTop: 12 }}
          contentContainerStyle={{ gap: 6, paddingHorizontal: pad }}
        >
          {[null, ...currentCategory.subtypes].map((s) => {
            const value = s?.label ?? null;
            const active = activeService === value;
            return (
              <BouncyPressable
                key={s?.id ?? '__all'}
                onPress={() => setActiveService((prev) => (prev === value ? null : value))}
                style={[styles.subChip, active && styles.subChipActive]}
              >
                {active && <Ionicons name="checkmark" size={13} color={colors.white} />}
                <Text style={[styles.subChipText, active && styles.subChipTextActive]}>
                  {s ? localized(s, lang) : t('allSubtypes')}
                </Text>
              </BouncyPressable>
            );
          })}
        </ScrollView>
      )}

      {/* Ouverts près de toi */}
      {showNearby && (
        <>
          <View style={styles.sectionRow}>
            <Text style={styles.section}>{t('openNearby')}</Text>
            <View style={styles.liveDot} />
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={{ marginHorizontal: -pad }}
            contentContainerStyle={{ gap: 12, paddingHorizontal: pad, paddingBottom: 6 }}
          >
            {nearbyOpen.map((g, i) => (
              <GarageCard
                key={g.id}
                garage={g}
                index={i}
                variant="cover"
                isFavorite={favorites.includes(g.id)}
                onToggleFavorite={() => onToggleFav(g.id)}
                onPress={() => openDetail(g)}
              />
            ))}
          </ScrollView>
        </>
      )}

      {/* Tous les garages : titre, compteur, tri et filtres */}
      <View style={styles.sectionRow}>
        <Text style={styles.section}>{t('allGarages')}</Text>
        {!loading && (
          <View style={styles.countPill}>
            <Text style={styles.countText}>{displayed.length}</Text>
          </View>
        )}
        <View style={{ flex: 1 }} />
        {!loading && syncedAt && (
          <Text style={styles.sync}>
            {isOfflineData ? `${t('cache')} · ` : ''}
            {new Date(syncedAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
          </Text>
        )}
      </View>
      <View style={styles.toolbar}>
        <BouncyPressable
          onPress={() => setSort((m) => (m === 'distance' ? 'rating' : 'distance'))}
          style={[styles.tool, sort === 'rating' && styles.toolActive]}
        >
          <Ionicons
            name={sort === 'distance' ? 'navigate-outline' : 'star'}
            size={14}
            color={sort === 'rating' ? colors.white : colors.ink}
          />
          <Text style={[styles.toolText, sort === 'rating' && styles.toolTextActive]}>
            {sort === 'distance' ? t('sortDistance') : t('sortRating')}
          </Text>
          <Ionicons name="swap-vertical" size={13} color={sort === 'rating' ? colors.white : colors.faint} />
        </BouncyPressable>
        <BouncyPressable
          onPress={() => setOnlyOpen((v) => !v)}
          style={[styles.tool, onlyOpen && styles.toolActive]}
        >
          <Ionicons name={onlyOpen ? 'time' : 'time-outline'} size={14} color={onlyOpen ? colors.white : colors.ink} />
          <Text style={[styles.toolText, onlyOpen && styles.toolTextActive]}>{t('openNow')}</Text>
        </BouncyPressable>
        <BouncyPressable
          onPress={() => setOnlyFav((v) => !v)}
          style={[styles.tool, onlyFav && styles.toolActive]}
        >
          <Ionicons name={onlyFav ? 'heart' : 'heart-outline'} size={14} color={onlyFav ? colors.white : colors.ink} />
          <Text style={[styles.toolText, onlyFav && styles.toolTextActive]}>{t('favorites')}</Text>
        </BouncyPressable>
        {filtersActive && (
          <BouncyPressable
            onPress={() => {
              setSort('distance');
              setOnlyOpen(false);
              setOnlyFav(false);
            }}
            style={styles.toolClear}
          >
            <Ionicons name="close" size={15} color={colors.muted} />
          </BouncyPressable>
        )}
      </View>
    </View>
  );

  return (
    <View style={styles.root}>
      {/* En-tête en dégradé : icônes de la barre d'état en blanc tant que l'accueil est affiché */}
      {isFocused && <StatusBar barStyle="light-content" />}
      <LinearGradient
        colors={gradients.hero}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
        style={[styles.header, { paddingTop: insets.top + 12, paddingHorizontal: pad }]}
      >
        <View style={styles.brandRow}>
          <View style={styles.brandLogoWrap}>
            <Image
              source={logoUri ? { uri: logoUri } : require('../../assets/mekano-logo.png')}
              style={styles.brandLogo}
              resizeMode="contain"
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.greet}>{greeting}</Text>
            <Text style={styles.brand} numberOfLines={1}>
              {config.appName}
            </Text>
          </View>
          {config.features.sos && (
            <BouncyPressable onPress={onSos} style={styles.sosBtn}>
              <Ionicons name="warning" size={14} color={colors.white} />
              <Text style={styles.sosText}>{t('sos')}</Text>
            </BouncyPressable>
          )}
        </View>

        <Text style={styles.heroTitle}>
          {configText(config.texts.heroTitle1, lang, t('heroTitle1'))}
        </Text>
        <Text style={styles.heroHand}>
          {configText(config.texts.heroTitle2, lang, t('heroTitle2'))}
        </Text>
      </LinearGradient>

      {/* Recherche à cheval sur le bas de l'en-tête */}
      <View style={[styles.searchWrap, { marginHorizontal: pad }]}>
        <Ionicons name="location-outline" size={19} color={colors.teal} />
        <TextInput
          value={q}
          onChangeText={setQ}
          onSubmitEditing={() => search()}
          placeholder={configText(config.texts.searchPlaceholder, lang, t('searchPlaceholder'))}
          placeholderTextColor={colors.faint}
          style={styles.search}
          returnKeyType="search"
        />
        {q.length > 0 && (
          <Ionicons
            name="close-circle"
            size={18}
            color={colors.faint}
            onPress={() => {
              setQ('');
              search('');
            }}
          />
        )}
        <BouncyPressable onPress={() => search()} style={styles.searchBtn}>
          <Ionicons name="search" size={18} color={colors.tealDeep} />
        </BouncyPressable>
      </View>

      <OfflineBanner offline={offline || isOfflineData} />

      <FlatList
        data={loading ? [] : displayed}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingHorizontal: pad, paddingTop: 14, paddingBottom: 28 }}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={listHeader}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              load();
            }}
            tintColor={colors.teal}
            colors={[colors.teal]}
          />
        }
        ListEmptyComponent={
          loading ? (
            <View>
              <GarageCardSkeleton />
              <GarageCardSkeleton />
              <GarageCardSkeleton />
            </View>
          ) : (
            <View style={styles.empty}>
              <View style={styles.emptyIcon}>
                <Ionicons
                  name={error ? 'cloud-offline-outline' : 'search-outline'}
                  size={28}
                  color={error ? colors.danger : colors.teal}
                />
              </View>
              <Text style={styles.emptyTitle}>{error ?? t('noGarageFound')}</Text>
              {!error && (onlyOpen || onlyFav || activeCategory || q) ? (
                <BouncyPressable
                  onPress={() => {
                    setOnlyOpen(false);
                    setOnlyFav(false);
                    setActiveCategory(null);
                    setActiveService(null);
                    if (q) {
                      setQ('');
                      search('');
                    }
                  }}
                  style={styles.resetBtn}
                >
                  <Text style={styles.resetText}>{t('resetFilters')}</Text>
                </BouncyPressable>
              ) : null}
            </View>
          )
        }
        renderItem={({ item, index }) => (
          <GarageCard
            garage={item}
            index={index}
            variant="row"
            isFavorite={favorites.includes(item.id)}
            onToggleFavorite={() => onToggleFav(item.id)}
            onPress={() => openDetail(item)}
          />
        )}
      />
    </View>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    root: { flex: 1, backgroundColor: colors.bg },
    header: {
      paddingBottom: 44,
      borderBottomLeftRadius: 26,
      borderBottomRightRadius: 26,
    },
    brandRow: { flexDirection: 'row', alignItems: 'center', gap: 11 },
    brandLogoWrap: {
      width: 42,
      height: 42,
      borderRadius: 12,
      backgroundColor: colors.white,
      alignItems: 'center',
      justifyContent: 'center',
    },
    brandLogo: { width: 32, height: 32 },
    greet: { color: 'rgba(255,255,255,0.72)', fontSize: 12.5, fontWeight: font.semibold },
    brand: { color: colors.white, fontSize: 17, fontWeight: font.black, letterSpacing: 0.2 },
    sosBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      backgroundColor: colors.danger,
      borderRadius: 10,
      paddingHorizontal: 12,
      paddingVertical: 9,
    },
    sosText: { color: colors.white, fontWeight: font.black, fontSize: 12.5, letterSpacing: 1 },
    heroTitle: {
      fontFamily: fonts.display,
      color: colors.white,
      fontSize: 26,
      lineHeight: 31,
      marginTop: 22,
    },
    // 2e ligne « écrite à la main », légèrement penchée
    heroHand: {
      fontFamily: fonts.hand,
      color: colors.amber,
      fontSize: 33,
      lineHeight: 36,
      marginTop: 2,
      marginLeft: 2,
      transform: [{ rotate: '-2deg' }],
    },
    searchWrap: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      backgroundColor: colors.card,
      borderRadius: 16,
      paddingLeft: 16,
      paddingRight: 6,
      height: 56,
      marginTop: -28,
      zIndex: 2,
      ...shadow.float,
    },
    search: { flex: 1, fontSize: 15.5, color: colors.ink },
    searchBtn: {
      width: 44,
      height: 44,
      borderRadius: 12,
      backgroundColor: colors.amber,
      alignItems: 'center',
      justifyContent: 'center',
    },
    // Titres de section en lettrage d'enseigne
    section: {
      fontFamily: fonts.display,
      fontSize: 17,
      color: colors.ink,
      marginTop: 18,
      marginBottom: 10,
    },
    sectionRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    liveDot: {
      width: 8,
      height: 8,
      borderRadius: 4,
      backgroundColor: colors.success,
      marginTop: 8,
    },
    countPill: {
      backgroundColor: colors.tealDeep,
      borderRadius: 7,
      paddingHorizontal: 7,
      paddingVertical: 1,
      marginTop: 8,
    },
    countText: { color: colors.white, fontSize: 12, fontWeight: font.black },
    // Cartes de catégories
    catCard: {
      width: 104,
      height: 96,
      borderRadius: 16,
      padding: 12,
      justifyContent: 'space-between',
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.line,
      ...shadow.card,
    },
    catLabel: { fontSize: 12.5, fontWeight: font.extrabold, lineHeight: 15 },
    catCheck: {
      position: 'absolute',
      top: 8,
      right: 8,
      width: 22,
      height: 22,
      borderRadius: 11,
      backgroundColor: colors.tealDeep,
      borderWidth: 2,
      borderColor: colors.white,
      alignItems: 'center',
      justifyContent: 'center',
    },
    subChip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      height: 32,
      paddingHorizontal: 13,
      borderRadius: 9,
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.line,
    },
    subChipActive: { backgroundColor: colors.teal, borderColor: colors.teal },
    subChipText: { color: colors.muted, fontSize: 12.5, fontWeight: font.semibold },
    subChipTextActive: { color: colors.white, fontWeight: font.extrabold },
    // Tri / filtres
    toolbar: {
      flexDirection: 'row',
      alignItems: 'center',
      flexWrap: 'wrap',
      gap: 8,
      marginBottom: 12,
    },
    tool: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      height: 34,
      paddingHorizontal: 12,
      borderRadius: 9,
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.line,
    },
    toolActive: { backgroundColor: colors.tealDeep, borderColor: colors.tealDeep },
    toolText: { fontSize: 12.5, fontWeight: font.bold, color: colors.ink },
    toolTextActive: { color: colors.white },
    toolClear: {
      width: 34,
      height: 34,
      borderRadius: 9,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.line,
    },
    sync: { fontSize: 11, color: colors.faint, marginTop: 8 },
    // Vide / erreur
    empty: { alignItems: 'center', paddingTop: 40, paddingHorizontal: 24, gap: 12 },
    emptyIcon: {
      width: 72,
      height: 72,
      borderRadius: 24,
      backgroundColor: colors.card,
      alignItems: 'center',
      justifyContent: 'center',
      ...shadow.card,
    },
    emptyTitle: { color: colors.muted, fontSize: 14, textAlign: 'center' },
    resetBtn: {
      borderRadius: radii.pill,
      backgroundColor: colors.teal,
      paddingHorizontal: 18,
      paddingVertical: 10,
    },
    resetText: { color: colors.white, fontWeight: font.extrabold, fontSize: 13 },
  });
