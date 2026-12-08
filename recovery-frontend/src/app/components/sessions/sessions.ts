import { Component, DestroyRef, inject, OnInit, signal, ViewChild } from '@angular/core';
import { DatePipe } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSort, MatSortModule } from '@angular/material/sort';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { finalize } from 'rxjs';
import { RecoverySession, SessionStatus, sessionStatusLabels } from '../../models/recovery';
import { RecoveryApi } from '../../services/recovery-api';
import { Auth } from '../../services/auth';
import { ConfirmDialog } from '../confirm-dialog/confirm-dialog';
import { apiError } from '../../shared/form-helpers';

@Component({
  selector: 'app-sessions',
  imports: [
    DatePipe,
    FormsModule,
    RouterLink,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatProgressBarModule,
    MatSortModule,
    MatTableModule,
  ],
  templateUrl: './sessions.html',
  styleUrl: './sessions.css',
})
export class Sessions implements OnInit {
  private readonly api = inject(RecoveryApi);
  private readonly router = inject(Router);
  private readonly dialog = inject(MatDialog);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly auth = inject(Auth);
  protected readonly status = SessionStatus;
  protected readonly labels = sessionStatusLabels;
  protected readonly rows = new MatTableDataSource<RecoverySession>([]);
  protected readonly columns = ['id', 'status', 'createdAt', 'actions'];
  protected readonly isLoading = signal(false);
  protected readonly busy = signal(false);
  protected readonly errorMessage = signal('');
  protected readonly actionError = signal('');
  protected search = '';

  @ViewChild(MatSort) set sort(sort: MatSort | undefined) {
    if (sort) this.rows.sort = sort;
  }

  ngOnInit(): void {
    this.rows.filterPredicate = (row, filter) =>
      (row.id + ' ' + this.labels[row.status]).toLowerCase().includes(filter);
    this.load();
  }

  protected label(value: SessionStatus): string {
    return this.labels[value];
  }

  protected filter(value: string): void {
    this.search = value;
    this.rows.filter = value.trim().toLowerCase();
  }

  protected load(): void {
    if (this.isLoading()) return;
    this.isLoading.set(true);
    this.errorMessage.set('');
    this.api
      .sessions()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isLoading.set(false)),
      )
      .subscribe({
        next: (rows) => {
          this.rows.data = rows;
        },
        error: (error) => this.errorMessage.set(apiError(error)),
      });
  }

  protected create(): void {
    if (this.busy()) return;
    this.busy.set(true);
    this.actionError.set('');
    this.api
      .createSession()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.busy.set(false)),
      )
      .subscribe({
        next: (session) => {
          void this.router.navigate(['/sessions', session.id]);
        },
        error: (error) => this.actionError.set(apiError(error)),
      });
  }

  protected deleteSession(session: RecoverySession): void {
    if (this.busy()) return;
    this.dialog
      .open(ConfirmDialog, {
        data: {
          title: 'Удалить сессию?',
          message: 'Сессия #' + session.id + ' и её участники будут удалены.',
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
          .deleteSession(session.id)
          .pipe(
            takeUntilDestroyed(this.destroyRef),
            finalize(() => this.busy.set(false)),
          )
          .subscribe({
            next: () => {
              this.rows.data = this.rows.data.filter((row) => row.id !== session.id);
            },
            error: (error) => this.actionError.set(apiError(error)),
          });
      });
  }
}
