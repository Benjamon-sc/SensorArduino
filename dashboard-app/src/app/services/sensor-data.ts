import { Injectable, inject } from '@angular/core';
import { BehaviorSubject, Observable, Subject } from 'rxjs';
import { WebsocketService } from './websocket';
import { AuthService } from './auth';
import {
  SensorData,
  AlertData,
  AlertThresholds,
  InitData,
} from '../models/sensor.models';

export interface DailyCaptureItem {
  date: string;
  file: string;
}

@Injectable({ providedIn: 'root' })
export class SensorDataService {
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
  private auth = inject(AuthService);

  private getAuthHeaders(extra: Record<string, string> = {}): Record<string, string> {
    const headers: Record<string, string> = { ...extra };
    const token = this.auth.getToken();
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    return headers;
  }

  private currentData$ = new BehaviorSubject<SensorData | null>(null);
  private history$ = new BehaviorSubject<SensorData[]>([]);
  private alerts$ = new BehaviorSubject<AlertData[]>([]);
  private thresholds$ = new BehaviorSubject<AlertThresholds>({
    temp_max: 35,
    temp_min: 5,
    humidity_max: 90,
    humidity_min: 20,
    soil_min: 20,
  });
  private esp32Online$ = new BehaviorSubject<boolean>(false);
  private cameraUpdate$ = new Subject<number>();

  constructor(private wsService: WebsocketService) {
    this.wsService.connect();
    this.wsService.getMessages().subscribe((msg) => {
      switch (msg.type) {
        case 'init': {
          const init: InitData = msg.data;
          if (init.last) this.currentData$.next(init.last);
          this.history$.next(init.history || []);
          this.thresholds$.next(init.thresholds);
          this.alerts$.next(init.alerts || []);
          this.esp32Online$.next(init.esp32_online);
          break;
        }
        case 'sensor_data':
          this.currentData$.next(msg.data);
          const history = [...this.history$.value, msg.data];
          if (history.length > 500) history.splice(0, history.length - 500);
          this.history$.next(history);
          this.esp32Online$.next(true);
          break;
        case 'camera_update':
          this.cameraUpdate$.next(msg.timestamp || Date.now());
          break;
        case 'alert':
          this.alerts$.next([...this.alerts$.value, msg.data]);
          break;
        case 'thresholds':
          this.thresholds$.next(msg.data);
          break;
        case 'status':
          this.esp32Online$.next(msg.data.esp32_online);
          break;
      }
    });
  }

  getCurrentData(): Observable<SensorData | null> {
    return this.currentData$.asObservable();
  }

  getHistory(): Observable<SensorData[]> {
    return this.history$.asObservable();
  }

  async getHistorySince(sinceMs: number): Promise<SensorData[]> {
    const sinceIso = new Date(sinceMs).toISOString();
    const res = await fetch(`${this.API_URL}/history?since=${encodeURIComponent(sinceIso)}`, {
      headers: this.getAuthHeaders(),
    });
    if (!res.ok) {
      throw new Error(`Error ${res.status} al obtener historial`);
    }
    const data = await res.json();
    return Array.isArray(data) ? data : [];
  }

  getAlerts(): Observable<AlertData[]> {
    return this.alerts$.asObservable();
  }

  getThresholds(): Observable<AlertThresholds> {
    return this.thresholds$.asObservable();
  }

  isEsp32Online(): Observable<boolean> {
    return this.esp32Online$.asObservable();
  }

  onCameraUpdate(): Observable<number> {
    return this.cameraUpdate$.asObservable();
  }

  async dismissAlert(id: string): Promise<void> {
    const key = typeof localStorage !== 'undefined' ? localStorage.getItem('dashboard_api_key') : null;
    const headers = this.getAuthHeaders({ 'Content-Type': 'application/json' });
    if (key) headers['X-API-Key'] = key;

    await fetch(`${this.API_URL}/alerts/dismiss`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ id }),
    }).catch(() => {});

    const updated = this.alerts$.value.map((a) =>
      a.id === id || id === 'all' ? { ...a, dismissed: true } : a
    );
    this.alerts$.next(updated);
  }

  async updateThresholds(thresholds: Partial<AlertThresholds>, apiKey?: string): Promise<void> {
    const key = apiKey ?? (typeof localStorage !== 'undefined' ? localStorage.getItem('dashboard_api_key') : null) ?? '';
    const headers = this.getAuthHeaders({ 'Content-Type': 'application/json' });
    if (key) {
      headers['X-API-Key'] = key;
    }

    const controller = new AbortController();
    const timeoutTimer = setTimeout(() => controller.abort(), 8000);

    try {
      const res = await fetch(`${this.API_URL}/thresholds`, {
        method: 'POST',
        headers,
        body: JSON.stringify(thresholds),
        signal: controller.signal,
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || `Error ${res.status}: no se pudieron actualizar los umbrales`);
      }

      const data = await res.json();
      this.thresholds$.next(data);
    } catch (err: any) {
      if (err.name === 'AbortError') {
        throw new Error('Tiempo de espera agotado al conectar con el servidor');
      }
      throw err;
    } finally {
      clearTimeout(timeoutTimer);
    }
  }

  getCameraStreamUrl(): string {
    const token = this.auth.getToken();
    const tokenParam = token ? `?token=${encodeURIComponent(token)}` : '';
    return `${this.API_URL}/camera/stream${tokenParam}`;
  }

  getCameraCaptureUrl(timestamp?: number): string {
    const params = new URLSearchParams();
    const token = this.auth.getToken();
    if (token) params.set('token', token);
    if (timestamp !== undefined) params.set('t', String(timestamp));
    const qs = params.toString();
    return `${this.API_URL}/camera/capture${qs ? `?${qs}` : ''}`;
  }

  async getDailyCaptures(): Promise<DailyCaptureItem[]> {
    const res = await fetch(`${this.API_URL}/camera/daily`, {
      headers: this.getAuthHeaders(),
    });
    if (!res.ok) {
      throw new Error(`Error ${res.status} al obtener capturas diarias`);
    }
    const data = await res.json();
    return Array.isArray(data?.captures) ? data.captures : [];
  }

  getDailyCaptureUrl(file: string): string {
    const token = this.auth.getToken();
    const tokenParam = token ? `?token=${encodeURIComponent(token)}` : '';
    return `${this.API_URL}/camera/daily/${encodeURIComponent(file)}${tokenParam}`;
  }

  getExportHistoryUrl(months: number = 3, format: string = 'xlsx'): string {
    const key = typeof localStorage !== 'undefined' ? localStorage.getItem('dashboard_api_key') : null;
    const keyParam = key ? `&key=${encodeURIComponent(key)}` : '';
    return `${this.API_URL}/history/download?months=${months}&format=${format}${keyParam}`;
  }

  async downloadHistory(months: number = 3, format: string = 'xlsx'): Promise<void> {
    const url = this.getExportHistoryUrl(months, format);
    const res = await fetch(url, { headers: this.getAuthHeaders() });
    if (!res.ok) {
      throw new Error(`Error ${res.status}: no se pudo generar el archivo de historial`);
    }

    const disposition = res.headers.get('content-disposition');
    let filename = `historial_sensores_${months}meses.${format}`;
    if (disposition) {
      const match = disposition.match(/filename="?([^"]+)"?/i);
      if (match && match[1]) {
        filename = match[1];
      }
    }

    const blob = await res.blob();
    const blobUrl = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = blobUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => window.URL.revokeObjectURL(blobUrl), 1000);
  }

  // Compatibilidad hacia atrás
  async downloadHistoryCsv(months: number = 3): Promise<void> {
    await this.downloadHistory(months, 'csv');
  }
}
