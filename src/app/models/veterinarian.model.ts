// appointment-service domain.Veterinarian
export interface Veterinarian {
  id?: number;
  name: string;
  email: string;
  phone?: string;
  specialty?: string;
  license_number: string;
  /** Not defaulted by the backend: send true for new veterinarians. */
  is_active: boolean;
  years_experience?: number;
  created_at?: string;
  updated_at?: string;
}
