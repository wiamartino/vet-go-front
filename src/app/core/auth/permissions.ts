import { UserRole } from '../../models';

/**
 * What each staff role may do. Mirrors the role checks of vet-go-microservices
 * (services/<service>/routes/routes.go); the backend is the authority and
 * answers 403 otherwise. Every role can read everything.
 *
 * - clients, pets, invoices (and payments): written by admins and receptionists
 * - medical records, treatments, medications, vaccinations, surgeries:
 *   written by admins and veterinarians
 * - allergies, appointments: written by any staff role
 * - veterinarian profiles, staff accounts and every delete: admins only
 */
export type Resource =
  | 'clients' | 'pets' | 'invoices'
  | 'medical-records' | 'treatments' | 'medications' | 'vaccinations' | 'surgeries'
  | 'allergies' | 'appointments'
  | 'veterinarians' | 'staff';

export type Action = 'write' | 'delete';

const ADMIN: UserRole[] = ['admin'];
const FRONT_DESK: UserRole[] = ['admin', 'receptionist'];
const CLINICAL: UserRole[] = ['admin', 'veterinarian'];
const ALL_STAFF: UserRole[] = ['admin', 'veterinarian', 'receptionist'];

const WRITERS: Record<Resource, UserRole[]> = {
  clients: FRONT_DESK,
  pets: FRONT_DESK,
  invoices: FRONT_DESK,
  'medical-records': CLINICAL,
  treatments: CLINICAL,
  medications: CLINICAL,
  vaccinations: CLINICAL,
  surgeries: CLINICAL,
  allergies: ALL_STAFF,
  appointments: ALL_STAFF,
  veterinarians: ADMIN,
  staff: ADMIN
};

/** Whether `role` may create/edit (write) or delete `resource`. */
export function can(role: UserRole | null | undefined, action: Action, resource: Resource): boolean {
  if (!role) return false;
  if (action === 'delete') return role === 'admin';
  return WRITERS[resource].includes(role);
}
