import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { AuthService, Role, Session } from './auth.service';

const session = (role: Role, expiresAt = '2999-01-01T00:00:00Z'): Session => ({
  accessToken: 'token',
  expiresAt,
  email: 'a@demo.bank',
  displayName: 'A',
  role,
});

describe('AuthService', () => {
  const setup = () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    return { auth: TestBed.inject(AuthService), http: TestBed.inject(HttpTestingController) };
  };

  beforeEach(() => sessionStorage.clear());

  it.each<[Role, boolean, boolean]>([
    ['Viewer', false, false],
    ['Banker', true, false],
    ['Admin', true, true],
  ])('%s permissions', (role, canEdit, canClose) => {
    const { auth, http } = setup();

    auth.login('a@demo.bank', 'pw').subscribe();
    http.expectOne(`${environment.apiUrl}/api/auth/login`).flush(session(role));

    expect(auth.canEdit()).toBe(canEdit);
    expect(auth.canClose()).toBe(canClose);
  });

  it('clears the session on logout', () => {
    sessionStorage.setItem('banking.session', JSON.stringify(session('Admin')));
    const { auth } = setup();
    expect(auth.isAuthenticated()).toBe(true);

    auth.logout();

    expect(auth.isAuthenticated()).toBe(false);
    expect(sessionStorage.getItem('banking.session')).toBeNull();
  });

  it('does not restore an expired session', () => {
    sessionStorage.setItem(
      'banking.session',
      JSON.stringify(session('Admin', '2000-01-01T00:00:00Z')),
    );

    expect(setup().auth.isAuthenticated()).toBe(false);
  });

  it('starts signed out and clears corrupt stored data', () => {
    sessionStorage.setItem('banking.session', '{not json');

    expect(setup().auth.isAuthenticated()).toBe(false);
    expect(sessionStorage.getItem('banking.session')).toBeNull();
  });
});
