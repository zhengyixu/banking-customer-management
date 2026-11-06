import { Routes } from '@angular/router';
import { authGuard, roleGuard } from './core/auth/auth.guards';
import { unsavedChangesGuard } from './features/customers/form/unsaved-changes.guard';

const loadForm = () =>
  import('./features/customers/form/customer-form').then((m) => m.CustomerForm);

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'customers' },
  { path: 'login', loadComponent: () => import('./features/login/login').then((m) => m.Login) },
  {
    path: 'customers',
    canActivate: [authGuard],
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./features/customers/list/customer-list').then((m) => m.CustomerList),
      },
      {
        path: 'new',
        canActivate: [roleGuard('Banker', 'Admin')],
        canDeactivate: [unsavedChangesGuard],
        loadComponent: loadForm,
      },
      {
        path: ':id',
        loadComponent: () =>
          import('./features/customers/detail/customer-detail').then((m) => m.CustomerDetail),
      },
      {
        path: ':id/edit',
        canActivate: [roleGuard('Banker', 'Admin')],
        canDeactivate: [unsavedChangesGuard],
        loadComponent: loadForm,
      },
    ],
  },
  { path: '**', redirectTo: 'customers' },
];
