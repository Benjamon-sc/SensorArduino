import { Component, inject, ChangeDetectorRef, HostListener, ElementRef, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Subscription, combineLatest } from 'rxjs';
import { PlantProfileService, CropHealthStatus } from '../../services/plant-profile.service';
import { SensorDataService } from '../../services/sensor-data';
import { PlantFaq, PlantProfile } from '../../models/plant-profiles.models';
import { SensorData } from '../../models/sensor.models';

@Component({
  selector: 'app-assistant-bubble',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './assistant-bubble.html',
  styleUrl: './assistant-bubble.scss',
})
export class AssistantBubbleComponent implements OnInit, OnDestroy {
  private plantService = inject(PlantProfileService);
  private sensorService = inject(SensorDataService);
  private cdr = inject(ChangeDetectorRef);
  private elementRef = inject(ElementRef);
  private sub?: Subscription;

  activeProfile: PlantProfile = this.plantService.getCurrentProfileSync();
  currentData: SensorData | null = null;
  healthStatus: CropHealthStatus | null = null;
  isOpen = false;
  selectedFaq: PlantFaq | null = null;
  isLiveStatusSelected = false;

  ngOnInit(): void {
    this.sub = combineLatest([
      this.plantService.getActiveProfile(),
      this.sensorService.getCurrentData(),
      this.plantService.getCropHealthStatus(),
    ]).subscribe(([profile, sensorData, health]) => {
      if (profile.id !== this.activeProfile.id) {
        this.selectedFaq = null;
        this.isLiveStatusSelected = false;
      }
      this.activeProfile = profile;
      this.currentData = sensorData;
      this.healthStatus = health;
      if (this.isLiveStatusSelected) {
        this.selectedFaq = this.buildLiveStatusFaq();
      }
      this.cdr.markForCheck();
    });
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (this.isOpen && !this.elementRef.nativeElement.contains(event.target)) {
      this.isOpen = false;
      this.cdr.markForCheck();
    }
  }

  toggleMenu(): void {
    this.isOpen = !this.isOpen;
    this.cdr.markForCheck();
  }

  closeMenu(): void {
    this.isOpen = false;
    this.cdr.markForCheck();
  }

  selectFaq(faq: PlantFaq): void {
    this.isLiveStatusSelected = false;
    this.selectedFaq = faq;
    this.cdr.markForCheck();
  }

  askLiveStatus(): void {
    this.isLiveStatusSelected = true;
    this.selectedFaq = this.buildLiveStatusFaq();
    this.cdr.markForCheck();
  }

  backToQuestions(): void {
    this.isLiveStatusSelected = false;
    this.selectedFaq = null;
    this.cdr.markForCheck();
  }

  private formatMetricState(state: 'low' | 'ideal' | 'high'): string {
    if (state === 'low') return 'Bajo ⬇️';
    if (state === 'high') return 'Alto ⬆️';
    return 'Óptimo ✅';
  }

  private buildLiveStatusFaq(): PlantFaq {
    const question = '¿Cómo está mi planta ahora?';
    if (!this.currentData || !this.healthStatus) {
      return {
        id: 'live-status',
        icon: '🩺',
        question,
        answer: `Aún no hay lecturas recientes de los sensores. En cuanto el ESP32 envíe datos, podré diagnosticar el estado de tu ${this.activeProfile.name}.`,
      };
    }

    const d = this.currentData;
    const h = this.healthStatus;
    const t = this.activeProfile.thresholds;
    const statusIcon = h.status === 'optimal' ? '✅' : h.status === 'warning' ? '⚠️' : '🚨';

    const answer = [
      `${statusIcon} Estado general: ${h.label}`,
      `• 🌡️ Temperatura: ${d.temperatura.toFixed(1)}°C (óptimo ${t.temp_min}–${t.temp_max}°C) → ${this.formatMetricState(h.tempStatus)}`,
      `• 💧 Humedad amb.: ${d.humedad.toFixed(1)}% (óptimo ${t.humidity_min}–${t.humidity_max}%) → ${this.formatMetricState(h.humidityStatus)}`,
      `• 🌱 Suelo: ${d.humedad_suelo.toFixed(1)}% (mín. ${t.soil_min}%) → ${this.formatMetricState(h.soilStatus)}`,
      `• 💨 VPD: ${h.vpd} kPa (${h.vpdLabel})`,
      '',
      `💡 Recomendación: ${h.advice}`,
    ].join('\n');

    return {
      id: 'live-status',
      icon: '🩺',
      question,
      answer,
    };
  }
}
