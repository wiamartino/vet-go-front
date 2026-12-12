/** Clinic staff roles (auth-service). Every account has exactly one. */
export type UserRole = 'admin' | 'veterinarian' | 'receptionist';

export const USER_ROLES: { value: UserRole; label: string }[] = [
  { value: 'admin', label: 'Admin' },
  { value: 'veterinarian', label: 'Veterinarian' },
  { value: 'receptionist', label: 'Receptionist' }
];

export interface LoginRequest {
  email: string;
  password: string;
}

/** `data` of POST /auth/login (auth-service AuthController.Login). */
export interface LoginData {
  token: string;
  user_id: number;
  email: string;
  name: string;
  role: UserRole;
  created_at?: string;
}

/** `data` of POST /auth/refresh: a new token carrying the account's current role. */
export interface RefreshData {
  token: string;
  role: UserRole;
}

/** Response envelope of the auth endpoints. */
export interface AuthResponse<T = LoginData> {
  status: 'success' | 'error';
  data: T;
  message?: string;
}

/** Claims in the JWT issued by the auth service (services/shared/jwt). */
export interface JwtClaims {
  user_id: number;
  email: string;
  role: UserRole;
  exp: number;
  iat?: number;
  iss?: string;
}

/** The signed-in staff member. */
export interface User {
  id?: number;
  email: string;
  name: string;
  role?: UserRole;
  created_at?: string;
}

/** A staff account, as listed at /users (admin only). */
export interface StaffAccount {
  id: number;
  email: string;
  name: string;
  role: UserRole;
  created_at?: string;
  updated_at?: string;
  last_login?: string;
}

/** Body of POST /users. */
export interface NewStaffAccount {
  name: string;
  email: string;
  /** At least 8 characters. */
  password: string;
  role: UserRole;
}
