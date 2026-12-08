import { Routes } from '@angular/router';
import { Login } from './components/login/login';
import { Layout } from './components/layout/layout';
import { Services } from './components/services/services';
import { authGuard } from './guards/auth-guard';

export const routes: Routes = [
  {
    path: 'login',
    component: Login,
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
        component: Services,
        title: 'Сервисы — RecoveryAPI',
      },
    ],
  },
  {
    path: '**',
    redirectTo: 'services',
  },
];