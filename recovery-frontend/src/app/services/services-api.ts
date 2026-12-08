import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { Service } from '../models/service';

@Injectable({ providedIn: 'root' })
export class ServicesApi {
  private readonly http = inject(HttpClient);

  getAll(): Observable<Service[]> {
    return this.http.get<Service[]>(environment.apiUrl + '/Services');
  }
}
