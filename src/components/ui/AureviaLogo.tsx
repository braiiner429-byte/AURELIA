import { AureviaBrand } from '@/components/brand';

interface AureviaLogoProps {
  variant?: 'dark' | 'light';
  size?: 'sm' | 'md' | 'lg';
}

/**
 * Wrapper retrocompatible sobre AureviaBrand (compacto oficial con ambas A simétricas).
 */
export function AureviaLogo({ variant = 'dark', size = 'md' }: AureviaLogoProps) {
  const tone = variant === 'light' ? 'light' : 'emerald';
  const brandSize = size === 'sm' ? 'sm' : size === 'lg' ? 'lg' : 'md';

  return <AureviaBrand variant="compact" tone={tone} size={brandSize} />;
}
