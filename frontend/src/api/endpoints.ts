// Toutes les routes du backend SenRide (Spring Boot) sont ici.
// Les réponses Java sont converties vers les modèles de l'app (src/types.ts).

import { request } from './client';
import type {
  AppNotification,
  BlockedUser,
  ReportReason,
  Booking,
  BookingStatus,
  PassengerBooking,
  Review,
  TripUpdate,
  NewTrip,
  NewVehicle,
  RegisterInput,
  Role,
  Trip,
  TripSearch,
  TripStatus,
  User,
  Vehicle,
} from '../types';

/* ---------- Formes JSON renvoyées par le backend ---------- */

interface AuthResponseDto {
  token: string | null;
  userId: number;
  firstName: string;
  lastName: string;
  phone: string;
  role: Role;
}

interface UserDto {
  id: number;
  firstName: string;
  lastName: string;
  phone: string;
  email?: string | null;
  role: Role;
  rating?: number | null;
  photoUrl?: string | null;
  photoLocked?: boolean | null;
  suspended?: boolean | null;
}

interface TripDto {
  id: number;
  driverId: number;
  driverName: string;
  driverRating?: number | null;
  vehicleId: number;
  vehicleBrand: string;
  vehicleModel: string;
  departureCity: string;
  destinationCity: string;
  departureTime: string;
  price: number | string;
  availableSeats: number;
  status: TripStatus;
  description?: string | null;
  autoAccept?: boolean | null;
  driverPhotoUrl?: string | null;
  vehicleColor?: string | null;
  startedAt?: string | null;
}

interface BookingDto {
  id: number;
  tripId: number;
  departureCity: string;
  destinationCity: string;
  departureTime: string;
  seatsBooked: number;
  totalPrice: number | string;
  status: BookingStatus;
  bookedAt?: string | null;
  driverId?: number | null;
  driverName?: string | null;
  driverPhone?: string | null;
  reviewed?: boolean | null;
  tripStatus?: TripStatus;
  driverPhotoUrl?: string | null;
  vehicleBrand?: string | null;
  vehicleModel?: string | null;
  vehicleColor?: string | null;
  vehiclePlate?: string | null;
  identityConfirmed?: boolean | null;
}

/* ---------- Conversions ---------- */

const toUser = (u: UserDto): User => ({
  id: u.id,
  firstName: u.firstName,
  lastName: u.lastName,
  phone: u.phone,
  email: u.email,
  role: u.role,
  rating: u.rating,
  photoUrl: u.photoUrl,
  photoLocked: !!u.photoLocked,
  suspended: !!u.suspended,
});

const toTrip = (t: TripDto): Trip => ({
  id: t.id,
  from: t.departureCity,
  to: t.destinationCity,
  departureAt: t.departureTime,
  price: Number(t.price),
  seatsAvailable: t.availableSeats,
  status: t.status,
  description: t.description,
  autoAccept: t.autoAccept !== false,
  driver: { id: t.driverId, name: t.driverName, rating: t.driverRating, photoUrl: t.driverPhotoUrl },
  vehicle: { id: t.vehicleId, brand: t.vehicleBrand, model: t.vehicleModel, color: t.vehicleColor },
  startedAt: t.startedAt,
});

const toBooking = (b: BookingDto): Booking => ({
  id: b.id,
  tripId: b.tripId,
  from: b.departureCity,
  to: b.destinationCity,
  departureAt: b.departureTime,
  seats: b.seatsBooked,
  totalPrice: Number(b.totalPrice),
  status: b.status,
  bookedAt: b.bookedAt,
  driverId: b.driverId,
  driverName: b.driverName,
  driverPhone: b.driverPhone,
  reviewed: !!b.reviewed,
  tripStatus: b.tripStatus,
  driverPhotoUrl: b.driverPhotoUrl,
  vehicle: { brand: b.vehicleBrand, model: b.vehicleModel, color: b.vehicleColor, plate: b.vehiclePlate },
  identityConfirmed: b.identityConfirmed ?? null,
});

/* ---------- Routes ---------- */

export const api = {
  // Authentification — /api/auth
  login: async (phone: string, password: string) => {
    const r = await request<AuthResponseDto>('POST', '/auth/login', { phone, password });
    return r.token;
  },

  /** Renvoie le token si le backend en fournit un à l'inscription, sinon null. */
  register: async (input: RegisterInput) => {
    const r = await request<AuthResponseDto>('POST', '/auth/register', {
      ...input,
      email: input.email || null,
    });
    return r.token;
  },

  me: async () => toUser(await request<UserDto>('GET', '/users/me')),

  // Trajets — /api/trips
  /** Tous les trajets à venir sur cet itinéraire (l'écran trie par date / prix). */
  searchTrips: async (s: TripSearch) => {
    const q = new URLSearchParams({ departure: s.from, destination: s.to });
    const list = await request<TripDto[]>('GET', `/trips?${q.toString()}`);
    return list
      .map(toTrip)
      .filter((t) => t.seatsAvailable >= s.seats)
      .sort((a, b) => a.departureAt.localeCompare(b.departureAt));
  },

  getTrip: async (id: number) => toTrip(await request<TripDto>('GET', `/trips/${id}`)),

  myTrips: async () => (await request<TripDto[]>('GET', '/trips/me')).map(toTrip),

  publishTrip: async (t: NewTrip) =>
    toTrip(
      await request<TripDto>('POST', '/trips', {
        vehicleId: t.vehicleId,
        departureCity: t.from,
        destinationCity: t.to,
        departureTime: t.departureAt,
        price: t.price,
        availableSeats: t.seats,
        description: t.description ?? null,
        autoAccept: t.autoAccept,
      })
    ),

  updateTrip: async (id: number, u: TripUpdate) =>
    toTrip(
      await request<TripDto>('PUT', `/trips/${id}`, {
        departureTime: u.departureAt,
        price: u.price,
        description: u.description ?? null,
        autoAccept: u.autoAccept,
      })
    ),

  cancelTrip: async (id: number) => toTrip(await request<TripDto>('PATCH', `/trips/${id}/cancel`)),

  completeTrip: async (id: number) => toTrip(await request<TripDto>('PATCH', `/trips/${id}/complete`)),

  /** Démarrer le trajet au moment de partir : les passagers vérifient qui conduit */
  startTrip: async (id: number) => toTrip(await request<TripDto>('PATCH', `/trips/${id}/start`)),

  /** Réponse du passager : c'est bien (ou pas) la personne de la photo au volant */
  driverCheck: async (bookingId: number, confirmed: boolean, details?: string) =>
    toBooking(await request<BookingDto>('POST', `/bookings/${bookingId}/driver-check`, { confirmed, details })),

  /** Envoi de la photo de profil */
  uploadPhoto: async (base64: string) =>
    toUser(await request<UserDto>('POST', '/users/me/photo-base64', { image: base64 }, 60000)),

  // Réservations — /api/bookings
  bookTrip: async (tripId: number, seats: number) =>
    toBooking(await request<BookingDto>('POST', '/bookings', { tripId, seatsBooked: seats })),

  myBookings: async () => (await request<BookingDto[]>('GET', '/bookings/me')).map(toBooking),

  cancelBooking: async (bookingId: number) =>
    toBooking(await request<BookingDto>('DELETE', `/bookings/${bookingId}`)),

  acceptBooking: async (bookingId: number) =>
    toBooking(await request<BookingDto>('PATCH', `/bookings/${bookingId}/accept`)),

  rejectBooking: async (bookingId: number) =>
    toBooking(await request<BookingDto>('PATCH', `/bookings/${bookingId}/reject`)),

  /** Passagers d'un trajet (conducteur uniquement) */
  tripBookings: (tripId: number) => request<PassengerBooking[]>('GET', `/trips/${tripId}/bookings`),

  // Notifications — /api/notifications
  myNotifications: () => request<AppNotification[]>('GET', '/notifications/me'),

  unreadCount: async () => (await request<{ count: number }>('GET', '/notifications/unread-count')).count,

  markAllNotificationsRead: () => request<void>('PATCH', '/notifications/read-all'),

  /** Jeton push du téléphone (null = ne plus recevoir de notifications) */
  setPushToken: (token: string | null) => request<void>('PUT', '/users/me/push-token', { token }),

  // Avis — /api/reviews
  createReview: (r: { tripId: number; reviewedUserId: number; rating: number; comment?: string }) =>
    request<Review>('POST', '/reviews', { ...r, comment: r.comment || null }),

  userReviews: (userId: number) => request<Review[]>('GET', `/reviews/user/${userId}`),

  // Profil — /api/users/me
  updateProfile: async (p: { firstName: string; lastName: string; email?: string }) =>
    toUser(await request<UserDto>('PUT', '/users/me', { ...p, email: p.email || null })),

  // Renvoie un nouveau jeton : les autres téléphones sont déconnectés
  changePassword: (currentPassword: string, newPassword: string) =>
    request<{ message: string; token?: string }>('PUT', '/users/me/password', { currentPassword, newPassword }),

  deleteAccount: (password: string) => request<{ message: string }>('POST', '/users/me/delete', { password }),

  // Signaler / bloquer
  reportUser: (userId: number, r: { reason: ReportReason; details?: string; tripId?: number; alsoBlock?: boolean }) =>
    request<{ message: string }>('POST', `/users/${userId}/report`, r),
  blockUser: (userId: number) => request<void>('POST', `/users/${userId}/block`),
  unblockUser: (userId: number) => request<void>('DELETE', `/users/${userId}/block`),
  blockedUsers: () => request<BlockedUser[]>('GET', '/users/me/blocked'),

  // Mot de passe oublié — /api/auth
  forgotPassword: (phone: string) => request<{ message: string }>('POST', '/auth/forgot-password', { phone }),

  resetPassword: (phone: string, code: string, newPassword: string) =>
    request<{ message: string }>('POST', '/auth/reset-password', { phone, code, newPassword }),

  // Véhicules — /api/vehicles
  myVehicles: () => request<Vehicle[]>('GET', '/vehicles/me'),

  addVehicle: (v: NewVehicle) =>
    request<Vehicle>('POST', '/vehicles', { ...v, color: v.color || null }),
};
