import { Award, Baby, Building2, ExternalLink, GraduationCap, Heart, Mail, Mic2, Sparkles } from 'lucide-react';
import type { InvitationConfig } from '@/types/template.types';

/**
 * Fondo y detalles visuales sutiles según la categoría de la plantilla.
 * Mantiene animaciones ligeras en CSS/SVG sin afectar el rendimiento móvil.
 */
export function CategoryAtmosphereBackdrop({ config }: { config: InvitationConfig }) {
  const cat = config.templateCategory;

  if (cat === 'baby_shower') {
    return (
      <div className="pointer-events-none absolute inset-x-0 top-0 z-0 overflow-hidden" aria-hidden="true">
        {/* Nubes y estrellas suaves flotando */}
        <div
          className="flex items-center justify-between px-6 pt-5 opacity-45"
          style={{ color: config.theme.accentColor }}
        >
          <svg
            width="44"
            height="28"
            viewBox="0 0 44 28"
            fill="none"
            style={{ animation: 'aureviaFloatSlow 6s ease-in-out infinite' }}
          >
            <path
              d="M11 22H34C37.866 22 41 18.866 41 15C41 11.45 38.35 8.52 34.92 8.06C33.66 4.53 30.29 2 26.33 2C21.29 2 17.2 6.09 17.2 11.13C17.2 11.43 17.22 11.73 17.25 12.02C16.53 11.72 15.74 11.55 14.9 11.55C11.42 11.55 8.6 14.37 8.6 17.85C8.6 19.55 9.27 21.09 10.36 22.22"
              stroke="currentColor"
              strokeWidth="1.4"
              strokeLinecap="round"
            />
          </svg>
          <svg
            width="28"
            height="28"
            viewBox="0 0 28 28"
            fill="none"
            style={{ animation: 'aureviaFloatSlow 5.2s ease-in-out 0.8s infinite' }}
          >
            <path
              d="M14 3L16.2 10.2L23.5 12L16.2 13.8L14 21L11.8 13.8L4.5 12L11.8 10.2L14 3Z"
              stroke="currentColor"
              strokeWidth="1.3"
            />
          </svg>
        </div>
      </div>
    );
  }

  if (cat === 'graduation') {
    return (
      <div className="pointer-events-none absolute inset-x-0 top-0 z-0 overflow-hidden" aria-hidden="true">
        <div
          className="h-1 w-full opacity-80"
          style={{
            background: `linear-gradient(90deg, transparent, ${config.theme.accentColor}, transparent)`,
          }}
        />
        <div
          className="flex justify-center pt-3 opacity-55"
          style={{ color: config.theme.accentColor }}
        >
          <svg width="48" height="16" viewBox="0 0 48 16" fill="none">
            <path d="M2 8H18M30 8H46" stroke="currentColor" strokeWidth="1.2" />
            <path d="M24 2L28 8L24 14L20 8L24 2Z" stroke="currentColor" strokeWidth="1.3" />
          </svg>
        </div>
      </div>
    );
  }

  if (cat === 'corporate') {
    return (
      <div className="pointer-events-none absolute inset-x-0 top-0 z-0 overflow-hidden" aria-hidden="true">
        <div
          className="h-1.5 w-full"
          style={{
            background: `linear-gradient(90deg, ${config.theme.primaryColor}, ${config.theme.accentColor})`,
          }}
        />
      </div>
    );
  }

  return null;
}

/**
 * Bloques informativos editables específicos para Baby Shower, Graduaciones y Corporativos.
 */
export function CategoryHighlightSection({ config }: { config: InvitationConfig }) {
  const cat = config.templateCategory;
  const meta = config.categoryMeta;
  if (!meta) return null;

  if (cat === 'baby_shower' && (meta.babyName || meta.parentsNames || meta.activitiesNote)) {
    return (
      <section
        className="mx-4 my-4 rounded-3xl border p-6 shadow-sm"
        style={{
          backgroundColor: 'var(--ev-surface)',
          borderColor: 'color-mix(in srgb, var(--ev-accent) 40%, transparent)',
        }}
      >
        <div className="text-center">
          <Baby className="mx-auto mb-2 h-5 w-5" style={{ color: 'var(--ev-accent)' }} />
          <p
            className="text-[10px] font-bold uppercase tracking-[0.25em]"
            style={{ color: 'var(--ev-accent)' }}
          >
            Dulce Espera
          </p>
          {meta.babyName && (
            <h2
              className="mt-1 text-2xl font-bold"
              style={{ color: 'var(--ev-primary)', fontFamily: 'var(--ev-font-heading)' }}
            >
              En honor a {meta.babyName}
            </h2>
          )}
          {meta.parentsNames && (
            <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold opacity-90">
              <Heart className="h-3.5 w-3.5" style={{ color: 'var(--ev-accent)' }} />
              {meta.parentsNames}
            </p>
          )}
          {meta.activitiesNote && (
            <p className="mx-auto mt-3 max-w-md rounded-2xl border border-black/5 bg-black/[0.03] px-4 py-3 text-xs leading-relaxed opacity-85">
              <strong>Actividades especiales:</strong> {meta.activitiesNote}
            </p>
          )}
        </div>
      </section>
    );
  }

  if (
    cat === 'graduation' &&
    (meta.degreeOrAchievement || meta.institutionName || meta.familyDedication)
  ) {
    return (
      <section
        className="mx-4 my-4 rounded-3xl border p-6 shadow-sm"
        style={{
          backgroundColor: 'var(--ev-surface)',
          borderColor: 'color-mix(in srgb, var(--ev-accent) 45%, transparent)',
        }}
      >
        <div className="text-center">
          <GraduationCap className="mx-auto mb-2 h-6 w-6" style={{ color: 'var(--ev-accent)' }} />
          <p
            className="text-[10px] font-bold uppercase tracking-[0.25em]"
            style={{ color: 'var(--ev-accent)' }}
          >
            Logro Académico
          </p>
          {meta.degreeOrAchievement && (
            <h2
              className="mt-1 text-2xl font-bold"
              style={{ color: 'var(--ev-primary)', fontFamily: 'var(--ev-font-heading)' }}
            >
              {meta.degreeOrAchievement}
            </h2>
          )}
          {meta.institutionName && (
            <p className="mt-1 inline-flex items-center gap-1.5 text-xs font-semibold opacity-85">
              <Award className="h-3.5 w-3.5" style={{ color: 'var(--ev-accent)' }} />
              {meta.institutionName}
            </p>
          )}
          {meta.familyDedication && (
            <blockquote
              className="mx-auto mt-4 max-w-md rounded-2xl border-l-2 px-4 py-3 text-left text-xs italic leading-relaxed opacity-85"
              style={{
                borderColor: 'var(--ev-accent)',
                backgroundColor: 'color-mix(in srgb, var(--ev-accent) 8%, transparent)',
              }}
            >
              “{meta.familyDedication}”
            </blockquote>
          )}
        </div>
      </section>
    );
  }

  if (
    cat === 'corporate' &&
    (meta.companyName || (meta.speakers && meta.speakers.length > 0) || (meta.sponsors && meta.sponsors.length > 0))
  ) {
    return (
      <section
        className="mx-4 my-4 space-y-5 rounded-3xl border p-6 shadow-sm"
        style={{
          backgroundColor: 'var(--ev-surface)',
          borderColor: 'color-mix(in srgb, var(--ev-accent) 40%, transparent)',
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black/10 pb-4">
          <div>
            <p
              className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.22em]"
              style={{ color: 'var(--ev-accent)' }}
            >
              <Building2 className="h-3.5 w-3.5" />
              {meta.companyName || 'Organiza'}
            </p>
            <h2
              className="mt-1 text-2xl font-bold"
              style={{ color: 'var(--ev-primary)', fontFamily: 'var(--ev-font-heading)' }}
            >
              Speakers & Agenda Ejecutiva
            </h2>
          </div>

          {meta.ctaLabel && (
            <a
              href={meta.ctaUrl || '#aurevia-rsvp-section'}
              className="inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:opacity-90"
              style={{ backgroundColor: 'var(--ev-accent)', color: '#0F172A' }}
            >
              <Sparkles className="h-3.5 w-3.5" />
              {meta.ctaLabel}
            </a>
          )}
        </div>

        {meta.speakers && meta.speakers.length > 0 && (
          <div className="grid gap-3 sm:grid-cols-2">
            {meta.speakers.map((sp) => (
              <div
                key={sp.name}
                className="rounded-2xl border p-4 text-left"
                style={{
                  borderColor: 'color-mix(in srgb, var(--ev-accent) 25%, transparent)',
                  backgroundColor: 'color-mix(in srgb, var(--ev-bg) 55%, transparent)',
                }}
              >
                <p className="inline-flex items-center gap-1.5 text-xs font-bold" style={{ color: 'var(--ev-primary)' }}>
                  <Mic2 className="h-3.5 w-3.5" style={{ color: 'var(--ev-accent)' }} />
                  {sp.name}
                </p>
                <p className="mt-0.5 text-[11px] font-semibold opacity-75">{sp.role}</p>
                {sp.topic && <p className="mt-1.5 text-[11px] opacity-85">{sp.topic}</p>}
              </div>
            ))}
          </div>
        )}

        {meta.sponsors && meta.sponsors.length > 0 && (
          <div className="border-t border-black/10 pt-4 text-center">
            <p className="text-[10px] font-bold uppercase tracking-[0.22em] opacity-65">
              Aliados & Patrocinadores
            </p>
            <div className="mt-2.5 flex flex-wrap items-center justify-center gap-2">
              {meta.sponsors.map((sp) => (
                <span
                  key={sp}
                  className="rounded-full border px-3 py-1 text-[11px] font-semibold opacity-85"
                  style={{ borderColor: 'color-mix(in srgb, var(--ev-accent) 35%, transparent)' }}
                >
                  {sp}
                </span>
              ))}
            </div>
          </div>
        )}

        {(meta.materialsNote || meta.contactEmail || meta.officialWebsite) && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-black/10 pt-3 text-[11px] opacity-80">
            {meta.materialsNote && <span>{meta.materialsNote}</span>}
            <div className="flex flex-wrap items-center gap-3">
              {meta.contactEmail && (
                <a href={`mailto:${meta.contactEmail}`} className="inline-flex items-center gap-1 hover:underline">
                  <Mail className="h-3 w-3" /> {meta.contactEmail}
                </a>
              )}
              {meta.officialWebsite && (
                <a
                  href={meta.officialWebsite}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 hover:underline"
                >
                  <ExternalLink className="h-3 w-3" /> Sitio oficial
                </a>
              )}
            </div>
          </div>
        )}
      </section>
    );
  }

  return null;
}
