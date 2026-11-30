import { Component, OnInit, OnDestroy, ChangeDetectorRef } from '@angular/core';
import { Subscription } from 'rxjs';
import { SensorDataService, DailyCaptureItem } from '../../services/sensor-data';

@Component({
  selector: 'app-camera-view',
  standalone: true,
  templateUrl: './camera-view.html',
  styleUrl: './camera-view.scss',
})
export class CameraViewComponent implements OnInit, OnDestroy {
  streamUrl: string;
  captureUrl: string;
  isStreaming = false; // Modo captura reactiva por defecto (ahorro de ancho de banda)
  lastCaptureUrl: string | null = null;
  dailyCaptures: DailyCaptureItem[] = [];
  selectedDailyFile = '';
  private sub?: Subscription;

  constructor(
    private sensorService: SensorDataService,
    private cdr: ChangeDetectorRef
  ) {
    this.streamUrl = this.sensorService.getCameraStreamUrl();
    this.captureUrl = this.sensorService.getCameraCaptureUrl();
  }

  ngOnInit(): void {
    // Cargar captura inicial y lista de capturas diarias
    this.takeSnapshot();
    void this.loadDailyCaptures();

    // Auto-actualizar la imagen cada vez que el ESP32 sube una nueva foto
    this.sub = this.sensorService.onCameraUpdate().subscribe((timestamp) => {
      if (!this.selectedDailyFile) {
        this.lastCaptureUrl = this.sensorService.getCameraCaptureUrl(timestamp);
        this.cdr.markForCheck();
      }
      if (this.dailyCaptures.length === 0) {
        void this.loadDailyCaptures();
      }
    });
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
  }

  async loadDailyCaptures(): Promise<void> {
    try {
      this.dailyCaptures = await this.sensorService.getDailyCaptures();
      this.cdr.markForCheck();
    } catch {
      // Silenciar si aún no hay sesión o capturas guardadas
    }
  }

  onDailyCaptureChange(file: string): void {
    this.selectedDailyFile = file;
    if (file) {
      this.isStreaming = false;
      this.lastCaptureUrl = this.sensorService.getDailyCaptureUrl(file);
    } else {
      this.takeSnapshot();
    }
    this.cdr.markForCheck();
  }

  setStreaming(mode: boolean): void {
    this.isStreaming = mode;
    if (!this.isStreaming) {
      if (this.selectedDailyFile) {
        this.lastCaptureUrl = this.sensorService.getDailyCaptureUrl(this.selectedDailyFile);
      } else {
        this.takeSnapshot();
      }
    }
  }

  takeSnapshot(): void {
    // Añadir timestamp para evitar cache del navegador
    this.selectedDailyFile = '';
    this.lastCaptureUrl = this.sensorService.getCameraCaptureUrl(Date.now());
  }

  onImageError(): void {
    this.lastCaptureUrl = null;
  }
}
