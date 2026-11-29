import {
  Component,
  OnInit,
  OnDestroy,
  ViewChild,
  ElementRef,
  AfterViewInit,
  ChangeDetectorRef,
} from '@angular/core';
import { Subscription } from 'rxjs';
import { Chart, registerables } from 'chart.js';
import { SensorDataService } from '../../services/sensor-data';
import { SensorData } from '../../models/sensor.models';

Chart.register(...registerables);

export type TimeFormatOption = 'date-time' | 'time-only' | 'full-date-time' | 'date-time-12h';

const TIME_FORMAT_STORAGE_KEY = 'broteconnect_chart_time_format';

@Component({
  selector: 'app-sensor-charts',
  standalone: true,
  templateUrl: './sensor-charts.html',
  styleUrl: './sensor-charts.scss',
})
export class SensorChartsComponent implements OnInit, AfterViewInit, OnDestroy {
  @ViewChild('tempChart') tempCanvas!: ElementRef<HTMLCanvasElement>;
  @ViewChild('humChart') humCanvas!: ElementRef<HTMLCanvasElement>;
  @ViewChild('soilChart') soilCanvas!: ElementRef<HTMLCanvasElement>;

  private tempChart!: Chart;
  private humChart!: Chart;
  private soilChart!: Chart;
  private sub!: Subscription;
  private latestHistory: SensorData[] = [];
  downloading = false;
  selectedTimeFormat: TimeFormatOption = 'date-time';

  constructor(
    private sensorService: SensorDataService,
    private cdr: ChangeDetectorRef
  ) {}

  async downloadHistory(monthsVal: string | number = 3, formatVal: string = 'xlsx'): Promise<void> {
    if (this.downloading) return;
    const months = Number(monthsVal) || 3;
    const format = formatVal === 'csv' ? 'csv' : 'xlsx';
    this.downloading = true;
    this.cdr.markForCheck();

    try {
      await this.sensorService.downloadHistory(months, format);
    } catch (err) {
      console.error('⚠️ Error en la descarga del historial:', err);
    } finally {
      this.downloading = false;
      this.cdr.markForCheck();
    }
  }

  ngOnInit(): void {
    try {
      const saved = localStorage.getItem(TIME_FORMAT_STORAGE_KEY) as TimeFormatOption | null;
      if (saved && ['date-time', 'time-only', 'full-date-time', 'date-time-12h'].includes(saved)) {
        this.selectedTimeFormat = saved;
      }
    } catch {
      // Ignorar si localStorage no está disponible
    }
  }

  onTimeFormatChange(value: string): void {
    const validFormats: TimeFormatOption[] = ['date-time', 'time-only', 'full-date-time', 'date-time-12h'];
    if (!validFormats.includes(value as TimeFormatOption)) return;

    this.selectedTimeFormat = value as TimeFormatOption;
    try {
      localStorage.setItem(TIME_FORMAT_STORAGE_KEY, this.selectedTimeFormat);
    } catch {
      // Ignorar si localStorage no está disponible
    }

    if (this.latestHistory.length > 0) {
      this.updateCharts(this.latestHistory);
    }
  }

  ngAfterViewInit(): void {
    this.createCharts();

    this.sub = this.sensorService.getHistory().subscribe((history) => {
      this.updateCharts(history);
    });
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
    this.tempChart?.destroy();
    this.humChart?.destroy();
    this.soilChart?.destroy();
  }

  private getChartColors() {
    const styles = getComputedStyle(document.documentElement);
    return {
      text: styles.getPropertyValue('--text').trim() || '#1e293b',
      textSecondary: styles.getPropertyValue('--text-secondary').trim() || '#64748b',
      border: styles.getPropertyValue('--border').trim() || '#e2e8f0',
      grid: styles.getPropertyValue('--hover').trim() || '#f1f5f9',
    };
  }

  private formatNumber(val: any): string {
    if (val === null || val === undefined || isNaN(Number(val))) {
      return '';
    }
    const num = Number(val);
    return Number(num.toFixed(2)).toLocaleString('es-AR', { maximumFractionDigits: 2 });
  }

  private commonOptions(title: string, yUnit: string, minY: number = 0, maxY: number = 100): any {
    const colors = this.getChartColors();
    return {
      responsive: true,
      maintainAspectRatio: false,
      animation: { duration: 300 },
      plugins: {
        legend: { display: false },
        title: {
          display: true,
          text: title,
          color: colors.text,
          font: { size: 14, weight: '600' },
          padding: { bottom: 10 },
        },
        tooltip: {
          callbacks: {
            label: (ctx: any) => `${this.formatNumber(ctx.parsed.y)}${yUnit}`,
          },
        },
      },
      scales: {
        x: {
          ticks: {
            color: colors.textSecondary,
            maxTicksLimit: 8,
            font: { size: 11 },
          },
          grid: { color: colors.grid },
        },
        y: {
          min: minY,
          max: maxY,
          suggestedMin: minY,
          suggestedMax: maxY,
          ticks: {
            color: colors.textSecondary,
            font: { size: 11 },
            precision: 2,
            callback: (v: any) => `${this.formatNumber(v)}${yUnit}`,
          },
          grid: { color: colors.grid },
        },
      },
      elements: {
        point: { radius: 0, hitRadius: 8 },
        line: { tension: 0.3, borderWidth: 2 },
      },
    };
  }

  private createCharts(): void {
    this.tempChart = new Chart(this.tempCanvas.nativeElement, {
      type: 'line',
      data: {
        labels: [],
        datasets: [{
          label: 'Temperatura',
          data: [],
          borderColor: '#D90429',
          backgroundColor: 'rgba(217, 4, 41, 0.12)',
          fill: true,
        }],
      },
      options: this.commonOptions('🌡️ Temperatura', '°C', 0, 100),
    });

    this.humChart = new Chart(this.humCanvas.nativeElement, {
      type: 'line',
      data: {
        labels: [],
        datasets: [{
          label: 'Humedad',
          data: [],
          borderColor: '#00BFFF',
          backgroundColor: 'rgba(0, 191, 255, 0.15)',
          fill: true,
        }],
      },
      options: this.commonOptions('💧 Humedad Ambiente', '%', 0, 100),
    });

    this.soilChart = new Chart(this.soilCanvas.nativeElement, {
      type: 'line',
      data: {
        labels: [],
        datasets: [{
          label: 'Humedad del Suelo',
          data: [],
          borderColor: '#2B9348',
          backgroundColor: 'rgba(43, 147, 72, 0.15)',
          fill: true,
        }],
      },
      options: this.commonOptions('🌱 Humedad del Suelo', '%', 0, 100),
    });
  }

  private formatTimestamp(timestamp: string | number | Date): string {
    const date = new Date(timestamp);
    if (isNaN(date.getTime())) return '';

    const formatOptions: Record<TimeFormatOption, Intl.DateTimeFormatOptions> = {
      'date-time': { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false },
      'time-only': { hour: '2-digit', minute: '2-digit', hour12: false },
      'full-date-time': { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false },
      'date-time-12h': { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', hour12: true },
    };

    const options = formatOptions[this.selectedTimeFormat] || formatOptions['date-time'];
    const formatted = this.selectedTimeFormat === 'time-only'
      ? date.toLocaleTimeString('es-AR', options)
      : date.toLocaleString('es-AR', options);

    return formatted.replace(',', '');
  }

  private updateCharts(history: SensorData[]): void {
    this.latestHistory = history;
    const labels = history.map((d) => this.formatTimestamp(d.timestamp));

    this.tempChart.data.labels = labels;
    this.tempChart.data.datasets[0].data = history.map((d) =>
      d.temperatura !== undefined && d.temperatura !== null
        ? Number(Number(d.temperatura).toFixed(2))
        : null
    );
    this.tempChart.update('none');

    this.humChart.data.labels = labels;
    this.humChart.data.datasets[0].data = history.map((d) =>
      d.humedad !== undefined && d.humedad !== null
        ? Number(Number(d.humedad).toFixed(2))
        : null
    );
    this.humChart.update('none');

    this.soilChart.data.labels = labels;
    this.soilChart.data.datasets[0].data = history.map((d) =>
      d.humedad_suelo !== undefined && d.humedad_suelo !== null
        ? Number(Number(d.humedad_suelo).toFixed(2))
        : null
    );
    this.soilChart.update('none');
  }
}
