import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { vi } from 'vitest';
import { environment } from '../../../environments/environment';
import { authInterceptor } from './auth.interceptor';
import { AuthService } from './auth.service';

describe('authInterceptor', () => {
  const apiUrl = `${environment.apiUrl}/api/customers`;

  const setup = () => {
    sessionStorage.setItem(
      'banking.session',
      JSON.stringify({ accessToken: 'abc', expiresAt: '2999-01-01T00:00:00Z', role: 'Viewer' }),
    );
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    return {
      client: TestBed.inject(HttpClient),
      http: TestBed.inject(HttpTestingController),
      auth: TestBed.inject(AuthService),
    };
  };

  beforeEach(() => sessionStorage.clear());

  it('adds the token to API calls', () => {
    const { client, http } = setup();

    client.get(apiUrl).subscribe();

    expect(http.expectOne(apiUrl).request.headers.get('Authorization')).toBe('Bearer abc');
  });

  it('never sends the token to another host', () => {
    const { client, http } = setup();

    client.get('https://example.com/data').subscribe();

    expect(http.expectOne('https://example.com/data').request.headers.has('Authorization')).toBe(
      false,
    );
  });

  it('ends the session on a 401', () => {
    const { client, http, auth } = setup();
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

    client.get(apiUrl).subscribe({ error: () => undefined });
    http.expectOne(apiUrl).flush(null, { status: 401, statusText: 'Unauthorized' });

    expect(auth.isAuthenticated()).toBe(false);
    expect(navigate).toHaveBeenCalledWith(['/login']);
  });

  it('keeps the session on a failed login', () => {
    const { client, http, auth } = setup();
    const loginUrl = `${environment.apiUrl}/api/auth/login`;

    client.post(loginUrl, {}).subscribe({ error: () => undefined });
    http.expectOne(loginUrl).flush(null, { status: 401, statusText: 'Unauthorized' });

    expect(auth.isAuthenticated()).toBe(true);
  });
});
