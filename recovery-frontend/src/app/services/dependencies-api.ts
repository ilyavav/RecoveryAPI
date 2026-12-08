import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { ServiceDependency } from '../models/service-dependency';

@Injectable({ providedIn: 'root' })
export class DependenciesApi {
  private readonly http = inject(HttpClient);
  private readonly url = environment.apiUrl + '/ServiceDependencies';

  getAll(): Observable<ServiceDependency[]> {
    return this.http.get<ServiceDependency[]>(this.url);
  }
  getById(id: number): Observable<ServiceDependency> {
    return this.http.get<ServiceDependency>(this.url + '/' + id);
  }
  create(input: ServiceDependency): Observable<ServiceDependency> {
    return this.http.post<ServiceDependency>(this.url, input);
  }
  update(id: number, input: ServiceDependency): Observable<void> {
    return this.http.put<void>(this.url + '/' + id, input);
  }
  delete(id: number): Observable<void> {
    return this.http.delete<void>(this.url + '/' + id);
  }
}
