import { Routes } from '@angular/router';
import { permissionGuard } from '../../core/guards/permission.guard';

export const PETS_ROUTES: Routes = [
  { 
    path: '', 
    loadComponent: () => import('./pet-list/pet-list.component').then(m => m.PetListComponent)
  },
  { 
    path: 'new', canActivate: [permissionGuard], data: { permission: ['write', 'pets'] },
    loadComponent: () => import('./pet-form/pet-form.component').then(m => m.PetFormComponent)
  },
  { 
    path: ':id', 
    loadComponent: () => import('./pet-detail/pet-detail.component').then(m => m.PetDetailComponent)
  },
  { 
    path: ':id/edit', canActivate: [permissionGuard], data: { permission: ['write', 'pets'] },
    loadComponent: () => import('./pet-form/pet-form.component').then(m => m.PetFormComponent)
  }
];
