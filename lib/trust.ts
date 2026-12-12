/**
 * Owner-supplied trust content. Every block stays hidden until it is filled in here.
 * Never add an answer, quote or name that Chrono Luxe has not confirmed in writing.
 */

export const authenticityAnswers = {
  /** Who inspects each piece before it is listed, e.g. a named in-house specialist or an independent service. */
  inspectedBy: null as string | null,
  /** Which documents come with a piece, e.g. original box and papers where available, invoice. */
  documents: null as string | null,
  /** Whether any warranty applies, its length and who provides it. */
  warranty: null as string | null,
}

export type Testimonial = {
  quote: string
  /** As the client agreed to be named, e.g. "A. Rahman, Dubai". */
  attribution: string
  /** Date the written permission was received (YYYY-MM-DD). */
  permissionReceivedOn: string
  /** Where the written permission is kept, e.g. an email subject or file reference. */
  permissionReference: string
}

export const testimonials: Testimonial[] = []

export function approvedTestimonials() {
  return testimonials.filter(
    (item) =>
      item.quote.trim().length > 0 &&
      item.attribution.trim().length > 0 &&
      /^\d{4}-\d{2}-\d{2}$/.test(item.permissionReceivedOn) &&
      item.permissionReference.trim().length > 0,
  )
}
