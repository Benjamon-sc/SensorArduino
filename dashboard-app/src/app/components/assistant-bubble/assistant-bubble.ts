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

  private formatMetricState(
    metric: 'temp' | 'humidity' | 'soil',
    state: 'low' | 'ideal' | 'high'
  ): string {
    if (state === 'ideal') return 'Bien ✅';
    if (metric === 'temp') return state === 'low' ? 'Hace frío 🥶' : 'Hace calor 🔥';
    if (metric === 'humidity') return state === 'low' ? 'Aire seco 🏜️' : 'Muy húmedo 🌫️';
    return 'Necesita agua 💧';
  }

  private buildBeginnerActions(h: CropHealthStatus): string[] {
    const actions: string[] = [];

    if (h.soilStatus === 'low') {
      actions.push('💧 Riega tu planta pronto, la tierra está un poco seca.');
    }
    if (h.tempStatus === 'low') {
      actions.push('🧥 Hace frío para tu planta: muévela a un lugar más tibio o protégela de corrientes frías.');
    } else if (h.tempStatus === 'high') {
      actions.push('🌬️ Hace demasiado calor: ventila el lugar o ponla en un sitio con más sombra.');
    }
    if (h.humidityStatus === 'low') {
      actions.push('🌫️ El aire está seco: puedes poner un recipiente con agua cerca para dar humedad.');
    } else if (h.humidityStatus === 'high') {
      actions.push('🪟 Hay mucha humedad en el aire: abre una ventana o ventila para evitar hongos.');
    }

    if (actions.length === 0) {
      if (h.vpdStatus === 'low') {
        actions.push('🪟 El aire está algo pesado: ventila un poco el espacio para que respire mejor.');
      } else if (h.vpdStatus === 'high') {
        actions.push('💧 El ambiente está algo seco: vigila que la tierra no se seque muy rápido.');
      } else {
        actions.push('🌿 ¡Todo está en orden! Tu planta está cómoda y no necesita cambios ahora.');
      }
    }

    return actions;
  }

  private buildLiveStatusFaq(): PlantFaq {
    const question = '¿Cómo está mi planta ahora?';
    if (!this.currentData || !this.healthStatus) {
      return {
        id: 'live-status',
        icon: '🩺',
        question,
        answer: `Todavía estoy esperando que el sensor envíe la primera lectura. En unos momentos te cuento cómo está tu ${this.activeProfile.name} 🌱.`,
      };
    }

    const d = this.currentData;
    const h = this.healthStatus;
    const t = this.activeProfile.thresholds;
    const statusIcon = h.status === 'optimal' ? '✅' : h.status === 'warning' ? '⚠️' : '🚨';
    const friendlyHeader =
      h.status === 'optimal'
        ? '¡Tu planta está feliz y cómoda!'
        : h.status === 'warning'
        ? 'Tu planta necesita un pequeño ajuste'
        : '¡Atención! Tu planta necesita ayuda pronto';

    const actions = this.buildBeginnerActions(h);

    const answer = [
      `${statusIcon} ${friendlyHeader}`,
      `• 🌡️ Temperatura: ${d.temperatura.toFixed(1)}°C (ideal ${t.temp_min}–${t.temp_max}°C) → ${this.formatMetricState('temp', h.tempStatus)}`,
      `• 💧 Humedad del aire: ${d.humedad.toFixed(1)}% (ideal ${t.humidity_min}–${t.humidity_max}%) → ${this.formatMetricState('humidity', h.humidityStatus)}`,
      `• 🌱 Humedad de la tierra: ${d.humedad_suelo.toFixed(1)}% (mínimo ${t.soil_min}%) → ${this.formatMetricState('soil', h.soilStatus)}`,
      '',
      '👉 Qué hacer ahora:',
      ...actions.map((a) => `• ${a}`),
    ].join('\n');

    return {
      id: 'live-status',
      icon: '🩺',
      question,
      answer,
    };
  }
}
