import React from 'react';
import { DefaultTheme, NavigationContainer, createNavigationContainerRef } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { HomeScreen } from '../screens/HomeScreen';
import { MapScreen } from '../screens/MapScreen';
import { GarageDetailScreen } from '../screens/GarageDetailScreen';
import { GarageAuthScreen } from '../screens/GarageAuthScreen';
import { RequestsScreen } from '../screens/RequestsScreen';
import { GarageSpaceScreen } from '../screens/GarageSpaceScreen';
import { RouteScreen } from '../screens/RouteScreen';
import { useTheme } from '../context/ThemeContext';
import { useI18n } from '../i18n';
import { useAppConfig } from '../appConfig';
import { font, radii, shadow } from '../theme';
import { ReviewPrompter } from '../components/ReviewPrompter';
import type { RootStackParamList } from './types';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator<RootStackParamList>();
export const navigationRef = createNavigationContainerRef<RootStackParamList>();

function MainTabs() {
  const { t } = useI18n();
  const { features } = useAppConfig().config;
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: colors.amber,
        tabBarInactiveTintColor: 'rgba(255,255,255,0.62)',
        tabBarShowLabel: true,
        tabBarLabelStyle: {
          fontSize: 10.5,
          fontWeight: font.extrabold,
          marginTop: 2,
        },
        // Barre « îlot » : pilule teal foncé qui flotte au-dessus du bas de
        // l'écran, détachée des bords. La marge du bas inclut la zone de
        // sécurité (touches système Android / barre iPhone).
        tabBarStyle: {
          position: 'relative',
          backgroundColor: colors.tealDeep,
          borderTopWidth: 0,
          marginHorizontal: 14,
          marginBottom: insets.bottom + 10,
          borderRadius: 26,
          height: 66,
          paddingTop: 8,
          paddingBottom: 8,
          ...shadow.float,
        },
        tabBarItemStyle: { borderRadius: 20 },
        tabBarIcon: ({ focused, color, size }) => {
          const map: Record<string, keyof typeof Ionicons.glyphMap> = {
            Liste: focused ? 'home' : 'home-outline',
            Carte: focused ? 'map' : 'map-outline',
            Demandes: focused ? 'chatbubbles' : 'chatbubbles-outline',
            Publier: focused ? 'business' : 'business-outline',
            Garage: focused ? 'person' : 'person-outline',
          };
          // Onglet actif : icône dans une pastille ambre translucide
          return (
            <View
              style={{
                width: 48,
                height: 28,
                borderRadius: radii.pill,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: focused ? `${colors.amber}2E` : 'transparent',
              }}
            >
              <Ionicons name={map[route.name] ?? 'ellipse'} size={size - 4} color={color} />
            </View>
          );
        },
      })}
    >
      <Tab.Screen
        name="Liste"
        component={HomeScreen}
        options={{ tabBarLabel: t('tabList') }}
      />
      <Tab.Screen
        name="Carte"
        component={MapScreen}
        options={{ tabBarLabel: t('tabMap') }}
      />
      {features.quotes || features.appointments ? (
        <Tab.Screen
          name="Demandes"
          component={RequestsScreen}
          options={{ tabBarLabel: t('tabRequests') }}
        />
      ) : null}
      <Tab.Screen
        name="Publier"
        component={GarageSpaceScreen}
        options={{ tabBarLabel: t('tabPublish') }}
      />
      <Tab.Screen
        name="Garage"
        component={GarageAuthScreen}
        options={{ tabBarLabel: t('tabAccount') }}
      />
    </Tab.Navigator>
  );
}

export function RootNavigator() {
  const { colors } = useTheme();
  const navTheme = React.useMemo(
    () => ({
      ...DefaultTheme,
      colors: {
        ...DefaultTheme.colors,
        background: colors.bg,
        card: colors.bg,
        text: colors.ink,
        border: colors.line,
        primary: colors.teal,
      },
    }),
    [colors]
  );
  return (
    <NavigationContainer theme={navTheme} ref={navigationRef}>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen name="Tabs" component={MainTabs} />
        <Stack.Screen
          name="GarageDetail"
          component={GarageDetailScreen}
          options={{ animation: 'slide_from_right' }}
        />
        <Stack.Screen
          name="Route"
          component={RouteScreen}
          options={{ animation: 'slide_from_bottom' }}
        />
      </Stack.Navigator>
      <ReviewPrompter navigation={navigationRef} />
    </NavigationContainer>
  );
}
