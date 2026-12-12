import { Routes } from '@angular/router';
import { permissionGuard } from '../../core/guards/permission.guard';

export const SURGERIES_ROUTES: Routes = [
  { 
    path: '', 
    loadComponent: () => import('./surgery-list/surgery-list.component').then(m => m.SurgeryListComponent)
  },
  { 
    path: 'new', canActivate: [permissionGuard], data: { permission: ['write', 'surgeries'] },
    loadComponent: () => import('./surgery-form/surgery-form.component').then(m => m.SurgeryFormComponent)
  },
  {
    path: ':id/edit', canActivate: [permissionGuard], data: { permission: ['write', 'surgeries'] },
    loadComponent: () => import('./surgery-form/surgery-form.component').then(m => m.SurgeryFormComponent)
  }
];
