# مدن البحر — Next.js

موقع صفحة واحدة، عربي أولاً مع تبديل للإنجليزية، بسمكة ذهبية ثلاثية الأبعاد وحركة سينمائية.
Single-page site, Arabic-first with an English toggle, a 3D gold fish and cinematic motion.

**Next.js 16 · React 19 · TypeScript · Tailwind v4 · react-three-fiber (Three.js) · Motion · Lenis**

---

## أسرع طريقة لرؤيته / Fastest way to see it

مجلد `out` جاهز للنشر — لا يحتاج أي تركيب.
The `out` folder is already built — no setup needed.

1. افتح [app.netlify.com/drop](https://app.netlify.com/drop)
2. اسحب مجلد **`out`** إلى الصفحة
3. تحصل على رابط مباشر خلال ثوانٍ

> ملاحظة: لا تفتح `out/index.html` بالنقر المزدوج — الملفات الثابتة تحتاج خادماً. استخدم Netlify أو `npm run dev`.
> Don't double-click `out/index.html` — static assets need a server. Use Netlify or `npm run dev`.

## التطوير محلياً / Local development

يحتاج Node.js 20+ / requires Node.js 20+

```bash
npm install
npm run dev     # http://localhost:3000
npm run build   # يبني مجلد out من جديد / rebuilds the out folder
```

---

## ماذا تعدّل وأين / What to edit, where

| الملف / File | المحتوى / Contents |
|---|---|
| `lib/content.ts` | **كل النصوص**: القائمة، الأسعار، الأرقام، العنوان، أوقات العمل، الصور. عدّل هنا أولاً. **All copy**: menu, prices, phones, address, hours, gallery. |
| `app/globals.css` | الألوان والخطوط (كتلة `@theme`) / colours and fonts (the `@theme` block) |
| `components/three/fish.ts` | شكل السمكة: `PROFILE` يتحكم بجسمها، والزعانف أسفل الملف / the fish shape: `PROFILE` drives the body, fins below |
| `components/three/FishScene.tsx` | الإضاءة، السرعة، تفاعل السمكة مع المؤشر والتمرير / lighting, speed, pointer and scroll reactions |
| `public/images/` | الصور — استبدلها بنفس الأسماء / images — replace using the same filenames |

**لإضافة سعر / adding a price** — في `lib/content.ts`:

```ts
{ name: { ar: "حمص بطحينة", en: "Hummus" },
  price: { ar: "٢٥٠٠٠ ل.س", en: "25,000 SYP" } }
```

## نظام الألوان / The palette

كل الألوان في كتلة `@theme` داخل `app/globals.css`.
All colours live in the `@theme` block in `app/globals.css`.

| الرمز / Token | Hex | الاستخدام / Use |
|---|---|---|
| `ink` → `surface-3` | `#07080B` `#0B0D11` `#11141A` `#171B22` | أسود بارد بأربع طبقات / cool near-black, four layers |
| `brass-500` | `#C9A153` | اللون الأساسي: الأزرار، الأرقام، الخطوط / primary: buttons, numerals, hairlines |
| `brass-300` / `brass-100` | `#E3C78E` `#FBF0D8` | العناوين البارزة واللمعان / highlights and sheen |
| `sea-500` / `sea-300` | `#17505F` `#7BA8B6` | لمسة بحرية باردة، إضاءة خلفية للسمكة / cool sea accent, rim light on the fish |
| `cream` / `muted` / `faint` | `#F2ECE1` `#9D968C` `#6D675F` | ثلاث درجات للنص / three tiers of text |

المنطق: الظلال باردة والإضاءة دافئة — هذا التباين هو ما يجعل النحاس يلمع فعلاً.
The logic: cool shadows, warm light. That contrast is what makes the brass actually read as metal.

**الخطوط / Type** — العربية: `Aref Ruqaa` للعناوين و `IBM Plex Sans Arabic` للنص · English: `Instrument Serif` + `Inter`.

---

**قبل النشر النهائي / before going live**

- ضع أوقات العمل الحقيقية (`RESTAURANT.hours` وكذلك `openHour` / `closeHour` — منهما تُحسب شارة «مفتوح الآن» بتوقيت دمشق)
- أضف نطاقك في `app/layout.tsx` عبر `metadataBase: new URL("https://yourdomain.com")` لتظهر صورة المعاينة عند مشاركة الرابط
- ضع رابط صفحتكم على Google Business بدل رابط البحث الحالي (`RESTAURANT.maps`)

---

## السمكة ثلاثية الأبعاد / About the 3D fish

مبنية بالكود بالكامل — لا يوجد ملف موديل ثلاثي الأبعاد، ولا خريطة إضاءة تُحمَّل من الإنترنت:

- الجسم كرة مُشكّلة عبر منحنى `PROFILE`، والزعانف تنمو من خط الجسم نفسه
- السباحة موجة جيبية داخل vertex shader (تكبر باتجاه الذيل)
- البيئة المنعكسة على الذهب مرسومة على canvas: فوانيس دافئة ونافذة باردة
- على الجوال تُخفَّض التفاصيل تلقائياً، وتتوقف الحركة تماماً مع `prefers-reduced-motion`

Built entirely in code — no model files, no HDRI downloads. Quality drops automatically on
phones and all motion stops for visitors who prefer reduced motion.

`fish-preview.png` هو عرض تقريبي للشكل / an offline preview of the geometry.

---

## هيكل المشروع / Structure

```
app/            layout, page, globals.css (design tokens)
components/     Header, Hero, Marquee, Story, Signature, MenuSection,
                Gallery, Visit, Footer, Preloader, Cursor, SmoothScroll
components/three/  fish.ts (geometry + swim shader), FishScene.tsx (canvas)
components/ui/  Reveal.tsx (reveals, word masks, section heads, clip images,
                magnetic buttons, scroll progress) · OpenNow.tsx
lib/            content.ts (all copy + menu), i18n.tsx (ar/en),
                stage.ts (opening-sequence signal), lenis.ts
public/images/  photos + transparent logo
out/            static build, ready to deploy
```

## تفاصيل الحركة / Motion notes

- الافتتاحية مرتبطة بإشارة واحدة (`lib/stage.ts`): يرتفع الستار → تصعد الكلمات → تسبح السمكة داخل الكادر. لا تأخيرات مُخمَّنة.
- شريط تقدّم نحاسي أعلى الصفحة، ومؤشر مخصص يتضخم فوق كل رابط.
- كل قسم يحمل رقمه (01–05)، وصفوف القائمة فيها نقاط ربط كقوائم المطاعم الفاخرة.
- الحركة كلها تتوقف تماماً إذا فعّل الزائر `prefers-reduced-motion`.

The opening is driven by one signal so the curtain, the words and the fish stay
in step. Everything stops for `prefers-reduced-motion`.

---

## الترخيص / Licence

الشيفرة مرخّصة تحت MIT — انظر [LICENSE](LICENSE).
Source code is MIT-licensed — see [LICENSE](LICENSE).

الرخصة تغطي الشيفرة فقط. اسم «مدن البحر» وشعاره والصور والنصوص في `lib/content.ts`
ملك المطعم وليست مشمولة بالرخصة.
The licence covers the code only. The «مدن البحر» name, logo, photography and the
copy in `lib/content.ts` belong to the restaurant and are not licensed for reuse.
