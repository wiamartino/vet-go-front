// client-service domain.Allergy
export type AllergySeverity = 'mild' | 'moderate' | 'severe' | 'fatal';
export type AllergyType = 'food' | 'medication' | 'environment' | 'insect' | 'other';

export interface Allergy {
  allergy_id?: number;
  pet_id: number;
  allergen: string;
  allergy_type: AllergyType;
  severity: AllergySeverity;
  reaction: string;
  /** RFC3339 (see core/utils/date.util). */
  diagnosed_date?: string;
  diagnosed_by?: number;
  notes?: string;
  /** Not defaulted by the backend: send true for new allergies. */
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
}
