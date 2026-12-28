// Prendre la photo de profil avec l'appareil photo (pas la galerie :
// on veut une photo du visage prise sur le moment).
import { Alert, Linking } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { api } from '../api/endpoints';
import { errorMessage } from '../api/client';
import type { User } from '../types';

export async function takeProfilePhoto(): Promise<User | null> {
  const perm = await ImagePicker.requestCameraPermissionsAsync();
  if (!perm.granted) {
    Alert.alert(
      "Accès à l'appareil photo",
      "Autorise l'appareil photo dans les réglages pour prendre ta photo de profil.",
      [
        { text: 'Annuler', style: 'cancel' },
        { text: 'Ouvrir les réglages', onPress: () => Linking.openSettings() },
      ]
    );
    return null;
  }

  const result = await ImagePicker.launchCameraAsync({
    mediaTypes: ['images'],
    cameraType: ImagePicker.CameraType.front,
    allowsEditing: true,
    aspect: [1, 1],
    quality: 0.4, // photo plus légère : envoi plus rapide en 3G/4G
    exif: false,
    base64: true, // la photo est envoyée en texte : marche avec toutes les versions d'Expo
  });
  if (result.canceled || !result.assets?.length) return null;

  const asset = result.assets[0];
  if (!asset.base64) {
    Alert.alert('Photo non envoyée', 'La photo est vide, réessaie.');
    return null;
  }
  try {
    return await api.uploadPhoto(asset.base64);
  } catch (e) {
    Alert.alert('Photo non envoyée (v1.3)', errorMessage(e));
    return null;
  }
}

/** Explique pourquoi la photo est demandée, puis ouvre l'appareil photo. */
export function askForProfilePhoto(onDone: (u: User) => void, locked?: boolean) {
  if (locked) {
    Alert.alert(
      'Photo verrouillée',
      'Tu as déjà conduit des passagers avec cette photo : pour la changer, écris au support.'
    );
    return;
  }
  Alert.alert(
    'Photo de profil',
    "Prends une photo nette de ton visage, sans lunettes de soleil. Les passagers l'utilisent pour vérifier que c'est bien toi au volant.",
    [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Prendre la photo',
        onPress: async () => {
          const u = await takeProfilePhoto();
          if (u) onDone(u);
        },
      },
    ]
  );
}
