import { Component, OnInit, inject } from '@angular/core';
import { PermissionService } from '../../core/auth/permission.service';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { Observable, catchError, combineLatest, forkJoin, map, of } from 'rxjs';
import { ClientService } from '../../core/services/client.service';
import { AppointmentService } from '../../core/services/appointment.service';
import { VaccinationService } from '../../core/services/vaccination.service';
import { SurgeryService } from '../../core/services/surgery.service';
import { LoadingService } from '../../core/services/loading.service';
import { CancellableComponent } from '../../core/utils/request-cancellation.util';

interface DashboardStats {
  totalClients: number;
  appointmentsToday: number;
  /** null when the count could not be loaded. */
  vaccinationsDue: number | null;
  scheduledSurgeries: number | null;
}

/** Count the items, or null if the request fails, so one failing service doesn't blank the dashboard. */
function countOrNull<T>(source: Observable<T[]>): Observable<number | null> {
  return source.pipe(map(items => items.length), catchError(() => of(null)));
}

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.scss']
})
export class DashboardComponent extends CancellableComponent implements OnInit {
  /** What the signed-in staff member's role may do; used by the template. */
  readonly perm = inject(PermissionService);
  stats: DashboardStats = {
    totalClients: 0,
    appointmentsToday: 0,
    vaccinationsDue: 0,
    scheduledSurgeries: 0
  };
  
  isLoading = false;
  error: string | null = null;

  // Track loading states for individual sections
  loadingStates = {
    clients: false,
    appointments: false,
    vaccinations: false,
    surgeries: false
  };

  constructor(
    private clientService: ClientService,
    private appointmentService: AppointmentService,
    private vaccinationService: VaccinationService,
    private surgeryService: SurgeryService,
    public loadingService: LoadingService
  ) {
    super();
  }

  ngOnInit(): void {
    this.loadDashboardStats();
    this.subscribeToLoadingStates();
  }

  /**
   * Subscribe to loading states from services (auto-cancelled on destroy)
   */
  subscribeToLoadingStates(): void {
    // Subscribe to individual loading states
    this.autoCancel(this.loadingService.getLoading$('clients_list'))
      .subscribe(loading => this.loadingStates.clients = loading);

    this.autoCancel(this.loadingService.getLoading$('appointments_range'))
      .subscribe(loading => this.loadingStates.appointments = loading);

    // Update overall loading state
    this.autoCancel(combineLatest([
      this.loadingService.getLoading$('clients_list'),
      this.loadingService.getLoading$('appointments_range')
    ])).subscribe(([clients, appointments]) => {
      this.isLoading = clients || appointments;
    });
  }
  /**
   * Load dashboard statistics using cached data
   */
  loadDashboardStats(forceRefresh = false): void {
    this.error = null;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    this.autoCancel(forkJoin({
      clients: this.clientService.getAllClients(forceRefresh),
      appointments: this.appointmentService.getAppointmentsByDateRange(today.toISOString(), tomorrow.toISOString(), forceRefresh),
      // Not served by the microservices gateway yet: don't let them fail the whole dashboard
      vaccinationsDue: countOrNull(this.vaccinationService.getDueVaccinations()),
      scheduledSurgeries: countOrNull(this.surgeryService.getSurgeriesByStatus('scheduled'))
    })).subscribe({
      next: (data) => {
        this.stats = {
          totalClients: data.clients.length,
          appointmentsToday: data.appointments.length,
          vaccinationsDue: data.vaccinationsDue,
          scheduledSurgeries: data.scheduledSurgeries
        };
      },
      error: (error) => {
        this.error = error?.error?.message || error?.message || 'Error loading dashboard data';
        console.error('Error loading dashboard stats:', error);
      }
    });
  }

  /**
   * Refresh dashboard data
   */
  refresh(): void {
    this.loadDashboardStats(true);
  }

  /**
   * Check if any section is loading
   */
  isAnySectionLoading(): boolean {
    return Object.values(this.loadingStates).some(loading => loading);
  }
}
