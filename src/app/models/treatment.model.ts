/** A treatment given during a visit; belongs to a medical record. */
export interface Treatment {
  id?: number;
  medical_record_id: number;
  name: string;
  description?: string;
  cost?: number;
  date: string;
  /** In days. */
  duration?: number;
  notes?: string;
  created_at?: string;
  updated_at?: string;
}
