import { Routes } from '@angular/router';
import { permissionGuard } from '../../core/guards/permission.guard';

export const TREATMENTS_ROUTES: Routes = [
  { 
    path: '', 
    loadComponent: () => import('./treatment-list/treatment-list.component').then(m => m.TreatmentListComponent)
  },
  { 
    path: 'new', canActivate: [permissionGuard], data: { permission: ['write', 'treatments'] },
    loadComponent: () => import('./treatment-form/treatment-form.component').then(m => m.TreatmentFormComponent)
  },
  { 
    path: ':id/edit', canActivate: [permissionGuard], data: { permission: ['write', 'treatments'] },
    loadComponent: () => import('./treatment-form/treatment-form.component').then(m => m.TreatmentFormComponent)
  }
];
