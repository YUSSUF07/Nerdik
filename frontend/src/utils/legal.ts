import { Alert, Linking } from 'react-native';
import { LEGAL_URL } from '../api/client';

export type LegalPage = 'cgu' | 'confidentialite' | 'suppression-compte';

/** Ouvre une page légale (servie par le backend) dans le navigateur. */
export function openLegal(page: LegalPage) {
  const url = `${LEGAL_URL}/${page}.html`;
  Linking.openURL(url).catch(() => Alert.alert('Page indisponible', url));
}
