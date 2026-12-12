import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, UrlTree, provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { Action, Resource, can } from './permissions';
import { permissionGuard } from '../guards/permission.guard';
import { AuthService } from '../services/auth.service';
import { UserRole } from '../../models';

describe('permissions (mirror of the backend role checks)', () => {
  // [role, action, resource, allowed], from services/<service>/routes/routes.go
  const cases: [UserRole, Action, Resource, boolean][] = [
    ['receptionist', 'write', 'clients', true],
    ['receptionist', 'write', 'pets', true],
    ['receptionist', 'write', 'invoices', true],
    ['receptionist', 'write', 'appointments', true],
    ['receptionist', 'write', 'allergies', true],
    ['receptionist', 'write', 'medical-records', false],
    ['receptionist', 'write', 'vaccinations', false],
    ['receptionist', 'write', 'surgeries', false],
    ['receptionist', 'write', 'veterinarians', false],
    ['receptionist', 'write', 'staff', false],
    ['veterinarian', 'write', 'medical-records', true],
    ['veterinarian', 'write', 'treatments', true],
    ['veterinarian', 'write', 'medications', true],
    ['veterinarian', 'write', 'vaccinations', true],
    ['veterinarian', 'write', 'surgeries', true],
    ['veterinarian', 'write', 'appointments', true],
    ['veterinarian', 'write', 'allergies', true],
    ['veterinarian', 'write', 'clients', false],
    ['veterinarian', 'write', 'pets', false],
    ['veterinarian', 'write', 'invoices', false],
    ['veterinarian', 'write', 'veterinarians', false],
    ['admin', 'write', 'clients', true],
    ['admin', 'write', 'surgeries', true],
    ['admin', 'write', 'veterinarians', true],
    ['admin', 'write', 'staff', true],
    ['admin', 'delete', 'clients', true],
    ['admin', 'delete', 'surgeries', true],
    ['veterinarian', 'delete', 'medical-records', false],
    ['receptionist', 'delete', 'clients', false],
    ['receptionist', 'delete', 'allergies', false]
  ];

  for (const [role, action, resource, allowed] of cases) {
    it(`${role} ${allowed ? 'may' : 'may not'} ${action} ${resource}`, () => {
      expect(can(role, action, resource)).toBe(allowed);
    });
  }

  it('allows nothing without a role', () => {
    expect(can(undefined, 'write', 'appointments')).toBeFalse();
    expect(can(null, 'delete', 'clients')).toBeFalse();
  });
});

describe('permissionGuard', () => {
  let auth: AuthService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()]
    });
    auth = TestBed.inject(AuthService);
  });

  function run(role: UserRole, resource: Resource = 'medical-records', section = 'medical-records', path = 'new'): boolean | UrlTree {
    spyOn(auth, 'getCurrentUser').and.returnValue({ email: 'a@b.c', name: 'A', role });
    const route = {
      data: { permission: ['write', resource] },
      routeConfig: { path },
      pathFromRoot: [{ url: [] }, { url: [{ path: section }] }, { url: path ? [{ path }] : [] }]
    } as unknown as ActivatedRouteSnapshot;
    return TestBed.runInInjectionContext(() => permissionGuard(route));
  }

  it('lets a veterinarian open the new medical record form', () => {
    expect(run('veterinarian')).toBeTrue();
  });

  it('sends a receptionist back to the medical records list', () => {
    const result = run('receptionist');
    expect(result instanceof UrlTree).toBeTrue();
    expect(TestBed.inject(Router).serializeUrl(result as UrlTree)).toBe('/medical-records');
  });

  it('sends a non-admin from /staff to the dashboard, not back to /staff', () => {
    const result = run('veterinarian', 'staff', 'staff', '');
    expect(TestBed.inject(Router).serializeUrl(result as UrlTree)).toBe('/dashboard');
  });
});
