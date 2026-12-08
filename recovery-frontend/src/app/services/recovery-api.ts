import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { RecoveryAttempt, RecoverySession, SessionParticipant } from '../models/recovery';

@Injectable({ providedIn: 'root' })
export class RecoveryApi {
  private readonly http = inject(HttpClient);
  private readonly sessionsUrl = environment.apiUrl + '/RecoverySessions';
  private readonly participantsUrl = environment.apiUrl + '/RecoverySessionServices';
  private readonly attemptsUrl = environment.apiUrl + '/RecoveryAttempts';

  sessions(): Observable<RecoverySession[]> {
    return this.http.get<RecoverySession[]>(this.sessionsUrl);
  }
  session(id: number): Observable<RecoverySession> {
    return this.http.get<RecoverySession>(this.sessionsUrl + '/' + id);
  }
  createSession(): Observable<RecoverySession> {
    return this.http.post<RecoverySession>(this.sessionsUrl, null);
  }
  deleteSession(id: number): Observable<void> {
    return this.http.delete<void>(this.sessionsUrl + '/' + id);
  }
  startSession(id: number): Observable<RecoverySession> {
    return this.http.put<RecoverySession>(this.sessionsUrl + '/' + id + '/start', null);
  }
  completeSession(id: number, isSuccessful: boolean): Observable<RecoverySession> {
    return this.http.put<RecoverySession>(this.sessionsUrl + '/' + id + '/complete', null, {
      params: { isSuccessful },
    });
  }

  participants(sessionId?: number): Observable<SessionParticipant[]> {
    return this.http.get<SessionParticipant[]>(this.participantsUrl, {
      params: sessionId === undefined ? {} : { sessionId },
    });
  }
  participant(id: number): Observable<SessionParticipant> {
    return this.http.get<SessionParticipant>(this.participantsUrl + '/' + id);
  }
  addParticipant(sessionId: number, serviceId: number): Observable<SessionParticipant> {
    return this.http.post<SessionParticipant>(this.participantsUrl, null, {
      params: { sessionId, serviceId },
    });
  }
  updateParticipant(id: number, serviceId: number): Observable<SessionParticipant> {
    return this.http.put<SessionParticipant>(this.participantsUrl + '/' + id, null, {
      params: { serviceId },
    });
  }
  deleteParticipant(id: number): Observable<void> {
    return this.http.delete<void>(this.participantsUrl + '/' + id);
  }

  attempts(): Observable<RecoveryAttempt[]> {
    return this.http.get<RecoveryAttempt[]>(this.attemptsUrl);
  }
  attempt(id: number): Observable<RecoveryAttempt> {
    return this.http.get<RecoveryAttempt>(this.attemptsUrl + '/' + id);
  }
  createAttempt(participantId: number): Observable<RecoveryAttempt> {
    return this.http.post<RecoveryAttempt>(this.attemptsUrl, null, { params: { participantId } });
  }
  deleteAttempt(id: number): Observable<void> {
    return this.http.delete<void>(this.attemptsUrl + '/' + id);
  }
  startAttempt(id: number): Observable<RecoveryAttempt> {
    return this.http.put<RecoveryAttempt>(this.attemptsUrl + '/' + id + '/start', null);
  }
  completeAttempt(
    id: number,
    isSuccessful: boolean,
    errorMessage = '',
  ): Observable<RecoveryAttempt> {
    return this.http.put<RecoveryAttempt>(this.attemptsUrl + '/' + id + '/complete', null, {
      params: { isSuccessful, errorMessage },
    });
  }
  duration(id: number): Observable<number | null> {
    return this.http.get<number | null>(this.attemptsUrl + '/' + id + '/duration');
  }
}
