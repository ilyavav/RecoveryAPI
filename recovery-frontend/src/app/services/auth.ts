import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';

interface TokenResponse {
  token: string;
}

@Injectable({
  providedIn: 'root',
})
export class Auth {
  private readonly http = inject(HttpClient);
  private token: string | null = null;

  login(login: string, password: string): Observable<TokenResponse> {
    this.token = null;

    return this.http.post<TokenResponse>(
      'https://localhost:7119/api/Auth',
      { login, password },
    ).pipe(
      tap(response => {
        this.token = response.token;
      }),
    );
  }

  getToken(): string | null {
    return this.token;
  }

  logout(): void {
    this.token = null;
  }
}