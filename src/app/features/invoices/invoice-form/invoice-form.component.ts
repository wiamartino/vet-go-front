import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormArray, FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { apiDateToInput, dateInputToApi } from '../../../core/utils/date.util';
import { InvoiceService } from '../../../core/services/invoice.service';
import { AppointmentService } from '../../../core/services/appointment.service';
import { ClientService } from '../../../core/services/client.service';
import { PetService } from '../../../core/services/pet.service';
import {
  Invoice, InvoiceItem, InvoiceItemType, InvoiceUpdate, INVOICE_ITEM_TYPES,
  Appointment, Client, Pet
} from '../../../models';

const INPUT = 'mt-1 focus:ring-indigo-500 focus:border-indigo-500 block w-full shadow-sm sm:text-sm border-gray-300 rounded-md px-3 py-2 border disabled:bg-gray-100';

/**
 * Invoices in billing-service: a client, one of the client's pets, an
 * optional appointment, issue/due dates and at least one line item. Totals,
 * paid amount, balance and status are computed by the backend. Once created,
 * only the due date, notes, appointment and items can be changed, and not
 * after the invoice is paid or cancelled.
 */
@Component({
  selector: 'app-invoice-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  template: `
    <div class="px-4 sm:px-6 lg:px-8 py-8">
      <div class="md:grid md:grid-cols-3 md:gap-6">
        <div class="md:col-span-1">
          <h3 class="text-lg font-medium leading-6 text-gray-900">{{ isEditMode ? 'Edit Invoice' : 'Create Invoice' }}</h3>
          <p class="mt-1 text-sm text-gray-600">{{ isEditMode ? 'Update due date, notes and line items' : 'Bill a client for a pet\\'s care' }}</p>
          <p *ngIf="invoice?.invoice_number" class="mt-4 text-sm text-gray-900 font-medium">{{ invoice?.invoice_number }}</p>
          <p *ngIf="invoice?.status" class="mt-1 text-sm text-gray-600">Status: {{ invoice?.status | titlecase }}</p>
        </div>

        <div class="mt-5 md:mt-0 md:col-span-2">
          <form [formGroup]="invoiceForm" (ngSubmit)="onSubmit()">
            <div class="shadow sm:rounded-md sm:overflow-hidden">
              <div class="px-4 py-5 bg-white space-y-6 sm:p-6">
                <div *ngIf="errorMessage" class="rounded-md bg-red-50 p-4">
                  <p class="text-sm text-red-800">{{ errorMessage }}</p>
                </div>
                <div *ngIf="isLocked" class="rounded-md bg-yellow-50 p-4">
                  <p class="text-sm text-yellow-800">This invoice is {{ invoice?.status }} and can no longer be changed.</p>
                </div>

                <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label for="client_id" class="block text-sm font-medium text-gray-700">Client *</label>
                    <select id="client_id" formControlName="client_id" (change)="onClientChange()" class="${INPUT} bg-white">
                      <option value="">Select client</option>
                      <option *ngFor="let client of clients" [value]="client.client_id">
                        {{ client.first_name }} {{ client.last_name }}
                      </option>
                    </select>
                    <div *ngIf="clientId?.invalid && clientId?.touched" class="mt-1 text-sm text-red-600">Client is required</div>
                  </div>

                  <div>
                    <label for="pet_id" class="block text-sm font-medium text-gray-700">Pet *</label>
                    <select id="pet_id" formControlName="pet_id" (change)="onPetChange()" class="${INPUT} bg-white">
                      <option value="">{{ clientPets.length ? 'Select pet' : 'Select a client first' }}</option>
                      <option *ngFor="let pet of clientPets" [value]="pet.pet_id">{{ pet.name }} ({{ pet.species }})</option>
                    </select>
                    <div *ngIf="petId?.invalid && petId?.touched" class="mt-1 text-sm text-red-600">Pet is required</div>
                  </div>
                </div>

                <div>
                  <label for="appointment_id" class="block text-sm font-medium text-gray-700">Appointment</label>
                  <select id="appointment_id" formControlName="appointment_id" class="${INPUT} bg-white">
                    <option value="">None</option>
                    <option *ngFor="let appointment of petAppointments" [value]="appointment.id">
                      {{ appointment.appointment_date | date:'medium' }} - {{ appointment.reason }}
                    </option>
                  </select>
                </div>

                <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label for="issue_date" class="block text-sm font-medium text-gray-700">Issue Date *</label>
                    <input type="date" id="issue_date" formControlName="issue_date" class="${INPUT}" />
                    <div *ngIf="issueDate?.invalid && issueDate?.touched" class="mt-1 text-sm text-red-600">Issue date is required</div>
                  </div>
                  <div>
                    <label for="due_date" class="block text-sm font-medium text-gray-700">Due Date *</label>
                    <input type="date" id="due_date" formControlName="due_date" class="${INPUT}" />
                    <div *ngIf="dueDate?.invalid && dueDate?.touched" class="mt-1 text-sm text-red-600">Due date is required</div>
                  </div>
                </div>

                <div>
                  <div class="flex items-center justify-between">
                    <span class="block text-sm font-medium text-gray-700">Items *</span>
                    <button type="button" (click)="addItem()" [disabled]="isLocked" class="text-sm font-medium text-indigo-600 hover:text-indigo-900 disabled:opacity-50">+ Add item</button>
                  </div>
                  <div formArrayName="items" class="mt-2 space-y-3">
                    <div *ngFor="let item of items.controls; let i = index" [formGroupName]="i" class="grid grid-cols-12 gap-2 items-end">
                      <div class="col-span-12 sm:col-span-4">
                        <label class="block text-xs text-gray-500" [for]="'item-desc-' + i">Description</label>
                        <input type="text" [id]="'item-desc-' + i" formControlName="description" class="${INPUT}" />
                      </div>
                      <div class="col-span-5 sm:col-span-3">
                        <label class="block text-xs text-gray-500" [for]="'item-type-' + i">Type</label>
                        <select [id]="'item-type-' + i" formControlName="item_type" class="${INPUT} bg-white">
                          <option *ngFor="let t of itemTypes" [value]="t">{{ t | titlecase }}</option>
                        </select>
                      </div>
                      <div class="col-span-2 sm:col-span-1">
                        <label class="block text-xs text-gray-500" [for]="'item-qty-' + i">Qty</label>
                        <input type="number" [id]="'item-qty-' + i" formControlName="quantity" min="1" class="${INPUT}" />
                      </div>
                      <div class="col-span-3 sm:col-span-2">
                        <label class="block text-xs text-gray-500" [for]="'item-price-' + i">Unit price</label>
                        <input type="number" [id]="'item-price-' + i" formControlName="unit_price" min="0" step="0.01" class="${INPUT}" />
                      </div>
                      <div class="col-span-2 sm:col-span-2 flex items-center justify-end gap-2 pb-2">
                        <span class="text-sm text-gray-700">{{ lineTotal(i) | currency }}</span>
                        <button type="button" (click)="removeItem(i)" [disabled]="items.length === 1 || isLocked" class="text-red-600 hover:text-red-900 disabled:opacity-30" aria-label="Remove item">✕</button>
                      </div>
                    </div>
                  </div>
                  <div *ngIf="items.invalid && items.touched" class="mt-1 text-sm text-red-600">Each item needs a description, a quantity of at least 1 and a price of 0 or more</div>
                  <div class="mt-3 text-right text-sm text-gray-900">Total: <span class="font-semibold">{{ total | currency }}</span></div>
                </div>

                <div>
                  <label for="notes" class="block text-sm font-medium text-gray-700">Notes</label>
                  <textarea id="notes" formControlName="notes" rows="2" class="${INPUT}"></textarea>
                </div>
              </div>

              <div class="px-4 py-3 bg-gray-50 text-right sm:px-6 space-x-2">
                <a routerLink="/invoices" class="inline-flex justify-center py-2 px-4 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50">Cancel</a>
                <button type="submit" [disabled]="invoiceForm.invalid || isLoading || isLocked" class="inline-flex justify-center py-2 px-4 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50">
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
export class InvoiceFormComponent implements OnInit {
  invoiceForm: FormGroup;
  clients: Client[] = [];
  pets: Pet[] = [];
  appointments: Appointment[] = [];
  itemTypes = INVOICE_ITEM_TYPES;
  invoice?: Invoice;
  isEditMode = false;
  invoiceId?: number;
  isLoading = false;
  errorMessage = '';

  constructor(
    private fb: FormBuilder,
    private route: ActivatedRoute,
    private router: Router,
    private invoiceService: InvoiceService,
    private appointmentService: AppointmentService,
    private clientService: ClientService,
    private petService: PetService
  ) {
    const today = new Date();
    const due = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 30);
    this.invoiceForm = this.fb.group({
      client_id: ['', Validators.required],
      pet_id: ['', Validators.required],
      appointment_id: [''],
      issue_date: [this.toInputDate(today), Validators.required],
      due_date: [this.toInputDate(due), Validators.required],
      notes: [''],
      items: this.fb.array([this.createItem()], Validators.minLength(1))
    });
  }

  ngOnInit(): void {
    this.clientService.getAllClients().subscribe(clients => this.clients = clients);
    this.petService.getAllPets().subscribe(pets => this.pets = pets);
    this.appointmentService.getAllAppointments().subscribe(appointments => this.appointments = appointments);

    const id = this.route.snapshot.paramMap.get('id');
    const queryClientId = this.route.snapshot.queryParamMap.get('client_id');
    const queryPetId = this.route.snapshot.queryParamMap.get('pet_id');
    const queryAppointmentId = this.route.snapshot.queryParamMap.get('appointment_id');

    if (queryClientId) this.invoiceForm.patchValue({ client_id: Number(queryClientId) });
    if (queryPetId) this.invoiceForm.patchValue({ pet_id: Number(queryPetId) });
    if (queryAppointmentId) this.invoiceForm.patchValue({ appointment_id: Number(queryAppointmentId) });

    if (id) {
      this.isEditMode = true;
      this.invoiceId = Number(id);
      // These cannot be changed after creation
      this.invoiceForm.get('client_id')!.disable();
      this.invoiceForm.get('pet_id')!.disable();
      this.invoiceForm.get('issue_date')!.disable();
      this.loadInvoice(this.invoiceId);
    }
  }

  get items(): FormArray {
    return this.invoiceForm.get('items') as FormArray;
  }

  /** Pets of the selected client. */
  get clientPets(): Pet[] {
    const clientId = Number(this.invoiceForm.getRawValue().client_id);
    return clientId ? this.pets.filter(p => p.client_id === clientId) : [];
  }

  /** Appointments of the selected pet. */
  get petAppointments(): Appointment[] {
    const petId = Number(this.invoiceForm.getRawValue().pet_id);
    return petId ? this.appointments.filter(a => a.pet_id === petId) : [];
  }

  get isLocked(): boolean {
    return this.invoice?.status === 'paid' || this.invoice?.status === 'cancelled';
  }

  get total(): number {
    return this.items.controls.reduce((sum, _, i) => sum + this.lineTotal(i), 0);
  }

  lineTotal(index: number): number {
    const { quantity, unit_price } = this.items.at(index).value;
    return (Number(quantity) || 0) * (Number(unit_price) || 0);
  }

  createItem(item?: Partial<InvoiceItem>): FormGroup {
    return this.fb.group({
      description: [item?.description ?? '', Validators.required],
      item_type: [item?.item_type ?? ('consultation' as InvoiceItemType), Validators.required],
      quantity: [item?.quantity ?? 1, [Validators.required, Validators.min(1)]],
      unit_price: [item?.unit_price ?? 0, [Validators.required, Validators.min(0)]]
    });
  }

  addItem(): void {
    this.items.push(this.createItem());
  }

  removeItem(index: number): void {
    if (this.items.length > 1) this.items.removeAt(index);
  }

  onClientChange(): void {
    this.invoiceForm.patchValue({ pet_id: '', appointment_id: '' });
  }

  onPetChange(): void {
    this.invoiceForm.patchValue({ appointment_id: '' });
  }

  loadInvoice(id: number): void {
    this.invoiceService.getInvoiceById(id).subscribe({
      next: (invoice) => {
        this.invoice = invoice;
        this.items.clear();
        (invoice.items?.length ? invoice.items : [undefined]).forEach(item => this.items.push(this.createItem(item)));
        this.invoiceForm.patchValue({
          client_id: invoice.client_id,
          pet_id: invoice.pet_id,
          appointment_id: invoice.appointment_id ?? '',
          issue_date: apiDateToInput(invoice.issue_date),
          due_date: apiDateToInput(invoice.due_date),
          notes: invoice.notes ?? ''
        });
        if (this.isLocked) this.invoiceForm.disable();
      },
      error: () => this.errorMessage = 'Failed to load invoice'
    });
  }

  onSubmit(): void {
    if (this.invoiceForm.invalid || this.isLocked) return;
    this.isLoading = true;
    this.errorMessage = '';

    const v = this.invoiceForm.getRawValue();
    const items: InvoiceItem[] = v.items.map((item: InvoiceItem) => ({
      description: item.description,
      item_type: item.item_type,
      quantity: Number(item.quantity),
      unit_price: Number(item.unit_price)
    }));
    const appointmentId = v.appointment_id ? Number(v.appointment_id) : undefined;

    let operation;
    if (this.isEditMode) {
      const update: InvoiceUpdate = {
        due_date: dateInputToApi(v.due_date),
        notes: v.notes,
        appointment_id: appointmentId,
        items
      };
      operation = this.invoiceService.updateInvoice(this.invoiceId!, update);
    } else {
      const invoice: Invoice = {
        client_id: Number(v.client_id),
        pet_id: Number(v.pet_id),
        appointment_id: appointmentId,
        issue_date: dateInputToApi(v.issue_date)!,
        due_date: dateInputToApi(v.due_date)!,
        notes: v.notes,
        items
      };
      operation = this.invoiceService.createInvoice(invoice);
    }

    operation.subscribe({
      next: () => this.router.navigate(['/invoices']),
      error: (error) => {
        this.errorMessage = error?.error?.message || 'Failed to save invoice';
        this.isLoading = false;
      }
    });
  }

  private toInputDate(d: Date): string {
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }

  get clientId() { return this.invoiceForm.get('client_id'); }
  get petId() { return this.invoiceForm.get('pet_id'); }
  get issueDate() { return this.invoiceForm.get('issue_date'); }
  get dueDate() { return this.invoiceForm.get('due_date'); }
}
