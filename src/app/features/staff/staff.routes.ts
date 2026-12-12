import { Routes } from '@angular/router';
import { permissionGuard } from '../../core/guards/permission.guard';

export const STAFF_ROUTES: Routes = [
  {
    path: '', canActivate: [permissionGuard], data: { permission: ['write', 'staff'] },
    loadComponent: () => import('./staff-list/staff-list.component').then(m => m.StaffListComponent)
  }
];
