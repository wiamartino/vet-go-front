import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { forkJoin } from 'rxjs';
import { VaccinationService } from '../../../core/services/vaccination.service';
import { PetService } from '../../../core/services/pet.service';
import { VeterinarianService } from '../../../services/veterinarian.service';
import { MedicalRecordLookupService, MedicalRecordOption } from '../../../core/services/medical-record-lookup.service';
import { apiDateToInput, dateInputToApi, formatApiDate } from '../../../core/utils/date.util';
import { Pet, Vaccination, Veterinarian } from '../../../models';
import { ERROR, INPUT, LABEL, PRIMARY_BUTTON, SECONDARY_BUTTON, optionalNumber } from '../../../shared/form-styles';

@Component({
  selector: 'app-vaccination-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  template: `
    <div class="px-4 sm:px-6 lg:px-8 py-8">
      <div class="md:grid md:grid-cols-3 md:gap-6">
        <div class="md:col-span-1">
          <h3 class="text-lg font-medium leading-6 text-gray-900">{{ isEditMode ? 'Edit Vaccination' : 'Schedule Vaccination' }}</h3>
          <p class="mt-1 text-sm text-gray-600">
            New vaccinations start as scheduled. Mark them as given from the vaccinations list.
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
                  <p class="text-sm text-blue-800">
                    This vaccination is {{ loaded.status }}<span *ngIf="loaded.date_administered"> (given {{ formatDate(loaded.date_administered) }})</span>.
                    Its status and administration details don't change here.
                  </p>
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
                    <label for="vaccine_name" class="${LABEL}">Vaccine *</label>
                    <input type="text" id="vaccine_name" formControlName="vaccine_name" list="vaccine-names" placeholder="e.g., Rabies" class="${INPUT}" />
                    <datalist id="vaccine-names">
                      <option *ngFor="let name of commonVaccines" [value]="name"></option>
                    </datalist>
                    <div *ngIf="isInvalid('vaccine_name')" class="${ERROR}">Vaccine is required (2 to 200 characters)</div>
                  </div>
                  <div class="col-span-6 sm:col-span-3">
                    <label for="date_scheduled" class="${LABEL}">Scheduled for</label>
                    <input type="date" id="date_scheduled" formControlName="date_scheduled" class="${INPUT}" />
                  </div>
                  <div class="col-span-6 sm:col-span-3">
                    <label for="next_due_date" class="${LABEL}">Next due date</label>
                    <input type="date" id="next_due_date" formControlName="next_due_date" class="${INPUT}" />
                    <p class="mt-1 text-xs text-gray-500">Used for the due and overdue alerts.</p>
                  </div>
                  <div class="col-span-6 sm:col-span-3">
                    <label for="veterinarian_id" class="${LABEL}">Veterinarian</label>
                    <select id="veterinarian_id" formControlName="veterinarian_id" class="${INPUT}">
                      <option value="">Not assigned</option>
                      <option *ngFor="let vet of veterinarians" [value]="vet.id">{{ vet.name }}</option>
                    </select>
                  </div>
                  <div class="col-span-6 sm:col-span-3">
                    <label for="medical_record_id" class="${LABEL}">Visit (medical record)</label>
                    <select id="medical_record_id" formControlName="medical_record_id" class="${INPUT}">
                      <option value="">None</option>
                      <option *ngFor="let r of petRecords" [value]="r.id">{{ r.label }}</option>
                    </select>
                  </div>
                  <div class="col-span-6 sm:col-span-2">
                    <label for="manufacturer" class="${LABEL}">Manufacturer</label>
                    <input type="text" id="manufacturer" formControlName="manufacturer" class="${INPUT}" />
                  </div>
                  <div class="col-span-6 sm:col-span-2">
                    <label for="lot_number" class="${LABEL}">Lot number</label>
                    <input type="text" id="lot_number" formControlName="lot_number" class="${INPUT}" />
                  </div>
                  <div class="col-span-6 sm:col-span-2">
                    <label for="cost" class="${LABEL}">Cost ($)</label>
                    <input type="number" id="cost" formControlName="cost" min="0" step="0.01" placeholder="0.00" class="${INPUT}" />
                  </div>
                  <div class="col-span-6">
                    <label for="administered_by" class="${LABEL}">Administered by</label>
                    <input type="text" id="administered_by" formControlName="administered_by" placeholder="Name of the person giving it, if not a veterinarian" class="${INPUT}" />
                  </div>
                </div>

                <div>
                  <label for="notes" class="${LABEL}">Notes</label>
                  <textarea id="notes" formControlName="notes" rows="3" class="${INPUT}"></textarea>
                </div>
              </div>

              <div class="px-4 py-3 bg-gray-50 text-right sm:px-6 space-x-2">
                <a routerLink="/vaccinations" class="${SECONDARY_BUTTON}">Cancel</a>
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
export class VaccinationFormComponent implements OnInit {
  readonly commonVaccines = ['Rabies', 'DHPP', 'Bordetella', 'Leptospirosis', 'Lyme', 'Canine Influenza', 'FVRCP', 'FeLV'];
  form: FormGroup;
  pets: Pet[] = [];
  veterinarians: Veterinarian[] = [];
  records: MedicalRecordOption[] = [];
  /** The vaccination as loaded, in edit mode. */
  loaded?: Vaccination;
  isEditMode = false;
  vaccinationId?: number;
  isLoading = false;
  errorMessage = '';

  constructor(
    private fb: FormBuilder,
    private route: ActivatedRoute,
    private router: Router,
    private vaccinationService: VaccinationService,
    private petService: PetService,
    private veterinarianService: VeterinarianService,
    private recordLookup: MedicalRecordLookupService
  ) {
    this.form = this.fb.group({
      pet_id: ['', Validators.required],
      vaccine_name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(200)]],
      date_scheduled: [new Date().toISOString().substring(0, 10)],
      next_due_date: [''],
      veterinarian_id: [''],
      medical_record_id: [''],
      manufacturer: [''],
      lot_number: [''],
      administered_by: [''],
      cost: ['', Validators.min(0)],
      notes: ['']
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
      this.vaccinationId = Number(id);
      this.vaccinationService.getVaccinationById(this.vaccinationId).subscribe({
        next: v => {
          this.loaded = v;
          this.form.patchValue({
            pet_id: String(v.pet_id),
            vaccine_name: v.vaccine_name,
            date_scheduled: apiDateToInput(v.date_scheduled),
            next_due_date: apiDateToInput(v.next_due_date),
            veterinarian_id: v.veterinarian_id ? String(v.veterinarian_id) : '',
            medical_record_id: v.medical_record_id ? String(v.medical_record_id) : '',
            manufacturer: v.manufacturer || '',
            lot_number: v.lot_number || '',
            administered_by: v.administered_by || '',
            cost: v.cost || '',
            notes: v.notes || ''
          });
        },
        error: () => this.errorMessage = 'Failed to load vaccination'
      });
    }
  }

  get petRecords(): MedicalRecordOption[] {
    const petId = Number(this.form.value.pet_id);
    return petId ? this.records.filter(r => r.petId === petId) : [];
  }

  isInvalid(name: string): boolean {
    const control = this.form.get(name);
    return !!control && control.invalid && control.touched;
  }

  formatDate(date?: string | null): string {
    return formatApiDate(date);
  }

  onSubmit(): void {
    if (this.form.invalid) return;
    this.isLoading = true;
    this.errorMessage = '';

    const v = this.form.value;
    const vaccination: Vaccination = {
      pet_id: Number(v.pet_id),
      vaccine_name: v.vaccine_name,
      date_scheduled: dateInputToApi(v.date_scheduled) ?? null,
      next_due_date: dateInputToApi(v.next_due_date) ?? null,
      veterinarian_id: optionalNumber(v.veterinarian_id) ?? null,
      medical_record_id: optionalNumber(v.medical_record_id) ?? null,
      manufacturer: v.manufacturer,
      lot_number: v.lot_number,
      administered_by: v.administered_by,
      cost: optionalNumber(v.cost),
      notes: v.notes
    };

    const operation = this.isEditMode
      ? this.vaccinationService.updateVaccination(this.vaccinationId!, vaccination)
      : this.vaccinationService.createVaccination(vaccination);

    operation.subscribe({
      next: () => this.router.navigate(['/vaccinations']),
      error: error => {
        this.errorMessage = error?.error?.message || 'Failed to save vaccination';
        this.isLoading = false;
      }
    });
  }
}
