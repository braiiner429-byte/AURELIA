/**
 * LocalStudioWorkspacePage & LocalInvitationPage — Entorno Aislado de Aurevia Studio Local (Fase 12 — Secciones 19, 30, 31)
 * Rutas:
 *  - /local/studio
 *  - /local/studio/:eventId
 *  - /local/invitacion/:eventSlug
 * Permite crear, editar, validar, aprobar y operar el evento ficticio aislado "Valeria & Alejandro" (Romantic Ivory)
 * así como eventos en Modalidad Independiente de Aurevia Play (sin invitación digital) sin tocar Supabase de producción.
 */
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  CheckCircle2,
  ExternalLink,
  FlaskConical,
  Plus,
  QrCode,
  Radio,
  Save,
  Sparkles,
  Tv,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { UniversalInvitationRenderer } from '@/features/templates/components/UniversalInvitationRenderer';
import { LocalInvitationDesign } from '@/features/editor/LocalInvitationDesign';
import { CommercialRehearsalPanel } from '@/features/commercial/components/CommercialRehearsalPanel';
import { RESTRUCTURED_PLANS } from '@/features/commercial/commercialCatalog';
import { usePageSeo } from '@/lib/seo';
import { UNIVERSAL_STYLE_PRESETS, type StylePresetId } from '@/lib/stylePresets';
import { slugify } from '@/lib/utils';
import { useDemoRsvp } from '@/features/demo/demoRsvp';
import { DemoRsvpHost } from '@/features/demo/components/DemoRsvpHost';
import type { GuestInvitationContext } from '@/types/rsvp.types';
import type { InvitationConfig } from '@/types/template.types';
import { AureviaSocialStudioPanel } from '@/features/social/components/AureviaSocialStudioPanel';
import { PlayV2StudioPanel } from '../components/PlayV2StudioPanel';
import {
  createLocalPlayEvent,
  saveLocalManagedEvent,
  useLocalEventBySlugOrId,
  useLocalManagedEvents,
} from '../localEventStore';
import {
  PREPARATION_STATUS_LABELS,
  validatePlayV2Configuration,
} from '../playV2Validator';

export function LocalStudioWorkspacePage() {
  usePageSeo({ title: 'Aurevia Studio · Preparación de Eventos Play V2', noindex: true });
  const { eventId } = useParams<{ eventId: string }>();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const events = useLocalManagedEvents();

  const selectedEvent =
    events.find((e) => e.id === eventId || e.slug === eventId) ?? events[0] ?? null;

  const [draftConfig, setDraftConfig] = useState<InvitationConfig | null>(
    selectedEvent?.config ?? null,
  );
  const [draftEventId, setDraftEventId] = useState(selectedEvent?.id);
  const [isDirty, setIsDirty] = useState(false);
  const [studioTab, setStudioTab] = useState<
    'play_editor' | 'social_editor' | 'event_identity' | 'delivery' | 'design' | 'rehearsal'
  >(searchParams.get('vista') === 'ensayo' ? 'rehearsal' : selectedEvent?.config.playV2?.standaloneMode ? 'play_editor' : 'design');
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  // Modal de creación de evento nuevo (integrado o Aurevia Play Independiente — Sección 19)
  const [createOpen, setCreateOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newHonorees, setNewHonorees] = useState('');
  const [newPreset, setNewPreset] = useState<StylePresetId>('romantic_ivory');
  const [newDate, setNewDate] = useState('2027-12-19');
  const [newStandalone, setNewStandalone] = useState(false);
  const [newCommercial, setNewCommercial] = useState(false);
  const [commercialPlan, setCommercialPlan] = useState<'essential' | 'memories' | 'experience'>('memories');
  const [demoCustomer, setDemoCustomer] = useState('');
  const [demoPartner, setDemoPartner] = useState('');

  useEffect(() => {
    if (selectedEvent) {
      setDraftConfig(selectedEvent.config);
      setDraftEventId(selectedEvent.id);
      setIsDirty(false);
    }
  }, [selectedEvent?.id, selectedEvent?.updatedAtIso]);

  if (!selectedEvent || !draftConfig || draftEventId !== selectedEvent.id) {
    return null;
  }

  const playCfg = draftConfig.playV2;
  const canEditPlay = !selectedEvent.rehearsal || selectedEvent.planCode === 'experience';
  const canEditSocial = !selectedEvent.rehearsal || selectedEvent.planCode !== 'essential';
  const validation = playCfg
    ? validatePlayV2Configuration(playCfg, null, selectedEvent.slug)
    : null;

  const handleSave = (overrideCfg?: InvitationConfig, summary = 'Borrador guardado en Studio') => {
    const targetCfg = overrideCfg ?? draftConfig;
    const saved = saveLocalManagedEvent({
      ...selectedEvent,
      title: targetCfg.honorees || targetCfg.title,
      config: targetCfg,
    });
    setDraftConfig(saved.config);
    setIsDirty(false);
    setSavedNotice(`${summary} (${new Date().toLocaleTimeString('es-CO')})`);
    window.setTimeout(() => setSavedNotice(null), 3500);
  };

  const handleCreateEvent = () => {
    if (!newHonorees.trim() || (newCommercial && !demoCustomer.trim())) return;
    const cleanSlug = newCommercial ? `ensayo-${slugify(newHonorees)}-${Date.now()}` : slugify(newHonorees) || `evento-${Date.now()}`;
    const created = createLocalPlayEvent({
      title: newTitle.trim() || (newStandalone ? 'Celebración Aurevia Play' : 'Nuestra Celebración'),
      honorees: newHonorees.trim(),
      slug: cleanSlug,
      presetId: newPreset,
      standaloneMode: newStandalone,
      eventDateIso: newDate || '2027-12-19',
      commercial: newCommercial ? { plan: commercialPlan, customer: demoCustomer.trim(), partner: demoPartner.trim() } : undefined,
    });
    setCreateOpen(false);
    setStudioTab(created.config.playV2?.standaloneMode ? 'play_editor' : 'design');
    setNewTitle('');
    setNewHonorees('');
    navigate(`/local/studio/${created.id}`);
  };

  const djToken = playCfg?.accessControl?.djToken ?? '';
  const tvToken = playCfg?.accessControl?.tvToken ?? '';
  const clientToken = playCfg?.accessControl?.clientToken ?? '';

  return (
    <div className="min-h-screen bg-[#F5F2EB] text-graphite">
      {/* Barra corporativa superior de Aurevia Studio */}
      <header className="md:sticky md:top-0 z-30 border-b border-champagne/35 bg-[#14261F] px-4 py-3.5 text-ivory shadow-md sm:px-6">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-[0.28em] text-champagne">
                Aurevia Studio · Entorno Local Aislado
              </span>
              <div className="mt-0.5 flex flex-wrap items-center gap-2">
                <select
                  value={selectedEvent.id}
                  onChange={(e) => navigate(`/local/studio/${e.target.value}`)}
                  className="rounded-xl border border-champagne/45 bg-[#193B32] px-3 py-1.5 font-serif text-lg font-semibold text-ivory outline-none"
                >
                  {events.map((ev) => (
                    <option key={ev.id} value={ev.id}>
                      {ev.config.honorees || ev.title} ({ev.config.playV2?.standaloneMode ? 'Play Independiente' : ev.config.stylePresetId || 'Integrado'})
                    </option>
                  ))}
                </select>

                {playCfg?.enabled && validation ? (
                  <span className="rounded-full bg-champagne/20 px-3 py-0.5 text-[10px] font-bold uppercase tracking-wider text-champagne">
                    {PREPARATION_STATUS_LABELS[validation.effectiveStatus].label}
                  </span>
                ) : (
                  <span className="rounded-full bg-white/15 px-3 py-0.5 text-[10px] font-bold uppercase tracking-wider text-ivory/85">
                    Aurevia Play Desactivado
                  </span>
                )}
                {isDirty && (
                  <span className="rounded-full bg-amber-500/25 px-2.5 py-0.5 text-[10px] font-bold text-amber-300">
                    Sin guardar
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="border-white/25 bg-white/10 text-ivory hover:bg-white/20"
              onClick={() => { setNewCommercial(false); setCreateOpen(true); }}
            >
              <Plus className="h-3.5 w-3.5" />
              Nuevo evento / Play Independiente
            </Button>

            <Button
              type="button"
              variant="champagne"
              size="sm"
              onClick={() => handleSave()}
            >
              <Save className="h-3.5 w-3.5" />
              Guardar borrador
            </Button>

            <Link
              to="/admin/commercial"
              className="inline-flex items-center gap-1.5 rounded-full border border-champagne/50 bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-ivory hover:bg-white/20"
            >
              CRM Comercial
              <ExternalLink className="h-3 w-3" />
            </Link>

            <Link
              to={`/mi-celebracion/${selectedEvent.slug}?k=${clientToken}`}
              target="_blank"
              className="inline-flex items-center gap-1.5 rounded-full border border-champagne/50 bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-ivory hover:bg-white/20"
            >
              Portal Cliente
              <ExternalLink className="h-3 w-3" />
            </Link>

            {playCfg?.enabled && (
              <>
                <Link
                  to={`/play/${selectedEvent.slug}/control?dj=${djToken}`}
                  target="_blank"
                  className="inline-flex items-center gap-1.5 rounded-full border border-champagne/50 bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-ivory hover:bg-white/20"
                >
                  <Radio className="h-3 w-3 text-champagne" />
                  Play Control
                </Link>

                <Link
                  to={`/play/${selectedEvent.slug}/tv?tv=${tvToken}`}
                  target="_blank"
                  className="inline-flex items-center gap-1.5 rounded-full border border-champagne/50 bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-ivory hover:bg-white/20"
                >
                  <Tv className="h-3 w-3 text-champagne" />
                  Play TV
                </Link>
              </>
            )}

            {import.meta.env.DEV && (
              <Link
                to="/demo/play/lab"
                className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/50 bg-emerald-500/20 px-3.5 py-1.5 text-xs font-bold text-emerald-200 hover:bg-emerald-500/30"
              >
                <FlaskConical className="h-3.5 w-3.5" />
                Laboratorio Play
              </Link>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {savedNotice && (
          <div className="mb-4 flex items-center gap-2 rounded-2xl border border-emerald-300 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-900">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            {savedNotice}
          </div>
        )}

        {/* Navegación principal compacta de Studio sin saturar */}
        <div className="mb-5 flex flex-wrap gap-2">
          {!draftConfig.playV2?.standaloneMode && (
            <button type="button" aria-pressed={studioTab === 'design'} onClick={() => setStudioTab('design')}
              className="rounded-full border border-champagne/40 bg-white px-4 py-2 text-xs font-bold aria-pressed:bg-emeraldDeep aria-pressed:text-white">Diseño y movimiento</button>
          )}
          <button type="button" aria-pressed={studioTab === 'rehearsal'} onClick={() => setStudioTab('rehearsal')}
            className="rounded-full border border-champagne/40 bg-white px-4 py-2 text-xs font-bold aria-pressed:bg-emeraldDeep aria-pressed:text-white">Ensayo comercial</button>
          {canEditPlay && <button
            type="button"
            onClick={() => setStudioTab('play_editor')}
            className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold uppercase tracking-wider transition ${
              studioTab === 'play_editor'
                ? 'bg-emeraldDeep text-ivory'
                : 'border border-champagne/35 bg-white text-emeraldDeep'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            Aurevia Play
          </button>}

          {canEditSocial && <button
            type="button"
            onClick={() => setStudioTab('social_editor')}
            className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold uppercase tracking-wider transition ${
              studioTab === 'social_editor'
                ? 'bg-emeraldDeep text-ivory'
                : 'border border-champagne/35 bg-white text-emeraldDeep'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            Aurevia Social
          </button>}

          <button
            type="button"
            onClick={() => setStudioTab('event_identity')}
            className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold uppercase tracking-wider transition ${
              studioTab === 'event_identity'
                ? 'bg-emeraldDeep text-ivory'
                : 'border border-champagne/35 bg-white text-emeraldDeep'
            }`}
          >
            Identidad y Plantilla del Evento
          </button>

          <button
            type="button"
            onClick={() => setStudioTab('delivery')}
            className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold uppercase tracking-wider transition ${
              studioTab === 'delivery'
                ? 'bg-emeraldDeep text-ivory'
                : 'border border-champagne/35 bg-white text-emeraldDeep'
            }`}
          >
            <QrCode className="h-3.5 w-3.5" />
            Entrega del evento
          </button>

          {!draftConfig.playV2?.standaloneMode && (
            <Link
              to={`/local/invitacion/${selectedEvent.slug}`}
              target="_blank"
              className="ml-auto inline-flex items-center gap-1.5 rounded-full border border-emeraldDeep/25 bg-white px-4 py-2 text-xs font-semibold text-emeraldDeep hover:bg-ivory-soft"
            >
              Ver Invitación Pública ({selectedEvent.slug})
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          )}
        </div>

        {studioTab === 'design' && !draftConfig.playV2?.standaloneMode && (
          <LocalInvitationDesign config={draftConfig} playEnabled={Boolean(selectedEvent.enabledModules.games && draftConfig.playV2?.enabled)}
            onChange={(next) => { setDraftConfig(next); setIsDirty(true); }} />
        )}
        {studioTab === 'rehearsal' && (
          <CommercialRehearsalPanel event={selectedEvent}
            onCreate={() => { setNewCommercial(true); setNewStandalone(false); setCreateOpen(true); }}
            onSave={(rehearsal) => {
              if (isDirty) { setSavedNotice('Guarda primero el borrador de la invitación.'); return; }
              saveLocalManagedEvent({ ...selectedEvent, rehearsal });
            }} />
        )}

        {/* Pestaña 1: Editor completo Aurevia Play V2 */}
        {studioTab === 'play_editor' && canEditPlay && (
          <Card className="p-4 sm:p-6">
            <PlayV2StudioPanel
              key={`${selectedEvent.id}-editor`}
              config={draftConfig}
              onChange={(next) => {
                setDraftConfig(next);
                setIsDirty(true);
              }}
              mode="studio"
              slug={selectedEvent.slug}
              isLocalEvent={true}
              enabledModules={selectedEvent.enabledModules}
              isDirty={isDirty}
              onSaveDraft={(cfg, summary) => handleSave(cfg, summary)}
            />
          </Card>
        )}

        {/* Pestaña Aurevia Social */}
        {studioTab === 'social_editor' && canEditSocial && (
          <Card className="p-4 sm:p-6">
            <AureviaSocialStudioPanel
              key={`${selectedEvent.id}-social`}
              eventId={selectedEvent.id}
              slug={selectedEvent.slug}
              config={draftConfig}
              onChange={(next) => {
                setDraftConfig(next);
                setIsDirty(true);
              }}
              mode="studio"
              isLocalEvent={true}
              enabledModules={selectedEvent.enabledModules}
              onSaveDraft={(cfg, summary) => handleSave(cfg, summary)}
            />
          </Card>
        )}

        {/* Pestaña 2: Identidad base y plantilla del evento */}
        {studioTab === 'event_identity' && (
          <Card className="space-y-5 p-6">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-champagne-dark">
                Identidad Base del Evento
              </p>
              <h2 className="font-serif text-2xl font-semibold text-emeraldDeep">
                Protagonistas, fecha y estilo visual heredado por Aurevia Play
              </h2>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <Input
                label="Protagonistas / Homenajeados *"
                value={draftConfig.honorees}
                onChange={(e) => {
                  setDraftConfig({ ...draftConfig, honorees: e.target.value });
                  setIsDirty(true);
                }}
              />
              <Input
                label="Título de la celebración *"
                value={draftConfig.title}
                onChange={(e) => {
                  setDraftConfig({ ...draftConfig, title: e.target.value });
                  setIsDirty(true);
                }}
              />
              <Input
                label="Monograma *"
                value={draftConfig.monogram}
                onChange={(e) => {
                  setDraftConfig({ ...draftConfig, monogram: e.target.value });
                  setIsDirty(true);
                }}
              />
              <Input
                label="Fecha de la celebración"
                type="date"
                value={draftConfig.eventDate ? draftConfig.eventDate.slice(0, 10) : ''}
                onChange={(e) => {
                  setDraftConfig({
                    ...draftConfig,
                    eventDate: e.target.value ? new Date(e.target.value).toISOString() : null,
                  });
                  setIsDirty(true);
                }}
              />
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-emeraldDeep">
                  Plantilla / Estilo Visual Activo (18 estilos disponibles)
                </label>
                <select
                  value={draftConfig.stylePresetId ?? 'romantic_ivory'}
                  onChange={(e) => {
                    const presetId = e.target.value as StylePresetId;
                    const pr = UNIVERSAL_STYLE_PRESETS[presetId];
                    if (!pr) return;
                    setDraftConfig({
                      ...draftConfig,
                      stylePresetId: presetId,
                      templateCategory: pr.templateCategory,
                      theme: { ...pr.theme },
                      identity: { ...pr.identity },
                    });
                    setIsDirty(true);
                  }}
                  className="mt-1.5 w-full rounded-xl border border-champagne/40 bg-ivory-soft px-3.5 py-2.5 text-sm"
                >
                  {Object.values(UNIVERSAL_STYLE_PRESETS).map((pr) => (
                    <option key={pr.id} value={pr.id}>
                      {pr.name} · {pr.templateCategory}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </Card>
        )}

        {/* Pestaña 3: Centro directo de Entrega Comercial */}
        {studioTab === 'delivery' && (
          <Card className="p-4 sm:p-6">
            <PlayV2StudioPanel
              key={`${selectedEvent.id}-delivery`}
              config={draftConfig}
              onChange={(next) => {
                setDraftConfig(next);
                setIsDirty(true);
              }}
              mode="studio"
              slug={selectedEvent.slug}
              isLocalEvent={true}
              enabledModules={selectedEvent.enabledModules}
              isDirty={isDirty}
              onSaveDraft={(cfg, summary) => handleSave(cfg, summary)}
              initialSection="delivery"
            />
          </Card>
        )}
      </main>

      {/* Modal para crear evento integrado o Aurevia Play Independiente (Sección 19) */}
      {createOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          onClick={() => setCreateOpen(false)}
        >
          <div
            role="dialog" aria-modal="true" aria-label={newCommercial ? "Nuevo ensayo comercial" : "Crear evento local"}
            className="max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-3xl border border-champagne/40 bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-champagne-dark">
              Nueva Celebración en Aurevia Studio
            </p>
            <h3 className="mt-1 font-serif text-2xl font-semibold text-emeraldDeep">
              {newCommercial ? 'Ensayo comercial con datos ficticios' : 'Crear evento integrado o Aurevia Play Independiente'}
            </h3>

            <div className="mt-4 space-y-3.5">
              {!newCommercial && <label className="flex items-center justify-between rounded-2xl border border-champagne/40 bg-ivory-soft px-4 py-3 text-xs font-semibold text-emeraldDeep">
                <span>Modalidad Independiente (solo Aurevia Play, sin invitación digital)</span>
                <input
                  type="checkbox"
                  checked={newStandalone}
                  onChange={(e) => setNewStandalone(e.target.checked)}
                />
              </label>}
              {newCommercial && <div className="grid gap-2">
                <Input id="rehearsal-customer" label="Cliente ficticio" value={demoCustomer} onChange={(e) => setDemoCustomer(e.target.value)} />
                <Input id="rehearsal-partner" label="Aliado ficticio" value={demoPartner} onChange={(e) => setDemoPartner(e.target.value)} />
                <label className="text-sm font-semibold">Plan para el ensayo
                  <select className="ml-2 rounded-lg border border-champagne/50 bg-white p-2" value={commercialPlan} onChange={(e) => setCommercialPlan(e.target.value as typeof commercialPlan)}>
                    {(['essential', 'memories', 'experience'] as const).map((code) => <option key={code} value={code}>{RESTRUCTURED_PLANS[code].displayName}</option>)}
                  </select>
                </label>
              </div>}

              <Input
                id="local-event-honorees"
                label="Nombre de los protagonistas o empresa *"
                value={newHonorees}
                onChange={(e) => setNewHonorees(e.target.value)}
                placeholder="Ej. Camila & Mateo / Gala Anual Nova"
              />

              <Input
                id="local-event-title"
                label="Título del evento"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Ej. Nuestra Boda / Noche de Gala"
              />

              <div className="grid grid-cols-2 gap-3">
                <Input
                  label="Fecha"
                  type="date"
                  value={newDate}
                  onChange={(e) => setNewDate(e.target.value)}
                />
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-emeraldDeep">
                    Estilo Visual
                  </label>
                  <select
                    aria-label="Estilo visual del evento"
                    value={newPreset}
                    onChange={(e) => setNewPreset(e.target.value as StylePresetId)}
                    className="mt-1.5 w-full rounded-xl border border-champagne/40 bg-ivory-soft px-3 py-2 text-xs"
                  >
                    {Object.values(UNIVERSAL_STYLE_PRESETS).map((pr) => (
                      <option key={pr.id} value={pr.id}>
                        {pr.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setCreateOpen(false)}>
                Cancelar
              </Button>
              <Button type="button" variant="primary" size="sm" onClick={handleCreateEvent} disabled={!newHonorees.trim() || (newCommercial && !demoCustomer.trim())}>
                Crear celebración
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Vista pública de invitación para eventos locales aislados (ej. /local/invitacion/valeria-alejandro).
 * Permite probar la integración completa invitación -> Aurevia Play sin tocar Supabase de producción.
 */
export function LocalInvitationPage() {
  const { eventSlug } = useParams<{ eventSlug: string }>();
  const localEvent = useLocalEventBySlugOrId(eventSlug);
  const rsvpScope = localEvent ? `local:${localEvent.id}` : undefined;
  const response = useDemoRsvp(rsvpScope);
  const confirmedGuest = response?.decision === 'confirmed' ? { ...response, table: 4 } : null;

  usePageSeo({
    title: localEvent ? `${localEvent.config.honorees} · Invitación Aurevia` : 'Invitación Aurevia',
    noindex: true,
  });

  if (!localEvent) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAF8F3] p-6 text-center">
        <div>
          <h1 className="font-serif text-3xl text-[#193B32]">Invitación local no encontrada</h1>
          <Link to="/local/studio" className="mt-3 inline-block text-xs font-bold underline">
            Ir a Aurevia Studio Local
          </Link>
        </div>
      </div>
    );
  }

  if (localEvent.config.playV2?.standaloneMode) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAF8F3] p-6 text-center">
        <div className="max-w-md rounded-3xl border border-champagne/40 bg-white p-8">
          <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-champagne-dark">
            Modalidad Independiente
          </p>
          <h1 className="mt-2 font-serif text-3xl font-semibold text-emeraldDeep">
            {localEvent.config.honorees}
          </h1>
          <p className="mt-2 text-xs text-graphite-muted">
            Este evento fue contratado exclusivamente como experiencia Aurevia Play sin invitación digital.
          </p>
          <Link
            to={`/play/${localEvent.slug}`}
            className="mt-5 inline-flex rounded-full bg-emeraldDeep px-6 py-3 text-xs font-bold uppercase tracking-wider text-ivory"
          >
            Entrar directamente a Aurevia Play
          </Link>
        </div>
      </div>
    );
  }

  const syntheticGuestContext: GuestInvitationContext | null = confirmedGuest
    ? {
        event_id: localEvent.id,
        rsvp_deadline: null,
        deadline_passed: false,
        table_welcome_note: `¡Bienvenido a ${localEvent.config.honorees}!`,
        group: {
          id: 'local-group-1',
          group_name: confirmedGuest.name,
          group_type: 'individual',
          category_label: 'Invitado Especial',
          authorized_quota: 2,
        },
        members: [
          {
            id: 'local-member-1',
            full_name: confirmedGuest.name,
            role_in_group: 'primary',
            is_minor: false,
            attendance_status: 'confirmed',
            dietary_notes: '',
            table_number: confirmedGuest.table,
            table_name: `Mesa ${confirmedGuest.table}`,
            seat_note: '',
          },
        ],
        rsvp: {
          overall_status: 'confirmed',
          confirmed_count: 1,
          dietary_summary: '',
          guest_message: '',
          data_consent_accepted: true,
          updated_at: new Date().toISOString(),
        },
      }
    : null;

  return (
    <div
      className="min-h-screen"
      style={{ backgroundColor: localEvent.config.theme.backgroundColor }}
    >
      <UniversalInvitationRenderer
        config={localEvent.config}
        signedUrls={{}}
        slug={localEvent.slug}
        guestContext={syntheticGuestContext}
        isDraftPreview={false}
        isLocalEvent={true}
        playVisibilitySource="demo"
        playEnabledOverride={Boolean(localEvent.enabledModules.games && localEvent.config.playV2?.enabled && !localEvent.config.playV2.standaloneMode)}
        demoRsvpScope={rsvpScope}
      />

      {rsvpScope && <DemoRsvpHost scope={rsvpScope} />}
    </div>
  );
}
