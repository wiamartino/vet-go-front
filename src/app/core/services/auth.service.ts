import { Injectable, Inject, NgZone, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, BehaviorSubject, tap, catchError, throwError, switchMap } from 'rxjs';
import { Router } from '@angular/router';
import { environment } from '../../../environments/environment';
import { AuthResponse, JwtClaims, LoginData, LoginRequest, RegisterRequest, User } from '../../models';

const TOKEN_KEY = 'jwt_token';
const USER_KEY = 'auth_user';

/**
 * Authentication against the vet-go auth-service (via the API gateway).
 *
 * - POST /auth/login    -> { token, user_id, email, name, role, created_at }
 * - POST /auth/register -> { message } (no token; we log in right after)
 * - POST /auth/refresh  -> { token }; takes the current, still-valid token in
 *   the Authorization header. There are no refresh tokens, so the session is
 *   refreshed shortly before the token expires.
 */
@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private authUrl = environment.authUrl;
  private currentUserSubject = new BehaviorSubject<User | null>(null);
  public currentUser$ = this.currentUserSubject.asObservable();
  private isBrowser: boolean;
  private refreshTokenTimeout?: any;
  private isRefreshing = false;

  /** setTimeout cannot handle delays above 2^31-1 ms (~24.8 days); larger values fire immediately. */
  private static readonly MAX_TIMEOUT_MS = 2_147_483_647;

  constructor(
    private http: HttpClient,
    private router: Router,
    private ngZone: NgZone,
    @Inject(PLATFORM_ID) platformId: Object
  ) {
    this.isBrowser = isPlatformBrowser(platformId);
    // Check if user is already logged in
    const token = this.getToken();
    if (token) {
      const user = this.getStoredUser() ?? this.getUserFromToken(token);
      if (user) {
        this.currentUserSubject.next(user);
      }
      // Start token refresh timer. Deferred so that an immediate refresh does not
      // make an HTTP request (whose interceptors inject AuthService) while this
      // constructor is still running, which would be a circular dependency.
      setTimeout(() => this.startTokenRefreshTimer());
    }
  }

  login(credentials: LoginRequest): Observable<AuthResponse<LoginData>> {
    return this.http.post<AuthResponse<LoginData>>(`${this.authUrl}/login`, credentials)
      .pipe(
        tap(response => {
          if (response.status === 'success' && response.data?.token) {
            this.setToken(response.data.token);
            this.setUser({
              id: response.data.user_id,
              email: response.data.email,
              name: response.data.name,
              role: response.data.role,
              created_at: response.data.created_at
            });
            this.startTokenRefreshTimer();
          }
        })
      );
  }

  /**
   * Create the account, then log in with the same credentials, because the
   * register endpoint does not return a token.
   */
  register(userData: RegisterRequest): Observable<AuthResponse<LoginData>> {
    return this.http.post<AuthResponse<{ message: string }>>(`${this.authUrl}/register`, userData)
      .pipe(
        switchMap(() => this.login({ email: userData.email, password: userData.password }))
      );
  }

  /**
   * Clear the session. Pass navigate = false when the caller handles the redirect itself.
   */
  logout(navigate = true): void {
    this.stopTokenRefreshTimer();
    if (this.isBrowser) {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
      localStorage.removeItem('refresh_token'); // left over from older versions
    }
    this.currentUserSubject.next(null);
    if (navigate) {
      this.router.navigate(['/login']);
    }
  }

  /**
   * Exchange the current (still valid) token for a new one.
   */
  refreshToken(): Observable<AuthResponse<{ token: string }>> {
    const token = this.getToken();
    if (!token) {
      return throwError(() => new Error('No token to refresh'));
    }

    this.isRefreshing = true;

    return this.http.post<AuthResponse<{ token: string }>>(`${this.authUrl}/refresh`, {}, {
      headers: new HttpHeaders({ Authorization: `Bearer ${token}` })
    }).pipe(
      tap(response => {
        if (response.status === 'success' && response.data?.token) {
          this.setToken(response.data.token);
          // Restart refresh timer with new token
          this.startTokenRefreshTimer();
        }
        this.isRefreshing = false;
      }),
      catchError(error => {
        this.isRefreshing = false;
        // Callers decide how to handle a failed refresh (the auth/error
        // interceptors or the refresh timer log the user out), so it only happens once
        return throwError(() => error);
      })
    );
  }

  getToken(): string | null {
    if (this.isBrowser) {
      return localStorage.getItem(TOKEN_KEY);
    }
    return null;
  }

  setToken(token: string): void {
    if (this.isBrowser) {
      localStorage.setItem(TOKEN_KEY, token);
    }
  }

  isAuthenticated(): boolean {
    const token = this.getToken();
    if (!token) return false;

    const payload = this.decodeToken(token);
    if (!payload?.exp) return false;
    return Math.floor(Date.now() / 1000) < payload.exp;
  }

  getCurrentUser(): User | null {
    return this.currentUserSubject.value;
  }

  /**
   * Check if token refresh is in progress
   */
  isRefreshingToken(): boolean {
    return this.isRefreshing;
  }

  private setUser(user: User): void {
    if (this.isBrowser) {
      localStorage.setItem(USER_KEY, JSON.stringify(user));
    }
    this.currentUserSubject.next(user);
  }

  private getStoredUser(): User | null {
    if (!this.isBrowser) return null;
    try {
      const raw = localStorage.getItem(USER_KEY);
      return raw ? JSON.parse(raw) as User : null;
    } catch {
      return null;
    }
  }

  /**
   * Decode the JWT payload. JWTs are base64url-encoded, which atob() does not
   * accept directly.
   */
  private decodeToken(token: string): JwtClaims | null {
    try {
      const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
      const padded = base64 + '='.repeat((4 - base64.length % 4) % 4);
      return JSON.parse(atob(padded));
    } catch {
      return null;
    }
  }

  /**
   * Fallback user info from the token claims (the token has no name).
   */
  private getUserFromToken(token: string): User | null {
    const claims = this.decodeToken(token);
    if (!claims?.email) return null;
    return { id: claims.user_id, email: claims.email, name: claims.email, role: claims.role };
  }


  /**
   * Get token expiration time in milliseconds
   */
  private getTokenExpirationTime(token: string): number | null {
    try {
      const payload = this.decodeToken(token);
      if (payload && payload.exp) {
        return payload.exp * 1000; // Convert to milliseconds
      }
      return null;
    } catch (e) {
      return null;
    }
  }

  /**
   * Start automatic token refresh timer
   * Refreshes token 5 minutes before expiration
   */
  private startTokenRefreshTimer(): void {
    this.stopTokenRefreshTimer();

    const token = this.getToken();
    if (!token) return;

    const expirationTime = this.getTokenExpirationTime(token);
    if (!expirationTime) return;

    const now = Date.now();
    // The backend only refreshes still-valid tokens; an expired session is
    // handled by the auth guard (redirect to login).
    if (expirationTime <= now) return;

    const refreshTime = expirationTime - (5 * 60 * 1000); // 5 minutes before expiration
    const timeout = refreshTime - now;

    const refresh = () => this.ngZone.run(() => {
      this.refreshToken().subscribe({
        error: (error) => {
          console.error('Token refresh failed:', error);
          this.logout();
        }
      });
    });

    // Only set timer if there's time left
    if (timeout > 0) {
      // Run the long-lived timer outside Angular so it does not keep the app
      // from becoming stable (which hydration waits for).
      this.ngZone.runOutsideAngular(() => {
        this.refreshTokenTimeout = setTimeout(
          // If the expiry is beyond setTimeout's limit, wake up and re-check later
          () => timeout > AuthService.MAX_TIMEOUT_MS ? this.startTokenRefreshTimer() : refresh(),
          Math.min(timeout, AuthService.MAX_TIMEOUT_MS)
        );
      });
    } else {
      // Token is about to expire or already expired, try to refresh immediately
      refresh();
    }
  }

  /**
   * Stop token refresh timer
   */
  private stopTokenRefreshTimer(): void {
    if (this.refreshTokenTimeout) {
      clearTimeout(this.refreshTokenTimeout);
      this.refreshTokenTimeout = undefined;
    }
  }
}
