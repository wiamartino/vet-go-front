export type VaccinationStatus = 'scheduled' | 'completed' | 'cancelled';

/**
 * Created as "scheduled". The status, date_administered and side_effects only
 * change through the complete and cancel actions; an update keeps them.
 */
export interface Vaccination {
  id?: number;
  pet_id: number;
  medical_record_id?: number | null;
  veterinarian_id?: number | null;
  vaccine_name: string;
  manufacturer?: string;
  lot_number?: string;
  date_scheduled?: string | null;
  date_administered?: string | null;
  next_due_date?: string | null;
  administered_by?: string;
  status?: VaccinationStatus;
  side_effects?: string;
  notes?: string;
  cost?: number;
  created_at?: string;
  updated_at?: string;
}
