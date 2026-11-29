import { Component, OnInit, OnDestroy, signal, inject } from '@angular/core';
import { SensorCardsComponent } from '../sensor-cards/sensor-cards';
import { CameraViewComponent } from '../camera-view/camera-view';
import { SensorChartsComponent } from '../sensor-charts/sensor-charts';
import { AlertsPanelComponent } from '../alerts-panel/alerts-panel';
import { SettingsPanelComponent } from '../settings-panel/settings-panel';
import { ProfileSelectorComponent } from '../profile-selector/profile-selector';
import { AssistantBubbleComponent } from '../assistant-bubble/assistant-bubble';
import { SensorDataService } from '../../services/sensor-data';
import { AuthService } from '../../services/auth';
import { AsyncPipe } from '@angular/common';

const MUSIC_MUTED_KEY = 'broteconnect_bg_music_muted';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    SensorCardsComponent,
    CameraViewComponent,
    SensorChartsComponent,
    AlertsPanelComponent,
    SettingsPanelComponent,
    ProfileSelectorComponent,
    AssistantBubbleComponent,
    AsyncPipe,
  ],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss',
})
export class DashboardComponent implements OnInit, OnDestroy {
  private sensorService = inject(SensorDataService);
  private authService = inject(AuthService);
  esp32Online$ = this.sensorService.isEsp32Online();
  showSettings = false;

  isMusicPlaying = signal(false);
  isMusicMuted = false;
  private bgAudio: HTMLAudioElement | null = null;
  private unlockListener: (() => void) | null = null;

  constructor() {}

  ngOnInit(): void {
    try {
      this.isMusicMuted = localStorage.getItem(MUSIC_MUTED_KEY) === 'true';
    } catch {
      this.isMusicMuted = false;
    }

    this.bgAudio = new Audio('/frutiger-aero.mp3');
    this.bgAudio.loop = true;
    this.bgAudio.volume = 0.35;
    this.bgAudio.preload = 'auto';
    this.bgAudio.addEventListener('play', this.onAudioStateChange);
    this.bgAudio.addEventListener('pause', this.onAudioStateChange);

    if (!this.isMusicMuted) {
      this.tryPlayMusic();
    }
  }

  private onAudioStateChange = (): void => {
    this.isMusicPlaying.set(Boolean(this.bgAudio && !this.bgAudio.paused));
  };

  ngOnDestroy(): void {
    this.removeUnlockListener();
    if (this.bgAudio) {
      this.bgAudio.removeEventListener('play', this.onAudioStateChange);
      this.bgAudio.removeEventListener('pause', this.onAudioStateChange);
      this.bgAudio.pause();
      this.bgAudio.src = '';
      this.bgAudio = null;
    }
  }

  private tryPlayMusic(): void {
    if (!this.bgAudio || this.isMusicMuted) return;

    this.bgAudio
      .play()
      .then(() => {
        this.isMusicPlaying.set(true);
        this.removeUnlockListener();
      })
      .catch(() => {
        this.isMusicPlaying.set(false);
        // Navegador bloqueó el autoplay con sonido: iniciar en la primera interacción
        this.attachUnlockListener();
      });
  }

  private attachUnlockListener(): void {
    if (this.unlockListener) return;
    this.unlockListener = () => {
      if (!this.isMusicMuted) {
        this.tryPlayMusic();
      }
      this.removeUnlockListener();
    };
    document.addEventListener('pointerdown', this.unlockListener, { once: true });
    document.addEventListener('keydown', this.unlockListener, { once: true });
  }

  private removeUnlockListener(): void {
    if (!this.unlockListener) return;
    document.removeEventListener('pointerdown', this.unlockListener);
    document.removeEventListener('keydown', this.unlockListener);
    this.unlockListener = null;
  }

  toggleMusic(): void {
    if (!this.bgAudio) return;

    if (this.isMusicPlaying()) {
      this.bgAudio.pause();
      this.isMusicPlaying.set(false);
      this.isMusicMuted = true;
      this.removeUnlockListener();
    } else {
      this.isMusicMuted = false;
      this.isMusicPlaying.set(true);
      this.tryPlayMusic();
    }

    try {
      localStorage.setItem(MUSIC_MUTED_KEY, String(this.isMusicMuted));
    } catch {
      // Ignorar si localStorage no está disponible
    }
  }

  toggleSettings(): void {
    this.showSettings = !this.showSettings;
  }

  logout(): void {
    this.authService.logout();
  }
}
