import { Injectable, signal } from '@angular/core';

const SESSION_TOKEN_KEY = 'broteconnect_session_token';

@Injectable({ providedIn: 'root' })
export class AuthService {
  readonly authenticated = signal(false);
  readonly username = signal<string | null>(null);
  readonly checking = signal(false);

  private getApiUrl(): string {
    if (typeof window !== 'undefined' && window.location) {
      if (window.location.port === '4200') {
        return `http://${window.location.hostname}:3000/api`;
      }
      return `${window.location.protocol}//${window.location.host}/api`;
    }
    return 'http://localhost:3000/api';
  }

  private readonly API_URL = this.getApiUrl();

  getToken(): string | null {
    return this.getStoredToken();
  }

  private getStoredToken(): string | null {
    try {
      return localStorage.getItem(SESSION_TOKEN_KEY);
    } catch {
      return null;
    }
  }

  private setStoredToken(token: string | null): void {
    try {
      if (token) {
        localStorage.setItem(SESSION_TOKEN_KEY, token);
      } else {
        localStorage.removeItem(SESSION_TOKEN_KEY);
      }
    } catch {
      // Ignorar si localStorage no está disponible
    }
  }

  async checkSession(): Promise<void> {
    const token = this.getStoredToken();
    if (!token) {
      this.authenticated.set(false);
      this.username.set(null);
      this.checking.set(false);
      return;
    }

    this.checking.set(true);

    try {
      const res = await fetch(`${this.API_URL}/auth/session`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        this.authenticated.set(true);
        this.username.set(data.username || null);
      } else {
        this.setStoredToken(null);
        this.authenticated.set(false);
        this.username.set(null);
      }
    } catch {
      this.authenticated.set(false);
      this.username.set(null);
    } finally {
      this.checking.set(false);
    }
  }

  async login(username: string, password: string): Promise<{ ok: boolean; error?: string }> {
    try {
      const res = await fetch(`${this.API_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: username.trim(), password }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.token) {
        return { ok: false, error: data.error || 'Usuario o contraseña incorrectos' };
      }

      this.setStoredToken(data.token);
      this.username.set(data.username || username.trim());
      this.authenticated.set(true);
      return { ok: true };
    } catch {
      return { ok: false, error: 'No se pudo conectar con el servidor' };
    }
  }

  async logout(): Promise<void> {
    const token = this.getStoredToken();
    this.setStoredToken(null);
    this.authenticated.set(false);
    this.username.set(null);

    if (token) {
      try {
        await fetch(`${this.API_URL}/auth/logout`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
        });
      } catch {
        // Ignorar errores de red al cerrar sesión
      }
    }
  }
}
