import { Routes } from '@angular/router';
import { permissionGuard } from '../../core/guards/permission.guard';

export const INVOICES_ROUTES: Routes = [
  { 
    path: '', 
    loadComponent: () => import('./invoice-list/invoice-list.component').then(m => m.InvoiceListComponent)
  },
  { 
    path: 'new', canActivate: [permissionGuard], data: { permission: ['write', 'invoices'] },
    loadComponent: () => import('./invoice-form/invoice-form.component').then(m => m.InvoiceFormComponent)
  },
  { 
    path: ':id/edit', canActivate: [permissionGuard], data: { permission: ['write', 'invoices'] },
    loadComponent: () => import('./invoice-form/invoice-form.component').then(m => m.InvoiceFormComponent)
  }
];
