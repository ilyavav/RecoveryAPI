import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { DependencyReport, RecoveryHistory, RecoveryStatistics } from '../models/reports';

@Injectable({ providedIn: 'root' })
export class ReportsApi {
  private readonly http = inject(HttpClient);
  private readonly url = environment.apiUrl + '/Reports';

  dependencies(): Observable<DependencyReport[]> {
    return this.http.get<DependencyReport[]>(this.url + '/dependencies');
  }
  history(serviceId: number): Observable<RecoveryHistory[]> {
    return this.http.get<RecoveryHistory[]>(this.url + '/recoveryHistory/' + serviceId);
  }
  statistics(): Observable<RecoveryStatistics[]> {
    return this.http.get<RecoveryStatistics[]>(this.url + '/recoveryStatistics');
  }
}
