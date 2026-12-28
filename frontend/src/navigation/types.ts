import type { NavigatorScreenParams } from '@react-navigation/native';
import type { TripSearch } from '../types';

export type AuthStackParamList = {
  Login: undefined;
  Register: undefined;
  ForgotPassword: { phone?: string } | undefined;
};

export type TabParamList = {
  Search: undefined;
  Publish: undefined;
  Bookings: undefined;
  Profile: undefined;
};

export type AppStackParamList = {
  Tabs: NavigatorScreenParams<TabParamList>;
  Results: { search: TripSearch };
  TripDetail: { tripId: number; seats?: number };
  Vehicles: undefined;
  MyTrips: undefined;
  Notifications: undefined;
  EditTrip: { tripId: number };
  Review: { tripId: number; reviewedUserId: number; name: string; subtitle: string };
  MyReviews: undefined;
  EditProfile: undefined;
  Report: { userId: number; name: string; tripId?: number };
  BlockedUsers: undefined;
  DeleteAccount: undefined;
};
