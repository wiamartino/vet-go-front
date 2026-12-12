import { Component, OnInit, inject } from '@angular/core';
import { PermissionService } from '../../../core/auth/permission.service';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { formatApiDate } from '../../../core/utils/date.util';
import { InvoiceService } from '../../../core/services/invoice.service';
import { ClientService } from '../../../core/services/client.service';
import { Invoice, Client } from '../../../models';

@Component({
  selector: 'app-invoice-list',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule],
  template: `
    <div class="px-4 sm:px-6 lg:px-8 py-8">
      <!-- Header -->
      <div class="sm:flex sm:items-center">
        <div class="sm:flex-auto">
          <h1 class="text-2xl font-semibold text-gray-900">Invoices</h1>
          <p class="mt-2 text-sm text-gray-700">Manage all invoices for appointments.</p>
        </div>
        <div class="mt-4 sm:mt-0 sm:ml-16 sm:flex-none">
          <a *ngIf="perm.canWrite('invoices')" routerLink="/invoices/new" class="inline-flex items-center justify-center rounded-md border border-transparent bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2">
            Create Invoice
          </a>
        </div>
      </div>

      <!-- Stats Cards -->
      <div class="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2">
        <div class="bg-white overflow-hidden shadow rounded-lg">
          <div class="p-5">
            <div class="flex items-center">
              <div class="flex-shrink-0">
                <svg class="h-6 w-6 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              </div>
              <div class="ml-5 w-0 flex-1">
                <dl>
                  <dt class="text-sm font-medium text-gray-500 truncate">Total Invoices</dt>
                  <dd class="text-lg font-semibold text-gray-900">{{ invoices.length }}</dd>
                </dl>
              </div>
            </div>
          </div>
        </div>
        <div class="bg-white overflow-hidden shadow rounded-lg">
          <div class="p-5">
            <div class="flex items-center">
              <div class="flex-shrink-0">
                <svg class="h-6 w-6 text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div class="ml-5 w-0 flex-1">
                <dl>
                  <dt class="text-sm font-medium text-gray-500 truncate">Total Billed / Outstanding</dt>
                  <dd class="text-lg font-semibold text-green-600">{{ totalAmount | currency }} <span class="text-sm font-normal text-gray-500">/ {{ outstanding | currency }}</span></dd>
                </dl>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Filters -->
      <div class="mt-6 flex flex-col sm:flex-row gap-4">
        <div class="flex-1 max-w-md">
          <label for="search" class="sr-only">Search invoices</label>
          <div class="relative">
            <div class="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
              <svg class="h-5 w-5 text-gray-400" viewBox="0 0 20 20" fill="currentColor">
                <path fill-rule="evenodd" d="M9 3.5a5.5 5.5 0 100 11 5.5 5.5 0 000-11zM2 9a7 7 0 1112.452 4.391l3.328 3.329a.75.75 0 11-1.06 1.06l-3.329-3.328A7 7 0 012 9z" clip-rule="evenodd" />
              </svg>
            </div>
            <input
              type="text"
              id="search"
              [(ngModel)]="searchQuery"
              (ngModelChange)="onFilter()"
              class="block w-full rounded-md border-gray-300 pl-10 pr-3 py-2 border focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
              placeholder="Search by invoice # or client name..."
            />
          </div>
        </div>
      </div>

      <!-- Loading State -->
      <div *ngIf="isLoading" class="flex justify-center py-12">
        <div class="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>

      <!-- Error Message -->
      <div *ngIf="errorMessage" class="mt-6 rounded-md bg-red-50 p-4">
        <div class="flex">
          <div class="flex-shrink-0">
            <svg class="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
              <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.28 7.22a.75.75 0 00-1.06 1.06L8.94 10l-1.72 1.72a.75.75 0 101.06 1.06L10 11.06l1.72 1.72a.75.75 0 101.06-1.06L11.06 10l1.72-1.72a.75.75 0 00-1.06-1.06L10 8.94 8.28 7.22z" clip-rule="evenodd" />
            </svg>
          </div>
          <div class="ml-3">
            <p class="text-sm text-red-800">{{ errorMessage }}</p>
          </div>
        </div>
      </div>

      <!-- Table -->
      <div *ngIf="!isLoading" class="mt-8 flex flex-col">
        <div class="-my-2 -mx-4 overflow-x-auto sm:-mx-6 lg:-mx-8">
          <div class="inline-block min-w-full py-2 align-middle md:px-6 lg:px-8">
            <div class="overflow-hidden shadow ring-1 ring-black ring-opacity-5 md:rounded-lg">
              <table class="min-w-full divide-y divide-gray-300">
                <thead class="bg-gray-50">
                  <tr>
                    <th scope="col" class="py-3.5 pl-4 pr-3 text-left text-sm font-semibold text-gray-900 sm:pl-6">Invoice #</th>
                    <th scope="col" class="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">Client</th>
                    <th scope="col" class="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">Issued</th>
                    <th scope="col" class="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">Due</th>
                    <th scope="col" class="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">Total</th>
                    <th scope="col" class="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">Balance</th>
                    <th scope="col" class="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">Status</th>
                    <th scope="col" class="relative py-3.5 pl-3 pr-4 sm:pr-6">
                      <span class="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-gray-200 bg-white">
                  <tr *ngIf="filteredInvoices.length === 0">
                    <td colspan="8" class="py-12 text-center text-sm text-gray-500">
                      <svg class="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                      </svg>
                      <p class="mt-2">No invoices found</p>
                      <a *ngIf="perm.canWrite('invoices')" routerLink="/invoices/new" class="mt-2 inline-block text-indigo-600 hover:text-indigo-500">Create an invoice</a>
                    </td>
                  </tr>
                  <tr *ngFor="let invoice of filteredInvoices" class="hover:bg-gray-50">
                    <td class="whitespace-nowrap py-4 pl-4 pr-3 text-sm font-medium text-gray-900 sm:pl-6">
                      {{ invoiceNumber(invoice) }}
                    </td>
                    <td class="whitespace-nowrap px-3 py-4 text-sm text-gray-500">
                      {{ getClientName(invoice.client_id) }}
                    </td>
                    <td class="whitespace-nowrap px-3 py-4 text-sm text-gray-500">
                      {{ formatDate(invoice.issue_date) }}
                    </td>
                    <td class="whitespace-nowrap px-3 py-4 text-sm text-gray-500">
                      {{ formatDate(invoice.due_date) }}
                    </td>
                    <td class="whitespace-nowrap px-3 py-4 text-sm font-medium text-gray-900">
                      {{ (invoice.total_amount || 0) | currency }}
                    </td>
                    <td class="whitespace-nowrap px-3 py-4 text-sm text-gray-500">
                      {{ (invoice.balance || 0) | currency }}
                    </td>
                    <td class="whitespace-nowrap px-3 py-4 text-sm">
                      <span [class]="statusClass(invoice.status)">{{ (invoice.status || 'pending') | titlecase }}</span>
                    </td>
                    <td class="relative whitespace-nowrap py-4 pl-3 pr-4 text-right text-sm font-medium sm:pr-6">
                      <a *ngIf="(isEditable(invoice)) && perm.canWrite('invoices')" [routerLink]="['/invoices', invoice.id, 'edit']" class="text-indigo-600 hover:text-indigo-900 mr-4">Edit</a>
                      <button *ngIf="(isEditable(invoice)) && perm.canWrite('invoices')" (click)="cancelInvoice(invoice)" class="text-gray-600 hover:text-gray-900 mr-4">Cancel</button>
                      <button *ngIf="(isDeletable(invoice)) && perm.canDelete('invoices')" (click)="deleteInvoice(invoice)" class="text-red-600 hover:text-red-900" [disabled]="deletingId === invoice.id">
                        {{ deletingId === invoice.id ? 'Deleting...' : 'Delete' }}
                      </button>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      <!-- Summary -->
      <div *ngIf="!isLoading && filteredInvoices.length > 0" class="mt-4 text-sm text-gray-500">
        Showing {{ filteredInvoices.length }} of {{ invoices.length }} invoices
      </div>
    </div>

    <!-- Delete Confirmation Modal -->
    <div *ngIf="invoiceToDelete" class="fixed inset-0 z-50 overflow-y-auto">
      <div class="flex min-h-screen items-center justify-center px-4 pt-4 pb-20 text-center sm:block sm:p-0">
        <div class="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity" (click)="cancelDelete()"></div>
        <div class="inline-block align-bottom bg-white rounded-lg px-4 pt-5 pb-4 text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full sm:p-6">
          <div class="sm:flex sm:items-start">
            <div class="mx-auto flex-shrink-0 flex items-center justify-center h-12 w-12 rounded-full bg-red-100 sm:mx-0 sm:h-10 sm:w-10">
              <svg class="h-6 w-6 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
            <div class="mt-3 text-center sm:mt-0 sm:ml-4 sm:text-left">
              <h3 class="text-lg leading-6 font-medium text-gray-900">Delete Invoice</h3>
              <div class="mt-2">
                <p class="text-sm text-gray-500">Are you sure you want to delete invoice {{ invoiceNumber(invoiceToDelete) }}? This action cannot be undone.</p>
              </div>
            </div>
          </div>
          <div class="mt-5 sm:mt-4 sm:flex sm:flex-row-reverse">
            <button type="button" (click)="confirmDelete()" [disabled]="deletingId !== null" class="w-full inline-flex justify-center rounded-md border border-transparent shadow-sm px-4 py-2 bg-red-600 text-base font-medium text-white hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 sm:ml-3 sm:w-auto sm:text-sm disabled:opacity-50">
              {{ deletingId !== null ? 'Deleting...' : 'Delete' }}
            </button>
            <button type="button" (click)="cancelDelete()" class="mt-3 w-full inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-white text-base font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 sm:mt-0 sm:w-auto sm:text-sm">
              Cancel
            </button>
          </div>
        </div>
      </div>
    </div>
  `
})
export class InvoiceListComponent implements OnInit {
  /** What the signed-in staff member's role may do; used by the template. */
  readonly perm = inject(PermissionService);
  invoices: Invoice[] = [];
  filteredInvoices: Invoice[] = [];
  clients: Client[] = [];
  clientMap: Map<number, Client> = new Map();
  isLoading = true;
  errorMessage = '';
  searchQuery = '';
  invoiceToDelete: Invoice | null = null;
  deletingId: number | null = null;

  constructor(
    private invoiceService: InvoiceService,
    private clientService: ClientService
  ) {}

  ngOnInit(): void {
    this.loadInvoices();
  }

  /** Billed total, excluding cancelled invoices. */
  get totalAmount(): number {
    return this.invoices
      .filter(i => i.status !== 'cancelled')
      .reduce((sum, i) => sum + (i.total_amount || 0), 0);
  }

  get outstanding(): number {
    return this.invoices
      .filter(i => i.status !== 'cancelled')
      .reduce((sum, i) => sum + (i.balance || 0), 0);
  }

  invoiceNumber(invoice: Invoice): string {
    return invoice.invoice_number || `#${invoice.id}`;
  }

  /** The backend refuses changes to paid or cancelled invoices. */
  isEditable(invoice: Invoice): boolean {
    return invoice.status !== 'paid' && invoice.status !== 'cancelled';
  }

  /** The backend refuses to delete paid invoices or ones with payments. */
  isDeletable(invoice: Invoice): boolean {
    return invoice.status !== 'paid' && !(invoice.payments?.length);
  }

  statusClass(status?: string): string {
    const base = 'inline-flex rounded-full px-2 text-xs font-semibold leading-5';
    switch (status) {
      case 'paid': return `${base} bg-green-100 text-green-800`;
      case 'partial': return `${base} bg-blue-100 text-blue-800`;
      case 'overdue': return `${base} bg-red-100 text-red-800`;
      case 'cancelled': return `${base} bg-gray-100 text-gray-800`;
      default: return `${base} bg-yellow-100 text-yellow-800`;
    }
  }

  cancelInvoice(invoice: Invoice): void {
    if (!invoice.id || !confirm(`Cancel invoice ${this.invoiceNumber(invoice)}?`)) return;
    this.invoiceService.cancelInvoice(invoice.id).subscribe({
      next: () => {
        invoice.status = 'cancelled';
      },
      error: (error) => this.errorMessage = error?.error?.message || 'Failed to cancel invoice'
    });
  }

  loadInvoices(): void {
    this.isLoading = true;
    this.errorMessage = '';
    
    forkJoin({
      invoices: this.invoiceService.getAllInvoices(),
      clients: this.clientService.getAllClients()
    }).subscribe({
      next: ({ invoices, clients }) => {
        this.invoices = invoices;
        this.filteredInvoices = invoices;
        this.clients = clients;
        this.clientMap = new Map(clients.map(c => [c.client_id!, c]));
        this.isLoading = false;
      },
      error: (error) => {
        this.errorMessage = error?.error?.message || 'Failed to load invoices';
        this.isLoading = false;
      }
    });
  }

  onFilter(): void {
    let result = this.invoices;

    // Filter by search query
    if (this.searchQuery.trim()) {
      const query = this.searchQuery.toLowerCase();
      result = result.filter(invoice => {
        const clientName = this.getClientName(invoice.client_id).toLowerCase();
        return (invoice.invoice_number || '').toLowerCase().includes(query) ||
          invoice.id?.toString().includes(query) ||
          clientName.includes(query);
      });
    }

    this.filteredInvoices = result;
  }

  formatDate(date: string | undefined): string {
    return formatApiDate(date);
  }

  getClientName(clientId: number | undefined): string {
    if (!clientId) return 'N/A';
    const client = this.clientMap.get(clientId);
    if (!client) return 'N/A';
    return `${client.first_name || ''} ${client.last_name || ''}`.trim() || 'N/A';
  }

  deleteInvoice(invoice: Invoice): void {
    this.invoiceToDelete = invoice;
  }

  cancelDelete(): void {
    this.invoiceToDelete = null;
  }

  confirmDelete(): void {
    if (!this.invoiceToDelete?.id) return;

    this.deletingId = this.invoiceToDelete.id;

    this.invoiceService.deleteInvoice(this.invoiceToDelete.id).subscribe({
      next: () => {
        this.invoices = this.invoices.filter(i => i.id !== this.deletingId);
        this.filteredInvoices = this.filteredInvoices.filter(i => i.id !== this.deletingId);
        this.invoiceToDelete = null;
        this.deletingId = null;
      },
      error: (error) => {
        this.errorMessage = error?.error?.message || 'Failed to delete invoice';
        this.invoiceToDelete = null;
        this.deletingId = null;
      }
    });
  }
}
