import { Component, computed, DestroyRef, inject, OnInit, signal, ViewChild } from '@angular/core';
import { DatePipe } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSort, MatSortModule } from '@angular/material/sort';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { finalize, forkJoin } from 'rxjs';
import {
  RecoveryAttempt,
  RecoverySession,
  SessionParticipant,
  SessionStatus,
  AttemptStatus,
  attemptStatusLabels,
} from '../../models/recovery';
import { RecoveryApi } from '../../services/recovery-api';
import { Auth } from '../../services/auth';
import { apiError } from '../../shared/form-helpers';

type AttemptRow = RecoveryAttempt & { serviceName: string; sessionId: number };

@Component({
  selector: 'app-attempts',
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
  ],
  templateUrl: './attempts.html',
  styleUrl: './attempts.css',
})
export class Attempts implements OnInit {
  private readonly api = inject(RecoveryApi);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private allAttempts: RecoveryAttempt[] = [];
  protected readonly auth = inject(Auth);
  protected readonly participants = signal<SessionParticipant[]>([]);
  private readonly sessions = signal<RecoverySession[]>([]);
  protected readonly runningParticipants = computed(() =>
    this.participants().filter((participant) =>
      this.sessions().some(
        (session) =>
          session.id === participant.recoverySessionId && session.status === SessionStatus.Running,
      ),
    ),
  );
  protected readonly participantFilter = signal<number | null>(null);
  protected readonly participantControl = new FormControl<number | null>(null, Validators.required);
  protected readonly rows = new MatTableDataSource<AttemptRow>([]);
  protected readonly columns = ['id', 'serviceName', 'sessionId', 'status', 'startedAt', 'actions'];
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
      (row.id + ' ' + row.serviceName + ' ' + attemptStatusLabels[row.status])
        .toLowerCase()
        .includes(filter);
    this.route.queryParamMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      const id = Number(params.get('participantId'));
      this.participantFilter.set(Number.isInteger(id) && id > 0 ? id : null);
      this.renderRows();
      this.selectRunningParticipant(this.participantFilter());
    });
    this.load();
  }

  protected label(value: AttemptStatus): string {
    return attemptStatusLabels[value];
  }
  protected filter(value: string): void {
    this.search = value;
    this.rows.filter = value.trim().toLowerCase();
  }
  protected selectParticipant(id: number | null): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { participantId: id },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }

  protected load(): void {
    if (this.isLoading()) return;
    this.isLoading.set(true);
    this.errorMessage.set('');
    forkJoin({
      attempts: this.api.attempts(),
      participants: this.api.participants(),
      sessions: this.api.sessions(),
    })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isLoading.set(false)),
      )
      .subscribe({
        next: (data) => {
          this.allAttempts = data.attempts;
          this.participants.set(data.participants);
          this.sessions.set(data.sessions);
          this.renderRows();
          this.selectRunningParticipant(this.participantFilter() ?? this.participantControl.value);
        },
        error: (error) => this.errorMessage.set(apiError(error)),
      });
  }

  private selectRunningParticipant(id: number | null): void {
    const available = this.runningParticipants().some((participant) => participant.id === id);
    this.participantControl.setValue(available ? id : null);
  }

  private renderRows(): void {
    const id = this.participantFilter();
    const participants = new Map(
      this.participants().map((participant) => [participant.id, participant]),
    );
    this.rows.data = this.allAttempts
      .filter((attempt) => id === null || attempt.recoverySessionServiceId === id)
      .map((attempt) => {
        const participant = participants.get(attempt.recoverySessionServiceId);
        return {
          ...attempt,
          serviceName: participant?.serviceName ?? 'Участник #' + attempt.recoverySessionServiceId,
          sessionId: participant?.recoverySessionId ?? 0,
        };
      });
  }

  protected create(): void {
    this.participantControl.markAsTouched();
    const id = this.participantControl.value;
    if (id === null || this.participantControl.invalid || this.busy()) return;
    this.busy.set(true);
    this.actionError.set('');
    this.api
      .createAttempt(id)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.busy.set(false)),
      )
      .subscribe({
        next: (attempt) => {
          void this.router.navigate(['/attempts', attempt.id]);
        },
        error: (error) => this.actionError.set(apiError(error)),
      });
  }
}
