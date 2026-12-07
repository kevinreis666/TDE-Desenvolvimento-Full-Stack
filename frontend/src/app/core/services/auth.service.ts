import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { LoginResponse, UserSession } from '../models/api.models';

const TOKEN_KEY = 'avaliatech_jwt';
const USER_KEY = 'avaliatech_user';
const EXP_KEY = 'avaliatech_jwt_exp';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);

  private readonly tokenSignal = signal<string | null>(null);
  private readonly expSignal = signal<number | null>(null);
  private readonly userSignal = signal<UserSession | null>(null);

  readonly currentUser = this.userSignal.asReadonly();
  readonly sessionExpiresAt = this.expSignal.asReadonly();
  readonly isAdmin = computed(() => this.userSignal()?.perfil === 'ADMIN');

  // Lê todos os signals incondicionalmente antes do retorno para nunca sofrer curto-circuito no grafo reativo
  readonly isAuthenticated = computed(() => {
    const token = this.tokenSignal();
    const user = this.userSignal();
    const exp = this.expSignal();
    return Boolean(token && user && (!exp || Date.now() < exp));
  });

  readonly iniciais = computed(() => {
    const nome = this.userSignal()?.nome?.trim();
    if (!nome) return 'AT';
    const parts = nome.split(/\s+/);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }
    return nome.slice(0, 2).toUpperCase();
  });

  constructor() {
    this.hydrateFromStorage();
  }

  login(email: string, senha: string): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${environment.apiUrl}/auth/login`, { email, senha }).pipe(
      tap(res => {
        const expMs = this.extractJwtExpiryMs(res.token) ?? (Date.now() + (res.expiraEmMs || 86400000));
        localStorage.setItem(TOKEN_KEY, res.token);
        localStorage.setItem(EXP_KEY, String(expMs));
        localStorage.setItem(USER_KEY, JSON.stringify(res.usuario));

        this.tokenSignal.set(res.token);
        this.expSignal.set(expMs);
        this.userSignal.set(res.usuario);
      })
    );
  }

  refreshSession(): Observable<UserSession> {
    return this.http.get<UserSession>(`${environment.apiUrl}/auth/me`).pipe(
      tap(user => {
        localStorage.setItem(USER_KEY, JSON.stringify(user));
        this.userSignal.set(user);
      })
    );
  }

  updateStoredNameEmail(nome: string, email: string): void {
    const cur = this.userSignal();
    if (!cur) return;
    const updated: UserSession = { ...cur, nome, email };
    localStorage.setItem(USER_KEY, JSON.stringify(updated));
    this.userSignal.set(updated);
  }

  hasValidSession(): boolean {
    const token = this.tokenSignal();
    const user = this.userSignal();
    const exp = this.expSignal();

    if (!token || !user) {
      return false;
    }
    if (exp && Date.now() >= exp) {
      this.clearStorage();
      return false;
    }
    return true;
  }

  getToken(): string | null {
    const token = this.tokenSignal();
    if (!token) return null;

    const exp = this.expSignal();
    if (exp && Date.now() >= exp) {
      this.clearStorage();
      return null;
    }
    return token;
  }

  logout(redirect = true): void {
    this.clearStorage();
    if (redirect) {
      this.router.navigateByUrl('/login', { replaceUrl: true });
    }
  }

  private clearStorage(): void {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    localStorage.removeItem(EXP_KEY);
    this.tokenSignal.set(null);
    this.expSignal.set(null);
    this.userSignal.set(null);
  }

  private hydrateFromStorage(): void {
    const token = localStorage.getItem(TOKEN_KEY);
    const rawUser = localStorage.getItem(USER_KEY);
    if (!token || !rawUser) {
      return;
    }

    const expMs = Number(localStorage.getItem(EXP_KEY)) || this.extractJwtExpiryMs(token);
    if (expMs && Date.now() >= expMs) {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
      localStorage.removeItem(EXP_KEY);
      return;
    }

    try {
      const user = JSON.parse(rawUser) as UserSession;
      this.tokenSignal.set(token);
      this.expSignal.set(expMs);
      this.userSignal.set(user);
    } catch {
      this.clearStorage();
    }
  }

  private extractJwtExpiryMs(token: string): number | null {
    try {
      const parts = token.split('.');
      if (parts.length !== 3) return null;
      const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
      const payload = JSON.parse(atob(base64));
      return typeof payload.exp === 'number' ? payload.exp * 1000 : null;
    } catch {
      return null;
    }
  }
}
