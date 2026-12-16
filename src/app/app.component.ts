import {
  AfterViewInit,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  ElementRef,
  HostListener,
  NgZone,
  OnDestroy,
  PLATFORM_ID,
  ViewChild,
  inject,
} from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { NavigationEnd, Router } from '@angular/router';
import { Subject } from 'rxjs';
import { filter, takeUntil } from 'rxjs/operators';
import { CarouselComponent } from './carousel/carousel.component';
import { DetailContent, DetailModalComponent } from './detail-modal/detail-modal.component';

interface CarouselItem {
  title: string;
  subtitle?: string;
  image: string;
  description: string;
  pdfUrl: string;
  requiresAccess?: boolean;
  mailtoLink?: string;
  /** When set, clicking the card opens this content in a popup instead of a link. */
  detail?: DetailContent;
}

interface PageSection {
  id: string;
  label: string;
  eyebrow: string;
  heading: string;
  items: CarouselItem[];
  emptyTitle?: string;
  emptyText?: string;
}

type MainTab = 'user-experience' | 'user-interface';

/** Height of the sticky section bar, used as the scroll offset. */
const STICKY_OFFSET = 65;

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CarouselComponent, CommonModule, DetailModalComponent],
  templateUrl: './app.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppComponent implements AfterViewInit, OnDestroy {
  private platformId = inject(PLATFORM_ID);
  private router = inject(Router);
  private cdr = inject(ChangeDetectorRef);
  private zone = inject(NgZone);
  private destroy$ = new Subject<void>();
  private isBrowser = isPlatformBrowser(this.platformId);

  @ViewChild('mainTabContainer') mainTabContainer?: ElementRef<HTMLElement>;
  @ViewChild('tabScroll') tabScroll?: ElementRef<HTMLElement>;
  @ViewChild('tabPanel') tabPanel?: ElementRef<HTMLElement>;

  activeTab: MainTab = 'user-experience';
  activeSection = '';
  showTop = false;
  /** Content of the open popup, or null when closed. */
  openDetail: DetailContent | null = null;

  mainIndicatorStyle: Record<string, string> = {};
  underlineStyle: Record<string, string> = {};

  /** While a tab click is smooth-scrolling, ignore scroll-spy updates until this time. */
  private spyLockedUntil = 0;
  private revealObserver?: IntersectionObserver;
  private sizeObserver?: ResizeObserver;

  // ---------------------------------------------------------------------------
  // Content
  // ---------------------------------------------------------------------------

  latestTrends: CarouselItem[] = [
    {
      title: 'UX Planet',
      subtitle: 'One stop resource for UX',
      image: './latest-trends/ux-planet.png',
      description: 'Stay ahead with the latest UI design trends.',
      pdfUrl: 'https://uxplanet.org/',
    },
    {
      title: 'Muzli',
      subtitle: 'Design Inspiration Hub',
      image: './latest-trends/muzil.png',
      description: 'Stay ahead with the latest UI design trends.',
      pdfUrl: 'https://muz.li/',
    },
    {
      title: 'Awwwards',
      subtitle: 'Best Web Design Trends',
      image: './latest-trends/awwwards.png',
      description: 'Stay ahead with the latest UI design trends.',
      pdfUrl: 'https://www.awwwards.com/',
    },
    {
      title: 'UX Design',
      subtitle: 'Definition & Guide',
      image: './latest-trends/ux-design.png',
      description: 'Best practices for creating intuitive user interfaces.',
      pdfUrl: 'https://uxdesign.cc/',
    },
    {
      title: 'Smashing Magazine',
      subtitle: 'For Designers and Developers',
      image: './latest-trends/smashing-magazine.png',
      description: 'Provides tools for consistent branding across UI elements.',
      pdfUrl: 'https://www.smashingmagazine.com/',
    },
    {
      title: 'Nielsen Norman Group',
      subtitle: 'NN/g UX Podcast',
      image: './latest-trends/nng.png',
      description: 'Standardized components for rapid UI development.',
      pdfUrl: 'https://www.nngroup.com/',
    },
    {
      title: 'Adobe XD',
      subtitle: 'A Brief Overview of the Design Tool',
      image: './latest-trends/adobe-xd-Ideas.png',
      description: 'Stay ahead with the latest UI design trends.',
      pdfUrl: 'https://adobexdplatform.com/',
    },
    {
      title: 'Behance',
      subtitle: 'Insights and Tips to Get Featured',
      image: './latest-trends/behance.png',
      description: 'Stay ahead with the latest UI design trends.',
      pdfUrl: 'https://www.behance.net/',
    },
  ];

  userInterfaceItems: CarouselItem[] = [
    {
      title: 'Design System Repo',
      subtitle: 'Shared design elements and rules',
      image: './uxresources/design-systems.png',
      description: 'Provides tools for consistent branding across UI elements.',
      pdfUrl: 'https://designsystemsrepo.com/',
    },
    {
      title: 'Dribbble',
      subtitle: 'Explore Work from the Talented Designers',
      image: './uxresources/drillle.png',
      description: 'Best practices for creating intuitive user interfaces.',
      pdfUrl: 'https://dribbble.com/',
    },
    {
      title: 'Mobbin',
      subtitle: 'Real World UI from Leading Apps',
      image: './uxresources/Mobbin.png',
      description: 'Standardized components for rapid UI development.',
      pdfUrl: 'https://mobbin.com/browse/ios/apps',
    },
    {
      title: 'Freepik',
      subtitle: 'Find & Download Free Graphic Resources',
      image: './uxresources/freepik.png',
      description: 'Stay ahead with the latest UI design trends.',
      pdfUrl: 'https://www.freepik.com/',
    },
    {
      title: 'Flaticon',
      subtitle: 'Free Icons and Stickers for your Projects',
      image: './uxresources/flaticon.png',
      description: 'Stay ahead with the latest UI design trends.',
      pdfUrl: 'https://www.flaticon.com/',
    },
  ];

  BrandDesignHub: CarouselItem[] = [
    {
      title: 'Brand Guidelines',
      subtitle: 'Standard for how our brand shows up',
      image: './branddesignhub/brand-guidelines.png',
      description: 'Provides tools for consistent branding across UI elements.',
      pdfUrl: 'https://evoke-documentation-hub.s3.ap-south-1.amazonaws.com/UI-Practice/UX/Evoke-Brand-Guidelines.pdf',
    },
    {
      title: 'Design Systems',
      subtitle: 'One consistent system to simplify product',
      image: './branddesignhub/design-system.png',
      description: 'Standardized components for rapid UI development.',
      pdfUrl: 'https://evoke-documentation-hub.s3.ap-south-1.amazonaws.com/UI-Practice/UX/Evoke-Design-System.pdf',
    },
    {
      title: 'Tool Guide',
      subtitle: 'Using right tools at design process',
      image: './branddesignhub/ux-resources.png',
      description: 'Stay ahead with the latest UI design trends.',
      pdfUrl: 'https://evoke-documentation-hub.s3.ap-south-1.amazonaws.com/UI-Practice/UX/UX-Tools.pdf',
    },
  ];

  // UX Spotlight cards open a popup (Figma frame 4). Fill in `sections` for each topic;
  // a card with no sections yet shows a "Coming soon" note inside its popup.
  UXSpotlight: CarouselItem[] = [
    {
      title: 'Zero UI',
      subtitle: 'A design paradigm',
      image: './ux-spotlight/zero-ui.jpg',
      description:
        'Zero UI is a design paradigm that replaces traditional screens, buttons and menus with invisible or ambient interactions powered by voice, gestures, sensors, haptics and AI.',
      pdfUrl: '',
      detail: {
        slug: 'zero-ui',
        title: 'Zero UI',
        subtitle: 'A design paradigm.',
        image: './ux-spotlight/zero-ui.jpg',
        banner: './ux-spotlight/zero-ui-banner.jpg',
        sections: [
          {
            heading: 'Description',
            body: 'Zero UI is a design paradigm that replaces traditional screens, buttons and menus with invisible or ambient interactions powered by voice, gestures, sensors, haptics and AI.',
          },
          {
            heading: 'What is Zero UI',
            body: 'Zero UI reimagines how humans interact with technology. Instead of navigating applications, clicking buttons or typing commands, users communicate through voice, gestures, movement, context and AI-driven interactions. Technology becomes invisible, intuitive and seamlessly integrated into everyday experiences.',
          },
          {
            heading: 'Less Interface. More Intelligence.',
            body: "The future of digital experiences isn't about adding more screens, buttons, or features. It's about creating technology that understands people, responds naturally, and works effortlessly in the background.",
          },
        ],
      },
    },
    {
      title: 'Typography',
      subtitle: 'More Than Just Fonts',
      image: './ux-spotlight/typography.jpg',
      description: '',
      pdfUrl: '',
      detail: { slug: 'typography', title: 'Typography', subtitle: 'More Than Just Fonts.', image: './ux-spotlight/typography.jpg', sections: [] },
    },
    {
      title: 'Minimal Design',
      subtitle: 'The Rise of Minimalist Design',
      image: './ux-spotlight/minimal-design.jpg',
      description: '',
      pdfUrl: '',
      detail: { slug: 'minimal-design', title: 'Minimal Design', subtitle: 'The Rise of Minimalist Design.', image: './ux-spotlight/minimal-design.jpg', sections: [] },
    },
    {
      title: 'Choose the Theme',
      subtitle: 'Dark Mode vs Light Mode – Which Is Better?',
      image: './ux-spotlight/choose-the-theme.jpg',
      description: '',
      pdfUrl: '',
      detail: { slug: 'choose-the-theme', title: 'Choose the Theme', subtitle: 'Dark Mode vs Light Mode – Which Is Better?', image: './ux-spotlight/choose-the-theme.jpg', sections: [] },
    },
  ];

  // UX Documents: add a pdfUrl to make a card clickable; until then it shows "Coming Soon" on hover.
  UXDocuments: CarouselItem[] = [
    {
      title: 'UI Best Practices',
      subtitle: 'UI Guidelines and Best Practices',
      image: './ux-documents/ui-best-practices.jpg',
      description: '',
      pdfUrl: '',
    },
    {
      title: 'Patterns',
      subtitle: 'Essential UI Patterns and Components',
      image: './ux-documents/patterns.jpg',
      description: '',
      pdfUrl: '',
    },
  ];

  /** Monthly UX meeting recordings/notes go here; the section shows a placeholder while empty. */
  MonthlyUXMeetings: CarouselItem[] = [];

  BestPractices: CarouselItem[] = [
    {
      title: 'Angular Best Practices',
      subtitle: 'Clean, high-performance applications',
      image: './bestpractices/Angular-best-practices.png',
      description: 'Provides tools for consistent branding across UI elements.',
      pdfUrl: 'https://evoke-documentation-hub.s3.ap-south-1.amazonaws.com/UI-Practice/UI/Best-Practices-for-Clean-and-High-Performance-Angular-Applications-v1.pdf',
    },
    {
      title: 'React Best Practices',
      subtitle: 'Clean, high-performance applications',
      image: './bestpractices/React-Best-Practices.png',
      description: 'Standardized components for rapid UI development.',
      pdfUrl: 'https://evoke-documentation-hub.s3.ap-south-1.amazonaws.com/UI-Practice/UI/Best-Practices-for-Clean-and-High-Performance-React-Applications-v1.pdf',
    },
    {
      title: 'Vue Best Practices',
      subtitle: 'Clean, high-performance applications',
      image: './bestpractices/Vue-best-practices.png',
      description: 'Stay ahead with the latest UI design trends.',
      pdfUrl: 'https://evoke-documentation-hub.s3.ap-south-1.amazonaws.com/UI-Practice/UI/Best-Practices-for-Clean-and-High-Performance-Vue-Applications-v1.pdf',
    },
    {
      title: 'JavaScript Best Practices',
      subtitle: 'Clean, high-performance applications',
      image: './bestpractices/JavaScript-Best-Practices.png',
      description: 'Keeps your designs aligned with the latest UX innovations.',
      pdfUrl: 'https://evoke-documentation-hub.s3.ap-south-1.amazonaws.com/UI-Practice/UI/Best-Practices-for-Clean-and-High-Performance-JavaScript-Applications-v1.pdf',
    },
    {
      title: 'TypeScript Best Practices',
      subtitle: 'Clean, high-performance applications',
      image: './bestpractices/TypeScript-BestPractices.png',
      description: 'Keeps your designs aligned with the latest UX innovations.',
      pdfUrl: 'https://evoke-documentation-hub.s3.ap-south-1.amazonaws.com/UI-Practice/UI/Best-Practices-for-Buildinga-Clean-and-High-PerformanceTypeScript-Application-v1.pdf',
    },
    {
      title: 'HTML Best Practices',
      subtitle: 'Clean, high-performance applications',
      image: './bestpractices/HTML-best-practices.png',
      description: 'Keeps your designs aligned with the latest UX innovations.',
      pdfUrl: 'https://evoke-documentation-hub.s3.ap-south-1.amazonaws.com/UI-Practice/UI/Best-Practices-for-Clean-and-High-Performance-HTML-Applications_v1.pdf',
    },
    {
      title: 'CSS Best Practices',
      subtitle: 'Clean, high-performance applications',
      image: './bestpractices/CSS-Best-Practices.png',
      description: 'Establishes best practices for layouts, spacing, iconography, and usability.',
      pdfUrl: 'https://evoke-documentation-hub.s3.ap-south-1.amazonaws.com/UI-Practice/UI/Best-Practices-for-Clean-and-High-Performance-CSS-Applications-v1.pdf',
    },
    {
      title: 'Web Accessibility',
      subtitle: 'Implementing WCAG 2.1 AA and AAA levels',
      image: './bestpractices/Accessibility-Best-Practices.png',
      description: 'It ensures design consistency, clarity, defines principles, colors.',
      pdfUrl: 'https://evoke-documentation-hub.s3.ap-south-1.amazonaws.com/UI-Practice/UI/Implementing-Web-Accessibility-WCAG2.1-AA-AAA-levels-v1.pdf',
    },
    {
      title: 'Optimising Images',
      subtitle: 'Best practices for web applications',
      image: './bestpractices/Optimising-images-Best-Practices.png',
      description: 'It ensures design consistency, clarity, defines principles, colors.',
      pdfUrl: 'https://evoke-documentation-hub.s3.ap-south-1.amazonaws.com/UI-Practice/UI/Best-Practices-for-Optimizing-Images-in-Web-Applications-v1.pdf',
    },
  ];

  CodeReview: CarouselItem[] = [
    {
      title: 'Angular Code Review',
      subtitle: 'Handbook for Angular developers',
      image: './codeReviewFiles/Angular-Code-Review.png',
      description: 'Standardized components for rapid UI development.',
      pdfUrl: 'https://evoke-documentation-hub.s3.ap-south-1.amazonaws.com/UI-Practice/UI/Code-Review-Handbook-for-Angular-Developers.pdf',
    },
    {
      title: 'React Code Review',
      subtitle: 'Handbook for React developers',
      image: './codeReviewFiles/React-Code-Review.png',
      description: 'Provides tools for consistent branding across UI elements.',
      pdfUrl: 'https://evoke-documentation-hub.s3.ap-south-1.amazonaws.com/UI-Practice/UI/Code-Review-Handbook-for-React-Developers.pdf',
    },
    {
      title: 'Vue Code Review',
      subtitle: 'Handbook for Vue developers',
      image: './codeReviewFiles/Vue-Code-Review.png',
      description: 'Best practices for creating intuitive user interfaces.',
      pdfUrl: 'https://evoke-documentation-hub.s3.ap-south-1.amazonaws.com/UI-Practice/UI/Code-Review-Handbook-for-Vue-Developers.pdf',
    },
    {
      title: 'JavaScript Code Review',
      subtitle: 'Handbook for JavaScript developers',
      image: './codeReviewFiles/JavaScript-Code-Review.png',
      description: 'Stay ahead with the latest UI design trends.',
      pdfUrl: 'https://evoke-documentation-hub.s3.ap-south-1.amazonaws.com/UI-Practice/UI/Code-Review-Handbook-for-JavaScript-Developers.pdf',
    },
  ];

  ReusableComponents: CarouselItem[] = [
    {
      title: 'Angular Components',
      subtitle: 'Reusable component library',
      image: './ReusableComponents/Angular-Reusable-Components.png',
      description: 'It ensures design consistency, clarity, defines principles, colors.',
      pdfUrl: 'https://angular-components.evokeapps.com/dashboard',
    },
    {
      title: 'React Components',
      subtitle: 'Reusable component library',
      image: './ReusableComponents/React-Reusable-Components.png',
      description: 'Enhances user engagement with smooth animations and transitions.',
      pdfUrl: 'https://react-components.evokeapps.com/',
    },
    {
      title: 'Vue Components',
      subtitle: 'Reusable component library',
      image: './ReusableComponents/Vue-Reusable-Components.png',
      description: 'Keeps your designs aligned with the latest UX innovations.',
      pdfUrl: 'https://vue-components.evokeapps.com/',
    },
    {
      title: 'UI Components',
      subtitle: 'Reusable component library',
      image: './ReusableComponents/UI-Reusable-Components.png',
      description: 'Keeps your designs aligned with the latest UX innovations.',
      pdfUrl: 'https://ui-components.evokeapps.com/',
    },
  ];

  NewFeatures: CarouselItem[] = [
    {
      title: 'Angular 19',
      subtitle: 'New features and best practices',
      image: './new-features/Angular-New-Features.png',
      description: 'Standardized components for rapid UI development.',
      pdfUrl: 'https://evoke-documentation-hub.s3.ap-south-1.amazonaws.com/UI-Practice/UI/Getting-the-Most-Out-of-Angular-19-New-Features-and-Best-Practices-v1.pdf',
    },
    {
      title: 'React 19',
      subtitle: 'New features and best practices',
      image: './new-features/React-New-Features.png',
      description: 'Provides tools for consistent branding across UI elements.',
      pdfUrl: 'https://evoke-documentation-hub.s3.ap-south-1.amazonaws.com/UI-Practice/UI/Getting-the-Most-Out-of-React-19-New-Features-and-Best-Practices-v1.pdf',
    },
  ];

  VersionUpgrade: CarouselItem[] = [
    {
      title: 'Angular Upgrade Path',
      subtitle: 'Smooth transitions across versions',
      image: './version-upgrade-process/Angular-Version-Upgrade-Process.png',
      description: 'Standardized components for rapid UI development.',
      pdfUrl: 'https://evoke-documentation-hub.s3.ap-south-1.amazonaws.com/UI-Practice/UI/Angular-Upgrade-Path-Ensuring-Smooth-Transitions-Across-Versions-v1.pdf',
    },
  ];

  UnitTestingDocuments: CarouselItem[] = [
    {
      title: 'Angular Unit Testing',
      subtitle: 'A complete guide',
      image: './unit-testing/angular-unit-testing.png',
      description: 'Standardized components for rapid UI development.',
      pdfUrl: 'https://evoke-documentation-hub.s3.ap-south-1.amazonaws.com/UI-Practice/UI/Angular-Unit-Testing-A-Complete-Guide-v1.pdf',
    },
    {
      title: 'React Unit Testing',
      subtitle: 'A complete guide',
      image: './unit-testing/react-unit-testing.png',
      description: 'Provides tools for consistent branding across UI elements.',
      pdfUrl: 'https://evoke-documentation-hub.s3.ap-south-1.amazonaws.com/UI-Practice/UI/React-Unit-Testing-A-Complete-Guide-v1.pdf',
    },
    {
      title: 'Vue Unit Testing',
      subtitle: 'A complete guide',
      image: './unit-testing/vue-unit-testing.png',
      description: 'Stay ahead with the latest UI design trends.',
      pdfUrl: 'https://evoke-documentation-hub.s3.ap-south-1.amazonaws.com/UI-Practice/UI/Vue-Unit-Testing-A-Complete-Guide-v1.pdf',
    },
    {
      title: 'JavaScript Unit Testing',
      subtitle: 'A complete guide',
      image: './unit-testing/node-unit-testing.png',
      description: 'Best practices for creating intuitive user interfaces.',
      pdfUrl: 'https://evoke-documentation-hub.s3.ap-south-1.amazonaws.com/UI-Practice/UI/JavaScript-Unit-Testing-A-Complete-Guide-v1.pdf',
    },
  ];

  TrainingSession: CarouselItem[] = [
    {
      title: 'Angular Training',
      subtitle: 'Request access to session recordings',
      image: './training-session/angular-training.png',
      description: 'Standardized components for rapid UI development.',
      pdfUrl: '',
      requiresAccess: true,
      mailtoLink: 'mailto:uiuxpractice@evoketechnologies.com?subject=Request Access - Angular',
    },
    {
      title: 'React Training',
      subtitle: 'Request access to session recordings',
      image: './training-session/react-training.png',
      description: 'Provides tools for consistent branding across UI elements.',
      pdfUrl: '',
      requiresAccess: true,
      mailtoLink: 'mailto:uiuxpractice@evoketechnologies.com?subject=Request Access - React',
    },
    {
      title: 'Vue Training',
      subtitle: 'Request access to session recordings',
      image: './training-session/vue-training.png',
      description: 'Stay ahead with the latest UI design trends.',
      pdfUrl: '',
      requiresAccess: true,
      mailtoLink: 'mailto:uiuxpractice@evoketechnologies.com?subject=Request Access - Vue',
    },
    {
      title: 'NodeJs Training',
      subtitle: 'Request access to session recordings',
      image: './training-session/node-training.png',
      description: 'Best practices for creating intuitive user interfaces.',
      pdfUrl: '',
      requiresAccess: true,
      mailtoLink: 'mailto:uiuxpractice@evoketechnologies.com?subject=Request Access - NodeJs',
    },
  ];

  SonarQubeconfiguration: CarouselItem[] = [
    {
      title: 'SonarQube for Angular',
      subtitle: 'Setup and configuration',
      image: './SonarQube/Angular-SonarQube.png',
      description: 'Standardized components for rapid UI development.',
      pdfUrl: 'https://evoke-documentation-hub.s3.ap-south-1.amazonaws.com/UI-Practice/UI/SonarQube-Setup-and-Configuration-for-Angular-Applications.pdf',
    },
  ];

  /** Sections are listed in page order; the sticky bar is built from the same list. */
  readonly sections: Record<MainTab, PageSection[]> = {
    'user-experience': [
      { id: 'latest-innovations', label: 'Latest Innovations', eyebrow: 'Latest', heading: 'Innovations', items: this.latestTrends },
      { id: 'design-intelligence', label: 'Design Intelligence', eyebrow: 'Design', heading: 'Intelligence', items: this.userInterfaceItems },
      { id: 'brand-design-hub', label: 'Brand and Design Hub', eyebrow: 'Brand', heading: 'Design Hub', items: this.BrandDesignHub },
      { id: 'ux-spotlight', label: 'UX Spotlight', eyebrow: 'UX', heading: 'Spotlight', items: this.UXSpotlight },
      { id: 'ux-documents', label: 'UX Documents', eyebrow: 'UX', heading: 'Documentation', items: this.UXDocuments },
      {
        id: 'monthly-ux-meetings',
        label: 'Monthly UX Meetings',
        eyebrow: 'Monthly',
        heading: 'UX Meetings',
        items: this.MonthlyUXMeetings,
        emptyTitle: 'Meetings coming soon',
        emptyText: 'Recordings and notes from our monthly UX meetings will be shared here.',
      },
    ],
    'user-interface': [
      { id: 'best-practices', label: 'Best Practices', eyebrow: 'UI Frontend', heading: 'Best Practices', items: this.BestPractices },
      { id: 'code-review', label: 'Code Review Handbook', eyebrow: 'Code Review', heading: 'Handbook', items: this.CodeReview },
      { id: 'reusable-components', label: 'Reusable Components', eyebrow: 'Reusable', heading: 'Components', items: this.ReusableComponents },
      { id: 'new-features', label: 'New Features', eyebrow: 'New', heading: 'Features', items: this.NewFeatures },
      { id: 'version-upgrade', label: 'Version Upgrade', eyebrow: 'Version', heading: 'Upgrade', items: this.VersionUpgrade },
      { id: 'unit-testing', label: 'Unit Testing', eyebrow: 'Unit', heading: 'Testing', items: this.UnitTestingDocuments },
      { id: 'training-sessions', label: 'Training Session Recordings', eyebrow: 'Training Session', heading: 'Recordings', items: this.TrainingSession },
      { id: 'sonarqube', label: 'SonarQube Configuration', eyebrow: 'SonarQube', heading: 'Configuration', items: this.SonarQubeconfiguration },
    ],
  };

  get currentSections(): PageSection[] {
    return this.sections[this.activeTab];
  }

  trackById = (_: number, s: PageSection) => s.id;

  // ---------------------------------------------------------------------------
  // Lifecycle
  // ---------------------------------------------------------------------------

  constructor() {
    this.activeSection = this.currentSections[0].id;
    if (this.isBrowser) {
      this.router.events
        .pipe(filter((e) => e instanceof NavigationEnd), takeUntil(this.destroy$))
        .subscribe(() => window.scrollTo({ top: 0, left: 0, behavior: 'auto' }));
    }
  }

  ngAfterViewInit(): void {
    if (!this.isBrowser) return;
    this.openDetailFromUrl();
    // Wait one frame so fonts/layout settle before measuring the indicators.
    requestAnimationFrame(() => {
      this.updateMainIndicator();
      this.updateUnderline();
      this.observeReveals();
      this.cdr.markForCheck();
      // Enable the slide transitions only after the first position has been painted.
      setTimeout(() => document.body.classList.add('indicators-ready'), 100);
    });
    // Re-measure the pill and underline whenever tab buttons change size (e.g. web font swap).
    if ('ResizeObserver' in window) {
      this.sizeObserver = new ResizeObserver(() => {
        this.updateMainIndicator();
        this.updateUnderline();
        this.cdr.markForCheck();
      });
      this.observeTabSizes();
    }
  }

  private observeTabSizes(): void {
    if (!this.sizeObserver) return;
    this.sizeObserver.disconnect();
    const buttons = [
      ...(this.mainTabContainer?.nativeElement.querySelectorAll('button') ?? []),
      ...(this.tabScroll?.nativeElement.querySelectorAll('button') ?? []),
    ];
    buttons.forEach((b) => this.sizeObserver!.observe(b));
  }

  ngOnDestroy(): void {
    this.revealObserver?.disconnect();
    this.sizeObserver?.disconnect();
    this.destroy$.next();
    this.destroy$.complete();
  }

  // ---------------------------------------------------------------------------
  // Main tabs (User Experience / User Interface)
  // ---------------------------------------------------------------------------

  onTabChange(tab: MainTab, event?: MouseEvent): void {
    if (tab === this.activeTab) return;
    this.activeTab = tab;
    this.activeSection = this.currentSections[0].id;

    if (event) {
      const el = event.currentTarget as HTMLElement;
      this.mainIndicatorStyle = { width: `${el.offsetWidth}px`, transform: `translateX(${el.offsetLeft}px)` };
    }

    // After Angular renders the new sections: reset the bar, re-arm reveal animations.
    requestAnimationFrame(() => {
      if (this.tabScroll) this.tabScroll.nativeElement.scrollLeft = 0;
      this.updateUnderline();
      this.observeReveals();
      this.observeTabSizes();
      this.cdr.markForCheck();
    });

    // If the user had scrolled into the content, bring the new tab's first section into view.
    const panelTop = this.tabPanel?.nativeElement.getBoundingClientRect().top ?? 0;
    if (panelTop < STICKY_OFFSET) {
      const y = window.scrollY + panelTop - STICKY_OFFSET;
      window.scrollTo({ top: y, behavior: 'smooth' });
    }
  }

  private updateMainIndicator(): void {
    const active = this.mainTabContainer?.nativeElement.querySelector<HTMLElement>('button.active');
    if (active) {
      this.mainIndicatorStyle = { width: `${active.offsetWidth}px`, transform: `translateX(${active.offsetLeft}px)` };
    }
  }

  // ---------------------------------------------------------------------------
  // Sticky section navigation
  // ---------------------------------------------------------------------------

  onStickyTabClick(sectionId: string): void {
    const section = document.getElementById(sectionId);
    if (!section) return;

    this.setActiveSection(sectionId);
    this.spyLockedUntil = performance.now() + 1000;

    const y = section.getBoundingClientRect().top + window.scrollY - STICKY_OFFSET + 1;
    window.scrollTo({ top: y, behavior: 'smooth' });
  }

  @HostListener('window:scroll')
  onScroll(): void {
    this.showTop = window.scrollY > 300;

    if (performance.now() >= this.spyLockedUntil) {
      this.setActiveSection(this.findSectionInView());
    }
  }

  @HostListener('window:resize')
  onResize(): void {
    this.updateMainIndicator();
    this.updateUnderline();
  }

  /** The last section whose top has passed under the sticky bar. */
  private findSectionInView(): string {
    const sections = this.currentSections;
    const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
    if (atBottom) return sections[sections.length - 1].id;

    let current = sections[0].id;
    for (const s of sections) {
      const el = document.getElementById(s.id);
      if (el && el.getBoundingClientRect().top - STICKY_OFFSET <= 1) current = s.id;
    }
    return current;
  }

  private setActiveSection(id: string): void {
    if (id === this.activeSection) return;
    this.activeSection = id;
    // Measure after the class change has been applied.
    requestAnimationFrame(() => {
      this.updateUnderline(true);
      this.cdr.markForCheck();
    });
  }

  /** Slides the underline to the active tab and keeps that tab visible on narrow screens. */
  private updateUnderline(scrollIntoView = false): void {
    const bar = this.tabScroll?.nativeElement;
    const btn = bar?.querySelector<HTMLElement>(`button[data-section="${this.activeSection}"]`);
    if (!bar || !btn) return;

    this.underlineStyle = { width: `${btn.offsetWidth}px`, transform: `translateX(${btn.offsetLeft}px)` };

    if (scrollIntoView) {
      const left = btn.offsetLeft - bar.clientWidth / 2 + btn.offsetWidth / 2;
      bar.scrollTo({ left, behavior: 'smooth' });
    }
  }

  // ---------------------------------------------------------------------------
  // Reveal-on-scroll and back to top
  // ---------------------------------------------------------------------------

  private observeReveals(): void {
    if (!('IntersectionObserver' in window)) {
      document.querySelectorAll('.reveal').forEach((el) => el.classList.add('in-view'));
      return;
    }
    this.revealObserver?.disconnect();
    this.zone.runOutsideAngular(() => {
      this.revealObserver = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) {
              entry.target.classList.add('in-view');
              this.revealObserver?.unobserve(entry.target);
            }
          }
        },
        { threshold: 0.15, rootMargin: '0px 0px -40px 0px' }
      );
      document.querySelectorAll('.reveal:not(.in-view)').forEach((el) => this.revealObserver!.observe(el));
    });
  }

  // ---------------------------------------------------------------------------
  // Spotlight popup (shareable as ?spotlight=<slug>)
  // ---------------------------------------------------------------------------

  onCardOpen(item: CarouselItem): void {
    if (!item.detail) return;
    this.openDetail = item.detail;
    this.setSpotlightParam(item.detail.slug);
    this.cdr.markForCheck();
  }

  onDetailClosed(): void {
    this.openDetail = null;
    this.setSpotlightParam(null);
    this.cdr.markForCheck();
  }

  @HostListener('window:popstate')
  onPopState(): void {
    this.openDetail = null;
    this.openDetailFromUrl();
    this.cdr.markForCheck();
  }

  private openDetailFromUrl(): void {
    const slug = new URLSearchParams(window.location.search).get('spotlight');
    if (!slug) return;
    const all = Object.values(this.sections).flatMap((list) => list.flatMap((s) => s.items));
    const match = all.find((i) => i.detail?.slug === slug);
    if (match?.detail) {
      this.openDetail = match.detail;
      this.cdr.markForCheck();
    }
  }

  private setSpotlightParam(slug: string | null): void {
    const url = new URL(window.location.href);
    if (slug) url.searchParams.set('spotlight', slug);
    else url.searchParams.delete('spotlight');
    window.history.replaceState(window.history.state, '', url);
  }

  scrollTop(): void {
    if (this.isBrowser) window.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
  }
}
