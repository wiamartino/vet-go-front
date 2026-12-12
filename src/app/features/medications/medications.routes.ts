import { Routes } from '@angular/router';
import { permissionGuard } from '../../core/guards/permission.guard';

export const MEDICATIONS_ROUTES: Routes = [
  { 
    path: '', 
    loadComponent: () => import('./medication-list/medication-list.component').then(m => m.MedicationListComponent)
  },
  { 
    path: 'new', canActivate: [permissionGuard], data: { permission: ['write', 'medications'] },
    loadComponent: () => import('./medication-form/medication-form.component').then(m => m.MedicationFormComponent)
  },
  {
    path: ':id/edit', canActivate: [permissionGuard], data: { permission: ['write', 'medications'] },
    loadComponent: () => import('./medication-form/medication-form.component').then(m => m.MedicationFormComponent)
  }
];
