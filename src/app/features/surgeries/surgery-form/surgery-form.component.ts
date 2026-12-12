import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { forkJoin } from 'rxjs';
import { SurgeryService } from '../../../core/services/surgery.service';
import { PetService } from '../../../core/services/pet.service';
import { VeterinarianService } from '../../../services/veterinarian.service';
import { MedicalRecordLookupService, MedicalRecordOption } from '../../../core/services/medical-record-lookup.service';
import { apiDateTimeToInput, apiDateToInput, dateInputToApi, dateTimeInputToApi } from '../../../core/utils/date.util';
import { Pet, SURGERY_TYPES, Surgery, Veterinarian } from '../../../models';
import { ERROR, INPUT, LABEL, PRIMARY_BUTTON, SECONDARY_BUTTON, optionalNumber } from '../../../shared/form-styles';

@Component({
  selector: 'app-surgery-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  template: `
    <div class="px-4 sm:px-6 lg:px-8 py-8">
      <div class="md:grid md:grid-cols-3 md:gap-6">
        <div class="md:col-span-1">
          <h3 class="text-lg font-medium leading-6 text-gray-900">{{ isEditMode ? 'Edit Surgery' : 'Schedule Surgery' }}</h3>
          <p class="mt-1 text-sm text-gray-600">
            New surgeries start as scheduled. Start, complete or cancel them from the surgeries list.
          </p>
        </div>

        <div class="mt-5 md:mt-0 md:col-span-2">
          <form [formGroup]="form" (ngSubmit)="onSubmit()">
            <div class="shadow sm:rounded-md sm:overflow-hidden">
              <div class="px-4 py-5 bg-white space-y-6 sm:p-6">
                <div *ngIf="errorMessage" class="rounded-md bg-red-50 p-4">
                  <p class="text-sm text-red-800">{{ errorMessage }}</p>
                </div>
                <div *ngIf="loaded && loaded.status !== 'scheduled'" class="rounded-md bg-blue-50 p-4">
                  <p class="text-sm text-blue-800">This surgery is {{ statusLabel }}. Its status doesn't change here.</p>
                </div>

                <div class="grid grid-cols-6 gap-6">
                  <div class="col-span-6 sm:col-span-3">
                    <label for="pet_id" class="${LABEL}">Pet *</label>
                    <select id="pet_id" formControlName="pet_id" class="${INPUT}">
                      <option value="">Select a pet</option>
                      <option *ngFor="let pet of pets" [value]="pet.pet_id">{{ pet.name }} ({{ pet.species }})</option>
                    </select>
                    <div *ngIf="isInvalid('pet_id')" class="${ERROR}">Pet is required</div>
                  </div>
                  <div class="col-span-6 sm:col-span-3">
                    <label for="veterinarian_id" class="${LABEL}">Veterinarian *</label>
                    <select id="veterinarian_id" formControlName="veterinarian_id" class="${INPUT}">
                      <option value="">Select a veterinarian</option>
                      <option *ngFor="let vet of veterinarians" [value]="vet.id">{{ vet.name }}</option>
                    </select>
                    <div *ngIf="isInvalid('veterinarian_id')" class="${ERROR}">Veterinarian is required</div>
                  </div>
                  <div class="col-span-6 sm:col-span-4">
                    <label for="name" class="${LABEL}">Procedure *</label>
                    <input type="text" id="name" formControlName="name" placeholder="e.g., Ovariohysterectomy" class="${INPUT}" />
                    <div *ngIf="isInvalid('name')" class="${ERROR}">Procedure is required (2 to 200 characters)</div>
                  </div>
                  <div class="col-span-6 sm:col-span-2">
                    <label for="type" class="${LABEL}">Type</label>
                    <select id="type" formControlName="type" class="${INPUT}">
                      <option *ngFor="let t of surgeryTypes" [value]="t.value">{{ t.label }}</option>
                    </select>
                  </div>
                  <div class="col-span-6 sm:col-span-3">
                    <label for="surgery_date" class="${LABEL}">Date and time *</label>
                    <input type="datetime-local" id="surgery_date" formControlName="surgery_date" class="${INPUT}" />
                    <div *ngIf="isInvalid('surgery_date')" class="${ERROR}">Date and time are required</div>
                  </div>
                  <div class="col-span-6 sm:col-span-3">
                    <label for="duration" class="${LABEL}">Expected duration (minutes)</label>
                    <input type="number" id="duration" formControlName="duration" min="0" step="5" class="${INPUT}" />
                  </div>
                  <div class="col-span-6 sm:col-span-3">
                    <label for="surgeon" class="${LABEL}">Surgeon</label>
                    <input type="text" id="surgeon" formControlName="surgeon" placeholder="Defaults to the veterinarian" class="${INPUT}" />
                  </div>
                  <div class="col-span-6 sm:col-span-3">
                    <label for="anesthesia" class="${LABEL}">Anesthesia</label>
                    <input type="text" id="anesthesia" formControlName="anesthesia" placeholder="e.g., Isoflurane" class="${INPUT}" />
                  </div>
                  <div class="col-span-6 sm:col-span-3">
                    <label for="medical_record_id" class="${LABEL}">Visit (medical record)</label>
                    <select id="medical_record_id" formControlName="medical_record_id" class="${INPUT}">
                      <option value="">None</option>
                      <option *ngFor="let r of petRecords" [value]="r.id">{{ r.label }}</option>
                    </select>
                  </div>
                  <div class="col-span-6 sm:col-span-3">
                    <label for="cost" class="${LABEL}">Cost ($)</label>
                    <input type="number" id="cost" formControlName="cost" min="0" step="0.01" placeholder="0.00" class="${INPUT}" />
                  </div>
                </div>

                <div>
                  <label for="description" class="${LABEL}">Description</label>
                  <textarea id="description" formControlName="description" rows="2" class="${INPUT}"></textarea>
                </div>
                <div>
                  <label for="pre_op_notes" class="${LABEL}">Pre-op notes</label>
                  <textarea id="pre_op_notes" formControlName="pre_op_notes" rows="2" placeholder="e.g., Fasting from 8pm the day before" class="${INPUT}"></textarea>
                </div>
                <ng-container *ngIf="isEditMode">
                  <div>
                    <label for="post_op_care" class="${LABEL}">Post-op care</label>
                    <textarea id="post_op_care" formControlName="post_op_care" rows="2" class="${INPUT}"></textarea>
                  </div>
                  <div>
                    <label for="complications" class="${LABEL}">Complications</label>
                    <textarea id="complications" formControlName="complications" rows="2" class="${INPUT}"></textarea>
                  </div>
                </ng-container>

                <div class="grid grid-cols-6 gap-6 items-end">
                  <div class="col-span-6 sm:col-span-3 flex items-center gap-2">
                    <input type="checkbox" id="follow_up_required" formControlName="follow_up_required" class="h-4 w-4 rounded border-gray-300 text-indigo-600" />
                    <label for="follow_up_required" class="text-sm font-medium text-gray-700">Follow-up required</label>
                  </div>
                  <div *ngIf="form.value.follow_up_required" class="col-span-6 sm:col-span-3">
                    <label for="follow_up_date" class="${LABEL}">Follow-up date</label>
                    <input type="date" id="follow_up_date" formControlName="follow_up_date" class="${INPUT}" />
                  </div>
                </div>
              </div>

              <div class="px-4 py-3 bg-gray-50 text-right sm:px-6 space-x-2">
                <a routerLink="/surgeries" class="${SECONDARY_BUTTON}">Cancel</a>
                <button type="submit" [disabled]="form.invalid || isLoading" class="${PRIMARY_BUTTON}">
                  {{ isLoading ? 'Saving...' : (isEditMode ? 'Update' : 'Schedule') }}
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  `
})
export class SurgeryFormComponent implements OnInit {
  readonly surgeryTypes = SURGERY_TYPES;
  form: FormGroup;
  pets: Pet[] = [];
  veterinarians: Veterinarian[] = [];
  records: MedicalRecordOption[] = [];
  loaded?: Surgery;
  isEditMode = false;
  surgeryId?: number;
  isLoading = false;
  errorMessage = '';

  constructor(
    private fb: FormBuilder,
    private route: ActivatedRoute,
    private router: Router,
    private surgeryService: SurgeryService,
    private petService: PetService,
    private veterinarianService: VeterinarianService,
    private recordLookup: MedicalRecordLookupService
  ) {
    this.form = this.fb.group({
      pet_id: ['', Validators.required],
      veterinarian_id: ['', Validators.required],
      name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(200)]],
      type: ['other'],
      surgery_date: ['', Validators.required],
      duration: [''],
      surgeon: [''],
      anesthesia: [''],
      medical_record_id: [''],
      cost: ['', Validators.min(0)],
      description: [''],
      pre_op_notes: [''],
      post_op_care: [''],
      complications: [''],
      follow_up_required: [false],
      follow_up_date: ['']
    });
  }

  ngOnInit(): void {
    forkJoin({
      pets: this.petService.getAllPets(),
      veterinarians: this.veterinarianService.getAllVeterinarians(),
      records: this.recordLookup.getOptions()
    }).subscribe({
      next: ({ pets, veterinarians, records }) => {
        this.pets = pets;
        this.veterinarians = veterinarians;
        this.records = records;
      },
      error: () => this.errorMessage = 'Failed to load pets, veterinarians or medical records'
    });

    // The visit must belong to the chosen pet.
    this.form.get('pet_id')!.valueChanges.subscribe(() => {
      const recordId = Number(this.form.value.medical_record_id);
      if (recordId && !this.petRecords.some(r => r.id === recordId)) {
        this.form.patchValue({ medical_record_id: '' }, { emitEvent: false });
      }
    });

    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.isEditMode = true;
      this.surgeryId = Number(id);
      this.surgeryService.getSurgeryById(this.surgeryId).subscribe({
        next: s => {
          this.loaded = s;
          this.form.patchValue({
            pet_id: String(s.pet_id),
            veterinarian_id: String(s.veterinarian_id),
            name: s.name,
            type: s.type || 'other',
            surgery_date: apiDateTimeToInput(s.surgery_date),
            duration: s.duration || '',
            surgeon: s.surgeon || '',
            anesthesia: s.anesthesia || '',
            medical_record_id: s.medical_record_id ? String(s.medical_record_id) : '',
            cost: s.cost || '',
            description: s.description || '',
            pre_op_notes: s.pre_op_notes || '',
            post_op_care: s.post_op_care || '',
            complications: s.complications || '',
            follow_up_required: !!s.follow_up_required,
            follow_up_date: apiDateToInput(s.follow_up_date)
          });
        },
        error: () => this.errorMessage = 'Failed to load surgery'
      });
    }
  }

  get petRecords(): MedicalRecordOption[] {
    const petId = Number(this.form.value.pet_id);
    return petId ? this.records.filter(r => r.petId === petId) : [];
  }

  get statusLabel(): string {
    return (this.loaded?.status || '').replace('_', ' ');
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
    const vet = this.veterinarians.find(x => x.id === Number(v.veterinarian_id));
    const surgery: Surgery = {
      pet_id: Number(v.pet_id),
      veterinarian_id: Number(v.veterinarian_id),
      name: v.name,
      type: v.type,
      surgery_date: dateTimeInputToApi(v.surgery_date)!,
      duration: optionalNumber(v.duration),
      surgeon: v.surgeon || vet?.name || '',
      anesthesia: v.anesthesia,
      medical_record_id: optionalNumber(v.medical_record_id) ?? null,
      cost: optionalNumber(v.cost),
      description: v.description,
      pre_op_notes: v.pre_op_notes,
      post_op_care: v.post_op_care,
      complications: v.complications,
      follow_up_required: !!v.follow_up_required,
      follow_up_date: v.follow_up_required ? dateInputToApi(v.follow_up_date) ?? null : null
    };

    const operation = this.isEditMode
      ? this.surgeryService.updateSurgery(this.surgeryId!, surgery)
      : this.surgeryService.createSurgery(surgery);

    operation.subscribe({
      next: () => this.router.navigate(['/surgeries']),
      error: error => {
        this.errorMessage = error?.error?.message || 'Failed to save surgery';
        this.isLoading = false;
      }
    });
  }
}
