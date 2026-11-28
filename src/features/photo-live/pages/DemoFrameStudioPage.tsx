import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Sparkles } from 'lucide-react';
import { DEMO_EVENTS } from '@/features/demo/demoEventsData';
import { PhotoFrameEditor } from '@/features/photo-live/components/PhotoFrameEditor';
import type { InvitationConfig } from '@/types/template.types';

/**
 * Vista previa local de Creative Studio · Marcos fotográficos para Los XV de Isabella.
 */
export function DemoFrameStudioPage() {
  const baseEvent = DEMO_EVENTS['xv-isabella'];
  const [config, setConfig] = useState<InvitationConfig>(baseEvent.config);
  const [signedUrls, setSignedUrls] = useState<Record<string, string>>({});

  return (
    <div className="min-h-screen bg-[#FAF8F3] text-[#202320]">
      <header className="border-b border-[#EDE5D8] bg-white/95 px-5 py-3.5">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              to="/xv"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#EDE5D8] px-3.5 py-1.5 text-xs font-semibold text-[#193B32] hover:bg-[#FAF8F3]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Volver a Los XV de Isabella
            </Link>
            <div>
              <p className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.2em] text-[#826735]">
                <Sparkles className="h-3 w-3" /> Creative Studio · Vista Local
              </p>
              <h1 className="font-serif text-lg font-bold text-[#193B32]">
                Marcos fotográficos — {config.honorees}
              </h1>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-5 py-8">
        <div className="rounded-3xl border border-[#EDE5D8] bg-white p-5 shadow-sm sm:p-7">
          <PhotoFrameEditor
            eventId="demo-xv-isabella"
            config={config}
            signedUrls={signedUrls}
            onChange={setConfig}
            onSignedUrlAdded={(path, url) =>
              setSignedUrls((prev) => ({ ...prev, [path]: url }))
            }
          />
        </div>
      </main>
    </div>
  );
}
