import { Routes } from '@angular/router';
import { Layout } from './components/layout/layout';
import { authGuard } from './guards/auth-guard';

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
    children: [
      {
        path: '',
        redirectTo: 'services',
        pathMatch: 'full',
      },
      {
        path: 'services',
        loadComponent: () =>
          import('./components/services/services').then((component) => component.Services),
        title: 'Сервисы — RecoveryAPI',
      },
    ],
  },
  {
    path: '**',
    redirectTo: 'services',
  },
];
