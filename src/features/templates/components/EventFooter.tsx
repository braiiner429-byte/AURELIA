import type { InvitationConfig } from '@/types/template.types';
import { AureviaBrand } from '@/components/brand';
import { GoldenLightSweep } from '@/features/templates/motion/SignatureMotionPrimitives';
import { resolveSignatureMotionProfile } from '@/features/templates/motion/signatureMotionSystem';
import { TemplateOrnament } from './TemplateOrnament';

function isHexDark(hex: string | undefined): boolean {
  if (!hex || !hex.startsWith('#') || (hex.length !== 7 && hex.length !== 4)) return false;
  const full =
    hex.length === 4
      ? `#${hex[1]}${hex[1]}${hex[2]}${hex[2]}${hex[3]}${hex[3]}`
      : hex;
  const r = parseInt(full.slice(1, 3), 16);
  const g = parseInt(full.slice(3, 5), 16);
  const b = parseInt(full.slice(5, 7), 16);
  return 0.299 * r + 0.587 * g + 0.114 * b < 135;
}

export function EventFooter({ config }: { config: InvitationConfig }) {
  const profile = resolveSignatureMotionProfile(config);
  const brandTone = isHexDark(config.theme?.backgroundColor) ? 'light' : 'dark';

  return (
    <footer className="px-6 py-8 text-center">
      <TemplateOrnament templateId={config.templateId} />
      {config.monogram && (
        <div className="mt-3 flex justify-center">
          <GoldenLightSweep
            enabled={profile.goldSweepEnabled && config.motion?.goldSweepEnabled !== false}
            className="inline-block rounded-full px-3 py-0.5"
          >
            <p
              className="text-lg font-bold tracking-[0.3em]"
              style={{
                color: 'var(--ev-accent-ink, var(--ev-accent))',
                fontFamily: 'var(--ev-font-heading)',
              }}
            >
              {config.monogram}
            </p>
          </GoldenLightSweep>
        </div>
      )}
      <p className="mt-2 text-xs italic opacity-85">{config.customMessages.footerNote}</p>
      <div className="mt-6 flex justify-center opacity-80">
        <AureviaBrand
          variant="signature"
          tone={brandTone}
          size="xs"
          caption="Experiencia Digital"
        />
      </div>
    </footer>
  );
}
