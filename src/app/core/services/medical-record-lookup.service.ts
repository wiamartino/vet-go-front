import { Injectable } from '@angular/core';
import { Observable, forkJoin, map } from 'rxjs';
import { MedicalRecord } from '../../models';
import { formatApiDate } from '../utils/date.util';
import { MedicalRecordService } from './medical-record.service';
import { PetService } from './pet.service';

export interface MedicalRecordOption {
  id: number;
  petId: number;
  label: string;
}

/**
 * Treatments and medications belong to a medical record (a visit). This
 * builds readable labels for those records: "Rex · Dec 10, 2026 · Limping".
 */
@Injectable({
  providedIn: 'root'
})
export class MedicalRecordLookupService {
  constructor(
    private medicalRecordService: MedicalRecordService,
    private petService: PetService
  ) {}

  /** Newest visit first. */
  getOptions(): Observable<MedicalRecordOption[]> {
    return forkJoin({
      records: this.medicalRecordService.getAllMedicalRecords(),
      pets: this.petService.getAllPets()
    }).pipe(
      map(({ records, pets }) => {
        const petNames = new Map(pets.map(p => [p.pet_id!, p.name]));
        return [...records]
          .sort((a, b) => (b.date || '').localeCompare(a.date || ''))
          .map(r => ({ id: r.id!, petId: r.pet_id, label: this.label(r, petNames.get(r.pet_id)) }));
      })
    );
  }

  private label(record: MedicalRecord, petName?: string): string {
    return [petName || `Pet #${record.pet_id}`, formatApiDate(record.date), record.chief_complaint]
      .filter(Boolean)
      .join(' · ');
  }
}
