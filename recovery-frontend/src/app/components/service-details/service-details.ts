import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { finalize } from 'rxjs';
import { Service } from '../../models/service';
import { ServicesApi } from '../../services/services-api';
import { Auth } from '../../services/auth';
import { apiError, integer, localDateTime, pastDate } from '../../shared/form-helpers';

@Component({
  selector: 'app-service-details',
  imports: [
    DatePipe,
    RouterLink,
    ReactiveFormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatProgressBarModule,
  ],
  templateUrl: './service-details.html',
  styleUrl: './service-details.css',
})
export class ServiceDetails implements OnInit {
  private readonly api = inject(ServicesApi);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly auth = inject(Auth);
  protected readonly service = signal<Service | null>(null);
  protected readonly isLoading = signal(false);
  protected readonly isSaving = signal(false);
  protected readonly errorMessage = signal('');
  protected readonly observationError = signal('');
  protected readonly saved = signal(false);
  protected readonly observation = new FormGroup({
    readyReplicas: new FormControl<number | null>(null, [
      Validators.required,
      Validators.min(0),
      integer,
    ]),
    observedAt: new FormControl(localDateTime(), {
      nonNullable: true,
      validators: [Validators.required, pastDate],
    }),
  });

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (!Number.isInteger(id) || id <= 0) {
      this.errorMessage.set('Сервис не найден.');
      return;
    }
    this.isLoading.set(true);
    this.api
      .getById(id)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isLoading.set(false)),
      )
      .subscribe({
        next: (service) => {
          this.service.set(service);
          this.observation.controls.readyReplicas.setValue(service.readyReplicas);
        },
        error: (error) => this.errorMessage.set(apiError(error)),
      });
  }

  protected useCurrentTime(): void {
    this.observation.controls.observedAt.setValue(localDateTime());
  }

  protected saveObservation(): void {
    this.observation.markAllAsTouched();
    const service = this.service();
    const { readyReplicas, observedAt } = this.observation.getRawValue();
    if (!service || this.observation.invalid || readyReplicas === null || this.isSaving()) return;
    this.isSaving.set(true);
    this.observationError.set('');
    this.saved.set(false);
    this.api
      .observe(service.id, readyReplicas, new Date(observedAt).toISOString())
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isSaving.set(false)),
      )
      .subscribe({
        next: (updated) => {
          this.service.set(updated);
          this.saved.set(true);
        },
        error: (error) => this.observationError.set(apiError(error)),
      });
  }
}
