import { useEffect } from 'react';
import { featuredArticles } from '../data/content';

const photos: Record<string, string> = {
  orbit: 'https://images.unsplash.com/photo-1755520795091-adf1f3f307e0?auto=format&fit=crop&w=1100&q=82',
  idea: 'https://images.unsplash.com/photo-1765758014805-a7a6cc272982?auto=format&fit=crop&w=1100&q=82',
  future: 'https://images.unsplash.com/photo-1758876203026-99a024dc43b9?auto=format&fit=crop&w=1100&q=82',
  wave: 'https://images.unsplash.com/photo-1774514580599-c3dae376348e?auto=format&fit=crop&w=1100&q=82'
};

export default function PressPageInjector() {
  useEffect(() => {
    let pathname = window.location.pathname;
    try {
      pathname = decodeURIComponent(pathname);
    } catch {
      // Keep the browser-provided pathname if it is malformed.
    }
    if (!/\/صحافة-الاقتصاد-البرتقالي\/?$/.test(pathname)) return;
    const main = document.querySelector('main');
    if (!main) return;

    const existingPage = main.querySelector('.press-page');
    const newsletter = existingPage?.querySelector('.newsletter-section') || main.querySelector('.newsletter-section');
    existingPage?.remove();
    const wrapper = document.createElement('div');
    wrapper.className = 'press-page';
    wrapper.dir = 'rtl';

    const rings = document.createElement('div');
    rings.className = 'press-rings';
    rings.setAttribute('aria-hidden', 'true');
    rings.append(document.createElement('span'), document.createElement('span'));
    wrapper.appendChild(rings);

    const header = document.createElement('header');
    header.className = 'press-header';
    const breadcrumb = document.createElement('nav');
    breadcrumb.className = 'breadcrumb';
    const homeLink = document.createElement('a');
    homeLink.href = '/';
    homeLink.textContent = 'الرئيسية';
    const separator = document.createElement('span');
    separator.textContent = '/';
    const current = document.createElement('strong');
    current.textContent = 'صحافة الاقتصاد البرتقالي';
    breadcrumb.append(homeLink, separator, current);
    const titleRow = document.createElement('div');
    titleRow.className = 'press-title-row';
    const title = document.createElement('h1');
    title.textContent = 'صحافة الاقتصاد البرتقالي';
    const titleLine = document.createElement('span');
    titleLine.className = 'press-title-line';
    titleLine.setAttribute('aria-hidden', 'true');
    titleRow.append(title, titleLine);
    const subtitle = document.createElement('p');
    subtitle.textContent = 'الاقتصاد البرتقالي العربي';
    header.append(breadcrumb, titleRow, subtitle);
    wrapper.appendChild(header);

    const carousel = document.createElement('div');
    carousel.className = 'press-carousel';
    const track = document.createElement('div');
    track.className = 'press-carousel__track';
    const dots = document.createElement('div');
    dots.className = 'press-dots';
    const previousButton = document.createElement('button');
    previousButton.type = 'button';
    previousButton.className = 'press-carousel__arrow press-carousel__arrow--right';
    previousButton.setAttribute('aria-label', 'المقال السابق');
    const previousIcon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    previousIcon.setAttribute('aria-hidden', 'true');
    previousIcon.setAttribute('viewBox', '0 0 24 24');
    const previousPath = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    previousPath.setAttribute('d', 'M9 5l7 7-7 7');
    previousIcon.appendChild(previousPath);
    previousButton.appendChild(previousIcon);
    const nextButton = document.createElement('button');
    nextButton.type = 'button';
    nextButton.className = 'press-carousel__arrow press-carousel__arrow--left';
    nextButton.setAttribute('aria-label', 'المقال التالي');
    const nextIcon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    nextIcon.setAttribute('aria-hidden', 'true');
    nextIcon.setAttribute('viewBox', '0 0 24 24');
    const nextPath = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    nextPath.setAttribute('d', 'M15 5l-7 7 7 7');
    nextIcon.appendChild(nextPath);
    nextButton.appendChild(nextIcon);
    carousel.append(previousButton, nextButton, track, dots);
    wrapper.appendChild(carousel);

    let active = 0;
    let paused = false;
    let timer = 0;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let touchStart: number | null = null;

    const relativePosition = (index: number) => {
      let difference = (index - active + featuredArticles.length) % featuredArticles.length;
      if (difference > featuredArticles.length / 2) difference -= featuredArticles.length;
      return difference;
    };

    const schedule = () => {
      window.clearInterval(timer);
      if (paused || reduceMotion || featuredArticles.length < 2) return;
      timer = window.setInterval(() => {
        active = (active + 1) % featuredArticles.length;
        render();
      }, 3500);
    };

    const activate = (index: number) => {
      active = (index + featuredArticles.length) % featuredArticles.length;
      render();
      schedule();
    };

    const render = () => {
      track.replaceChildren();
      featuredArticles.forEach((article, index) => {
        const position = relativePosition(index);
        if (position !== 0 && position !== 1 && position !== -1) return;
        const card = document.createElement('article');
        card.className = `press-card ${position === 0 ? 'press-card--center' : position === 1 ? 'press-card--next' : 'press-card--previous'}`;
        card.tabIndex = 0;
        card.setAttribute('role', position === 0 ? 'link' : 'button');
        card.setAttribute('aria-label', position === 0 ? `فتح المقال: ${article.title}` : `عرض المقال: ${article.title}`);
        const media = document.createElement('div');
        media.className = 'press-card__media';
        const image = document.createElement('img');
        image.src = photos[article.visual || 'orbit'] || photos.orbit;
        image.alt = '';
        const badge = document.createElement('span');
        badge.className = 'press-card__badge';
        badge.textContent = article.category || 'الأخبار';
        media.append(image, badge);
        const cardTitle = document.createElement('h2');
        cardTitle.textContent = article.title;
        card.append(media, cardTitle);
        const open = () => {
          if (position !== 0) {
            activate(index);
            return;
          }
          if (article.href.startsWith('/') && !article.href.startsWith('//')) {
            window.location.assign(article.href);
          }
        };
        card.addEventListener('click', open);
        card.addEventListener('keydown', (event) => { if (event.key === 'Enter' || event.key === ' ') open(); });
        track.appendChild(card);
      });
      dots.replaceChildren();
      featuredArticles.forEach((article, index) => {
        const dot = document.createElement('button');
        dot.type = 'button';
        dot.className = `press-dot ${index === active ? 'is-active' : ''}`;
        dot.setAttribute('aria-label', `المقال ${index + 1}: ${article.title}`);
        if (index === active) dot.setAttribute('aria-current', 'true');
        dot.appendChild(document.createElement('span'));
        dot.addEventListener('click', () => activate(index));
        dots.appendChild(dot);
      });
    };

    carousel.addEventListener('mouseenter', () => { paused = true; window.clearInterval(timer); });
    carousel.addEventListener('mouseleave', () => { paused = false; schedule(); });
    previousButton.addEventListener('click', () => activate(active - 1));
    nextButton.addEventListener('click', () => activate(active + 1));
    carousel.addEventListener('touchstart', (event) => { touchStart = event.touches[0]?.clientX ?? null; }, { passive: true });
    carousel.addEventListener('touchend', (event) => {
      if (touchStart === null) return;
      const end = event.changedTouches[0]?.clientX ?? touchStart;
      const distance = touchStart - end;
      if (Math.abs(distance) > 45) activate(distance > 0 ? active + 1 : active - 1);
      touchStart = null;
    }, { passive: true });

    render();
    schedule();

    if (newsletter) wrapper.appendChild(newsletter);
    main.replaceChildren(wrapper);
    return () => window.clearInterval(timer);
  }, []);

  return null;
}
