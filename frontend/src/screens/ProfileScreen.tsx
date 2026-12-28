import React, { useCallback } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { CompositeScreenProps } from '@react-navigation/native';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Button, Card, SectionLabel } from '../components/ui';
import { Avatar } from '../components/TripCard';
import { useAuth } from '../context/AuthContext';
import { colors, radius, spacing } from '../theme';
import { formatPhone } from '../utils/format';
import { openLegal } from '../utils/legal';
import { askForProfilePhoto } from '../photo/takeProfilePhoto';
import type { AppStackParamList, TabParamList } from '../navigation/types';

type Props = CompositeScreenProps<
  BottomTabScreenProps<TabParamList, 'Profile'>,
  NativeStackScreenProps<AppStackParamList>
>;

function MenuItem({
  icon,
  label,
  hint,
  onPress,
  last,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  hint?: string;
  onPress: () => void;
  last?: boolean;
}) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.item, !last && styles.itemBorder, pressed && { opacity: 0.6 }]}>
      <View style={styles.itemIcon}>
        <Ionicons name={icon} size={20} color={colors.primary} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.itemLabel}>{label}</Text>
        {hint ? <Text style={styles.itemHint}>{hint}</Text> : null}
      </View>
      <Ionicons name="chevron-forward" size={18} color={colors.faint} />
    </Pressable>
  );
}

const ROLE: Record<string, string> = { PASSENGER: 'Passager', DRIVER: 'Conducteur', ADMIN: 'Administrateur' };

export default function ProfileScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const { user, logout, refreshUser } = useAuth();

  // Recharger le profil (statut, note) à chaque ouverture de l'onglet
  useFocusEffect(
    useCallback(() => {
      refreshUser().catch(() => {});
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])
  );
  if (!user) return null;
  const name = `${user.firstName} ${user.lastName}`;
  const soon = () => Alert.alert('Bientôt disponible', 'Cette section arrive dans une prochaine version.');

  const confirmLogout = () =>
    Alert.alert('Déconnexion', 'Veux-tu vraiment te déconnecter ?', [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Se déconnecter', style: 'destructive', onPress: () => void logout() },
    ]);

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.background }} contentContainerStyle={{ paddingBottom: 130 }}>
      <View style={[styles.hero, { paddingTop: insets.top + spacing.xl }]}>
        <View style={styles.circle} />
        <Pressable
          onPress={() => askForProfilePhoto(() => void refreshUser(), user.photoLocked)}
          accessibilityLabel="Changer ma photo de profil"
        >
          <Avatar name={name} size={96} dark photoUrl={user.photoUrl} />
          <View style={styles.camBadge}>
            <Ionicons name={user.photoLocked ? 'lock-closed' : 'camera'} size={15} color={colors.primaryDark} />
          </View>
        </Pressable>
        <Text style={styles.name}>{name}</Text>
        <Text style={styles.phone}>{formatPhone(user.phone)}</Text>
        <View style={styles.stats}>
          <View style={styles.stat}>
            <Text style={styles.statValue}>
              <Ionicons name="star" size={16} color={colors.accent} /> {user.rating ? user.rating.toFixed(1) : '–'}
            </Text>
            <Text style={styles.statLabel}>Note</Text>
          </View>
          <View style={styles.statSep} />
          <View style={styles.stat}>
            <Text style={styles.statValue}>{ROLE[user.role] ?? user.role}</Text>
            <Text style={styles.statLabel}>Statut</Text>
          </View>
        </View>
      </View>

      <View style={{ paddingHorizontal: spacing.lg }}>
        {user.suspended ? (
          <View style={[styles.banner, { backgroundColor: colors.redSoft }]}>
            <Ionicons name="alert-circle" size={22} color={colors.red} />
            <Text style={[styles.bannerText, { color: colors.red }]}>
              Ton compte conducteur est suspendu le temps d'une vérification : un passager a signalé une autre personne au volant. Contacte le support si c'est une erreur.
            </Text>
          </View>
        ) : !user.photoUrl ? (
          <Pressable onPress={() => askForProfilePhoto(() => void refreshUser())} style={styles.banner}>
            <Ionicons name="camera-outline" size={22} color={colors.orange} />
            <Text style={styles.bannerText}>
              Ajoute une photo de ton visage. Elle est obligatoire pour publier un trajet : les passagers vérifient que c'est bien toi au volant.
            </Text>
            <Ionicons name="chevron-forward" size={18} color={colors.orange} />
          </Pressable>
        ) : null}

        <Card style={{ paddingVertical: 4, marginTop: spacing.lg }}>
          <MenuItem icon="notifications-outline" label="Notifications" hint="Réservations, annulations…" onPress={() => navigation.navigate('Notifications')} last />
        </Card>

        <SectionLabel>Conducteur</SectionLabel>
        <Card style={{ paddingVertical: 4 }}>
          <MenuItem icon="car-sport-outline" label="Mes véhicules" hint="Ajouter ou voir tes voitures" onPress={() => navigation.navigate('Vehicles')} />
          <MenuItem icon="map-outline" label="Mes trajets publiés" hint="Voir tes passagers, terminer un trajet" onPress={() => navigation.navigate('MyTrips')} last />
        </Card>

        <SectionLabel>Compte</SectionLabel>
        <Card style={{ paddingVertical: 4 }}>
          <MenuItem icon="create-outline" label="Modifier mon profil" hint={user.email ?? 'Nom, email, mot de passe'} onPress={() => navigation.navigate('EditProfile')} />
          <MenuItem icon="star-outline" label="Avis reçus" hint="Ce que les autres disent de toi" onPress={() => navigation.navigate('MyReviews')} />
          <MenuItem icon="wallet-outline" label="Paiements" hint="Wave, Orange Money — bientôt" onPress={soon} last />
        </Card>

        <SectionLabel>Sécurité et confidentialité</SectionLabel>
        <Card style={{ paddingVertical: 4 }}>
          <MenuItem icon="ban-outline" label="Utilisateurs bloqués" hint="Voir et débloquer" onPress={() => navigation.navigate('BlockedUsers')} />
          <MenuItem icon="document-text-outline" label="Conditions d'utilisation" onPress={() => openLegal('cgu')} />
          <MenuItem icon="shield-checkmark-outline" label="Politique de confidentialité" hint="Tes données et tes droits" onPress={() => openLegal('confidentialite')} last />
        </Card>

        <Button title="Se déconnecter" icon="log-out-outline" variant="danger" onPress={confirmLogout} />
        <Button title="Supprimer mon compte" variant="link" onPress={() => navigation.navigate('DeleteAccount')} />
        <Text style={{ textAlign: 'center', color: colors.faint, fontSize: 12, marginTop: spacing.sm }}>Version 1.3</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  hero: {
    backgroundColor: colors.primaryDark,
    alignItems: 'center',
    paddingBottom: spacing.xl,
    borderBottomLeftRadius: radius.xl,
    borderBottomRightRadius: radius.xl,
    overflow: 'hidden',
    marginBottom: spacing.sm,
  },
  circle: {
    position: 'absolute',
    width: 320,
    height: 320,
    borderRadius: 160,
    backgroundColor: colors.primary,
    opacity: 0.55,
    top: -150,
    left: -120,
  },
  name: { color: '#fff', fontSize: 24, fontWeight: '800', marginTop: spacing.md, letterSpacing: -0.4 },
  phone: { color: colors.onDarkMuted, fontSize: 15, marginTop: 2 },
  stats: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: radius.lg,
    marginTop: spacing.lg,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
  },
  stat: { alignItems: 'center', minWidth: 110 },
  statValue: { color: '#fff', fontSize: 17, fontWeight: '800' },
  statLabel: { color: colors.onDarkMuted, fontSize: 12, marginTop: 2, fontWeight: '600' },
  statSep: { width: 1, backgroundColor: 'rgba(255,255,255,0.18)', marginHorizontal: spacing.md },
  item: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: 14 },
  camBadge: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: colors.primaryDark,
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.accentSoft,
    borderRadius: radius.lg,
    padding: spacing.md,
    marginTop: spacing.lg,
  },
  bannerText: { flex: 1, color: colors.text, fontSize: 14, lineHeight: 20, fontWeight: '600' },
  itemBorder: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  itemIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemLabel: { fontSize: 16, fontWeight: '600', color: colors.text },
  itemHint: { fontSize: 13, color: colors.muted, marginTop: 1 },
});
