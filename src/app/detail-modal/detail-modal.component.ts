import {
  AfterViewInit,
  ChangeDetectorRef,
  Component,
  ElementRef,
  EventEmitter,
  HostListener,
  Input,
  OnDestroy,
  Output,
  ViewChild,
  inject,
} from '@angular/core';
import { CommonModule } from '@angular/common';

export interface DetailSection {
  heading: string;
  body: string;
}

export interface DetailContent {
  slug: string;
  title: string;
  subtitle?: string;
  image: string;
  /** Wide banner for the popup; falls back to the card image. */
  banner?: string;
  /** Optional external link (PDF/article) for the "open" icon; without it the icon opens this popup in a new tab. */
  url?: string;
  sections: DetailSection[];
}

const BOOKMARK_KEY = 'evoke-hub-bookmarks';

@Component({
  selector: 'app-detail-modal',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './detail-modal.component.html',
  styleUrls: ['./detail-modal.component.css'],
})
export class DetailModalComponent implements AfterViewInit, OnDestroy {
  @Input({ required: true }) item!: DetailContent;
  @Output() closed = new EventEmitter<void>();

  @ViewChild('closeBtn') closeBtn?: ElementRef<HTMLButtonElement>;
  @ViewChild('panel') panel?: ElementRef<HTMLElement>;

  closing = false;
  bookmarked = false;
  toast = '';
  /** True once the body has scrolled, so the pinned header shows a divider shadow. */
  scrolled = false;

  private cdr = inject(ChangeDetectorRef);
  private previouslyFocused: HTMLElement | null = null;
  private toastTimer?: ReturnType<typeof setTimeout>;
  private scrollbarComp = 0;

  ngAfterViewInit(): void {
    this.previouslyFocused = document.activeElement as HTMLElement | null;
    this.bookmarked = this.readBookmarks().includes(this.item.slug);
    this.cdr.detectChanges();

    // Lock page scroll without the layout jumping when the scrollbar disappears.
    this.scrollbarComp = window.innerWidth - document.documentElement.clientWidth;
    document.body.style.overflow = 'hidden';
    if (this.scrollbarComp) document.body.style.paddingRight = `${this.scrollbarComp}px`;

    setTimeout(() => this.closeBtn?.nativeElement.focus({ preventScroll: true }));
  }

  ngOnDestroy(): void {
    document.body.style.overflow = '';
    document.body.style.paddingRight = '';
    clearTimeout(this.toastTimer);
    this.previouslyFocused?.focus?.({ preventScroll: true });
  }

  // ---------------------------------------------------------------------------
  // Closing (Esc, backdrop, close button) — plays the exit animation first.
  // ---------------------------------------------------------------------------

  close(): void {
    if (this.closing) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.closing = true;
    setTimeout(() => this.closed.emit(), reduced ? 0 : 220);
  }

  onBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) this.close();
  }

  @HostListener('document:keydown', ['$event'])
  onKeydown(e: KeyboardEvent): void {
    if (e.key === 'Escape') {
      e.preventDefault();
      this.close();
      return;
    }
    if (e.key === 'Tab') this.trapFocus(e);
  }

  /** Keeps keyboard focus inside the popup while it is open. */
  private trapFocus(e: KeyboardEvent): void {
    const root = this.panel?.nativeElement.parentElement;
    if (!root) return;
    const focusables = Array.from(
      root.querySelectorAll<HTMLElement>('button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])')
    );
    if (!focusables.length) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }

  onBodyScroll(event: Event): void {
    const scrolled = (event.target as HTMLElement).scrollTop > 4;
    if (scrolled !== this.scrolled) {
      this.scrolled = scrolled;
      this.cdr.markForCheck();
    }
  }

  // ---------------------------------------------------------------------------
  // Header actions
  // ---------------------------------------------------------------------------

  toggleBookmark(): void {
    const list = this.readBookmarks().filter((s) => s !== this.item.slug);
    this.bookmarked = !this.bookmarked;
    if (this.bookmarked) list.push(this.item.slug);
    try {
      localStorage.setItem(BOOKMARK_KEY, JSON.stringify(list));
    } catch {
      /* storage unavailable: keep the in-memory state only */
    }
    this.showToast(this.bookmarked ? 'Saved to bookmarks' : 'Removed from bookmarks');
  }

  async share(): Promise<void> {
    const url = this.shareUrl();
    const data = { title: this.item.title, text: this.item.subtitle ?? '', url };
    try {
      if (navigator.share) {
        await navigator.share(data);
        return;
      }
      await navigator.clipboard.writeText(url);
      this.showToast('Link copied to clipboard');
    } catch (err) {
      if ((err as DOMException)?.name !== 'AbortError') this.showToast('Could not share this link');
    }
  }

  shareUrl(): string {
    const u = new URL(window.location.href);
    u.hash = '';
    u.searchParams.set('spotlight', this.item.slug);
    return u.toString();
  }

  private readBookmarks(): string[] {
    try {
      const v = JSON.parse(localStorage.getItem(BOOKMARK_KEY) ?? '[]');
      return Array.isArray(v) ? v : [];
    } catch {
      return [];
    }
  }

  private showToast(message: string): void {
    this.toast = message;
    this.cdr.markForCheck();
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => {
      this.toast = '';
      this.cdr.markForCheck();
    }, 2200);
  }
}
