# ANIME WORLD

واجهة عربية RTL متجاوبة لمنصة أنمي تجريبية بتصميم داكن فاخر ولمسات برتقالية. المشروع مبني باستخدام React وVite وTailwind CSS، ويحتوي حالياً على صفحة رئيسية تفاعلية مع سلايدر وبحث محلي وأقسام أحدث الأنميات والأكثر مشاهدة ويعرض الآن.

> **حالة المشروع:** واجهة Frontend تجريبية. بيانات الأنمي hardcoded داخل `client/src/pages/Home.tsx`، ولا يوجد بث فيديو أو لوحة إدارة أو API كتالوج فعلي في النسخة الحالية.

## المتطلبات

- Node.js 22 أو أحدث
- pnpm 10.18.0 (محدد في `package.json`)
- متصفح حديث

## التشغيل المحلي

```bash
pnpm install
pnpm dev:static
```

ثم افتح `http://localhost:3000`.

## أوامر مفيدة

```bash
pnpm check          # فحص TypeScript
pnpm build:static   # بناء نسخة الواجهة الثابتة
pnpm build          # بناء الواجهة والخادم
pnpm start          # تشغيل build الإنتاجي
pnpm test           # تشغيل الاختبارات
pnpm db:migrate     # تطبيق migrations عند توفر قاعدة البيانات
pnpm db:push        # توليد وتطبيق تغييرات Drizzle
```

## متغيرات البيئة

انسخ `.env.example` إلى `.env` عند تشغيل ميزات الخادم أو OAuth أو Drizzle. لا ترفع `.env` إلى GitHub؛ ملف `.gitignore` يستبعد ملفات البيئة المحلية.

المتغيرات الحالية تخص بنية Manus/Express/Drizzle الموجودة في القالب:

- `MANUS_PROJECT_ID`
- `MANUS_JWT_SECRET`
- `DATABASE_URL`
- `MANUS_OAUTH_API_URL`
- `OWNER_OPEN_ID`
- `MANUS_API_URL`
- `MANUS_API_KEY`
- `NODE_ENV`
- `PORT`

الواجهة الثابتة الحالية لا تحتاج أسراراً لتشغيل الصفحة الرئيسية.

## بنية المشروع

```text
client/                 واجهة React وملفات الأصول العامة
  src/pages/Home.tsx    الصفحة الرئيسية الحالية
  src/App.tsx           التوجيه
  src/index.css         نظام التصميم والتجاوب
server/                 خادم Express وtRPC وOAuth الموروث من القالب
drizzle/                مخطط ومigrations قاعدة MySQL عبر Drizzle
shared/                 أنواع وثوابت مشتركة
Dockerfile              إعداد بناء وتشغيل Production
vite.config.ts          إعداد Vite وStatic build
```

## ملاحظات المحتوى

الأصول المرئية الحالية أصلية ومخزنة عبر مسارات Manus managed storage. لا يتضمن المشروع فيديوهات أنمي أو مواداً محمية بحقوق النشر. أي ربط لاحق ببيانات أو فيديوهات يجب أن يستخدم مصدراً قانونياً ومصرحاً به.

## GitHub

هذا المستودع مخصص لحفظ كود المشروع. لا تضع كلمات مرور أو مفاتيح API أو ملفات `.env` في المستودع. استخدم Secrets/Environment Variables في بيئة النشر بدلاً من تضمينها في الكود.
