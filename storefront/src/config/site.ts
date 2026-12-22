export const siteConfig = {
  brandName: import.meta.env.VITE_BRAND_NAME || 'ACONFLEX®',
  tagline: "Contemporary Men's & Women's Fashion",
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL || '/api/v1',
  contactEmail: 'aconflexfashionapparel@gmail.com',
  phones: ['+92 316 1065939', '+92 316 3249700'] as const,
  whatsappNumber: import.meta.env.VITE_WHATSAPP_NUMBER || '923161065939',
  whatsappPrefillMessage: 'Hello! I need assistance with your clothing collection.',
  instagramUrl:
    'https://www.instagram.com/aconflex_fashion?utm_source=ig_web_button_share_sheet&jplx=ZDNlZDc0MzIxNw==',
} as const;
