import { Component, OnInit, inject } from '@angular/core';
import { PermissionService } from '../../../core/auth/permission.service';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { forkJoin } from 'rxjs';
import { SurgeryService } from '../../../core/services/surgery.service';
import { PetService } from '../../../core/services/pet.service';
import { VeterinarianService } from '../../../services/veterinarian.service';
import { SURGERY_TYPES, Surgery, SurgeryStatus } from '../../../models';
import { INPUT, TD, TD_ACTIONS, TD_FIRST, TH, TH_FIRST } from '../../../shared/form-styles';

const STATUS_BADGE: Record<SurgeryStatus, string> = {
  scheduled: 'bg-blue-100 text-blue-800',
  in_progress: 'bg-yellow-100 text-yellow-800',
  completed: 'bg-green-100 text-green-800',
  cancelled: 'bg-gray-100 text-gray-600'
};

@Component({
  selector: 'app-surgery-list',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  template: `
    <div class="px-4 sm:px-6 lg:px-8 py-8">
      <div class="sm:flex sm:items-center">
        <div class="sm:flex-auto">
          <h1 class="text-2xl font-semibold text-gray-900">Surgeries</h1>
          <p class="mt-2 text-sm text-gray-700">Scheduled, in-progress and past surgeries.</p>
        </div>
        <div class="mt-4 sm:mt-0">
          <a *ngIf="perm.canWrite('surgeries')" routerLink="/surgeries/new" class="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700">
            Schedule Surgery
          </a>
        </div>
      </div>

      <div *ngIf="isLoading" class="flex justify-center py-12">
        <div class="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>

      <ng-container *ngIf="!isLoading">
        <div class="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
          <button *ngFor="let s of statuses" (click)="statusFilter = statusFilter === s ? '' : s"
            class="bg-white shadow rounded-lg p-4 text-left ring-2" [ngClass]="statusFilter === s ? 'ring-indigo-500' : 'ring-transparent'">
            <p class="text-sm text-gray-500">{{ statusLabel(s) }}</p>
            <p class="text-2xl font-semibold text-gray-900">{{ countBy(s) }}</p>
          </button>
        </div>

        <div class="mt-6 overflow-x-auto shadow ring-1 ring-black ring-opacity-5 md:rounded-lg">
          <table class="min-w-full divide-y divide-gray-300">
            <thead class="bg-gray-50">
              <tr>
                <th class="${TH_FIRST}">Pet</th>
                <th class="${TH}">Procedure</th>
                <th class="${TH}">Date</th>
                <th class="${TH}">Veterinarian</th>
                <th class="${TH}">Status</th>
                <th class="relative py-3.5 pl-3 pr-4 sm:pr-6"><span class="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody class="divide-y divide-gray-200 bg-white">
              <ng-container *ngFor="let s of filtered">
                <tr class="hover:bg-gray-50">
                  <td class="${TD_FIRST}">{{ petName(s.pet_id) }}</td>
                  <td class="${TD}">
                    <div class="text-gray-900">{{ s.name }}</div>
                    <div class="text-xs">{{ typeLabel(s.type) }}<span *ngIf="s.duration"> · {{ s.duration }} min</span></div>
                  </td>
                  <td class="${TD}">{{ s.surgery_date | date:'MMM d, y, h:mm a' }}</td>
                  <td class="${TD}">{{ vetName(s.veterinarian_id) }}</td>
                  <td class="${TD}">
                    <span class="inline-flex rounded-full px-2 text-xs font-semibold leading-5" [ngClass]="badge(s.status)">{{ statusLabel(s.status) }}</span>
                    <div *ngIf="s.follow_up_required && s.status === 'completed'" class="text-xs mt-1">Follow-up {{ s.follow_up_date ? (s.follow_up_date | date:'MMM d':'UTC') : 'needed' }}</div>
                  </td>
                  <td class="${TD_ACTIONS}">
                    <button *ngIf="(s.status === 'scheduled') && perm.canWrite('surgeries')" (click)="start(s)" [disabled]="busyId === s.id" class="text-yellow-700 hover:text-yellow-900 disabled:opacity-50">Start</button>
                    <button *ngIf="(isOpen(s)) && perm.canWrite('surgeries')" (click)="startCompleting(s)" class="text-green-700 hover:text-green-900">Complete</button>
                    <a *ngIf="perm.canWrite('surgeries')" [routerLink]="['/surgeries', s.id, 'edit']" class="text-indigo-600 hover:text-indigo-900">Edit</a>
                    <button *ngIf="(isOpen(s)) && perm.canWrite('surgeries')" (click)="cancel(s)" [disabled]="busyId === s.id" class="text-gray-600 hover:text-gray-900 disabled:opacity-50">Cancel</button>
                    <button *ngIf="perm.canDelete('surgeries')" (click)="remove(s)" [disabled]="busyId === s.id" class="text-red-600 hover:text-red-900 disabled:opacity-50">Delete</button>
                  </td>
                </tr>
                <tr *ngIf="completingId === s.id" class="bg-green-50">
                  <td colspan="6" class="px-4 py-4 sm:px-6">
                    <div class="flex flex-col gap-4 sm:flex-row sm:items-end">
                      <div class="flex-1">
                        <label for="post-op-care" class="block text-sm font-medium text-gray-700">Post-op care</label>
                        <input id="post-op-care" type="text" [(ngModel)]="postOpCare" [placeholder]="s.post_op_care || 'e.g., Cone for 10 days'" class="${INPUT}" />
                      </div>
                      <div class="flex-1">
                        <label for="complications" class="block text-sm font-medium text-gray-700">Complications</label>
                        <input id="complications" type="text" [(ngModel)]="complications" [placeholder]="s.complications || 'None'" class="${INPUT}" />
                      </div>
                      <div class="space-x-2">
                        <button (click)="complete(s)" [disabled]="busyId === s.id" class="inline-flex py-2 px-4 rounded-md text-sm font-medium text-white bg-green-600 hover:bg-green-700 disabled:opacity-50">Confirm</button>
                        <button (click)="completingId = null" class="inline-flex py-2 px-4 rounded-md border border-gray-300 text-sm font-medium text-gray-700 bg-white hover:bg-gray-50">Close</button>
                      </div>
                    </div>
                  </td>
                </tr>
              </ng-container>
              <tr *ngIf="filtered.length === 0">
                <td colspan="6" class="py-8 text-center text-sm text-gray-500">No surgeries found</td>
              </tr>
            </tbody>
          </table>
        </div>
      </ng-container>
    </div>
  `
})
export class SurgeryListComponent implements OnInit {
  /** What the signed-in staff member's role may do; used by the template. */
  readonly perm = inject(PermissionService);
  readonly statuses: SurgeryStatus[] = ['scheduled', 'in_progress', 'completed', 'cancelled'];
  surgeries: Surgery[] = [];
  petMap = new Map<number, string>();
  vetMap = new Map<number, string>();
  statusFilter: SurgeryStatus | '' = '';
  isLoading = true;
  busyId: number | null = null;
  completingId: number | null = null;
  postOpCare = '';
  complications = '';

  constructor(
    private surgeryService: SurgeryService,
    private petService: PetService,
    private veterinarianService: VeterinarianService
  ) {}

  ngOnInit(): void {
    forkJoin({
      surgeries: this.surgeryService.getAllSurgeries(),
      pets: this.petService.getAllPets(),
      veterinarians: this.veterinarianService.getAllVeterinarians()
    }).subscribe({
      next: ({ surgeries, pets, veterinarians }) => {
        this.surgeries = [...surgeries].sort((a, b) => (b.surgery_date || '').localeCompare(a.surgery_date || ''));
        pets.forEach(p => this.petMap.set(p.pet_id!, p.name));
        veterinarians.forEach(v => this.vetMap.set(v.id!, v.name));
        this.isLoading = false;
      },
      error: () => this.isLoading = false
    });
  }

  get filtered(): Surgery[] {
    return this.statusFilter ? this.surgeries.filter(s => s.status === this.statusFilter) : this.surgeries;
  }

  countBy(status: SurgeryStatus): number {
    return this.surgeries.filter(s => s.status === status).length;
  }

  /** Scheduled or in progress: can still be completed or cancelled. */
  isOpen(s: Surgery): boolean {
    return s.status === 'scheduled' || s.status === 'in_progress';
  }

  start(s: Surgery): void {
    if (!s.id) return;
    this.busyId = s.id;
    this.surgeryService.startSurgery(s.id).subscribe({
      next: updated => { this.replace(updated); this.busyId = null; },
      error: () => this.busyId = null
    });
  }

  startCompleting(s: Surgery): void {
    this.completingId = s.id!;
    this.postOpCare = '';
    this.complications = '';
  }

  complete(s: Surgery): void {
    if (!s.id) return;
    this.busyId = s.id;
    this.surgeryService.completeSurgery(s.id, this.postOpCare, this.complications).subscribe({
      next: updated => {
        this.replace(updated);
        this.completingId = null;
        this.busyId = null;
      },
      error: () => this.busyId = null
    });
  }

  cancel(s: Surgery): void {
    if (!s.id || !confirm(`Cancel "${s.name}" for ${this.petName(s.pet_id)}?`)) return;
    this.busyId = s.id;
    this.surgeryService.cancelSurgery(s.id).subscribe({
      next: updated => { this.replace(updated); this.busyId = null; },
      error: () => this.busyId = null
    });
  }

  remove(s: Surgery): void {
    if (!s.id || !confirm(`Delete "${s.name}" for ${this.petName(s.pet_id)}? This cannot be undone.`)) return;
    this.busyId = s.id;
    this.surgeryService.deleteSurgery(s.id).subscribe({
      next: () => {
        this.surgeries = this.surgeries.filter(x => x.id !== s.id);
        this.busyId = null;
      },
      error: () => this.busyId = null
    });
  }

  petName(id: number): string {
    return this.petMap.get(id) || 'Unknown';
  }

  vetName(id: number): string {
    return this.vetMap.get(id) || '—';
  }

  typeLabel(type?: string): string {
    return SURGERY_TYPES.find(t => t.value === type)?.label || 'Other';
  }

  badge(status?: SurgeryStatus): string {
    return STATUS_BADGE[status || 'scheduled'];
  }

  statusLabel(status?: SurgeryStatus): string {
    return { scheduled: 'Scheduled', in_progress: 'In progress', completed: 'Completed', cancelled: 'Cancelled' }[status || 'scheduled'];
  }

  private replace(updated: Surgery): void {
    this.surgeries = this.surgeries.map(x => x.id === updated.id ? updated : x);
  }
}
