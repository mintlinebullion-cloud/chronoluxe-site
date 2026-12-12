import type { Locale } from '@/lib/i18n'

export type InfoItem = { title: string; text: string }

export type InfoPageCopy = { eyebrow: string; title: string; intro: string; backLabel: string; metaTitle: string; metaDescription: string }

export const FEES_PAYMENT_DEPOSITS =
  "Fees, payment and deposits: the buyer's premium (if any), any deposit, the payment deadline and the accepted payment methods are published in writing for each auction before it starts. No fee is charged for registering interest or for placing a bid."

const FEES_PAYMENT_DEPOSITS_AR_BODY =
  'تُنشر عمولة المشتري (إن وُجدت) وأي تأمين ومهلة الدفع وطرق الدفع المقبولة كتابيًا لكل مزاد قبل بدئه. لا تُفرض أي رسوم على تسجيل الاهتمام أو على تقديم مزايدة.'

const WINNING_BIDDER_PAYMENT_EN =
  'The winning bidder must pay the final price within the payment deadline stated in writing for that event. If payment is not completed in time, we may cancel the sale, keep any deposit required for that event, and refuse registration for future auctions.'

const WINNING_BIDDER_PAYMENT_AR =
  'يجب على المزايد الفائز دفع السعر النهائي خلال مهلة الدفع المحددة كتابيًا لذلك المزاد. وإذا لم يكتمل الدفع في الموعد، يجوز لنا إلغاء البيع، والاحتفاظ بأي تأمين مطلوب لذلك المزاد، ورفض التسجيل في المزادات المستقبلية.'

const howAuctionsWorkEn: InfoItem[] = [
  { title: 'Registration', text: 'Choose an auction date and register your interest through the contact form. We reply in writing with the terms for that date.' },
  {
    title: 'Verification',
    text: 'Before taking part in an auction, each bidder registers and is approved by us. We may ask for proof of identity, such as an Emirates ID or passport, to confirm who you are. We use your details only for the auction and keep them as described in our privacy policy.',
  },
  { title: 'How bidding works', text: 'This website does not take bids. The bidding method for each event is confirmed in writing before it starts.' },
  { title: 'Fees, payment and deposits', text: FEES_PAYMENT_DEPOSITS },
  { title: 'Collection and delivery', text: 'Delivery within Dubai only. Delivery time, cost and handover are confirmed in writing before each auction.' },
  { title: 'If the buyer does not pay', text: WINNING_BIDDER_PAYMENT_EN },
]

const howAuctionsWorkAr: InfoItem[] = [
  { title: 'التسجيل', text: 'اختر موعد المزاد وسجّل اهتمامك عبر نموذج التواصل. نردّ عليك كتابيًا بشروط ذلك الموعد.' },
  {
    title: 'التحقق',
    text: 'قبل المشاركة في أي مزاد، يسجّل كل مزايد ونوافق عليه. وقد نطلب إثبات هوية، مثل الهوية الإماراتية أو جواز السفر، للتأكد من هويتك. نستخدم بياناتك للمزاد فقط ونحتفظ بها وفق سياسة الخصوصية لدينا.',
  },
  { title: 'آلية المزايدة', text: 'لا يستقبل هذا الموقع مزايدات. تُؤكَّد طريقة المزايدة لكل مزاد كتابيًا قبل بدئه.' },
  { title: 'الرسوم والدفع والتأمينات', text: FEES_PAYMENT_DEPOSITS_AR_BODY },
  { title: 'الاستلام والتوصيل', text: 'التوصيل داخل دبي فقط. تُؤكَّد مدة التوصيل وتكلفته وطريقة التسليم كتابيًا قبل كل مزاد.' },
  { title: 'إذا لم يدفع المشتري', text: WINNING_BIDDER_PAYMENT_AR },
]

const auctionFaqEn: InfoItem[] = [
  { title: 'When are the auctions?', text: 'Every Monday and Thursday, 8:00 PM to 10:00 PM Dubai time (Asia/Dubai). The next dates are listed on the auctions page. Registration is by enquiry.' },
  { title: 'What time do they start?', text: 'The start time is confirmed in writing when you register.' },
  { title: 'Can I bid on this website?', text: 'No. This website shows the schedule and lots and takes registrations of interest only. It does not take bids or payments for auctions.' },
  { title: 'How do I register?', text: 'Select "Register interest" next to a date. The contact form opens with that date filled in.' },
  { title: 'Are there fees, deposits or a payment deadline?', text: FEES_PAYMENT_DEPOSITS },
  { title: 'Who runs the auctions?', text: 'Chrono Lux for Auctions Organizing, Al Mateena, Dubai, UAE.' },
]

const auctionFaqAr: InfoItem[] = [
  { title: 'متى تُقام المزادات؟', text: 'كل يوم اثنين وخميس، من 8:00 مساءً إلى 10:00 مساءً بتوقيت دبي (Asia/Dubai). المواعيد القادمة مدرجة في صفحة المزادات. التسجيل يتم عبر الاستفسار.' },
  { title: 'متى تبدأ؟', text: 'يُؤكَّد وقت البدء كتابيًا عند تسجيلك.' },
  { title: 'هل يمكنني المزايدة عبر هذا الموقع؟', text: 'لا. يعرض هذا الموقع الجدول والقطع ويستقبل تسجيلات الاهتمام فقط. ولا يستقبل مزايدات أو مدفوعات للمزادات.' },
  { title: 'كيف أسجّل؟', text: 'اختر «سجّل اهتمامك» بجانب الموعد. يُفتح نموذج التواصل وقد أُدرج فيه ذلك الموعد.' },
  { title: 'هل توجد رسوم أو تأمين أو مهلة للدفع؟', text: `الرسوم والدفع والتأمينات: ${FEES_PAYMENT_DEPOSITS_AR_BODY}` },
  { title: 'من يدير المزادات؟', text: 'Chrono Lux for Auctions Organizing، المطينة، دبي، الإمارات العربية المتحدة.' },
]

const howItWorksCopy: Record<Locale, InfoPageCopy> = {
  en: {
    eyebrow: 'Online auctions',
    title: 'How our auctions work',
    intro: 'The terms for each auction are confirmed in writing before it starts.',
    backLabel: 'Auction dates',
    metaTitle: 'How our auctions work',
    metaDescription: 'Registration, verification, bidding, fees, payment, deposits and delivery for Chrono Luxe online auctions in Dubai.',
  },
  ar: {
    eyebrow: 'المزادات الإلكترونية',
    title: 'كيف تعمل مزاداتنا',
    intro: 'تُؤكَّد شروط كل مزاد كتابيًا قبل بدئه.',
    backLabel: 'مواعيد المزادات',
    metaTitle: 'كيف تعمل مزاداتنا',
    metaDescription: 'التسجيل والتحقق والمزايدة والرسوم والدفع والتأمينات والتوصيل في مزادات Chrono Luxe الإلكترونية في دبي.',
  },
}

const faqCopy: Record<Locale, InfoPageCopy> = {
  en: {
    eyebrow: 'Online auctions',
    title: 'Auction FAQ',
    intro: 'Short answers to common questions.',
    backLabel: 'Auction dates',
    metaTitle: 'Auction FAQ',
    metaDescription: 'Answers about Chrono Luxe online auctions: dates, start times, registration, fees, payment and deposits.',
  },
  ar: {
    eyebrow: 'المزادات الإلكترونية',
    title: 'الأسئلة الشائعة عن المزادات',
    intro: 'إجابات مختصرة عن الأسئلة الشائعة.',
    backLabel: 'مواعيد المزادات',
    metaTitle: 'الأسئلة الشائعة عن المزادات',
    metaDescription: 'إجابات عن مزادات Chrono Luxe الإلكترونية: المواعيد وأوقات البدء والتسجيل والرسوم والدفع والتأمينات.',
  },
}

export function getHowAuctionsWork(locale: Locale) {
  return { copy: howItWorksCopy[locale], items: locale === 'ar' ? howAuctionsWorkAr : howAuctionsWorkEn }
}

export function getAuctionFaq(locale: Locale) {
  return { copy: faqCopy[locale], items: locale === 'ar' ? auctionFaqAr : auctionFaqEn }
}
