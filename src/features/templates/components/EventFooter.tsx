import type { InvitationConfig } from '@/types/template.types';
import { GoldenLightSweep } from '@/features/templates/motion/SignatureMotionPrimitives';
import { resolveSignatureMotionProfile } from '@/features/templates/motion/signatureMotionSystem';
import { TemplateOrnament } from './TemplateOrnament';

export function EventFooter({ config }: { config: InvitationConfig }) {
  const profile = resolveSignatureMotionProfile(config);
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
      <p className="mt-5 text-[9px] uppercase tracking-[0.25em] opacity-65">
        Experiencia Digital · AUREVIA
      </p>
    </footer>
  );
}
