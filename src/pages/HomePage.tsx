import { useNavigate } from "react-router-dom";
import {
  ArrowRight,
  CalendarRange,
  Check,
  Layers,
  Map,
  MapPin,
  MousePointerClick,
  Moon,
  Route as RouteIcon,
  Share2,
  Smartphone,
  Sparkles,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useTranslation } from "../i18n/useAppTranslation";
import { ROUTES } from "../shared/constants/routes";
import Button from "../shared/components/Button";
import ThemeSwitcher from "../shared/components/ThemeSwitcher";
import LanguageSwitcher from "../shared/components/LanguageSwitcher";
import PwaBanners from "../components/PwaBanners";

interface Tour {
  icon: LucideIcon;
  key: "overview" | "timeline" | "locations";
  image: string;
}

const TOUR: Tour[] = [
  { icon: Map, key: "overview", image: "/home-plan.png" },
  { icon: Layers, key: "timeline", image: "/gantt-plan.png" },
  { icon: MapPin, key: "locations", image: "/location.png" },
];

interface Feature {
  icon: LucideIcon;
  key: "timeline" | "cost" | "map" | "share" | "mobile" | "theme";
}

const FEATURES: Feature[] = [
  { icon: CalendarRange, key: "timeline" },
  { icon: Wallet, key: "cost" },
  { icon: MapPin, key: "map" },
  { icon: Share2, key: "share" },
  { icon: Smartphone, key: "mobile" },
  { icon: Moon, key: "theme" },
];

interface Step {
  icon: LucideIcon;
  key: "location" | "item" | "unit" | "plan";
}

const STEPS: Step[] = [
  { icon: MapPin, key: "location" },
  { icon: Sparkles, key: "item" },
  { icon: RouteIcon, key: "unit" },
  { icon: Map, key: "plan" },
];

export default function HomePage() {
  const { session, loading, signInWithGoogle } = useAuth();
  const { t } = useTranslation("home");
  const navigate = useNavigate();
  const isAuthed = !loading && Boolean(session);

  // `returnObjects` trả về mảng chuỗi -> ép kiểu tường minh thay vì để suy ra `any`.
  const highlights = t("hero.highlights", { returnObjects: true }) as string[];

  function handleCta() {
    if (isAuthed) navigate(ROUTES.PLANS);
    else void signInWithGoogle();
  }

  return (
    <div className="min-h-screen bg-background text-text-primary">
      <header className="sticky top-0 z-40 px-3 pt-3 sm:px-6 sm:pt-4">
        <div className="glass mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 rounded-2xl px-3 shadow-xs sm:gap-4 sm:px-5">
          <a href="#top" className="flex min-w-0 items-center gap-2.5">
            <img src="/logo.svg" alt="" className="h-9 w-9 shrink-0" />
            {/* Ẩn chữ ở khổ rất hẹp: 4 phần tử trên 1 hàng 360px sẽ làm tên bị xuống dòng. */}
            <span className="hidden truncate font-display text-[15px] font-bold tracking-tight text-text-primary xs:inline sm:inline">
              Travel Planner
            </span>
          </a>
          <div className="flex shrink-0 items-center gap-1 sm:gap-2">
            <ThemeSwitcher />
            <LanguageSwitcher />
            <Button
              variant="primary"
              onClick={handleCta}
              icon={<ArrowRight className="h-4 w-4" />}
              iconPlacement="end"
            >
              {isAuthed ? t("nav.ctaAuthed") : t("nav.ctaGuest")}
            </Button>
          </div>
        </div>
      </header>

      {/* ---------------------------------------------------------------- hero */}
      <section id="top" className="gradient-hero relative overflow-hidden">
        <div
          aria-hidden
          className="absolute inset-0 bg-[radial-gradient(circle_at_15%_-10%,rgba(129,140,248,0.4),transparent_45%),radial-gradient(circle_at_85%_0%,rgba(217,70,239,0.32),transparent_42%)]"
        />
        <div aria-hidden className="hero-grid absolute inset-0 opacity-70" />

        <div className="relative mx-auto max-w-6xl px-4 pb-14 pt-14 text-center sm:px-6 sm:pb-20 sm:pt-20">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-medium text-white/85 backdrop-blur">
            <Sparkles className="h-3.5 w-3.5 text-brand-300" />
            {t("hero.badge")}
          </span>

          <h1 className="mx-auto mt-6 max-w-3xl font-display text-[2rem] font-extrabold leading-[1.15] text-white sm:text-5xl">
            {t("hero.title")}
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-[15px] leading-relaxed text-white/65">
            {t("hero.description")}
          </p>

          <div className="mt-8 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
            <Button
              variant="primary"
              size="large"
              onClick={handleCta}
              icon={<ArrowRight className="h-4 w-4" />}
              iconPlacement="end"
            >
              {isAuthed ? t("hero.ctaAuthed") : t("hero.ctaGuest")}
            </Button>
            <a
              href="#tour"
              className="pressable inline-flex h-11 items-center justify-center rounded-2xl border border-white/15 bg-white/[0.06] px-5 text-sm font-medium text-white/80 backdrop-blur transition hover:bg-white/[0.12] hover:text-white"
            >
              {t("hero.secondary")}
            </a>
          </div>

          <ul className="mt-8 flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
            {highlights.map((line) => (
              <li key={line} className="flex items-center gap-1.5 text-xs font-medium text-white/60">
                <Check className="h-3.5 w-3.5 text-brand-300" />
                {line}
              </li>
            ))}
          </ul>

          {/* Ảnh sản phẩm gối lên mép dưới hero — mẫu bố cục quen thuộc của landing SaaS. */}
          <div className="relative mx-auto mt-12 max-w-4xl sm:mt-14">
            <div
              aria-hidden
              className="absolute -inset-x-6 -top-6 bottom-0 rounded-[32px] bg-brand-500/25 blur-3xl"
            />
            <div className="relative overflow-hidden rounded-2xl border border-white/12 bg-white/[0.04] shadow-pop backdrop-blur sm:rounded-3xl">
              <div className="flex items-center gap-1.5 border-b border-white/10 px-4 py-2.5">
                <span className="h-2.5 w-2.5 rounded-full bg-rose-400/70" />
                <span className="h-2.5 w-2.5 rounded-full bg-amber-400/70" />
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/70" />
              </div>
              <img
                src="/home-plan.png"
                alt={t("hero.shotAlt")}
                width={1600}
                height={1000}
                className="w-full"
              />
            </div>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------ features */}
      <section className="relative overflow-hidden">
        <div aria-hidden className="aurora pointer-events-none absolute inset-0" />
        <div className="relative mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
          <div className="text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary">
              <Sparkles className="h-3.5 w-3.5" />
              {t("features.badge")}
            </span>
            <h2 className="mx-auto mt-4 max-w-xl text-[26px] font-bold leading-tight sm:text-3xl">
              {t("features.title")}
            </h2>
            <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-text-secondary">
              {t("features.subtitle")}
            </p>
          </div>

          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map(({ icon: Icon, key }) => (
              <article
                key={key}
                className="surface-soft pressable group p-5 transition-shadow duration-300 hover:shadow-card-hover"
              >
                <span className="gradient-brand flex h-11 w-11 items-center justify-center rounded-2xl text-white shadow-xs transition-transform duration-300 group-hover:scale-105">
                  <Icon className="h-5 w-5" />
                </span>
                <h3 className="mt-4 font-display text-base font-bold">{t(`features.${key}.title`)}</h3>
                <p className="mt-1.5 text-[13px] leading-relaxed text-text-secondary">
                  {t(`features.${key}.text`)}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------------- tour */}
      <section
        id="tour"
        className="mx-auto max-w-6xl space-y-16 px-4 py-16 sm:space-y-24 sm:px-6 sm:py-24"
      >
        {TOUR.map(({ icon: Icon, key, image }, index) => (
          <div
            key={key}
            className={`grid items-center gap-8 lg:grid-cols-2 lg:gap-16 ${
              index % 2 === 1 ? "lg:[&>*:first-child]:order-2" : ""
            }`}
          >
            <div className="animate-fade-up">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary">
                <Icon className="h-3.5 w-3.5" />
                {t(`tour.${key}.tag`)}
              </span>
              <h2 className="mt-4 text-[26px] font-bold leading-tight sm:text-3xl">
                {t(`tour.${key}.title`)}
              </h2>
              <p className="mt-3 text-[15px] leading-relaxed text-text-secondary">
                {t(`tour.${key}.description`)}
              </p>
            </div>

            <div className="group relative animate-fade-up">
              <div
                aria-hidden
                className="absolute -inset-4 -z-10 rounded-[28px] bg-primary/12 blur-2xl transition-opacity duration-500 group-hover:opacity-80"
              />
              <div className="surface-soft overflow-hidden">
                <div className="flex items-center gap-1.5 border-b border-border/50 bg-surface-secondary/60 px-4 py-2.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-danger/60" />
                  <span className="h-2.5 w-2.5 rounded-full bg-warning/60" />
                  <span className="h-2.5 w-2.5 rounded-full bg-success/60" />
                </div>
                <img src={image} alt={t(`tour.${key}.alt`)} loading="lazy" className="w-full" />
              </div>
            </div>
          </div>
        ))}
      </section>

      {/* --------------------------------------------------------------- steps */}
      <section className="border-y border-border/50 bg-surface/50">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <div className="text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary">
              <MousePointerClick className="h-3.5 w-3.5" />
              {t("steps.badge")}
            </span>
            <h2 className="mx-auto mt-4 max-w-lg text-[26px] font-bold leading-tight sm:text-3xl">
              {t("steps.title")}
            </h2>
          </div>

          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map(({ icon: Icon, key }, index) => (
              <div key={key} className="surface-soft relative p-5">
                <span className="font-mono text-xs font-medium text-text-muted tnum">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <span className="gradient-brand-soft mt-3 flex h-10 w-10 items-center justify-center rounded-xl text-primary">
                  <Icon className="h-5 w-5" />
                </span>
                <p className="mt-3 font-display text-[15px] font-bold">{t(`steps.${key}.label`)}</p>
                <p className="mt-1 text-[13px] leading-relaxed text-text-secondary">
                  {t(`steps.${key}.text`)}
                </p>
                {index < STEPS.length - 1 && (
                  <ArrowRight
                    aria-hidden
                    className="absolute -right-3 top-1/2 hidden h-4 w-4 -translate-y-1/2 text-primary/50 lg:block"
                  />
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ----------------------------------------------------------------- cta */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
        <div className="gradient-hero relative overflow-hidden rounded-[28px] px-5 py-12 text-center shadow-pop sm:px-16 sm:py-16">
          <div aria-hidden className="hero-grid absolute inset-0 opacity-50" />
          <div
            aria-hidden
            className="absolute inset-0 bg-[radial-gradient(circle_at_20%_0%,rgba(129,140,248,0.35),transparent_46%),radial-gradient(circle_at_80%_100%,rgba(217,70,239,0.28),transparent_44%)]"
          />
          <div className="relative">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-white/15 bg-white/10 text-white backdrop-blur">
              <Wallet className="h-5 w-5" />
            </span>
            <h2 className="mx-auto mt-5 max-w-md font-display text-[26px] font-extrabold text-white sm:text-3xl">
              {t("cta.title")}
            </h2>
            <p className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-white/65">
              {t("cta.description")}
            </p>
            <div className="mt-7">
              <Button
                variant="primary"
                size="large"
                onClick={handleCta}
                icon={<ArrowRight className="h-4 w-4" />}
                iconPlacement="end"
              >
                {isAuthed ? t("cta.buttonAuthed") : t("cta.buttonGuest")}
              </Button>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-border/50 px-4 py-8 text-center text-xs text-text-muted sm:px-6">
        <img src="/logo.svg" alt="" className="mx-auto mb-3 h-7 w-7 opacity-70" />
        {t("footer")}
      </footer>

      <PwaBanners />
    </div>
  );
}
