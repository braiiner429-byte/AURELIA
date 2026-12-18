import type { CSSProperties, ReactNode } from 'react';
import { Sparkles } from 'lucide-react';
import { SignatureAmbientField, SignatureMonogramCrest } from '@/features/play-v2/components/SignaturePrimitives';
import { resolvePlayV2Theme } from '@/features/play-v2/themeAdapter';
import { TemplateOrnament } from '@/features/templates/components/TemplateOrnament';
import type { InvitationConfig } from '@/types/template.types';
import './playIndividual.css';

export function PlayInvitationTheme({ config, signedUrls, children, wide = false }: {
  config?: InvitationConfig;
  signedUrls: Record<string, string>;
  children: ReactNode;
  wide?: boolean;
}) {
  const cover = config?.heroPhotoPath ? signedUrls[config.heroPhotoPath] : undefined;
  const logo = config?.logoPath ? signedUrls[config.logoPath] : undefined;
  const resolved = resolvePlayV2Theme(config);
  const pattern = config?.identity?.backgroundPattern;

  const style: CSSProperties & Record<`--${string}`, string> = {
    '--ev-accent': resolved.accentColor,
    '--play-primary': resolved.primaryColor,
    '--play-surface': wide ? resolved.stageSurface : resolved.surfaceColor,
    '--play-elevated': wide ? resolved.stageSurface : resolved.elevatedSurfaceColor,
    '--play-border': wide ? resolved.stageBorder : resolved.hairlineBorder,
    '--play-strong-border': resolved.strongBorder,
    '--play-text': wide ? resolved.stageText : resolved.textColor,
    '--play-muted': wide ? resolved.stageMutedText : resolved.mutedTextColor,
    '--play-btn-text': resolved.primaryButtonTextColor,
    '--play-accent-btn-text': resolved.accentButtonTextColor,
    '--play-shadow': resolved.cardShadow,
    '--play-heading': `'${resolved.fontEditorial}', Georgia, serif`,
    '--play-body': `'${resolved.fontBody}', sans-serif`,
    backgroundColor: wide ? resolved.stageBg : resolved.backgroundColor,
    backgroundImage: wide
      ? `radial-gradient(ellipse at 50% 0%, ${resolved.stageSpotlight}, transparent 68%), linear-gradient(160deg, ${resolved.stageBg}, ${resolved.stageSecondaryBg})`
      : pattern === 'radial_glow'
        ? `radial-gradient(ellipse at top, ${resolved.accentColor}26, transparent 62%)`
        : pattern === 'soft_gradient'
          ? `linear-gradient(155deg, ${resolved.accentColor}1c, transparent 58%)`
          : `radial-gradient(circle at 50% 0%, ${resolved.ambientGlowColor}, transparent 55%)`,
    color: wide ? resolved.stageText : resolved.textColor,
    fontFamily: `'${resolved.fontBody}', sans-serif`,
  };

  if (wide) {
    return (
      <main style={style} className="relative isolate min-h-screen overflow-hidden px-4 py-4 sm:px-8 sm:py-6">
        <SignatureAmbientField accentColor={resolved.accentColor} />
        <div className="relative z-10 mx-auto flex min-h-[calc(100vh-3rem)] max-w-[1440px] flex-col justify-between gap-4">
          {children}
        </div>
      </main>
    );
  }

  return (
    <main style={style} className="relative isolate min-h-screen overflow-x-hidden px-4 pb-16 pt-5 sm:px-8 sm:pt-8">
      <SignatureAmbientField accentColor={resolved.accentColor} />
      <div className="relative z-10 mx-auto max-w-2xl space-y-6">
        <header
          className="relative overflow-hidden rounded-[2rem] border text-center"
          style={{
            borderColor: resolved.stageBorder,
            color: resolved.stageText,
            backgroundColor: resolved.stageBg,
            boxShadow: resolved.cardShadow,
          }}
        >
          {cover && (
            <img
              src={cover}
              alt=""
              className="absolute inset-0 h-full w-full object-cover object-center"
            />
          )}
          <div
            aria-hidden="true"
            className="absolute inset-0"
            style={{
              background: cover
                ? `linear-gradient(180deg, ${resolved.stageBg}aa 0%, ${resolved.stageBg}88 45%, ${resolved.stageBg}f0 100%)`
                : `linear-gradient(155deg, ${resolved.stageBg}, ${resolved.stageSecondaryBg})`,
            }}
          />
          <div className="relative flex flex-col items-center px-6 py-8 sm:px-10 sm:py-11">
            <span
              className="mb-4 inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-[10px] font-semibold uppercase tracking-[0.26em]"
              style={{
                border: `1px solid ${resolved.stageBorder}`,
                backgroundColor: 'rgba(0, 0, 0, 0.22)',
                color: resolved.accentColor,
              }}
            >
              <Sparkles size={12} aria-hidden="true" /> Aurevia Play
            </span>

            {logo ? (
              <img src={logo} alt="" className="mb-3 h-12 w-28 object-contain" />
            ) : (
              <div className="mb-3">
                <SignatureMonogramCrest monogram={resolved.monogram} theme={resolved} size="sm" onStage />
              </div>
            )}

            <p
              className="text-[11px] uppercase tracking-[0.22em]"
              style={{ color: resolved.stageMutedText }}
            >
              {resolved.occasionTag}
            </p>
            <h1
              className="mt-1.5 text-3xl leading-tight sm:text-5xl"
              style={{ fontFamily: `'${resolved.fontEditorial}', Georgia, serif`, color: resolved.stageText }}
            >
              {config?.title || 'Aurevia Play'}
            </h1>
            {config?.honorees && (
              <p className="mt-1.5 text-sm sm:text-base" style={{ color: resolved.stageMutedText }}>
                {config.honorees}
              </p>
            )}
            {config && config.identity?.ornamentStyle !== 'minimal' && (
              <div className="mt-2">
                <TemplateOrnament templateId={config.templateId} />
              </div>
            )}
          </div>
        </header>
        {children}
      </div>
    </main>
  );
}
