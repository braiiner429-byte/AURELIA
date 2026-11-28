/**
 * Configuración dinámica de marca corporativa (Brand Studio).
 * Mantiene independencia absoluta respecto a la identidad personalizada de cada evento.
 */
export interface BrandStudioConfig {
  brandName: string;
  slogan: string;
  colors: {
    ivory: string;
    sand: string;
    champagne: string;
    emerald: string;
    graphite: string;
  };
  typography: {
    heading: string;
    display: string;
    body: string;
  };
  products: {
    invite: string;
    guest: string;
    memories: string;
    play: string;
    live: string;
  };
}

export const DEFAULT_BRAND_CONFIG: BrandStudioConfig = {
  brandName: 'AUREVIA',
  slogan: 'Tu celebración comienza con una invitación y termina con recuerdos inolvidables.',
  colors: {
    ivory: '#FAF8F3',
    sand: '#EDE5D8',
    champagne: '#B99A61',
    emerald: '#193B32',
    graphite: '#202320',
  },
  typography: {
    heading: 'Cormorant Garamond',
    display: 'Cinzel',
    body: 'Manrope',
  },
  products: {
    invite: 'Aurevia Invite',
    guest: 'Aurevia Guest',
    memories: 'Aurevia Memories',
    play: 'Aurevia Play',
    live: 'Aurevia Live',
  },
};

export function getBrandConfig(): BrandStudioConfig {
  return DEFAULT_BRAND_CONFIG;
}

export const AUREVIA_CONTACT = {
  email: 'braiiner429@gmail.com',
  whatsappDisplay: '+57 302 392 9199',
  whatsappNumber: '573023929199',
  whatsappBaseUrl: 'https://wa.me/573023929199',
  mailtoUrl: 'mailto:braiiner429@gmail.com',
} as const;

export function buildAureviaWhatsAppUrl(message: string): string {
  return `${AUREVIA_CONTACT.whatsappBaseUrl}?text=${encodeURIComponent(message)}`;
}
