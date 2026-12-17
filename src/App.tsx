import { useEffect, lazy, Suspense } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
import { MotionConfig } from "framer-motion";
import { LanguageProvider } from "@/lib/i18n";
import { ThemeProvider } from "@/lib/theme";
import { Analytics } from "@vercel/analytics/react";
import { SpeedInsights } from "@vercel/speed-insights/react";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { applyFavicon, loadBrandingSettings, resolveBrandingAssetUrl } from '@/lib/favicon';
import { MaintenanceBanner } from "@/components/layout/MaintenanceBanner";

// Core shopping funnel is eagerly loaded for instant navigation (no suspense delay)
import Index from "./pages/Index";
import Products from "./pages/Products";
import ProductDetail from "./pages/ProductDetail";
import Cart from "./pages/Cart";
import Checkout from "./pages/Checkout";
import OrderConfirmation from "./pages/OrderConfirmation";
import Login from "./pages/Login";
import NotFound from "./pages/NotFound";

// Heavy tools, calculators, and administrative dashboards are lazy-loaded
const AIConsultant = lazy(() => import("./pages/AIConsultant"));
const Services = lazy(() => import("./pages/Services"));
const Loyalty = lazy(() => import("./pages/Loyalty"));
const Admin = lazy(() => import("./pages/Admin"));
const AdminInvoice = lazy(() => import("./pages/AdminInvoice"));
const Calculator = lazy(() => import("./pages/Calculator"));
const Profile = lazy(() => import("./pages/Profile"));
const Legal = lazy(() => import("./pages/Legal"));
const Bundles = lazy(() => import("./pages/Bundles"));
const About = lazy(() => import("./pages/About"));
const Contact = lazy(() => import("./pages/Contact"));
const Brands = lazy(() => import("./pages/Brands"));
const HomeDesigner = lazy(() => import("./pages/HomeDesigner"));
const AppSimulator = lazy(() => import("./pages/AppSimulator"));
const OAuthConsent = lazy(() => import("./pages/OAuthConsent"));
const CompanyProfile = lazy(() => import("./pages/CompanyProfile"));
const Guides = lazy(() => import("./pages/Guides"));

const PageLoader = () => (
  <div className="min-h-[50vh] flex items-center justify-center">
    <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
  </div>
);

const queryClient = new QueryClient();

// Reads favicon_url / app_icon_url from admin_settings and applies them to the
// document head + dynamic web app manifest.
export function FaviconUpdater() {
  useEffect(() => {
    // 1. Immediately apply cached favicon if present
    try {
      const cachedFav = localStorage.getItem('azka_favicon_url');
      if (cachedFav) applyFavicon(cachedFav);
    } catch {
      // Best-effort cached favicon
    }

    const syncFavicon = async () => {
      const map = await loadBrandingSettings();

      // Favicon
      if (map.favicon_url) {
        applyFavicon(map.favicon_url);
      }

      // Apple touch icon (iOS home screen)
      if (map.app_icon_url) {
        const resolvedApple = resolveBrandingAssetUrl(
          map.app_icon_url,
          'app-icon',
          '/icons/apple-touch-icon.png',
        );
        let apple = document.querySelector("link[rel='apple-touch-icon']") as HTMLLinkElement | null;
        if (!apple) { apple = document.createElement('link'); apple.rel = 'apple-touch-icon'; document.head.appendChild(apple); }
        const targetAppleHref = new URL(resolvedApple, window.location.origin).href;
        if (apple.href !== targetAppleHref && apple.href.split('?')[0] !== targetAppleHref.split('?')[0]) {
          apple.href = resolvedApple;
        }
      }

      // PWA manifest icons (only rewrite manifest.json if a non-local custom icon URL is configured)
      if (map.logo_url || map.app_icon_url) {
        try {
          const resolvedAppIcon = map.app_icon_url
            ? resolveBrandingAssetUrl(map.app_icon_url, 'app-icon', '/icons/icon-512.png')
            : null;
          if (resolvedAppIcon && resolvedAppIcon !== '/icons/icon-512.png') {
            const manifestLink = document.querySelector("link[rel='manifest']") as HTMLLinkElement | null;
            if (manifestLink) {
              const resp = await fetch(manifestLink.href);
              const manifest = await resp.json();
              if (map.logo_url) manifest.short_name = "AzkaSmart";
              manifest.icons = [
                { src: resolvedAppIcon, sizes: "512x512", type: "image/png", purpose: "any" },
                { src: resolvedAppIcon, sizes: "512x512", type: "image/png", purpose: "maskable" },
              ];
              const blob = new Blob([JSON.stringify(manifest)], { type: "application/manifest+json" });
              const blobUrl = URL.createObjectURL(blob);
              manifestLink.href = blobUrl;
            }
          }
        } catch { /* best-effort manifest update */ }
      }
    };

    syncFavicon();
    window.addEventListener('azka-settings-updated', syncFavicon);
    return () => window.removeEventListener('azka-settings-updated', syncFavicon);
  }, []);
  return null;
}

const App = () => (
  <ErrorBoundary>
    <HelmetProvider>
      <QueryClientProvider client={queryClient}>
        <MotionConfig reducedMotion="user">
        <ThemeProvider>
          <LanguageProvider>
            <TooltipProvider>
              <FaviconUpdater />
              <Toaster />
              <Sonner />
              <BrowserRouter>
                <MaintenanceBanner />
                <Suspense fallback={<PageLoader />}>
                  <Routes>
                    <Route path="/" element={<Index />} />
                    <Route path="/products" element={<Products />} />
                    <Route path="/products/:slug" element={<ProductDetail />} />
                    <Route path="/cart" element={<Cart />} />
                    <Route path="/checkout" element={<Checkout />} />
                    <Route path="/order-confirmation" element={<OrderConfirmation />} />
                    <Route path="/ai-consultant" element={<AIConsultant />} />
                    <Route path="/calculator" element={<Calculator />} />
                    <Route path="/services" element={<Services />} />
                    <Route path="/loyalty" element={<Loyalty />} />
                    <Route path="/bundles" element={<Bundles />} />
                    <Route path="/about" element={<About />} />
                    <Route path="/contact" element={<Contact />} />
                    <Route path="/company-profile" element={<CompanyProfile />} />
                    <Route path="/brands" element={<Brands />} />
                    <Route path="/guides" element={<Guides />} />
                    <Route path="/home-designer" element={<HomeDesigner />} />
                    <Route path="/app-simulator" element={<AppSimulator />} />
                    <Route path="/admin" element={<Admin />} />
                    <Route path="/admin/invoice/:orderId" element={<AdminInvoice />} />
                    <Route path="/profile" element={<Profile />} />
                    <Route path="/legal/:page" element={<Legal />} />
                    <Route path="/login" element={<Login />} />
                    <Route path="/.lovable/oauth/consent" element={<OAuthConsent />} />
                    <Route path="*" element={<NotFound />} />
                  </Routes>
                </Suspense>
                <Analytics />
                <SpeedInsights />
              </BrowserRouter>
            </TooltipProvider>
          </LanguageProvider>
        </ThemeProvider>
        </MotionConfig>
      </QueryClientProvider>
    </HelmetProvider>
  </ErrorBoundary>
);

export default App;
