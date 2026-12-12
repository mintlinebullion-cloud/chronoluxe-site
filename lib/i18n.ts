export type Locale = 'en' | 'ar'

export const LOCALE_COOKIE = 'cl_lang'

export function isLocale(value: unknown): value is Locale {
  return value === 'en' || value === 'ar'
}

const en = {
  skip: 'Skip to content',
  home: 'Chrono Luxe home',
  mainNav: 'Main navigation',
  mobileNav: 'Mobile navigation',
  nav: {
    '/watches': 'Watches',
    '/handbags': 'Handbags',
    '/accessories': 'Accessories',
    '/auctions': 'Auctions',
    '/about': 'Our house',
  },
  searchLabel: 'Search by brand, model or reference',
  searchPlaceholder: 'Brand, model or reference',
  search: 'Search',
  contact: 'Contact',
  openMenu: 'Open menu',
  closeMenu: 'Close menu',
  switchTo: 'العربية',
  switchLabel: 'View the site in Arabic',
  footer: {
    tagline: 'A Dubai house for timepieces, handbags, accessories and auction enquiries.',
    shop: 'Shop',
    care: 'Customer care',
    contact: 'Contact',
    company: 'Company details',
    rights: 'Chrono Luxe. All rights reserved.',
    payments: 'Auctions organised in Dubai · Delivery within Dubai',
    policies: {
      '/shipping': 'Shipping & delivery',
      '/returns': 'Returns',
      '/refund-policy': 'Refunds',
      '/cancellation': 'Cancellations',
      '/authenticity': 'Authenticity',
      '/faq': 'FAQs',
      '/privacy': 'Privacy',
      '/terms': 'Terms & conditions',
    },
    englishOnly: '',
  },
}

export type Dictionary = typeof en

const ar: Dictionary = {
  skip: 'انتقل إلى المحتوى',
  home: 'الصفحة الرئيسية لكرونو لوكس',
  mainNav: 'التنقل الرئيسي',
  mobileNav: 'قائمة التنقل',
  nav: {
    '/watches': 'الساعات',
    '/handbags': 'الحقائب',
    '/accessories': 'الإكسسوارات',
    '/auctions': 'المزادات',
    '/about': 'عن الدار',
  },
  searchLabel: 'ابحث بالماركة أو الموديل أو الرقم المرجعي',
  searchPlaceholder: 'الماركة أو الموديل أو المرجع',
  search: 'بحث',
  contact: 'تواصل معنا',
  openMenu: 'فتح القائمة',
  closeMenu: 'إغلاق القائمة',
  switchTo: 'English',
  switchLabel: 'عرض الموقع بالإنجليزية',
  footer: {
    tagline: 'دار في دبي للساعات والحقائب والإكسسوارات واستفسارات المزادات.',
    shop: 'تسوّق',
    care: 'خدمة العملاء',
    contact: 'تواصل معنا',
    company: 'بيانات الشركة',
    rights: 'كرونو لوكس. جميع الحقوق محفوظة.',
    payments: 'مزادات تُنظَّم في دبي · التوصيل داخل دبي',
    policies: {
      '/shipping': 'الشحن والتوصيل',
      '/returns': 'الإرجاع',
      '/refund-policy': 'استرداد المبالغ',
      '/cancellation': 'الإلغاء',
      '/authenticity': 'ضمان الأصالة',
      '/faq': 'الأسئلة الشائعة',
      '/privacy': 'الخصوصية',
      '/terms': 'الشروط والأحكام',
    },
    englishOnly: 'صفحات السياسات والشروط متاحة حالياً بالإنجليزية فقط، والنسخة الإنجليزية هي المعتمدة.',
  },
}

export function getDictionary(locale: Locale): Dictionary {
  return locale === 'ar' ? ar : en
}
