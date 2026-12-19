import React, { useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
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
import { font, fonts, radii, shadow, type ThemeColors } from '../theme';
import type { Garage } from '../types';

type Props = {
  garage: Garage;
  onPress: () => void;
  isFavorite?: boolean;
  onToggleFavorite?: () => void;
  index?: number;
  /** `row` : ligne compacte (liste). `cover` : grande carte photo (carrousel). */
  variant?: 'row' | 'cover';
};

const formatDistance = (km: number) =>
  km < 1 ? `${Math.round(km * 1000)} m` : `${km.toFixed(1)} km`;

export function GarageCard({
  garage,
  onPress,
  isFavorite,
  onToggleFavorite,
  index = 0,
  variant = 'row',
}: Props) {
  const { colors } = useTheme();
  const { t, lang } = useI18n();
  const { config } = useAppConfig();
  const styles = React.useMemo(() => createStyles(colors), [colors]);

  const pf = garageFeatures(garage);
  const category = getCategory(garageCategoryIds(garage)[0] ?? '');
  const photos = pf.photos ? garage.photos ?? [] : [];
  const photo = photos[0];
  const open = isOpenNow(garage);
  const showRating = config.features.reviews && pf.reviews && garage.rating != null;
  const featured = pf.boost && !!garage.plan && garage.plan !== 'free';
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);

  const categoryLine = [category ? localized(category, lang) : '', garage.city]
    .filter(Boolean)
    .join(' · ');
  const openText = open ? t('openNowBadge') : t('closedNowBadge');
  const openColor = open ? colors.success : colors.danger;

  const favButton = onToggleFavorite ? (
    <BouncyPressable onPress={onToggleFavorite} style={styles.favBtn}>
      <Ionicons
        name={isFavorite ? 'heart' : 'heart-outline'}
        size={18}
        color={isFavorite ? colors.danger : colors.muted}
      />
    </BouncyPressable>
  ) : null;

  const rating = showRating ? (
    <Text style={styles.metaStrong}>
      <Text style={{ color: colors.amber }}>★</Text> {garage.rating!.toFixed(1)}
      {variant === 'row' && <Text style={styles.metaText}> ({garage.reviewCount})</Text>}
    </Text>
  ) : null;

  const distance =
    garage.distanceKm != null ? (
      <Text style={styles.metaText}>{formatDistance(garage.distanceKm)}</Text>
    ) : null;

  /* ── Grande carte photo (carrousel « Ouverts près de toi ») ── */
  if (variant === 'cover') {
    return (
      <Animated.View entering={FadeInDown.duration(300).delay(Math.min(index, 4) * 60)}>
        <BouncyPressable onPress={onPress} style={styles.cover}>
          <View style={styles.coverMedia}>
            {photo ? (
              <Image source={{ uri: photo }} style={styles.fill} resizeMode="cover" />
            ) : (
              <View style={[styles.fill, styles.coverEmpty]}>
                <CategoryIcon category={category} size={44} color={colors.teal} />
              </View>
            )}
            {featured && (
              <View style={styles.ribbon}>
                <Text style={styles.ribbonText}>★ {t('featuredBadge')}</Text>
              </View>
            )}
            {favButton && <View style={styles.coverFav}>{favButton}</View>}
          </View>
          <View style={styles.coverBody}>
            <Text style={styles.coverName} numberOfLines={1}>
              {garage.name}
            </Text>
            <Text style={styles.sub} numberOfLines={1}>
              {categoryLine}
            </Text>
            <View style={styles.meta}>
              {rating}
              {distance}
              <Text style={[styles.metaText, { color: openColor, fontWeight: font.bold }]}>
                {openText}
              </Text>
            </View>
          </View>
        </BouncyPressable>
      </Animated.View>
    );
  }

  /* ── Ligne compacte (liste « Tous les garages ») ── */
  const hasTags = featured || (pf.extras && (!!garage.promo || garage.mobileService));
  return (
    <Animated.View entering={FadeInDown.duration(260).delay(Math.min(index, 6) * 35)}>
      <BouncyPressable onPress={onPress} style={styles.row}>
        <View>
          {photo ? (
            <BouncyPressable onPress={() => setViewerIndex(0)}>
              <Image source={{ uri: photo }} style={styles.thumb} resizeMode="cover" />
            </BouncyPressable>
          ) : (
            <View style={[styles.thumb, styles.thumbEmpty]}>
              <CategoryIcon category={category} size={30} color={colors.teal} />
            </View>
          )}
          <View style={[styles.openDot, { backgroundColor: openColor }]} />
        </View>

        <View style={styles.rowBody}>
          <View style={styles.rowTop}>
            <Text style={styles.name} numberOfLines={1}>
              {garage.name}
            </Text>
            {favButton}
          </View>
          <Text style={styles.sub} numberOfLines={1}>
            {categoryLine}
          </Text>
          <View style={styles.meta}>
            {rating}
            {distance}
            <Text style={[styles.metaText, { color: openColor, fontWeight: font.bold }]}>
              {openText}
            </Text>
          </View>
          {hasTags && (
            <View style={styles.tags}>
              {featured && (
                <View style={[styles.tag, { backgroundColor: colors.amberSoft }]}>
                  <Text style={[styles.tagText, { color: colors.amberDark }]}>
                    ★ {t('featuredBadge')}
                  </Text>
                </View>
              )}
              {pf.extras && !!garage.promo && (
                <View style={[styles.tag, { backgroundColor: colors.dangerSoft }]}>
                  <Ionicons name="pricetag-outline" size={11} color={colors.danger} />
                  <Text style={[styles.tagText, { color: colors.danger }]} numberOfLines={1}>
                    {garage.promo}
                  </Text>
                </View>
              )}
              {pf.extras && garage.mobileService && (
                <View style={styles.tag}>
                  <Ionicons name="car-outline" size={11} color={colors.teal} />
                  <Text style={styles.tagText}>{t('movesAround')}</Text>
                </View>
              )}
            </View>
          )}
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

/** Ligne fantôme affichée pendant le chargement. */
export function GarageCardSkeleton() {
  const { colors } = useTheme();
  const styles = React.useMemo(() => createStyles(colors), [colors]);
  return (
    <View style={[styles.row, { opacity: 0.7 }]}>
      <View style={[styles.thumb, { backgroundColor: colors.field }]} />
      <View style={[styles.rowBody, { gap: 8, justifyContent: 'center' }]}>
        <View style={[styles.skel, { width: '70%', height: 14 }]} />
        <View style={[styles.skel, { width: '45%' }]} />
        <View style={[styles.skel, { width: '60%' }]} />
      </View>
    </View>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    fill: { width: '100%', height: '100%' },
    favBtn: {
      width: 34,
      height: 34,
      borderRadius: 17,
      alignItems: 'center',
      justifyContent: 'center',
    },
    sub: { color: colors.muted, fontSize: 12.5, marginTop: 2 },
    metaStrong: { fontSize: 12.5, fontWeight: font.bold, color: colors.ink },
    metaText: { fontSize: 12.5, color: colors.muted },
    meta: {
      flexDirection: 'row',
      alignItems: 'center',
      flexWrap: 'wrap',
      columnGap: 12,
      rowGap: 2,
      marginTop: 6,
    },

    // Ligne compacte
    row: {
      flexDirection: 'row',
      gap: 13,
      backgroundColor: colors.card,
      borderRadius: radii.md,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.line,
      padding: 10,
      marginBottom: 10,
      ...shadow.card,
    },
    thumb: {
      width: 86,
      height: 86,
      borderRadius: 12,
      backgroundColor: colors.field,
    },
    thumbEmpty: {
      backgroundColor: colors.tealSoft,
      alignItems: 'center',
      justifyContent: 'center',
    },
    // Petit voyant ouvert / fermé posé sur le coin de la vignette
    openDot: {
      position: 'absolute',
      top: -3,
      right: -3,
      width: 14,
      height: 14,
      borderRadius: 7,
      borderWidth: 2.5,
      borderColor: colors.card,
    },
    rowBody: { flex: 1, paddingVertical: 2 },
    rowTop: { flexDirection: 'row', alignItems: 'center', gap: 4, marginRight: -6, marginTop: -4 },
    name: {
      flex: 1,
      fontSize: 15.5,
      fontWeight: font.extrabold,
      color: colors.ink,
      letterSpacing: -0.2,
    },
    tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 },
    tag: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      backgroundColor: colors.tealSoft,
      borderRadius: 6,
      paddingHorizontal: 7,
      paddingVertical: 3,
      maxWidth: '100%',
    },
    tagText: { fontSize: 11, fontWeight: font.bold, color: colors.teal, flexShrink: 1 },

    // Grande carte photo
    cover: {
      width: 236,
      backgroundColor: colors.card,
      borderRadius: radii.lg,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.line,
      overflow: 'hidden',
      ...shadow.card,
    },
    coverMedia: { height: 132, backgroundColor: colors.field },
    coverEmpty: { backgroundColor: colors.tealSoft, alignItems: 'center', justifyContent: 'center' },
    // Ruban ambre accroché au bord gauche de la photo
    ribbon: {
      position: 'absolute',
      left: 0,
      bottom: 12,
      backgroundColor: colors.amber,
      paddingLeft: 10,
      paddingRight: 12,
      paddingVertical: 4,
      borderTopRightRadius: 6,
      borderBottomRightRadius: 6,
    },
    ribbonText: { color: colors.tealDeep, fontSize: 11, fontWeight: font.black },
    coverFav: {
      position: 'absolute',
      top: 8,
      right: 8,
      borderRadius: 17,
      backgroundColor: 'rgba(255,255,255,0.95)',
    },
    coverBody: { padding: 12 },
    coverName: { fontFamily: fonts.display, fontSize: 15, color: colors.ink },
    skel: { height: 10, borderRadius: 5, backgroundColor: colors.field },
  });
