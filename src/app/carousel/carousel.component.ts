import {
  Component,
  Input,
  AfterViewInit,
  OnDestroy,
  OnChanges,
  Output,
  EventEmitter,
  ViewChild,
  ElementRef,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import Swiper from 'swiper';
import { Navigation } from 'swiper/modules';

@Component({
  selector: 'app-carousel',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="section-head">
      <h2 class="section-title">
        <span class="section-eyebrow">{{ eyebrow }}</span>
        {{ heading }}
      </h2>
      <div class="carousel-nav" *ngIf="items.length > 0">
        <button #prevBtn type="button" class="carousel-arrow carousel-arrow--prev" aria-label="Previous slides">
          <svg width="6" height="10" viewBox="0 0 6 10" aria-hidden="true"><path d="M5 1 1 5l4 4" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>
        </button>
        <button #nextBtn type="button" class="carousel-arrow carousel-arrow--next" aria-label="Next slides">
          <svg width="6" height="10" viewBox="0 0 6 10" aria-hidden="true"><path d="m1 1 4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>
        </button>
      </div>
    </div>

    <div class="swiper" #swiper *ngIf="items.length > 0; else noItems">
      <div class="swiper-wrapper">
        <div class="swiper-slide" *ngFor="let item of items; let i = index" [style.--i]="i">
          <a
            class="card"
            [class.card--soon]="!linkOf(item)"
            [attr.href]="linkOf(item)"
            [attr.target]="linkOf(item) && !isMail(item) && !item.detail ? '_blank' : null"
            [attr.rel]="linkOf(item) && !isMail(item) && !item.detail ? 'noopener' : null"
            [attr.aria-disabled]="linkOf(item) ? null : 'true'"
            [attr.tabindex]="linkOf(item) ? null : '0'"
            [attr.aria-haspopup]="item.detail ? 'dialog' : null"
            (click)="onCardClick($event, item)"
          >
            <div class="card-media">
              <img [src]="item.image" [alt]="item.title" loading="lazy" />
              <span class="card-overlay" aria-hidden="true"></span>
              <span class="card-cta">
                {{ !linkOf(item) ? 'Coming Soon' : isMail(item) ? 'Request Access' : 'View Details' }}
                <svg *ngIf="linkOf(item)" width="14" height="9" viewBox="0 0 14 9" aria-hidden="true"><path d="M0 4.5h12.5M9 1l3.5 3.5L9 8" fill="none" stroke="currentColor" stroke-width="1"/></svg>
              </span>
            </div>
            <div class="card-text">
              <span class="card-title">{{ item.title }}</span>
              <span class="card-subtitle" *ngIf="item.subtitle">{{ item.subtitle }}</span>
            </div>
          </a>
        </div>
      </div>
    </div>

    <ng-template #noItems>
      <div class="empty-state">
        <svg width="28" height="28" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M3 10h18M8 3v4M16 3v4" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>
        <p class="empty-title">{{ emptyTitle }}</p>
        <p class="empty-text">{{ emptyText }}</p>
      </div>
    </ng-template>
  `,
  styleUrls: ['./carousel.component.css'],
})
export class CarouselComponent implements AfterViewInit, OnDestroy, OnChanges {
  @Input() items: any[] = [];
  @Input() eyebrow = '';
  @Input() heading = '';
  @Input() emptyTitle = 'Coming soon';
  @Input() emptyText = 'New content will be added here shortly.';
  /** Kept for backwards compatibility; no longer needed for navigation. */
  @Input() carouselId = 'default';

  /** Emitted when a card that has popup content (item.detail) is clicked. */
  @Output() cardOpen = new EventEmitter<any>();

  /** Where a card points: its popup deep link, mailto for access requests, otherwise its URL; null if none yet. */
  linkOf(item: any): string | null {
    if (item.detail) return `?spotlight=${item.detail.slug}`;
    if (item.requiresAccess && item.mailtoLink) return item.mailtoLink;
    return item.pdfUrl || null;
  }

  onCardClick(event: MouseEvent, item: any): void {
    if (!item.detail) return;
    // Let ctrl/cmd/middle-click open the deep link in a new tab as usual.
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.button !== 0) return;
    event.preventDefault();
    this.cardOpen.emit(item);
  }

  isMail(item: any): boolean {
    return !!this.linkOf(item)?.startsWith('mailto:');
  }

  @ViewChild('swiper') swiperRef?: ElementRef<HTMLElement>;
  @ViewChild('prevBtn') prevBtn?: ElementRef<HTMLElement>;
  @ViewChild('nextBtn') nextBtn?: ElementRef<HTMLElement>;

  private swiperInstance: Swiper | null = null;
  private viewReady = false;

  ngAfterViewInit() {
    this.viewReady = true;
    setTimeout(() => this.initializeSwiper(), 0);
  }

  ngOnChanges() {
    if (this.viewReady) {
      setTimeout(() => this.initializeSwiper(), 0);
    }
  }

  ngOnDestroy() {
    this.swiperInstance?.destroy(true, true);
    this.swiperInstance = null;
  }

  private initializeSwiper() {
    this.swiperInstance?.destroy(true, true);
    this.swiperInstance = null;
    if (!this.swiperRef?.nativeElement || this.items.length === 0) return;

    this.swiperInstance = new Swiper(this.swiperRef.nativeElement, {
      modules: [Navigation],
      slidesPerView: 1.15,
      spaceBetween: 16,
      speed: 600,
      watchOverflow: true,
      navigation: {
        prevEl: this.prevBtn?.nativeElement,
        nextEl: this.nextBtn?.nativeElement,
      },
      breakpoints: {
        640: { slidesPerView: 2, spaceBetween: 20 },
        1024: { slidesPerView: 3, spaceBetween: 20 },
        1280: { slidesPerView: 4, spaceBetween: 20 },
      },
    });
  }
}
