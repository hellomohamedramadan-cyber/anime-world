import { Bookmark, LogIn, Play, Sparkles, Star } from "lucide-react";
import { Link } from "wouter";
import { startLogin } from "@/const";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";

export default function MyList() {
  const { isAuthenticated, loading } = useAuth();
  const favorites = trpc.favorites.list.useQuery(undefined, { enabled: isAuthenticated, retry: false });

  if (loading) return <div className="my-list-state" dir="rtl"><div className="details-loader" /><p>جارٍ التحقق من الحساب...</p></div>;
  if (!isAuthenticated) return <div className="my-list-state" dir="rtl"><LogIn size={32} className="details-state-icon" /><span className="section-eyebrow">قائمة شخصية</span><h1>سجّل الدخول لمزامنة قائمتك</h1><p>احفظ أعمالك المفضلة وواصل اكتشافها من أي جهاز عبر حساب Manus.</p><button type="button" className="primary-button" onClick={() => startLogin()}><LogIn size={16} /> تسجيل الدخول</button><Link href="/" className="details-back-link">العودة للرئيسية</Link></div>;

  return <div className="my-list-page" dir="rtl">
    <header className="details-header shell"><Link href="/" className="details-brand"><span className="brand-mark"><span /><span /><span /></span><span className="brand-word">ANIME <b>WORLD</b></span></Link><Link href="/" className="details-back-link">العودة للرئيسية</Link></header>
    <main className="my-list-main shell"><div className="my-list-heading"><div><span className="section-eyebrow">محفوظاتك</span><h1>قائمتي</h1><p>الأعمال التي اخترت الاحتفاظ بها للعودة إليها لاحقاً.</p></div><Bookmark size={38} className="my-list-icon" /></div>{favorites.isLoading ? <div className="my-list-empty"><div className="details-loader" /><p>جارٍ تحميل قائمتك...</p></div> : favorites.data?.length ? <div className="my-list-grid">{favorites.data.map(({ anime }) => <Link href={`/anime/${anime.slug}`} className="my-list-card" key={anime.id}><div className="my-list-image-wrap">{anime.posterUrl ? <img src={anime.posterUrl} alt={anime.title} /> : <div className="my-list-placeholder"><Sparkles size={24} /></div>}<span className="my-list-play"><Play size={15} fill="currentColor" /></span></div><div className="my-list-card-copy"><div><h2>{anime.title}</h2><span>{anime.status === "ongoing" ? "مستمر" : anime.status === "completed" ? "مكتمل" : "قادم"}</span></div><p>{anime.genres || "تصنيف غير محدد"}</p>{anime.releaseYear && <small>{anime.releaseYear}</small>}</div></Link>)}</div> : <div className="my-list-empty"><Bookmark size={28} /><h2>قائمتك فارغة</h2><p>استخدم أيقونة الحفظ على بطاقات الأنمي لإضافة أعمالك المفضلة هنا.</p><Link href="/" className="primary-button">استكشف الكتالوج <Star size={15} /></Link></div>}</main>
  </div>;
}
