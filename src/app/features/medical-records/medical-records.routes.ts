import { Routes } from '@angular/router';
import { permissionGuard } from '../../core/guards/permission.guard';

export const MEDICAL_RECORDS_ROUTES: Routes = [
  { 
    path: '', 
    loadComponent: () => import('./medical-record-list/medical-record-list.component').then(m => m.MedicalRecordListComponent)
  },
  { 
    path: 'new', canActivate: [permissionGuard], data: { permission: ['write', 'medical-records'] },
    loadComponent: () => import('./medical-record-form/medical-record-form.component').then(m => m.MedicalRecordFormComponent)
  },
  {
    path: ':id/edit', canActivate: [permissionGuard], data: { permission: ['write', 'medical-records'] },
    loadComponent: () => import('./medical-record-form/medical-record-form.component').then(m => m.MedicalRecordFormComponent)
  }
];
