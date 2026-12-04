# AzkaSmart Design System

Single-source visual language for **AzkaSmart** (`azkasmart.com`) — Egyptian smart-home e-commerce (Arabic RTL + English LTR, mobile-first, Midnight Navy primary + Crisp Light mode).

---

## 1. Color Tokens & Verified WCAG Contrast Ratios

### Dark Mode (Primary Brand Surface — Midnight Navy)
| Token | HSL | Hex | Role | Contrast vs Background (`#070E18`) | Contrast vs Card (`#0D1521`) |
| --- | --- | --- | --- | --- | --- |
| `--background` | `216 54% 6%` | `#070E18` | Page canvas | — | — |
| `--card` / surface | `217 45% 9%` | `#0D1521` | Glass cards & panels | — | — |
| `--secondary` | `217 34% 14%` | `#182130` | Elevated chips & controls | — | — |
| `--primary` | `173 80% 45%` | `#17CFB9` | Primary brand accent / links | `9.83:1` | `9.30:1` |
| `--primary-foreground` | `216 58% 6%` | `#060E18` | Text on primary CTA | `9.84:1` on primary | — |
| `--accent` | `199 89% 54%` | `#21B0F2` | Secondary gradient & highlights | `7.89:1` | `7.46:1` |
| `--foreground` | `210 38% 96%` | `#F1F5F9` | Primary body & headings | `17.67:1` | `16.72:1` |
| `--muted-foreground` | `214 24% 76%` | `#B3C0D0` | Secondary labels & captions | `10.48:1` | `9.92:1` |
| `--border` / `--input` | `216 28% 19%` | `#232E3E` | Hairline borders & inputs | — | — |
| `--success` | `158 72% 45%` | `#20C589` | In-stock, free install, verified | `8.67:1` | `8.21:1` |
| `--warning` | `38 92% 56%` | `#F6AA28` | Required dependency / cautions | `9.86:1` | `9.33:1` |
| `--destructive` | `0 84% 66%` | `#F15F5F` | Errors, OOS, discount badges | `6.03:1` | `5.71:1` |
| `--destructive-foreground` | `216 58% 6%` | `#060E18` | Text on destructive badges | `6.04:1` on destructive | — |
| `.azka-old-price` | `slate-300/90` | `#CBD5E1` | Strikethrough original price | `13.04:1` | `12.34:1` |

### Light Mode (Crisp Daylight Surface)
| Token | HSL | Hex | Contrast vs Background (`#F8FAFC`) | Contrast vs Card (`#FFFFFF`) |
| --- | --- | --- | --- | --- |
| `--background` | `210 33% 98%` | `#F8FAFC` | — | — |
| `--card` | `0 0% 100%` | `#FFFFFF` | — | — |
| `--primary` | `175 82% 25%` | `#0C746B` | `5.32:1` (`5.57:1` w/ white text) | `5.57:1` |
| `--foreground` | `216 52% 9%` | `#0B1523` | `17.52:1` | `18.33:1` |
| `--muted-foreground` | `215 20% 38%` | `#4E5E74` | `6.32:1` | `6.61:1` |
| `--success` | `158 72% 26%` | `#13724F` | `5.66:1` | `5.92:1` |
| `--warning` | `36 92% 30%` | `#935C06` | `5.11:1` | `5.35:1` |
| `--destructive` | `0 74% 46%` | `#CC1E1E` | `5.32:1` (`5.57:1` w/ white text) | `5.57:1` |

*Studio Image Surface (`.azka-studio-surface`)*: Light gradient (`#FFFFFF` → `#F1F5F9`) with crisp ring so product photos with white/transparent backgrounds never show harsh dark-mode cutouts.

---

## 2. Typography Scale (English LTR + Arabic RTL)

- **Font stack**: `'Poppins', 'Noto Sans Arabic', sans-serif` (shared across `--font-sans` and `--font-display`, zero extra font families).
- **Display H1 (Hero / Page Title)**: `text-3xl sm:text-5xl md:text-6xl font-bold`, `tracking-[-0.02em]`, `leading-[1.12]` (EN) / `leading-[1.25]` (AR).
- **Section H2**: `text-2xl md:text-4xl font-bold`, `leading-[1.2]`.
- **Card / Subheading H3**: `text-sm sm:text-base font-semibold`, `leading-snug`.
- **Body**: `text-sm sm:text-base` (`14–16px`), `leading-[1.6]` (EN) / `leading-[1.75]` (AR).
- **Price**: `font-display font-bold tabular-nums`, `text-base sm:text-lg` (cards), `text-2xl sm:text-3xl` (PDP); always rendered with explicit `EGP` / `ج.م` currency and bidi isolation.
- **Caption / Meta**: `text-xs` (`12px` minimum for readable metadata, badges, and footer links).

---

## 3. Spacing, Radius, Shadows & Core Component Styles

- **Spacing**: 4px base grid (`gap-3` / `gap-4` mobile grids, `p-3.5 sm:p-5` cards, `py-16 md:py-20` sections, `max-w-[1440px]` store container).
- **Radii**: `rounded-xl` (`12px`) inputs & gallery thumbnails; `rounded-2xl` (`16px`) cards (`azka-glass`, `azka-bento`); `rounded-full` (`9999px`) primary CTAs, pills, and variant chips.
- **Shadows**: `--shadow-soft`, `--shadow-card`, `--shadow-elevated`, `--shadow-glow` (`0 0 42px rgba(45, 212, 191, 0.24)`).
- **Buttons**:
  - Primary CTA: `bg-gradient-to-r from-teal-400 to-cyan-400 text-[#070D16] font-semibold rounded-full min-h-[44px]` (`h-11` / `h-12`).
  - Secondary/Outline: `border-border/80 bg-card/75 hover:border-primary/50 rounded-full min-h-[44px]`.
  - Focus state: `focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2`.
- **Cards**: `azka-glass` (`bg-card/80 backdrop-blur-xl border border-border/75 shadow-[var(--shadow-card)] rounded-2xl`).
- **Inputs**: Always paired with a visible `<Label htmlFor="...">`, `min-h-[44px]` on mobile, inline `aria-invalid` + error text below field, preserving user input on validation failure.
- **Badges**: Pill badges (`rounded-full px-2.5 py-0.5 text-xs font-semibold`) with semantic contrast (`bg-destructive text-destructive-foreground`, `bg-success/15 text-success`, `border-primary/30 text-primary`).
- **Icons**: Uniform `strokeWidth={2}`, fixed container sizing (`shrink-0`, zero layout shift), directional icons mirrored in RTL (`rtl:rotate-180` or `isRTL && 'rotate-180'`).
- **Mobile Sticky Bar**: `fixed bottom-0 inset-x-0 z-40 lg:hidden bg-background/95 backdrop-blur-2xl border-t border-primary/25`, `44×44px` minimum controls, paired with `bottom-24` clearance for the floating WhatsApp button.

---

## 4. Motion & Accessibility Rules

1. **Calm transitions**: UI feedback uses `150–300ms ease-out`; product grids, cart, checkout, login, profile, and admin remain calm.
2. **Immediate first-paint**: Never hide above-the-fold headlines, prices, or primary CTAs behind `opacity: 0` mount animations or decorative video loading.
3. **`prefers-reduced-motion: reduce`**: Disables CSS animations, transitions, auto-playing video, marquee scrolling, and Its Hover icon animations; renders final static state immediately.
4. **Budget & offscreen pause**: At most **2 high-motion effects per viewport** on Hero / Bundles; below-the-fold visual effects lazy-load and pause automatically via `IntersectionObserver`.
