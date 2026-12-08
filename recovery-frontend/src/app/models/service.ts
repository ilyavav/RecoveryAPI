export interface Service {
  id: number;
  name: string;
  description: string | null;
  defaultPriority: number;
  desiredReplicas: number;
  readyReplicas: number | null;
  observedAt: string | null;
}
