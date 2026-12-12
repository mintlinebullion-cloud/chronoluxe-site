import { approvedTestimonials } from '@/lib/trust'

/** Hidden until a testimonial with a recorded written permission is added to lib/trust.ts. */
export function Testimonials() {
  const items = approvedTestimonials()
  if (items.length === 0) return null

  return (
    <section aria-labelledby="testimonials-title" className="border-t border-border">
      <div className="site-container flex flex-col gap-10 py-16 sm:py-20">
        <h2 id="testimonials-title" className="reveal font-serif text-3xl text-foreground sm:text-4xl">From our clients</h2>
        <ul className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <li key={item.permissionReference} className="reveal">
              <figure className="flex h-full flex-col gap-4 border-t border-border pt-6">
                <blockquote className="text-pretty font-serif text-xl leading-snug text-foreground">{`\u201C${item.quote}\u201D`}</blockquote>
                <figcaption className="text-sm text-muted-foreground">{item.attribution}</figcaption>
              </figure>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
