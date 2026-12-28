import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useNotifications } from '../notifications/NotificationsContext';
import { colors } from '../theme';
import type { AppStackParamList } from '../navigation/types';

/** Nombre de notifications non lues (mis à jour par NotificationsProvider). */
export function useUnreadCount() {
  return useNotifications().unread;
}

/** Cloche avec pastille rouge */
export function NotificationBell({ dark }: { dark?: boolean }) {
  const navigation = useNavigation<NativeStackNavigationProp<AppStackParamList>>();
  const count = useUnreadCount();
  return (
    <Pressable
      onPress={() => navigation.navigate('Notifications')}
      hitSlop={8}
      style={[styles.btn, { backgroundColor: dark ? 'rgba(255,255,255,0.14)' : colors.card }]}
    >
      <Ionicons name={count > 0 ? 'notifications' : 'notifications-outline'} size={22} color={dark ? '#fff' : colors.text} />
      {count > 0 ? (
        <View style={[styles.badge, { borderColor: dark ? colors.primaryDark : colors.background }]}>
          <Text style={styles.badgeText}>{count > 9 ? '9+' : count}</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  badge: {
    position: 'absolute',
    top: -2,
    right: -2,
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    paddingHorizontal: 5,
    backgroundColor: colors.red,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { color: '#fff', fontSize: 11, fontWeight: '800' },
});
