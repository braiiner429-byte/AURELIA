import { AureviaBrand } from '@/components/brand';

interface AureviaEmblemAnimatedProps {
  tone?: 'dark' | 'light';
  size?: 'nav' | 'veil' | 'monument';
  animateEntry?: boolean;
  interactiveGoldHover?: boolean;
}

/**
 * Adaptador centralizado hacia la identidad oficial aprobada (AureviaBrand).
 * Reemplaza por completo el antiguo emblema circular + "A" geométrica.
 */
export function AureviaEmblemAnimated({
  tone = 'dark',
  size = 'nav',
  animateEntry = false,
  interactiveGoldHover = false,
}: AureviaEmblemAnimatedProps) {
  const resolvedTone = tone === 'light' ? 'light' : 'dark';

  if (size === 'nav') {
    return (
      <span
        className={`inline-flex items-center select-none ${
          interactiveGoldHover ? 'aurevia-nav-logo-wrap' : 'transition-opacity duration-300 hover:opacity-90'
        }`}
      >
        <AureviaBrand
          variant="compact"
          tone={resolvedTone}
          size="sm"
          interactiveGoldHover={interactiveGoldHover}
        />
      </span>
    );
  }

  if (size === 'veil') {
    return (
      <AureviaBrand
        variant={animateEntry ? 'animated' : 'static'}
        tone={resolvedTone}
        size="lg"
        autoplay={animateEntry}
      />
    );
  }

  // monument: monograma oficial (A simétrica + rombo dorado #B99A61)
  return <AureviaBrand variant="monogram" tone={resolvedTone} size="md" />;
}
