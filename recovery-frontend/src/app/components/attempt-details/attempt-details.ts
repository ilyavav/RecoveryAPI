import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { finalize, forkJoin, Observable, of, switchMap } from 'rxjs';
import {
  RecoveryAttempt,
  SessionParticipant,
  AttemptStatus,
  attemptStatusLabels,
} from '../../models/recovery';
import { RecoveryApi } from '../../services/recovery-api';
import { Auth } from '../../services/auth';
import { ConfirmDialog } from '../confirm-dialog/confirm-dialog';
import { apiError } from '../../shared/form-helpers';

@Component({
  selector: 'app-attempt-details',
  imports: [
    DatePipe,
    DecimalPipe,
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatProgressBarModule,
  ],
  templateUrl: './attempt-details.html',
  styleUrl: './attempt-details.css',
})
export class AttemptDetails implements OnInit {
  private readonly builder = inject(NonNullableFormBuilder);
  private readonly api = inject(RecoveryApi);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly dialog = inject(MatDialog);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly auth = inject(Auth);
  protected readonly id = Number(this.route.snapshot.paramMap.get('id'));
  protected readonly attempt = signal<RecoveryAttempt | null>(null);
  protected readonly participant = signal<SessionParticipant | null>(null);
  protected readonly duration = signal<number | null>(null);
  protected readonly status = AttemptStatus;
  protected readonly labels = attemptStatusLabels;
  protected readonly isLoading = signal(false);
  protected readonly busy = signal(false);
  protected readonly errorMessage = signal('');
  protected readonly actionError = signal('');
  protected readonly form = this.builder.group({ isSuccessful: [true], errorMessage: [''] });

  ngOnInit(): void {
    this.load();
  }

  protected load(): void {
    if (!Number.isInteger(this.id) || this.id <= 0) {
      this.errorMessage.set('Попытка не найдена.');
      return;
    }
    if (this.isLoading()) return;
    this.isLoading.set(true);
    this.errorMessage.set('');
    this.api
      .attempt(this.id)
      .pipe(
        switchMap((attempt) =>
          forkJoin({
            attempt: of(attempt),
            participant: this.api.participant(attempt.recoverySessionServiceId),
            duration: this.api.duration(this.id),
          }),
        ),
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isLoading.set(false)),
      )
      .subscribe({
        next: (data) => {
          this.attempt.set(data.attempt);
          this.participant.set(data.participant);
          this.duration.set(data.duration);
        },
        error: (error) => this.errorMessage.set(apiError(error)),
      });
  }

  protected start(): void {
    this.perform(this.api.startAttempt(this.id));
  }
  protected complete(): void {
    const { isSuccessful, errorMessage } = this.form.getRawValue();
    this.perform(
      this.api.completeAttempt(this.id, isSuccessful, isSuccessful ? '' : errorMessage.trim()),
    );
  }

  private perform(request: Observable<RecoveryAttempt>): void {
    if (this.busy()) return;
    this.busy.set(true);
    this.actionError.set('');
    request
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.busy.set(false)),
      )
      .subscribe({
        next: () => this.load(),
        error: (error) => this.actionError.set(apiError(error)),
      });
  }

  protected deleteAttempt(): void {
    if (this.busy()) return;
    this.dialog
      .open(ConfirmDialog, {
        data: { title: 'Удалить попытку?', message: 'Попытка #' + this.id, confirmText: 'Удалить' },
      })
      .afterClosed()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((confirmed) => {
        if (!confirmed) return;
        this.busy.set(true);
        this.actionError.set('');
        this.api
          .deleteAttempt(this.id)
          .pipe(
            takeUntilDestroyed(this.destroyRef),
            finalize(() => this.busy.set(false)),
          )
          .subscribe({
            next: () => {
              void this.router.navigate(['/attempts'], {
                queryParams: { participantId: this.participant()?.id },
              });
            },
            error: (error) => this.actionError.set(apiError(error)),
          });
      });
  }
}
