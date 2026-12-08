import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { Service, ServiceInput } from '../models/service';

@Injectable({ providedIn: 'root' })
export class ServicesApi {
  private readonly http = inject(HttpClient);
  private readonly url = environment.apiUrl + '/Services';

  getAll(): Observable<Service[]> {
    return this.http.get<Service[]>(this.url);
  }

  getById(id: number): Observable<Service> {
    return this.http.get<Service>(this.url + '/' + id);
  }

  create(input: ServiceInput): Observable<Service> {
    return this.http.post<Service>(this.url, input);
  }

  update(id: number, input: ServiceInput): Observable<void> {
    return this.http.put<void>(this.url + '/' + id, input);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(this.url + '/' + id);
  }

  observe(id: number, readyReplicas: number, observedAt: string): Observable<Service> {
    return this.http.put<Service>(this.url + '/' + id + '/observation', {
      readyReplicas,
      observedAt,
    });
  }
}
