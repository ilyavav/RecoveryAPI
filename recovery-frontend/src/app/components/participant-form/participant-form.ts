import { Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { finalize, forkJoin, Observable, of, switchMap } from 'rxjs';
import { RecoverySession, SessionParticipant, SessionStatus } from '../../models/recovery';
import { Service } from '../../models/service';
import { RecoveryApi } from '../../services/recovery-api';
import { ServicesApi } from '../../services/services-api';
import { apiError } from '../../shared/form-helpers';

@Component({
  selector: 'app-participant-form',
  imports: [
    DatePipe,
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    MatFormFieldModule,
    MatSelectModule,
    MatProgressBarModule,
  ],
  templateUrl: './participant-form.html',
  styleUrl: './participant-form.css',
})
export class ParticipantForm implements OnInit {
  private readonly builder = inject(NonNullableFormBuilder);
  private readonly api = inject(RecoveryApi);
  private readonly servicesApi = inject(ServicesApi);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly id = this.route.snapshot.paramMap.has('id')
    ? Number(this.route.snapshot.paramMap.get('id'))
    : null;
  private readonly newSessionId = Number(this.route.snapshot.paramMap.get('sessionId'));
  protected readonly readOnly = this.route.snapshot.data['readOnly'] === true;
  protected readonly status = SessionStatus;
  protected readonly session = signal<RecoverySession | null>(null);
  protected readonly participant = signal<SessionParticipant | null>(null);
  private readonly services = signal<Service[]>([]);
  private readonly participants = signal<SessionParticipant[]>([]);
  protected readonly availableServices = computed(() =>
    this.services().filter(
      (service) =>
        !this.participants().some(
          (participant) => participant.serviceId === service.id && participant.id !== this.id,
        ),
    ),
  );
  protected readonly isLoading = signal(false);
  protected readonly isSaving = signal(false);
  protected readonly errorMessage = signal('');
  protected readonly actionError = signal('');
  protected readonly form = this.builder.group({
    serviceId: [0, [Validators.required, Validators.min(1)]],
  });

  ngOnInit(): void {
    const targetId = this.id ?? this.newSessionId;
    if (!Number.isInteger(targetId) || targetId <= 0) {
      this.errorMessage.set('Участник или сессия не найдены.');
      return;
    }
    this.isLoading.set(true);
    const participant: Observable<SessionParticipant | null> =
      this.id === null ? of(null) : this.api.participant(this.id);
    participant
      .pipe(
        switchMap((item) => {
          const sessionId = item?.recoverySessionId ?? this.newSessionId;
          return forkJoin({
            participant: of(item),
            session: this.api.session(sessionId),
            services: this.servicesApi.getAll(),
            participants: this.api.participants(sessionId),
          });
        }),
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isLoading.set(false)),
      )
      .subscribe({
        next: (data) => {
          this.session.set(data.session);
          this.services.set(data.services);
          this.participants.set(data.participants);
          this.participant.set(data.participant);
          if (data.participant) this.form.patchValue({ serviceId: data.participant.serviceId });
        },
        error: (error) => this.errorMessage.set(apiError(error)),
      });
  }

  protected save(): void {
    this.form.markAllAsTouched();
    const session = this.session();
    if (
      !session ||
      session.status !== SessionStatus.Created ||
      this.form.invalid ||
      this.isSaving() ||
      this.readOnly
    )
      return;
    this.isSaving.set(true);
    this.actionError.set('');
    const serviceId = this.form.controls.serviceId.value;
    const request =
      this.id === null
        ? this.api.addParticipant(session.id, serviceId)
        : this.api.updateParticipant(this.id, serviceId);
    request
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isSaving.set(false)),
      )
      .subscribe({
        next: () => {
          void this.router.navigate(['/sessions', session.id]);
        },
        error: (error) => this.actionError.set(apiError(error)),
      });
  }
}
