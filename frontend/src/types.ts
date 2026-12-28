// Modèles utilisés par l'app. Ils sont remplis à partir des réponses
// du backend SenRide (Spring Boot) dans src/api/endpoints.ts.

export type Role = 'PASSENGER' | 'DRIVER' | 'ADMIN';

export interface User {
  id: number;
  firstName: string;
  lastName: string;
  phone: string;
  email?: string | null;
  role: Role;
  rating?: number | null;
  photoUrl?: string | null; // adresse relative à l'API
  photoLocked?: boolean; // ne peut plus changer sa photo lui-même
  suspended?: boolean; // compte conducteur suspendu le temps d'une vérification
}

export type TripStatus = 'ACTIVE' | 'FULL' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';

export interface Trip {
  id: number;
  from: string;
  to: string;
  departureAt: string; // "2026-10-28T14:00:00" (heure locale, sans fuseau)
  price: number; // FCFA par place
  seatsAvailable: number;
  status: TripStatus;
  description?: string | null;
  autoAccept: boolean; // false = le conducteur valide chaque réservation
  driver: { id: number; name: string; rating?: number | null; photoUrl?: string | null };
  vehicle: { id: number; brand: string; model: string; color?: string | null };
  startedAt?: string | null; // le conducteur a appuyé sur « Démarrer »
}

export type BookingStatus = 'PENDING' | 'CONFIRMED' | 'CANCELLED' | 'COMPLETED';

export interface Booking {
  id: number;
  tripId: number;
  from: string;
  to: string;
  departureAt: string;
  seats: number;
  totalPrice: number;
  status: BookingStatus;
  bookedAt?: string | null;
  driverId?: number | null;
  driverName?: string | null;
  driverPhone?: string | null; // donné seulement quand la place est confirmée
  reviewed?: boolean;
  tripStatus?: TripStatus;
  driverPhotoUrl?: string | null;
  vehicle?: { brand?: string | null; model?: string | null; color?: string | null; plate?: string | null };
  /** « C'est bien lui au volant ? » : null = pas encore répondu */
  identityConfirmed?: boolean | null;
}

/** Une réservation vue par le conducteur */
export interface PassengerBooking {
  id: number;
  passengerId: number;
  passengerName: string;
  passengerPhone: string;
  passengerRating?: number | null;
  seatsBooked: number;
  status: BookingStatus;
  bookedAt?: string | null;
  reviewed?: boolean;
  passengerPhotoUrl?: string | null;
  identityConfirmed?: boolean | null;
}

export interface Review {
  id: number;
  tripId: number;
  reviewerId: number;
  reviewerName: string;
  reviewedUserId: number;
  reviewedUserName: string;
  rating: number;
  comment?: string | null;
  createdAt: string;
}

export interface AppNotification {
  id: number;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
  tripId?: number | null; // trajet à ouvrir quand on touche la notification
}

export interface Vehicle {
  id: number;
  brand: string;
  model: string;
  color?: string | null;
  plateNumber: string;
  seats: number;
}

export interface NewVehicle {
  brand: string;
  model: string;
  color?: string;
  plateNumber: string;
  seats: number;
}

export interface TripSearch {
  from: string;
  to: string;
  date: string; // AAAA-MM-JJ
  seats: number;
}

export interface NewTrip {
  vehicleId: number;
  from: string;
  to: string;
  departureAt: string; // "AAAA-MM-JJTHH:mm:ss" heure locale
  price: number;
  seats: number;
  description?: string;
  autoAccept: boolean;
}

export interface TripUpdate {
  departureAt: string;
  price: number;
  description?: string;
  autoAccept: boolean;
}

export interface RegisterInput {
  firstName: string;
  lastName: string;
  phone: string;
  email?: string;
  password: string;
}

export type ReportReason = 'COMPORTEMENT' | 'CONDUITE_DANGEREUSE' | 'ARNAQUE' | 'FAUX_PROFIL' | 'ABSENT' | 'AUTRE';

export interface BlockedUser {
  userId: number;
  firstName: string;
  lastName: string;
  blockedAt?: string | null;
}
