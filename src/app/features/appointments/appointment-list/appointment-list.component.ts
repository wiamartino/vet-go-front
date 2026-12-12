import { Component, OnInit, inject } from '@angular/core';
import { PermissionService } from '../../../core/auth/permission.service';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { forkJoin } from 'rxjs';
import { AppointmentService } from '../../../core/services/appointment.service';
import { PetService } from '../../../core/services/pet.service';
import { Appointment, AppointmentStatus } from '../../../models';

@Component({
  selector: 'app-appointment-list',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <div class="px-4 sm:px-6 lg:px-8 py-8">
      <div class="sm:flex sm:items-center">
        <div class="sm:flex-auto">
          <h1 class="text-2xl font-semibold text-gray-900">Appointments</h1>
          <p class="mt-2 text-sm text-gray-700">Schedule and manage appointments</p>
        </div>
        <div class="mt-4 sm:mt-0">
          <a *ngIf="perm.canWrite('appointments')" routerLink="/appointments/new" class="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700">
            Schedule Appointment
          </a>
        </div>
      </div>
      <div *ngIf="isLoading" class="flex justify-center py-12">
        <div class="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>
      <div *ngIf="!isLoading" class="mt-8 flex flex-col">
        <div class="-my-2 -mx-4 overflow-x-auto sm:-mx-6 lg:-mx-8">
          <div class="inline-block min-w-full py-2 align-middle md:px-6 lg:px-8">
            <div class="overflow-hidden shadow ring-1 ring-black ring-opacity-5 md:rounded-lg">
              <table class="min-w-full divide-y divide-gray-300">
                <thead class="bg-gray-50">
                  <tr>
                    <th class="py-3.5 pl-4 pr-3 text-left text-sm font-semibold text-gray-900 sm:pl-6">Date</th>
                    <th class="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">Pet</th>
                    <th class="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">Veterinarian</th>
                    <th class="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">Reason</th>
                    <th class="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">Status</th>
                    <th class="relative py-3.5 pl-3 pr-4 sm:pr-6"><span class="sr-only">Actions</span></th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-gray-200 bg-white">
                  <tr *ngFor="let appointment of appointments" class="hover:bg-gray-50">
                    <td class="whitespace-nowrap py-4 pl-4 pr-3 text-sm font-medium text-gray-900 sm:pl-6">
                      {{ appointment.appointment_date | date:'medium' }}
                      <span class="block text-xs font-normal text-gray-500">{{ appointment.duration || 30 }} min</span>
                    </td>
                    <td class="whitespace-nowrap px-3 py-4 text-sm text-gray-500">{{ petMap.get(appointment.pet_id) || 'Unknown' }}</td>
                    <td class="whitespace-nowrap px-3 py-4 text-sm text-gray-500">{{ appointment.veterinarian?.name || '—' }}</td>
                    <td class="px-3 py-4 text-sm text-gray-500 max-w-xs truncate">{{ appointment.reason }}</td>
                    <td class="whitespace-nowrap px-3 py-4 text-sm">
                      <span [class]="statusClass(appointment.status)">{{ (appointment.status || 'scheduled').replace('_', ' ') | titlecase }}</span>
                    </td>
                    <td class="relative whitespace-nowrap py-4 pl-3 pr-4 text-right text-sm font-medium sm:pr-6">
                      <a *ngIf="(canEdit(appointment)) && perm.canWrite('appointments')" [routerLink]="['/appointments', appointment.id, 'edit']" class="text-indigo-600 hover:text-indigo-900 mr-4">Edit</a>
                      <button *ngIf="perm.canDelete('appointments')" (click)="deleteAppointment(appointment.id!)" class="text-red-600 hover:text-red-900">Delete</button>
                    </td>
                  </tr>
                  <tr *ngIf="appointments.length === 0">
                    <td colspan="6" class="py-8 text-center text-sm text-gray-500">No appointments found</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  `
})
export class AppointmentListComponent implements OnInit {
  /** What the signed-in staff member's role may do; used by the template. */
  readonly perm = inject(PermissionService);
  appointments: Appointment[] = [];
  petMap = new Map<number, string>();
  isLoading = true;

  constructor(
    private appointmentService: AppointmentService,
    private petService: PetService
  ) { }

  ngOnInit(): void {
    forkJoin({
      appointments: this.appointmentService.getAllAppointments(),
      pets: this.petService.getAllPets()
    }).subscribe({
      next: ({ appointments, pets }) => {
        this.appointments = [...appointments].sort((a, b) => a.appointment_date.localeCompare(b.appointment_date));
        pets.forEach(p => this.petMap.set(p.pet_id!, p.name));
        this.isLoading = false;
      },
      error: () => this.isLoading = false
    });
  }

  /** The backend refuses updates to completed or cancelled appointments. */
  canEdit(appointment: Appointment): boolean {
    return appointment.status !== 'completed' && appointment.status !== 'cancelled';
  }

  statusClass(status?: AppointmentStatus): string {
    const base = 'inline-flex rounded-full px-2 text-xs font-semibold leading-5';
    switch (status) {
      case 'completed': return `${base} bg-green-100 text-green-800`;
      case 'cancelled':
      case 'no_show': return `${base} bg-gray-100 text-gray-800`;
      case 'in_progress':
      case 'confirmed': return `${base} bg-blue-100 text-blue-800`;
      default: return `${base} bg-yellow-100 text-yellow-800`;
    }
  }

  deleteAppointment(id: number): void {
    if (!confirm('Are you sure you want to delete this appointment?')) return;
    this.appointmentService.deleteAppointment(id).subscribe({
      next: () => this.appointments = this.appointments.filter(a => a.id !== id)
    });
  }
}
