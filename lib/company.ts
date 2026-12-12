// Only confirmed values belong here. Leave a field null until it is verified on the licence.
export const company = {
  brandName: 'Chrono Luxe',
  legalName: 'Chrono Lux for Auctions Organizing',
  legalNameAr: 'كرونو لوكس لتنظيم المزادات العلنية وادارتها',
  licenceNumber: '1582747' as string | null,
  commercialRegister: '1374967',
  address: 'Villa/Apartment No. 203, Al Mateena, Dubai, UAE',
  phoneDisplay: '+971 55 968 8837',
  phoneHref: 'tel:+971559688837',
  email: 'chrono.luxedxb@gmail.com',
  /** Assumes WhatsApp runs on the main phone number; change if it differs. */
  whatsappNumber: '971559688837',
  mapHref: 'https://www.google.com/maps/search/?api=1&query=Al%20Mateena%2C%20Dubai%2C%20UAE',
}

export function whatsappHref(text?: string) {
  const base = `https://wa.me/${company.whatsappNumber}`
  return text ? `${base}?text=${encodeURIComponent(text)}` : base
}
