import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  provideRouter,
  RouterStateSnapshot,
  UrlTree,
} from '@angular/router';
import { authGuard, roleGuard } from './auth.guards';
import { AuthService, Role } from './auth.service';

describe('route guards', () => {
  const run = (guard: typeof authGuard, role: Role | null) => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        {
          provide: AuthService,
          useValue: { isAuthenticated: signal(role !== null), role: signal(role) },
        },
      ],
    });
    return TestBed.runInInjectionContext(() =>
      guard({} as ActivatedRouteSnapshot, { url: '/customers/7' } as RouterStateSnapshot),
    );
  };

  it('sends anonymous users to login and remembers the target', () => {
    const result = run(authGuard, null) as UrlTree;

    expect(result.toString()).toBe('/login?returnUrl=%2Fcustomers%2F7');
  });

  it('lets signed-in users through', () => {
    expect(run(authGuard, 'Viewer')).toBe(true);
  });

  it('redirects a role that is not allowed', () => {
    const result = run(roleGuard('Banker', 'Admin'), 'Viewer') as UrlTree;

    expect(result.toString()).toBe('/customers');
  });

  it('allows a listed role', () => {
    expect(run(roleGuard('Banker', 'Admin'), 'Banker')).toBe(true);
  });
});
