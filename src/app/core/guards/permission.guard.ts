import { inject } from '@angular/core';
import { ActivatedRouteSnapshot, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { NotificationService } from '../services/notification.service';
import { Action, Resource, can } from '../auth/permissions';

/**
 * Route guard for pages that need a permission, such as create and edit
 * forms: `canActivate: [permissionGuard], data: { permission: ['write', 'clients'] }`.
 * Without it, the user would only find out on save, from a 403.
 */
export const permissionGuard = (route: ActivatedRouteSnapshot) => {
  const [action, resource] = route.data['permission'] as [Action, Resource];
  const role = inject(AuthService).getCurrentUser()?.role;
  if (can(role, action, resource)) return true;

  inject(NotificationService).error('Your role is not allowed to open this page.', 'Access Denied');
  // Back to the section's list (e.g. /clients/new -> /clients), or to the
  // dashboard when the section's own page is the one refused (e.g. /staff).
  const section = route.pathFromRoot.map(r => r.url.map(s => s.path).join('/')).filter(Boolean)[0];
  const isSectionRoot = route.routeConfig?.path === '';
  return inject(Router).parseUrl(section && !isSectionRoot ? `/${section}` : '/dashboard');
};
