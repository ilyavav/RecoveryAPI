import { Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTableModule } from '@angular/material/table';
import { finalize, forkJoin, Observable } from 'rxjs';
import {
  RecoverySession,
  SessionParticipant,
  SessionStatus,
  sessionStatusLabels,
} from '../../models/recovery';
import { RecoveryApi } from '../../services/recovery-api';
import { Auth } from '../../services/auth';
import { ConfirmDialog } from '../confirm-dialog/confirm-dialog';
import { apiError } from '../../shared/form-helpers';

type GoalStatus = 'unfixed' | 'unknown' | 'stale' | 'ready' | 'pending';

@Component({
  selector: 'app-session-details',
  imports: [
    DatePipe,
    DecimalPipe,
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    MatFormFieldModule,
    MatSelectModule,
    MatProgressBarModule,
    MatTableModule,
  ],
  templateUrl: './session-details.html',
  styleUrl: './session-details.css',
})
export class SessionDetails implements OnInit {
  private readonly api = inject(RecoveryApi);
  private readonly route = inject(ActivatedRoute);
  private readonly dialog = inject(MatDialog);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly auth = inject(Auth);
  protected readonly id = Number(this.route.snapshot.paramMap.get('id'));
  protected readonly session = signal<RecoverySession | null>(null);
  protected readonly participants = signal<SessionParticipant[]>([]);
  protected readonly status = SessionStatus;
  protected readonly labels = sessionStatusLabels;
  protected readonly columns = [
    'serviceName',
    'targetReplicas',
    'priorityAtStart',
    'readyReplicas',
    'goalStatus',
    'actions',
  ];
  protected readonly goalLabels: Record<GoalStatus, string> = {
    unfixed: 'Цель не зафиксирована',
    unknown: 'Нет наблюдений',
    stale: 'Нужно обновить наблюдение',
    ready: 'Цель достигнута',
    pending: 'Требует восстановления',
  };
  protected readonly reachedCount = computed(() =>
    this.participants().filter((participant) => this.goalStatus(participant) === 'ready').length,
  );
  protected readonly duration = computed(() => {
    const session = this.session();
    if (!session?.startedAt || !session.finishedAt) return null;
    return (Date.parse(session.finishedAt) - Date.parse(session.startedAt)) / 1000;
  });
  protected readonly successful = new FormControl(true, { nonNullable: true });
  protected readonly isLoading = signal(false);
  protected readonly busy = signal(false);
  protected readonly errorMessage = signal('');
  protected readonly actionError = signal('');

  ngOnInit(): void {
    this.load();
  }

  protected goalStatus(participant: SessionParticipant): GoalStatus {
    if (participant.targetReplicas === null) return 'unfixed';
    if (participant.readyReplicas === null || participant.observedAt === null) return 'unknown';
    const startedAt = this.session()?.startedAt;
    if (startedAt && Date.parse(participant.observedAt) < Date.parse(startedAt)) return 'stale';
    return participant.readyReplicas >= participant.targetReplicas ? 'ready' : 'pending';
  }

  protected load(): void {
    if (!Number.isInteger(this.id) || this.id <= 0) {
      this.errorMessage.set('Сессия не найдена.');
      return;
    }
    if (this.isLoading()) return;
    this.isLoading.set(true);
    this.errorMessage.set('');
    forkJoin({ session: this.api.session(this.id), participants: this.api.participants(this.id) })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isLoading.set(false)),
      )
      .subscribe({
        next: (data) => {
          this.session.set(data.session);
          this.participants.set(data.participants);
        },
        error: (error) => this.errorMessage.set(apiError(error)),
      });
  }

  protected start(): void {
    this.perform(this.api.startSession(this.id));
  }
  protected complete(): void {
    this.perform(this.api.completeSession(this.id, this.successful.value));
  }

  private perform(request: Observable<RecoverySession>): void {
    if (this.busy()) return;
    this.busy.set(true);
    this.actionError.set('');
    request
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.busy.set(false)),
      )
      .subscribe({
        next: (session) => {
          this.session.set(session);
          this.load();
        },
        error: (error) => this.actionError.set(apiError(error)),
      });
  }

  protected removeParticipant(participant: SessionParticipant): void {
    if (this.busy()) return;
    this.dialog
      .open(ConfirmDialog, {
        data: {
          title: 'Удалить сервис из сессии?',
          message: participant.serviceName,
          confirmText: 'Удалить',
        },
      })
      .afterClosed()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((confirmed) => {
        if (!confirmed) return;
        this.busy.set(true);
        this.actionError.set('');
        this.api.deleteParticipant(participant.id)
          .pipe(
            takeUntilDestroyed(this.destroyRef),
            finalize(() => this.busy.set(false)),
          )
          .subscribe({
            next: () => this.load(),
            error: (error) => this.actionError.set(apiError(error)),
          });
      });
  }
}
