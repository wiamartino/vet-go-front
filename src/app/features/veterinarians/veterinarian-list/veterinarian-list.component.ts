import { Component, OnInit, inject } from '@angular/core';
import { PermissionService } from '../../../core/auth/permission.service';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { VeterinarianService } from '../../../services/veterinarian.service';
import { Veterinarian } from '../../../models';

@Component({
  selector: 'app-veterinarian-list',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './veterinarian-list.component.html',
  styleUrls: ['./veterinarian-list.component.scss']
})
export class VeterinarianListComponent implements OnInit {
  /** What the signed-in staff member's role may do; used by the template. */
  readonly perm = inject(PermissionService);
  veterinarians: Veterinarian[] = [];
  isLoading = true;

  constructor(private veterinarianService: VeterinarianService) {}

  ngOnInit(): void {
    this.veterinarianService.getAllVeterinarians().subscribe({
      next: (data: Veterinarian[]) => {
        this.veterinarians = data;
        this.isLoading = false;
      },
      error: () => {
        this.isLoading = false;
      }
    });
  }
}