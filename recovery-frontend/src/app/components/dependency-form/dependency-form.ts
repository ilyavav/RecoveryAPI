import { Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  NonNullableFormBuilder,
  ReactiveFormsModule,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSortModule, SortDirection } from '@angular/material/sort';
import { finalize, forkJoin, map, of } from 'rxjs';
import { Service } from '../../models/service';
import { ServiceDependency } from '../../models/service-dependency';
import { DependenciesApi } from '../../services/dependencies-api';
import { ServicesApi } from '../../services/services-api';
import { apiError } from '../../shared/form-helpers';

const differentServices: ValidatorFn = (control) =>
  control.get('serviceId')?.value === control.get('dependsOnServiceId')?.value
    ? { sameService: true }
    : null;

@Component({
  selector: 'app-dependency-form',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    MatFormFieldModule,
    MatSelectModule,
    MatProgressBarModule,
    MatSortModule,
  ],
  templateUrl: './dependency-form.html',
})
export class DependencyForm implements OnInit {
  private readonly builder = inject(NonNullableFormBuilder);
  private readonly api = inject(DependenciesApi);
  private readonly servicesApi = inject(ServicesApi);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly id = this.route.snapshot.paramMap.has('id')
    ? Number(this.route.snapshot.paramMap.get('id'))
    : null;
  protected readonly readOnly = this.route.snapshot.data['readOnly'] === true;
  protected readonly services = signal<Service[]>([]);
  protected readonly indirectServices = signal<number[]>([]);
  protected readonly sortDirection = signal<SortDirection>('asc');
  protected readonly sortedIndirectServices = computed(() => {
    const direction = this.sortDirection() === 'desc' ? -1 : 1;
    return [...this.indirectServices()].sort((left, right) =>
      this.nameOf(left).localeCompare(this.nameOf(right), 'ru', { numeric: true, sensitivity: 'base' }) * direction,
    );
  });
  protected readonly isLoading = signal(false);
  protected readonly isSaving = signal(false);
  protected readonly loadError = signal('');
  protected readonly errorMessage = signal('');
  protected readonly form = this.builder.group(
    {
      serviceId: [0, [Validators.required, Validators.min(1)]],
      dependsOnServiceId: [0, [Validators.required, Validators.min(1)]],
    },
    { validators: differentServices },
  );

  ngOnInit(): void {
    if (this.id !== null && (!Number.isInteger(this.id) || this.id <= 0)) {
      this.loadError.set('Зависимость не найдена.');
      return;
    }
    this.isLoading.set(true);
    forkJoin({
      services: this.servicesApi.getAll(),
      dependency: this.id === null ? of(null) : this.api.getById(this.id),
      dependencies: this.readOnly ? this.api.getAll() : of<ServiceDependency[]>([]),
    })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isLoading.set(false)),
      )
      .subscribe({
        next: ({ services, dependency, dependencies }) => {
          this.services.set(services);
          if (dependency) this.form.patchValue(dependency);
          if (dependency && this.readOnly) this.loadDependencyChain(dependency.serviceId, dependencies);
        },
        error: (error) => this.loadError.set(apiError(error)),
      });
  }

  protected nameOf(id: number): string {
    return this.services().find((service) => service.id === id)?.name ?? 'Сервис #' + id;
  }

  private loadDependencyChain(serviceId: number, dependencies: ServiceDependency[]): void {
    const visited = new Set([serviceId]);
    const pending = [serviceId];
    const directServices = new Set(
      dependencies.filter((dependency) => dependency.serviceId === serviceId)
        .map((dependency) => dependency.dependsOnServiceId),
    );

    for (let index = 0; index < pending.length; index++) {
      const current = pending[index];
      for (const dependency of dependencies.filter((item) => item.serviceId === current)) {
        if (!visited.has(dependency.dependsOnServiceId)) {
          visited.add(dependency.dependsOnServiceId);
          pending.push(dependency.dependsOnServiceId);
        }
      }
    }

    this.indirectServices.set(pending.slice(1).filter((id) => !directServices.has(id)));
  }

  protected save(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.isSaving() || this.readOnly) return;
    this.isSaving.set(true);
    this.errorMessage.set('');
    const id = this.id;
    const input = { id: id ?? 0, ...this.form.getRawValue() };
    const request =
      id === null
        ? this.api.create(input).pipe(map((saved) => saved.id))
        : this.api.update(id, input).pipe(map(() => id));
    request
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isSaving.set(false)),
      )
      .subscribe({
        next: (savedId) => {
          void this.router.navigate(['/dependencies', savedId]);
        },
        error: (error) => this.errorMessage.set(apiError(error)),
      });
  }
}
