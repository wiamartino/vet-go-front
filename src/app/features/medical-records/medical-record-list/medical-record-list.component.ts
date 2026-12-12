import { Component, OnInit, inject } from '@angular/core';
import { PermissionService } from '../../../core/auth/permission.service';
import { forkJoin } from 'rxjs';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { formatApiDate } from '../../../core/utils/date.util';
import { MedicalRecordService } from '../../../core/services/medical-record.service';
import { PetService } from '../../../core/services/pet.service';
import { MedicalRecord } from '../../../models';

@Component({
  selector: 'app-medical-record-list',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <div class="px-4 sm:px-6 lg:px-8 py-8">
      <div class="sm:flex sm:items-center">
        <div class="sm:flex-auto">
          <h1 class="text-2xl font-semibold text-gray-900">Medical Records</h1>
          <p class="mt-2 text-sm text-gray-700">Visit history, diagnoses and vitals</p>
        </div>
        <div class="mt-4 sm:mt-0">
          <a *ngIf="perm.canWrite('medical-records')" routerLink="/medical-records/new" class="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700">
            Add Record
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
                    <th class="py-3.5 pl-4 pr-3 text-left text-sm font-semibold text-gray-900 sm:pl-6">Pet</th>
                    <th class="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">Visit Date</th>
                    <th class="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">Chief Complaint</th>
                    <th class="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">Diagnosis</th>
                    <th class="relative py-3.5 pl-3 pr-4 sm:pr-6"><span class="sr-only">Actions</span></th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-gray-200 bg-white">
                  <tr *ngFor="let record of records" class="hover:bg-gray-50">
                    <td class="whitespace-nowrap py-4 pl-4 pr-3 text-sm font-medium text-gray-900 sm:pl-6">{{ getPetName(record) }}</td>
                    <td class="whitespace-nowrap px-3 py-4 text-sm text-gray-500">{{ formatDate(record.date) }}</td>
                    <td class="px-3 py-4 text-sm text-gray-500 max-w-xs truncate">{{ record.chief_complaint }}</td>
                    <td class="px-3 py-4 text-sm text-gray-500 max-w-xs truncate">{{ record.diagnosis }}</td>
                    <td class="relative whitespace-nowrap py-4 pl-3 pr-4 text-right text-sm font-medium sm:pr-6">
                      <a *ngIf="perm.canWrite('medical-records')" [routerLink]="['/medical-records', record.id, 'edit']" class="text-indigo-600 hover:text-indigo-900">Edit</a>
                    </td>
                  </tr>
                  <tr *ngIf="records.length === 0">
                    <td colspan="5" class="py-8 text-center text-sm text-gray-500">No medical records found</td>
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
export class MedicalRecordListComponent implements OnInit {
  /** What the signed-in staff member's role may do; used by the template. */
  readonly perm = inject(PermissionService);
  records: MedicalRecord[] = [];
  petMap = new Map<number, string>();
  isLoading = true;

  constructor(
    private service: MedicalRecordService,
    private petService: PetService
  ) {}

  ngOnInit(): void {
    forkJoin({
      records: this.service.getAllMedicalRecords(),
      pets: this.petService.getAllPets()
    }).subscribe({
      next: ({ records, pets }) => {
        this.records = records;
        pets.forEach(p => this.petMap.set(p.pet_id!, p.name));
        this.isLoading = false;
      },
      error: () => this.isLoading = false
    });
  }

  getPetName(record: MedicalRecord): string {
    return this.petMap.get(record.pet_id) || 'Unknown';
  }

  formatDate(date: string | undefined): string {
    return formatApiDate(date);
  }
}
