import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator, BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, shadow } from '../theme';
import { useAuth } from '../context/AuthContext';
import type { AppStackParamList, AuthStackParamList, TabParamList } from './types';

import SplashScreen from '../screens/SplashScreen';
import LoginScreen from '../screens/LoginScreen';
import RegisterScreen from '../screens/RegisterScreen';
import SearchScreen from '../screens/SearchScreen';
import ResultsScreen from '../screens/ResultsScreen';
import TripDetailScreen from '../screens/TripDetailScreen';
import PublishScreen from '../screens/PublishScreen';
import BookingsScreen from '../screens/BookingsScreen';
import ProfileScreen from '../screens/ProfileScreen';
import VehiclesScreen from '../screens/VehiclesScreen';
import MyTripsScreen from '../screens/MyTripsScreen';
import NotificationsScreen from '../screens/NotificationsScreen';
import ForgotPasswordScreen from '../screens/ForgotPasswordScreen';
import EditTripScreen from '../screens/EditTripScreen';
import ReviewScreen from '../screens/ReviewScreen';
import MyReviewsScreen from '../screens/MyReviewsScreen';
import ReportScreen from '../screens/ReportScreen';
import BlockedUsersScreen from '../screens/BlockedUsersScreen';
import DeleteAccountScreen from '../screens/DeleteAccountScreen';
import EditProfileScreen from '../screens/EditProfileScreen';

const AuthStack = createNativeStackNavigator<AuthStackParamList>();
const AppStack = createNativeStackNavigator<AppStackParamList>();
const Tab = createBottomTabNavigator<TabParamList>();

// En-tête des écrans empilés : fond clair, sans ombre, titre en gras.
const stackHeader = {
  headerStyle: { backgroundColor: colors.background },
  headerShadowVisible: false,
  headerTintColor: colors.text,
  headerTitleStyle: { fontWeight: '800' as const, fontSize: 17 },
  headerTitleAlign: 'center' as const,
  headerBackButtonDisplayMode: 'minimal' as const,
  contentStyle: { backgroundColor: colors.background },
};

const TABS: Record<keyof TabParamList, { label: string; icon: keyof typeof Ionicons.glyphMap; iconOn: keyof typeof Ionicons.glyphMap }> = {
  Search: { label: 'Trajets', icon: 'search-outline', iconOn: 'search' },
  Publish: { label: 'Publier', icon: 'add-circle-outline', iconOn: 'add-circle' },
  Bookings: { label: 'Réservations', icon: 'ticket-outline', iconOn: 'ticket' },
  Profile: { label: 'Profil', icon: 'person-outline', iconOn: 'person' },
};

/** Barre d'onglets flottante */
function FloatingTabBar({ state, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.tabWrap, { paddingBottom: Math.max(insets.bottom, 12) }]} pointerEvents="box-none">
      <View style={styles.tabBar}>
        {state.routes.map((route, index) => {
          const focused = state.index === index;
          const t = TABS[route.name as keyof TabParamList];
          return (
            <Pressable
              key={route.key}
              onPress={() => {
                const e = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
                if (!focused && !e.defaultPrevented) navigation.navigate(route.name);
              }}
              style={[styles.tab, focused && styles.tabOn]}
            >
              <Ionicons name={focused ? t.iconOn : t.icon} size={22} color={focused ? '#fff' : colors.muted} />
              {focused ? <Text style={styles.tabLabel}>{t.label}</Text> : null}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

function Tabs() {
  return (
    <Tab.Navigator screenOptions={{ headerShown: false }} tabBar={(p) => <FloatingTabBar {...p} />}>
      <Tab.Screen name="Search" component={SearchScreen} />
      <Tab.Screen name="Publish" component={PublishScreen} />
      <Tab.Screen name="Bookings" component={BookingsScreen} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
}

export default function RootNavigator() {
  const { user, loading } = useAuth();

  if (loading) return <SplashScreen />;

  if (!user) {
    return (
      <AuthStack.Navigator screenOptions={{ headerShown: false }}>
        <AuthStack.Screen name="Login" component={LoginScreen} />
        <AuthStack.Screen name="Register" component={RegisterScreen} />
        <AuthStack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
      </AuthStack.Navigator>
    );
  }

  return (
    <AppStack.Navigator screenOptions={stackHeader}>
      <AppStack.Screen name="Tabs" component={Tabs} options={{ headerShown: false }} />
      <AppStack.Screen name="Results" component={ResultsScreen} options={{ title: 'Trajets disponibles' }} />
      <AppStack.Screen name="TripDetail" component={TripDetailScreen} options={{ title: 'Détail du trajet' }} />
      <AppStack.Screen name="Vehicles" component={VehiclesScreen} options={{ title: 'Mes véhicules' }} />
      <AppStack.Screen name="MyTrips" component={MyTripsScreen} options={{ title: 'Mes trajets publiés' }} />
      <AppStack.Screen name="Notifications" component={NotificationsScreen} options={{ title: 'Notifications' }} />
      <AppStack.Screen name="EditTrip" component={EditTripScreen} options={{ title: 'Modifier le trajet' }} />
      <AppStack.Screen name="Review" component={ReviewScreen} options={{ title: 'Laisser un avis', presentation: 'modal' }} />
      <AppStack.Screen name="MyReviews" component={MyReviewsScreen} options={{ title: 'Avis reçus' }} />
      <AppStack.Screen name="EditProfile" component={EditProfileScreen} options={{ title: 'Modifier mon profil' }} />
      <AppStack.Screen name="Report" component={ReportScreen} options={{ title: 'Signaler', presentation: 'modal' }} />
      <AppStack.Screen name="BlockedUsers" component={BlockedUsersScreen} options={{ title: 'Utilisateurs bloqués' }} />
      <AppStack.Screen name="DeleteAccount" component={DeleteAccountScreen} options={{ title: 'Supprimer mon compte' }} />
    </AppStack.Navigator>
  );
}

const styles = StyleSheet.create({
  tabWrap: { position: 'absolute', left: 0, right: 0, bottom: 0, alignItems: 'center' },
  tabBar: {
    flexDirection: 'row',
    gap: 4,
    backgroundColor: '#fff',
    borderRadius: radius.pill,
    padding: 6,
    ...shadow.float,
  },
  tab: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 48,
    minWidth: 52,
    paddingHorizontal: 14,
    borderRadius: radius.pill,
    justifyContent: 'center',
  },
  tabOn: { backgroundColor: colors.primary, paddingHorizontal: 18 },
  tabLabel: { color: '#fff', fontWeight: '700', fontSize: 14 },
});
