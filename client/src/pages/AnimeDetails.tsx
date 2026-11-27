import { ArrowRight, CalendarDays, ChevronLeft, Clock3, Play, Sparkles } from "lucide-react";
import { useMemo, useState } from "react";
import { Link, useRoute } from "wouter";
import { trpc } from "@/lib/trpc";

type Episode = {
  id: number;
  episodeNumber: number;
  title: string;
  synopsis: string | null;
  durationMinutes: number | null;
  videoUrl: string | null;
  isPublished: boolean;
};
type Season = {
  id: number;
  seasonNumber: number;
  title: string | null;
  episodes: Episode[];
};

function parseGenres(value: string | null) {
  if (!value) return [];
  try {
    const parsed = JSON.parse(value);
    if (Array.isArray(parsed)) return parsed.filter(item => typeof item === "string");
  } catch {
    // Stored values may be a comma-separated list from the admin form.
  }
  return value.split(",").map(item => item.trim()).filter(Boolean);
}

function isEmbedSource(url: string) {
  try {
    const host = new URL(url).hostname.toLowerCase();
    return host.includes("dembed") || host.includes("embed") || host.includes("vid");
  } catch {
    return false;
  }
}

function EpisodeRow({ episode, onPlay }: { episode: Episode; onPlay: (episode: Episode) => void }) {
  const playable = Boolean(episode.videoUrl && episode.isPublished);
  return (
    <article className="episode-row">
      <button className="episode-play" type="button" onClick={() => onPlay(episode)} disabled={!playable} aria-label={playable ? `تشغيل ${episode.title}` : "المشاهدة غير متاحة بعد"}>
        <Play size={15} fill="currentColor" />
      </button>
      <div className="episode-number">{String(episode.episodeNumber).padStart(2, "0")}</div>
      <div className="episode-copy">
        <strong>{episode.title}</strong>
        {episode.synopsis && <p>{episode.synopsis}</p>}
      </div>
      <div className="episode-meta">
        {episode.durationMinutes ? <span><Clock3 size={13} /> {episode.durationMinutes} دقيقة</span> : null}
        <span className={playable ? "episode-available" : "episode-pending"}>{playable ? "متاح للمشاهدة" : "قريباً"}</span>
      </div>
      <ChevronLeft className="episode-arrow" size={17} />
    </article>
  );
}

export default function AnimeDetails() {
  const [, params] = useRoute("/anime/:slug");
  const slug = params?.slug ?? "";
  const detailQuery = trpc.catalog.bySlug.useQuery({ slug }, { enabled: Boolean(slug), retry: false });
  const [activeSeasonId, setActiveSeasonId] = useState<number | null>(null);
  const [activeEpisode, setActiveEpisode] = useState<Episode | null>(null);
  const [playerError, setPlayerError] = useState(false);

  const detail = detailQuery.data;
  const activeSeason = useMemo(() => {
    if (!detail?.seasons.length) return undefined;
    return detail.seasons.find(season => season.id === activeSeasonId) ?? detail.seasons[0];
  }, [activeSeasonId, detail?.seasons]);

  if (detailQuery.isLoading) {
    return <div className="details-page details-state"><div className="details-loader" /><p>جارٍ تحميل تفاصيل الأنمي...</p></div>;
  }

  if (detailQuery.isError || !detail) {
    return (
      <div className="details-page details-state" dir="rtl">
        <Sparkles size={30} className="details-state-icon" />
        <span className="section-eyebrow">المكتبة فارغة حالياً</span>
        <h1>هذا الأنمي غير موجود</h1>
        <p>لم تتم إضافة سجل مطابق في قاعدة البيانات بعد. ستظهر التفاصيل هنا فور إدخالها من لوحة الإدارة.</p>
        <Link href="/" className="primary-button"><ArrowRight size={16} /> العودة للرئيسية</Link>
      </div>
    );
  }

  const genres = parseGenres(detail.genres);
  const openEpisode = (episode: Episode) => {
    setPlayerError(false);
    setActiveEpisode(episode);
  };

  return (
    <div className="details-page" dir="rtl">
      <div className="details-backdrop" style={{ backgroundImage: detail.bannerUrl ? `url(${detail.bannerUrl})` : undefined }} />
      <div className="details-backdrop-shade" />
      <header className="details-header shell">
        <Link href="/" className="details-brand"><span className="brand-mark"><span /><span /><span /></span><span className="brand-word">ANIME <b>WORLD</b></span></Link>
        <Link href="/" className="details-back-link"><ArrowRight size={16} /> الرئيسية</Link>
      </header>

      <main className="details-main shell">
        <section className="details-hero">
          <div className="details-poster-wrap">
            {detail.posterUrl ? <img src={detail.posterUrl} alt={detail.title} className="details-poster" /> : <div className="details-poster-placeholder"><Sparkles size={32} /></div>}
          </div>
          <div className="details-copy">
            <span className="section-eyebrow">تفاصيل العمل</span>
            <h1>{detail.title}</h1>
            {detail.originalTitle && <p className="details-original">{detail.originalTitle}</p>}
            <div className="details-meta"><span className="details-status">{detail.status === "ongoing" ? "مستمر" : detail.status === "completed" ? "مكتمل" : "قادم"}</span>{detail.releaseYear && <span><CalendarDays size={14} /> {detail.releaseYear}</span>}<span>{detail.seasons.length} مواسم</span></div>
            {genres.length > 0 && <div className="details-tags">{genres.map(genre => <span key={genre}>{genre}</span>)}</div>}
            <p className="details-synopsis">{detail.synopsis || "لم تتم إضافة نبذة عن هذا العمل بعد."}</p>
          </div>
        </section>

        <section className="episodes-section">
          <div className="section-heading"><div><span className="section-eyebrow">المحتوى المتاح</span><h2>المواسم والحلقات</h2></div><span className="details-count">{detail.seasons.reduce((total, season) => total + season.episodes.length, 0)} حلقة</span></div>
          {detail.seasons.length === 0 ? <div className="details-empty"><Sparkles size={22} /><p>لم تتم إضافة مواسم أو حلقات لهذا الأنمي بعد.</p></div> : <>
            <div className="season-tabs">{detail.seasons.map(season => <button key={season.id} type="button" className={activeSeason?.id === season.id ? "active" : ""} onClick={() => setActiveSeasonId(season.id)}>الموسم {season.seasonNumber}{season.title ? ` — ${season.title}` : ""}</button>)}</div>
            {activeSeason && <div className="episodes-list">{activeSeason.episodes.length === 0 ? <div className="details-empty"><p>لا توجد حلقات في هذا الموسم بعد.</p></div> : activeSeason.episodes.map(episode => <EpisodeRow key={episode.id} episode={episode} onPlay={openEpisode} />)}</div>}
          </>}
        </section>
      </main>

      {activeEpisode?.videoUrl && activeEpisode.isPublished && <div className="video-overlay" role="dialog" aria-modal="true" aria-label="مشغل الفيديو"><div className="video-panel"><div className="video-panel-top"><strong>{activeEpisode.title}</strong><button type="button" className="close-button" onClick={() => setActiveEpisode(null)} aria-label="إغلاق المشغل">×</button></div>{isEmbedSource(activeEpisode.videoUrl) ? <div className="embed-player-wrap"><div className="embed-source-note"><strong>مصدر فيديو خارجي</strong><span>إذا لم يعمل المشغل داخل الصفحة، افتح المصدر مباشرة.</span><a className="primary-button embed-open-link" href={activeEpisode.videoUrl} target="_blank" rel="noreferrer">تشغيل الحلقة من المصدر</a></div><iframe title={activeEpisode.title} src={activeEpisode.videoUrl} className="embed-player" allow="autoplay; fullscreen; picture-in-picture" allowFullScreen /></div> : playerError ? <div className="video-error"><Play size={24} /><strong>تعذر تشغيل مصدر الفيديو</strong><p>تحقق من صلاحية الرابط المرخص أو جرّب لاحقاً.</p><button type="button" className="secondary-button" onClick={() => setPlayerError(false)}>إعادة المحاولة</button></div> : <video controls autoPlay preload="metadata" playsInline poster={detail.posterUrl ?? undefined} src={activeEpisode.videoUrl} className="licensed-video" onError={() => setPlayerError(true)} />}</div></div>}
    </div>
  );
}
