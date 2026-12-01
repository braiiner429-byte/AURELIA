import type { CSSProperties, ReactNode } from 'react';
import { TemplateOrnament } from '@/features/templates/components/TemplateOrnament';
import type { InvitationConfig } from '@/types/template.types';
import './playIndividual.css';

export function PlayInvitationTheme({ config, signedUrls, children, wide = false }: {
  config?: InvitationConfig;
  signedUrls: Record<string, string>;
  children: ReactNode;
  wide?: boolean;
}) {
  const theme = config?.theme;
  const accent = theme?.accentColor ?? '#C5A059';
  const background = theme?.backgroundColor ?? '#FAF7F2';
  const pattern = config?.identity?.backgroundPattern;
  const style: CSSProperties & Record<`--${string}`, string> = {
    '--ev-accent': accent,
    '--play-primary': theme?.primaryColor ?? '#14261F',
    '--play-heading': `'${theme?.fontHeading ?? 'Cormorant Garamond'}', Georgia, serif`,
    backgroundColor: background,
    backgroundImage: pattern === 'radial_glow'
      ? `radial-gradient(ellipse at top, ${accent}30, transparent 65%)`
      : pattern === 'soft_gradient'
        ? `linear-gradient(150deg, ${accent}24, transparent 60%)` : undefined,
    color: theme?.textColor ?? '#1F2421',
    fontFamily: theme ? `'${theme.fontBody}', sans-serif` : undefined,
  };
  const cover = config?.heroPhotoPath ? signedUrls[config.heroPhotoPath] : undefined;
  const logo = config?.logoPath ? signedUrls[config.logoPath] : undefined;

  return (
    <main style={style} className="min-h-screen px-4 pb-12 pt-5 sm:px-8 sm:pt-8">
      <div className={`mx-auto space-y-6 ${wide ? 'max-w-[calc(94vh*16/9)] md:aspect-video' : 'max-w-2xl'}`}>
        <header className="relative overflow-hidden rounded-3xl border p-6 text-center sm:p-10"
          style={{ borderColor: accent, color: '#fff', backgroundColor: theme?.primaryColor ?? '#14261F' }}>
          {cover && <img src={cover} alt="" className="absolute inset-0 h-full w-full object-cover" />}
          <div aria-hidden="true" className="absolute inset-0 bg-black/65" />
          <div className="relative space-y-3">
            {logo ? <img src={logo} alt="" className="mx-auto h-12 w-24 object-contain" />
              : config?.monogram && <p className="text-sm font-semibold tracking-widest">{config.monogram}</p>}
            <h1 className="text-4xl sm:text-5xl" style={{ fontFamily: theme ? `'${theme.fontHeading}', serif` : 'serif' }}>
              Aurevia Play
            </h1>
            {config && <p>{config.title}</p>}
            {config && config.identity?.ornamentStyle !== 'minimal' && <TemplateOrnament templateId={config.templateId} />}
          </div>
        </header>
        {children}
      </div>
    </main>
  );
}
