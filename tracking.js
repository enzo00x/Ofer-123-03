(() => {
  'use strict';

  if (window.MurphyTracking) return;

  const page = /lg-(3-a-6|7-a-9|10-a-13)/.exec(location.pathname)?.[1] || 'quiz';
  const product = page === 'quiz' ? 'murphy_quiz' : `murphy_${page.replaceAll('-', '_')}`;
  const fired = new Set();
  const utmKeys = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'utm_id', 'fbclid', 'src', 'sck'];
  const metaStandard = new Set(['ViewContent', 'InitiateCheckout']);
  const metaNames = {
    quiz_view: 'QuizView', quiz_start: 'QuizStart', quiz_complete: 'QuizComplete',
    offer_view: 'OfferView', cta_click: 'CTAClick', surprise_view: 'SurpriseView',
    surprise_close: 'SurpriseClose', sample_download: 'SampleDownload',
    checkout_click: 'CheckoutClick'
  };

  window.dataLayer = window.dataLayer || [];

  const storedAttribution = (() => {
    const current = new URLSearchParams(location.search);
    const saved = JSON.parse(sessionStorage.getItem('murphy_attribution') || '{}');
    utmKeys.forEach((key) => {
      const value = current.get(key);
      if (value) saved[key] = value;
    });
    sessionStorage.setItem('murphy_attribution', JSON.stringify(saved));
    return saved;
  })();

  const baseParams = () => ({
    product_id: product,
    funnel_stage: page === 'quiz' ? 'quiz' : 'landing_page',
    page_path: location.pathname,
    ab_variant: document.documentElement.dataset.abVariant || 'default',
    ...storedAttribution
  });

  const track = (name, params = {}, options = {}) => {
    const key = options.key || name;
    if (options.once && fired.has(key)) return false;
    if (options.once) fired.add(key);

    const payload = { event: name, ...baseParams(), ...params };
    window.dataLayer.push(payload);

    if (typeof window.clarity === 'function') {
      window.clarity('event', name);
      if (params.cta_position) window.clarity('set', 'cta_position', String(params.cta_position));
      if (page !== 'quiz') window.clarity('set', 'product_variant', product);
    }

    if (typeof window.fbq === 'function') {
      const metaName = metaNames[name] || name;
      const clean = {
        content_ids: [product], content_name: '123 Leis de Murphy', content_type: 'product',
        value: params.value, currency: params.currency
      };
      Object.keys(clean).forEach((item) => clean[item] === undefined && delete clean[item]);
      if (metaStandard.has(metaName)) window.fbq('track', metaName, clean);
      else window.fbq('trackCustom', metaName, { ...clean, funnel_stage: payload.funnel_stage, cta_position: params.cta_position });
    }
    return true;
  };

  const appendAttribution = (input) => {
    const url = new URL(input, location.href);
    Object.entries(storedAttribution).forEach(([key, value]) => {
      if (value && !url.searchParams.has(key)) url.searchParams.set(key, value);
    });
    return url.href;
  };

  window.MurphyTracking = { track, appendAttribution, attribution: { ...storedAttribution }, product };

  const onReady = () => {
    document.querySelectorAll('a.back-to-quiz').forEach((link) => {
      const destination = appendAttribution(new URL('index.html', location.href).href);
      link.href = destination;
      link.addEventListener('click', (clickEvent) => {
        clickEvent.preventDefault();
        location.assign(destination);
      }, { capture: true });
    });

    if (page === 'quiz') {
      track('quiz_view', {}, { once: true });
      document.querySelectorAll('.quiz-choice').forEach((button, index) => {
        button.addEventListener('click', () => {
          track('quiz_start', { quiz_step: 1 }, { once: true });
          track('quiz_step_complete', { quiz_step: 1, option_index: index + 1 }, { once: true, key: 'quiz_step_complete_1' });
        }, { capture: true });
      });
      return;
    }

    track('landing_page_view', {}, { once: true });
    track('view_item', { items: [{ item_id: product, item_name: '123 Leis de Murphy' }] }, { once: true });
    if (typeof window.fbq === 'function') window.fbq('track', 'ViewContent', { content_ids: [product], content_type: 'product', content_name: '123 Leis de Murphy' });

    document.querySelectorAll('a.cta[href="#oferta-final"]').forEach((button) => {
      button.addEventListener('click', (clickEvent) => {
        const target = document.querySelector('#oferta-final');
        if (!target) return;
        clickEvent.preventDefault();
        target.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
      });
    });

    const scrollMarks = [10, 25, 50, 75, 90, 100];
    const measureScroll = () => {
      const max = document.documentElement.scrollHeight - innerHeight;
      const percent = max <= 0 ? 100 : Math.min(100, Math.round((scrollY / max) * 100));
      scrollMarks.forEach((mark) => {
        if (percent >= mark) track(`scroll_${mark}`, { scroll_depth: mark }, { once: true });
      });
    };
    addEventListener('scroll', measureScroll, { passive: true });
    measureScroll();

    const observe = (selector, eventName) => {
      const node = document.querySelector(selector);
      if (!node) return;
      const observer = new IntersectionObserver((entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          track(eventName, {}, { once: true });
          observer.disconnect();
        }
      }, { threshold: 0.35 });
      observer.observe(node);
    };
    observe('#oferta-final', 'offer_view');
    observe('.inside', 'product_section_view');
    observe('.bonus, .gifts, [class*="gift"]', 'gift_section_view');
    observe('.reviews, .testimonials, [class*="review"]', 'testimonial_view');
    observe('.offer-purchase', 'price_view');
    observe('.guarantee, [class*="guarantee"]', 'guarantee_view');

    document.querySelectorAll('a.cta, button.cta').forEach((button, index) => {
      const position = button.id || button.dataset.ctaPosition || `cta_${index + 1}`;
      button.dataset.ctaPosition = position;
      button.addEventListener('click', () => track('cta_click', {
        cta_position: position,
        cta_destination: button.classList.contains('final-cta') ? 'surprise' : (button.getAttribute('href') || 'section')
      }));
    });

    document.querySelectorAll('details').forEach((details, index) => {
      details.addEventListener('toggle', () => {
        if (details.open) track('faq_open', { faq_index: index + 1 });
      });
    });
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', onReady, { once: true });
  else onReady();

  addEventListener('error', (event) => {
    if (event.target && event.target !== window) {
      const source = event.target.currentSrc || event.target.src || event.target.href || event.target.tagName;
      track('asset_load_error', { asset: String(source).slice(0, 300) });
    } else {
      track('javascript_error', { message: String(event.message || 'Erro desconhecido').slice(0, 300) });
    }
  }, true);
  addEventListener('unhandledrejection', (event) => track('javascript_error', { message: String(event.reason || 'Promise rejeitada').slice(0, 300) }));

  if ('PerformanceObserver' in window) {
    try {
      let cls = 0;
      new PerformanceObserver((list) => list.getEntries().forEach((entry) => { if (!entry.hadRecentInput) cls += entry.value; })).observe({ type: 'layout-shift', buffered: true });
      new PerformanceObserver((list) => {
        const entries = list.getEntries();
        const lcp = entries.at(-1);
        if (lcp) track('web_vitals', { metric: 'LCP', value: Math.round(lcp.startTime) }, { once: true, key: 'web_vitals_lcp' });
      }).observe({ type: 'largest-contentful-paint', buffered: true });
      new PerformanceObserver((list) => list.getEntries().forEach((entry) => track('web_vitals', { metric: 'FCP', value: Math.round(entry.startTime) }, { once: true, key: 'web_vitals_fcp' }))).observe({ type: 'paint', buffered: true });
      addEventListener('pagehide', () => track('web_vitals', { metric: 'CLS', value: Number(cls.toFixed(4)) }, { once: true, key: 'web_vitals_cls' }));
    } catch (_) {}
  }
})();

