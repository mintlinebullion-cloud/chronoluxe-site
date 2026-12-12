import 'server-only'
import { company } from '@/lib/company'

const TEAL = '#10252c'
const GOLD = '#c5a66f'
const PAPER = '#f4f4f1'
const INK = '#1c2b30'
const MUTED = '#5b6a6f'

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char] as string)
}

type Section = { heading: string; paragraphs: string[] }

function layout(preheader: string, english: Section, arabic: Section) {
  const block = (section: Section, dir: 'ltr' | 'rtl') => {
    const align = dir === 'rtl' ? 'right' : 'left'
    const font =
      dir === 'rtl'
        ? "'IBM Plex Sans Arabic', 'Segoe UI', Tahoma, Arial, sans-serif"
        : "'Helvetica Neue', Helvetica, Arial, sans-serif"
    return `<tr><td dir="${dir}" lang="${dir === 'rtl' ? 'ar' : 'en'}" style="padding:28px 32px;text-align:${align};font-family:${font};color:${INK};">
      <h1 style="margin:0 0 16px;font-family:Georgia,'Times New Roman',serif;font-weight:400;font-size:24px;line-height:1.3;color:${TEAL};">${escapeHtml(section.heading)}</h1>
      ${section.paragraphs.map((p) => `<p style="margin:0 0 12px;font-size:15px;line-height:1.6;">${escapeHtml(p)}</p>`).join('')}
    </td></tr>`
  }

  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(english.heading)}</title></head>
<body style="margin:0;padding:0;background:${PAPER};">
<span style="display:none;max-height:0;overflow:hidden;">${escapeHtml(preheader)}</span>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${PAPER};padding:24px 12px;"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border:1px solid #e2e2dc;">
  <tr><td style="background:${TEAL};padding:22px 32px;">
    <span style="font-family:Georgia,'Times New Roman',serif;font-size:22px;color:#ffffff;">Chrono Luxe</span>
    <span style="display:block;margin-top:4px;font-family:Arial,sans-serif;font-size:11px;letter-spacing:3px;color:${GOLD};">DUBAI &middot; كرونو لوكس</span>
  </td></tr>
  ${block(english, 'ltr')}
  <tr><td style="padding:0 32px;"><div style="border-top:1px solid #e2e2dc;"></div></td></tr>
  ${block(arabic, 'rtl')}
  <tr><td style="background:${PAPER};padding:20px 32px;font-family:Arial,sans-serif;font-size:12px;line-height:1.6;color:${MUTED};">
    ${escapeHtml(company.legalName)} &middot; ${escapeHtml(company.address)}<br>
    <a href="${company.phoneHref}" style="color:${TEAL};">${escapeHtml(company.phoneDisplay)}</a> &middot;
    <a href="mailto:${escapeHtml(company.email)}" style="color:${TEAL};">${escapeHtml(company.email)}</a>
  </td></tr>
</table></td></tr></table></body></html>`
}

function plainText(english: Section, arabic: Section) {
  const part = (s: Section) => [s.heading, '', ...s.paragraphs].join('\n')
  return `${part(english)}\n\n---\n\n${part(arabic)}\n\n${company.legalName}\n${company.phoneDisplay} · ${company.email}`
}

async function sendEmail(to: string, subject: string, english: Section, arabic: Section, preheader: string) {
  const apiKey = process.env.RESEND_API_KEY
  const domain = process.env.RESEND_EMAIL_DOMAIN
  if (!apiKey || !domain) {
    console.error('Email not sent: RESEND_API_KEY or RESEND_EMAIL_DOMAIN is not set')
    return false
  }
  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: `Chrono Luxe <hello@${domain}>`,
        to: [to],
        reply_to: company.email,
        subject,
        html: layout(preheader, english, arabic),
        text: plainText(english, arabic),
      }),
      signal: AbortSignal.timeout(8000),
    })
    if (!response.ok) {
      console.error('Email provider rejected the message', response.status, await response.text().catch(() => ''))
      return false
    }
    return true
  } catch (error) {
    console.error('Email could not be sent', error)
    return false
  }
}

const enquiryLabels = {
  general: { en: 'general enquiry', ar: 'استفسارك العام' },
  listing: { en: 'enquiry about a piece', ar: 'استفسارك عن القطعة' },
  consign: { en: 'consignment request', ar: 'طلب البيع أو الأمانة' },
  auction: { en: 'auction enquiry', ar: 'استفسارك عن المزاد' },
} as const

export function sendEnquiryReceived(params: { to: string; name: string; kind: string }) {
  const label = enquiryLabels[params.kind as keyof typeof enquiryLabels] ?? enquiryLabels.general
  return sendEmail(
    params.to,
    'We received your enquiry · استلمنا استفسارك',
    {
      heading: `Thank you, ${params.name}`,
      paragraphs: [
        `We have received your ${label.en}. A member of our team will reply within one working day.`,
        'If it is urgent, call or message us on WhatsApp using the number below. Please do not send payment details by email.',
      ],
    },
    {
      heading: `شكراً لك، ${params.name}`,
      paragraphs: [
        `استلمنا ${label.ar}. سيرد عليك أحد أعضاء فريقنا خلال يوم عمل واحد.`,
        'إذا كان الأمر عاجلاً، اتصل بنا أو راسلنا عبر واتساب على الرقم أدناه. يرجى عدم إرسال بيانات الدفع عبر البريد الإلكتروني.',
      ],
    },
    'We received your enquiry and will reply within one working day.',
  )
}

export function sendOrderConfirmation(params: { to: string; name: string | null; orderId: number; title: string; amountMinor: number; currency: string }) {
  const amount = new Intl.NumberFormat('en-AE', { style: 'currency', currency: params.currency.toUpperCase() }).format(params.amountMinor / 100)
  const amountAr = new Intl.NumberFormat('ar-AE', { style: 'currency', currency: params.currency.toUpperCase() }).format(params.amountMinor / 100)
  const ref = `CL-${params.orderId}`
  return sendEmail(
    params.to,
    `Order ${ref} confirmed · تم تأكيد الطلب`,
    {
      heading: params.name ? `Thank you, ${params.name}` : 'Thank you for your order',
      paragraphs: [
        `Your payment for ${params.title} has been received. Order reference: ${ref}. Total paid: ${amount}.`,
        'We will contact you to arrange delivery within Dubai. Your piece is reserved for you.',
        'Keep this email for your records. Returns and refunds follow the terms shown on our website at the time of purchase.',
      ],
    },
    {
      heading: params.name ? `شكراً لك، ${params.name}` : 'شكراً لطلبك',
      paragraphs: [
        `استلمنا دفعتك مقابل ${params.title}. رقم الطلب: ${ref}. المبلغ المدفوع: ${amountAr}.`,
        'سنتواصل معك لترتيب توصيل مؤمَّن داخل الإمارات. القطعة محجوزة لك وتمت إزالتها من البيع.',
        'احتفظ بهذه الرسالة لسجلاتك. تخضع المرتجعات والمبالغ المستردة للشروط المنشورة على موقعنا وقت الشراء.',
      ],
    },
    `Order ${ref} confirmed. Total paid: ${amount}.`,
  )
}
