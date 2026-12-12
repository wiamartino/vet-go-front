import { Component, OnInit, inject } from '@angular/core';
import { PermissionService } from '../../../core/auth/permission.service';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { MedicationService } from '../../../core/services/medication.service';
import { MedicalRecordLookupService } from '../../../core/services/medical-record-lookup.service';
import { apiDateToInput, formatApiDate } from '../../../core/utils/date.util';
import { Medication } from '../../../models';
import { TD, TD_ACTIONS, TD_FIRST, TH, TH_FIRST } from '../../../shared/form-styles';

@Component({
  selector: 'app-medication-list',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule],
  template: `
    <div class="px-4 sm:px-6 lg:px-8 py-8">
      <div class="sm:flex sm:items-center">
        <div class="sm:flex-auto">
          <h1 class="text-2xl font-semibold text-gray-900">Medications</h1>
          <p class="mt-2 text-sm text-gray-700">Medications prescribed during visits.</p>
        </div>
        <div class="mt-4 sm:mt-0 sm:ml-16 sm:flex-none">
          <a *ngIf="perm.canWrite('medications')" routerLink="/medications/new" class="inline-flex items-center justify-center rounded-md border border-transparent bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-indigo-700">
            Add Prescription
          </a>
        </div>
      </div>

      <div class="mt-6 flex flex-col sm:flex-row gap-4">
        <input type="text" [(ngModel)]="searchQuery" placeholder="Search by medication or visit..."
          class="block w-full max-w-md rounded-md border border-gray-300 bg-white py-2 px-3 text-sm placeholder-gray-500 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500" />
        <label class="inline-flex items-center gap-2 text-sm text-gray-700">
          <input type="checkbox" [(ngModel)]="activeOnly" class="h-4 w-4 rounded border-gray-300 text-indigo-600" />
          Active only
        </label>
      </div>

      <div *ngIf="isLoading" class="flex justify-center py-12">
        <div class="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>

      <div *ngIf="!isLoading" class="mt-8 overflow-x-auto shadow ring-1 ring-black ring-opacity-5 md:rounded-lg">
        <table class="min-w-full divide-y divide-gray-300">
          <thead class="bg-gray-50">
            <tr>
              <th class="${TH_FIRST}">Medication</th>
              <th class="${TH}">Visit</th>
              <th class="${TH}">Dosage</th>
              <th class="${TH}">Period</th>
              <th class="${TH}">Cost</th>
              <th class="relative py-3.5 pl-3 pr-4 sm:pr-6"><span class="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-200 bg-white">
            <tr *ngFor="let m of filtered" class="hover:bg-gray-50">
              <td class="${TD_FIRST}">
                {{ m.name }}
                <span *ngIf="isActive(m)" class="ml-2 inline-flex rounded-full bg-green-100 px-2 text-xs font-semibold leading-5 text-green-800">Active</span>
              </td>
              <td class="${TD}">{{ recordLabel(m.medical_record_id) }}</td>
              <td class="${TD}">{{ m.dosage }}, {{ m.frequency }}<span *ngIf="m.route"> ({{ m.route }})</span></td>
              <td class="${TD}">{{ formatDate(m.start_date) }} – {{ m.end_date ? formatDate(m.end_date) : 'ongoing' }}</td>
              <td class="${TD}">{{ m.cost ? (m.cost | currency) : '—' }}</td>
              <td class="${TD_ACTIONS}">
                <a *ngIf="perm.canWrite('medications')" [routerLink]="['/medications', m.id, 'edit']" class="text-indigo-600 hover:text-indigo-900">Edit</a>
                <button *ngIf="perm.canDelete('medications')" (click)="deleteMedication(m)" [disabled]="deletingId === m.id" class="text-red-600 hover:text-red-900 disabled:opacity-50">Delete</button>
              </td>
            </tr>
            <tr *ngIf="filtered.length === 0">
              <td colspan="6" class="py-8 text-center text-sm text-gray-500">No medications found</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  `
})
export class MedicationListComponent implements OnInit {
  /** What the signed-in staff member's role may do; used by the template. */
  readonly perm = inject(PermissionService);
  medications: Medication[] = [];
  recordLabels = new Map<number, string>();
  searchQuery = '';
  activeOnly = false;
  isLoading = true;
  deletingId: number | null = null;
  private readonly today = new Date().toISOString().substring(0, 10);

  constructor(
    private medicationService: MedicationService,
    private recordLookup: MedicalRecordLookupService
  ) {}

  ngOnInit(): void {
    forkJoin({
      medications: this.medicationService.getAllMedications(),
      records: this.recordLookup.getOptions()
    }).subscribe({
      next: ({ medications, records }) => {
        this.medications = [...medications].sort((a, b) => (b.start_date || '').localeCompare(a.start_date || ''));
        records.forEach(r => this.recordLabels.set(r.id, r.label));
        this.isLoading = false;
      },
      error: () => this.isLoading = false
    });
  }

  get filtered(): Medication[] {
    const q = this.searchQuery.trim().toLowerCase();
    return this.medications.filter(m =>
      (!this.activeOnly || this.isActive(m)) &&
      (!q || m.name.toLowerCase().includes(q) || this.recordLabel(m.medical_record_id).toLowerCase().includes(q)));
  }

  /** Started, and not ended before today. */
  isActive(m: Medication): boolean {
    const start = apiDateToInput(m.start_date);
    const end = apiDateToInput(m.end_date);
    return !!start && start <= this.today && (!end || end >= this.today);
  }

  recordLabel(id: number): string {
    return this.recordLabels.get(id) || `Record #${id}`;
  }

  formatDate(date?: string | null): string {
    return formatApiDate(date);
  }

  deleteMedication(m: Medication): void {
    if (!m.id || !confirm(`Delete the prescription for "${m.name}"? This cannot be undone.`)) return;
    this.deletingId = m.id;
    this.medicationService.deleteMedication(m.id).subscribe({
      next: () => {
        this.medications = this.medications.filter(x => x.id !== m.id);
        this.deletingId = null;
      },
      error: () => this.deletingId = null
    });
  }
}
