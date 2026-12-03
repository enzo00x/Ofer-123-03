(() => {
  'use strict';
  if (window.__murphyPerformanceLoader) return;
  window.__murphyPerformanceLoader = true;

  const connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
  const constrained = Boolean(connection?.saveData || /(^|-)2g$/.test(connection?.effectiveType || ''));
  const loaded = new Set();
  let analyticsStarted = false;

  window.dataLayer = window.dataLayer || [];
  window.pixelId = window.pixelId || '6b0e3a9558db88b23b36d23e';

  const loadScript = (src, attributes = {}) => {
    if (loaded.has(src) || document.querySelector(`script[src="${src}"]`)) return;
    loaded.add(src);
    const script = document.createElement('script');
    script.src = src;
    script.async = true;
    Object.entries(attributes).forEach(([name, value]) => {
      if (value !== false && value != null) script.setAttribute(name, value === true ? '' : String(value));
    });
    document.head.appendChild(script);
  };

  const loadCoreAnalytics = () => {
    if (analyticsStarted) return;
    analyticsStarted = true;
    loadScript('https://cdn.utmify.com.br/scripts/utms/latest.js', {
      'data-utmify-prevent-xcod-sck': '',
      'data-utmify-prevent-subids': ''
    });
    loadScript('https://cdn.utmify.com.br/scripts/pixel/pixel.js');
    window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
    loadScript('https://www.googletagmanager.com/gtm.js?id=GTM-WZG9FS5D');
  };

  const loadClarity = () => {
    if (navigator.globalPrivacyControl === true || navigator.doNotTrack === '1') return;
    window.clarity = window.clarity || function () {
      (window.clarity.q = window.clarity.q || []).push(arguments);
    };
    loadScript('https://www.clarity.ms/tag/zmjjvgb8rb');
  };

  const onFirstIntent = () => {
    loadCoreAnalytics();
    if (!constrained) loadClarity();
  };
  ['pointerdown', 'keydown', 'touchstart'].forEach((eventName) => {
    addEventListener(eventName, onFirstIntent, { once: true, passive: true, capture: true });
  });

  addEventListener('load', () => {
    const start = () => {
      loadCoreAnalytics();
      if (!constrained) setTimeout(loadClarity, 1800);
    };
    if ('requestIdleCallback' in window) requestIdleCallback(start, { timeout: constrained ? 3500 : 1800 });
    else setTimeout(start, constrained ? 2500 : 900);
  }, { once: true });
})();

