import React, { Suspense, lazy, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import {
  navigation,
  siteDescription,
  featuredArticles,
  technologyArticles,
  cultureArticles,
  culturePageArticles,
  testimonials,
  events,
  libraryBooks,
  pageMeta
} from './data/content';
import type { Article, PageMeta } from './data/content';
import FloatingChatbot, { ChatIcon } from './components/FloatingChatbot';
import { usePublicApi } from './hooks/usePublicApi';
import {
  publicMediaUrl,
  type PublicArticle,
  type PublicCompany,
  type PublicEvent,
  type PublicHome,
  type PublicLibraryItem,
  type PublicOpinion,
  type PublicPartner,
  type PublicPage,
} from './lib/publicApi';

const HeroOrb = lazy(() => import('./components/HeroOrb'));

// Editorial photography sourced from Unsplash (image credits are documented in IMAGE-CREDITS.md).
const photos = {
  studio: 'https://images.unsplash.com/photo-1755520795091-adf1f3f307e0?auto=format&fit=crop&w=1100&q=82',
  gallery: 'https://images.unsplash.com/photo-1774514580599-c3dae376348e?auto=format&fit=crop&w=1100&q=82',
  art: 'https://images.unsplash.com/photo-1771440047988-766001f543a6?auto=format&fit=crop&w=1100&q=82',
  collage: 'https://images.unsplash.com/photo-1765758014805-a7a6cc272982?auto=format&fit=crop&w=1100&q=82',
  books: 'https://images.unsplash.com/photo-1769490314531-759457a659db?auto=format&fit=crop&w=900&q=82',
  shelves: 'https://images.unsplash.com/photo-1739471781789-4cfc182f3441?auto=format&fit=crop&w=900&q=82',
  bookRow: 'https://images.unsplash.com/photo-1760688352677-7808917e2a10?auto=format&fit=crop&w=900&q=82',
  team: 'https://images.unsplash.com/photo-1758876203026-99a024dc43b9?auto=format&fit=crop&w=1100&q=82',
  tech: 'https://images.unsplash.com/photo-1759844197486-5b3612c7d534?auto=format&fit=crop&w=1100&q=82',
  event: 'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&w=1100&q=82',
  conference: 'https://images.unsplash.com/photo-1556761175-b413da4baf72?auto=format&fit=crop&w=1100&q=82',
  performance: 'https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=1100&q=82'
};

const visualPhotos: Record<string, string> = {
  orbit: photos.studio, idea: photos.collage, future: photos.team, wave: photos.gallery,
  network: photos.studio, signal: photos.tech, art: photos.gallery, ornament: photos.art, book: photos.bookRow
};

function articleFromApi(item: PublicArticle, index = 0): Article {
  return {
    title: item.title,
    category: item.category || undefined,
    href: `/${item.slug}/`,
    number: String(index + 1).padStart(2, '0'),
    visual: ['orbit', 'idea', 'future', 'wave'][index % 4],
    answer: item.answer || undefined,
  };
}

function companyFromApi(item: PublicCompany, index = 0): Article {
  return {
    title: item.name,
    href: '/شركاتنا/',
    number: String(index + 1).padStart(2, '0'),
    visual: ['orbit', 'idea', 'future'][index % 3],
    answer: item.description || undefined,
  };
}

function opinionFromApi(item: PublicOpinion) {
  return {
    quote: item.quote,
    summary: item.summary || item.quote,
    name: item.author_name,
    role: item.role || '',
    initials: item.author_name.trim().charAt(0) || 'أ',
    image: publicMediaUrl(item.portrait) || '',
  };
}

function partnerLogoFromApi(item: PublicPartner) {
  return {
    src: publicMediaUrl(item.logo) || '/images/partners/partner-1.png',
    alt: item.name,
  };
}

function ApiStateLine({ loading, error }: { loading: boolean; error: string | null }) {
  if (loading) return <div className="api-status api-status--loading" role="status">جارٍ تحميل المحتوى المنشور...</div>;
  if (error) return <div className="api-status api-status--error" role="status">تعذر تحميل المحتوى الحي؛ يتم عرض النسخة المحلية المؤقتة.</div>;
  return null;
}

function PhotoImage({ photo, alt, className = '', priority = false, sizes = '(max-width: 700px) 90vw, 45vw' }: { photo: string; alt: string; className?: string; priority?: boolean; sizes?: string }) {
  const sized = (width: number) => photo.replace(/w=\d+/, `w=${width}`).replace(/q=\d+/, 'q=76');
  return <img className={className} src={sized(priority ? 1200 : 900)} srcSet={`${sized(480)} 480w, ${sized(720)} 720w, ${sized(900)} 900w, ${sized(1200)} 1200w`} sizes={sizes} alt={alt} width="1200" height="800" loading={priority ? 'eager' : 'lazy'} decoding="async" fetchPriority={priority ? 'high' : 'auto'} />;
}
import './styles/tokens.css';
import './styles/base.css';
import './styles/motion.css';
import './styles/themes.css';
import './styles/typography.css';

function ArrowIcon({ className = '' }: { className?: string }) {
  return <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 12h13M12 5l7 7-7 7" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}

function MenuIcon({ open }: { open: boolean }) {
  return <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d={open ? 'M5 5l14 14M19 5L5 19' : 'M4 7h16M4 12h16M4 17h16'} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>;
}

type RevealProps = React.PropsWithChildren<{ className?: string; delay?: number; variant?: 'rise' | 'fade' | 'scale'; as?: React.ElementType; once?: boolean }>;
function Reveal({ children, className = '', delay = 0, variant = 'rise', as: Tag = 'div', once = true }: RevealProps) {
  const ref = useRef<HTMLElement | null>(null);
  const RenderTag: any = Tag;
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce || !('IntersectionObserver' in window)) {
      node.classList.add('is-visible');
      return;
    }
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          if (once) observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -3% 0px' });
    observer.observe(node);
    return () => observer.disconnect();
  }, [once]);
  return <RenderTag ref={ref as React.Ref<any>} className={`reveal reveal--${variant} ${className}`} style={{ '--reveal-delay': `${delay}ms` } as React.CSSProperties}>{children}</RenderTag>;
}

function Counter({ label, value = 1 }: { label: string; value?: number }) {
  const [count, setCount] = useState(0);
  const [counted, setCounted] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (!('IntersectionObserver' in window)) { setCount(value); setCounted(true); return; }
    let frame = 0;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      setCounted(true);
      const start = performance.now();
      const duration = reduce ? 1 : 1800;
      const tick = (now) => {
        const progress = Math.min((now - start) / duration, 1);
        setCount(Math.round(value * (1 - Math.pow(1 - progress, 3))));
        if (progress < 1) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
      observer.disconnect();
    }, { threshold: 0.6 });
    observer.observe(node);
    return () => { observer.disconnect(); cancelAnimationFrame(frame); };
  }, [value]);
  return <div ref={ref} className={`stat ${counted ? 'is-counted' : ''}`}><strong className="stat__number" dir="ltr" aria-label={`${count} زائد`}>{count}<span>+</span></strong><span className="stat__label">{label}</span><i className="stat__track" aria-hidden="true" /></div>;
}

function BrandWordmark() {
  return (
    <a className="brand-wordmark" href="/" aria-label="الاقتصاد البرتقالي العربي - الرئيسية">
      <img className="brand-wordmark__logo" src="/images/لوجو-الاقتصاد.png" alt="الاقتصاد البرتقالي العربي" width="240" height="80" />
    </a>
  );
}

function normalizePath(path: string) {
  let decodedPath = path;
  try {
    decodedPath = decodeURI(path);
  } catch {
    // Keep the original path if it contains malformed URI characters.
  }

  if (!decodedPath || decodedPath === '/' || /^\/(?:index\.html?)?$/i.test(decodedPath)) return '/';
  return `/${decodedPath.split('/').filter(Boolean).join('/')}/`;
}

function Header({ chatOpen, onChatToggle }: { chatOpen: boolean; onChatToggle: () => void }) {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const currentPath = normalizePath(window.location.pathname);
  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 18);
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, []);
  useEffect(() => {
    document.body.classList.toggle('menu-open', menuOpen);
    return () => document.body.classList.remove('menu-open');
  }, [menuOpen]);
  return (
    <header className={`site-header ${scrolled ? 'site-header--scrolled' : ''}`}>
      <div className="header-inner shell">
        <BrandWordmark />
        <nav className={`main-nav ${menuOpen ? 'main-nav--open' : ''}`} aria-label="القائمة الرئيسية">
          {navigation.map((item) => {
            const isActive = currentPath === normalizePath(item.href);
            return (
              <a key={item.href} href={item.href} className={isActive ? 'is-active' : ''} aria-current={isActive ? 'page' : undefined} onClick={() => setMenuOpen(false)}>
                {item.label}
              </a>
            );
          })}
        </nav>
        <div className="header-actions">
          <button className={`chat-nav-button ${chatOpen ? 'is-open' : ''}`} type="button" onClick={() => { setMenuOpen(false); onChatToggle(); }} aria-expanded={chatOpen} aria-controls="aoe-chat-panel" aria-label={chatOpen ? 'إغلاق المحادثة' : 'افتح محادثة الاقتصاد البرتقالي'}>
            <ChatIcon close={chatOpen} />
          </button>
          <button className="menu-toggle" type="button" onClick={() => setMenuOpen(!menuOpen)} aria-expanded={menuOpen} aria-label={menuOpen ? 'إغلاق القائمة' : 'فتح القائمة'}>
            <MenuIcon open={menuOpen} />
          </button>
        </div>
      </div>
    </header>
  );
}

function ButtonLink({ href, children, variant = 'primary', className = '' }: React.PropsWithChildren<{ href: string; variant?: 'primary' | 'outline' | 'ghost'; className?: string }>) {
  return <a className={`button button--${variant} ${className}`} href={href}>{children}<ArrowIcon /></a>;
}

function SectionHeading({ kicker, title, number, align = 'right', description }: { kicker?: string; title: string; number?: string; align?: 'right' | 'center'; description?: string }) {
  return (
    <div className={`section-heading section-heading--${align}`}>
      {kicker && <div className="section-heading__eyebrow"><span className="section-heading__line"/><span>{kicker}</span>{number && <b>{number}</b>}</div>}
      <h2>{title}</h2>
      {description && <p>{description}</p>}
    </div>
  );
}

function ArticleVisual({ type = 'orbit', className = '' }: { type?: string; className?: string }) {
  const variant = `visual visual--${type}`;
  return (
    <div className={`${variant} ${className}`} aria-hidden="true">
      <span className="visual__orbit visual__orbit--one" />
      <span className="visual__orbit visual__orbit--two" />
      <span className="visual__core" />
      <span className="visual__spark visual__spark--one" />
      <span className="visual__spark visual__spark--two" />
      <span className="visual__grid" />
    </div>
  );
}

const ArticleCard = React.memo(function ArticleCard({ article, compact = false, index = 0, showNumber = true }: { article: Article; compact?: boolean; index?: number; showNumber?: boolean }) {
  const visual = article.visual || ['orbit', 'idea', 'future'][index % 3];
  const image = visualPhotos[visual] || photos.studio;
  return (
    <a className={`article-card ${compact ? 'article-card--compact' : ''}`} href={article.href || '/صحافة-الاقتصاد-البرتقالي/'}>
      <div className={`article-card__visual article-card__visual--${visual}`}>
        <PhotoImage photo={image} alt={`صورة تحريرية عن ${article.title}`} sizes="(max-width: 760px) 90vw, 34vw" />
        <span className="article-card__image-shade" />
        {showNumber && <span className="article-card__number">{article.number || String(index + 1).padStart(2, '0')}</span>}
      </div>
      <div className="article-card__body">
        <div className="article-card__meta"><span>{article.category || 'الاقتصاد البرتقالي'}</span><span className="article-card__arrow"><ArrowIcon /></span></div>
        <h3 dir="rtl" lang="ar"><bdi>{article.title}</bdi></h3>
      </div>
    </a>
  );
});

function NativeSlider({ children, label = 'محتوى متحرك', className = '' }: React.PropsWithChildren<{ label?: string; className?: string }>) {
  const sliderRef = useRef<HTMLDivElement | null>(null);
  const [paused, setPaused] = useState(false);

  const move = (direction: 1 | -1) => {
    const slider = sliderRef.current;
    if (!slider) return;
    const firstItem = slider.firstElementChild as HTMLElement | null;
    const gap = Number.parseFloat(window.getComputedStyle(slider).columnGap || '24') || 24;
    const distance = (firstItem?.getBoundingClientRect().width || slider.clientWidth * 0.31) + gap;
    const atStart = slider.scrollLeft <= 1;
    const atEnd = slider.scrollLeft >= slider.scrollWidth - slider.clientWidth - 1;

    if (direction === 1 && atEnd) {
      slider.scrollTo({ left: 0, behavior: 'smooth' });
    } else if (direction === -1 && atStart) {
      slider.scrollTo({ left: slider.scrollWidth, behavior: 'smooth' });
    } else {
      slider.scrollBy({ left: distance * direction, behavior: 'smooth' });
    }
  };

  useEffect(() => {
    if (paused) return;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion) return;
    const timer = window.setInterval(() => move(1), 4500);
    return () => window.clearInterval(timer);
  }, [paused]);

  return (
    <div className={`slider-shell ${className}`}>
      <div className="slider-controls" aria-label="أزرار التحكم بالسلايدر">
        <button type="button" onClick={() => move(-1)} aria-label="الشريحة السابقة"><ArrowIcon /></button>
        <button type="button" onClick={() => move(1)} aria-label="الشريحة التالية"><ArrowIcon /></button>
      </div>
      <div
        ref={sliderRef}
        className="native-slider"
        role="region"
        aria-label={label}
        tabIndex={0}
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onFocus={() => setPaused(true)}
        onBlur={() => setPaused(false)}
        onKeyDown={(event) => {
          if (event.key === 'ArrowRight') move(1);
          if (event.key === 'ArrowLeft') move(-1);
        }}
      >
        {children}
      </div>
    </div>
  );
}

function CultureSlider({
  items,
  ariaLabel = 'سلايدر مقالات الثقافة والفن',
  showCount = true,
  showNumbers = true,
}: {
  items: Article[];
  ariaLabel?: string;
  showCount?: boolean;
  showNumbers?: boolean;
}) {
  const sliderRef = useRef<HTMLDivElement | null>(null);
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);

  const scrollToIndex = (index: number) => {
    const slider = sliderRef.current;
    const card = slider?.children[index] as HTMLElement | undefined;
    if (!slider || !card) return;
    const sliderRect = slider.getBoundingClientRect();
    const cardRect = card.getBoundingClientRect();
    slider.scrollTo({ left: slider.scrollLeft + cardRect.left - sliderRect.left, behavior: 'smooth' });
    setActive(index);
  };

  const move = (direction: 1 | -1) => {
    scrollToIndex((active + direction + items.length) % items.length);
  };

  useEffect(() => {
    if (paused || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = window.setInterval(() => {
      setActive((current) => {
        const next = (current + 1) % items.length;
        scrollToIndex(next);
        return next;
      });
    }, 4500);
    return () => window.clearInterval(timer);
  }, [paused, items.length]);

  return (
    <div
      className={`culture-page-slider ${!showCount && !showNumbers ? 'culture-page-slider--library' : ''}`}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
    >
      <div className="culture-slider-toolbar">
        <div className="culture-slider-progress" aria-hidden="true"><span style={{ width: `${((active + 1) / items.length) * 100}%` }} /></div>
        {showCount && <span className="culture-slider-count" dir="ltr">{String(active + 1).padStart(2, '0')} / {String(items.length).padStart(2, '0')}</span>}
        <div className="slider-controls">
          <button type="button" onClick={() => move(-1)} aria-label="المقال السابق"><ArrowIcon /></button>
          <button type="button" onClick={() => move(1)} aria-label="المقال التالي"><ArrowIcon /></button>
        </div>
      </div>
      <div
        ref={sliderRef}
        className="native-slider culture-native-slider"
        role="region"
        aria-label={ariaLabel}
        tabIndex={0}
        onKeyDown={(event) => {
          if (event.key === 'ArrowRight') move(1);
          if (event.key === 'ArrowLeft') move(-1);
        }}
      >
        {items.map((article, index) => (
          <Reveal key={article.title} delay={(index % 3) * 70}>
            <ArticleCard article={article} index={index} showNumber={showNumbers} />
          </Reveal>
        ))}
      </div>
    </div>
  );
}

function CulturePageHero() {
  return (
    <header className="culture-gallery-hero shell">
      <Breadcrumb title="الثقافة والفن" />
      <p>الاقتصاد البرتقالي العربي</p>
    </header>
  );
}

function CultureGallery({ items }: { items: Article[] }) {
  const [visible, setVisible] = useState(4);
  const toArabicDigits = (value: number) => String(value).replace(/\d/g, (digit) => '٠١٢٣٤٥٦٧٨٩'[Number(digit)]);

  return (
    <section className="culture-gallery" aria-label="معرض الثقافة والفن">
      <div className="culture-gallery__wall">
        {items.slice(0, visible).map((article, index) => (
          <Reveal key={`${article.title}-${index}`} className="culture-gallery__item" delay={(index % 4) * 90}>
            <div className="culture-gallery__lamp" aria-hidden="true"><span /></div>
            <a className="culture-gallery__painting" href={article.href} aria-label={article.title}>
              <div className="culture-gallery__frame">
                <div className="culture-gallery__mat">
                  <PhotoImage
                    className="culture-gallery__image"
                    photo={visualPhotos[article.visual || 'art'] || photos.gallery}
                    alt=""
                    sizes="(max-width: 760px) 88vw, (max-width: 1100px) 42vw, 22vw"
                  />
                </div>
              </div>
            </a>
            <div className="culture-gallery__label">
              <span>{article.category || 'الاقتصاد البرتقالي'}</span>
              <strong>{article.title}</strong>
            </div>
          </Reveal>
        ))}
      </div>
      {visible < items.length && (
        <div className="culture-gallery__more">
          <button type="button" onClick={() => setVisible((current) => Math.min(current + 4, items.length))}>
            عرض المزيد
          </button>
          <span dir="rtl" aria-live="polite">{toArabicDigits(Math.min(visible, items.length))} من {toArabicDigits(items.length)}</span>
        </div>
      )}
    </section>
  );
}

function Hero({ home }: { home: PublicHome | null }) {
  const description = home?.settings?.site_description || siteDescription;
  const apiStats = home?.statistics?.slice(0, 4) || [];
  return (
    <section className="hero-section" aria-labelledby="hero-title">
      <div className="hero-shell shell">
        <div className="hero-copy">
          <Reveal delay={80}><h1 id="hero-title" dir="rtl" lang="ar">نحو اقتصاد عربي<br /><em>قائم على الإبداع</em></h1></Reveal>
          <Reveal delay={160}><p className="hero-description">{description}</p></Reveal>
          <Reveal delay={220} className="hero-cta"><ButtonLink href="/من-نحن/">اكتشف من نحن</ButtonLink></Reveal>
          <Reveal delay={260} className="hero-stats">
            <div className="stats-grid">
              {apiStats.length === 4 ? apiStats.map((stat) => (
                <Counter key={stat.key} label={stat.label} value={stat.value} />
              )) : (
                <>
                  <Counter label="شريك دائم" value={50} />
                  <Counter label="دول عربية" value={10} />
                  <Counter label="مشروع ناشئ" value={200} />
                  <Counter label="مندوب ومبدع" value={250} />
                </>
              )}
            </div>
          </Reveal>
        </div>
        <div className="hero-art" aria-label="تكوين بصري تفاعلي">
          <div className="hero-art__halo" />
          <div className="hero-photo hero-photo--one"><PhotoImage photo={photos.studio} alt="مساحة عمل إبداعية معاصرة" priority sizes="(max-width: 760px) 36vw, 160px" /></div>
          <div className="hero-photo hero-photo--two"><PhotoImage photo={photos.gallery} alt="مساحة فنية وثقافية معاصرة" sizes="(max-width: 760px) 32vw, 190px" /></div>
          <Suspense fallback={<div className="hero-orb-fallback" aria-hidden="true" />}><HeroOrb /></Suspense>
          <span className="hero-art__ring" />
        </div>
      </div>
      <div className="hero-featured shell">
        <div className="hero-featured__label"><span>اقرأ الآن</span></div>
        <div className="featured-ticker" aria-label="المقالات المميزة">
          <div className="featured-ticker__track">
            {[...featuredArticles, ...featuredArticles].map((article, index) => <a key={`${article.number}-${index}`} href={article.href}><b>{article.number}</b><span>{article.title}</span><ArrowIcon /></a>)}
          </div>
        </div>
      </div>
      <Wave />
    </section>
  );
}

function Wave() {
  return (
    <div className="wave-divider" aria-hidden="true">
      <svg viewBox="0 0 1440 130" preserveAspectRatio="none">
        <path className="wave-path wave-path--back" d="M0 58C120 3 240 3 360 58S600 113 720 58 960 3 1080 58s240 55 360 0v72H0Z" />
        <path className="wave-path wave-path--front" d="M0 65C120 10 240 10 360 65S600 120 720 65 960 10 1080 65s240 55 360 0v65H0Z" />
        <path className="wave-path wave-path--outline" d="M0 65C120 10 240 10 360 65S600 120 720 65 960 10 1080 65s240 55 360 0" />
      </svg>
    </div>
  );
}

function CompaniesSection({ items }: { items: PublicCompany[] }) {
  const companies = items.length ? items.map(companyFromApi) : technologyArticles;
  return (
    <section className="section section--companies shell" id="our-companies">
      <Reveal><div className="section-topline"><SectionHeading kicker="شركاتنا" title="شركاتنا" number="01" /><ButtonLink href="/شركاتنا/" variant="outline" className="button--orange">عرض شركاتنا</ButtonLink></div></Reveal>
      <Reveal delay={100}>
        <div className="company-gallery" aria-label="مقالات الشركات والتكنولوجيا">
          {companies.map((article, index) => <ArticleCard key={article.title} article={article} index={index} showNumber={false} />)}
        </div>
      </Reveal>
    </section>
  );
}

function PressSection() {
  const press = usePublicApi<PublicArticle[]>('/articles?section=press&per_page=6');
  const apiArticles = press.data?.map((item, index) => articleFromApi(item, index)) || [];
  const source = apiArticles.length ? apiArticles : featuredArticles;
  const [lead, ...rest] = source;
  return (
    <section className="section section--press shell" id="press">
      {press.loading && <span className="api-loading-inline" role="status">جارٍ تحميل الصحافة...</span>}
      {press.error && <span className="api-fallback-inline" role="status">تعذر تحميل الصحافة؛ يتم عرض المحتوى المحلي المؤقت.</span>}
      <Reveal><SectionHeading kicker="صحافة الاقتصاد البرتقالي" title="صحافة الاقتصاد البرتقالي" number="02"  /></Reveal>
      <div className="press-layout">
        <Reveal className="press-lead" delay={70}>
          <a href={lead.href} className="press-lead__link">
            <PhotoImage className="press-lead__image" photo={photos.collage} alt="مساحة فنية تجمع التصميم والثقافة والإبداع" sizes="(max-width: 760px) 94vw, 56vw" />
            <span className="press-lead__image-shade" />
            <div className="press-lead__content"><span className="press-category">{lead.category}</span><span className="press-lead__number">{lead.number}</span><h3>{lead.title}</h3><span className="press-read">اقرأ المقال <ArrowIcon /></span></div>
          </a>
        </Reveal>
        <div className="press-list">
          {rest.map((article, index) => <Reveal key={article.number} delay={120 + index * 80}><a href={article.href} className="press-list__item"><span className="press-list__number">{article.number}</span><div><small>{article.category}</small><h3>{article.title}</h3></div><ArrowIcon /></a></Reveal>)}
        </div>
      </div>
    </section>
  );
}

function TechnologySection({ items }: { items: PublicArticle[] }) {
  const [openAnswer, setOpenAnswer] = useState<number | null>(null);
  const technology = items.length ? items.map((item, index) => articleFromApi(item, index)) : technologyArticles;

  return (
    <section className="section section--technology" id="technology">
      <div className="shell">
        <Reveal><div className="section-topline"><SectionHeading kicker="الابتكار والتكنولوجيا" title="الابتكار والتكنولوجيا" number="03" /></div></Reveal>
        <div className="tech-list">
          {technology.map((article, index) => (
            <Reveal key={article.title} delay={index * 90}>
              <article className="tech-item">
                <button
                  className="tech-row"
                  type="button"
                  id={`tech-trigger-${index}`}
                  aria-expanded={openAnswer === index}
                  aria-controls={`tech-answer-${index}`}
                  onClick={() => setOpenAnswer(openAnswer === index ? null : index)}
                >
                  <span className="tech-row__visual"><PhotoImage photo={visualPhotos[article.visual || 'network'] || photos.team} alt="" sizes="(max-width: 760px) 28vw, 220px" /></span>
                  <span className="tech-row__content">
                    <h3>{article.title}</h3>
                  </span>
                  <span className="tech-row__action" aria-hidden="true"><ArrowIcon /></span>
                </button>
                <div
                  className="tech-answer"
                  id={`tech-answer-${index}`}
                  role="region"
                  aria-labelledby={`tech-trigger-${index}`}
                  hidden={openAnswer !== index}
                >
                  <p>{article.answer}</p>
                  <a href={article.href}>اقرأ المزيد <ArrowIcon /></a>
                </div>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function CultureSection({ items }: { items: PublicArticle[] }) {
  const [visible, setVisible] = useState(3);
  const culture = items.length ? items.map((item, index) => articleFromApi(item, index)) : cultureArticles;
  return (
    <section className="section section--culture shell" id="culture">
      <Reveal><SectionHeading kicker="الثقافة والفن" title="الثقافة والفن" number="04"  /></Reveal>
      <div className="culture-feature-grid">
        {culture.slice(0, visible).map((article, index) => <Reveal key={article.title} delay={index * 90}><ArticleCard article={article} index={index} showNumber={false} /></Reveal>)}
      </div>
      <Reveal className="culture-more"><button type="button" className="button button--outline" onClick={() => setVisible(visible === 3 ? culture.length : 3)}>{visible === 3 ? 'تحميل المزيد' : 'عرض أقل'}<span>＋</span></button></Reveal>
    </section>
  );
}

function OpinionsSection({ items }: { items: PublicOpinion[] }) {
  const [active, setActive] = useState(0);
  const [pending, setPending] = useState(0);
  const [flipping, setFlipping] = useState(false);
  const touchStart = useRef<number | null>(null);
  const opinionItems = items.length ? items.map(opinionFromApi) : testimonials;
  const current = opinionItems[active];
  const nextAuthor = opinionItems[pending];

  const chooseAuthor = (index: number) => {
    if (opinionItems.length === 0 || index === active || flipping) return;
    setPending(index);
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setActive(index);
      setFlipping(false);
      return;
    }
    setFlipping(true);
  };

  useEffect(() => {
    if (opinionItems.length < 2 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = window.setInterval(() => {
      if (!flipping) {
        const index = (active + 1) % opinionItems.length;
        setPending(index);
        setFlipping(true);
      }
    }, 5500);
    return () => window.clearInterval(timer);
  }, [active, flipping]);

  useEffect(() => {
    if (!flipping) return;
    const timer = window.setTimeout(() => {
      setActive(pending);
      setFlipping(false);
    }, window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1560);
    return () => window.clearTimeout(timer);
  }, [flipping, pending]);

  const tiltScene = (event: React.MouseEvent<HTMLDivElement>) => {
    if (window.matchMedia('(max-width: 760px)').matches || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width - .5;
    const y = (event.clientY - bounds.top) / bounds.height - .5;
    event.currentTarget.style.setProperty('--tilt-x', `${x * 10}deg`);
    event.currentTarget.style.setProperty('--tilt-y', `${y * -8}deg`);
  };

  const resetTilt = (event: React.MouseEvent<HTMLDivElement>) => {
    event.currentTarget.style.setProperty('--tilt-x', '0deg');
    event.currentTarget.style.setProperty('--tilt-y', '0deg');
  };

  const handleSwipeEnd = (event: React.TouchEvent<HTMLDivElement>) => {
    if (touchStart.current === null) return;
    const distance = event.changedTouches[0].clientX - touchStart.current;
    touchStart.current = null;
    if (Math.abs(distance) < 45) return;
    chooseAuthor(distance < 0 ? (active + 1) % opinionItems.length : (active + opinionItems.length - 1) % opinionItems.length);
  };

  return (
    <section className="section opinions-redesign" id="opinions">
      <div
        className="opinions-redesign__scene"
        onMouseMove={tiltScene}
        onMouseLeave={resetTilt}
        onTouchStart={(event) => { touchStart.current = event.touches[0].clientX; }}
        onTouchEnd={handleSwipeEnd}
      >
        <h2 className="opinions-redesign__heading">آراء وأقلام</h2>
        <div className="opinions-redesign__ring" aria-hidden="true" />
        <div className="opinions-redesign__portrait">
          <div className={`opinions-redesign__portrait-card ${flipping ? 'is-flipping' : ''}`}>
            <div className="opinions-redesign__portrait-face opinions-redesign__portrait-face--front">
              <img src={current.image} alt={current.name} width="520" height="520" loading="lazy" decoding="async" />
            </div>
            <div className="opinions-redesign__portrait-face opinions-redesign__portrait-face--back">
              <img src={nextAuthor.image} alt="" width="520" height="520" loading="lazy" decoding="async" />
            </div>
          </div>
          <div className="opinions-redesign__texture" aria-hidden="true" />
        </div>
        <div className="opinions-redesign__quote" key={active}>
          <p>
            {(current.summary || current.quote).replace(/^["“]|["”]$/g, '').split(/\s+/).filter(Boolean).map((word, index) => (
              <span className="opinions-redesign__word" style={{ animationDelay: `${index * 70}ms` } as React.CSSProperties} key={`${word}-${index}`}>{word} </span>
            ))}
          </p>
          <div className="opinions-redesign__author">
            <strong>{current.name}</strong>
            <small>{current.role}</small>
          </div>
        </div>
        <div className="opinions-redesign__thumbs" aria-label="اختيار مؤلف">
          {opinionItems.map((person, index) => (
            <button type="button" className={active === index ? 'is-active' : ''} onClick={() => chooseAuthor(index)} aria-label={`عرض رأي ${person.name}`} key={person.name}>
              {person.image ? <img src={person.image} alt="" width="88" height="88" loading="lazy" decoding="async" /> : <span>{person.initials}</span>}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

function LegacyOpinionsSection() {
  const [active, setActive] = useState(1);
  const current = testimonials[active];
  const previous = () => setActive((active + testimonials.length - 1) % testimonials.length);
  const next = () => setActive((active + 1) % testimonials.length);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setActive((index) => (index + 1) % testimonials.length);
    }, 6000);

    return () => window.clearInterval(timer);
  }, []);

  return (
    <section className="section section--opinions" id="opinions">
      <div className="shell opinions-shell">
        <svg className="opinions-artwork" viewBox="0 0 640 460" fill="none" aria-hidden="true" focusable="false">
          <defs>
            <linearGradient id="quill-fill" x1="258" y1="66" x2="430" y2="356" gradientUnits="userSpaceOnUse">
              <stop stopColor="var(--brand-golden-orange)" />
              <stop offset="1" stopColor="var(--brand-bright-orange)" />
            </linearGradient>
            <linearGradient id="inkwell-fill" x1="300" y1="335" x2="400" y2="424" gradientUnits="userSpaceOnUse">
              <stop stopColor="var(--brand-white)" stopOpacity=".72" />
              <stop offset="1" stopColor="var(--brand-soft-orange)" />
            </linearGradient>
          </defs>
          <g className="opinions-artwork__city" fill="var(--brand-bright-orange)">
            <path d="M56 389h516v6H56zM92 347h13v42H92zM105 355l25-29 25 29v34h-50zm14 34v-25a11 11 0 0 1 22 0v25zm32-48h13v48h-13zm0-16 7-13 7 13zM174 342h12v47h-12zm12 8 20-23 20 23v39h-40zm13 39v-22a8 8 0 0 1 16 0v22zm51-34h13v34h-13zm13-19 18-21 18 21v53h-36zm11 53v-20a7 7 0 0 1 14 0v20zm72-43h12v63h-12zm12-12 21-24 21 24v75h-42zm13 75v-29a8 8 0 0 1 16 0v29zm78-57h12v57h-12zm12-13 17-20 18 20v70h-35zm10 70v-22a7 7 0 0 1 14 0v22zm60-39h12v39h-12z" opacity=".18" />
            <path d="M314 318c-9-23-8-37 0-48 8 11 10 25 0 48zm-7-39h14v10h-14zm-2 8h18v7h-18z" opacity=".22" />
          </g>
          <path className="opinions-artwork__wave" d="M0 369c117 34 174 31 278 2s174-26 250 0 89 22 112 8" />
          <path className="opinions-artwork__wave opinions-artwork__wave--soft" d="M0 393c132 29 192 21 301-3s167-22 236 4 87 28 103 20" />
          <g className="opinions-artwork__quill">
            <path d="M367 340C331 278 327 198 365 129c30-55 81-90 159-101-17 63-41 113-78 159-32 40-63 85-79 153Z" fill="url(#quill-fill)" />
            <path d="M366 334c34-74 78-140 150-216M370 291l-16-74m33 37-1-77m22 45 13-65m-48 112-34-47m55 9-27-50m52 20-13-52m-45 133 65-42m-81 70 87-42m-99 71 91-35" stroke="var(--brand-white)" strokeOpacity=".62" strokeWidth="2" strokeLinecap="round" />
            <path d="M366 336c21 20 39 31 59 35-5 18-28 25-59 13-18-8-31-20-42-34 16 0 29-5 42-14Z" fill="url(#inkwell-fill)" stroke="var(--brand-primary)" strokeOpacity=".55" strokeWidth="3" />
            <path d="M339 349c20 8 46 12 77 9m-72 7c17 10 39 16 61 14" stroke="var(--brand-primary)" strokeOpacity=".55" strokeWidth="3" strokeLinecap="round" />
            <path d="M334 386h62l13 39c-23 13-67 13-91 0l16-39Zm-8-9c22-9 58-9 80 0l-10 12h-62l-8-12Z" fill="url(#inkwell-fill)" stroke="var(--brand-primary)" strokeOpacity=".55" strokeWidth="3" strokeLinejoin="round" />
            <path d="M351 396h29m-36 14h43m-47 13h49" stroke="var(--brand-white)" strokeOpacity=".68" strokeWidth="3" strokeLinecap="round" />
          </g>
        </svg>
        <Reveal><SectionHeading kicker="آراء وأقلام" title="آراء وأقلام" number="05" /></Reveal>
        <Reveal delay={100} className="testimonial-stage">
          <div className="quote-mark" aria-hidden="true">“</div>
          <div className="testimonial-content" key={active}>
            <p>“{current.summary || current.quote}”</p>
            <div className="testimonial-author">
              {current.image ? <img className="avatar-orbit avatar-orbit--photo" src={current.image} alt={current.name} width="84" height="84" loading="lazy" decoding="async" /> : <span className="avatar-orbit">{current.initials}</span>}
              <span><strong>{current.name}</strong><small>{current.role}</small></span>
            </div>
          </div>
          <div className="testimonial-controls">
            <button type="button" onClick={previous} aria-label="الرأي السابق"><ArrowIcon /></button>
            <div className="testimonial-dots">{testimonials.map((person, index) => <button key={person.name} type="button" className={active === index ? 'is-active' : ''} onClick={() => setActive(index)} aria-label={`عرض رأي ${person.name}`} />)}</div>
            <button type="button" onClick={next} aria-label="الرأي التالي"><ArrowIcon /></button>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

function OpinionsBook({ items = [] }: { items?: PublicOpinion[] }) {
  const opinionItems = items.length ? items.map(opinionFromApi) : testimonials;
  const [activeIndex, setActiveIndex] = useState(0);
  const [turning, setTurning] = useState<'next' | 'previous' | null>(null);
  const [drag, setDrag] = useState<{ direction: 'next' | 'previous'; progress: number } | null>(null);
  const [isMobile, setIsMobile] = useState(() => window.matchMedia('(max-width: 760px)').matches);
  const pointerStart = useRef<{ x: number; direction: 'next' | 'previous' } | null>(null);
  const suppressClick = useRef(false);
  const timerRef = useRef<number | undefined>(undefined);
  const turningRef = useRef<'next' | 'previous' | null>(null);

  useEffect(() => {
    const media = window.matchMedia('(max-width: 760px)');
    const update = () => setIsMobile(media.matches);
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'ArrowLeft') goTo('next');
      if (event.key === 'ArrowRight') goTo('previous');
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  useEffect(() => () => window.clearTimeout(timerRef.current), []);

  const step = isMobile ? 1 : 2;
  const spread = Math.floor(activeIndex / 2);
  const lastIndex = opinionItems.length - 1;

  const rustle = () => {
    try {
      const context = new AudioContext();
      const duration = 0.13;
      const buffer = context.createBuffer(1, context.sampleRate * duration, context.sampleRate);
      const data = buffer.getChannelData(0);
      for (let index = 0; index < data.length; index += 1) data[index] = (Math.random() * 2 - 1) * (1 - index / data.length);
      const source = context.createBufferSource();
      const filter = context.createBiquadFilter();
      const gain = context.createGain();
      source.buffer = buffer;
      filter.type = 'bandpass';
      filter.frequency.value = 900;
      gain.gain.value = 0.16;
      source.connect(filter).connect(gain).connect(context.destination);
      source.start();
      source.addEventListener('ended', () => void context.close());
    } catch {
      // Browsers may block audio until it is triggered by a user gesture.
    }
  };

  const finishTurn = (direction: 'next' | 'previous') => {
    setActiveIndex((index) => {
      if (direction === 'next') {
        if (isMobile) return Math.min(lastIndex, index + 1);
        return index % 2 === 0 ? Math.min(lastIndex, index + 2) : Math.min(lastIndex, index + 1);
      }
      if (isMobile) return Math.max(0, index - 1);
      return index % 2 === 1 ? Math.max(0, index - 1) : Math.max(0, index - 2);
    });
    setTurning(null);
    turningRef.current = null;
  };

  const goTo = (direction: 'next' | 'previous') => {
    if (turningRef.current) return;
    if (direction === 'next' && activeIndex >= lastIndex) return;
    if (direction === 'previous' && activeIndex <= 0) return;
    turningRef.current = direction;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      finishTurn(direction);
      return;
    }
    setTurning(direction);
    rustle();
    window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => finishTurn(direction), 220);
  };

  const renderPage = (item: typeof testimonials[number] | undefined, page: 'right' | 'left', folio: number) => item ? (
    <article className={`book-page book-page--${page}`}>
      <div className="book-page__author">
        {item.image ? <img src={item.image} alt={item.name} width="96" height="96" loading="lazy" decoding="async" /> : <span className="avatar-orbit">{item.initials}</span>}
        <div><strong>{item.name}</strong><small>{item.role}</small></div>
      </div>
      <span className="book-page__mark" aria-hidden="true">“</span>
      <p>{item.summary || item.quote.split('\n\n')[0]}</p>
      <span className="book-page__folio">{folio}</span>
      <span className="book-page__corner" aria-hidden="true" />
    </article>
  ) : <article className={`book-page book-page--${page} book-page--empty`} />;

  const targetIndex = turning ? Math.max(0, Math.min(lastIndex, activeIndex + (turning === 'next' ? step : -step))) : activeIndex;
  const frontItem = turning === 'previous'
    ? (isMobile ? opinionItems[activeIndex] : opinionItems[spread * 2])
    : (isMobile ? opinionItems[activeIndex] : opinionItems[spread * 2 + 1]);
  const backItem = isMobile ? opinionItems[targetIndex] : opinionItems[Math.floor(targetIndex / 2) * 2 + (turning === 'previous' ? 0 : 1)];

  const pointerDown = (event: React.PointerEvent<HTMLDivElement>, side?: 'left' | 'right') => {
    if (turningRef.current) return;
    const direction = isMobile ? (event.currentTarget.dataset.mobileDirection === 'next' ? 'next' : 'previous') : (side === 'left' ? 'next' : 'previous');
    pointerStart.current = { x: event.clientX, direction };
    suppressClick.current = false;
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const pointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const start = pointerStart.current;
    if (!start) return;
    const dx = event.clientX - start.x;
    let direction = start.direction;
    if (isMobile) direction = dx < -18 ? 'next' : dx > 18 ? 'previous' : direction;
    const width = event.currentTarget.clientWidth;
    const raw = direction === 'next' ? dx : -dx;
    const progress = Math.max(0, Math.min(1, raw / Math.max(width * 0.55, 1)));
    if (Math.abs(dx) > 5) suppressClick.current = true;
    setDrag({ direction, progress });
  };

  const pointerUp = () => {
    pointerStart.current = null;
    if (!drag) return;
    const shouldFinish = drag.progress > 0.32;
    const direction = drag.direction;
    setDrag(null);
    if (shouldFinish) goTo(direction);
  };

  const pageClick = (direction: 'next' | 'previous') => {
    if (suppressClick.current) {
      suppressClick.current = false;
      return;
    }
    goTo(direction);
  };

  return (
    <div className="opinions-book-wrap">
      <div className="opinions-book" role="region" aria-label="سلايدر آراء وأقلام على شكل كتاب">
        <div className="opinions-book__open-cover" aria-hidden="true" />
        <div className="opinions-book__pages">
          {isMobile ? (
            <div className="book-mobile-page" data-mobile-direction="next" onPointerDown={(event) => pointerDown(event)} onPointerMove={pointerMove} onPointerUp={pointerUp} onPointerCancel={pointerUp} onClick={() => pageClick('next')}>
              {renderPage(opinionItems[activeIndex], 'right', activeIndex + 1)}
            </div>
          ) : (
            <>
              <div onPointerDown={(event) => pointerDown(event, 'right')} onPointerMove={pointerMove} onPointerUp={pointerUp} onPointerCancel={pointerUp} onClick={() => pageClick('previous')}>{renderPage(opinionItems[spread * 2], 'right', spread * 2 + 1)}</div>
              <div onPointerDown={(event) => pointerDown(event, 'left')} onPointerMove={pointerMove} onPointerUp={pointerUp} onPointerCancel={pointerUp} onClick={() => pageClick('next')}>{renderPage(opinionItems[spread * 2 + 1], 'left', spread * 2 + 2)}</div>
            </>
          )}
          {(turning || drag) && (
            <div
              className={`book-turn ${turning ? `is-turning is-turning--${turning}` : ''} ${drag ? `is-dragging is-dragging--${drag.direction}` : ''}`}
              style={drag ? { '--drag-angle': `${drag.direction === 'next' ? -drag.progress * 180 : drag.progress * 180}deg` } as React.CSSProperties : undefined}
              aria-hidden="true"
            >
              <div className="book-turn__face book-turn__face--front">{renderPage(frontItem, 'left', isMobile ? activeIndex + 1 : spread * 2 + 2)}</div>
              <div className="book-turn__face book-turn__face--back">{renderPage(backItem, 'left', targetIndex + 1)}</div>
              <span className="book-turn__shadow" />
            </div>
          )}
        </div>
      </div>
      <div className="opinions-book-controls">
        <button type="button" onClick={() => goTo('previous')} aria-label="الصفحة السابقة" disabled={!!turning || activeIndex <= 0}><span aria-hidden="true">‹</span></button>
        <div className="opinions-book-counter" aria-live="polite">
          {isMobile
            ? `${activeIndex + 1} من ${opinionItems.length}`
            : `${spread * 2 + 1}${opinionItems.length > 1 ? `–${Math.min(spread * 2 + 2, opinionItems.length)}` : ''} من ${opinionItems.length}`}
        </div>
        <button type="button" onClick={() => goTo('next')} aria-label="الصفحة التالية" disabled={!!turning || activeIndex >= lastIndex}><span aria-hidden="true">›</span></button>
      </div>
    </div>
  );
}

function EventsSection({ variant = 'home', items }: { variant?: 'home' | 'page'; items?: PublicEvent[] }) {
  const [pressedEvent, setPressedEvent] = useState<number | null>(null);
  const pressTimer = useRef<number | undefined>(undefined);
  const timelineRef = useRef<HTMLDivElement | null>(null);
  const sourceEvents = items?.length
    ? items.map((item, index) => ({
        title: item.title,
        photo: publicMediaUrl(item.image) || [photos.event, photos.conference, photos.performance][index % 3],
      }))
    : events.map((title, index) => ({
        title,
        photo: [photos.event, photos.conference, photos.performance][index],
      }));

  const pressEvent = (index: number) => {
    window.clearTimeout(pressTimer.current);
    setPressedEvent(index);
    pressTimer.current = window.setTimeout(() => setPressedEvent(null), 650);
  };

  useEffect(() => () => window.clearTimeout(pressTimer.current), []);

  useLayoutEffect(() => {
    const root = timelineRef.current;
    if (!root) return;

    const nodes = Array.from(root.querySelectorAll<HTMLElement>('.event-node'));
    const indices = nodes.map((node) => node.querySelector<HTMLElement>('.event-node__index')!);
    const dots = nodes.map((node) => node.querySelector<HTMLElement>('.event-node__dot')!);
    const cards = nodes.map((node) => Array.from(node.querySelectorAll<HTMLElement>('.event-node__photo, h3, .event-node__more')));
    const mainSvg = root.querySelector<SVGSVGElement>('.event-timeline__path:not(.event-timeline__path--secondary)')!;
    const mainPath = mainSvg.querySelector<SVGPathElement>('path')!;
    const secondaryPath = root.querySelector<SVGPathElement>('.event-timeline__path--secondary path')!;

    const showImmediately = () => {
      gsap.set([...indices, ...dots], { opacity: 1, scale: 1 });
      gsap.set(cards.flat(), { opacity: 1, y: 0 });
      gsap.set([mainPath, secondaryPath], { strokeDashoffset: 0 });
    };

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      showImmediately();
      return;
    }

    const viewBox = mainSvg.viewBox.baseVal;
    const curves: string[] = [];
    let lengths: number[] = [];

    const setupPath = () => {
      const svgRect = mainSvg.getBoundingClientRect();
      if (getComputedStyle(mainSvg).display === 'none' || !svgRect.width || !svgRect.height) {
        lengths = Array.from({ length: nodes.length + 1 }, () => 1);
        gsap.set([mainPath, secondaryPath], { strokeDashoffset: 0 });
        return { totalLength: lengths.length, secondaryLength: 0, visible: false };
      }

      const points = dots.map((dot) => {
        const rect = dot.getBoundingClientRect();
        return {
          x: ((rect.left + rect.width / 2 - svgRect.left) / svgRect.width) * viewBox.width,
          y: ((rect.top + rect.height / 2 - svgRect.top) / svgRect.height) * viewBox.height
        };
      });
      const start = { x: viewBox.width, y: points[0].y + 22 };
      const end = { x: 0, y: points[points.length - 1].y - 18 };
      const anchors = [start, ...points, end];
      curves.length = 0;
      lengths = [];

      for (let index = 0; index < anchors.length - 1; index += 1) {
        const from = anchors[index];
        const to = anchors[index + 1];
        const dx = to.x - from.x;
        const dy = to.y - from.y;
        const wave = index % 2 === 0 ? -30 : 30;
        const command = `M ${from.x} ${from.y} C ${from.x + dx / 3} ${from.y + dy / 3 + wave} ${from.x + 2 * dx / 3} ${from.y + 2 * dy / 3 + wave} ${to.x} ${to.y}`;
        curves.push(command);
        mainPath.setAttribute('d', command);
        lengths.push(mainPath.getTotalLength());
      }

      const pathStart = curves[0].slice(0, curves[0].indexOf(' C '));
      const pathSegments = curves.map((curve) => curve.slice(curve.indexOf(' C ') + 1));
      mainPath.setAttribute('d', `${pathStart} ${pathSegments.join(' ')}`);
      const totalLength = lengths.reduce((sum, length) => sum + length, 0);
      gsap.set(mainPath, { strokeDasharray: totalLength, strokeDashoffset: totalLength });
      const secondaryLength = secondaryPath.getTotalLength();
      gsap.set(secondaryPath, { strokeDasharray: secondaryLength, strokeDashoffset: secondaryLength });
      return { totalLength, secondaryLength, visible: true };
    };

    gsap.set(indices, { opacity: 0, scale: 0.82, transformOrigin: '50% 50%' });
    gsap.set(dots, { opacity: 0, scale: 0.65, transformOrigin: '50% 50%' });
    gsap.set(cards.flat(), { opacity: 0, y: 18 });

    const animation = gsap.timeline({ paused: true });
    const buildAnimation = (measurements: { totalLength: number; secondaryLength: number; visible: boolean }) => {
      animation.clear();
      let drawnLength = 0;

      for (let index = 0; index < nodes.length + 1; index += 1) {
        drawnLength += lengths[index];
        const progress = drawnLength / measurements.totalLength;
        if (measurements.visible) {
          animation
            .to(mainPath, {
              strokeDashoffset: measurements.totalLength - drawnLength,
              duration: 0.3,
              ease: 'power1.inOut'
            })
            .to(secondaryPath, {
              strokeDashoffset: measurements.secondaryLength * (1 - progress),
              duration: 0.3,
              ease: 'power1.inOut'
            }, '<');
        } else {
          animation.to({}, { duration: 0.3 });
        }

        if (index < nodes.length) {
          animation
            .to([indices[index], dots[index]], { opacity: 1, scale: 1.12, duration: 0.18, ease: 'back.out(2)' })
            .to([indices[index], dots[index]], { scale: 1, duration: 0.13, ease: 'sine.out' })
            .to(cards[index], { opacity: 1, y: 0, duration: 0.28, stagger: 0.035, ease: 'power2.out' });
        }
      }
    };

    let measurements = setupPath();
    buildAnimation(measurements);

    let started = false;
    let observer: IntersectionObserver | null = null;
    const startAnimation = () => {
      if (started) return;
      started = true;
      observer?.disconnect();
      window.removeEventListener('resize', refreshPath);
      animation.play();
    };

    const refreshPath = () => {
      if (started) return;
      measurements = setupPath();
      buildAnimation(measurements);
    };
    window.addEventListener('resize', refreshPath);

    observer = 'IntersectionObserver' in window
      ? new IntersectionObserver(([entry]) => {
        if (entry.isIntersecting) startAnimation();
      }, { threshold: 0.15, rootMargin: '0px 0px -3% 0px' })
      : null;
    if (observer) observer.observe(root);
    else startAnimation();

    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', refreshPath);
      animation.kill();
    };
  }, []);

  return (
    <section className={`section section--events ${variant === 'page' ? 'section--events-page' : 'shell'}`} id="events">
      {variant === 'home' && <Reveal><div className="section-topline shell"><SectionHeading kicker="الفعاليات" title="الفعاليات" number="06" /><ButtonLink href="/الفعاليات/" variant="outline">كل الفعاليات</ButtonLink></div></Reveal>}
      <div className="event-timeline-reveal" ref={timelineRef}>
        <div className="event-timeline shell">
          <svg className="event-timeline__path" viewBox="0 0 1000 190" preserveAspectRatio="none" aria-hidden="true"><path d="M20 95 C180 0 280 190 440 95 S700 0 980 95" fill="none" stroke="currentColor" strokeWidth="1.3" strokeDasharray="1400" strokeDashoffset="1400" strokeLinecap="round" /></svg>
          <svg className="event-timeline__path event-timeline__path--secondary" viewBox="0 0 1000 190" preserveAspectRatio="none" aria-hidden="true"><path d="M980 58 C780 205 680 212 510 120 C340 28 190 215 20 125" fill="none" stroke="currentColor" strokeWidth="1.1" strokeDasharray="1400" strokeDashoffset="1400" strokeLinecap="round" /></svg>
          {sourceEvents.map((event, index) => <div key={event.title} className={`event-node event-node--${index + 1}`}><a className={pressedEvent === index ? 'is-pressed' : ''} href="/الفعاليات/" onPointerDown={() => pressEvent(index)}><span className="event-node__index">0{index + 1}</span><span className="event-node__dot" /><span className="event-node__photo"><PhotoImage photo={event.photo} alt={`صورة رسمية لفعالية: ${event.title}`} sizes="(max-width: 760px) 70vw, 280px" /></span><h3>{event.title}</h3><span className="event-node__more">التفاصيل <ArrowIcon /></span></a></div>)}
        </div>
      </div>
    </section>
  );
}

function BookShelfSection({ items }: { items: PublicLibraryItem[] }) {
  const source = items.length
    ? items.map((item, index) => ({
        title: item.title,
        photo: publicMediaUrl(item.cover) || [photos.books, photos.bookRow, photos.shelves][index % 3],
      }))
    : libraryBooks.map((title, index) => ({
        title,
        photo: [photos.books, photos.bookRow, photos.shelves][index],
      }));
  return (
    <section className="section section--library shell" id="library">
      <Reveal><div className="section-topline"><SectionHeading kicker="المكتبة الرقمية" title="المكتبة الرقمية" number="07" /><ButtonLink href="/المكتبة-الرقمية/" variant="primary">استكشف المكتبة</ButtonLink></div></Reveal>
      <Reveal delay={110}>
        <div className="bookshelf" role="list" aria-label="عناوين المكتبة الرقمية">
          {source.map((book, index) => <a href="/المكتبة-الرقمية/" className={`book-card book-card--${index + 1}`} key={book.title} role="listitem"><span className="book-card__spine">AOE · {String(index + 1).padStart(2, '0')}</span><span className="book-card__face"><PhotoImage photo={book.photo} alt="" sizes="(max-width: 760px) 30vw, 260px" /><span className="book-card__cover-shade" /><i>{String(index + 1).padStart(2, '0')}</i><strong>{book.title}</strong><small>المكتبة الرقمية</small></span></a>)}
          <div className="bookshelf__base" />
        </div>
      </Reveal>
    </section>
  );
}

function PartnersSection({ items }: { items: PublicPartner[] }) {
  const partnerLogos = items.length
    ? items.map(partnerLogoFromApi)
    : [
    { src: '/images/partners/partner-1.png', alt: 'شعار شريك 1' },
    { src: '/images/partners/partner-2.png', alt: 'شعار شريك 2' },
    { src: '/images/partners/partner-3.png', alt: 'شعار شريك 3' },
    { src: '/images/partners/partner-4.png', alt: 'شعار شريك 4' },
    { src: '/images/partners/partner-5.png', alt: 'شعار شريك 5' }
  ];
  return (
    <section className="partners-section" aria-label="شركاؤنا فى النجاح">
      <div className="shell"><Reveal><SectionHeading kicker="شركاؤنا فى النجاح" title="شركاؤنا فى النجاح" number="08" /></Reveal></div>
      <div className="partner-marquee" aria-label="شعارات الشركاء">
        <div className="partner-track">
          {[...partnerLogos, ...partnerLogos].map((logo, index) => (
            <span className="partner-logo" key={`${logo.src}-${index}`}>
              <img src={logo.src} alt={logo.alt} width="160" height="80" loading="lazy" decoding="async" />
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}

function NewsletterSection() {
  const [email, setEmail] = useState('');
  const [state, setState] = useState('idle');
  const submit = (event) => {
    event.preventDefault();
    const valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
    if (!valid) { setState('error'); return; }
    setState('success');
  };
  return (
    <section className="newsletter-section shell" id="newsletter">
      <div className="newsletter-shape" aria-hidden="true" />
      <Reveal className="newsletter-copy"><span className="newsletter-kicker">ابقَ على اتصال</span><h2>اشترك فى نشرتنا الإخبارية</h2><p>احصل على اخر الاخبار والفعاليات والعروض</p></Reveal>
      <Reveal delay={100} className="newsletter-form-wrap">
        <form className="newsletter-form" onSubmit={submit} noValidate>
          <label className="sr-only" htmlFor="newsletter-email">البريد الإلكتروني</label>
          <input id="newsletter-email" type="email" inputMode="email" autoComplete="email" placeholder="البريد الإلكتروني" value={email} onChange={(event) => { setEmail(event.target.value); setState('idle'); }} aria-invalid={state === 'error'} aria-describedby="newsletter-message" />
          <button type="submit">ارسل <ArrowIcon /></button>
        </form>
        <p id="newsletter-message" aria-live="polite" className={`form-message form-message--${state}`}>{state === 'error' ? 'يرجى إدخال بريد إلكتروني صحيح.' : state === 'success' ? 'تم التحقق من البريد. يلزم ربط خدمة النشرة لتفعيل الاشتراك.' : ' '}</p>
      </Reveal>
    </section>
  );
}

function IconMail() {
  return <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="3" stroke="currentColor" strokeWidth="1.6" /><path d="m4.5 7.5 7.5 5.5 7.5-5.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}

function IconPhone() {
  return <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M6.7 3.8h2.5l1.3 3.6-1.8 1.4a12.4 12.4 0 0 0 5.6 5.6l1.4-1.8 3.6 1.3v2.5a2 2 0 0 1-2.2 2A15.8 15.8 0 0 1 4.7 6a2 2 0 0 1 2-2.2Z" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}

function IconPin() {
  return <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 21s6.8-5.6 6.8-11a6.8 6.8 0 1 0-13.6 0C5.2 15.4 12 21 12 21Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" /><circle cx="12" cy="10" r="2.4" stroke="currentColor" strokeWidth="1.6" /></svg>;
}

function SocialMarks() {
  return (
    <div className="social-marks" aria-label="شبكات التواصل الاجتماعي">
      <a href="https://www.facebook.com/people/%D9%85%D9%86%D8%B5%D8%A9-%D8%A7%D9%84%D8%A7%D9%82%D8%AA%D8%B5%D8%A7%D8%AF-%D8%A7%D9%84%D8%A8%D8%B1%D8%AA%D9%82%D8%A7%D9%84%D9%8A-%D8%A7%D9%84%D8%B9%D8%B1%D8%A8%D9%8A/pfbid0ofMNYZzVnCUgjMpTaQo7KmfHFwiTqfkw2JNdWbCcjA6kbwiMYeb1GbZ74wYvx8nql/" target="_blank" rel="noopener noreferrer" aria-label="Facebook" title="Facebook"><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M13.8 20v-6.3h2.1l.3-2.5h-2.4V9.6c0-.7.2-1.2 1.2-1.2H16V6.1c-.2 0-.9-.1-1.8-.1-1.8 0-3 1.1-3 3.1v1.8H9v2.5h2.2V20" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg></a>
      <a href="https://www.instagram.com/aoep.2025?igsh=MW56aHZ2cXFoZmtzcg==" target="_blank" rel="noopener noreferrer" aria-label="Instagram" title="Instagram"><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="5" stroke="currentColor" strokeWidth="1.6" /><circle cx="12" cy="12" r="3.6" stroke="currentColor" strokeWidth="1.6" /><circle cx="16.5" cy="7.5" r="1" fill="currentColor" /></svg></a>
      <a href="https://x.com/aoep2025" target="_blank" rel="noopener noreferrer" aria-label="X" title="X"><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 4.5h4l4.1 5.5 4.7-5.5h1.7l-5.6 6.6L20 19.5h-4l-4.4-5.9-5 5.9H4.9l6-7L5 4.5Z" fill="currentColor" /></svg></a>
      <a href="https://www.youtube.com/@%D8%A7%D9%84%D8%A7%D9%82%D8%AA%D8%B5%D8%A7%D8%AF%D8%A7%D9%84%D8%A8%D8%B1%D8%AA%D9%82%D8%A7%D9%84%D9%8A%D8%A7%D9%84%D8%B9%D8%B1%D8%A8%D9%8A" target="_blank" rel="noopener noreferrer" aria-label="YouTube" title="YouTube"><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="3" y="6" width="18" height="12" rx="4" stroke="currentColor" strokeWidth="1.6" /><path d="m10.3 9.4 4.4 2.6-4.4 2.6V9.4Z" fill="currentColor" /></svg></a>
    </div>
  );
}

function Footer() {
  return (
    <footer className="site-footer">
      <div className="shell footer-main">
        <div className="footer-brand">
          <a className="footer-economy-logo" href="/" aria-label="الاقتصاد البرتقالي العربي - الرئيسية">
            <img src="/assets/economy-logo.svg" alt="شركة الاقتصاد البرتقالي العربي للابتكار والتكنولوجيا" />
          </a>
          <p>{siteDescription}</p>
        </div>
        <nav className="footer-links" aria-label="روابط سريعة">
          <span>روابط سريعة</span>
          {navigation.slice(0, 5).map((item) => <a key={item.href} href={item.href}>{item.label}</a>)}
        </nav>
        <div className="footer-contact">
          <span className="footer-contact__title">تواصل معنا</span>
          <a className="footer-contact__item" href="mailto:info@aoe-ar.com">
            <i aria-hidden="true"><IconMail /></i>
            <span><small>البريد الإلكتروني</small><b dir="ltr">info@aoe-ar.com</b></span>
          </a>
          <a className="footer-contact__item" href="tel:+966125620263">
            <i aria-hidden="true"><IconPhone /></i>
            <span><small>الهاتف</small><b dir="ltr">+966 1256 202 63</b></span>
          </a>
          <div className="footer-contact__item">
            <i aria-hidden="true"><IconPin /></i>
            <span><small>العنوان</small><b>جمهورية مصر العربية</b></span>
          </div>
        </div>
        <div className="footer-meta">
          <span>تابع رحلة الإبداع</span>
          <SocialMarks />
          <a href="#newsletter">النشرة الإخبارية <ArrowIcon /></a>
        </div>
      </div>
      <div className="shell footer-bottom"><span>جميع الحقوق محفوظة لشركة الاقتصاد البرتقالي العربي</span><span>الموقع متاح للإعلانات</span></div>
    </footer>
  );
}

function HomePage() {
  const home = usePublicApi<PublicHome>('/home');
  const homeData = home.data;
  return (
    <>
      <main id="main-content" aria-busy={home.loading}>
        {home.error && <div className="api-fallback-banner" role="status">تعذر تحميل المحتوى الحي؛ يتم عرض النسخة المحلية المؤقتة.</div>}
        <Hero home={homeData} />
        <CompaniesSection items={homeData?.companies || []} />
        <PressSection />
        <TechnologySection items={homeData?.technology_articles || []} />
        <CultureSection items={homeData?.culture_articles || []} />
        <OpinionsSection items={homeData?.opinions || []} />
        <EventsSection items={homeData?.events || []} />
        <BookShelfSection items={homeData?.library_items || []} />
        <PartnersSection items={homeData?.partners || []} />
        <NewsletterSection />
      </main>
      <Footer />
    </>
  );
}

function Breadcrumb({ title }) {
  return <div className="breadcrumb"><a href="/">الرئيسية</a><span>/</span><strong>{title}</strong></div>;
}

function PageHero({ title, kicker = 'الاقتصاد البرتقالي العربي', description, titleClassName }: { title: string; kicker?: string; description?: string; titleClassName?: string }) {
  return <div className="page-hero shell"><Breadcrumb title={title} /><Reveal><span className="eyebrow">{kicker}</span><h1 className={titleClassName}>{title}</h1>{description && <p>{description}</p>}</Reveal></div>;
}

function TechnologyPageHero({ title }: { title: string }) {
  return (
    <div className="page-hero page-hero--technology shell">
      <Breadcrumb title={title} />
      <Reveal>
        <div className="technology-page-hero__copy">
          <span className="eyebrow">الابتكار والتكنولوجيا</span>
          <h1>{title}</h1>
        </div>
      </Reveal>
    </div>
  );
}

function CompaniesSlider({ items }: { items: Article[] }) {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const touchStartX = useRef<number | null>(null);
  const groupStart = Math.floor(active / 3) * 3;
  const visibleItems = items.slice(groupStart, groupStart + 3);

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReducedMotion(preference.matches);
    preference.addEventListener('change', update);
    return () => preference.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    if (paused || reducedMotion || items.length < 2) return;
    const timer = window.setTimeout(() => setActive((current) => (current + 1) % items.length), 3000);
    return () => window.clearTimeout(timer);
  }, [active, items.length, paused, reducedMotion]);

  const move = (direction: -1 | 1) => setActive((current) => (current + direction + items.length) % items.length);

  return (
    <div className="companies-slider" role="region" aria-label="شركاتنا"
      onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}
      onTouchStart={(event) => { touchStartX.current = event.touches[0]?.clientX ?? null; }}
      onTouchEnd={(event) => {
        const start = touchStartX.current;
        const end = event.changedTouches[0]?.clientX;
        touchStartX.current = null;
        if (start !== null && end !== undefined && Math.abs(end - start) >= 40) move(end < start ? 1 : -1);
      }}>
      <div className="companies-slider__track">
        {visibleItems.map((article, offset) => {
          const index = groupStart + offset;
          const isActive = index === active;
          const visual = article.visual || ['orbit', 'idea', 'future'][index % 3];
          const numeral = String(index + 1);
          return (
            <article key={article.href} className={`company-slide ${isActive ? 'is-active' : ''}`} onMouseEnter={() => { setActive(index); setPaused(true); }}>
              <PhotoImage className="company-slide__image" photo={visualPhotos[visual] || photos.studio} alt={`صورة تحريرية عن ${article.title}`} priority={index < 3} sizes="(max-width: 700px) 90vw, 1000px" />
              <span className="company-slide__shade" aria-hidden="true" />
              <button className="company-slide__select" type="button" aria-label={`عرض ${article.title}`} aria-pressed={isActive} onClick={() => setActive(index)} />
              <div className="company-slide__content">
                <span className="company-slide__rule" aria-hidden="true" />
                <span className="company-slide__number" aria-hidden="true">{numeral}</span>
                <h2>{article.title}</h2>
                {isActive && <div className="company-slide__details">{article.answer && <p>{article.answer}</p>}<a href={article.href}>تعرّف على الشركة</a></div>}
              </div>
            </article>
          );
        })}
      </div>
      <div className="companies-slider__dots" role="group" aria-label="اختيار الشركة">
        {items.map((article, index) => (
          <button key={article.href} className={`companies-slider__dot ${index === active ? 'is-active' : ''}`} type="button" aria-label={`الشركة ${index + 1}`} aria-current={index === active ? 'true' : undefined} onClick={() => setActive(index)} />
        ))}
      </div>
    </div>
  );
}

function TechnologyPile({ items }: { items: Article[] }) {
  const [active, setActive] = useState(0);
  const [flying, setFlying] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [tilt, setTilt] = useState({ x: 0, y: 0, tx: 0, ty: 0 });
  const deckRef = useRef<HTMLDivElement | null>(null);
  const touchStartX = useRef<number | null>(null);

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReducedMotion(preference.matches);
    preference.addEventListener('change', update);
    return () => preference.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    if (reducedMotion || items.length < 2) return;
    const timer = window.setTimeout(() => {
      setFlying(true);
      window.setTimeout(() => {
        setActive((current) => (current + 1) % items.length);
        setFlying(false);
      }, 500);
    }, 2500);
    return () => window.clearTimeout(timer);
  }, [active, items.length, reducedMotion]);

  useEffect(() => {
    if (reducedMotion) return;
    const move = (event: MouseEvent) => {
      if (window.innerWidth <= 760 || !deckRef.current) return;
      const rect = deckRef.current.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width - 0.5;
      const y = (event.clientY - rect.top) / rect.height - 0.5;
      setTilt({ x: y * -6, y: x * 8, tx: x * 7, ty: y * 5 });
    };
    const leave = () => setTilt({ x: 0, y: 0, tx: 0, ty: 0 });
    window.addEventListener('mousemove', move);
    document.documentElement.addEventListener('mouseleave', leave);
    window.addEventListener('blur', leave);
    return () => {
      window.removeEventListener('mousemove', move);
      document.documentElement.removeEventListener('mouseleave', leave);
      window.removeEventListener('blur', leave);
    };
  }, [reducedMotion]);

  const move = (direction: -1 | 1) => {
    setFlying(false);
    setActive((current) => (current + direction + items.length) % items.length);
  };
  const activate = (index: number) => {
    setFlying(false);
    setActive(index);
  };
  const visible = Array.from({ length: Math.min(3, items.length) }, (_, offset) => ({
    article: items[(active + offset) % items.length],
    index: (active + offset) % items.length,
    offset
  }));

  return (
    <section className="technology-pile-section" aria-label="مقالات الابتكار والتكنولوجيا">
      <div className="technology-pile-layout">
        <div className="technology-pile-copy" key={active}>
          <span className="technology-pile-copy__number" aria-hidden="true">{String(active + 1).padStart(2, '0')}</span>
          <h2>{items[active]?.title}</h2>
        </div>
        <div
          ref={deckRef}
          className="technology-pile-wrap"
          style={{ transform: `perspective(1100px) translate(${tilt.tx}px, ${tilt.ty}px) rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)` }}
          onTouchStart={(event) => { touchStartX.current = event.touches[0]?.clientX ?? null; }}
          onTouchEnd={(event) => {
            const start = touchStartX.current;
            const end = event.changedTouches[0]?.clientX;
            touchStartX.current = null;
            if (start !== null && end !== undefined && Math.abs(end - start) >= 40) move(end < start ? 1 : -1);
          }}
        >
          <div className="technology-pile">
            {visible.map(({ article, index, offset }) => (
              <div
                key={article.href}
                className={`technology-pile-card technology-pile-card--${offset} ${offset === 0 && flying ? 'is-flying' : ''}`}
                onClick={() => offset !== 0 && activate(index)}
                role={offset === 0 ? 'group' : 'button'}
                tabIndex={offset === 0 ? undefined : 0}
                onKeyDown={(event) => { if (offset !== 0 && (event.key === 'Enter' || event.key === ' ')) activate(index); }}
                aria-label={offset === 0 ? undefined : `عرض ${article.title}`}
              >
                {offset === 0 ? (
                  <a href={article.href} aria-label={article.title}>
                    <PhotoImage className="technology-pile-card__image" photo={visualPhotos[article.visual || 'orbit'] || photos.studio} alt={`صورة عن ${article.title}`} priority sizes="(max-width: 760px) 92vw, 660px" />
                  </a>
                ) : (
                  <PhotoImage className="technology-pile-card__image" photo={visualPhotos[article.visual || 'orbit'] || photos.studio} alt="" priority={offset === 1} sizes="(max-width: 760px) 92vw, 660px" />
                )}
                <span className="technology-pile-card__category">الاقتصاد البرتقالي</span>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="technology-pile-controls" role="group" aria-label="التنقل بين المقالات">
        <button type="button" className="technology-pile-arrow" aria-label="المقال السابق" onClick={() => move(-1)}>→</button>
        <button type="button" className="technology-pile-arrow" aria-label="المقال التالي" onClick={() => move(1)}>←</button>
      </div>
    </section>
  );
}

function ArticleGrid({ items }: { items: Article[] }) {
  return <div className="inner-article-grid">{items.map((article, index) => <Reveal key={article.title} delay={(index % 3) * 70}><ArticleCard article={article} index={index} /></Reveal>)}</div>;
}

function TechnologyArticleGrid({ items }: { items: Article[] }) {
  return (
    <div className="technology-page-grid">
      {items.map((article, index) => (
        <Reveal key={article.title} className={`technology-page-grid__item technology-page-grid__item--${index + 1}`} delay={index * 80}>
          <ArticleCard article={article} index={index} />
        </Reveal>
      ))}
    </div>
  );
}

function AboutPage({ apiPage }: { apiPage?: PublicPage | null }) {
  const [activePillar, setActivePillar] = useState(2);
  const [pillarsPaused, setPillarsPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReducedMotion(media.matches);
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    if (pillarsPaused || reducedMotion) return;
    const timer = window.setInterval(() => setActivePillar((current) => (current + 1) % 3), 3200);
    return () => window.clearInterval(timer);
  }, [pillarsPaused, reducedMotion]);

  const movePhoto = (event: React.PointerEvent<HTMLDivElement>) => {
    if (reducedMotion || window.matchMedia('(max-width: 760px)').matches) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - .5;
    const y = (event.clientY - rect.top) / rect.height - .5;
    event.currentTarget.style.setProperty('--photo-x', `${x * 14}deg`);
    event.currentTarget.style.setProperty('--photo-y', `${y * -10}deg`);
    event.currentTarget.style.setProperty('--frame-x', `${x * -8}px`);
    event.currentTarget.style.setProperty('--frame-y', `${y * -8}px`);
  };

  const resetPhoto = (event: React.PointerEvent<HTMLDivElement>) => {
    event.currentTarget.style.setProperty('--photo-x', '0deg');
    event.currentTarget.style.setProperty('--photo-y', '0deg');
    event.currentTarget.style.setProperty('--frame-x', '0px');
    event.currentTarget.style.setProperty('--frame-y', '0px');
  };

  const apiBlocks = apiPage?.blocks || [];
  const blockByKey = new Map(apiBlocks.map((block) => [block.key, block]));
  const mission = blockByKey.get('mission');
  const vision = blockByKey.get('vision');
  const identity = blockByKey.get('identity');
  const pillars = [
    {
      title: 'رسالتنا',
      text: mission?.body || mission?.heading || 'نؤمن أن الإبداع العربي هو المحرك الجديد للنمو، وأن الاستثمار في العقول هو الطريق إلى اقتصاد مستدام ومستقبل مزدهر.',
      icon: (
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M22 2 11 13" /><path d="m22 2-7 20-4-9-9-4Z" /></svg>
      )
    },
    {
      title: 'رؤيتنا',
      text: vision?.body || vision?.heading || 'أن نكون المرجع العربي الأول والمرتكز الاستراتيجي للأثر الاقتصادي العربي، وبناء الاقتصاد الإبداعي في العالم العربي والمجتمع العالمي.',
      icon: (
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 12s3.5-7 9.5-7 9.5 7 9.5 7-3.5 7-9.5 7-9.5-7-9.5-7Z" /><circle cx="12" cy="12" r="3" /></svg>
      )
    },
    {
      title: 'هويتنا',
      text: identity?.body || identity?.heading || 'الحاضنة العربية الأولى المختصة في الاستثمار وتطوير مجالات الإبداع والفكر والفنون والتكنولوجيا وتحويلها إلى رافد اقتصادي يخدم الإنسان والمجتمع.',
      icon: (
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 10a2 2 0 0 0-2 2c0 1.5-.5 3-1.5 4.5" /><path d="M14.5 13.5c0 2.5-1 5-3 7" /><path d="M5.5 15.5C5 13.7 5 11.8 5.5 10a6.5 6.5 0 0 1 13 0c.5 2.1.4 4.2-.2 6" /><path d="M8 8.5a4.5 4.5 0 0 1 9 0c.3 2.5.1 5.1-.7 7.5" /><path d="M12 2a10 10 0 0 0-8 4" /><path d="M20 6a10 10 0 0 1 2 6" /></svg>
      )
    }
  ];

  const progress = activePillar === 0 ? '16.67%' : activePillar === 1 ? '50%' : '83.33%';

  return (
    <div className="about-page">
      <section className="about-page__intro" aria-labelledby="about-title">
        <div className="about-page__copy">
          <Breadcrumb title={apiPage?.title || 'من نحن'} />
          <div className="about-page__heading">
            <h1 id="about-title">{apiPage?.title || 'من نحن'}</h1>
            <span aria-hidden="true" />
          </div>
          {apiPage?.meta_description && <p className="about-page__paragraph">{apiPage.meta_description}</p>}
          <p className="about-page__paragraph"><strong>شركة الاقتصاد البرتقالي العربي</strong> هي الكيان الأول الذي يسعى إلى إحياء القيمة الحقيقية للإبداع العربي، وتحويل الأفكار الإبداعية والابتكارات إلى قوة اقتصادية مستدامة ومؤثرة في السوق العربي والعالمي.</p>
          <p className="about-page__paragraph">نؤمن بعمق أن الأمة التي تمتلك العقول المبدعة لا تحتاج إلى الاعتماد على الاقتصادات التقليدية فقط؛ بل يمكنها أن تكون القوة الدافعة للابتكار والإبداع المستدام، وأن تحقق لأنفسها مكانة وازنة في الاقتصاد العالمي.</p>
          <p className="about-page__paragraph">تأسست الشركة برؤية طموحة وتسعى إلى خلق جسور بين العقول والابتكار والقدرات الإبداعية، لبناء اقتصاد عربي قائم على المعرفة والإبداع وثقافة الإبداع المستدامة.</p>
          <p className="about-page__paragraph">نحن نعمل كمشروع عربي يهدف إلى نشر ثقافة الاقتصاد الإبداعي، والإبداع الأفكار، وإبراز دور المبدعين والأفكار الإبداعية في بناء مستقبل اقتصادي عربي مزدهر.</p>
        </div>
        <div className="about-page__visual" onPointerMove={movePhoto} onPointerLeave={resetPhoto}>
          <div className="about-page__orbit" aria-hidden="true"><span /></div>
          <div className="about-page__outline" aria-hidden="true" />
          <div className="about-page__photo">
            <PhotoImage photo={photos.team} alt="صورة تعبيرية عن مبدعي الاقتصاد البرتقالي العربي" priority sizes="(max-width: 760px) 90vw, 34vw" />
          </div>
          <span className="about-page__quote-mark" aria-hidden="true">”</span>
        </div>
      </section>
      <section className="about-pillars" aria-label="رسالة ورؤية وهوية الشركة">
        <div className="about-pillars__track" style={{ '--pillar-progress': progress } as React.CSSProperties}>
          <span className="about-pillars__track-base" aria-hidden="true" />
          <span className="about-pillars__track-fill" aria-hidden="true" />
          {[0, 1, 2].map((index) => <span key={index} className={`about-pillars__ring ${activePillar === index ? 'is-active' : ''}`} aria-hidden="true" />)}
        </div>
        <div className="about-pillars__cards">
          {pillars.map((pillar, index) => (
            <button
              type="button"
              key={pillar.title}
              className={`about-pillar ${activePillar === index ? 'is-active' : ''}`}
              onMouseEnter={() => { setActivePillar(index); setPillarsPaused(true); }}
              onMouseLeave={() => setPillarsPaused(false)}
              onFocus={() => setActivePillar(index)}
            >
              <span className="about-pillar__icon" aria-hidden="true">{pillar.icon}</span>
              <h2>{pillar.title}</h2>
              <p>{pillar.text}</p>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}

function InnerPage({ meta }: { meta: PageMeta }) {
  const title = meta.title;
  const aboutPage = usePublicApi<PublicPage>(meta.kind === 'about' ? `/pages/${encodeURIComponent('من-نحن')}` : null);
  const pressArticles = usePublicApi<PublicArticle[]>(meta.kind === 'press' ? '/articles?section=press&per_page=6' : null);
  const technologyArticlesApi = usePublicApi<PublicArticle[]>(meta.kind === 'technology' ? '/articles?section=technology&per_page=6' : null);
  const cultureArticlesApi = usePublicApi<PublicArticle[]>(meta.kind === 'culture' ? '/articles?section=culture&per_page=18' : null);
  const opinionItems = usePublicApi<PublicOpinion[]>(meta.kind === 'opinions' ? '/opinions?per_page=20' : null);
  const eventItems = usePublicApi<PublicEvent[]>(meta.kind === 'events' ? '/events?per_page=20' : null);
  const libraryItems = usePublicApi<PublicLibraryItem[]>(meta.kind === 'library' ? '/library-items?per_page=20' : null);
  const companyItems = usePublicApi<PublicCompany[]>(meta.kind === 'companies' ? '/companies?per_page=20' : null);
  if (meta.kind === 'companies') {
    const apiCompanies = companyItems.data?.map(companyFromApi) || [];
    const companies = apiCompanies.length ? apiCompanies : technologyArticles;
    return (
      <>
        <main id="main-content" className="companies-page">
          <section className="companies-hero shell" aria-labelledby="companies-title">
            <Breadcrumb title={title} />
            <div className="companies-hero__heading"><h1 id="companies-title">{title}</h1></div>
            <ApiStateLine loading={companyItems.loading} error={companyItems.error} />
            <CompaniesSlider items={companies} />
          </section>
          <NewsletterSection />
        </main>
        <Footer />
      </>
    );
  }
  let body;
  if (meta.kind === 'empty') {
    body = <div className="empty-content"><span className="empty-content__symbol">＋</span><h2>[TODO-CONTENT]</h2><p>لا توجد منشورات منشورة في صفحة شركاتنا حاليًا على الموقع الأصلي.</p></div>;
  } else if (meta.kind === 'press') {
    const apiPress = pressArticles.data?.map((item, index) => articleFromApi(item, index)) || [];
    body = (
      <>
        <ApiStateLine loading={pressArticles.loading} error={pressArticles.error} />
        <ArticleGrid items={apiPress.length ? apiPress : featuredArticles} />
      </>
    );
  } else if (meta.kind === 'technology') {
    const apiTechnology = technologyArticlesApi.data?.map((item, index) => articleFromApi(item, index)) || [];
    body = (
      <>
        <ApiStateLine loading={technologyArticlesApi.loading} error={technologyArticlesApi.error} />
        <TechnologyPile items={apiTechnology.length ? apiTechnology : technologyArticles} />
      </>
    );
  } else if (meta.kind === 'culture') {
    const apiCulture = cultureArticlesApi.data?.map((item, index) => articleFromApi(item, index)) || [];
    const items = apiCulture.length
      ? apiCulture
      : culturePageArticles.map((title, index) => ({ title, href: '/الثقافة-والفن/', category: 'الاقتصاد البرتقالي', visual: ['art', 'ornament', 'book', 'idea'][index % 4] }));
    return (
      <>
        <main id="main-content" className="culture-gallery-page">
          <CulturePageHero />
          <div className="shell culture-gallery-page__content">
            <ApiStateLine loading={cultureArticlesApi.loading} error={cultureArticlesApi.error} />
            <CultureGallery items={items} />
          </div>
          <NewsletterSection />
        </main>
        <Footer />
      </>
    );
  } else if (meta.kind === 'opinions') {
    body = (
      <>
        <ApiStateLine loading={opinionItems.loading} error={opinionItems.error} />
        <Reveal variant="fade"><OpinionsBook items={opinionItems.data || []} /></Reveal>
      </>
    );
  } else if (meta.kind === 'events') {
    const eidEvents = eventItems.data?.length
      ? eventItems.data.map((item, index) => ({
          title: item.title,
          photo: publicMediaUrl(item.image) || [photos.performance, photos.event, photos.conference][index % 3],
        }))
      : [
      {
        title: 'افتتاح مشروع',
        photo: photos.performance
      },
      {
        title: 'حفل تدشين الشركة',
        photo: photos.event
      },
      {
        title: 'توقيع شراكة مع 3 هاند',
        photo: photos.conference
      }
    ];
    body = (
      <div className="inner-events inner-events--eid">
        <ApiStateLine loading={eventItems.loading} error={eventItems.error} />
        {eidEvents.map((event, index) => (
          <Reveal key={event.title} delay={index * 80}>
            <a className="inner-event" href="/الفعاليات/" aria-label={`تفاصيل فعالية ${event.title}`}>
              <div className="inner-event__media">
                <PhotoImage className="inner-event__image" photo={event.photo} alt={`صورة رسمية لفعالية: ${event.title}`} sizes="(max-width: 760px) 90vw, 30vw" />
              </div>
              <div className="inner-event__body">
                <h2>{event.title}</h2>
                <div className="inner-event__footer">
                  <span>تفاصيل الفعالية</span>
                  <ArrowIcon />
                </div>
              </div>
            </a>
          </Reveal>
        ))}
      </div>
    );
  } else if (meta.kind === 'library') {
    const items = libraryBooks.map((title, index) => ({ title, href: '/المكتبة-الرقمية/', visual: ['book', 'art', 'ornament'][index] }));
    body = <CultureSlider items={items} ariaLabel="سلايدر عناوين المكتبة الرقمية" showCount={false} showNumbers={false} />;
  } else {
    body = <AboutPage />;
  }
  if (meta.kind === 'about') {
    return <><main id="main-content"><div className="inner-page-content inner-page-content--about shell">{body}</div><NewsletterSection /></main><Footer /></>;
  }
  if (meta.kind === 'events') {
    return (
      <>
        <main id="main-content">
          <PageHero title={title} />
          <EventsSection variant="page" />
          <NewsletterSection />
        </main>
        <Footer />
      </>
    );
  }
  if (meta.kind === 'technology') {
    return <><main id="main-content" className="technology-redesign"><TechnologyPageHero title={title} />{body}<NewsletterSection /></main><Footer /></>;
  }
  if (meta.kind === 'opinions') {
    return (
      <>
        <main id="main-content" className="opinions-page">
          <PageHero title={title} />
          <div className="opinions-page__book">{body}</div>
          <NewsletterSection />
        </main>
        <Footer />
      </>
    );
  }
  return <><main id="main-content"><PageHero title={title} titleClassName={meta.kind === 'library' ? 'page-hero__title--library' : undefined} /><div className="inner-page-content shell"><Reveal><div className="inner-page-topline"><span className={meta.kind === 'library' ? 'inner-page-topline__number inner-page-topline__number--library' : 'inner-page-topline__number'}>AOE / {String(Object.keys(pageMeta).indexOf(decodeURI(window.location.pathname)) + 1).padStart(2, '0')}</span><span>{title}</span></div></Reveal>{body}</div><NewsletterSection /></main><Footer /></>;
}

function ArticlePage() {
  const path = decodeURI(window.location.pathname);
  const all: Article[] = [...featuredArticles, ...technologyArticles, ...cultureArticles];
  const article: Article = all.find((item) => item.href === path) || { title: '[TODO-CONTENT]', category: 'الاقتصاد البرتقالي', href: path };
  return <><main id="main-content"><PageHero title={article.title} kicker={article.category || 'الاقتصاد البرتقالي'} /><div className="article-detail shell"><div className="article-detail__visual"><PhotoImage photo={visualPhotos[article.visual || 'orbit'] || photos.studio} alt={`صورة توضيحية عن ${article.title}`} sizes="(max-width: 760px) 90vw, 44vw" /></div><div className="article-detail__copy"><span className="eyebrow">{article.category || 'الاقتصاد البرتقالي'}</span><h2>{article.title}</h2><p>[TODO-CONTENT]</p><p>نص المقال الكامل يحتاج إلى نقله من المصدر الأصلي قبل النشر.</p><ButtonLink href="/صحافة-الاقتصاد-البرتقالي/" variant="outline">العودة إلى الصحافة</ButtonLink></div></div></main><Footer /></>;
}

function App() {
  const [chatOpen, setChatOpen] = useState(false);
  useEffect(() => {
    const html = document.documentElement;
    html.dataset.theme = 'signature';
    html.dataset.mode = 'light';
  }, []);
  useEffect(() => {
    const link = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    const path = normalizePath(window.location.pathname);
    const meta = pageMeta[path];
    if (meta) document.title = `${meta.title} | الاقتصاد البرتقالي العربي`;
    else if (path !== '/') {
      const all: Article[] = [...featuredArticles, ...technologyArticles, ...cultureArticles];
      const article = all.find((item) => item.href === path);
      if (article) document.title = `${article.title} | الاقتصاد البرتقالي العربي`;
    }
    if (link) link.href = `https://aoe-ar.com${path}`;
  }, []);
  const path = normalizePath(window.location.pathname);
  const meta = pageMeta[path];
  const isHome = path === '/';
  const isArticle = !isHome && !meta;
  return <div className={`app-shell ${isHome ? 'app-shell--home' : 'app-shell--interior'} ${meta?.kind === 'about' ? 'app-shell--about' : ''} ${meta?.kind === 'culture' ? 'app-shell--culture' : ''}`}><Header chatOpen={chatOpen} onChatToggle={() => setChatOpen((open) => !open)} />{isHome ? <HomePage /> : meta ? <InnerPage meta={meta} /> : isArticle ? <ArticlePage /> : <HomePage />}{meta?.kind !== 'culture' && <FloatingChatbot isOpen={chatOpen} onToggle={() => setChatOpen((open) => !open)} />}</div>;
}

export default React.memo(App);
