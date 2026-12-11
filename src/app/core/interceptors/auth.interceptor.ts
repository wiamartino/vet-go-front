import { HttpInterceptorFn, HttpErrorResponse, HttpRequest, HttpHandlerFn, HttpEvent } from '@angular/common/http';
import { inject } from '@angular/core';
import { Observable, catchError, switchMap, throwError, BehaviorSubject, filter, take } from 'rxjs';
import { AuthService } from '../services/auth.service';

// Queue for requests waiting for token refresh.
// null = refresh in progress, string = new token, false = refresh failed.
let isRefreshing = false;
const refreshTokenSubject = new BehaviorSubject<string | false | null>(null);

/**
 * Auth Interceptor
 * Adds JWT token to requests and handles token refresh on 401 errors
 */
export const authInterceptor: HttpInterceptorFn = (req, next): Observable<HttpEvent<unknown>> => {
  const authService = inject(AuthService);
  
  // Skip auth header for auth endpoints
  if (req.url.includes('/auth/login') || 
      req.url.includes('/auth/register') || 
      req.url.includes('/auth/refresh')) {
    return next(req);
  }

  // Add auth token to request
  const token = authService.getToken();
  if (token) {
    req = addToken(req, token);
  }
  
  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      // Handle 401 Unauthorized - try to refresh token
      if (error.status === 401) {
        return handle401Error(req, next, authService, error);
      }
      
      // Let error interceptor handle other errors
      return throwError(() => error);
    })
  );
};

/**
 * Add authorization token to request
 */
function addToken(request: HttpRequest<unknown>, token: string) {
  return request.clone({
    setHeaders: {
      Authorization: `Bearer ${token}`
    }
  });
}

/**
 * Handle 401 Unauthorized error by refreshing token
 */
function handle401Error(
  request: HttpRequest<unknown>,
  next: HttpHandlerFn,
  authService: AuthService,
  originalError: HttpErrorResponse
): Observable<HttpEvent<unknown>> {
  if (!isRefreshing) {
    isRefreshing = true;
    refreshTokenSubject.next(null);

    return authService.refreshToken().pipe(
      catchError(() => {
        // Refresh failed: release waiting requests and rethrow the original
        // 401 so the error interceptor logs the user out (once).
        isRefreshing = false;
        refreshTokenSubject.next(false);
        return throwError(() => originalError);
      }),
      switchMap((response) => {
        isRefreshing = false;
        const newToken = response.data?.token;

        if (newToken) {
          refreshTokenSubject.next(newToken);
          // Retry original request with new token
          return next(addToken(request, newToken));
        }

        refreshTokenSubject.next(false);
        return throwError(() => originalError);
      })
    );
  } else {
    // Wait for token refresh to complete, then retry request
    return refreshTokenSubject.pipe(
      filter(token => token !== null),
      take(1),
      switchMap(token =>
        token ? next(addToken(request, token)) : throwError(() => originalError)
      )
    );
  }
}
