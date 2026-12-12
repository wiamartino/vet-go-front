import { Routes } from '@angular/router';
import { permissionGuard } from '../../core/guards/permission.guard';

export const VACCINATIONS_ROUTES: Routes = [
  { 
    path: '', 
    loadComponent: () => import('./vaccination-list/vaccination-list.component').then(m => m.VaccinationListComponent)
  },
  { 
    path: 'new', canActivate: [permissionGuard], data: { permission: ['write', 'vaccinations'] },
    loadComponent: () => import('./vaccination-form/vaccination-form.component').then(m => m.VaccinationFormComponent)
  },
  {
    path: ':id/edit', canActivate: [permissionGuard], data: { permission: ['write', 'vaccinations'] },
    loadComponent: () => import('./vaccination-form/vaccination-form.component').then(m => m.VaccinationFormComponent)
  }
];
