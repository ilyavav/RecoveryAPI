import { Component, DestroyRef, inject, OnInit, signal, ViewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSort, MatSortModule } from '@angular/material/sort';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatDialog } from '@angular/material/dialog';
import { finalize, forkJoin } from 'rxjs';
import { ServiceDependency } from '../../models/service-dependency';
import { DependenciesApi } from '../../services/dependencies-api';
import { ServicesApi } from '../../services/services-api';
import { Auth } from '../../services/auth';
import { ConfirmDialog } from '../confirm-dialog/confirm-dialog';
import { apiError } from '../../shared/form-helpers';

type DependencyRow = ServiceDependency & { serviceName: string; dependsOnServiceName: string };

@Component({
  selector: 'app-dependencies',
  imports: [
    FormsModule,
    RouterLink,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatProgressBarModule,
    MatSortModule,
    MatTableModule,
  ],
  templateUrl: './dependencies.html',
  styleUrl: './dependencies.css',
})
export class Dependencies implements OnInit {
  private readonly api = inject(DependenciesApi);
  private readonly servicesApi = inject(ServicesApi);
  private readonly dialog = inject(MatDialog);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly auth = inject(Auth);
  protected readonly rows = new MatTableDataSource<DependencyRow>([]);
  protected readonly columns = ['id', 'serviceName', 'dependsOnServiceName', 'actions'];
  protected readonly isLoading = signal(false);
  protected readonly errorMessage = signal('');
  protected readonly actionError = signal('');
  protected readonly busy = signal(false);
  protected search = '';

  @ViewChild(MatSort) set sort(sort: MatSort | undefined) {
    if (sort) this.rows.sort = sort;
  }

  ngOnInit(): void {
    this.load();
  }

  protected filter(value: string): void {
    this.search = value;
    this.rows.filter = value.trim().toLowerCase();
  }

  protected load(): void {
    if (this.isLoading()) return;
    this.isLoading.set(true);
    this.errorMessage.set('');
    forkJoin({ dependencies: this.api.getAll(), services: this.servicesApi.getAll() })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isLoading.set(false)),
      )
      .subscribe({
        next: ({ dependencies, services }) => {
          const names = new Map(services.map((service) => [service.id, service.name]));
          this.rows.data = dependencies.map((dependency) => ({
            ...dependency,
            serviceName: names.get(dependency.serviceId) ?? 'Сервис #' + dependency.serviceId,
            dependsOnServiceName:
              names.get(dependency.dependsOnServiceId) ??
              'Сервис #' + dependency.dependsOnServiceId,
          }));
        },
        error: (error) => this.errorMessage.set(apiError(error)),
      });
  }

  protected deleteDependency(row: DependencyRow): void {
    if (this.busy()) return;
    this.dialog
      .open(ConfirmDialog, {
        data: {
          title: 'Удалить зависимость?',
          message: row.serviceName + ' → ' + row.dependsOnServiceName,
          confirmText: 'Удалить',
        },
      })
      .afterClosed()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((confirmed) => {
        if (!confirmed) return;
        this.busy.set(true);
        this.actionError.set('');
        this.api
          .delete(row.id)
          .pipe(
            takeUntilDestroyed(this.destroyRef),
            finalize(() => this.busy.set(false)),
          )
          .subscribe({
            next: () => {
              this.rows.data = this.rows.data.filter((item) => item.id !== row.id);
            },
            error: (error) => this.actionError.set(apiError(error)),
          });
      });
  }
}
