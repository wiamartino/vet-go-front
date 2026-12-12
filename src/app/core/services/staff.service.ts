import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse, NewStaffAccount, StaffAccount, UserRole } from '../../models';

/**
 * Staff accounts (auth-service, admin only). There is no public sign-up:
 * an admin creates every account. The backend refuses to delete or demote
 * the last admin, and an admin can't delete their own account.
 */
@Injectable({
  providedIn: 'root'
})
export class StaffService {
  private apiUrl = `${environment.apiUrl}/users`;

  constructor(private http: HttpClient) {}

  getAll(): Observable<StaffAccount[]> {
    return this.http.get<ApiResponse<StaffAccount[]>>(this.apiUrl)
      .pipe(map(response => response.data || []));
  }

  create(account: NewStaffAccount): Observable<StaffAccount> {
    return this.http.post<ApiResponse<StaffAccount>>(this.apiUrl, account)
      .pipe(map(response => response.data!));
  }

  /** Takes effect for that person from their next token refresh or login. */
  changeRole(id: number, role: UserRole): Observable<StaffAccount> {
    return this.http.patch<ApiResponse<StaffAccount>>(`${this.apiUrl}/${id}/role`, { role })
      .pipe(map(response => response.data!));
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
