import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Allergy, AllergySeverity, ApiResponse } from '../../models';

/** Allergies live in client-service. */
@Injectable({
  providedIn: 'root'
})
export class AllergyService {
  private apiUrl = `${environment.apiUrl}/allergies`;
  private petsUrl = `${environment.apiUrl}/pets`;

  constructor(private http: HttpClient) {}

  getAllAllergies(): Observable<Allergy[]> {
    return this.http.get<ApiResponse<Allergy[]>>(this.apiUrl)
      .pipe(map(response => response.data || []));
  }

  getAllergyById(id: number): Observable<Allergy> {
    return this.http.get<ApiResponse<Allergy>>(`${this.apiUrl}/${id}`)
      .pipe(map(response => response.data!));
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
    return this.http.get<ApiResponse<Allergy[]>>(`${this.apiUrl}/severity?severity=${severity}`)
      .pipe(map(response => response.data || []));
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

  /** Mark an allergy as no longer active (kept in the history). */
  deactivateAllergy(id: number): Observable<Allergy> {
    return this.http.patch<ApiResponse<Allergy>>(`${this.apiUrl}/${id}/deactivate`, {})
      .pipe(map(response => response.data!));
  }

  reactivateAllergy(id: number): Observable<Allergy> {
    return this.http.patch<ApiResponse<Allergy>>(`${this.apiUrl}/${id}/reactivate`, {})
      .pipe(map(response => response.data!));
  }

  deleteAllergy(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
