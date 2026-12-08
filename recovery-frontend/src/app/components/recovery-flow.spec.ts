import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { MatSelectHarness } from '@angular/material/select/testing';
import { of } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import { SessionDetails } from './session-details/session-details';
import { AttemptDetails } from './attempt-details/attempt-details';
import { RecoveryApi } from '../services/recovery-api';
import { Auth } from '../services/auth';
import { AttemptStatus, RecoveryAttempt, RecoverySession, SessionStatus } from '../models/recovery';

const participant = {
  id: 8,
  recoverySessionId: 5,
  serviceId: 2,
  serviceName: 'API',
  targetReplicas: 1,
  priorityAtStart: 5,
  readyReplicas: 1,
  observedAt: '2026-12-08T12:00:00Z',
};

describe('Recovery screens', () => {
  it('starts a session and passes a false completion result without treating it as missing', async () => {
    let session: RecoverySession = {
      id: 5,
      status: SessionStatus.Created,
      createdAt: '2026-12-08T12:00:00Z',
      startedAt: null,
      finishedAt: null,
    };
    const api = {
      session: vi.fn(() => of(session)),
      participants: vi.fn(() => of([participant])),
      startSession: vi.fn(() => {
        session = { ...session, status: SessionStatus.Running, startedAt: '2026-12-08T12:01:00Z' };
        return of(session);
      }),
      completeSession: vi.fn((_id: number, success: boolean) => {
        session = {
          ...session,
          status: success ? SessionStatus.Succeeded : SessionStatus.Failed,
          finishedAt: '2026-12-08T12:02:00Z',
        };
        return of(session);
      }),
    };
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'sessions/:id', component: SessionDetails }]),
        { provide: RecoveryApi, useValue: api },
        { provide: Auth, useValue: { isAdmin: signal(true) } },
      ],
    });
    const harness = await RouterTestingHarness.create('/sessions/5');
    await harness.fixture.whenStable();
    const button = [
      ...harness.routeNativeElement!.querySelectorAll<HTMLButtonElement>('button'),
    ].find((item) => item.textContent?.includes('Запустить сессию'))!;
    button.click();
    await harness.fixture.whenStable();
    expect(api.startSession).toHaveBeenCalledWith(5);
    const loader = TestbedHarnessEnvironment.loader(harness.fixture);
    const select = await loader.getHarness(MatSelectHarness);
    await select.clickOptions({ text: 'С ошибкой' });
    [...harness.routeNativeElement!.querySelectorAll<HTMLButtonElement>('button')]
      .find((item) => item.textContent?.includes('Завершить сессию'))!
      .click();
    await harness.fixture.whenStable();
    expect(api.completeSession).toHaveBeenCalledWith(5, false);
    expect(harness.routeNativeElement!.textContent).toContain('Завершена с ошибкой');
  });

  it('completes a failed attempt with a trimmed reason and displays a zero duration', async () => {
    let attempt: RecoveryAttempt = {
      id: 9,
      recoverySessionServiceId: 8,
      status: AttemptStatus.Pending,
      startedAt: null,
      finishedAt: null,
      errorMessage: null,
    };
    const api = {
      attempt: vi.fn(() => of(attempt)),
      participant: vi.fn(() => of(participant)),
      duration: vi.fn(() => of(attempt.finishedAt === null ? null : 0)),
      startAttempt: vi.fn(() => {
        attempt = { ...attempt, status: AttemptStatus.Running, startedAt: '2026-12-08T12:01:00Z' };
        return of(attempt);
      }),
      completeAttempt: vi.fn((_id: number, success: boolean, reason: string) => {
        attempt = {
          ...attempt,
          status: success ? AttemptStatus.Succeeded : AttemptStatus.Failed,
          finishedAt: '2026-12-08T12:01:00Z',
          errorMessage: reason,
        };
        return of(attempt);
      }),
    };
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'attempts/:id', component: AttemptDetails }]),
        { provide: RecoveryApi, useValue: api },
        { provide: Auth, useValue: { isAdmin: signal(true) } },
      ],
    });
    const harness = await RouterTestingHarness.create('/attempts/9');
    await harness.fixture.whenStable();
    [...harness.routeNativeElement!.querySelectorAll<HTMLButtonElement>('button')]
      .find((item) => item.textContent?.includes('Запустить попытку'))!
      .click();
    await harness.fixture.whenStable();
    const loader = TestbedHarnessEnvironment.loader(harness.fixture);
    await (await loader.getHarness(MatSelectHarness)).clickOptions({ text: 'С ошибкой' });
    const textarea = harness.routeNativeElement!.querySelector('textarea')!;
    textarea.value = '  Test failure  ';
    textarea.dispatchEvent(new Event('input', { bubbles: true }));
    harness
      .routeNativeElement!.querySelector('form')!
      .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    await harness.fixture.whenStable();
    expect(api.completeAttempt).toHaveBeenCalledWith(9, false, 'Test failure');
    const duration = [...harness.routeNativeElement!.querySelectorAll('dt')]
      .find((item) => item.textContent?.includes('Длительность'))!
      .parentElement!.querySelector('dd')!;
    expect(duration.textContent?.trim()).toBe('0');
    expect(harness.routeNativeElement!.textContent).toContain('Test failure');
  });
});
