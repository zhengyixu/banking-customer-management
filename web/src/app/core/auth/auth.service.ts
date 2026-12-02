import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';

export type Role = 'Viewer' | 'Banker' | 'Admin';

export interface Session {
  accessToken: string;
  expiresAt: string;
  email: string;
  displayName: string;
  role: Role;
}

const STORAGE_KEY = 'banking.session';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly sessionState = signal<Session | null>(this.restore());

  readonly session = this.sessionState.asReadonly();
  readonly isAuthenticated = computed(() => this.sessionState() !== null);
  readonly role = computed(() => this.sessionState()?.role ?? null);
  readonly canEdit = computed(() => this.role() === 'Banker' || this.role() === 'Admin');
  readonly canClose = computed(() => this.role() === 'Admin');

  login(email: string, password: string): Observable<Session> {
    return this.http
      .post<Session>(`${environment.apiUrl}/api/auth/login`, { email, password })
      .pipe(tap((session) => this.store(session)));
  }

  logout(): void {
    sessionStorage.removeItem(STORAGE_KEY);
    this.sessionState.set(null);
  }

  private store(session: Session): void {
    // sessionStorage, not localStorage: the token is gone when the tab closes.
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(session));
    this.sessionState.set(session);
  }

  private restore(): Session | null {
    const stored = sessionStorage.getItem(STORAGE_KEY);
    if (!stored) {
      return null;
    }
    try {
      const session = JSON.parse(stored) as Session;
      return new Date(session.expiresAt) > new Date() ? session : null;
    } catch {
      // Corrupt or hand-edited storage: start signed out instead of failing to start the app.
      sessionStorage.removeItem(STORAGE_KEY);
      return null;
    }
  }
}
