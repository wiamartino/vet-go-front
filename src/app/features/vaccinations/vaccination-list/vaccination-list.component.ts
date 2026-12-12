import { Component, OnInit, inject } from '@angular/core';
import { PermissionService } from '../../../core/auth/permission.service';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { forkJoin } from 'rxjs';
import { VaccinationService } from '../../../core/services/vaccination.service';
import { PetService } from '../../../core/services/pet.service';
import { VeterinarianService } from '../../../services/veterinarian.service';
import { apiDateToInput, formatApiDate } from '../../../core/utils/date.util';
import { Vaccination, VaccinationStatus, Veterinarian } from '../../../models';
import { INPUT, TD, TD_ACTIONS, TD_FIRST, TH, TH_FIRST } from '../../../shared/form-styles';

const STATUS_BADGE: Record<VaccinationStatus, string> = {
  scheduled: 'bg-blue-100 text-blue-800',
  completed: 'bg-green-100 text-green-800',
  cancelled: 'bg-gray-100 text-gray-600'
};

@Component({
  selector: 'app-vaccination-list',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  template: `
    <div class="px-4 sm:px-6 lg:px-8 py-8">
      <div class="sm:flex sm:items-center">
        <div class="sm:flex-auto">
          <h1 class="text-2xl font-semibold text-gray-900">Vaccinations</h1>
          <p class="mt-2 text-sm text-gray-700">Scheduled and given vaccinations, with due dates.</p>
        </div>
        <div class="mt-4 sm:mt-0">
          <a *ngIf="perm.canWrite('vaccinations')" routerLink="/vaccinations/new" class="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700">
            Schedule Vaccination
          </a>
        </div>
      </div>

      <div *ngIf="isLoading" class="flex justify-center py-12">
        <div class="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>

      <ng-container *ngIf="!isLoading">
        <div class="mt-6 space-y-3">
          <div *ngIf="overdueCount > 0" class="bg-red-50 border-l-4 border-red-400 p-4">
            <p class="text-sm text-red-700"><strong>{{ overdueCount }}</strong> overdue {{ overdueCount === 1 ? 'vaccination requires' : 'vaccinations require' }} attention</p>
          </div>
          <div *ngIf="dueSoonCount > 0" class="bg-yellow-50 border-l-4 border-yellow-400 p-4">
            <p class="text-sm text-yellow-700"><strong>{{ dueSoonCount }}</strong> {{ dueSoonCount === 1 ? 'vaccination' : 'vaccinations' }} due within 30 days</p>
          </div>
        </div>

        <div class="mt-6">
          <select [(ngModel)]="statusFilter" class="rounded-md border border-gray-300 bg-white py-2 px-3 text-sm">
            <option value="">All statuses</option>
            <option value="scheduled">Scheduled</option>
            <option value="completed">Given</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>

        <div class="mt-4 overflow-x-auto shadow ring-1 ring-black ring-opacity-5 md:rounded-lg">
          <table class="min-w-full divide-y divide-gray-300">
            <thead class="bg-gray-50">
              <tr>
                <th class="${TH_FIRST}">Pet</th>
                <th class="${TH}">Vaccine</th>
                <th class="${TH}">Status</th>
                <th class="${TH}">Scheduled</th>
                <th class="${TH}">Given</th>
                <th class="${TH}">Next due</th>
                <th class="relative py-3.5 pl-3 pr-4 sm:pr-6"><span class="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody class="divide-y divide-gray-200 bg-white">
              <ng-container *ngFor="let v of filtered">
                <tr class="hover:bg-gray-50">
                  <td class="${TD_FIRST}">{{ petName(v.pet_id) }}</td>
                  <td class="${TD}">{{ v.vaccine_name }}</td>
                  <td class="${TD}">
                    <span class="inline-flex rounded-full px-2 text-xs font-semibold leading-5" [ngClass]="badge(v.status)">{{ statusLabel(v.status) }}</span>
                  </td>
                  <td class="${TD}">{{ formatDate(v.date_scheduled) || '—' }}</td>
                  <td class="${TD}">{{ formatDate(v.date_administered) || '—' }}</td>
                  <td class="${TD}" [ngClass]="{ 'text-red-600 font-medium': isOverdue(v) }">{{ formatDate(v.next_due_date) || '—' }}</td>
                  <td class="${TD_ACTIONS}">
                    <button *ngIf="(v.status === 'scheduled') && perm.canWrite('vaccinations')" (click)="startCompleting(v)" class="text-green-700 hover:text-green-900">Mark given</button>
                    <a *ngIf="perm.canWrite('vaccinations')" [routerLink]="['/vaccinations', v.id, 'edit']" class="text-indigo-600 hover:text-indigo-900">Edit</a>
                    <button *ngIf="(v.status === 'scheduled') && perm.canWrite('vaccinations')" (click)="cancel(v)" [disabled]="busyId === v.id" class="text-gray-600 hover:text-gray-900 disabled:opacity-50">Cancel</button>
                    <button *ngIf="perm.canDelete('vaccinations')" (click)="remove(v)" [disabled]="busyId === v.id" class="text-red-600 hover:text-red-900 disabled:opacity-50">Delete</button>
                  </td>
                </tr>
                <tr *ngIf="completingId === v.id" class="bg-green-50">
                  <td colspan="7" class="px-4 py-4 sm:px-6">
                    <div class="flex flex-col gap-4 sm:flex-row sm:items-end">
                      <div class="sm:w-64">
                        <label for="complete-vet" class="block text-sm font-medium text-gray-700">Given by *</label>
                        <select id="complete-vet" [(ngModel)]="completeVetId" class="${INPUT}">
                          <option [ngValue]="null">Select a veterinarian</option>
                          <option *ngFor="let vet of veterinarians" [ngValue]="vet.id">{{ vet.name }}</option>
                        </select>
                      </div>
                      <div class="flex-1">
                        <label for="complete-side-effects" class="block text-sm font-medium text-gray-700">Side effects</label>
                        <input id="complete-side-effects" type="text" [(ngModel)]="completeSideEffects" placeholder="None observed" class="${INPUT}" />
                      </div>
                      <div class="space-x-2">
                        <button (click)="complete(v)" [disabled]="!completeVetId || busyId === v.id" class="inline-flex py-2 px-4 rounded-md text-sm font-medium text-white bg-green-600 hover:bg-green-700 disabled:opacity-50">Confirm</button>
                        <button (click)="completingId = null" class="inline-flex py-2 px-4 rounded-md border border-gray-300 text-sm font-medium text-gray-700 bg-white hover:bg-gray-50">Close</button>
                      </div>
                    </div>
                  </td>
                </tr>
              </ng-container>
              <tr *ngIf="filtered.length === 0">
                <td colspan="7" class="py-8 text-center text-sm text-gray-500">No vaccinations found</td>
              </tr>
            </tbody>
          </table>
        </div>
      </ng-container>
    </div>
  `
})
export class VaccinationListComponent implements OnInit {
  /** What the signed-in staff member's role may do; used by the template. */
  readonly perm = inject(PermissionService);
  vaccinations: Vaccination[] = [];
  veterinarians: Veterinarian[] = [];
  petMap = new Map<number, string>();
  statusFilter: VaccinationStatus | '' = '';
  isLoading = true;
  busyId: number | null = null;
  completingId: number | null = null;
  completeVetId: number | null = null;
  completeSideEffects = '';
  private readonly today = new Date().toISOString().substring(0, 10);

  constructor(
    private vaccinationService: VaccinationService,
    private petService: PetService,
    private veterinarianService: VeterinarianService
  ) {}

  ngOnInit(): void {
    forkJoin({
      vaccinations: this.vaccinationService.getAllVaccinations(),
      pets: this.petService.getAllPets(),
      veterinarians: this.veterinarianService.getAllVeterinarians()
    }).subscribe({
      next: ({ vaccinations, pets, veterinarians }) => {
        this.vaccinations = [...vaccinations].sort((a, b) => this.sortKey(b).localeCompare(this.sortKey(a)));
        this.veterinarians = veterinarians;
        pets.forEach(p => this.petMap.set(p.pet_id!, p.name));
        this.isLoading = false;
      },
      error: () => this.isLoading = false
    });
  }

  get filtered(): Vaccination[] {
    return this.statusFilter ? this.vaccinations.filter(v => v.status === this.statusFilter) : this.vaccinations;
  }

  /** Same rule as the backend: scheduled, with a next due date before now. */
  isOverdue(v: Vaccination): boolean {
    const due = apiDateToInput(v.next_due_date);
    return v.status === 'scheduled' && !!due && due < this.today;
  }

  get overdueCount(): number {
    return this.vaccinations.filter(v => this.isOverdue(v)).length;
  }

  get dueSoonCount(): number {
    const limit = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().substring(0, 10);
    return this.vaccinations.filter(v => {
      const due = apiDateToInput(v.next_due_date);
      return v.status === 'scheduled' && !!due && due >= this.today && due <= limit;
    }).length;
  }

  startCompleting(v: Vaccination): void {
    this.completingId = v.id!;
    this.completeVetId = v.veterinarian_id || null;
    this.completeSideEffects = '';
  }

  complete(v: Vaccination): void {
    if (!v.id || !this.completeVetId) return;
    this.busyId = v.id;
    this.vaccinationService.completeVaccination(v.id, this.completeVetId, this.completeSideEffects).subscribe({
      next: updated => {
        this.replace(updated);
        this.completingId = null;
        this.busyId = null;
      },
      error: () => this.busyId = null
    });
  }

  cancel(v: Vaccination): void {
    if (!v.id || !confirm(`Cancel the ${v.vaccine_name} vaccination for ${this.petName(v.pet_id)}?`)) return;
    this.busyId = v.id;
    this.vaccinationService.cancelVaccination(v.id).subscribe({
      next: updated => { this.replace(updated); this.busyId = null; },
      error: () => this.busyId = null
    });
  }

  remove(v: Vaccination): void {
    if (!v.id || !confirm(`Delete the ${v.vaccine_name} vaccination for ${this.petName(v.pet_id)}? This cannot be undone.`)) return;
    this.busyId = v.id;
    this.vaccinationService.deleteVaccination(v.id).subscribe({
      next: () => {
        this.vaccinations = this.vaccinations.filter(x => x.id !== v.id);
        this.busyId = null;
      },
      error: () => this.busyId = null
    });
  }

  petName(petId: number): string {
    return this.petMap.get(petId) || 'Unknown';
  }

  badge(status?: VaccinationStatus): string {
    return STATUS_BADGE[status || 'scheduled'];
  }

  statusLabel(status?: VaccinationStatus): string {
    return status === 'completed' ? 'Given' : status === 'cancelled' ? 'Cancelled' : 'Scheduled';
  }

  formatDate(date?: string | null): string {
    return formatApiDate(date);
  }

  private replace(updated: Vaccination): void {
    this.vaccinations = this.vaccinations.map(x => x.id === updated.id ? updated : x);
  }

  private sortKey(v: Vaccination): string {
    return v.date_administered || v.date_scheduled || v.created_at || '';
  }
}
