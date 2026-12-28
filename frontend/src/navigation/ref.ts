import { createNavigationContainerRef } from '@react-navigation/native';
import type { AppStackParamList } from './types';

/** Permet de naviguer depuis l'extérieur des écrans (ex. toucher une notification). */
export const navigationRef = createNavigationContainerRef<AppStackParamList>();
