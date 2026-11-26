import { useEffect, useMemo, useState } from "react";
import { BookOpen, Check, ChevronLeft, LayoutDashboard, LogIn, Pencil, Plus, Save, ShieldAlert, Trash2, X } from "lucide-react";
import { Link } from "wouter";
import { startLogin } from "@/const";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";

type FormState = {
  slug: string;
  title: string;
  originalTitle: string;
  synopsis: string;
  posterUrl: string;
  bannerUrl: string;
  genres: string;
  releaseYear: string;
  status: "ongoing" | "completed" | "upcoming";
};

const emptyForm: FormState = { slug: "", title: "", originalTitle: "", synopsis: "", posterUrl: "", bannerUrl: "", genres: "", releaseYear: "", status: "ongoing" };

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="admin-field"><span>{label}</span>{children}</label>;
}

export default function Admin() {
  const { user, isAuthenticated, loading: authLoading, logout } = useAuth();
  const utils = trpc.useUtils();
  const catalog = trpc.catalog.list.useQuery({ limit: 100 }, { enabled: Boolean(user?.role === "admin") });
  const [form, setForm] = useState<FormState>(emptyForm);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const createMutation = trpc.admin.createAnime.useMutation({ onSuccess: () => { void utils.catalog.list.invalidate(); setForm(emptyForm); setNotice("تمت إضافة الأنمي إلى الكتالوج"); } });
  const updateMutation = trpc.admin.updateAnime.useMutation({ onSuccess: () => { void utils.catalog.list.invalidate(); setForm(emptyForm); setEditingId(null); setNotice("تم حفظ تعديلات الأنمي"); } });
  const deleteMutation = trpc.admin.deleteAnime.useMutation({ onSuccess: () => { void utils.catalog.list.invalidate(); setNotice("تم حذف الأنمي"); } });
  const saving = createMutation.isPending || updateMutation.isPending || deleteMutation.isPending;

  useEffect(() => {
    const mutationError = createMutation.error ?? updateMutation.error ?? deleteMutation.error;
    if (mutationError) setError(mutationError.message || "تعذر تنفيذ العملية");
  }, [createMutation.error, updateMutation.error, deleteMutation.error]);

  const stats = useMemo(() => {
    const items = catalog.data ?? [];
    return { total: items.length, ongoing: items.filter(item => item.status === "ongoing").length, completed: items.filter(item => item.status === "completed").length };
  }, [catalog.data]);

  const updateField = (key: keyof FormState, value: string) => setForm(current => ({ ...current, [key]: value }));
  const beginEdit = (item: NonNullable<typeof catalog.data>[number]) => {
    setEditingId(item.id);
    setForm({ slug: item.slug, title: item.title, originalTitle: item.originalTitle ?? "", synopsis: item.synopsis ?? "", posterUrl: item.posterUrl ?? "", bannerUrl: item.bannerUrl ?? "", genres: item.genres ?? "", releaseYear: item.releaseYear ? String(item.releaseYear) : "", status: item.status });
    setNotice(""); setError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const resetForm = () => { setForm(emptyForm); setEditingId(null); setNotice(""); setError(""); };
  const submit = (event: React.FormEvent) => {
    event.preventDefault(); setNotice(""); setError("");
    if (!form.title.trim() || !form.slug.trim()) { setError("العنوان والـ slug حقول مطلوبة"); return; }
    const data = { slug: form.slug.trim(), title: form.title.trim(), originalTitle: form.originalTitle.trim() || undefined, synopsis: form.synopsis.trim() || undefined, posterUrl: form.posterUrl.trim() || undefined, bannerUrl: form.bannerUrl.trim() || undefined, genres: form.genres.trim() || undefined, releaseYear: form.releaseYear ? Number(form.releaseYear) : undefined, status: form.status };
    if (editingId) updateMutation.mutate({ id: editingId, data }); else createMutation.mutate(data);
  };
  const remove = (id: number, title: string) => { if (window.confirm(`هل تريد حذف «${title}»؟ سيتم حذف المواسم والحلقات المرتبطة به.`)) deleteMutation.mutate({ id }); };

  if (authLoading) return <div className="admin-state"><div className="details-loader" /><p>جارٍ التحقق من الجلسة...</p></div>;
  if (!isAuthenticated) return <div className="admin-state" dir="rtl"><LogIn size={32} className="details-state-icon" /><h1>تسجيل الدخول مطلوب</h1><p>لوحة الإدارة متاحة للحسابات المصرح لها فقط.</p><button type="button" className="primary-button" onClick={() => startLogin()}><LogIn size={16} /> تسجيل الدخول</button><Link href="/" className="details-back-link">العودة للرئيسية</Link></div>;
  if (user?.role !== "admin") return <div className="admin-state" dir="rtl"><ShieldAlert size={32} className="details-state-icon" /><h1>لا تملك صلاحية الإدارة</h1><p>حسابك مسجل، لكن الوصول إلى لوحة الإدارة يتطلب دور admin.</p><Link href="/" className="primary-button"><ChevronLeft size={16} /> العودة للرئيسية</Link></div>;

  return <div className="admin-page" dir="rtl">
    <header className="admin-header"><div className="admin-header-inner"><Link href="/" className="details-brand"><span className="brand-mark"><span /><span /><span /></span><span className="brand-word">ANIME <b>WORLD</b></span></Link><div className="admin-header-title"><LayoutDashboard size={17} /> لوحة الإدارة</div><button className="admin-logout" type="button" onClick={() => void logout()}>تسجيل الخروج</button></div></header>
    <main className="admin-main shell">
      <div className="admin-intro"><div><span className="section-eyebrow">إدارة المحتوى</span><h1>مرحباً بك في لوحة التحكم</h1><p>أضف الأعمال المرخصة وأدر مواسمها وحلقاتها من مصدر واحد.</p></div><BookOpen size={38} className="admin-intro-icon" /></div>
      <section className="admin-stats"><div><span>إجمالي الأعمال</span><strong>{stats.total}</strong></div><div><span>مستمرة</span><strong>{stats.ongoing}</strong></div><div><span>مكتملة</span><strong>{stats.completed}</strong></div></section>
      <section className="admin-card admin-form-card"><div className="admin-card-heading"><div><span className="section-eyebrow">{editingId ? "تعديل سجل" : "سجل جديد"}</span><h2>{editingId ? "تعديل بيانات الأنمي" : "إضافة أنمي إلى الكتالوج"}</h2></div>{editingId && <button className="admin-icon-action" type="button" onClick={resetForm} aria-label="إلغاء التعديل"><X size={17} /></button>}</div>
        <form className="admin-form" onSubmit={submit}><div className="admin-form-grid"><Field label="العنوان *"><input value={form.title} onChange={event => updateField("title", event.target.value)} placeholder="العنوان المعروض" /></Field><Field label="Slug *"><input dir="ltr" value={form.slug} onChange={event => updateField("slug", event.target.value)} placeholder="anime-slug" /></Field><Field label="العنوان الأصلي"><input dir="ltr" value={form.originalTitle} onChange={event => updateField("originalTitle", event.target.value)} placeholder="Original title" /></Field><Field label="سنة الإصدار"><input type="number" min="1900" max="2200" value={form.releaseYear} onChange={event => updateField("releaseYear", event.target.value)} placeholder="2026" /></Field><Field label="الحالة"><select value={form.status} onChange={event => updateField("status", event.target.value as FormState["status"])}><option value="ongoing">مستمر</option><option value="completed">مكتمل</option><option value="upcoming">قادم</option></select></Field><Field label="التصنيفات"><input value={form.genres} onChange={event => updateField("genres", event.target.value)} placeholder="أكشن, دراما" /></Field><Field label="رابط الملصق"><input dir="ltr" type="url" value={form.posterUrl} onChange={event => updateField("posterUrl", event.target.value)} placeholder="https://..." /></Field><Field label="رابط البانر"><input dir="ltr" type="url" value={form.bannerUrl} onChange={event => updateField("bannerUrl", event.target.value)} placeholder="https://..." /></Field></div><Field label="النبذة"><textarea value={form.synopsis} onChange={event => updateField("synopsis", event.target.value)} rows={4} placeholder="نبذة موثقة عن العمل..." /></Field><div className="admin-form-actions"><button className="primary-button" type="submit" disabled={saving}>{editingId ? <><Save size={16} /> حفظ التعديلات</> : <><Plus size={16} /> إضافة إلى الكتالوج</>}</button>{editingId && <button className="secondary-button" type="button" onClick={resetForm}><X size={16} /> إلغاء</button>}</div>{notice && <p className="admin-notice"><Check size={15} /> {notice}</p>}{error && <p className="admin-error">{error}</p>}</form>
      </section>
      <section className="admin-card"><div className="admin-card-heading"><div><span className="section-eyebrow">المحتوى الحالي</span><h2>كتالوج الأنمي</h2></div><span className="details-count">{catalog.isLoading ? "جارٍ التحميل..." : `${stats.total} أعمال`}</span></div>{catalog.data?.length ? <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>العمل</th><th>الحالة</th><th>السنة</th><th>آخر تحديث</th><th>إجراءات</th></tr></thead><tbody>{catalog.data.map(item => <tr key={item.id}><td><div className="admin-title-cell">{item.posterUrl ? <img src={item.posterUrl} alt="" /> : <span className="admin-thumb-placeholder"><BookOpen size={15} /></span>}<span><strong>{item.title}</strong><small dir="ltr">{item.slug}</small></span></div></td><td><span className={`admin-status ${item.status}`}>{item.status === "ongoing" ? "مستمر" : item.status === "completed" ? "مكتمل" : "قادم"}</span></td><td>{item.releaseYear ?? "—"}</td><td>{new Date(item.updatedAt).toLocaleDateString("ar")}</td><td><div className="admin-actions"><button type="button" onClick={() => beginEdit(item)} aria-label={`تعديل ${item.title}`}><Pencil size={15} /></button><button type="button" onClick={() => remove(item.id, item.title)} aria-label={`حذف ${item.title}`}><Trash2 size={15} /></button></div></td></tr>)}</tbody></table></div> : <div className="admin-empty"><BookOpen size={24} /><p>لا توجد أعمال في قاعدة البيانات بعد. استخدم النموذج لإضافة أول سجل.</p></div>}</section>
    </main>
  </div>;
}
