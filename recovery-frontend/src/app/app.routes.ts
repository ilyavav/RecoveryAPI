import { Routes } from '@angular/router';
import { Layout } from './components/layout/layout';
import { authGuard } from './guards/auth-guard';
import { adminGuard } from './guards/admin-guard';

export const routes: Routes = [
  {
    path: 'login',
    loadComponent: () => import('./components/login/login').then((component) => component.Login),
    title: 'Вход — RecoveryAPI',
  },
  {
    path: '',
    component: Layout,
    canActivate: [authGuard],
    canActivateChild: [authGuard],
    children: [
      {
        path: '',
        redirectTo: 'services',
        pathMatch: 'full',
      },
      {
        path: 'sessions',
        loadComponent: () =>
          import('./components/sessions/sessions').then((component) => component.Sessions),
        title: 'Сессии — RecoveryAPI',
      },
      {
        path: 'sessions/:sessionId/participants/new',
        loadComponent: () =>
          import('./components/participant-form/participant-form').then(
            (component) => component.ParticipantForm,
          ),
        canActivate: [adminGuard],
        title: 'Добавление сервиса в сессию — RecoveryAPI',
      },
      {
        path: 'sessions/:id',
        loadComponent: () =>
          import('./components/session-details/session-details').then(
            (component) => component.SessionDetails,
          ),
        title: 'Сессия — RecoveryAPI',
      },
      {
        path: 'participants/:id/edit',
        loadComponent: () =>
          import('./components/participant-form/participant-form').then(
            (component) => component.ParticipantForm,
          ),
        canActivate: [adminGuard],
        title: 'Изменение сервиса в сессии — RecoveryAPI',
      },
      {
        path: 'participants/:id',
        loadComponent: () =>
          import('./components/participant-form/participant-form').then(
            (component) => component.ParticipantForm,
          ),
        data: { readOnly: true },
        title: 'Сервис в сессии — RecoveryAPI',
      },
      {
        path: 'attempts',
        loadComponent: () =>
          import('./components/attempts/attempts').then((component) => component.Attempts),
        title: 'Попытки — RecoveryAPI',
      },
      {
        path: 'attempts/:id',
        loadComponent: () =>
          import('./components/attempt-details/attempt-details').then(
            (component) => component.AttemptDetails,
          ),
        title: 'Попытка — RecoveryAPI',
      },
      {
        path: 'reports',
        loadComponent: () =>
          import('./components/reports/reports').then((component) => component.Reports),
        title: 'Отчёты — RecoveryAPI',
      },
      {
        path: 'services',
        loadComponent: () =>
          import('./components/services/services').then((component) => component.Services),
        title: 'Сервисы — RecoveryAPI',
      },
      {
        path: 'dependencies',
        loadComponent: () =>
          import('./components/dependencies/dependencies').then(
            (component) => component.Dependencies,
          ),
        title: 'Зависимости — RecoveryAPI',
      },
      {
        path: 'dependencies/new',
        loadComponent: () =>
          import('./components/dependency-form/dependency-form').then(
            (component) => component.DependencyForm,
          ),
        canActivate: [adminGuard],
        title: 'Новая зависимость — RecoveryAPI',
      },
      {
        path: 'dependencies/:id/edit',
        loadComponent: () =>
          import('./components/dependency-form/dependency-form').then(
            (component) => component.DependencyForm,
          ),
        canActivate: [adminGuard],
        title: 'Редактирование зависимости — RecoveryAPI',
      },
      {
        path: 'dependencies/:id',
        loadComponent: () =>
          import('./components/dependency-form/dependency-form').then(
            (component) => component.DependencyForm,
          ),
        data: { readOnly: true },
        title: 'Зависимость — RecoveryAPI',
      },
      {
        path: 'services/new',
        loadComponent: () =>
          import('./components/service-form/service-form').then(
            (component) => component.ServiceForm,
          ),
        canActivate: [adminGuard],
        title: 'Новый сервис — RecoveryAPI',
      },
      {
        path: 'services/:id/edit',
        loadComponent: () =>
          import('./components/service-form/service-form').then(
            (component) => component.ServiceForm,
          ),
        canActivate: [adminGuard],
        title: 'Редактирование сервиса — RecoveryAPI',
      },
      {
        path: 'services/:id',
        loadComponent: () =>
          import('./components/service-details/service-details').then(
            (component) => component.ServiceDetails,
          ),
        title: 'Сервис — RecoveryAPI',
      },
    ],
  },
  {
    path: '**',
    redirectTo: 'services',
  },
];
