import { Routes } from '@angular/router';
import { permissionGuard } from '../../core/guards/permission.guard';

export const ALLERGIES_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./allergy-list/allergy-list.component').then(m => m.AllergyListComponent)
  },
  {
    path: 'new', canActivate: [permissionGuard], data: { permission: ['write', 'allergies'] },
    loadComponent: () => import('./allergy-form/allergy-form.component').then(m => m.AllergyFormComponent)
  },
  {
    path: ':id/edit', canActivate: [permissionGuard], data: { permission: ['write', 'allergies'] },
    loadComponent: () => import('./allergy-form/allergy-form.component').then(m => m.AllergyFormComponent)
  }
];
