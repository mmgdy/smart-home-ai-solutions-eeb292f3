import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useLanguage } from '@/lib/i18n';
import {
  MAINTENANCE_DISMISS_SESSION_KEY,
  MAINTENANCE_UPDATED_EVENT,
  MAINTENANCE_WHATSAPP_DISPLAY,
  MAINTENANCE_WHATSAPP_URL,
  useMaintenanceBanner,
} from '@/hooks/useMaintenanceBanner';

function readSessionDismissed(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.sessionStorage.getItem(MAINTENANCE_DISMISS_SESSION_KEY) === '1';
  } catch {
    return false;
  }
}

function clearBannerOffset(): void {
  if (typeof document === 'undefined') return;
  document.documentElement.style.removeProperty('--maintenance-banner-h');
  document.body.style.paddingTop = '';
  const headerEl = document.getElementById('azka-site-header');
  if (headerEl) {
    headerEl.style.top = 'var(--maintenance-banner-h, 0px)';
  }
}

export function MaintenanceBanner() {
  const { enabled } = useMaintenanceBanner();
  const { language } = useLanguage();
  const [dismissed, setDismissed] = useState<boolean>(() => readSessionDismissed());
  const bannerRef = useRef<HTMLDivElement | null>(null);

  const isArabic = language === 'ar';
  const isVisible = enabled && !dismissed;

  // If flag turns OFF and later turns ON again in the same tab, keep session dismissal intact,
  // while syncing across storage changes if cleared.
  useEffect(() => {
    const syncDismissed = () => setDismissed(readSessionDismissed());
    window.addEventListener('storage', syncDismissed);
    window.addEventListener(MAINTENANCE_UPDATED_EVENT, syncDismissed);
    return () => {
      window.removeEventListener('storage', syncDismissed);
      window.removeEventListener(MAINTENANCE_UPDATED_EVENT, syncDismissed);
    };
  }, []);

  useLayoutEffect(() => {
    if (!isVisible) {
      clearBannerOffset();
      return;
    }

    const el = bannerRef.current;
    if (!el) return;

    const applyHeight = () => {
      const node = bannerRef.current;
      if (!node) return;
      const height = Math.ceil(node.getBoundingClientRect().height);
      const px = `${height}px`;
      document.documentElement.style.setProperty('--maintenance-banner-h', px);
      document.body.style.paddingTop = px;
      const headerEl = document.getElementById('azka-site-header');
      if (headerEl) {
        headerEl.style.top = px;
      }
    };

    applyHeight();

    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(() => applyHeight());
      observer.observe(el);
    }
    window.addEventListener('resize', applyHeight);

    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', applyHeight);
      clearBannerOffset();
    };
  }, [isVisible, language]);

  const handleDismiss = useCallback(() => {
    try {
      window.sessionStorage.setItem(MAINTENANCE_DISMISS_SESSION_KEY, '1');
    } catch {
      // Ignore sessionStorage errors in restricted browsing modes
    }
    setDismissed(true);
    clearBannerOffset();
  }, []);

  if (!isVisible) return null;

  return (
    <div
      ref={bannerRef}
      id="azka-maintenance-banner"
      role="status"
      aria-live="polite"
      dir={isArabic ? 'rtl' : 'ltr'}
      style={{ backgroundColor: '#070D16', color: '#FFFFFF' }}
      className="fixed top-0 left-0 right-0 z-50 bg-[#070D16] text-white border-b border-white/15 shadow-md"
    >
      <div className="mx-auto flex max-w-[1560px] items-center justify-center gap-2 px-3 py-2 sm:px-5 sm:py-2.5">
        {/* Balancing spacer on desktop so centered copy stays visually centered */}
        <span className="hidden sm:inline-block w-7 shrink-0" aria-hidden="true" />

        <p className="flex-1 text-center text-xs sm:text-sm font-medium leading-relaxed text-white">
          {isArabic ? (
            <>
              {'🔧 بنعمل تحديثات على الموقع دلوقتي — بعض الصفحات ممكن ما تشتغلش مؤقتًا. للطلب أو الاستفسار واتساب: '}
              <a
                href={MAINTENANCE_WHATSAPP_URL}
                target="_blank"
                rel="noopener noreferrer"
                dir="ltr"
                className="font-bold text-[#FF8A1E] hover:text-[#FFA94D] underline underline-offset-4 whitespace-nowrap transition-colors"
              >
                {MAINTENANCE_WHATSAPP_DISPLAY}
              </a>
            </>
          ) : (
            <>
              {"🔧 We're updating the website right now — some pages may be temporarily unavailable. To order or ask, WhatsApp: "}
              <a
                href={MAINTENANCE_WHATSAPP_URL}
                target="_blank"
                rel="noopener noreferrer"
                dir="ltr"
                className="font-bold text-[#FF8A1E] hover:text-[#FFA94D] underline underline-offset-4 whitespace-nowrap transition-colors"
              >
                {MAINTENANCE_WHATSAPP_DISPLAY}
              </a>
            </>
          )}
        </p>

        <button
          type="button"
          onClick={handleDismiss}
          aria-label={isArabic ? 'إغلاق التنبيه' : 'Dismiss maintenance banner'}
          className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-lg leading-none text-white/80 hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF8A1E] transition-colors"
        >
          ×
        </button>
      </div>
    </div>
  );
}

export default MaintenanceBanner;
