import { Component, OnInit } from '@angular/core';
import { forkJoin } from 'rxjs';
import { CommonModule } from '@angular/common';
import { NotAvailableComponent } from '../../../shared/components/not-available/not-available.component';
import { RouterModule } from '@angular/router';
import { VaccinationService } from '../../../core/services/vaccination.service';
import { PetService } from '../../../core/services/pet.service';
import { Vaccination } from '../../../models';

@Component({
  selector: 'app-vaccination-list',
  standalone: true,
  imports: [NotAvailableComponent, CommonModule, RouterModule],
  template: `
    <div class="px-4 sm:px-6 lg:px-8 py-8">
      <div class="sm:flex sm:items-center">
        <div class="sm:flex-auto">
          <h1 class="text-2xl font-semibold text-gray-900">Vaccinations</h1>
          <p class="mt-2 text-sm text-gray-700">Track pet vaccinations and due dates</p>
        </div>
        <div class="mt-4 sm:mt-0">
          <a routerLink="/vaccinations/new" class="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700">
            Record Vaccination
          </a>
        </div>
      </div>
      <div *ngIf="isLoading" class="flex justify-center py-12">
        <div class="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>
      <app-not-available *ngIf="notAvailable" resource="Vaccinations" />
      <div *ngIf="!isLoading && !notAvailable" class="mt-8 space-y-4">
        <div *ngIf="overdueCount > 0" class="bg-red-50 border-l-4 border-red-400 p-4">
          <p class="text-sm text-red-700"><strong>{{ overdueCount }}</strong> overdue vaccinations require attention</p>
        </div>
        <div *ngIf="dueCount > 0" class="bg-yellow-50 border-l-4 border-yellow-400 p-4">
          <p class="text-sm text-yellow-700"><strong>{{ dueCount }}</strong> vaccinations due within 30 days</p>
        </div>
        <div class="bg-white shadow rounded-lg p-6">
          <p class="text-gray-600">{{ vaccinations.length }} vaccinations recorded</p>
        </div>
      </div>
      <div *ngIf="!isLoading && !notAvailable" class="mt-8 flex flex-col">
        <div class="-my-2 -mx-4 overflow-x-auto sm:-mx-6 lg:-mx-8">
          <div class="inline-block min-w-full py-2 align-middle md:px-6 lg:px-8">
            <div class="overflow-hidden shadow ring-1 ring-black ring-opacity-5 md:rounded-lg">
              <table class="min-w-full divide-y divide-gray-300">
                <thead class="bg-gray-50">
                  <tr>
                    <th class="py-3.5 pl-4 pr-3 text-left text-sm font-semibold text-gray-900 sm:pl-6">Pet</th>
                    <th class="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">Vaccine</th>
                    <th class="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">Date Administered</th>
                    <th class="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">Next Due</th>
                    <th class="relative py-3.5 pl-3 pr-4 sm:pr-6"><span class="sr-only">Actions</span></th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-gray-200 bg-white">
                  <tr *ngFor="let vaccination of vaccinations" class="hover:bg-gray-50">
                    <td class="whitespace-nowrap py-4 pl-4 pr-3 text-sm font-medium text-gray-900 sm:pl-6">{{ getPetName(vaccination.pet_id) }}</td>
                    <td class="whitespace-nowrap px-3 py-4 text-sm text-gray-500">{{ vaccination.vaccine_name }}</td>
                    <td class="whitespace-nowrap px-3 py-4 text-sm text-gray-500">{{ formatDate(vaccination.date_administered) }}</td>
                    <td class="whitespace-nowrap px-3 py-4 text-sm text-gray-500">{{ formatDate(vaccination.next_due_date) }}</td>
                    <td class="relative whitespace-nowrap py-4 pl-3 pr-4 text-right text-sm font-medium sm:pr-6">
                      <a [routerLink]="['/vaccinations', vaccination.vaccination_id, 'edit']" class="text-indigo-600 hover:text-indigo-900">Edit</a>
                    </td>
                  </tr>
                  <tr *ngIf="vaccinations.length === 0">
                    <td colspan="5" class="py-8 text-center text-sm text-gray-500">No vaccinations found</td>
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
export class VaccinationListComponent implements OnInit {
  vaccinations: Vaccination[] = [];
  dueCount = 0;
  overdueCount = 0;
  petMap = new Map<number, string>();
  isLoading = true;
  /** The gateway answered 501: not migrated to a microservice yet. */
  notAvailable = false;

  constructor(
    private vaccinationService: VaccinationService,
    private petService: PetService
  ) {}

  ngOnInit(): void {
    forkJoin({
      vaccinations: this.vaccinationService.getAllVaccinations(),
      pets: this.petService.getAllPets()
    }).subscribe({
      next: ({ vaccinations: data, pets }) => {
        this.vaccinations = data;
        pets.forEach(p => this.petMap.set(p.pet_id!, p.name));
        this.calculateDueCounts();
        this.isLoading = false;
      },
      error: (error) => {
        this.notAvailable = error?.status === 501;
        this.isLoading = false;
      }
    });
  }

  calculateDueCounts(): void {
    const today = new Date();
    const thirtyDays = new Date(today.getTime() + 30 * 24 * 60 * 60 * 1000);
    
    this.vaccinations.forEach(v => {
      const dueDate = new Date(v.next_due_date);
      if (Number.isNaN(dueDate.getTime())) return;
      if (dueDate < today) this.overdueCount++;
      else if (dueDate <= thirtyDays) this.dueCount++;
    });
  }

  getPetName(petId: number): string {
    return this.petMap.get(petId) || 'Unknown';
  }

  formatDate(date: string | Date): string {
    const d = new Date(date);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  }
}
