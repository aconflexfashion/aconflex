import { useParams } from 'react-router-dom';

const POLICY_CONTENT: Record<string, { title: string; body: string[] }> = {
  shipping: {
    title: 'Shipping Policy',
    body: [
      'Complimentary express courier delivery is provided on all orders exceeding $600.',
      'Orders are prepared in protective garment covers and dispatched within 24 business hours.',
    ],
  },
  returns: {
    title: 'Return & Exchange Policy',
    body: [
      'Unworn garments with original tags and garment bags may be returned or exchanged within 30 days of delivery.',
      'Complimentary size exchanges are arranged via our client concierge.',
    ],
  },
  privacy: {
    title: 'Privacy Policy',
    body: [
      'ACONFLEX respects client confidentiality and processes personal data solely for order fulfillment and requested private previews.',
    ],
  },
  terms: {
    title: 'Terms & Conditions',
    body: [
      'All seasonal editions are subject to atelier availability. Prices are displayed in USD.',
    ],
  },
};

export default function PolicyPage() {
  const { type = 'shipping' } = useParams();
  const policy = POLICY_CONTENT[type] ?? POLICY_CONTENT.shipping!;

  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <p className="text-[11px] tracking-[0.24em] text-bronze uppercase">ACONFLEX</p>
      <h1 className="mt-2 font-serif text-4xl font-normal text-obsidian">{policy.title}</h1>
      <div className="mt-8 space-y-4 text-sm leading-relaxed text-espresso">
        {policy.body.map((paragraph, idx) => (
          <p key={idx}>{paragraph}</p>
        ))}
      </div>
    </div>
  );
}
