import { TestBed, fakeAsync, tick } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Router, provideRouter } from '@angular/router';
import { authInterceptor } from './auth.interceptor';
import { retryInterceptor } from './retry.interceptor';
import { errorInterceptor } from './error.interceptor';
import { AuthService } from '../services/auth.service';
import { NotificationService } from '../services/notification.service';
import { environment } from '../../../environments/environment';

/** Builds an unsigned JWT whose payload expires in `secondsFromNow`. */
function fakeJwt(secondsFromNow: number): string {
  const payload = btoa(JSON.stringify({
    user_id: 1, email: 'a@b.c', role: 'receptionist', exp: Math.floor(Date.now() / 1000) + secondsFromNow
  })).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_'); // base64url, like real JWTs
  return `x.${payload}.y`;
}

describe('HTTP interceptors (as configured in app.config)', () => {
  let http: HttpClient;
  let httpMock: HttpTestingController;
  let auth: AuthService;
  let notifications: NotificationService;
  const apiUrl = `${environment.apiUrl}/clients`;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([errorInterceptor, authInterceptor, retryInterceptor])),
        provideHttpClientTesting()
      ]
    });
    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
    auth = TestBed.inject(AuthService);
    notifications = TestBed.inject(NotificationService);
    spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  it('reports bad credentials on login instead of "session expired"', () => {
    const logout = spyOn(auth, 'logout').and.callThrough();
    const error = spyOn(notifications, 'error').and.callThrough();
    const warning = spyOn(notifications, 'warning').and.callThrough();

    auth.login({ email: 'a@b.c', password: 'wrong!' }).subscribe({ error: () => {} });
    httpMock.expectOne(`${environment.authUrl}/login`)
      .flush({ error: 'Invalid email or password' }, { status: 401, statusText: 'Unauthorized' });

    expect(logout).not.toHaveBeenCalled();
    expect(warning).not.toHaveBeenCalled();
    expect(error).toHaveBeenCalledOnceWith('Invalid email or password', 'Authentication Failed');
  });

  it('stores the token and user from the flat login response', () => {
    const token = fakeJwt(3600);
    auth.login({ email: 'a@b.c', password: 'secret12' }).subscribe();
    httpMock.expectOne(`${environment.authUrl}/login`).flush({
      status: 'success',
      data: { token, user_id: 7, email: 'a@b.c', name: 'Ann', role: 'receptionist', created_at: '2026-01-01T00:00:00Z' }
    });

    expect(auth.getToken()).toBe(token);
    expect(auth.getCurrentUser()).toEqual(jasmine.objectContaining({ id: 7, name: 'Ann', email: 'a@b.c' }));
    expect(JSON.parse(localStorage.getItem('auth_user')!).name).toBe('Ann');
  });

  it('updates the stored role when a refresh returns a changed role', () => {
    auth.login({ email: 'a@b.c', password: 'secret12' }).subscribe();
    httpMock.expectOne(`${environment.authUrl}/login`)
      .flush({ status: 'success', data: { token: fakeJwt(3600), user_id: 7, email: 'a@b.c', name: 'Ann', role: 'receptionist' } });

    auth.refreshToken().subscribe();
    httpMock.expectOne(`${environment.authUrl}/refresh`)
      .flush({ status: 'success', data: { token: fakeJwt(3600), role: 'admin' } });

    expect(auth.getCurrentUser()?.role).toBe('admin');
    expect(JSON.parse(localStorage.getItem('auth_user')!).role).toBe('admin');
  });

  it("shows the backend's message when a role is not allowed (403)", () => {
    localStorage.setItem('jwt_token', fakeJwt(3600));
    const error = spyOn(notifications, 'error').and.callThrough();
    const logout = spyOn(auth, 'logout').and.callThrough();

    http.delete(`${apiUrl}/1`).subscribe({ error: () => {} });
    httpMock.expectOne(`${apiUrl}/1`)
      .flush({ status: 'error', code: 'FORBIDDEN', message: 'Your role is not allowed to do this' }, { status: 403, statusText: 'Forbidden' });

    expect(error).toHaveBeenCalledOnceWith('Your role is not allowed to do this', 'Access Denied');
    expect(logout).not.toHaveBeenCalled();
  });

  it('refreshes the token on 401 and retries the request without logging out', () => {
    const oldToken = fakeJwt(60);
    localStorage.setItem('jwt_token', oldToken);
    const logout = spyOn(auth, 'logout').and.callThrough();
    const newToken = fakeJwt(3600);
    let result: unknown;

    http.get(apiUrl).subscribe(r => result = r);
    httpMock.expectOne(apiUrl).flush(null, { status: 401, statusText: 'Unauthorized' });
    const refresh = httpMock.expectOne(`${environment.authUrl}/refresh`);
    // The auth service refreshes the token sent in the Authorization header
    expect(refresh.request.headers.get('Authorization')).toBe(`Bearer ${oldToken}`);
    refresh.flush({ status: 'success', data: { token: newToken, role: 'receptionist' } });
    const retried = httpMock.expectOne(apiUrl);
    expect(retried.request.headers.get('Authorization')).toBe(`Bearer ${newToken}`);
    retried.flush({ status: 'success', data: [] });

    expect(result).toEqual({ status: 'success', data: [] });
    expect(logout).not.toHaveBeenCalled();
  });

  it('logs out once, with a single notification, when the refresh fails', () => {
    localStorage.setItem('jwt_token', fakeJwt(60));
    const logout = spyOn(auth, 'logout').and.callThrough();
    const warning = spyOn(notifications, 'warning').and.callThrough();

    http.get(apiUrl).subscribe({ error: () => {} });
    httpMock.expectOne(apiUrl).flush(null, { status: 401, statusText: 'Unauthorized' });
    httpMock.expectOne(`${environment.authUrl}/refresh`)
      .flush(null, { status: 401, statusText: 'Unauthorized' });

    expect(logout).toHaveBeenCalledTimes(1);
    expect(warning).toHaveBeenCalledOnceWith(jasmine.any(String), 'Session Expired');
  });

  it('shows one error notification after retries are exhausted, not one per attempt', fakeAsync(() => {
    const error = spyOn(notifications, 'error').and.callThrough();
    spyOn(console, 'log');
    spyOn(console, 'error');

    http.get(apiUrl).subscribe({ error: () => {} });
    for (let attempt = 0; attempt < 4; attempt++) {
      httpMock.expectOne(apiUrl).flush(null, { status: 500, statusText: 'Server Error' });
      tick(30000);
    }

    expect(error).toHaveBeenCalledTimes(1);
    tick(30000); // let auto-dismiss timers run
  }));
});
