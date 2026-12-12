import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { apiDateTimeToInput, dateTimeInputToApi } from '../../../core/utils/date.util';
import { AppointmentService } from '../../../core/services/appointment.service';
import { PetService } from '../../../core/services/pet.service';
import { VeterinarianService } from '../../../services/veterinarian.service';
import { Appointment, AppointmentStatus, APPOINTMENT_STATUSES, Pet, Veterinarian } from '../../../models';

@Component({
  selector: 'app-appointment-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  template: `
    <div class="px-4 sm:px-6 lg:px-8 py-8">
      <div class="md:grid md:grid-cols-3 md:gap-6">
        <div class="md:col-span-1">
          <h3 class="text-lg font-medium leading-6 text-gray-900">{{ isEditMode ? 'Edit Appointment' : 'Schedule Appointment' }}</h3>
          <p class="mt-1 text-sm text-gray-600">{{ isEditMode ? 'Update appointment details' : 'Schedule a new appointment for a pet' }}</p>
        </div>

        <div class="mt-5 md:mt-0 md:col-span-2">
          <form [formGroup]="appointmentForm" (ngSubmit)="onSubmit()">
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
                  <label for="veterinarian_id" class="block text-sm font-medium text-gray-700">Veterinarian *</label>
                  <select id="veterinarian_id" formControlName="veterinarian_id" class="mt-1 block w-full py-2 px-3 border border-gray-300 bg-white rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm">
                    <option value="">Select veterinarian</option>
                    <option *ngFor="let vet of veterinarians" [value]="vet.id">Dr. {{ vet.name }} - {{ vet.specialty }}</option>
                  </select>
                  <div *ngIf="veterinarianId?.invalid && veterinarianId?.touched" class="mt-1 text-sm text-red-600">Veterinarian is required</div>
                </div>

                <div class="grid grid-cols-3 gap-4">
                  <div>
                    <label for="date" class="block text-sm font-medium text-gray-700">Date *</label>
                    <input type="date" id="date" formControlName="date" class="mt-1 focus:ring-indigo-500 focus:border-indigo-500 block w-full shadow-sm sm:text-sm border-gray-300 rounded-md px-3 py-2 border" />
                    <div *ngIf="date?.invalid && date?.touched" class="mt-1 text-sm text-red-600">Date is required</div>
                  </div>
                  <div>
                    <label for="time" class="block text-sm font-medium text-gray-700">Time *</label>
                    <input type="time" id="time" formControlName="time" class="mt-1 focus:ring-indigo-500 focus:border-indigo-500 block w-full shadow-sm sm:text-sm border-gray-300 rounded-md px-3 py-2 border" />
                    <div *ngIf="time?.invalid && time?.touched" class="mt-1 text-sm text-red-600">Time is required</div>
                  </div>
                  <div>
                    <label for="duration" class="block text-sm font-medium text-gray-700">Duration (min) *</label>
                    <input type="number" id="duration" formControlName="duration" min="15" max="480" step="15" class="mt-1 focus:ring-indigo-500 focus:border-indigo-500 block w-full shadow-sm sm:text-sm border-gray-300 rounded-md px-3 py-2 border" />
                    <div *ngIf="duration?.invalid && duration?.touched" class="mt-1 text-sm text-red-600">15 to 480 minutes</div>
                  </div>
                </div>
                <div *ngIf="isEditMode">
                  <label for="status" class="block text-sm font-medium text-gray-700">Status</label>
                  <select id="status" formControlName="status" class="mt-1 block w-full py-2 px-3 border border-gray-300 bg-white rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm">
                    <option *ngFor="let s of statuses" [value]="s">{{ s.replace('_', ' ') | titlecase }}</option>
                  </select>
                </div>
                <div>
                  <label for="reason" class="block text-sm font-medium text-gray-700">Reason for Appointment *</label>
                  <textarea id="reason" formControlName="reason" rows="3" placeholder="Describe the reason for this appointment..." class="mt-1 focus:ring-indigo-500 focus:border-indigo-500 block w-full shadow-sm sm:text-sm border-gray-300 rounded-md px-3 py-2 border"></textarea>
                  <div *ngIf="reason?.invalid && reason?.touched" class="mt-1 text-sm text-red-600">Reason is required (at least 5 characters)</div>
                </div>
                <div>
                  <label for="notes" class="block text-sm font-medium text-gray-700">Notes</label>
                  <textarea id="notes" formControlName="notes" rows="2" class="mt-1 focus:ring-indigo-500 focus:border-indigo-500 block w-full shadow-sm sm:text-sm border-gray-300 rounded-md px-3 py-2 border"></textarea>
                </div>
              </div>

              <div class="px-4 py-3 bg-gray-50 text-right sm:px-6 space-x-2">
                <a routerLink="/appointments" class="inline-flex justify-center py-2 px-4 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50">Cancel</a>
                <button type="submit" [disabled]="appointmentForm.invalid || isLoading" class="inline-flex justify-center py-2 px-4 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50">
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
export class AppointmentFormComponent implements OnInit {
  appointmentForm: FormGroup;
  pets: Pet[] = [];
  veterinarians: Veterinarian[] = [];
  statuses = APPOINTMENT_STATUSES;
  isEditMode = false;
  appointmentId?: number;
  isLoading = false;
  errorMessage = '';

  constructor(
    private fb: FormBuilder,
    private route: ActivatedRoute,
    private router: Router,
    private appointmentService: AppointmentService,
    private petService: PetService,
    private veterinarianService: VeterinarianService
  ) {
    this.appointmentForm = this.fb.group({
      pet_id: ['', Validators.required],
      veterinarian_id: ['', Validators.required],
      date: ['', Validators.required],
      time: ['', Validators.required],
      duration: [30, [Validators.required, Validators.min(15), Validators.max(480)]],
      status: ['scheduled' as AppointmentStatus],
      reason: ['', [Validators.required, Validators.minLength(5)]],
      notes: ['']
    });
  }

  ngOnInit(): void {
    this.loadPets();
    this.loadVeterinarians();

    const id = this.route.snapshot.paramMap.get('id');
    const queryPetId = this.route.snapshot.queryParamMap.get('pet_id');

    if (queryPetId) {
      this.appointmentForm.patchValue({ pet_id: Number(queryPetId) });
    }

    if (id) {
      this.isEditMode = true;
      this.appointmentId = Number(id);
      this.loadAppointment(this.appointmentId);
    }
  }

  loadPets(): void {
    this.petService.getAllPets().subscribe(pets => this.pets = pets);
  }

  loadVeterinarians(): void {
    this.veterinarianService.getAllVeterinarians().subscribe(vets => this.veterinarians = vets);
  }

  loadAppointment(id: number): void {
    this.appointmentService.getAppointmentById(id).subscribe(appointment => {
      // datetime-local format "YYYY-MM-DDTHH:mm" in the user's time zone
      const [date, time] = apiDateTimeToInput(appointment.appointment_date).split('T');
      this.appointmentForm.patchValue({
        pet_id: appointment.pet_id,
        veterinarian_id: appointment.veterinarian_id,
        date: date ?? '',
        time: time ?? '',
        duration: appointment.duration || 30,
        status: appointment.status || 'scheduled',
        reason: appointment.reason,
        notes: appointment.notes ?? ''
      });
    });
  }

  onSubmit(): void {
    if (this.appointmentForm.invalid) return;
    this.errorMessage = '';

    const formValue = this.appointmentForm.value;
    const petId = Number(formValue.pet_id);
    // The backend requires the owner's client_id and checks it matches the pet
    const pet = this.pets.find(p => p.pet_id === petId);
    if (!pet) {
      this.errorMessage = 'Selected pet not found';
      return;
    }

    this.isLoading = true;
    const appointmentData: Appointment = {
      pet_id: petId,
      client_id: pet.client_id,
      veterinarian_id: Number(formValue.veterinarian_id),
      // date + time are local; send UTC
      appointment_date: dateTimeInputToApi(`${formValue.date}T${formValue.time}`)!,
      duration: Number(formValue.duration),
      status: formValue.status,
      reason: formValue.reason,
      notes: formValue.notes
    };

    const operation = this.isEditMode
      ? this.appointmentService.updateAppointment(this.appointmentId!, appointmentData)
      : this.appointmentService.createAppointment(appointmentData);

    operation.subscribe({
      next: () => this.router.navigate(['/appointments']),
      error: (error) => {
        this.errorMessage = error?.error?.message || 'Failed to save appointment';
        this.isLoading = false;
      }
    });
  }

  get petId() { return this.appointmentForm.get('pet_id'); }
  get veterinarianId() { return this.appointmentForm.get('veterinarian_id'); }
  get date() { return this.appointmentForm.get('date'); }
  get time() { return this.appointmentForm.get('time'); }
  get duration() { return this.appointmentForm.get('duration'); }
  get reason() { return this.appointmentForm.get('reason'); }
}
