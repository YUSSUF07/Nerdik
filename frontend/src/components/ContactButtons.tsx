import React from 'react';
import { Alert, Linking, Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme';

/** Ouvre l'appel téléphonique */
export function callPhone(phone: string) {
  Linking.openURL(`tel:${phone.replace(/\s/g, '')}`).catch(() =>
    Alert.alert('Appel impossible', `Compose ce numéro : ${phone}`)
  );
}

/** Ouvre une discussion WhatsApp (avec un message pré-rempli si fourni) */
export function openWhatsApp(phone: string, message?: string) {
  const digits = phone.replace(/\D/g, '');
  const text = message ? `?text=${encodeURIComponent(message)}` : '';
  Linking.openURL(`https://wa.me/${digits}${text}`).catch(() =>
    Alert.alert('WhatsApp introuvable', `Contacte ce numéro : ${phone}`)
  );
}

/** Deux boutons ronds : Appeler + WhatsApp */
export function ContactButtons({ phone, message }: { phone: string; message?: string }) {
  return (
    <View style={styles.row}>
      <Pressable onPress={() => openWhatsApp(phone, message)} hitSlop={6} style={[styles.btn, styles.wa]}>
        <Ionicons name="logo-whatsapp" size={20} color="#fff" />
      </Pressable>
      <Pressable onPress={() => callPhone(phone)} hitSlop={6} style={[styles.btn, styles.call]}>
        <Ionicons name="call" size={18} color="#fff" />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 8 },
  btn: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  wa: { backgroundColor: '#25D366' },
  call: { backgroundColor: colors.primary },
});
