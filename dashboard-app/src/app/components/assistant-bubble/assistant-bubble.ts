import { Component, inject, ChangeDetectorRef, HostListener, ElementRef, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Subscription } from 'rxjs';
import { PlantProfileService } from '../../services/plant-profile.service';
import { PlantFaq, PlantProfile } from '../../models/plant-profiles.models';

@Component({
  selector: 'app-assistant-bubble',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './assistant-bubble.html',
  styleUrl: './assistant-bubble.scss',
})
export class AssistantBubbleComponent implements OnInit, OnDestroy {
  private plantService = inject(PlantProfileService);
  private cdr = inject(ChangeDetectorRef);
  private elementRef = inject(ElementRef);
  private sub?: Subscription;

  activeProfile: PlantProfile = this.plantService.getCurrentProfileSync();
  isOpen = false;
  selectedFaq: PlantFaq | null = null;

  ngOnInit(): void {
    this.sub = this.plantService.getActiveProfile().subscribe((profile) => {
      if (profile.id !== this.activeProfile.id) {
        this.selectedFaq = null;
      }
      this.activeProfile = profile;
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
    this.selectedFaq = faq;
    this.cdr.markForCheck();
  }

  backToQuestions(): void {
    this.selectedFaq = null;
    this.cdr.markForCheck();
  }
}
