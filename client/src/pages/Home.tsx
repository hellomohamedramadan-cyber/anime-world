import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  Bookmark,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Compass,
  Heart,
  Home as HomeIcon,
  ListFilter,
  Menu,
  Moon,
  Play,
  Search,
  Star,
  UserRound,
  X,
  Zap,
  Sun,
} from "lucide-react";
import { startLogin } from "@/const";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { useLocation } from "wouter";
import { useTheme } from "@/contexts/ThemeContext";

const ASSETS = {
  hero: "/manus-storage/async-images/y69mqPvHpzZOJ2j1sWtElh/image-1.webp",
  ronin: "/manus-storage/async-images/y69mqPvHpzZOJ2j1sWtElh/image-2.webp",
  lunar: "/manus-storage/async-images/y69mqPvHpzZOJ2j1sWtElh/image-3.webp",
  void: "/manus-storage/async-images/y69mqPvHpzZOJ2j1sWtElh/image-4.webp",
};

type Anime = {
  id: string;
  slug: string;
  title: string;
  arabicTitle: string;
  genre: string;
  year: string;
  episodes: string;
  score: string;
  status: string;
  image: string;
  accent?: string;
};

const fallbackHero = {
  id: "empty-hero",
  label: "ANIME WORLD",
  title: "اكتشف عالمك القادم",
  english: "YOUR NEXT STORY",
  description: "ستظهر الأعمال المضافة من لوحة الإدارة هنا. لا توجد عناوين منشورة في الكتالوج حالياً.",
  meta: "بانتظار أول إضافة موثقة",
  image: ASSETS.hero,
};

const navItems = [
  { id: "home", label: "الرئيسية", icon: HomeIcon },
  { id: "latest", label: "الأحدث", icon: Zap },
  { id: "airing", label: "يعرض الآن", icon: CalendarDays },
  { id: "saved", label: "قائمتي", icon: Bookmark },
];

function SectionHeading({ eyebrow, title, onViewAll }: { eyebrow: string; title: string; onViewAll?: () => void }) {
  return (
    <div className="section-heading">
      <div>
        <span className="section-eyebrow">{eyebrow}</span>
        <h2>{title}</h2>
      </div>
      {onViewAll && (
        <button className="text-button" onClick={onViewAll} type="button">
          عرض الكل <ArrowLeft size={15} />
        </button>
      )}
    </div>
  );
}

function PosterCard({ anime, onSelect, saved, onToggleSaved }: { anime: Anime; onSelect: (anime: Anime) => void; saved: boolean; onToggleSaved: (id: string) => void }) {
  return (
    <article className="poster-card">
      <button className="poster-button" type="button" onClick={() => onSelect(anime)} aria-label={`فتح ${anime.arabicTitle}`}>
        <div className="poster-image-wrap">
          <img src={anime.image} alt="" className="poster-image" loading="lazy" />
          <div className="poster-overlay" />
          <span className={`poster-status ${anime.status === "مستمر" ? "is-live" : ""}`}>{anime.status}</span>
          <span className="poster-play"><Play size={16} fill="currentColor" /></span>
        </div>
        <div className="poster-info">
          <div className="poster-title-row">
            <h3>{anime.arabicTitle}</h3>
            <span className="score"><Star size={12} fill="currentColor" /> {anime.score}</span>
          </div>
          <p>{anime.genre}</p>
          <span className="poster-meta">{anime.year} <i /> {anime.episodes}</span>
        </div>
      </button>
      <button className={`save-button ${saved ? "is-saved" : ""}`} onClick={() => onToggleSaved(anime.id)} type="button" aria-label={saved ? `إزالة ${anime.arabicTitle} من قائمتي` : `إضافة ${anime.arabicTitle} إلى قائمتي`}>
        <Bookmark size={15} fill={saved ? "currentColor" : "none"} />
      </button>
    </article>
  );
}

function Home() {
  const { theme, toggleTheme } = useTheme();
  const [, setLocation] = useLocation();
  const { user, isAuthenticated, loading, logout } = useAuth();
  const utils = trpc.useUtils();
  const catalogQuery = trpc.catalog.list.useQuery({ limit: 100 });
  const favoritesQuery = trpc.favorites.list.useQuery(undefined, { enabled: isAuthenticated, retry: false });
  const favoriteMutation = trpc.favorites.toggle.useMutation({ onSuccess: () => { void utils.favorites.list.invalidate(); } });
  const [activeSlide, setActiveSlide] = useState(0);
  const [searchOpen, setSearchOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeNav, setActiveNav] = useState("home");
  const [toast, setToast] = useState("");

  const animeCatalog = useMemo<Anime[]>(() => (catalogQuery.data ?? []).map((item) => ({
    id: String(item.id),
    slug: item.slug,
    title: item.title,
    arabicTitle: item.title,
    genre: item.genres || "تصنيف غير محدد",
    year: item.releaseYear ? String(item.releaseYear) : "—",
    episodes: "الحلقات من صفحة التفاصيل",
    score: "—",
    status: item.status === "ongoing" ? "مستمر" : item.status === "completed" ? "مكتمل" : "قادم",
    image: item.posterUrl || ASSETS.hero,
  })), [catalogQuery.data]);
  const heroSlides = useMemo(() => animeCatalog.slice(0, 3).map((anime, index) => ({
    id: `hero-${anime.id}`,
    label: index === 0 ? "آخر إضافة موثقة" : "من الكتالوج",
    title: anime.arabicTitle,
    english: anime.title,
    description: "اعرف المزيد عن هذا العمل وتفاصيل مواسمه وحلقاته من صفحة التفاصيل.",
    meta: `${anime.year}  •  ${anime.status}`,
    image: anime.image,
    slug: anime.slug,
  })), [animeCatalog]);
  const visibleHeroSlides = heroSlides.length > 0 ? heroSlides : [fallbackHero];
  const currentHero = visibleHeroSlides[activeSlide % visibleHeroSlides.length];
  const filteredAnime = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return animeCatalog;
    return animeCatalog.filter((anime) => `${anime.title} ${anime.arabicTitle} ${anime.genre}`.toLowerCase().includes(normalized));
  }, [query, animeCatalog]);
  const saved = useMemo(() => (favoritesQuery.data ?? []).map(item => String(item.anime.id)), [favoritesQuery.data]);

  useEffect(() => {
    const timer = window.setInterval(() => setActiveSlide((index) => (index + 1) % visibleHeroSlides.length), 6500);
    return () => window.clearInterval(timer);
  }, [visibleHeroSlides.length]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(""), 2600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
    setActiveNav(id === "latest" ? "latest" : id === "airing" ? "airing" : id === "saved" ? "saved" : "home");
    setMenuOpen(false);
  };

  const selectAnime = (anime: Anime) => setLocation(`/anime/${anime.slug}`);
  const handleAuth = async () => {
    if (loading) return;
    if (!isAuthenticated) {
      try {
        startLogin();
      } catch {
        setToast("تعذر بدء تسجيل الدخول — تحقق من إعدادات OAuth");
      }
      return;
    }
    try {
      await logout();
      setToast("تم تسجيل الخروج بنجاح");
    } catch {
      setToast("تعذر تسجيل الخروج حالياً");
    }
  };
  const toggleSaved = (id: string) => {
    const anime = animeCatalog.find((item) => item.id === id);
    if (!isAuthenticated) {
      setToast("سجّل الدخول لحفظ قائمتك ومزامنتها عبر أجهزتك");
      return;
    }
    favoriteMutation.mutate({ animeId: Number(id) });
    if (anime) setToast(saved.includes(id) ? `أزيل «${anime.arabicTitle}» من قائمتك` : `أضيف «${anime.arabicTitle}» إلى قائمتك`);
  };

  return (
    <div className="anime-app" dir="rtl">
      <div className="ambient-glow ambient-glow-one" />
      <div className="ambient-glow ambient-glow-two" />

      <header className="site-header">
        <div className="header-inner">
          <button className="icon-button mobile-only" type="button" aria-label="فتح القائمة" onClick={() => setMenuOpen(true)}><Menu size={21} /></button>
          <button className="brand" type="button" onClick={() => scrollTo("home")} aria-label="ANIME WORLD الرئيسية">
            <span className="brand-mark"><span /><span /><span /></span>
            <span className="brand-word">ANIME <b>WORLD</b></span>
          </button>
          <nav className="desktop-nav" aria-label="التنقل الرئيسي">
            {navItems.slice(0, 3).map((item) => <button key={item.id} className={activeNav === item.id ? "active" : ""} type="button" onClick={() => scrollTo(item.id === "home" ? "home" : item.id)}>{item.label}</button>)}
          </nav>
          <div className="header-actions">
            <button className="icon-button" type="button" onClick={() => toggleTheme?.()} aria-label={theme === "dark" ? "تفعيل ألوان الصباح" : "تفعيل ألوان المساء"} title={theme === "dark" ? "ألوان الصباح" : "ألوان المساء"}>{theme === "dark" ? <Sun size={17} /> : <Moon size={17} />}</button>
            <button className="header-search" type="button" onClick={() => setSearchOpen(true)} aria-label="بحث"><Search size={18} /><span>ابحث عن أنمي...</span></button>
            <button className={`avatar-button ${isAuthenticated ? "is-authenticated" : ""}`} type="button" aria-label={isAuthenticated ? "تسجيل الخروج" : "تسجيل الدخول أو إنشاء حساب"} title={isAuthenticated ? `تسجيل الخروج (${user?.name ?? user?.email ?? "الحساب"})` : "تسجيل الدخول أو إنشاء حساب"} onClick={handleAuth}><UserRound size={18} /></button>
          </div>
        </div>
      </header>

      <main id="home">
        <section className="hero-section" aria-label="الأنمي المميز">
          <div className="hero-backdrop" style={{ backgroundImage: `url(${currentHero.image})` }} />
          <div className="hero-shade" />
          <div className="hero-content shell">
            <div className="hero-copy" key={currentHero.id}>
              <div className="hero-kicker"><span className="pulse-dot" /> {currentHero.label}</div>
              <p className="hero-english">{currentHero.english}</p>
              <h1>{currentHero.title}</h1>
              <p className="hero-description">{currentHero.description}</p>
              <div className="hero-meta"><span>{currentHero.meta}</span><span className="hero-rating">بيانات من الإدارة</span></div>
              <div className="hero-actions">
                <button className="primary-button" type="button" onClick={() => setToast(`تشغيل العرض التجريبي لـ «${currentHero.title}»`)}><Play size={17} fill="currentColor" /> ابدأ المشاهدة</button>
                <button className="secondary-button" type="button" onClick={() => setToast("أضيف العرض إلى قائمة المشاهدة")}><Bookmark size={17} /> قائمتي</button>
              </div>
            </div>
            <div className="hero-controls">
              <div className="slider-dots" aria-label="شرائح العرض">
                {visibleHeroSlides.map((slide, index) => <button key={slide.id} className={activeSlide % visibleHeroSlides.length === index ? "active" : ""} onClick={() => setActiveSlide(index)} type="button" aria-label={`الشريحة ${index + 1}`} />)}
              </div>
              <div className="slider-arrows"><button type="button" onClick={() => setActiveSlide((activeSlide + 1) % visibleHeroSlides.length)} aria-label="العرض التالي"><ChevronRight size={18} /></button><button type="button" onClick={() => setActiveSlide((activeSlide - 1 + visibleHeroSlides.length) % visibleHeroSlides.length)} aria-label="العرض السابق"><ChevronLeft size={18} /></button></div>
            </div>
          </div>
        </section>

        <section className="shell section-block" id="latest">
          <SectionHeading eyebrow="مختارات جديدة" title="أحدث الإضافات" onViewAll={() => setToast("أنت تتصفح أحدث الإضافات حالياً")} />
          <div className="poster-scroller">{filteredAnime.slice(0, 5).map((anime) => <PosterCard key={anime.id} anime={anime} onSelect={selectAnime} saved={saved.includes(anime.id)} onToggleSaved={toggleSaved} />)}</div>
          {filteredAnime.length === 0 && <div className="empty-state">{query ? `لم نجد عناوين مطابقة لـ «${query}»` : catalogQuery.isLoading ? "جارٍ تحميل الكتالوج..." : "لا توجد أعمال منشورة في الكتالوج حالياً."}</div>}
        </section>

        <section className="shell section-block compact-top" id="popular">
          <SectionHeading eyebrow="لا تفوّت الترند" title="الأكثر مشاهدة" onViewAll={() => setToast("هذه هي القائمة الأكثر مشاهدة هذا الأسبوع")} />
          <div className="ranked-grid">
            {animeCatalog.length === 0 ? <div className="empty-state">ستظهر الأعمال الأكثر مشاهدة بعد إضافة بيانات الكتالوج.</div> : animeCatalog.slice(0, 4).map((anime, index) => <button className="ranked-card" key={anime.id} type="button" onClick={() => selectAnime(anime)}><span className="rank-number">0{index + 1}</span><img src={anime.image} alt="" loading="lazy" /><span className="ranked-copy"><strong>{anime.arabicTitle}</strong><small>{anime.genre}</small><span className="ranked-score">بيانات العمل من الإدارة</span></span><ChevronLeft className="rank-arrow" size={17} /></button>)}
          </div>
        </section>

        <section className="shell section-block compact-top" id="airing">
          <SectionHeading eyebrow="حلقة جديدة كل أسبوع" title="يعرض الآن" onViewAll={() => setToast("تابع جدول العرض الأسبوعي قريباً")} />
          <div className="airing-list">
            {animeCatalog.filter((anime) => anime.status === "مستمر").length === 0 ? <div className="empty-state">لا توجد أعمال مستمرة منشورة حالياً.</div> : animeCatalog.filter((anime) => anime.status === "مستمر").slice(0, 3).map((anime) => <button className="airing-row" type="button" key={anime.id} onClick={() => selectAnime(anime)}><div className="airing-thumb"><img src={anime.image} alt="" loading="lazy" /><span><Play size={12} fill="currentColor" /></span></div><div className="airing-copy"><strong>{anime.arabicTitle}</strong><span>{anime.title} <i /> {anime.genre}</span></div><div className="airing-episode"><b>مستمر</b><small>افتح صفحة التفاصيل</small></div><div className="live-pill"><span /> يعرض الآن</div><ChevronLeft className="airing-arrow" size={17} /></button>)}
          </div>
        </section>

        <section className="shell newsletter-card">
          <div className="newsletter-icon"><Compass size={24} /></div>
          <div><span className="section-eyebrow">أبقِ حواسك يقظة</span><h2>اكتشف عالمك القادم</h2><p>تنبيهات مخصصة عن الحلقات الجديدة والاختيارات التي تستحق وقتك.</p></div>
          <button type="button" className="secondary-button" onClick={() => setToast("تم تفعيل التنبيهات التجريبية")}>فعّل التنبيهات <ArrowLeft size={15} /></button>
        </section>
      </main>

      <nav className="bottom-nav" aria-label="تنقل الهاتف">
        {navItems.map((item) => { const Icon = item.icon; return <button key={item.id} type="button" className={activeNav === item.id ? "active" : ""} onClick={() => item.id === "saved" ? (isAuthenticated ? setLocation("/my-list") : setToast("سجّل الدخول لفتح قائمتك")) : scrollTo(item.id === "home" ? "home" : item.id)}><Icon size={18} fill={activeNav === item.id ? "currentColor" : "none"} /><span>{item.label}</span></button>; })}
        <button type="button" onClick={() => setSearchOpen(true)}><Search size={18} /><span>بحث</span></button>
      </nav>

      {searchOpen && <div className="overlay-layer" role="dialog" aria-modal="true" aria-label="البحث"><div className="search-panel"><div className="panel-top"><span className="panel-label"><ListFilter size={16} /> بحث في المكتبة</span><button type="button" className="close-button" onClick={() => { setSearchOpen(false); setQuery(""); }} aria-label="إغلاق البحث"><X size={19} /></button></div><div className="search-input-wrap"><Search size={19} /><input autoFocus value={query} onChange={(event) => setQuery(event.target.value)} placeholder="اكتب اسم الأنمي بالعربية أو الإنجليزية..." /><kbd>ESC</kbd></div><div className="search-results"><div className="results-header"><span>{query ? `${filteredAnime.length} نتائج` : "اقتراحات لك"}</span><span className="muted-label">أصلية · آمنة للمشاهدة</span></div>{filteredAnime.slice(0, 5).map((anime) => <button type="button" className="search-result" key={anime.id} onClick={() => { selectAnime(anime); setSearchOpen(false); }}><img src={anime.image} alt="" /><span><strong>{anime.arabicTitle}</strong><small>{anime.title} · {anime.genre}</small></span><Star size={13} fill="currentColor" /></button>)}{filteredAnime.length === 0 && <div className="empty-state">لا توجد نتائج — جرّب كلمة مختلفة</div>}</div></div></div>}

      {menuOpen && <div className="overlay-layer menu-layer" role="dialog" aria-modal="true" aria-label="القائمة"><div className="menu-panel"><div className="panel-top"><span className="brand-word">ANIME <b>WORLD</b></span><button type="button" className="close-button" onClick={() => setMenuOpen(false)} aria-label="إغلاق القائمة"><X size={19} /></button></div><div className="menu-intro"><span className="section-eyebrow">استكشف بلا حدود</span><h2>كل حكاية<br /><em>تبدأ من هنا.</em></h2></div><div className="menu-links"><button type="button" onClick={() => scrollTo("home")}><HomeIcon size={17} /> الرئيسية <ChevronLeft size={15} /></button><button type="button" onClick={() => scrollTo("latest")}><Zap size={17} /> أحدث الإضافات <ChevronLeft size={15} /></button><button type="button" onClick={() => scrollTo("airing")}><CalendarDays size={17} /> يعرض الآن <ChevronLeft size={15} /></button><button type="button" onClick={() => isAuthenticated ? handleAuth() : startLogin()}><UserRound size={17} /> {isAuthenticated ? "تسجيل الخروج" : "تسجيل الدخول / إنشاء حساب"} <ChevronLeft size={15} /></button><button type="button" onClick={() => isAuthenticated ? setLocation("/my-list") : setToast("سجّل الدخول لفتح قائمتك")}><Heart size={17} /> قائمتي <ChevronLeft size={15} /></button></div><div className="menu-footer"><Clock3 size={15} /> {isAuthenticated ? `متصل${user?.name ? ` باسم ${user.name}` : ""}` : "سجّل الدخول لمزامنة قائمتك عبر أجهزتك"}</div></div></div>}
      {toast && <div className="toast-message" role="status"><span className="toast-check">✓</span>{toast}</div>}
    </div>
  );
}

export default Home;
