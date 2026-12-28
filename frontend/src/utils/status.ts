import { colors } from '../theme';
import type { BookingStatus } from '../types';

export const BOOKING_STATUS: Record<BookingStatus, { label: string; color: string; bg: string }> = {
  CONFIRMED: { label: 'Confirmé', color: colors.primary, bg: colors.primarySoft },
  PENDING: { label: 'En attente', color: colors.orange, bg: colors.orangeSoft },
  CANCELLED: { label: 'Annulé', color: colors.red, bg: colors.redSoft },
  COMPLETED: { label: 'Terminé', color: colors.muted, bg: colors.input },
};

export const TRIP_STATUS: Record<string, { label: string; color: string; bg: string }> = {
  ACTIVE: { label: 'À venir', color: colors.primary, bg: colors.primarySoft },
  FULL: { label: 'Complet', color: colors.orange, bg: colors.orangeSoft },
  IN_PROGRESS: { label: 'En cours', color: colors.primaryDark, bg: colors.accent },
  COMPLETED: { label: 'Terminé', color: colors.muted, bg: colors.input },
  CANCELLED: { label: 'Annulé', color: colors.red, bg: colors.redSoft },
};
