import { AmbientControls } from './CreativeStudioPanels';
import { useState } from 'react';
import { DEMO_EVENTS } from '@/features/demo/demoEventsData';
import { UniversalInvitationRenderer } from '@/features/templates/components/UniversalInvitationRenderer';
import type { InvitationConfig } from '@/types/template.types';
import { SignaturePaletteControls, SignaturePhotoFocus, SignatureSceneControls } from './SignatureSceneControls';

export function LocalInvitationDesign({ config, onChange, playEnabled }: {
  config: InvitationConfig; onChange: (next: InvitationConfig) => void; playEnabled: boolean;
}) {
  const [opening, setOpening] = useState(0);
  const [device, setDevice] = useState<'mobile' | 'tablet' | 'desktop'>('mobile');
  const [intro, setIntro] = useState(false);
  const demo = Object.values(DEMO_EVENTS).find((event) =>
    event.config.templateCategory === config.templateCategory ||
    (config.templateCategory === undefined && event.config.eventType === config.eventType),
  );
  const photos = demo ? [...new Set([demo.coverPhotoUrl, ...demo.config.galleryPhotos.map((photo) => photo.storagePath)])] : [];
  return <div className="grid items-start gap-5 md:grid-cols-2">
    <div className="min-w-0 space-y-5">
      <AmbientControls config={config} onChange={onChange}/>
      <SignaturePaletteControls config={config} onChange={onChange} />
      {photos.length > 0 && <fieldset>
        <legend className="mb-2 text-sm font-semibold">Fotografías de demostración de la categoría</legend>
        <div className="grid grid-cols-3 gap-2">
          {photos.map((photo, index) => <button key={photo} type="button" aria-label={`Usar foto ${index + 1} como portada`}
            aria-pressed={config.heroPhotoPath === photo} className="overflow-hidden rounded-lg border border-champagne/40 aria-pressed:ring-2 aria-pressed:ring-emeraldDeep"
            onClick={() => onChange({ ...config, heroPhotoPath: photo })}>
            <img src={photo} className="aspect-[4/3] w-full object-cover" alt="" loading="lazy" />
          </button>)}
        </div>
      </fieldset>}
      <SignaturePhotoFocus config={config} onChange={onChange} />
      <SignatureSceneControls config={config} onChange={onChange} onReplay={() => { setOpening((count) => count + 1); setIntro(true); }} />
    </div>
    <section aria-label="Vista previa de la invitación" className="md:sticky md:top-[180px] xl:top-28 min-w-0 rounded-2xl border border-champagne/45 bg-[#FAF5EC] p-3">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-serif text-xl font-semibold">Vista previa</h3>
        <div className="flex gap-1">
          {([['mobile','Móvil'], ['tablet','Tablet'], ['desktop','Escritorio']] as const).map(([id, label]) => <button
            key={id} type="button" onClick={() => setDevice(id)} aria-pressed={device === id}
            className="rounded-full border border-champagne/50 px-2 py-1 text-xs aria-pressed:bg-emeraldDeep aria-pressed:text-white">{label}</button>)}
        </div>
      </div>
      <div data-invitation-preview-scroll className={`mx-auto max-h-[64vh] overflow-y-auto rounded-[22px] border-2 border-[#594637] ${device === 'mobile' ? 'max-w-[375px]' : device === 'tablet' ? 'max-w-[540px]' : 'w-full'}`}>
        <UniversalInvitationRenderer config={config} signedUrls={{}} isDraftPreview
          viewportMode={device === 'mobile' ? 'mobile' : 'desktop'} playVisibilitySource="draft" playEnabledOverride={playEnabled}
          forceShowIntro={intro} onIntroDismissed={() => setIntro(false)} openingReplay={opening} />
      </div>
    </section>
  </div>;
}
