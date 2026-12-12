import { Component, OnInit, inject } from '@angular/core';
import { PermissionService } from '../../../core/auth/permission.service';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { TreatmentService } from '../../../core/services/treatment.service';
import { MedicalRecordLookupService } from '../../../core/services/medical-record-lookup.service';
import { formatApiDate } from '../../../core/utils/date.util';
import { Treatment } from '../../../models';
import { TD, TD_ACTIONS, TD_FIRST, TH, TH_FIRST } from '../../../shared/form-styles';

@Component({
  selector: 'app-treatment-list',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule],
  template: `
    <div class="px-4 sm:px-6 lg:px-8 py-8">
      <div class="sm:flex sm:items-center">
        <div class="sm:flex-auto">
          <h1 class="text-2xl font-semibold text-gray-900">Treatments</h1>
          <p class="mt-2 text-sm text-gray-700">Treatments given during visits.</p>
        </div>
        <div class="mt-4 sm:mt-0 sm:ml-16 sm:flex-none">
          <a *ngIf="perm.canWrite('treatments')" routerLink="/treatments/new" class="inline-flex items-center justify-center rounded-md border border-transparent bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-indigo-700">
            Add Treatment
          </a>
        </div>
      </div>

      <div class="mt-6 max-w-md">
        <input type="text" [(ngModel)]="searchQuery" placeholder="Search by treatment or visit..."
          class="block w-full rounded-md border border-gray-300 bg-white py-2 px-3 text-sm placeholder-gray-500 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500" />
      </div>

      <div *ngIf="isLoading" class="flex justify-center py-12">
        <div class="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>

      <div *ngIf="!isLoading" class="mt-8 overflow-x-auto shadow ring-1 ring-black ring-opacity-5 md:rounded-lg">
        <table class="min-w-full divide-y divide-gray-300">
          <thead class="bg-gray-50">
            <tr>
              <th class="${TH_FIRST}">Treatment</th>
              <th class="${TH}">Visit</th>
              <th class="${TH}">Date</th>
              <th class="${TH}">Duration</th>
              <th class="${TH}">Cost</th>
              <th class="relative py-3.5 pl-3 pr-4 sm:pr-6"><span class="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-200 bg-white">
            <tr *ngFor="let t of filtered" class="hover:bg-gray-50">
              <td class="${TD_FIRST}">
                {{ t.name }}
                <div *ngIf="t.description" class="text-xs font-normal text-gray-500 truncate max-w-xs">{{ t.description }}</div>
              </td>
              <td class="${TD}">{{ recordLabel(t.medical_record_id) }}</td>
              <td class="${TD}">{{ formatDate(t.date) }}</td>
              <td class="${TD}">{{ t.duration ? t.duration + (t.duration === 1 ? ' day' : ' days') : '—' }}</td>
              <td class="${TD}">{{ t.cost ? (t.cost | currency) : '—' }}</td>
              <td class="${TD_ACTIONS}">
                <a *ngIf="perm.canWrite('treatments')" [routerLink]="['/treatments', t.id, 'edit']" class="text-indigo-600 hover:text-indigo-900">Edit</a>
                <button *ngIf="perm.canDelete('treatments')" (click)="deleteTreatment(t)" [disabled]="deletingId === t.id" class="text-red-600 hover:text-red-900 disabled:opacity-50">Delete</button>
              </td>
            </tr>
            <tr *ngIf="filtered.length === 0">
              <td colspan="6" class="py-8 text-center text-sm text-gray-500">No treatments found</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  `
})
export class TreatmentListComponent implements OnInit {
  /** What the signed-in staff member's role may do; used by the template. */
  readonly perm = inject(PermissionService);
  treatments: Treatment[] = [];
  recordLabels = new Map<number, string>();
  searchQuery = '';
  isLoading = true;
  deletingId: number | null = null;

  constructor(
    private treatmentService: TreatmentService,
    private recordLookup: MedicalRecordLookupService
  ) {}

  ngOnInit(): void {
    forkJoin({
      treatments: this.treatmentService.getAllTreatments(true),
      records: this.recordLookup.getOptions()
    }).subscribe({
      next: ({ treatments, records }) => {
        this.treatments = [...treatments].sort((a, b) => (b.date || '').localeCompare(a.date || ''));
        records.forEach(r => this.recordLabels.set(r.id, r.label));
        this.isLoading = false;
      },
      error: () => this.isLoading = false
    });
  }

  get filtered(): Treatment[] {
    const q = this.searchQuery.trim().toLowerCase();
    if (!q) return this.treatments;
    return this.treatments.filter(t =>
      t.name.toLowerCase().includes(q) ||
      (t.description || '').toLowerCase().includes(q) ||
      this.recordLabel(t.medical_record_id).toLowerCase().includes(q));
  }

  recordLabel(id: number): string {
    return this.recordLabels.get(id) || `Record #${id}`;
  }

  formatDate(date?: string | null): string {
    return formatApiDate(date);
  }

  deleteTreatment(t: Treatment): void {
    if (!t.id || !confirm(`Delete the treatment "${t.name}"? This cannot be undone.`)) return;
    this.deletingId = t.id;
    this.treatmentService.deleteTreatment(t.id).subscribe({
      next: () => {
        this.treatments = this.treatments.filter(x => x.id !== t.id);
        this.deletingId = null;
      },
      error: () => this.deletingId = null
    });
  }
}
