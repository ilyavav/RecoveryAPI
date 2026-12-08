import { Component, DestroyRef, inject, OnInit, signal, ViewChild } from '@angular/core';
import { DatePipe } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSort, MatSortModule } from '@angular/material/sort';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatTabsModule } from '@angular/material/tabs';
import { catchError, finalize, forkJoin, of, Subject, switchMap } from 'rxjs';
import { DependencyReport, RecoveryHistory, RecoveryStatistics } from '../../models/reports';
import { Service } from '../../models/service';
import { AttemptStatus, attemptStatusLabels } from '../../models/recovery';
import { ReportsApi } from '../../services/reports-api';
import { ServicesApi } from '../../services/services-api';
import { apiError } from '../../shared/form-helpers';

@Component({
  selector: 'app-reports',
  imports: [
    DatePipe,
    FormsModule,
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatProgressBarModule,
    MatSortModule,
    MatTableModule,
    MatTabsModule,
  ],
  templateUrl: './reports.html',
  styleUrl: './reports.css',
})
export class Reports implements OnInit {
  private readonly api = inject(ReportsApi);
  private readonly servicesApi = inject(ServicesApi);
  private readonly destroyRef = inject(DestroyRef);
  private readonly historyRequests = new Subject<number>();
  protected readonly services = signal<Service[]>([]);
  protected readonly dependencies = new MatTableDataSource<DependencyReport>([]);
  protected readonly statistics = new MatTableDataSource<RecoveryStatistics>([]);
  protected readonly history = new MatTableDataSource<RecoveryHistory>([]);
  protected readonly dependencyColumns = ['serviceName', 'dependsOnServiceName'];
  protected readonly statisticsColumns = [
    'serviceName',
    'attemptCount',
    'successfulCount',
    'failedCount',
  ];
  protected readonly historyColumns = [
    'id',
    'recoverySessionId',
    'status',
    'startedAt',
    'finishedAt',
    'errorMessage',
  ];
  protected readonly serviceControl = new FormControl<number | null>(null, Validators.required);
  protected readonly isLoading = signal(false);
  protected readonly errorMessage = signal('');
  protected readonly historyLoading = signal(false);
  protected readonly historyLoaded = signal(false);
  protected readonly historyError = signal('');
  protected statisticsSearch = '';

  @ViewChild('dependencySort') set dependencySort(sort: MatSort | undefined) {
    if (sort) this.dependencies.sort = sort;
  }
  @ViewChild('statisticsSort') set statisticsSort(sort: MatSort | undefined) {
    if (sort) this.statistics.sort = sort;
  }
  @ViewChild('historySort') set historySort(sort: MatSort | undefined) {
    if (sort) this.history.sort = sort;
  }

  ngOnInit(): void {
    this.statistics.filterPredicate = (row, filter) =>
      row.serviceName.toLowerCase().includes(filter);
    this.historyRequests
      .pipe(
        switchMap((serviceId) => {
          this.historyLoading.set(true);
          this.historyLoaded.set(false);
          this.historyError.set('');
          return this.api.history(serviceId).pipe(
            catchError((error) => {
              this.historyError.set(apiError(error));
              return of<RecoveryHistory[]>([]);
            }),
            finalize(() => this.historyLoading.set(false)),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((rows) => {
        this.history.data = rows;
        this.historyLoaded.set(true);
      });
    this.load();
  }

  protected label(value: AttemptStatus): string {
    return attemptStatusLabels[value];
  }
  protected filterStatistics(value: string): void {
    this.statisticsSearch = value;
    this.statistics.filter = value.trim().toLowerCase();
  }

  protected load(): void {
    if (this.isLoading()) return;
    this.isLoading.set(true);
    this.errorMessage.set('');
    forkJoin({
      dependencies: this.api.dependencies(),
      statistics: this.api.statistics(),
      services: this.servicesApi.getAll(),
    })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isLoading.set(false)),
      )
      .subscribe({
        next: (data) => {
          this.dependencies.data = data.dependencies;
          this.statistics.data = data.statistics;
          this.services.set(data.services);
          if (this.serviceControl.value !== null) this.loadHistory();
        },
        error: (error) => this.errorMessage.set(apiError(error)),
      });
  }

  protected loadHistory(): void {
    this.serviceControl.markAsTouched();
    const id = this.serviceControl.value;
    if (id !== null && this.serviceControl.valid) this.historyRequests.next(id);
  }
}
