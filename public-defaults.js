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
    about: true,
    quality: true,
  },
  integrations: {
    meta: { enabled: false, pixelId: '' },
    tiktok: { enabled: false, pixelId: '' },
  },
};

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
];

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
