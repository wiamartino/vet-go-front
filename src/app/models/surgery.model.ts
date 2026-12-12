export type SurgeryStatus = 'scheduled' | 'in_progress' | 'completed' | 'cancelled';
export type SurgeryType = 'spay_neuter' | 'dental' | 'orthopedic' | 'soft_tissue' | 'emergency' | 'other';

export const SURGERY_TYPES: { value: SurgeryType; label: string }[] = [
  { value: 'spay_neuter', label: 'Spay / neuter' },
  { value: 'dental', label: 'Dental' },
  { value: 'orthopedic', label: 'Orthopedic' },
  { value: 'soft_tissue', label: 'Soft tissue' },
  { value: 'emergency', label: 'Emergency' },
  { value: 'other', label: 'Other' }
];

/**
 * Created as "scheduled". The status and actual_date only change through the
 * start, complete and cancel actions; an update keeps them.
 */
export interface Surgery {
  id?: number;
  pet_id: number;
  veterinarian_id: number;
  medical_record_id?: number | null;
  name: string;
  type?: SurgeryType;
  status?: SurgeryStatus;
  description?: string;
  surgery_date: string;
  actual_date?: string | null;
  /** In minutes. */
  duration?: number;
  surgeon?: string;
  anesthesia?: string;
  pre_op_notes?: string;
  complications?: string;
  post_op_care?: string;
  follow_up_required?: boolean;
  follow_up_date?: string | null;
  cost?: number;
  created_at?: string;
  updated_at?: string;
}
