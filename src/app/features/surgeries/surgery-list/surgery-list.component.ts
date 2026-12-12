import { Component, OnInit } from '@angular/core';
import { forkJoin } from 'rxjs';
import { CommonModule } from '@angular/common';
import { NotAvailableComponent } from '../../../shared/components/not-available/not-available.component';
import { RouterModule } from '@angular/router';
import { SurgeryService } from '../../../core/services/surgery.service';
import { PetService } from '../../../core/services/pet.service';
import { Surgery } from '../../../models';

@Component({
  selector: 'app-surgery-list',
  standalone: true,
  imports: [NotAvailableComponent, CommonModule, RouterModule],
  template: `
    <div class="px-4 sm:px-6 lg:px-8 py-8">
      <div class="sm:flex sm:items-center">
        <div class="sm:flex-auto">
          <h1 class="text-2xl font-semibold text-gray-900">Surgeries</h1>
          <p class="mt-2 text-sm text-gray-700">Manage surgical procedures</p>
        </div>
        <div class="mt-4 sm:mt-0">
          <a routerLink="/surgeries/new" class="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700">
            Schedule Surgery
          </a>
        </div>
      </div>
      <div *ngIf="isLoading" class="flex justify-center py-12">
        <div class="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>
      <app-not-available *ngIf="notAvailable" resource="Surgeries" />
      <div *ngIf="!isLoading && !notAvailable" class="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-3">
        <div class="bg-white overflow-hidden shadow rounded-lg">
          <div class="px-4 py-5 sm:p-6">
            <dt class="text-sm font-medium text-gray-500">Scheduled</dt>
            <dd class="mt-1 text-3xl font-semibold text-gray-900">{{ statusCounts.scheduled }}</dd>
          </div>
        </div>
        <div class="bg-white overflow-hidden shadow rounded-lg">
          <div class="px-4 py-5 sm:p-6">
            <dt class="text-sm font-medium text-gray-500">In Progress</dt>
            <dd class="mt-1 text-3xl font-semibold text-blue-600">{{ statusCounts.in_progress }}</dd>
          </div>
        </div>
        <div class="bg-white overflow-hidden shadow rounded-lg">
          <div class="px-4 py-5 sm:p-6">
            <dt class="text-sm font-medium text-gray-500">Completed</dt>
            <dd class="mt-1 text-3xl font-semibold text-green-600">{{ statusCounts.completed }}</dd>
          </div>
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
                    <th class="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">Surgery Type</th>
                    <th class="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">Date</th>
                    <th class="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">Status</th>
                    <th class="relative py-3.5 pl-3 pr-4 sm:pr-6"><span class="sr-only">Actions</span></th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-gray-200 bg-white">
                  <tr *ngFor="let surgery of surgeries" class="hover:bg-gray-50">
                    <td class="whitespace-nowrap py-4 pl-4 pr-3 text-sm font-medium text-gray-900 sm:pl-6">{{ getPetName(surgery.pet_id) }}</td>
                    <td class="whitespace-nowrap px-3 py-4 text-sm text-gray-500">{{ surgery.surgery_type }}</td>
                    <td class="whitespace-nowrap px-3 py-4 text-sm text-gray-500">{{ formatDate(surgery.date) }}</td>
                    <td class="whitespace-nowrap px-3 py-4 text-sm text-gray-500">{{ surgery.status.replace('_', ' ') | titlecase }}</td>
                    <td class="relative whitespace-nowrap py-4 pl-3 pr-4 text-right text-sm font-medium sm:pr-6">
                      <a [routerLink]="['/surgeries', surgery.surgery_id, 'edit']" class="text-indigo-600 hover:text-indigo-900">Edit</a>
                    </td>
                  </tr>
                  <tr *ngIf="surgeries.length === 0">
                    <td colspan="5" class="py-8 text-center text-sm text-gray-500">No surgeries found</td>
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
export class SurgeryListComponent implements OnInit {
  surgeries: Surgery[] = [];
  statusCounts = { scheduled: 0, in_progress: 0, completed: 0 };
  petMap = new Map<number, string>();
  isLoading = true;
  /** The gateway answered 501: not migrated to a microservice yet. */
  notAvailable = false;

  constructor(
    private surgeryService: SurgeryService,
    private petService: PetService
  ) {}

  ngOnInit(): void {
    forkJoin({
      surgeries: this.surgeryService.getAllSurgeries(),
      pets: this.petService.getAllPets()
    }).subscribe({
      next: ({ surgeries: data, pets }) => {
        this.surgeries = data;
        pets.forEach(p => this.petMap.set(p.pet_id!, p.name));
        this.statusCounts = {
          scheduled: data.filter(s => s.status === 'scheduled').length,
          in_progress: data.filter(s => s.status === 'in_progress').length,
          completed: data.filter(s => s.status === 'completed').length
        };
        this.isLoading = false;
      },
      error: (error) => {
        this.notAvailable = error?.status === 501;
        this.isLoading = false;
      }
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
