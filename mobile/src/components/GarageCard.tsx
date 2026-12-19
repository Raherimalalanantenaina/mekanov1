import React, { useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { BouncyPressable } from './Pressable';
import { PhotoViewer } from './PhotoViewer';
import { CategoryIcon } from './CategoryIcon';
import { useTheme } from '../context/ThemeContext';
import { isOpenNow } from '../hours';
import { useI18n } from '../i18n';
import { garageFeatures, useAppConfig } from '../appConfig';
import { garageCategoryIds, getCategory, localized } from '../serviceCatalog';
import { font, radii, shadow, type ThemeColors } from '../theme';
import type { Garage } from '../types';

type Props = {
  garage: Garage;
  onPress: () => void;
  isFavorite?: boolean;
  onToggleFavorite?: () => void;
  index?: number;
};

export function GarageCard({
  garage,
  onPress,
  isFavorite,
  onToggleFavorite,
  index = 0,
}: Props) {
  const { colors, gradients } = useTheme();
  const { t, lang } = useI18n();
  const { config } = useAppConfig();
  const styles = React.useMemo(() => createStyles(colors), [colors]);

  const pf = garageFeatures(garage);
  const category = getCategory(garageCategoryIds(garage)[0] ?? '');
  const photo = pf.photos ? garage.photos?.[0] : undefined;
  const open = isOpenNow(garage);
  const showRating = config.features.reviews && pf.reviews && garage.rating != null;
  const featured = pf.boost && !!garage.plan && garage.plan !== 'free';
  const photos = pf.photos ? garage.photos ?? [] : [];
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);

  return (
    <Animated.View entering={FadeInDown.duration(300).delay(Math.min(index, 6) * 40)}>
      <BouncyPressable onPress={onPress} style={styles.card}>
        {/* Visuel : photo du garage, sinon un aplat en dégradé avec l'icône du métier */}
        <View style={styles.cover}>
          {photo ? (
            <BouncyPressable onPress={() => setViewerIndex(0)} style={StyleSheet.absoluteFill}>
              <Image source={{ uri: photo }} style={styles.coverImg} resizeMode="cover" />
            </BouncyPressable>
          ) : (
            <LinearGradient
              colors={gradients.hero}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={[StyleSheet.absoluteFill, styles.coverEmpty]}
            >
              <View style={styles.coverRing} />
              <CategoryIcon category={category} size={46} color="rgba(255,255,255,0.92)" />
            </LinearGradient>
          )}

          <View style={styles.coverTop} pointerEvents="box-none">
            <View style={styles.statusPill}>
              <View style={[styles.dot, { backgroundColor: open ? '#3DDC97' : '#FF7B76' }]} />
              <Text style={styles.statusText}>
                {open ? t('openNowBadge') : t('closedNowBadge')}
              </Text>
            </View>
            {onToggleFavorite && (
              <BouncyPressable onPress={onToggleFavorite} style={styles.favBtn}>
                <Ionicons
                  name={isFavorite ? 'heart' : 'heart-outline'}
                  size={18}
                  color={isFavorite ? colors.danger : '#5F6B6C'}
                />
              </BouncyPressable>
            )}
          </View>

          <View style={styles.coverBottom} pointerEvents="none">
            {featured && (
              <View style={styles.featuredTag}>
                <Ionicons name="ribbon" size={11} color="#074248" />
                <Text style={styles.featuredText}>TOP</Text>
              </View>
            )}
            {photos.length > 1 && (
              <View style={styles.photoCount}>
                <Ionicons name="images" size={11} color="#fff" />
                <Text style={styles.photoCountText}>{photos.length}</Text>
              </View>
            )}
          </View>
        </View>

        <View style={styles.body}>
          <View style={styles.rowTop}>
            <Text style={styles.name} numberOfLines={1}>
              {garage.name}
            </Text>
            {showRating && (
              <View style={styles.rating}>
                <Ionicons name="star" size={12} color={colors.amberDark} />
                <Text style={styles.ratingText}>{garage.rating!.toFixed(1)}</Text>
              </View>
            )}
          </View>

          <Text style={styles.sub} numberOfLines={1}>
            {category ? localized(category, lang) : ''}
            {category && garage.city ? ' · ' : ''}
            {garage.city}
          </Text>

          <View style={styles.meta}>
            {garage.distanceKm != null && (
              <View style={styles.chip}>
                <Ionicons name="navigate" size={11} color={colors.teal} />
                <Text style={styles.chipText}>
                  {garage.distanceKm < 1
                    ? `${Math.round(garage.distanceKm * 1000)} m`
                    : `${garage.distanceKm.toFixed(1)} km`}
                </Text>
              </View>
            )}
            {showRating && (
              <View style={styles.chip}>
                <Ionicons name="chatbubble-ellipses" size={11} color={colors.teal} />
                <Text style={styles.chipText}>{garage.reviewCount}</Text>
              </View>
            )}
            {pf.extras && garage.mobileService && (
              <View style={styles.chip}>
                <Ionicons name="car" size={11} color={colors.teal} />
                <Text style={styles.chipText}>{t('movesAround')}</Text>
              </View>
            )}
            {pf.extras && !!garage.promo && (
              <View style={[styles.chip, { backgroundColor: colors.dangerSoft }]}>
                <Ionicons name="pricetag" size={11} color={colors.danger} />
                <Text style={[styles.chipText, { color: colors.danger }]} numberOfLines={1}>
                  {garage.promo}
                </Text>
              </View>
            )}
          </View>
        </View>
      </BouncyPressable>
      <PhotoViewer
        photos={photos}
        index={viewerIndex}
        onClose={() => setViewerIndex(null)}
        title={garage.name}
      />
    </Animated.View>
  );
}

/** Carte fantôme affichée pendant le chargement. */
export function GarageCardSkeleton() {
  const { colors } = useTheme();
  const styles = React.useMemo(() => createStyles(colors), [colors]);
  return (
    <View style={[styles.card, { opacity: 0.7 }]}>
      <View style={[styles.cover, { backgroundColor: colors.field }]} />
      <View style={[styles.body, { gap: 8 }]}>
        <View style={[styles.skel, { width: '70%', height: 14 }]} />
        <View style={[styles.skel, { width: '45%' }]} />
        <View style={[styles.skel, { width: '60%' }]} />
      </View>
    </View>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    card: {
      backgroundColor: colors.card,
      borderRadius: 24,
      marginBottom: 16,
      ...shadow.card,
    },
    cover: {
      height: 150,
      borderTopLeftRadius: 24,
      borderTopRightRadius: 24,
      overflow: 'hidden',
      backgroundColor: colors.field,
    },
    coverImg: { width: '100%', height: '100%' },
    coverEmpty: { alignItems: 'center', justifyContent: 'center' },
    coverRing: {
      position: 'absolute',
      width: 180,
      height: 180,
      borderRadius: 90,
      right: -50,
      top: -70,
      backgroundColor: 'rgba(255,255,255,0.07)',
    },
    coverTop: {
      position: 'absolute',
      top: 12,
      left: 12,
      right: 12,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    coverBottom: {
      position: 'absolute',
      bottom: 12,
      left: 12,
      right: 12,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    statusPill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      borderRadius: radii.pill,
      paddingHorizontal: 10,
      paddingVertical: 5,
      backgroundColor: 'rgba(7,30,33,0.62)',
    },
    dot: { width: 7, height: 7, borderRadius: 4 },
    statusText: { fontSize: 11.5, fontWeight: font.extrabold, color: '#fff' },
    favBtn: {
      width: 36,
      height: 36,
      borderRadius: 18,
      backgroundColor: 'rgba(255,255,255,0.94)',
      alignItems: 'center',
      justifyContent: 'center',
    },
    featuredTag: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      backgroundColor: colors.amber,
      borderRadius: radii.pill,
      paddingHorizontal: 9,
      paddingVertical: 4,
    },
    featuredText: { fontSize: 10.5, fontWeight: font.black, color: '#074248', letterSpacing: 0.6 },
    photoCount: {
      marginLeft: 'auto',
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      backgroundColor: 'rgba(0,0,0,0.55)',
      borderRadius: radii.pill,
      paddingHorizontal: 8,
      paddingVertical: 3,
    },
    photoCountText: { color: '#fff', fontSize: 11, fontWeight: font.bold },
    body: { paddingHorizontal: 16, paddingTop: 13, paddingBottom: 15 },
    rowTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    name: {
      flex: 1,
      fontSize: 17,
      fontWeight: font.black,
      color: colors.ink,
      letterSpacing: -0.3,
    },
    rating: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 3,
      backgroundColor: colors.amberSoft,
      borderRadius: radii.pill,
      paddingHorizontal: 8,
      paddingVertical: 3,
    },
    ratingText: { fontSize: 12.5, fontWeight: font.black, color: colors.amberDark },
    sub: { color: colors.muted, fontSize: 13, marginTop: 3 },
    meta: {
      flexDirection: 'row',
      alignItems: 'center',
      flexWrap: 'wrap',
      gap: 6,
      marginTop: 11,
    },
    chip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      backgroundColor: colors.tealSoft,
      borderRadius: radii.pill,
      paddingHorizontal: 9,
      paddingVertical: 4,
      maxWidth: '100%',
    },
    chipText: { fontSize: 11.5, fontWeight: font.bold, color: colors.teal, flexShrink: 1 },
    skel: { height: 10, borderRadius: 5, backgroundColor: colors.field },
  });
