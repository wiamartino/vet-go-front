import { Veterinarian } from './veterinarian.model';

// appointment-service domain.Appointment
export type AppointmentStatus = 'scheduled' | 'confirmed' | 'in_progress' | 'completed' | 'cancelled' | 'no_show';

export const APPOINTMENT_STATUSES: AppointmentStatus[] =
  ['scheduled', 'confirmed', 'in_progress', 'completed', 'cancelled', 'no_show'];

export interface Appointment {
  id?: number;
  pet_id: number;
  /** Required by the backend; must be the pet's owner. */
  client_id: number;
  veterinarian_id: number;
  /** RFC3339 timestamp; must be in the future when creating. */
  appointment_date: string;
  /** Minutes, 15-480 (backend default 30). */
  duration?: number;
  status?: AppointmentStatus;
  /** At least 5 characters. */
  reason: string;
  notes?: string;
  created_at?: string;
  updated_at?: string;
  veterinarian?: Veterinarian;
}
