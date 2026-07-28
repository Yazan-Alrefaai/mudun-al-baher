import type { ImageName } from "./images";

/* ============================================================
   كل نصوص الموقع والقائمة في هذا الملف
   All site copy and the menu live in this one file.
   ar = العربية · en = English
   price: اتركه فارغاً "" لإخفاء السعر / leave "" to hide the price
   ============================================================ */

export type Bi = { ar: string; en: string };

export type Dish = {
  name: Bi;
  desc?: Bi;
  price?: Bi;
  star?: boolean;
};

export type Category = {
  name: Bi;
  note?: Bi;
  items: Dish[];
};

export const RESTAURANT = {
  nameAr: "مدن البحر",
  nameEn: "Mudun Al Baher",
  phones: ["0993315546", "0992444466"],
  /** WhatsApp in international format — 0993315546 → 963993315546 */
  whatsapp: "963993315546",
  whatsappMsg: "مرحباً، أود حجز طاولة في مدن البحر",
  instagram: "https://www.instagram.com/mudun_albaher",
  /**
   * ⚠ A search query, not a pin.
   *
   * The right value is the restaurant's Google Business Profile link — the one
   * that opens *his* listing with the reviews, photos and "Directions" button,
   * rather than a search that may surface a competitor first. Ask him to share
   * it from the Google Maps app (Share → Copy link) and paste it here; the
   * `maps.app.goo.gl/...` form is fine.
   */
  maps: "https://www.google.com/maps/search/?api=1&query=%D9%85%D8%AF%D9%86+%D8%A7%D9%84%D8%A8%D8%AD%D8%B1+%D8%AF%D9%85%D8%B4%D9%82",
  address: {
    ar: "دمشق، جسر فيكتوريا — فوق سينما سيتي",
    en: "Damascus, Victoria Bridge — above Cinema City",
  },
  /* عدّل أوقات العمل الحقيقية هنا / edit your real hours here */
  hours: {
    ar: "يومياً · ١٢:٠٠ ظهراً — ١٢:٠٠ منتصف الليل",
    en: "Daily · 12:00 noon — midnight",
  },
  /**
   * Default hours, 24h Damascus clock. `closeHour` may pass 24 (26 = 2am).
   *
   * ⚠ These are a guess and must be confirmed before the site is shown to
   * anyone as final — see §6 of the handoff.
   */
  openHour: 12,
  closeHour: 24,
};

/**
 * أوقات العمل حسب اليوم / per-day hours.
 *
 * 0 = Sunday. A day set to `null` is a closing day. Every day currently repeats
 * the default because the real week is one of the things the owner still owes
 * us — but the shape is here, so changing Friday is one line rather than a
 * refactor.
 */
export type DayHours = { open: number; close: number } | null;

export const WEEK: DayHours[] = Array.from({ length: 7 }, () => ({
  open: RESTAURANT.openHour,
  close: RESTAURANT.closeHour,
}));

/**
 * رمضان / Ramadan.
 *
 * The month moves ~11 days earlier each year, so this is a plain date window
 * the owner updates once a year rather than a lunar calculation nobody can
 * check. During it the kitchen opens at iftar instead of noon.
 *
 * `from`/`to` are inclusive ISO dates. Set to null to disable.
 */
export const RAMADAN: { from: string; to: string; open: number; close: number } | null = null;

/**
 * The hours in force on a given Damascus date: Ramadan first, then the weekday.
 */
export function hoursOn(isoDate: string, weekday: number): DayHours {
  if (RAMADAN && isoDate >= RAMADAN.from && isoDate <= RAMADAN.to) {
    return { open: RAMADAN.open, close: RAMADAN.close };
  }
  return WEEK[weekday] ?? null;
}

/**
 * Is the kitchen open right now, in Damascus time?
 *
 * Past midnight belongs to the *previous* day's sitting: at 01:00 with a 02:00
 * close, the day that matters is yesterday. Checking today's row instead made
 * the chip read "closed" for the two busiest hours of the night.
 */
export function isOpenNow(now = new Date()): boolean {
  try {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Damascus",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
      weekday: "short",
    }).formatToParts(now);
    const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
    const date = `${get("year")}-${get("month")}-${get("day")}`;
    const hour = Number(get("hour")) % 24;
    const weekday = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(get("weekday"));

    const today = hoursOn(date, weekday);
    if (today && hour >= today.open && (today.close <= 24 ? hour < today.close : true)) return true;

    // the tail of yesterday's sitting, for kitchens that close after midnight
    const yesterday = new Date(now.getTime() - 24 * 3600 * 1000);
    const yParts = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Damascus",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      weekday: "short",
    }).formatToParts(yesterday);
    const yGet = (type: string) => yParts.find((p) => p.type === type)?.value ?? "";
    const yDate = `${yGet("year")}-${yGet("month")}-${yGet("day")}`;
    const yWeekday = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(yGet("weekday"));
    const last = hoursOn(yDate, yWeekday);
    return Boolean(last && last.close > 24 && hour < last.close - 24);
  } catch {
    return true;
  }
}

export const EVENTS = {
  title: { ar: "المناسبات والطاولات الكبيرة", en: "Events & large tables" },
  body: {
    ar: "أعراس صغيرة، عزائم عمل، أو عائلة كاملة حول طاولة واحدة — تواصلوا معنا قبل الموعد ونرتّب كل شيء.",
    en: "Small weddings, business dinners, or a whole family around one table — message us ahead and we will arrange it.",
  },
};

export const waLink = () =>
  `https://wa.me/${RESTAURANT.whatsapp}?text=${encodeURIComponent(RESTAURANT.whatsappMsg)}`;

export const NAV: { id: string; label: Bi }[] = [
  { id: "story", label: { ar: "الحكاية", en: "Story" } },
  { id: "menu", label: { ar: "القائمة", en: "Menu" } },
  { id: "gallery", label: { ar: "المكان", en: "The Room" } },
  { id: "visit", label: { ar: "الحجز", en: "Reserve" } },
];

export const MENU: Category[] = [
  {
    name: { ar: "مقبلات باردة", en: "Cold Mezze" },
    items: [
      {
        name: { ar: "حمص بطحينة", en: "Hummus" },
        desc: { ar: "حمص مخفوق بالطحينة وزيت الزيتون والليمون", en: "Chickpeas whipped with tahini, olive oil and lemon" },
      },
      {
        name: { ar: "متبل باذنجان", en: "Mutabbal" },
        desc: { ar: "باذنجان مشوي على الفحم مع الطحينة واللبن", en: "Charcoal-roasted aubergine, tahini and yoghurt" },
      },
      {
        name: { ar: "تبولة", en: "Tabbouleh" },
        desc: { ar: "بقدونس وبرغل وبندورة وليمون حامض", en: "Parsley, bulgur, tomato and sharp lemon" },
      },
      {
        name: { ar: "فتوش", en: "Fattoush" },
        desc: { ar: "خضار موسمية مع خبز محمّص ودبس الرمان", en: "Seasonal vegetables, toasted bread, pomegranate molasses" },
      },
      {
        name: { ar: "محمرة", en: "Muhammara" },
        desc: { ar: "فليفلة حمراء وجوز وفتّة خبز", en: "Red pepper, walnut and breadcrumb dip" },
      },
      {
        name: { ar: "لبنة بالثوم", en: "Garlic Labneh" },
        desc: { ar: "لبنة مصفّاة بالثوم والنعنع", en: "Strained labneh with garlic and mint" },
      },
      {
        name: { ar: "سلطة أخطبوط", en: "Octopus Salad" },
        desc: { ar: "أخطبوط مسلوق، بصل أحمر، كزبرة وزيت ليمون", en: "Poached octopus, red onion, coriander, lemon oil" },
        star: true,
      },
      {
        name: { ar: "كبة سمك نية", en: "Fish Kibbeh Nayeh" },
        desc: { ar: "على الطريقة اللاذقانية — سمك أبيض وبرغل ناعم وحمضيات", en: "Lattakia style — white fish, fine bulgur, citrus" },
        star: true,
      },
    ],
  },
  {
    name: { ar: "مقبلات ساخنة", en: "Hot Mezze" },
    items: [
      {
        name: { ar: "كاليماري مقلي", en: "Fried Calamari" },
        desc: { ar: "حلقات مقرمشة مع صلصة الطرطور", en: "Crisp rings with tartor sauce" },
        star: true,
      },
      {
        name: { ar: "جمبري بالثوم والليمون", en: "Garlic Shrimp" },
        desc: { ar: "جمبري في زبدة الثوم والكزبرة والليمون", en: "Shrimp in garlic butter, coriander and lemon" },
      },
      {
        name: { ar: "بلح البحر بالليمون", en: "Mussels" },
        desc: { ar: "مطهو مع الثوم والبقدونس والليمون", en: "Steamed with garlic, parsley and lemon" },
      },
      {
        name: { ar: "أخطبوط مشوي", en: "Grilled Octopus" },
        desc: { ar: "على الفحم مع البطاطا والزيت الحار", en: "Over charcoal with potato and chilli oil" },
      },
      {
        name: { ar: "سمبوسك سمك", en: "Fish Sambousek" },
        desc: { ar: "عجينة رقيقة محشوة بالسمك والبهار السبع", en: "Thin pastry filled with spiced fish" },
      },
      {
        name: { ar: "كبة سمك مقلية", en: "Fried Fish Kibbeh" },
        desc: { ar: "أقراص برغل محشوة بالسمك والصنوبر", en: "Bulgur shells filled with fish and pine nuts" },
      },
      {
        name: { ar: "شوربة سمك", en: "Fish Soup" },
        desc: { ar: "مرق سمك غني بالخضار والزعفران", en: "Rich fish broth with vegetables and saffron" },
      },
      {
        name: { ar: "جمبري مقرمش", en: "Crispy Shrimp" },
        desc: { ar: "بطبقة خفيفة مع صلصة الكوكتيل", en: "Lightly battered, cocktail sauce" },
      },
    ],
  },
  {
    name: { ar: "من الشبك", en: "From the Grill" },
    note: {
      ar: "تُوزن الأسماك الكاملة وتُسعّر حسب صيد اليوم — اختر سمكتك من العرض",
      en: "Whole fish is weighed and priced by the day's catch — choose yours from the display",
    },
    items: [
      {
        name: { ar: "سلطان إبراهيم", en: "Sultan Ibrahim" },
        desc: { ar: "مقلي مقرمش، الطريقة الساحلية الكلاسيكية", en: "Crisp-fried red mullet, the classic coastal way" },
        price: { ar: "سعر السوق", en: "Market price" },
        star: true,
      },
      {
        name: { ar: "دنيس مشوي", en: "Grilled Sea Bream" },
        desc: { ar: "على الفحم مع الليمون والزعتر البري", en: "Charcoal-grilled with lemon and wild thyme" },
        price: { ar: "سعر السوق", en: "Market price" },
      },
      {
        name: { ar: "قاروص — سي باس", en: "Sea Bass" },
        desc: { ar: "مشوي كاملاً أو فيليه بزيت الزيتون", en: "Grilled whole or as fillet in olive oil" },
        price: { ar: "سعر السوق", en: "Market price" },
      },
      {
        name: { ar: "هامور", en: "Grouper" },
        desc: { ar: "لحم أبيض متماسك، مشوي أو صيادية", en: "Firm white flesh, grilled or as sayadieh" },
        price: { ar: "سعر السوق", en: "Market price" },
      },
      {
        name: { ar: "صافي", en: "Rabbitfish" },
        desc: { ar: "من الأسماك المفضّلة لدى أهل الساحل", en: "A favourite along the Syrian coast" },
        price: { ar: "سعر السوق", en: "Market price" },
      },
      {
        name: { ar: "جمبري جامبو مشوي", en: "Grilled Jumbo Prawns" },
        desc: { ar: "جمبري كبير على الفحم مع زبدة الثوم", en: "Large prawns over charcoal with garlic butter" },
        price: { ar: "سعر السوق", en: "Market price" },
      },
      {
        name: { ar: "لوبستر", en: "Lobster" },
        desc: { ar: "مشوي بالزبدة — يُفضّل الحجز المسبق", en: "Grilled in butter — advance order recommended" },
        price: { ar: "سعر السوق", en: "Market price" },
        star: true,
      },
      {
        name: { ar: "مشاوي بحرية مشكّلة", en: "Mixed Seafood Grill" },
        desc: { ar: "سمك وجمبري وكاليماري وأخطبوط على صحن واحد", en: "Fish, shrimp, calamari and octopus on one platter" },
      },
    ],
  },
  {
    name: { ar: "أطباق رئيسية", en: "Signature Mains" },
    items: [
      {
        name: { ar: "صيادية", en: "Sayadieh" },
        desc: { ar: "سمك مع أرز بالبصل المكرمل والبهار وصلصة الطحينة", en: "Fish with caramelised onion rice, spices and tahini" },
        star: true,
      },
      {
        name: { ar: "سمكة حرة", en: "Samke Harra" },
        desc: { ar: "على الطريقة الطرابلسية — طحينة، جوز، كزبرة وفليفلة حارة", en: "Tripoli style — tahini, walnut, coriander, hot pepper" },
        star: true,
      },
      {
        name: { ar: "سمك بالفرن على الطريقة الشامية", en: "Damascene Baked Fish" },
        desc: { ar: "مع البطاطا والبندورة والفليفلة وزيت الزيتون", en: "Baked with potato, tomato, pepper and olive oil" },
      },
      {
        name: { ar: "سبيط بالحبر", en: "Squid in Its Ink" },
        desc: { ar: "مطهو ببطء في حبره مع البصل والثوم", en: "Slow-cooked in its own ink with onion and garlic" },
      },
      {
        name: { ar: "باستا بالمأكولات البحرية", en: "Seafood Pasta" },
        desc: { ar: "بصلصة البندورة الخفيفة أو الكريما بالثوم", en: "Light tomato sauce or garlic cream" },
      },
      {
        name: { ar: "سلمون مشوي", en: "Grilled Salmon" },
        desc: { ar: "مع خضار مشوية وصلصة الليمون", en: "With grilled vegetables and lemon sauce" },
      },
    ],
  },
  {
    name: { ar: "إضافات", en: "Sides" },
    items: [
      { name: { ar: "بطاطا مقلية", en: "French Fries" }, desc: { ar: "مقرمشة مع رشة سماق", en: "Crisp, with a dusting of sumac" } },
      { name: { ar: "أرز بالشعيرية", en: "Vermicelli Rice" } },
      { name: { ar: "خضار مشوية", en: "Grilled Vegetables" } },
      { name: { ar: "طرطور وليمون", en: "Tartor & Lemon" }, desc: { ar: "صلصة الطحينة والثوم", en: "Tahini and garlic sauce" } },
      { name: { ar: "خبز صاج ساخن", en: "Hot Saj Bread" } },
      { name: { ar: "سلطة خضراء", en: "Green Salad" } },
    ],
  },
  {
    name: { ar: "حلويات ومشروبات", en: "Desserts & Drinks" },
    items: [
      {
        name: { ar: "مهلبية بالفستق", en: "Mahalabia" },
        desc: { ar: "كريما الحليب بماء الزهر والفستق الحلبي", en: "Milk cream, orange blossom, Aleppo pistachio" },
      },
      { name: { ar: "هريسة", en: "Harissa" }, desc: { ar: "سميد بالسمنة والشيرة", en: "Semolina cake with ghee and syrup" } },
      { name: { ar: "فواكه موسمية", en: "Seasonal Fruit" } },
      {
        name: { ar: "عصائر طازجة", en: "Fresh Juices" },
        desc: { ar: "برتقال، ليمون بالنعنع، فراولة", en: "Orange, mint lemonade, strawberry" },
      },
      { name: { ar: "قهوة عربية / شاي", en: "Arabic Coffee / Tea" } },
      { name: { ar: "مشروبات غازية ومياه", en: "Soft Drinks & Water" } },
    ],
  },
];

export const MARQUEE: Bi[] = [
  { ar: "صيد اليوم", en: "Today's Catch" },
  { ar: "سلطان إبراهيم", en: "Sultan Ibrahim" },
  { ar: "صيادية", en: "Sayadieh" },
  { ar: "كاليماري", en: "Calamari" },
  { ar: "سمكة حرة", en: "Samke Harra" },
  { ar: "لوبستر", en: "Lobster" },
  { ar: "أخطبوط مشوي", en: "Grilled Octopus" },
  { ar: "دنيس", en: "Sea Bream" },
];

/** `name` keys into lib/image-manifest.json — see lib/images.ts. */
export const GALLERY: { name: ImageName; alt: Bi }[] = [
  { name: "interior-hall", alt: { ar: "القاعة الرئيسية", en: "The main hall" } },
  { name: "fresh-catch", alt: { ar: "عرض الصيد الطازج", en: "The fresh catch display" } },
  { name: "dish-calamari", alt: { ar: "كاليماري", en: "Calamari" } },
  { name: "tables-window", alt: { ar: "طاولات على النافذة", en: "Tables by the window" } },
  { name: "terrace", alt: { ar: "إطلالة المطعم", en: "The view" } },
  { name: "entrance", alt: { ar: "مدخل المطعم", en: "The entrance" } },
];

/* ------------------------------------------------------------
   نصوص الوصول — تُقرأ بقارئ الشاشة فقط
   Accessibility strings: screen-reader labels and announcements.
   ------------------------------------------------------------ */
export const A11Y: Record<string, Bi> = {
  skipToContent: { ar: "تخطَّ إلى المحتوى", en: "Skip to content" },
  mainMenu: { ar: "القائمة الرئيسية", en: "Main menu" },
  closeMenu: { ar: "إغلاق القائمة", en: "Close menu" },
  menuCategories: { ar: "أقسام القائمة", en: "Menu categories" },
  gallery: { ar: "معرض الصور", en: "Image gallery" },
  openImage: { ar: "تكبير الصورة", en: "Enlarge image" },
  closeGallery: { ar: "إغلاق المعرض", en: "Close gallery" },
  closeReserve: { ar: "إغلاق نموذج الحجز", en: "Close the booking form" },
};

/* ------------------------------------------------------------
   نموذج الحجز عبر واتساب
   The WhatsApp booking composer.
   ------------------------------------------------------------ */
export const RESERVE: Record<string, Bi> = {
  title: { ar: "احجز طاولتك", en: "Book your table" },
  lede: {
    ar: "اختر الموعد وعدد الأشخاص، وسنفتح واتساب برسالة جاهزة.",
    en: "Pick a time and a party size — we will open WhatsApp with the message ready.",
  },
  date: { ar: "التاريخ", en: "Date" },
  time: { ar: "الوقت", en: "Time" },
  party: { ar: "عدد الأشخاص", en: "Party size" },
  name: { ar: "الاسم (اختياري)", en: "Name (optional)" },
  note: { ar: "ملاحظة (اختياري)", en: "Note (optional)" },
  notePlaceholder: {
    ar: "طاولة قرب النافذة، مناسبة خاصة…",
    en: "Table by the window, special occasion…",
  },
  preview: { ar: "الرسالة التي ستُرسل", en: "The message you will send" },
  submit: { ar: "إرسال عبر واتساب", en: "Send on WhatsApp" },
  or: { ar: "أو اتصل بنا", en: "or call us" },
  /** Shown when every slot for the chosen day is already behind us. */
  closedToday: {
    ar: "انتهت مواعيد اليوم — اختر يوماً آخر.",
    en: "Today's sittings have passed — pick another day.",
  },
  guest: { ar: "شخص", en: "guest" },
  guests: { ar: "أشخاص", en: "guests" },
  guestsPlus: { ar: "أكثر من ١٢", en: "more than 12" },
};

/** صفحة غير موجودة / the 404. */
export const NOT_FOUND: Record<string, Bi> = {
  title: { ar: "هذه الصفحة ليست هنا", en: "This page isn't here" },
  body: {
    ar: "ربما تغيّر الرابط، أو أن الصفحة لم تعد موجودة. المطعم في مكانه — تفضّل بالعودة إلى الصفحة الرئيسية.",
    en: "The link may have changed, or the page is gone. The restaurant is still here — head back to the home page.",
  },
  home: { ar: "العودة إلى الرئيسية", en: "Back to the home page" },
};

/** Announced politely when the visitor switches language. */
export const LANG_ANNOUNCEMENT: Bi = {
  ar: "تم تغيير لغة الصفحة إلى العربية",
  en: "Page language changed to English",
};

/** Per-language <title>. */
export const DOC_TITLE: Bi = {
  ar: "مدن البحر | مطعم أسماك في دمشق",
  en: "Mudun Al Baher | Seafood Restaurant in Damascus",
};
