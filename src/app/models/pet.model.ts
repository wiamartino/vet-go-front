// client-service domain.Pet
export interface Pet {
  pet_id?: number;
  name: string;
  species: string;
  breed: string;
  /** RFC3339 (see core/utils/date.util). */
  date_of_birth?: string;
  client_id: number;
  created_at?: string;
  updated_at?: string;
}
