import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Router } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { environment } from '../../environments/environment';
import { Auth } from '../services/auth';
import { authInterceptor } from './auth-interceptor';

describe('API authentication boundaries', () => {
  let auth: Auth;
  let client: HttpClient;
  let http: HttpTestingController;
  const navigate = vi.fn().mockResolvedValue(true);

  beforeEach(() => {
    navigate.mockClear();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        { provide: Router, useValue: { navigateByUrl: navigate } },
      ],
    });
    auth = TestBed.inject(Auth);
    client = TestBed.inject(HttpClient);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  function signIn(token: string): void {
    auth.login('admin', 'test-password').subscribe();
    const request = http.expectOne(environment.apiUrl + '/Auth');
    expect(request.request.headers.has('Authorization')).toBe(false);
    request.flush({
      token,
      login: 'admin',
      role: 'admin',
      expiresAt: new Date(Date.now() + 3600000).toISOString(),
    });
  }

  it('sends the token to the API but not to foreign hosts or lookalike paths', () => {
    signIn('test-token');
    for (const url of [
      environment.apiUrl + '/Services',
      'https://other.example/api/Services',
      environment.apiUrl + '-other/Services',
    ]) {
      client.get(url).subscribe();
      const request = http.expectOne(url);
      const expected = url === environment.apiUrl + '/Services' ? 'Bearer test-token' : null;
      expect(request.request.headers.get('Authorization')).toBe(expected);
      request.flush([]);
    }
  });

  it('clears a rejected session and returns to login', () => {
    signIn('expired-token');
    client.get(environment.apiUrl + '/Services').subscribe({ error: () => {} });
    http
      .expectOne(environment.apiUrl + '/Services')
      .flush(null, { status: 401, statusText: 'Unauthorized' });
    expect(auth.getToken()).toBeNull();
    expect(navigate).toHaveBeenCalledWith('/login');
  });

  it('returns to login if the token expires while a request is pending', () => {
    vi.useFakeTimers();
    try {
      signIn('expiring-token');
      client.get(environment.apiUrl + '/Services').subscribe({ error: () => {} });
      vi.setSystemTime(Date.now() + 3600001);
      http.expectOne(environment.apiUrl + '/Services').flush(null, {
        status: 401,
        statusText: 'Unauthorized',
      });
      expect(navigate).toHaveBeenCalledWith('/login');
    } finally {
      vi.useRealTimers();
    }
  });

  it('leaves failed login responses for the form to handle', () => {
    auth.login('admin', 'wrong-password').subscribe({ error: () => {} });
    http
      .expectOne(environment.apiUrl + '/Auth')
      .flush(null, { status: 401, statusText: 'Unauthorized' });
    expect(navigate).not.toHaveBeenCalled();
  });

  it('does not clear a newer login when an older request returns 401', () => {
    signIn('old-token');
    client.get(environment.apiUrl + '/Services').subscribe({ error: () => {} });
    const oldRequest = http.expectOne(environment.apiUrl + '/Services');
    signIn('new-token');
    oldRequest.flush(null, { status: 401, statusText: 'Unauthorized' });
    expect(auth.getToken()).toBe('new-token');
    expect(navigate).not.toHaveBeenCalled();
  });
});
