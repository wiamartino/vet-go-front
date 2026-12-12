import { Routes } from '@angular/router';
import { permissionGuard } from '../../core/guards/permission.guard';
import { ClientListComponent } from './client-list/client-list.component';
import { ClientDetailComponent } from './client-detail/client-detail.component';
import { ClientFormComponent } from './client-form/client-form.component';

export const CLIENTS_ROUTES: Routes = [
  { path: '', component: ClientListComponent },
  { path: 'new', canActivate: [permissionGuard], data: { permission: ['write', 'clients'] }, component: ClientFormComponent },
  { path: ':id', component: ClientDetailComponent },
  { path: ':id/edit', canActivate: [permissionGuard], data: { permission: ['write', 'clients'] }, component: ClientFormComponent }
];
