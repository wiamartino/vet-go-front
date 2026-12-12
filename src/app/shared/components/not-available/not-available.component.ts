import { Component, Input } from '@angular/core';

/**
 * Shown when the API gateway answers 501 for a resource that has not been
 * migrated to a microservice yet (treatments, medications, vaccinations and
 * surgeries in vet-go-microservices).
 */
@Component({
  selector: 'app-not-available',
  standalone: true,
  template: `
    <div class="mt-8 rounded-md bg-yellow-50 border-l-4 border-yellow-400 p-4">
      <p class="text-sm font-medium text-yellow-800">{{ resource }} are not available yet</p>
      <p class="mt-1 text-sm text-yellow-700">
        The backend's API gateway does not serve {{ resource.toLowerCase() }} yet. This page will work once the
        service that owns them is migrated.
      </p>
    </div>
  `
})
export class NotAvailableComponent {
  @Input({ required: true }) resource!: string;
}
