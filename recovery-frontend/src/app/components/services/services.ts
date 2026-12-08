import { Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { MatSortModule, Sort } from '@angular/material/sort';
import { MatTableModule } from '@angular/material/table';
import { finalize } from 'rxjs';
import { Service } from '../../models/service';
import { ServicesApi } from '../../services/services-api';
import { Auth } from '../../services/auth';
import { ConfirmDialog } from '../confirm-dialog/confirm-dialog';
import { apiError } from '../../shared/form-helpers';

type ServiceStatus = 'ready' | 'pending' | 'unknown';

@Component({
  selector: 'app-services',
  imports: [
    RouterLink,
    DatePipe,
    FormsModule,
    MatButtonModule,
    MatButtonToggleModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatProgressBarModule,
    MatSelectModule,
    MatSortModule,
    MatTableModule,
  ],
  templateUrl: './services.html',
  styleUrl: './services.css',
})
export class Services implements OnInit {
  private readonly api = inject(ServicesApi);
  private readonly destroyRef = inject(DestroyRef);
  private readonly dialog = inject(MatDialog);
  protected readonly auth = inject(Auth);
  protected readonly actionError = signal('');
  protected readonly deletingId = signal<number | null>(null);

  protected readonly services = signal<Service[]>([]);
  protected readonly isLoading = signal(false);
  protected readonly errorMessage = signal('');
  protected readonly search = signal('');
  protected readonly statusFilter = signal<ServiceStatus | 'all'>('all');
  protected readonly view = signal<'table' | 'cards'>('table');
  protected readonly sort = signal<Sort>({ active: 'name', direction: 'asc' });
  protected readonly columns = [
    'id',
    'name',
    'defaultPriority',
    'replicas',
    'status',
    'observedAt',
    'actions',
  ];
  protected readonly statusLabels = {
    ready: 'Готов',
    pending: 'Требует восстановления',
    unknown: 'Нет наблюдений',
  };

  protected readonly visibleServices = computed(() => {
    const query = this.search().trim().toLowerCase();
    const status = this.statusFilter();
    const { active, direction } = this.sort();
    const filtered = this.services().filter((service) => {
      const text = (service.name + ' ' + (service.description ?? '')).toLowerCase();
      return text.includes(query) && (status === 'all' || this.statusOf(service) === status);
    });

    if (!direction) {
      return filtered;
    }

    return filtered.sort((first, second) => {
      const left = this.sortValue(first, active);
      const right = this.sortValue(second, active);

      if (left === null) return right === null ? 0 : 1;
      if (right === null) return -1;

      const comparison =
        typeof left === 'string' && typeof right === 'string'
          ? left.localeCompare(right, 'ru', { numeric: true, sensitivity: 'base' })
          : Number(left) - Number(right);

      return direction === 'asc' ? comparison : -comparison;
    });
  });

  ngOnInit(): void {
    this.loadServices();
  }

  protected loadServices(): void {
    if (this.isLoading()) return;

    this.isLoading.set(true);
    this.errorMessage.set('');

    this.api
      .getAll()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isLoading.set(false)),
      )
      .subscribe({
        next: (services) => this.services.set(services),
        error: (error: HttpErrorResponse) => {
          if (error.status === 0) {
            this.errorMessage.set('Не удалось связаться с сервером.');
          } else if (error.status === 401) {
            this.errorMessage.set('Войди в систему снова.');
          } else {
            this.errorMessage.set('Не удалось загрузить сервисы. Попробуй ещё раз.');
          }
        },
      });
  }

  protected statusOf(service: Service): ServiceStatus {
    if (service.readyReplicas === null) return 'unknown';
    return service.readyReplicas >= service.desiredReplicas ? 'ready' : 'pending';
  }

  protected resetFilters(): void {
    this.search.set('');
    this.statusFilter.set('all');
  }

  protected deleteService(service: Service): void {
    if (this.deletingId() !== null) return;
    this.dialog
      .open(ConfirmDialog, {
        data: { title: 'Удалить сервис?', message: service.name, confirmText: 'Удалить' },
      })
      .afterClosed()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((confirmed) => {
        if (!confirmed) return;
        this.deletingId.set(service.id);
        this.actionError.set('');
        this.api
          .delete(service.id)
          .pipe(
            takeUntilDestroyed(this.destroyRef),
            finalize(() => this.deletingId.set(null)),
          )
          .subscribe({
            next: () =>
              this.services.update((services) => services.filter((item) => item.id !== service.id)),
            error: (error) => this.actionError.set(apiError(error)),
          });
      });
  }

  private sortValue(service: Service, column: string): string | number | null {
    switch (column) {
      case 'id':
        return service.id;
      case 'defaultPriority':
        return service.defaultPriority;
      case 'readyReplicas':
        return service.readyReplicas;
      case 'observedAt':
        return service.observedAt === null ? null : Date.parse(service.observedAt);
      default:
        return service.name;
    }
  }
}
