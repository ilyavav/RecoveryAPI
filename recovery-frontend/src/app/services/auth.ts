import { computed, inject, Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { environment } from '../../environments/environment';

interface TokenResponse {
  token: string;
  login: string;
  role: string;
  expiresAt: string;
}

@Injectable({ providedIn: 'root' })
export class Auth {
  private readonly http = inject(HttpClient);
  private readonly storageKey = 'recovery-session';
  private token: string | null = null;
  private expiresAt = 0;
  private readonly role = signal('');
  readonly loginName = signal('');
  readonly isAdmin = computed(() => this.role() === 'admin');

  constructor() {
    try {
      const saved = sessionStorage.getItem(this.storageKey);
      if (saved) this.setSession(JSON.parse(saved));
    } catch {
      this.logout();
    }
  }

  login(login: string, password: string): Observable<TokenResponse> {
    this.logout();
    return this.http.post<TokenResponse>(environment.apiUrl + '/Auth', { login, password }).pipe(
      tap((response) => {
        this.setSession(response);
        try {
          sessionStorage.setItem(this.storageKey, JSON.stringify(response));
        } catch {}
      }),
    );
  }

  getToken(): string | null {
    if (this.token && Date.now() >= this.expiresAt) this.logout();
    return this.token;
  }

  logout(): void {
    this.token = null;
    this.expiresAt = 0;
    this.role.set('');
    this.loginName.set('');
    try {
      sessionStorage.removeItem(this.storageKey);
    } catch {}
  }

  private setSession(response: TokenResponse): void {
    if (
      typeof response?.token !== 'string' ||
      !response.token ||
      typeof response.login !== 'string' ||
      typeof response.role !== 'string' ||
      typeof response.expiresAt !== 'string'
    ) {
      throw new Error('Invalid authentication response');
    }
    const expiresAt = Date.parse(response.expiresAt);
    if (!Number.isFinite(expiresAt) || expiresAt <= Date.now()) {
      throw new Error('Invalid authentication response');
    }
    this.token = response.token;
    this.expiresAt = expiresAt;
    this.role.set(response.role);
    this.loginName.set(response.login);
  }
}
