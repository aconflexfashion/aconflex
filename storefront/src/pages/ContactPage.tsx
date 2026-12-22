import { Check, Clock, Instagram, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { PageTransition, RevealSection } from '../components/motion/MotionPrimitives';
import { SeoHead } from '../components/seo/SeoHead';
import { LuxuryButton } from '../components/ui/LuxuryButton';
import { siteConfig } from '../config/site';
import { storeApi } from '../services/storeApi';

export default function ContactPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) return;
    await storeApi.submitContact({
      name: name.trim(),
      email: email.trim(),
      message: message.trim(),
    });
    setSent(true);
    setName('');
    setEmail('');
    setMessage('');
  };

  return (
    <PageTransition>
      <SeoHead
        title="Contact ACONFLEX — Client Concierge & Support"
        description="Contact Aconflex Fashion & Apparel for styling guidance, orders, and nationwide Pakistan delivery support. Email aconflexfashionapparel@gmail.com or call +92 316 1065939."
        keywords="Contact ACONFLEX, Aconflex Fashion & Apparel phone, aconflexfashionapparel@gmail.com, Pakistan fashion customer support"
        canonicalPath="/contact"
        jsonLd={{
          '@context': 'https://schema.org',
          '@type': 'ContactPage',
          name: 'Contact ACONFLEX Fashion & Apparel',
          mainEntity: {
            '@type': 'Organization',
            name: 'ACONFLEX Fashion & Apparel',
            email: siteConfig.contactEmail,
            telephone: siteConfig.phones[0],
            sameAs: [siteConfig.instagramUrl],
          },
        }}
      />

      {/* Cinematic Midnight Navy Header */}
      <section className="bg-navy py-20 text-white sm:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <p className="text-[11px] font-medium tracking-[0.26em] text-gold uppercase">
            Client Concierge
          </p>
          <h1 className="mt-3 font-display text-4xl font-light tracking-[0.05em] uppercase sm:text-5xl">
            Connect With ACONFLEX®
          </h1>
          <p className="mt-4 max-w-xl text-sm leading-relaxed text-white/80">
            Personal styling guidance, bespoke sizing support, and nationwide Pakistan order
            assistance from our dedicated concierge desk.
          </p>
        </div>
      </section>

      <RevealSection className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid gap-12 lg:grid-cols-12">
          {/* Direct Channels */}
          <div className="space-y-5 lg:col-span-5">
            <div className="border border-stone bg-alabaster p-6 space-y-5">
              <h2 className="font-display text-lg font-normal tracking-[0.08em] text-obsidian uppercase">
                Direct Channels
              </h2>

              <div className="flex items-start gap-3.5 text-xs">
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
                <div>
                  <p className="text-[10px] tracking-[0.16em] text-espresso uppercase">Official Email</p>
                  <a
                    href={`mailto:${siteConfig.contactEmail}`}
                    className="mt-0.5 block font-medium text-obsidian hover:text-navy"
                  >
                    {siteConfig.contactEmail}
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3.5 text-xs">
                <Phone className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
                <div>
                  <p className="text-[10px] tracking-[0.16em] text-espresso uppercase">Phone &amp; WhatsApp</p>
                  {siteConfig.phones.map((num) => (
                    <a
                      key={num}
                      href={`tel:${num.replace(/\s+/g, '')}`}
                      className="mt-0.5 block font-medium text-obsidian hover:text-navy"
                    >
                      {num}
                    </a>
                  ))}
                </div>
              </div>

              <div className="flex items-start gap-3.5 text-xs">
                <Instagram className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
                <div>
                  <p className="text-[10px] tracking-[0.16em] text-espresso uppercase">Instagram</p>
                  <a
                    href={siteConfig.instagramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-0.5 block font-medium text-obsidian hover:text-navy"
                  >
                    @aconflex_fashion
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3.5 text-xs">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
                <div>
                  <p className="text-[10px] tracking-[0.16em] text-espresso uppercase">Concierge Hours</p>
                  <p className="mt-0.5 text-obsidian">Monday – Saturday · 10:00 AM – 9:00 PM PKT</p>
                </div>
              </div>

              <div className="flex items-start gap-3.5 text-xs">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
                <div>
                  <p className="text-[10px] tracking-[0.16em] text-espresso uppercase">Delivery Coverage</p>
                  <p className="mt-0.5 text-obsidian">Nationwide Express Courier · Pakistan</p>
                </div>
              </div>

              <a
                href={`https://wa.me/${siteConfig.whatsappNumber}?text=${encodeURIComponent(
                  siteConfig.whatsappPrefillMessage
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 flex w-full items-center justify-center gap-2 bg-navy px-4 py-3 text-[11px] font-medium tracking-[0.18em] text-white uppercase transition-colors hover:bg-obsidian"
              >
                <MessageCircle className="h-4 w-4 text-gold" />
                Chat on WhatsApp
              </a>
            </div>
          </div>

          {/* Inquiry Form */}
          <form
            onSubmit={(e) => void handleSubmit(e)}
            className="space-y-5 border border-stone bg-white p-7 shadow-xs sm:p-9 lg:col-span-7"
          >
            <div>
              <p className="text-[10px] font-medium tracking-[0.22em] text-gold uppercase">
                Private Message
              </p>
              <h2 className="mt-1 font-display text-2xl font-light text-obsidian uppercase">
                Send an Inquiry
              </h2>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="c-name" className="block text-xs text-espresso uppercase">
                  Full Name
                </label>
                <input
                  id="c-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="mt-1.5 w-full border border-stone bg-alabaster/50 px-3.5 py-2.5 text-sm focus:border-navy focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="c-email" className="block text-xs text-espresso uppercase">
                  Email Address
                </label>
                <input
                  id="c-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1.5 w-full border border-stone bg-alabaster/50 px-3.5 py-2.5 text-sm focus:border-navy focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="c-msg" className="block text-xs text-espresso uppercase">
                Message
              </label>
              <textarea
                id="c-msg"
                rows={5}
                required
                placeholder="Share your styling inquiry, sizing question, or order number..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="mt-1.5 w-full border border-stone bg-alabaster/50 px-3.5 py-2.5 text-sm focus:border-navy focus:bg-white focus:outline-none"
              />
            </div>

            {sent && (
              <p className="flex items-center gap-2 border border-gold/40 bg-alabaster p-3 text-xs text-obsidian">
                <Check className="h-4 w-4 text-navy" />
                Thank you. Your inquiry has been received — our concierge team will respond shortly.
              </p>
            )}

            <LuxuryButton type="submit" className="w-full sm:w-auto">
              Send Message
            </LuxuryButton>
          </form>
        </div>
      </RevealSection>
    </PageTransition>
  );
}
