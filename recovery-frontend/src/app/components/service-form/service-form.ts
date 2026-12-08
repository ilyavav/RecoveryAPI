import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { finalize, map } from 'rxjs';
import { ServicesApi } from '../../services/services-api';
import { apiError, integer, trimmedRequired } from '../../shared/form-helpers';

@Component({
  selector: 'app-service-form',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatProgressBarModule,
  ],
  templateUrl: './service-form.html',
  styleUrl: './service-form.css',
})
export class ServiceForm implements OnInit {
  private readonly builder = inject(NonNullableFormBuilder);
  private readonly api = inject(ServicesApi);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly id = this.route.snapshot.paramMap.has('id')
    ? Number(this.route.snapshot.paramMap.get('id'))
    : null;
  protected readonly isLoading = signal(false);
  protected readonly isSaving = signal(false);
  protected readonly loadError = signal('');
  protected readonly errorMessage = signal('');
  protected readonly form = this.builder.group({
    name: ['', trimmedRequired],
    description: [''],
    defaultPriority: [3, [Validators.required, Validators.min(1), Validators.max(5), integer]],
    desiredReplicas: [1, [Validators.required, Validators.min(0), integer]],
  });

  ngOnInit(): void {
    if (this.id === null) return;
    if (!Number.isInteger(this.id) || this.id <= 0) {
      this.loadError.set('Сервис не найден.');
      return;
    }
    this.isLoading.set(true);
    this.api
      .getById(this.id)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isLoading.set(false)),
      )
      .subscribe({
        next: (service) =>
          this.form.patchValue({ ...service, description: service.description ?? '' }),
        error: (error) => this.loadError.set(apiError(error)),
      });
  }

  protected save(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.isSaving()) return;
    this.isSaving.set(true);
    this.errorMessage.set('');
    const values = this.form.getRawValue();
    const input = {
      ...values,
      name: values.name.trim(),
      description: values.description.trim() || null,
    };
    const id = this.id;
    const request =
      id === null
        ? this.api.create(input).pipe(map((service) => service.id))
        : this.api.update(id, input).pipe(map(() => id));
    request
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isSaving.set(false)),
      )
      .subscribe({
        next: (savedId) => {
          void this.router.navigate(['/services', savedId]);
        },
        error: (error) => this.errorMessage.set(apiError(error)),
      });
  }
}
