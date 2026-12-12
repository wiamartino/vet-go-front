/** A medication prescribed during a visit; belongs to a medical record. */
export interface Medication {
  id?: number;
  medical_record_id: number;
  name: string;
  dosage: string;
  /** e.g. "twice daily" */
  frequency: string;
  /** e.g. "oral", "topical", "injection" */
  route?: string;
  start_date: string;
  end_date?: string | null;
  instructions?: string;
  cost?: number;
  created_at?: string;
  updated_at?: string;
}
