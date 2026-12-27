import type { Faq } from "@/data/homeFaqs";

/** Questions with every answer in the page itself, so search engines and AI tools can read them all. */
export default function FaqSection({ title, intro, faqs }: { title: string; intro?: string; faqs: Faq[] }) {
  return (
    <section className="section-padding bg-background">
      <div className="container-custom max-w-3xl">
        <div className="text-center mb-8">
          <h2 className="font-heading text-3xl md:text-4xl font-bold text-charcoal mb-3">{title}</h2>
          {intro && <p className="text-gray-dark max-w-2xl mx-auto">{intro}</p>}
        </div>
        <div className="space-y-4">
          {faqs.map((faq, index) => (
            <details key={faq.question} open={index === 0} className="group rounded-xl border border-border bg-neutral-light open:bg-background open:shadow-soft transition-shadow">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-5 [&::-webkit-details-marker]:hidden">
                <h3 className="font-heading font-semibold text-lg text-charcoal">{faq.question}</h3>
                <span aria-hidden="true" className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-purple/10 text-xl leading-none text-purple transition-transform group-open:rotate-45">+</span>
              </summary>
              <p className="px-5 pb-5 text-gray-dark leading-relaxed">{faq.answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
