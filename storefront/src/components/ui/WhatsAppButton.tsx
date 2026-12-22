import { MessageCircle } from 'lucide-react';
import { motion } from 'motion/react';
import { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { siteConfig } from '../../config/site';
import { LUXURY_EASE } from '../motion/MotionPrimitives';

export function WhatsAppButton({ configuredNumber }: { configuredNumber?: string }) {
  const [hovered, setHovered] = useState(false);
  const location = useLocation();
  const isCheckout = location.pathname.startsWith('/checkout');

  const rawNumber = (configuredNumber || siteConfig.whatsappNumber || '').replace(/[^\d]/g, '');
  const href = rawNumber
    ? `https://wa.me/${rawNumber}?text=${encodeURIComponent(siteConfig.whatsappPrefillMessage)}`
    : '/contact';

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: 0.4, ease: LUXURY_EASE }}
      className={`fixed right-5 z-30 flex items-center gap-2.5 ${
        isCheckout ? 'bottom-24 sm:bottom-6' : 'bottom-5'
      }`}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {hovered && (
        <motion.span
          initial={{ opacity: 0, x: 8 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.18 }}
          className="hidden border border-stone bg-white px-3 py-1.5 text-[11px] font-medium text-obsidian shadow-sm sm:inline-block"
        >
          Need help? Chat with us.
        </motion.span>
      )}

      <a
        href={href}
        target={rawNumber ? '_blank' : undefined}
        rel={rawNumber ? 'noopener noreferrer' : undefined}
        aria-label="Need help? Chat with us on WhatsApp"
        className="flex h-12 w-12 items-center justify-center rounded-full bg-[#25D366] text-white shadow-lg transition-transform duration-200 hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-obsidian"
      >
        <MessageCircle className="h-6 w-6 fill-white stroke-[#25D366]" />
      </a>
    </motion.div>
  );
}
