export enum SessionStatus {
  Created = 0,
  Running = 1,
  Succeeded = 2,
  Failed = 3,
}
export enum AttemptStatus {
  Pending = 0,
  Running = 1,
  Succeeded = 2,
  Failed = 3,
}

export interface RecoverySession {
  id: number;
  status: SessionStatus;
  createdAt: string;
  startedAt: string | null;
  finishedAt: string | null;
}

export interface SessionParticipant {
  id: number;
  recoverySessionId: number;
  serviceId: number;
  serviceName: string;
  targetReplicas: number | null;
  priorityAtStart: number | null;
  readyReplicas: number | null;
  observedAt: string | null;
}

export interface RecoveryAttempt {
  id: number;
  recoverySessionServiceId: number;
  status: AttemptStatus;
  startedAt: string | null;
  finishedAt: string | null;
  errorMessage: string | null;
}

export const sessionStatusLabels: Record<SessionStatus, string> = {
  [SessionStatus.Created]: 'Создана',
  [SessionStatus.Running]: 'Выполняется',
  [SessionStatus.Succeeded]: 'Успешно завершена',
  [SessionStatus.Failed]: 'Завершена с ошибкой',
};

export const attemptStatusLabels: Record<AttemptStatus, string> = {
  [AttemptStatus.Pending]: 'Ожидает запуска',
  [AttemptStatus.Running]: 'Выполняется',
  [AttemptStatus.Succeeded]: 'Успешна',
  [AttemptStatus.Failed]: 'Ошибка',
};
