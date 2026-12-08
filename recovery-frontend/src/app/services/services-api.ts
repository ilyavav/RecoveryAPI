import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { Service, ServiceInput } from '../models/service';

@Injectable({ providedIn: 'root' })
export class ServicesApi {
  private readonly http = inject(HttpClient);

  getAll(): Observable<Service[]> {
    return this.http.get<Service[]>(environment.apiUrl + '/Services');
  }

  getById(id: number): Observable<Service> {
    return this.http.get<Service>(environment.apiUrl + '/Services/' + id);
  }

  create(input: ServiceInput): Observable<Service> {
    return this.http.post<Service>(environment.apiUrl + '/Services', input);
  }

  update(id: number, input: ServiceInput): Observable<void> {
    return this.http.put<void>(environment.apiUrl + '/Services/' + id, input);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(environment.apiUrl + '/Services/' + id);
  }

  observe(id: number, readyReplicas: number, observedAt: string): Observable<Service> {
    return this.http.put<Service>(environment.apiUrl + '/Services/' + id + '/observation', {
      readyReplicas,
      observedAt,
    });
  }
}
