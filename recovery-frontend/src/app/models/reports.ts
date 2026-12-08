import { AttemptStatus } from './recovery';
import { ServiceDependency } from './service-dependency';

export interface DependencyReport extends ServiceDependency {
  serviceName: string;
  dependsOnServiceName: string;
}

export interface RecoveryHistory {
  id: number;
  recoverySessionId: number;
  serviceId: number;
  serviceName: string;
  status: AttemptStatus;
  startedAt: string | null;
  finishedAt: string | null;
  errorMessage: string | null;
}

export interface RecoveryStatistics {
  serviceId: number;
  serviceName: string;
  attemptCount: number;
  successfulCount: number;
  failedCount: number;
}
