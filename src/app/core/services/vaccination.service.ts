import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Vaccination, ApiResponse } from '../../models';

@Injectable({
  providedIn: 'root'
})
export class VaccinationService {
  private apiUrl = `${environment.apiUrl}/vaccinations`;

  constructor(private http: HttpClient) {}

  getAllVaccinations(): Observable<Vaccination[]> {
    return this.http.get<ApiResponse<Vaccination[]>>(this.apiUrl)
      .pipe(map(response => response.data || []));
  }

  getVaccinationById(id: number): Observable<Vaccination> {
    return this.http.get<ApiResponse<Vaccination>>(`${this.apiUrl}/${id}`)
      .pipe(map(response => response.data!));
  }

  getVaccinationsByPetId(petId: number): Observable<Vaccination[]> {
    return this.http.get<ApiResponse<Vaccination[]>>(`${environment.apiUrl}/pets/${petId}/vaccinations`)
      .pipe(map(response => response.data || []));
  }

  /** Scheduled vaccinations whose next due date is within `days` (overdue ones included). */
  getDueVaccinations(days = 30): Observable<Vaccination[]> {
    return this.http.get<ApiResponse<Vaccination[]>>(`${this.apiUrl}/due?days=${days}`)
      .pipe(map(response => response.data || []));
  }

  /** Scheduled vaccinations whose next due date has passed. */
  getOverdueVaccinations(): Observable<Vaccination[]> {
    return this.http.get<ApiResponse<Vaccination[]>>(`${this.apiUrl}/overdue`)
      .pipe(map(response => response.data || []));
  }

  createVaccination(vaccination: Vaccination): Observable<Vaccination> {
    return this.http.post<ApiResponse<Vaccination>>(this.apiUrl, vaccination)
      .pipe(map(response => response.data!));
  }

  updateVaccination(id: number, vaccination: Vaccination): Observable<Vaccination> {
    return this.http.put<ApiResponse<Vaccination>>(`${this.apiUrl}/${id}`, vaccination)
      .pipe(map(response => response.data!));
  }

  /** Marks a scheduled vaccination as given now, by the given veterinarian. */
  completeVaccination(id: number, veterinarianId: number, sideEffects = ''): Observable<Vaccination> {
    return this.http.patch<ApiResponse<Vaccination>>(`${this.apiUrl}/${id}/complete`, {
      veterinarian_id: veterinarianId,
      side_effects: sideEffects
    }).pipe(map(response => response.data!));
  }

  cancelVaccination(id: number): Observable<Vaccination> {
    return this.http.patch<ApiResponse<Vaccination>>(`${this.apiUrl}/${id}/cancel`, {})
      .pipe(map(response => response.data!));
  }

  deleteVaccination(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
