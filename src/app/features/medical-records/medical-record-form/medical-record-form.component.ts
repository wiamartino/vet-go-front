import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { apiDateToInput, dateInputToApi } from '../../../core/utils/date.util';
import { MedicalRecordService } from '../../../core/services/medical-record.service';
import { PetService } from '../../../core/services/pet.service';
import { MedicalRecord, Pet } from '../../../models';

@Component({
  selector: 'app-medical-record-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  template: `
    <div class="px-4 sm:px-6 lg:px-8 py-8">
      <div class="md:grid md:grid-cols-3 md:gap-6">
        <div class="md:col-span-1">
          <h3 class="text-lg font-medium leading-6 text-gray-900">{{ isEditMode ? 'Edit Medical Record' : 'New Medical Record' }}</h3>
          <p class="mt-1 text-sm text-gray-600">{{ isEditMode ? 'Update medical record' : 'Create a new medical record for a pet' }}</p>
        </div>

        <div class="mt-5 md:mt-0 md:col-span-2">
          <form [formGroup]="medicalRecordForm" (ngSubmit)="onSubmit()">
            <div class="shadow sm:rounded-md sm:overflow-hidden">
              <div class="px-4 py-5 bg-white space-y-6 sm:p-6">
                <div *ngIf="errorMessage" class="rounded-md bg-red-50 p-4">
                  <p class="text-sm text-red-800">{{ errorMessage }}</p>
                </div>

                <div>
                  <label for="pet_id" class="block text-sm font-medium text-gray-700">Pet *</label>
                  <select id="pet_id" formControlName="pet_id" class="mt-1 block w-full py-2 px-3 border border-gray-300 bg-white rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm">
                    <option value="">Select pet</option>
                    <option *ngFor="let pet of pets" [value]="pet.pet_id">{{ pet.name }} ({{ pet.species }})</option>
                  </select>
                  <div *ngIf="petId?.invalid && petId?.touched" class="mt-1 text-sm text-red-600">Pet is required</div>
                </div>

                <div>
                  <label for="date" class="block text-sm font-medium text-gray-700">Visit Date *</label>
                  <input type="date" id="date" formControlName="date" class="mt-1 focus:ring-indigo-500 focus:border-indigo-500 block w-full shadow-sm sm:text-sm border-gray-300 rounded-md px-3 py-2 border" />
                  <div *ngIf="visitDate?.invalid && visitDate?.touched" class="mt-1 text-sm text-red-600">Visit date is required</div>
                </div>
                <div>
                  <label for="chief_complaint" class="block text-sm font-medium text-gray-700">Chief Complaint *</label>
                  <textarea id="chief_complaint" formControlName="chief_complaint" rows="2" placeholder="Reason for the visit, main symptoms..." class="mt-1 focus:ring-indigo-500 focus:border-indigo-500 block w-full shadow-sm sm:text-sm border-gray-300 rounded-md px-3 py-2 border"></textarea>
                  <div *ngIf="chiefComplaint?.invalid && chiefComplaint?.touched" class="mt-1 text-sm text-red-600">Chief complaint is required</div>
                </div>
                <div>
                  <label for="diagnosis" class="block text-sm font-medium text-gray-700">Diagnosis *</label>
                  <textarea id="diagnosis" formControlName="diagnosis" rows="3" placeholder="Enter diagnosis..." class="mt-1 focus:ring-indigo-500 focus:border-indigo-500 block w-full shadow-sm sm:text-sm border-gray-300 rounded-md px-3 py-2 border"></textarea>
                  <div *ngIf="diagnosis?.invalid && diagnosis?.touched" class="mt-1 text-sm text-red-600">Diagnosis is required</div>
                </div>
                <div>
                  <label for="notes" class="block text-sm font-medium text-gray-700">Notes</label>
                  <textarea id="notes" formControlName="notes" rows="3" placeholder="Additional notes..." class="mt-1 focus:ring-indigo-500 focus:border-indigo-500 block w-full shadow-sm sm:text-sm border-gray-300 rounded-md px-3 py-2 border"></textarea>
                </div>
                <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div>
                    <label for="weight" class="block text-sm font-medium text-gray-700">Weight (kg)</label>
                    <input type="number" step="0.1" min="0" id="weight" formControlName="weight" class="mt-1 focus:ring-indigo-500 focus:border-indigo-500 block w-full shadow-sm sm:text-sm border-gray-300 rounded-md px-3 py-2 border" />
                  </div>
                  <div>
                    <label for="temperature" class="block text-sm font-medium text-gray-700">Temperature (°C)</label>
                    <input type="number" step="0.1" min="0" id="temperature" formControlName="temperature" class="mt-1 focus:ring-indigo-500 focus:border-indigo-500 block w-full shadow-sm sm:text-sm border-gray-300 rounded-md px-3 py-2 border" />
                  </div>
                  <div>
                    <label for="heart_rate" class="block text-sm font-medium text-gray-700">Heart Rate (bpm)</label>
                    <input type="number" min="0" id="heart_rate" formControlName="heart_rate" class="mt-1 focus:ring-indigo-500 focus:border-indigo-500 block w-full shadow-sm sm:text-sm border-gray-300 rounded-md px-3 py-2 border" />
                  </div>
                  <div>
                    <label for="respiratory_rate" class="block text-sm font-medium text-gray-700">Resp. Rate (/min)</label>
                    <input type="number" min="0" id="respiratory_rate" formControlName="respiratory_rate" class="mt-1 focus:ring-indigo-500 focus:border-indigo-500 block w-full shadow-sm sm:text-sm border-gray-300 rounded-md px-3 py-2 border" />
                  </div>
                </div>
              </div>

              <div class="px-4 py-3 bg-gray-50 text-right sm:px-6 space-x-2">
                <a routerLink="/medical-records" class="inline-flex justify-center py-2 px-4 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50">Cancel</a>
                <button type="submit" [disabled]="medicalRecordForm.invalid || isLoading" class="inline-flex justify-center py-2 px-4 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50">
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
export class MedicalRecordFormComponent implements OnInit {
  medicalRecordForm: FormGroup;
  pets: Pet[] = [];
  isEditMode = false;
  medicalRecordId?: number;
  isLoading = false;
  errorMessage = '';

  constructor(
    private fb: FormBuilder,
    private route: ActivatedRoute,
    private router: Router,
    private medicalRecordService: MedicalRecordService,
    private petService: PetService
  ) {
    this.medicalRecordForm = this.fb.group({
      pet_id: ['', Validators.required],
      date: ['', Validators.required],
      chief_complaint: ['', Validators.required],
      diagnosis: ['', Validators.required],
      notes: [''],
      weight: ['', Validators.min(0)],
      temperature: ['', Validators.min(0)],
      heart_rate: ['', Validators.min(0)],
      respiratory_rate: ['', Validators.min(0)],
      appointment_id: ['']
    });
  }

  ngOnInit(): void {
    this.loadPets();

    const id = this.route.snapshot.paramMap.get('id');
    const queryPetId = this.route.snapshot.queryParamMap.get('pet_id');

    if (queryPetId) {
      this.medicalRecordForm.patchValue({ pet_id: Number(queryPetId) });
    }

    if (id) {
      this.isEditMode = true;
      this.medicalRecordId = Number(id);
      this.loadMedicalRecord(this.medicalRecordId);
    }
  }

  loadPets(): void {
    this.petService.getAllPets().subscribe(pets => this.pets = pets);
  }

  loadMedicalRecord(id: number): void {
    this.medicalRecordService.getMedicalRecordById(id).subscribe(record => {
      // 0 is the backend's "not recorded" for vitals
      const vital = (n?: number) => n ? n : '';
      this.medicalRecordForm.patchValue({
        pet_id: record.pet_id,
        date: apiDateToInput(record.date),
        chief_complaint: record.chief_complaint,
        diagnosis: record.diagnosis ?? '',
        notes: record.notes ?? '',
        weight: vital(record.weight),
        temperature: vital(record.temperature),
        heart_rate: vital(record.heart_rate),
        respiratory_rate: vital(record.respiratory_rate),
        appointment_id: record.appointment_id || ''
      });
    });
  }

  onSubmit(): void {
    if (this.medicalRecordForm.invalid) return;
    this.isLoading = true;
    this.errorMessage = '';

    const v = this.medicalRecordForm.value;
    // Empty number inputs must be left out: Go cannot decode "" into a number
    const num = (x: unknown) => x === '' || x === null || x === undefined ? undefined : Number(x);
    const recordData: MedicalRecord = {
      pet_id: Number(v.pet_id),
      appointment_id: num(v.appointment_id),
      date: dateInputToApi(v.date)!,
      chief_complaint: v.chief_complaint,
      diagnosis: v.diagnosis,
      notes: v.notes,
      weight: num(v.weight),
      temperature: num(v.temperature),
      heart_rate: num(v.heart_rate),
      respiratory_rate: num(v.respiratory_rate)
    };

    const operation = this.isEditMode
      ? this.medicalRecordService.updateMedicalRecord(this.medicalRecordId!, recordData)
      : this.medicalRecordService.createMedicalRecord(recordData);

    operation.subscribe({
      next: () => this.router.navigate(['/medical-records']),
      error: (error) => {
        this.errorMessage = error?.error?.message || 'Failed to save medical record';
        this.isLoading = false;
      }
    });
  }

  get petId() { return this.medicalRecordForm.get('pet_id'); }
  get visitDate() { return this.medicalRecordForm.get('date'); }
  get chiefComplaint() { return this.medicalRecordForm.get('chief_complaint'); }
  get diagnosis() { return this.medicalRecordForm.get('diagnosis'); }
}
