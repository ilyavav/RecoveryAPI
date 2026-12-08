import { inject } from '@angular/core';
import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { environment } from '../../environments/environment';
import { Auth } from '../services/auth';

export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const apiPrefix = environment.apiUrl + '/';

  if (!request.url.startsWith(apiPrefix) || request.url === apiPrefix + 'Auth') {
    return next(request);
  }

  const auth = inject(Auth);
  const router = inject(Router);
  const token = auth.getToken();
  const authorizedRequest = token
    ? request.clone({ setHeaders: { Authorization: 'Bearer ' + token } })
    : request;

  return next(authorizedRequest).pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status === 401) {
        const currentToken = auth.getToken();
        if (currentToken === null || currentToken === token) {
          auth.logout();
          void router.navigateByUrl('/login');
        }
      }

      return throwError(() => error);
    }),
  );
};
