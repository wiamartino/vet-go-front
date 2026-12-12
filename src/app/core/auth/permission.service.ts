import { Injectable } from '@angular/core';
import { AuthService } from '../services/auth.service';
import { Action, Resource, can } from './permissions';

/** The signed-in staff member's permissions, for templates. */
@Injectable({
  providedIn: 'root'
})
export class PermissionService {
  constructor(private authService: AuthService) {}

  can(action: Action, resource: Resource): boolean {
    return can(this.authService.getCurrentUser()?.role, action, resource);
  }

  canWrite(resource: Resource): boolean {
    return this.can('write', resource);
  }

  canDelete(resource: Resource): boolean {
    return this.can('delete', resource);
  }
}
