// Shared constants, defaults, and Firestore error helpers for Sera Gur (সেরা গুড়)

export const DEFAULT_PRODUCTS = [
  {
    id: 'combo-five',
    slug: 'five-varieties-of-date-palm-jaggery',
    name: 'গুড়ের পাঁচ রূপ',
    englishName: 'Five Varieties of Date Palm Jaggery',
    description: 'ফয়েল পাটালি, গোল পাটালি, ঝোলা, দানাদার ও বীজ গুড় — প্রতিটি ৫০০ গ্রাম।',
    variant: '২.৫ কেজি',
    price: 990,
    costPrice: 680,
    compareAtPrice: 1250,
    image: 'assets/WEBP/960.webp',
    available: true,
    sortOrder: 1,
  },
  {
    id: 'foil-patali',
    slug: 'foil-wrapped-patali-jaggery',
    name: 'ফয়েল পাটালি',
    englishName: 'Foil-Wrapped Patali Jaggery',
    description: 'খাঁটি রসের পাটালি — নরম করে কেটে খাওয়ার মতো।',
    variant: '১ কেজি',
    price: 410,
    costPrice: 280,
    compareAtPrice: 650,
    image: 'assets/WEBP/foil-patali-v1.webp',
    available: true,
    sortOrder: 2,
  },
  {
    id: 'round-patali',
    slug: 'round-patali-jaggery',
    name: 'গোল পাটালি',
    englishName: 'Round Patali Jaggery',
    description: 'ঐতিহ্যবাহী গোল পাটালি — পিঠা ও পায়েসে গভীর স্বাদ।',
    variant: '১ কেজি',
    price: 400,
    costPrice: 270,
    compareAtPrice: 650,
    image: 'assets/WEBP/round-patali-v1.webp',
    available: true,
    sortOrder: 3,
  },
  {
    id: 'slab-patali',
    slug: 'date-palm-patali',
    name: 'লম্বা পাটালি',
    englishName: 'Date Palm Patali',
    description: 'লম্বা জমাট পাটালি, কেটে কেটে খাওয়ার মতো।',
    variant: '১ কেজি',
    price: 400,
    costPrice: 270,
    compareAtPrice: null,
    image: 'assets/WEBP/slab-patali-v1.webp',
    available: true,
    sortOrder: 4,
  },
  {
    id: 'liquid-jaggery',
    slug: 'liquid-date-jaggery',
    name: 'ঝোলা গুড়',
    englishName: 'Liquid Date Jaggery',
    description: 'ঘন, চকচকে — চামচ থেকে ধীরে গড়িয়ে পড়ে।',
    variant: '১ কেজি',
    price: 400,
    costPrice: 270,
    compareAtPrice: null,
    image: 'assets/WEBP/bowl-jhola-v1.webp',
    available: true,
    sortOrder: 5,
  },
  {
    id: 'granulated-jaggery',
    slug: 'granulated-jaggery',
    name: 'দানাদার গুড়',
    englishName: 'Granulated Jaggery',
    description: 'ঝুরঝুরে দানা — চা আর পায়েসে সহজে মেশে।',
    variant: '১ কেজি',
    price: 410,
    costPrice: 280,
    compareAtPrice: null,
    image: 'assets/WEBP/danadar-v1.webp',
    available: true,
    sortOrder: 6,
  },
  {
    id: 'seed-jaggery',
    slug: 'chocolate-seed-jaggery',
    name: 'বীজ গুড়',
    englishName: 'Chocolate Seed Jaggery',
    description: 'নরম আর দানা দানা — জিভে দিলেই গলে যায়।',
    variant: '১ কেজি',
    price: 500,
    costPrice: 350,
    compareAtPrice: 750,
    image: 'assets/WEBP/bowl-bij-v1.webp',
    available: true,
    sortOrder: 7,
  },
];

export const DEFAULT_CUSTOMIZATION = {
  theme: {
    preset: 'classic',
    primaryColor: '#702611',
    accentColor: '#a63d24',
    bgColor: '#fbf4e8',
    surfaceColor: '#f8f2e7',
    inkColor: '#3b1a0a',
    mutedColor: '#7a5a44',
    footerBg: '#a63d24',
    ctaBg: '#0f3b4f',
    ctaText: '#ffffff',
    fontFamily: 'Noto Sans Bengali',
    headingFont: 'Noto Serif Bengali',
    buttonRadius: 999,
  },
  banner: {
    bgColor: '#702611',
    textColor: '#ffffff',
    sepColor: '#fde047',
    separator: '✦',
    speedSec: 24,
    fontSize: 13,
    sticky: false,
  },
  hero: {
    logoWidth: 140,
    subtitle: 'চিনি নেই, ভেজাল নেই',
    ctaText: 'এখনই অর্ডার করুন',
    ctaUrl: '#order',
    note: 'ক্যাশ অন ডেলিভারি · সারা দেশে ৳১০০',
    videoUrl: 'assets/MP4/hero-pour-v3.mp4',
    hideVideo: false,
    showBadge: false,
    badgeText: 'শীতের তাজা রস থেকে তৈরি',
  },
  catalog: {
    subtitle: 'চিনি নেই, ভেজাল নেই। পছন্দেরটা কার্টে যোগ করুন।',
    journeyTitle: 'গুড়',
    journeySub: 'রসের পথ',
  },
  about: {
    heading: 'আমাদের কথা',
    body: 'শীতের ভোরে গাছ থেকে নামানো রস, উঠোনের চুলায় ঘণ্টার পর ঘণ্টা জ্বাল। চিনি নেই, ভেজাল নেই। হাট থেকে সরাসরি আপনার রান্নাঘরে।',
    location: 'ঢাকা, বাংলাদেশ',
    recipeBrand: 'সেরা গুড়',
    recipeAddress: 'ঢাকা, বাংলাদেশ · ০১৭৯২-২৫০৭০৯',
    recipeTitle: 'গুড় দিয়ে কী করবেন',
    recipeFooter: 'ধন্যবাদ',
    recipeTotal: 'মোট: ৬ রকম স্বাদ',
  },
  checkout: {
    heading: 'অর্ডার মেমো',
    subtitle: 'সেরা গুড় · ঢাকা',
    serialLabel: 'খাতা নং',
    serialNo: '০১',
    pickTitle: 'গুড় ও পরিমাণ বেছে নিন',
    pickNote: 'একাধিক বেছে নিতে পারেন',
    submitText: 'অর্ডার নিশ্চিত করুন',
    policyTitle: 'ডেলিভারি ও ফেরত নীতি',
    signoffTop: 'বিশ্বাসের সাথে,',
    signoffBrand: 'সেরা গুড়',
    whatsappOrderText: 'আমি খেজুরের গুড় অর্ডার করতে চাই।',
  },
  footer: {
    tagline: 'প্রকৃতির স্বাদ, যত্নের সঙ্গে পৌঁছে দিই আপনার ঘরে।',
    callLabel: 'কল করুন',
    callDisplay: '০১৭৯২-২৫০৭০৯',
    whatsappLabel: 'হোয়াটসঅ্যাপ',
    whatsappSub: 'মেসেজে অর্ডার',
    trustText: 'ক্যাশ অন ডেলিভারি',
    trustSub: 'সারা বাংলাদেশে',
    copyrightText: '© ২০২৬ সেরা গুড় · ঢাকা, বাংলাদেশ, ১২১৬',
    creditName: 'ashik.',
    creditUrl: 'https://wa.me/8801792250709',
    privacyUrl: 'https://wa.me/8801792250709',
    refundUrl: 'https://wa.me/8801792250709',
    termsUrl: 'https://wa.me/8801792250709',
    facebookUrl: '',
    instagramUrl: '',
    youtubeUrl: '',
    showCredit: true,
    showFloatingWa: true,
  },
  stickyBar: {
    label: 'খেজুরের গুড় · ৬ রকম',
    priceText: '৳৪০০ থেকে',
    ctaText: 'অর্ডার করুন',
  },
  seo: {
    title: 'সেরা গুড় | খাঁটি খেজুরের গুড়',
    description: 'ঐতিহ্যবাহী খাঁটি খেজুরের রস থেকে তৈরি প্রাকৃতিক গুড়। চিনি নেই, কোনো কেমিক্যাল নেই। সারা দেশে ক্যাশ অন ডেলিভারি।',
    faviconUrl: '/favicon.ico',
  },
  customCss: '',
};

export const DEFAULT_SETTINGS = {
  maintenance: false,
  deliveryCharge: 100,
  content: {
    bannerText: 'খাঁটি খেজুরের রস থেকে তৈরি পাটালি ও ঝোলা গুড় — সারা দেশে ক্যাশ অন ডেলিভারি!',
    catalogTitle: 'শীতের ছয় গুড়',
    mainLogo: 'uploads/seraguur-removebg-preview_1794826094835.png',
    supportPhone: '01792250709',
  },
  branding: {
    logoUrl: 'uploads/seraguur-removebg-preview_1794826094835.png',
  },
  sections: {
    topBanner: true,
    hero: true,
    kuasha: true,
    journey: true,
    catalog: true,
    about: true,
    quality: true,
    checkout: true,
    footer: true,
    stickyBar: true,
  },
  customization: DEFAULT_CUSTOMIZATION,
  integrations: {
    meta: { enabled: false, pixelId: '' },
    tiktok: { enabled: false, pixelId: '' },
  },
};

export const THEME_PRESETS = [
  {
    id: 'classic',
    name: 'ক্লাসিক গুড় (ডিফল্ট)',
    colors: {
      primaryColor: '#702611',
      accentColor: '#a63d24',
      bgColor: '#fbf4e8',
      surfaceColor: '#f8f2e7',
      inkColor: '#3b1a0a',
      mutedColor: '#7a5a44',
      footerBg: '#a63d24',
      ctaBg: '#0f3b4f',
      ctaText: '#ffffff',
      bannerBg: '#702611',
      bannerText: '#ffffff',
      bannerSep: '#fde047',
    },
  },
  {
    id: 'emerald',
    name: 'রয়েল সবুজ ও সোনালি',
    colors: {
      primaryColor: '#0f4c3a',
      accentColor: '#166534',
      bgColor: '#f6f9f4',
      surfaceColor: '#ffffff',
      inkColor: '#10281e',
      mutedColor: '#4c6659',
      footerBg: '#0f4c3a',
      ctaBg: '#166534',
      ctaText: '#ffffff',
      bannerBg: '#0b382b',
      bannerText: '#fef9c3',
      bannerSep: '#facc15',
    },
  },
  {
    id: 'terracotta',
    name: 'মাটির টেরাকোটা',
    colors: {
      primaryColor: '#8c2d19',
      accentColor: '#c2410c',
      bgColor: '#fdf4ed',
      surfaceColor: '#fffaf5',
      inkColor: '#2d1209',
      mutedColor: '#784838',
      footerBg: '#7c2d12',
      ctaBg: '#c2410c',
      ctaText: '#ffffff',
      bannerBg: '#5c1d0d',
      bannerText: '#ffffff',
      bannerSep: '#fbbf24',
    },
  },
  {
    id: 'saffron',
    name: 'উষ্ণ জাফরান ও মধু',
    colors: {
      primaryColor: '#78350f',
      accentColor: '#b45309',
      bgColor: '#fffbeb',
      surfaceColor: '#ffffff',
      inkColor: '#291704',
      mutedColor: '#785a32',
      footerBg: '#92400e',
      ctaBg: '#b45309',
      ctaText: '#ffffff',
      bannerBg: '#451a03',
      bannerText: '#fef3c7',
      bannerSep: '#f59e0b',
    },
  },
  {
    id: 'espresso',
    name: 'ডার্ক এস্প্রেসো ও গোল্ড',
    colors: {
      primaryColor: '#2b1b12',
      accentColor: '#92400e',
      bgColor: '#f5efe6',
      surfaceColor: '#fffdf8',
      inkColor: '#1f120b',
      mutedColor: '#664e3f',
      footerBg: '#2b1b12',
      ctaBg: '#78350f',
      ctaText: '#fef3c7',
      bannerBg: '#1c1009',
      bannerText: '#fde68a',
      bannerSep: '#f59e0b',
    },
  },
];

export const FONT_CHOICES = [
  'Noto Sans Bengali',
  'Noto Serif Bengali',
  'Tiro Bangla',
  'Anek Bangla',
  'Baloo Da 2',
  'Galada',
];

export const AVAILABLE_VIDEOS = [
  { label: 'গুড় ঢালা (হিরো ডিফল্ট)', path: 'assets/MP4/hero-pour-v3.mp4' },
  { label: 'কুয়াশার ভোরে গাছি', path: 'assets/MP4/gachi-fog-v3.mp4' },
  { label: 'রস জ্বাল দেওয়ার দৃশ্য', path: 'assets/MP4/road-cook-v3.mp4' },
  { label: 'ভোরের পথে রস সংগ্রহ', path: 'assets/MP4/road-walk-v3.mp4' },
];

export const AVAILABLE_IMAGES = [
  { label: 'পাঁচ গুড়ের কম্বো', path: 'assets/WEBP/960.webp' },
  { label: 'ফয়েল পাটালি', path: 'assets/WEBP/foil-patali-v1.webp' },
  { label: 'গোল পাটালি', path: 'assets/WEBP/round-patali-v1.webp' },
  { label: 'লম্বা পাটালি', path: 'assets/WEBP/slab-patali-v1.webp' },
  { label: 'ঝোলা গুড়', path: 'assets/WEBP/bowl-jhola-v1.webp' },
  { label: 'দানাদার গুড়', path: 'assets/WEBP/danadar-v1.webp' },
  { label: 'বীজ গুড়', path: 'assets/WEBP/bowl-bij-v1.webp' },
  { label: 'রস সংগ্রহ', path: 'assets/WEBP/pa-harvest-v1.webp' },
  { label: 'গুড় জ্বাল', path: 'assets/WEBP/pa-cook-v1.webp' },
  { label: 'সেরা গুড় লোগো', path: 'uploads/seraguur-removebg-preview_1794826094835.png' },
];

export function sanitizeHexColor(raw, fallback = '') {
  const s = String(raw ?? '').trim();
  if (/^#[0-9a-fA-F]{3,8}$/.test(s)) return s;
  return fallback;
}

export function sanitizeHref(raw, fallback = '') {
  const s = String(raw ?? '').trim();
  if (!s) return fallback;
  if (
    s.startsWith('https://') ||
    s.startsWith('http://') ||
    s.startsWith('tel:') ||
    s.startsWith('mailto:') ||
    s.startsWith('#') ||
    s.startsWith('/')
  ) {
    return s;
  }
  if (/^[a-zA-Z0-9_./-]+$/.test(s) && !s.includes('..')) {
    return s;
  }
  return fallback;
}

function mergeGroup(defaults, src) {
  const out = {};
  const s = src && typeof src === 'object' ? src : {};
  for (const [k, defVal] of Object.entries(defaults)) {
    const val = s[k];
    if (typeof defVal === 'boolean') {
      out[k] = typeof val === 'boolean' ? val : defVal;
    } else if (typeof defVal === 'number') {
      const n = Number(val);
      out[k] = Number.isFinite(n) ? n : defVal;
    } else {
      out[k] = val !== undefined && val !== null ? String(val) : defVal;
    }
  }
  return out;
}

export function mergeSettings(raw) {
  const s = raw && typeof raw === 'object' ? raw : {};
  const c = s.customization && typeof s.customization === 'object' ? s.customization : {};
  const mainLogo = String(
    s.content?.mainLogo ?? s.branding?.logoUrl ?? DEFAULT_SETTINGS.content.mainLogo
  );
  return {
    maintenance: Boolean(s.maintenance),
    deliveryCharge: Number.isFinite(Number(s.deliveryCharge))
      ? Math.max(0, Math.min(5000, Math.round(Number(s.deliveryCharge))))
      : DEFAULT_SETTINGS.deliveryCharge,
    content: {
      bannerText: s.content?.bannerText !== undefined ? String(s.content.bannerText) : DEFAULT_SETTINGS.content.bannerText,
      catalogTitle: s.content?.catalogTitle !== undefined ? String(s.content.catalogTitle) : DEFAULT_SETTINGS.content.catalogTitle,
      mainLogo,
      supportPhone: s.content?.supportPhone !== undefined ? String(s.content.supportPhone) : DEFAULT_SETTINGS.content.supportPhone,
    },
    branding: {
      logoUrl: String(s.branding?.logoUrl ?? mainLogo),
    },
    sections: mergeGroup(DEFAULT_SETTINGS.sections, s.sections),
    customization: {
      theme: mergeGroup(DEFAULT_CUSTOMIZATION.theme, c.theme),
      banner: mergeGroup(DEFAULT_CUSTOMIZATION.banner, c.banner),
      hero: mergeGroup(DEFAULT_CUSTOMIZATION.hero, c.hero),
      catalog: mergeGroup(DEFAULT_CUSTOMIZATION.catalog, c.catalog),
      about: mergeGroup(DEFAULT_CUSTOMIZATION.about, c.about),
      checkout: mergeGroup(DEFAULT_CUSTOMIZATION.checkout, c.checkout),
      footer: mergeGroup(DEFAULT_CUSTOMIZATION.footer, c.footer),
      stickyBar: mergeGroup(DEFAULT_CUSTOMIZATION.stickyBar, c.stickyBar),
      seo: mergeGroup(DEFAULT_CUSTOMIZATION.seo, c.seo),
      customCss: typeof c.customCss === 'string' ? c.customCss.slice(0, 4000) : '',
    },
    integrations: {
      meta: {
        enabled: Boolean(s.integrations?.meta?.enabled),
        pixelId: String(s.integrations?.meta?.pixelId ?? ''),
      },
      tiktok: {
        enabled: Boolean(s.integrations?.tiktok?.enabled),
        pixelId: String(s.integrations?.tiktok?.pixelId ?? ''),
      },
    },
  };
}

export const ORDER_STATUSES = {
  pending: { label: 'অপেক্ষমান', en: 'Pending', bg: '#FEF3C7', color: '#92400E', dot: '#D97706' },
  confirmed: { label: 'কনফার্মড', en: 'Confirmed', bg: '#DBEAFE', color: '#1E40AF', dot: '#2563EB' },
  shipped: { label: 'পাঠানো হয়েছে', en: 'Shipped', bg: '#EDE9FE', color: '#5B21B6', dot: '#7C3AED' },
  delivered: { label: 'ডেলিভারড', en: 'Delivered', bg: '#DCFCE7', color: '#166534', dot: '#16A34A' },
  cancelled: { label: 'বাতিল', en: 'Cancelled', bg: '#FEE2E2', color: '#991B1B', dot: '#DC2626' },
};

export const OperationType = Object.freeze({
  CREATE: 'create',
  UPDATE: 'update',
  DELETE: 'delete',
  LIST: 'list',
  GET: 'get',
  WRITE: 'write',
});

export const BOOTSTRAP_ADMIN_EMAIL = 'nayanroybd75@gmail.com';

export function handleFirestoreError(error, operationType, path, authInstance) {
  const user = authInstance?.currentUser || null;
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: user?.uid ?? null,
      email: user?.email ?? null,
      emailVerified: user?.emailVerified ?? null,
      isAnonymous: user?.isAnonymous ?? null,
      tenantId: user?.tenantId ?? null,
      providerInfo: (user?.providerData || []).map((provider) => ({
        providerId: provider.providerId,
        email: provider.email,
      })),
    },
    operationType,
    path,
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export function normalizePhone(raw) {
  const ascii = String(raw || '').replace(/[০-৯]/g, (d) => '০১২৩৪৫৬৭৮৯'.indexOf(d).toString());
  return ascii.replace(/[\s\-()]/g, '');
}

export function toBnDigits(value) {
  return String(value ?? '').replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[Number(d)]);
}

export function formatBDT(amount) {
  const num = Number(amount) || 0;
  return `৳${toBnDigits(Math.round(num).toLocaleString('en-US'))}`;
}

export function formatDateBn(value) {
  if (!value) return '—';
  let date = null;
  if (typeof value.toDate === 'function') {
    date = value.toDate();
  } else if (value instanceof Date) {
    date = value;
  } else {
    date = new Date(value);
  }
  if (Number.isNaN(date.getTime())) return '—';
  try {
    return new Intl.DateTimeFormat('bn-BD', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  } catch {
    return date.toLocaleString();
  }
}
