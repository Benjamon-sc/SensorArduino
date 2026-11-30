import {
  Component,
  OnInit,
  OnDestroy,
  ViewChild,
  ElementRef,
  AfterViewInit,
  ChangeDetectorRef,
} from '@angular/core';
import { Subscription, combineLatest } from 'rxjs';
import { Chart, registerables } from 'chart.js';
import { SensorDataService } from '../../services/sensor-data';
import { PlantProfileService } from '../../services/plant-profile.service';
import { SensorData, PlantProfile } from '../../models/sensor.models';

Chart.register(...registerables);

export type TimeFormatOption = 'date-time' | 'time-only' | 'full-date-time' | 'date-time-12h';

export interface MetricSummary {
  min: number | null;
  max: number | null;
  avg: number | null;
}

export interface DailySummary {
  count: number;
  temp: MetricSummary;
  hum: MetricSummary;
  soil: MetricSummary;
}

const TIME_FORMAT_STORAGE_KEY = 'broteconnect_chart_time_format';
const ONE_DAY_MS = 24 * 60 * 60 * 1000;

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
  private history24hBase: SensorData[] = [];
  activeProfile: PlantProfile;
  dailySummary: DailySummary = {
    count: 0,
    temp: { min: null, max: null, avg: null },
    hum: { min: null, max: null, avg: null },
    soil: { min: null, max: null, avg: null },
  };
  downloading = false;
  selectedTimeFormat: TimeFormatOption = 'date-time';

  constructor(
    private sensorService: SensorDataService,
    private plantProfileService: PlantProfileService,
    private cdr: ChangeDetectorRef
  ) {
    this.activeProfile = this.plantProfileService.getCurrentProfileSync();
  }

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
    void this.load24hHistory();

    this.sub = combineLatest([
      this.sensorService.getHistory(),
      this.plantProfileService.getActiveProfile(),
    ]).subscribe(([history, profile]) => {
      this.activeProfile = profile;
      this.updateCharts(history);
      this.updateDailySummary(history);
      this.cdr.markForCheck();
    });
  }

  private async load24hHistory(): Promise<void> {
    try {
      const sinceMs = Date.now() - ONE_DAY_MS;
      this.history24hBase = await this.sensorService.getHistorySince(sinceMs);
      this.updateDailySummary(this.latestHistory);
      this.cdr.markForCheck();
    } catch {
      // Si falla (p. ej. sin sesión aún), se usa el historial en memoria
    }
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
        legend: {
          display: true,
          labels: {
            color: colors.textSecondary,
            boxWidth: 14,
            boxHeight: 2,
            padding: 10,
            font: { size: 11 },
          },
        },
        title: {
          display: true,
          text: title,
          color: colors.text,
          font: { size: 14, weight: '600' },
          padding: { bottom: 6 },
        },
        tooltip: {
          callbacks: {
            label: (ctx: any) => `${ctx.dataset.label}: ${this.formatNumber(ctx.parsed.y)}${yUnit}`,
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

  private buildRangeDataset(label: string, color: string): any {
    return {
      label,
      data: [],
      borderColor: color,
      borderDash: [6, 4],
      borderWidth: 1.5,
      pointRadius: 0,
      pointHoverRadius: 0,
      fill: false,
      tension: 0,
    };
  }

  private createCharts(): void {
    this.tempChart = new Chart(this.tempCanvas.nativeElement, {
      type: 'line',
      data: {
        labels: [],
        datasets: [
          {
            label: 'Temperatura',
            data: [],
            borderColor: '#D90429',
            backgroundColor: 'rgba(217, 4, 41, 0.12)',
            fill: true,
          },
          this.buildRangeDataset('Mín. óptimo', '#0284C7'),
          this.buildRangeDataset('Máx. óptimo', '#D97706'),
        ],
      },
      options: this.commonOptions('🌡️ Temperatura', '°C', 0, 50),
    });

    this.humChart = new Chart(this.humCanvas.nativeElement, {
      type: 'line',
      data: {
        labels: [],
        datasets: [
          {
            label: 'Humedad',
            data: [],
            borderColor: '#00BFFF',
            backgroundColor: 'rgba(0, 191, 255, 0.15)',
            fill: true,
          },
          this.buildRangeDataset('Mín. óptimo', '#0284C7'),
          this.buildRangeDataset('Máx. óptimo', '#D97706'),
        ],
      },
      options: this.commonOptions('💧 Humedad Ambiente', '%', 0, 100),
    });

    this.soilChart = new Chart(this.soilCanvas.nativeElement, {
      type: 'line',
      data: {
        labels: [],
        datasets: [
          {
            label: 'Humedad del Suelo',
            data: [],
            borderColor: '#2B9348',
            backgroundColor: 'rgba(43, 147, 72, 0.15)',
            fill: true,
          },
          this.buildRangeDataset('Mín. óptimo', '#059669'),
        ],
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
    const len = labels.length;
    const t = this.activeProfile.thresholds;

    this.tempChart.data.labels = labels;
    this.tempChart.data.datasets[0].data = history.map((d) =>
      d.temperatura !== undefined && d.temperatura !== null
        ? Number(Number(d.temperatura).toFixed(2))
        : null
    );
    this.tempChart.data.datasets[1].label = `Mín. (${t.temp_min}°C)`;
    this.tempChart.data.datasets[1].data = Array(len).fill(t.temp_min);
    this.tempChart.data.datasets[2].label = `Máx. (${t.temp_max}°C)`;
    this.tempChart.data.datasets[2].data = Array(len).fill(t.temp_max);
    this.tempChart.update('none');

    this.humChart.data.labels = labels;
    this.humChart.data.datasets[0].data = history.map((d) =>
      d.humedad !== undefined && d.humedad !== null
        ? Number(Number(d.humedad).toFixed(2))
        : null
    );
    this.humChart.data.datasets[1].label = `Mín. (${t.humidity_min}%)`;
    this.humChart.data.datasets[1].data = Array(len).fill(t.humidity_min);
    this.humChart.data.datasets[2].label = `Máx. (${t.humidity_max}%)`;
    this.humChart.data.datasets[2].data = Array(len).fill(t.humidity_max);
    this.humChart.update('none');

    this.soilChart.data.labels = labels;
    this.soilChart.data.datasets[0].data = history.map((d) =>
      d.humedad_suelo !== undefined && d.humedad_suelo !== null
        ? Number(Number(d.humedad_suelo).toFixed(2))
        : null
    );
    this.soilChart.data.datasets[1].label = `Mín. (${t.soil_min}%)`;
    this.soilChart.data.datasets[1].data = Array(len).fill(t.soil_min);
    this.soilChart.update('none');
  }

  private updateDailySummary(liveHistory: SensorData[]): void {
    const cutoff = Date.now() - ONE_DAY_MS;
    const mergedByTs = new Map<number, SensorData>();

    for (const item of this.history24hBase) {
      if (item.timestamp >= cutoff) mergedByTs.set(item.timestamp, item);
    }
    for (const item of liveHistory) {
      if (item.timestamp >= cutoff) mergedByTs.set(item.timestamp, item);
    }

    const last24h = Array.from(mergedByTs.values());
    this.dailySummary = {
      count: last24h.length,
      temp: this.computeMetricStats(last24h, 'temperatura'),
      hum: this.computeMetricStats(last24h, 'humedad'),
      soil: this.computeMetricStats(last24h, 'humedad_suelo'),
    };
  }

  private computeMetricStats(
    readings: SensorData[],
    key: 'temperatura' | 'humedad' | 'humedad_suelo'
  ): MetricSummary {
    const values = readings
      .map((r) => Number(r[key]))
      .filter((v) => !isNaN(v) && isFinite(v));

    if (values.length === 0) {
      return { min: null, max: null, avg: null };
    }

    const min = Math.min(...values);
    const max = Math.max(...values);
    const avg = values.reduce((acc, v) => acc + v, 0) / values.length;
    return { min, max, avg };
  }

  formatStat(val: number | null, unit: string): string {
    if (val === null || isNaN(val)) return '--';
    return `${val.toFixed(1)}${unit}`;
  }
}
