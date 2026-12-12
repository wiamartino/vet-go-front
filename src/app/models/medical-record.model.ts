// medical-service domain.MedicalRecord
export interface MedicalRecord {
  id?: number;
  pet_id: number;
  appointment_id?: number;
  /** Visit date, RFC3339 (see core/utils/date.util). */
  date: string;
  /** Reason for the visit; required. */
  chief_complaint: string;
  diagnosis?: string;
  notes?: string;
  /** kg */
  weight?: number;
  /** °C */
  temperature?: number;
  /** beats per minute */
  heart_rate?: number;
  /** breaths per minute */
  respiratory_rate?: number;
  created_at?: string;
  updated_at?: string;
}
