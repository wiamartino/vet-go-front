import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, forkJoin, map, of, switchMap, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Allergy, AllergySeverity, ApiResponse, Pet } from '../../models';

/**
 * Allergies live in client-service. It has no "list all" or "get by id"
 * endpoint, only allergies per pet (GET /pets/:id/allergies), so those two
 * operations are built from the per-pet lists.
 */
@Injectable({
  providedIn: 'root'
})
export class AllergyService {
  private apiUrl = `${environment.apiUrl}/allergies`;
  private petsUrl = `${environment.apiUrl}/pets`;

  constructor(private http: HttpClient) {}

  /** All allergies: one request for the pets, then one per pet. */
  getAllAllergies(): Observable<Allergy[]> {
    return this.http.get<ApiResponse<Pet[]>>(this.petsUrl).pipe(
      map(response => response.data || []),
      switchMap(pets => pets.length
        ? forkJoin(pets.map(pet => this.getAllergiesByPetId(pet.pet_id!)))
        : of([] as Allergy[][])),
      map(lists => lists.flat())
    );
  }

  getAllergyById(id: number): Observable<Allergy> {
    return this.getAllAllergies().pipe(
      switchMap(allergies => {
        const allergy = allergies.find(a => a.allergy_id === id);
        return allergy ? of(allergy) : throwError(() => new Error('Allergy not found'));
      })
    );
  }

  getAllergiesByPetId(petId: number): Observable<Allergy[]> {
    return this.http.get<ApiResponse<Allergy[]>>(`${this.petsUrl}/${petId}/allergies`)
      .pipe(map(response => response.data || []));
  }

  getActiveAllergiesByPetId(petId: number): Observable<Allergy[]> {
    return this.http.get<ApiResponse<Allergy[]>>(`${this.petsUrl}/${petId}/allergies/active`)
      .pipe(map(response => response.data || []));
  }

  getAllergiesBySeverity(severity: AllergySeverity): Observable<Allergy[]> {
    return this.getAllAllergies().pipe(
      map(allergies => allergies.filter(a => a.severity === severity))
    );
  }

  createAllergy(allergy: Allergy): Observable<Allergy> {
    return this.http.post<ApiResponse<Allergy>>(this.apiUrl, allergy)
      .pipe(map(response => response.data!));
  }

  /** Full replace: send every field, including is_active. */
  updateAllergy(id: number, allergy: Allergy): Observable<Allergy> {
    return this.http.put<ApiResponse<Allergy>>(`${this.apiUrl}/${id}`, allergy)
      .pipe(map(response => response.data!));
  }

  deleteAllergy(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
