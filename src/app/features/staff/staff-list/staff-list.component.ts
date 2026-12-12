import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { StaffService } from '../../../core/services/staff.service';
import { AuthService } from '../../../core/services/auth.service';
import { NotificationService } from '../../../core/services/notification.service';
import { StaffAccount, USER_ROLES, UserRole } from '../../../models';
import { ERROR, INPUT, LABEL, PRIMARY_BUTTON, SECONDARY_BUTTON, TD, TD_ACTIONS, TD_FIRST, TH, TH_FIRST } from '../../../shared/form-styles';

const ROLE_BADGE: Record<UserRole, string> = {
  admin: 'bg-purple-100 text-purple-800',
  veterinarian: 'bg-green-100 text-green-800',
  receptionist: 'bg-blue-100 text-blue-800'
};

@Component({
  selector: 'app-staff-list',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule],
  template: `
    <div class="px-4 sm:px-6 lg:px-8 py-8">
      <div class="sm:flex sm:items-center">
        <div class="sm:flex-auto">
          <h1 class="text-2xl font-semibold text-gray-900">Staff accounts</h1>
          <p class="mt-2 text-sm text-gray-700">
            Everyone who can sign in. Admins manage accounts and can delete records; veterinarians write
            medical history; receptionists handle clients, pets and billing.
          </p>
        </div>
        <div class="mt-4 sm:mt-0">
          <button *ngIf="!showForm" (click)="openForm()" class="${PRIMARY_BUTTON}">Add staff member</button>
        </div>
      </div>

      <form *ngIf="showForm" [formGroup]="form" (ngSubmit)="create()" class="mt-6 bg-white shadow sm:rounded-md p-6 space-y-4">
        <div *ngIf="formError" class="rounded-md bg-red-50 p-3 text-sm text-red-800">{{ formError }}</div>
        <div class="grid grid-cols-6 gap-4">
          <div class="col-span-6 sm:col-span-3">
            <label for="name" class="${LABEL}">Name *</label>
            <input id="name" type="text" formControlName="name" class="${INPUT}" />
            <div *ngIf="isInvalid('name')" class="${ERROR}">Name is required (2 to 100 characters)</div>
          </div>
          <div class="col-span-6 sm:col-span-3">
            <label for="email" class="${LABEL}">Email *</label>
            <input id="email" type="email" formControlName="email" autocomplete="off" class="${INPUT}" />
            <div *ngIf="isInvalid('email')" class="${ERROR}">A valid email is required</div>
          </div>
          <div class="col-span-6 sm:col-span-3">
            <label for="password" class="${LABEL}">Initial password *</label>
            <input id="password" type="password" formControlName="password" autocomplete="new-password" class="${INPUT}" />
            <div *ngIf="isInvalid('password')" class="${ERROR}">At least 8 characters</div>
          </div>
          <div class="col-span-6 sm:col-span-3">
            <label for="role" class="${LABEL}">Role *</label>
            <select id="role" formControlName="role" class="${INPUT}">
              <option *ngFor="let r of roles" [value]="r.value">{{ r.label }}</option>
            </select>
          </div>
        </div>
        <div class="text-right space-x-2">
          <button type="button" (click)="showForm = false" class="${SECONDARY_BUTTON}">Cancel</button>
          <button type="submit" [disabled]="form.invalid || saving" class="${PRIMARY_BUTTON}">{{ saving ? 'Creating...' : 'Create account' }}</button>
        </div>
      </form>

      <div *ngIf="isLoading" class="flex justify-center py-12">
        <div class="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>

      <div *ngIf="!isLoading" class="mt-8 overflow-x-auto shadow ring-1 ring-black ring-opacity-5 md:rounded-lg">
        <table class="min-w-full divide-y divide-gray-300">
          <thead class="bg-gray-50">
            <tr>
              <th class="${TH_FIRST}">Name</th>
              <th class="${TH}">Email</th>
              <th class="${TH}">Role</th>
              <th class="${TH}">Last sign-in</th>
              <th class="relative py-3.5 pl-3 pr-4 sm:pr-6"><span class="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-200 bg-white">
            <tr *ngFor="let a of accounts" class="hover:bg-gray-50">
              <td class="${TD_FIRST}">
                {{ a.name }}
                <span *ngIf="a.id === myId" class="ml-1 text-xs font-normal text-gray-500">(you)</span>
              </td>
              <td class="${TD}">{{ a.email }}</td>
              <td class="${TD}">
                <select [ngModel]="a.role" (ngModelChange)="changeRole(a, $event)" [disabled]="busyId === a.id"
                  [attr.aria-label]="'Role of ' + a.name"
                  class="rounded-full border-0 py-0.5 pl-2 pr-7 text-xs font-semibold" [ngClass]="badge(a.role)">
                  <option *ngFor="let r of roles" [value]="r.value">{{ r.label }}</option>
                </select>
              </td>
              <td class="${TD}">{{ hasSignedIn(a) ? (a.last_login | date:'MMM d, y, h:mm a') : 'Never' }}</td>
              <td class="${TD_ACTIONS}">
                <button *ngIf="a.id !== myId" (click)="remove(a)" [disabled]="busyId === a.id" class="text-red-600 hover:text-red-900 disabled:opacity-50">Delete</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <p class="mt-3 text-xs text-gray-500">A role change applies when that person's session next refreshes or they sign in again.</p>
    </div>
  `
})
export class StaffListComponent implements OnInit {
  readonly roles = USER_ROLES;
  accounts: StaffAccount[] = [];
  myId?: number;
  isLoading = true;
  busyId: number | null = null;
  showForm = false;
  saving = false;
  formError = '';
  form: FormGroup;

  constructor(
    private fb: FormBuilder,
    private staffService: StaffService,
    private authService: AuthService,
    private notifications: NotificationService
  ) {
    this.form = this.fb.group({
      name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(8)]],
      role: ['receptionist' as UserRole, Validators.required]
    });
  }

  ngOnInit(): void {
    this.myId = this.authService.getCurrentUser()?.id;
    this.load();
  }

  load(): void {
    this.staffService.getAll().subscribe({
      next: accounts => {
        this.accounts = [...accounts].sort((a, b) => a.name.localeCompare(b.name));
        this.isLoading = false;
      },
      error: () => this.isLoading = false
    });
  }

  openForm(): void {
    this.form.reset({ name: '', email: '', password: '', role: 'receptionist' });
    this.formError = '';
    this.showForm = true;
  }

  isInvalid(name: string): boolean {
    const control = this.form.get(name);
    return !!control && control.invalid && control.touched;
  }

  create(): void {
    if (this.form.invalid) return;
    this.saving = true;
    this.formError = '';
    this.staffService.create(this.form.value).subscribe({
      next: account => {
        this.notifications.success(`${account.name} can now sign in as ${this.roleLabel(account.role).toLowerCase()}.`, 'Account created');
        this.showForm = false;
        this.saving = false;
        this.load();
      },
      error: error => {
        this.formError = error?.error?.message || 'Failed to create the account';
        this.saving = false;
      }
    });
  }

  changeRole(account: StaffAccount, role: UserRole): void {
    if (role === account.role) return;
    const previous = account.role;
    account.role = role; // optimistic; reverted below on failure
    this.busyId = account.id;
    this.staffService.changeRole(account.id, role).subscribe({
      next: updated => {
        Object.assign(account, updated);
        this.busyId = null;
      },
      error: () => {
        account.role = previous;
        this.accounts = [...this.accounts];
        this.busyId = null;
      }
    });
  }

  remove(account: StaffAccount): void {
    if (!confirm(`Delete the account of ${account.name} (${account.email})? They will no longer be able to sign in.`)) return;
    this.busyId = account.id;
    this.staffService.delete(account.id).subscribe({
      next: () => {
        this.accounts = this.accounts.filter(a => a.id !== account.id);
        this.busyId = null;
      },
      error: () => this.busyId = null
    });
  }

  hasSignedIn(a: StaffAccount): boolean {
    return !!a.last_login && !a.last_login.startsWith('0001-01-01');
  }

  badge(role: UserRole): string {
    return ROLE_BADGE[role];
  }

  roleLabel(role: UserRole): string {
    return USER_ROLES.find(r => r.value === role)?.label || role;
  }
}
