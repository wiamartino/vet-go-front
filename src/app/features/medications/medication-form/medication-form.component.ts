import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule, AbstractControl, ValidationErrors } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { MedicationService } from '../../../core/services/medication.service';
import { MedicalRecordLookupService, MedicalRecordOption } from '../../../core/services/medical-record-lookup.service';
import { apiDateToInput, dateInputToApi } from '../../../core/utils/date.util';
import { Medication } from '../../../models';
import { ERROR, INPUT, LABEL, PRIMARY_BUTTON, SECONDARY_BUTTON, optionalNumber } from '../../../shared/form-styles';

/** end_date, when set, must not be before start_date. */
function endAfterStart(group: AbstractControl): ValidationErrors | null {
  const start = group.get('start_date')?.value;
  const end = group.get('end_date')?.value;
  return start && end && end < start ? { endBeforeStart: true } : null;
}

@Component({
  selector: 'app-medication-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  template: `
    <div class="px-4 sm:px-6 lg:px-8 py-8">
      <div class="md:grid md:grid-cols-3 md:gap-6">
        <div class="md:col-span-1">
          <h3 class="text-lg font-medium leading-6 text-gray-900">{{ isEditMode ? 'Edit Prescription' : 'New Prescription' }}</h3>
          <p class="mt-1 text-sm text-gray-600">A medication is prescribed during a visit (medical record).</p>
        </div>

        <div class="mt-5 md:mt-0 md:col-span-2">
          <form [formGroup]="form" (ngSubmit)="onSubmit()">
            <div class="shadow sm:rounded-md sm:overflow-hidden">
              <div class="px-4 py-5 bg-white space-y-6 sm:p-6">
                <div *ngIf="errorMessage" class="rounded-md bg-red-50 p-4">
                  <p class="text-sm text-red-800">{{ errorMessage }}</p>
                </div>
                <div *ngIf="!recordsLoading && records.length === 0" class="rounded-md bg-yellow-50 p-4">
                  <p class="text-sm text-yellow-800">
                    There are no medical records yet. <a routerLink="/medical-records/new" class="font-medium underline">Add a medical record</a> first.
                  </p>
                </div>

                <div>
                  <label for="medical_record_id" class="${LABEL}">Visit (medical record) *</label>
                  <select id="medical_record_id" formControlName="medical_record_id" class="${INPUT}">
                    <option value="">Select a visit</option>
                    <option *ngFor="let r of records" [value]="r.id">{{ r.label }}</option>
                  </select>
                  <div *ngIf="isInvalid('medical_record_id')" class="${ERROR}">Choose the visit this prescription belongs to</div>
                </div>

                <div class="grid grid-cols-6 gap-6">
                  <div class="col-span-6 sm:col-span-3">
                    <label for="name" class="${LABEL}">Medication *</label>
                    <input type="text" id="name" formControlName="name" placeholder="e.g., Amoxicillin" class="${INPUT}" />
                    <div *ngIf="isInvalid('name')" class="${ERROR}">Name is required (2 to 200 characters)</div>
                  </div>
                  <div class="col-span-6 sm:col-span-3">
                    <label for="dosage" class="${LABEL}">Dosage *</label>
                    <input type="text" id="dosage" formControlName="dosage" placeholder="e.g., 250 mg" class="${INPUT}" />
                    <div *ngIf="isInvalid('dosage')" class="${ERROR}">Dosage is required</div>
                  </div>
                  <div class="col-span-6 sm:col-span-3">
                    <label for="frequency" class="${LABEL}">Frequency *</label>
                    <input type="text" id="frequency" formControlName="frequency" placeholder="e.g., twice daily" class="${INPUT}" />
                    <div *ngIf="isInvalid('frequency')" class="${ERROR}">Frequency is required</div>
                  </div>
                  <div class="col-span-6 sm:col-span-3">
                    <label for="route" class="${LABEL}">Route</label>
                    <select id="route" formControlName="route" class="${INPUT}">
                      <option value="">Not specified</option>
                      <option *ngFor="let r of routes" [value]="r">{{ r }}</option>
                    </select>
                  </div>
                  <div class="col-span-6 sm:col-span-2">
                    <label for="start_date" class="${LABEL}">Start date *</label>
                    <input type="date" id="start_date" formControlName="start_date" class="${INPUT}" />
                    <div *ngIf="isInvalid('start_date')" class="${ERROR}">Start date is required</div>
                  </div>
                  <div class="col-span-6 sm:col-span-2">
                    <label for="end_date" class="${LABEL}">End date</label>
                    <input type="date" id="end_date" formControlName="end_date" class="${INPUT}" />
                    <div *ngIf="form.errors?.['endBeforeStart']" class="${ERROR}">End date can't be before the start date</div>
                  </div>
                  <div class="col-span-6 sm:col-span-2">
                    <label for="cost" class="${LABEL}">Cost ($)</label>
                    <input type="number" id="cost" formControlName="cost" min="0" step="0.01" placeholder="0.00" class="${INPUT}" />
                  </div>
                </div>

                <div>
                  <label for="instructions" class="${LABEL}">Instructions</label>
                  <textarea id="instructions" formControlName="instructions" rows="3" placeholder="e.g., Give with food" class="${INPUT}"></textarea>
                </div>
              </div>

              <div class="px-4 py-3 bg-gray-50 text-right sm:px-6 space-x-2">
                <a routerLink="/medications" class="${SECONDARY_BUTTON}">Cancel</a>
                <button type="submit" [disabled]="form.invalid || isLoading" class="${PRIMARY_BUTTON}">
                  {{ isLoading ? 'Saving...' : (isEditMode ? 'Update' : 'Create') }}
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  `
})
export class MedicationFormComponent implements OnInit {
  readonly routes = ['oral', 'topical', 'injection', 'ophthalmic', 'otic', 'inhaled', 'other'];
  form: FormGroup;
  records: MedicalRecordOption[] = [];
  recordsLoading = true;
  isEditMode = false;
  medicationId?: number;
  isLoading = false;
  errorMessage = '';

  constructor(
    private fb: FormBuilder,
    private route: ActivatedRoute,
    private router: Router,
    private medicationService: MedicationService,
    private recordLookup: MedicalRecordLookupService
  ) {
    this.form = this.fb.group({
      medical_record_id: ['', Validators.required],
      name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(200)]],
      dosage: ['', Validators.required],
      frequency: ['', Validators.required],
      route: [''],
      start_date: [new Date().toISOString().substring(0, 10), Validators.required],
      end_date: [''],
      cost: ['', Validators.min(0)],
      instructions: ['']
    }, { validators: endAfterStart });
  }

  ngOnInit(): void {
    this.recordLookup.getOptions().subscribe({
      next: records => { this.records = records; this.recordsLoading = false; },
      error: () => { this.recordsLoading = false; this.errorMessage = 'Failed to load medical records'; }
    });

    const recordId = this.route.snapshot.queryParamMap.get('medical_record_id');
    if (recordId) this.form.patchValue({ medical_record_id: recordId });

    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.isEditMode = true;
      this.medicationId = Number(id);
      this.medicationService.getMedicationById(this.medicationId).subscribe({
        next: m => this.form.patchValue({
          medical_record_id: String(m.medical_record_id),
          name: m.name,
          dosage: m.dosage,
          frequency: m.frequency,
          route: m.route || '',
          start_date: apiDateToInput(m.start_date),
          end_date: apiDateToInput(m.end_date),
          cost: m.cost || '',
          instructions: m.instructions || ''
        }),
        error: () => this.errorMessage = 'Failed to load medication'
      });
    }
  }

  isInvalid(name: string): boolean {
    const control = this.form.get(name);
    return !!control && control.invalid && control.touched;
  }

  onSubmit(): void {
    if (this.form.invalid) return;
    this.isLoading = true;
    this.errorMessage = '';

    const v = this.form.value;
    const medication: Medication = {
      medical_record_id: Number(v.medical_record_id),
      name: v.name,
      dosage: v.dosage,
      frequency: v.frequency,
      route: v.route,
      start_date: dateInputToApi(v.start_date)!,
      end_date: dateInputToApi(v.end_date) ?? null,
      cost: optionalNumber(v.cost),
      instructions: v.instructions
    };

    const operation = this.isEditMode
      ? this.medicationService.updateMedication(this.medicationId!, medication)
      : this.medicationService.createMedication(medication);

    operation.subscribe({
      next: () => this.router.navigate(['/medications']),
      error: error => {
        this.errorMessage = error?.error?.message || 'Failed to save medication';
        this.isLoading = false;
      }
    });
  }
}
