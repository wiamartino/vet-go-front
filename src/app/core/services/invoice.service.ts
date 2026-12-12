import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map, tap, BehaviorSubject } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Invoice, InvoiceUpdate, ApiResponse } from '../../models';
import { BaseStoreService } from './base-store.service';
import { LoadingService } from './loading.service';

@Injectable({
  providedIn: 'root'
})
export class InvoiceService extends BaseStoreService<Invoice[]> {
  private apiUrl = `${environment.apiUrl}/invoices`;
  private invoicesSubject = new BehaviorSubject<Invoice[]>([]);
  public invoices$ = this.invoicesSubject.asObservable();

  constructor(
    private http: HttpClient,
    private loadingService: LoadingService
  ) {
    super();
    this.defaultCacheConfig = {
      ttl: 5 * 60 * 1000, // 5 minutes cache
      enabled: true
    };
  }

  /**
   * Get all invoices
   * GET /api/v1/invoices
   */
  getAllInvoices(forceRefresh = false): Observable<Invoice[]> {
    const cacheKey = 'invoices_all';

    if (forceRefresh) {
      this.invalidateCache(cacheKey);
    }

    // The list endpoint pages with limit/offset (default limit 10); limit=0 returns all
    const request = this.http.get<ApiResponse<Invoice[]>>(`${this.apiUrl}?limit=0`)
      .pipe(
        map(response => response.data || []),
        tap(invoices => {
          this.invoicesSubject.next(invoices);
          this.setData(invoices);
        })
      );

    return this.fetchWithCacheAndLoading(cacheKey, request).pipe(
      this.loadingService.track('invoices_list')
    );
  }

  /**
   * Get invoice by ID
   * GET /api/v1/invoices/{id}
   */
  getInvoiceById(id: number, forceRefresh = false): Observable<Invoice> {
    const cacheKey = `invoice_${id}`;

    if (forceRefresh) {
      this.invalidateCache(cacheKey);
    }

    const request = this.http.get<ApiResponse<Invoice>>(`${this.apiUrl}/${id}`)
      .pipe(map(response => response.data!));

    return this.fetchWithCacheAndLoading(cacheKey, request, {
      ttl: 3 * 60 * 1000,
      enabled: true
    }).pipe(
      this.loadingService.track(`invoice_${id}`)
    );
  }

  /**
   * Get invoices of a client
   * GET /api/v1/clients/{id}/invoices
   */
  getInvoicesByClientId(clientId: number, forceRefresh = false): Observable<Invoice[]> {
    const cacheKey = `invoices_client_${clientId}`;

    if (forceRefresh) {
      this.invalidateCache(cacheKey);
    }

    const request = this.http.get<ApiResponse<Invoice[]>>(`${environment.apiUrl}/clients/${clientId}/invoices`)
      .pipe(map(response => response.data || []));

    return this.fetchWithCacheAndLoading(cacheKey, request).pipe(
      this.loadingService.track(`invoices_client_${clientId}`)
    );
  }

  /**
   * Get invoices issued within a date range (inclusive, "YYYY-MM-DD").
   * The billing service has no date filter, so this filters the full list.
   */
  getInvoicesByDateRange(startDate: string, endDate: string, forceRefresh = false): Observable<Invoice[]> {
    return this.getAllInvoices(forceRefresh).pipe(
      map(invoices => invoices.filter(invoice => {
        const issued = (invoice.issue_date || '').substring(0, 10);
        return issued >= startDate && issued <= endDate;
      }))
    );
  }

  /**
   * Create a new invoice
   * POST /api/v1/invoices
   */
  createInvoice(invoice: Invoice): Observable<Invoice> {
    return this.http.post<ApiResponse<Invoice>>(this.apiUrl, invoice)
      .pipe(
        this.loadingService.track('invoice_create'),
        map(response => response.data!),
        tap(newInvoice => {
          // Invalidate cache
          this.invalidateAllCache();
          
          // Update local state
          const currentInvoices = this.invoicesSubject.value;
          this.invoicesSubject.next([...currentInvoices, newInvoice]);
        })
      );
  }

  /**
   * Update an existing invoice. Only due date, notes, appointment and items
   * can change, and not once the invoice is paid or cancelled.
   * PUT /api/v1/invoices/{id}
   */
  updateInvoice(id: number, invoice: InvoiceUpdate): Observable<Invoice> {
    return this.http.put<ApiResponse<Invoice>>(`${this.apiUrl}/${id}`, invoice)
      .pipe(
        this.loadingService.track(`invoice_update_${id}`),
        map(response => response.data!),
        tap(updatedInvoice => {
          // Invalidate cache
          this.invalidateAllCache();
          
          // Update local state
          const currentInvoices = this.invoicesSubject.value;
          const index = currentInvoices.findIndex(i => i.id === id);
          if (index !== -1) {
            currentInvoices[index] = updatedInvoice;
            this.invoicesSubject.next([...currentInvoices]);
          }
        })
      );
  }

  /**
   * Delete an invoice
   * DELETE /api/v1/invoices/{id}
   */
  deleteInvoice(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`)
      .pipe(
        this.loadingService.track(`invoice_delete_${id}`),
        tap(() => {
          // Invalidate cache
          this.invalidateAllCache();
          
          // Update local state
          const currentInvoices = this.invoicesSubject.value;
          this.invoicesSubject.next(currentInvoices.filter(i => i.id !== id));
        })
      );
  }

  /**
   * Cancel an invoice (not possible once paid)
   * PATCH /api/v1/invoices/{id}/cancel
   */
  cancelInvoice(id: number): Observable<void> {
    return this.http.patch<void>(`${this.apiUrl}/${id}/cancel`, {})
      .pipe(
        this.loadingService.track(`invoice_cancel_${id}`),
        tap(() => {
          this.invalidateAllCache();
          const currentInvoices = this.invoicesSubject.value;
          this.invoicesSubject.next(currentInvoices.map(i => i.id === id ? { ...i, status: 'cancelled' } : i));
        })
      );
  }

  /**
   * Get current invoices from local state
   */
  getCurrentInvoices(): Invoice[] {
    return this.invoicesSubject.value;
  }

  /**
   * Calculate total amount from all invoices
   */
  getTotalAmount(): number {
    return this.getCurrentInvoices()
      .reduce((sum, invoice) => sum + (invoice.total_amount || 0), 0);
  }
}
