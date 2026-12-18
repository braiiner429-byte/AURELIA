/**
 * Resolvedor Unificado de Eventos para Aurevia Play V2 (Sección 1).
 * Diferencia explícitamente entre:
 *  - ready: evento encontrado, publicado/local y con Aurevia Play habilitado
 *  - not_found: evento inexistente
 *  - not_published: evento en borrador o sin configuración publicada
 *  - play_disabled: Aurevia Play o el módulo de juegos está deshabilitado
 *  - unauthorized: falta token válido o permisos para consola/TV
 *  - connection_error: fallo de red o conexión con el servidor
 *  - invalid_route: slug o ruta mal formada
 */
import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '@/features/auth/AuthContext';
import { DEMO_EVENTS } from '@/features/demo/demoEventsData';
import {
  getEventPreviewForOwner,
  listMyEvents,
  validateGuestEventAccess,
} from '@/features/events/api/eventsApi';
import { isSupabaseConfigured } from '@/lib/supabase';
import { resolveInvitationConfig } from '@/types/template.types';
import {
  getLocalEventByIdOrSlug,
  useLocalEventBySlugOrId,
  type LocalManagedEvent,
} from './localEventStore';
import { createDefaultPlayV2Config } from './types';

export type PlayEventResolutionStatus =
  | 'loading'
  | 'ready'
  | 'not_found'
  | 'not_published'
  | 'play_disabled'
  | 'connection_error'
  | 'invalid_route';

export interface PlayEventResolutionResult {
  status: PlayEventResolutionStatus;
  event: LocalManagedEvent | null;
  source: 'local_isolated' | 'demo_catalog' | 'supabase_public' | 'supabase_owner_draft' | null;
  detailMessage?: string;
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function useResolvedPlayEvent(eventSlug?: string): PlayEventResolutionResult {
  const { isAdminAuthorized } = useAuth();
  const localMatch = useLocalEventBySlugOrId(eventSlug);
  const [remoteResult, setRemoteResult] = useState<PlayEventResolutionResult | null>(null);

  useEffect(() => {
    let active = true;

    if (!eventSlug) {
      setRemoteResult(null);
      return;
    }

    const cleanSlug = eventSlug.trim();
    if (cleanSlug.length < 2 || /[^a-zA-Z0-9_-]/.test(cleanSlug)) {
      setRemoteResult({
        status: 'invalid_route',
        event: null,
        source: null,
        detailMessage: `La ruta "/play/${eventSlug}" no tiene un identificador de celebración válido.`,
      });
      return;
    }

    if (localMatch || getLocalEventByIdOrSlug(cleanSlug)) {
      setRemoteResult(null);
      return;
    }

    // Catálogo de demostraciones comerciales aisladas (nunca toca eventos reales ni Supabase)
    const demoEntry = (
      DEMO_EVENTS as Record<string, (typeof DEMO_EVENTS)[keyof typeof DEMO_EVENTS] | undefined>
    )[cleanSlug];
    if (demoEntry) {
      const rawPlayCfg =
        demoEntry.config.playV2 && demoEntry.config.playV2.enabled
          ? demoEntry.config.playV2
          : createDefaultPlayV2Config(
              demoEntry.coupleOrHonoree,
              demoEntry.config.title || demoEntry.headline,
              { enabled: true },
            );
      const confirmedPlayCfg = {
        ...rawPlayCfg,
        enabled: true,
        preparationStatus: 'ready' as const,
        trivia: {
          ...rawPlayCfg.trivia,
          questions: rawPlayCfg.trivia.questions.map((q) => ({
            ...q,
            correctConfirmed: true,
          })),
        },
        dilemma: {
          ...rawPlayCfg.dilemma,
          items: rawPlayCfg.dilemma.items.map((d) => ({
            ...d,
            officialConfirmed: true,
          })),
        },
      };
      setRemoteResult({
        status: 'ready',
        source: 'demo_catalog',
        event: {
          id: `demo-${cleanSlug}`,
          slug: cleanSlug,
          title: demoEntry.headline,
          eventType: demoEntry.config.eventType,
          planCode: 'signature',
          enabledModules: {
            rsvp: true,
            tables: true,
            gallery: true,
            guestbook: true,
            big_screen: true,
            games: true,
          },
          config: {
            ...demoEntry.config,
            playV2: confirmedPlayCfg,
          },
          updatedAtIso: '2026-11-29T00:00:00.000Z',
        },
      });
      return;
    }

    if (!isSupabaseConfigured) {
      setRemoteResult({
        status: 'not_found',
        event: null,
        source: null,
        detailMessage: `No existe ninguna celebración local con el enlace "${cleanSlug}".`,
      });
      return;
    }

    setRemoteResult({ status: 'loading', event: null, source: null });

    const resolveRemote = async () => {
      try {
        // 1. Resolución por UUID directo para propietario/administrador autorizado
        if (UUID_REGEX.test(cleanSlug)) {
          if (!isAdminAuthorized) {
            if (!active) return;
            setRemoteResult({
              status: 'not_found',
              event: null,
              source: 'supabase_public',
              detailMessage: 'Utiliza el enlace público del evento compartido por los anfitriones.',
            });
            return;
          }
          const ev = await getEventPreviewForOwner(cleanSlug);
          if (!active) return;
          const resolvedInv = resolveInvitationConfig(ev, ev.draft_config ?? ev.published_config);
          if (!resolvedInv.playV2?.enabled) {
            setRemoteResult({
              status: 'play_disabled',
              event: null,
              source: 'supabase_owner_draft',
              detailMessage: 'Aurevia Play no está habilitado actualmente para esta celebración.',
            });
            return;
          }
          const adapted: LocalManagedEvent = {
            id: ev.id,
            slug: ev.slug,
            title: ev.title,
            eventType: resolvedInv.eventType,
            planCode: 'signature',
            enabledModules: { ...ev.enabled_modules, games: true },
            config: resolvedInv,
            updatedAtIso: ev.updated_at,
          };
          setRemoteResult({
            status: 'ready',
            event: adapted,
            source: 'supabase_owner_draft',
          });
          return;
        }

        // 2. Resolución pública por slug oficial
        const payload = await validateGuestEventAccess(cleanSlug);
        if (!active) return;

        // Si está en borrador o aún no publicado pero el administrador autorizado lo previsualiza desde Studio
        if ((!payload || !payload.published_config || payload.status === 'draft') && isAdminAuthorized) {
          try {
            const mine = await listMyEvents();
            if (!active) return;
            const ownerEvent = mine.find((item) => item.slug === cleanSlug);
            if (ownerEvent) {
              const resolvedDraft = resolveInvitationConfig(
                ownerEvent,
                ownerEvent.draft_config ?? ownerEvent.published_config,
              );
              if (!resolvedDraft.playV2?.enabled) {
                setRemoteResult({
                  status: 'play_disabled',
                  event: null,
                  source: 'supabase_owner_draft',
                  detailMessage:
                    'Aurevia Play está deshabilitado en el borrador actual de esta invitación.',
                });
                return;
              }
              setRemoteResult({
                status: 'ready',
                event: {
                  id: ownerEvent.id,
                  slug: ownerEvent.slug,
                  title: ownerEvent.title,
                  eventType: resolvedDraft.eventType,
                  planCode: 'signature',
                  enabledModules: { ...ownerEvent.enabled_modules, games: true },
                  config: resolvedDraft,
                  updatedAtIso: ownerEvent.updated_at,
                },
                source: 'supabase_owner_draft',
              });
              return;
            }
          } catch {
            // continuar hacia estado público estándar
          }
        }

        if (!payload) {
          setRemoteResult({
            status: 'not_found',
            event: null,
            source: 'supabase_public',
            detailMessage: `No encontramos ninguna celebración registrada con el enlace "${cleanSlug}".`,
          });
          return;
        }

        if (!payload.published_config || payload.status === 'draft') {
          setRemoteResult({
            status: 'not_published',
            event: null,
            source: 'supabase_public',
            detailMessage:
              'La celebración existe en Aurevia Studio pero aún no se encuentra disponible públicamente.',
          });
          return;
        }

        const resolvedInv = resolveInvitationConfig(payload, payload.published_config);
        // Regla estricta Sección 5: Aurevia Play solo se considera activo cuando playV2.enabled es explícitamente true
        const playEnabled =
          Boolean(resolvedInv.playV2?.enabled) && payload.enabled_modules?.games !== false;

        if (!playEnabled) {
          setRemoteResult({
            status: 'play_disabled',
            event: null,
            source: 'supabase_public',
            detailMessage: 'Aurevia Play no está habilitado actualmente para esta celebración.',
          });
          return;
        }

        const adaptedEvent: LocalManagedEvent = {
          id: payload.event_id,
          slug: payload.slug,
          title: payload.title,
          eventType: resolvedInv.eventType,
          planCode: 'signature',
          enabledModules: payload.enabled_modules,
          config: {
            ...resolvedInv,
            playV2:
              resolvedInv.playV2 ??
              createDefaultPlayV2Config(resolvedInv.honorees || payload.title, payload.title, {
                enabled: true,
              }),
          },
          updatedAtIso: new Date().toISOString(),
        };

        setRemoteResult({
          status: 'ready',
          event: adaptedEvent,
          source: 'supabase_public',
        });
      } catch (err: unknown) {
        if (!active) return;
        const msg = err instanceof Error ? err.message : 'Error de conexión con el servidor.';
        setRemoteResult({
          status: 'connection_error',
          event: null,
          source: null,
          detailMessage: `No pudimos conectar con el servidor de eventos: ${msg}`,
        });
      }
    };

    void resolveRemote();

    return () => {
      active = false;
    };
  }, [eventSlug, isAdminAuthorized, localMatch]);

  return useMemo<PlayEventResolutionResult>(() => {
    if (!eventSlug) {
      return { status: 'ready', event: null, source: null };
    }

    if (localMatch) {
      if (!localMatch.config.playV2?.enabled || localMatch.enabledModules.games === false) {
        return {
          status: 'play_disabled',
          event: localMatch,
          source: 'local_isolated',
          detailMessage:
            'Aurevia Play no está habilitado en la configuración general de esta celebración.',
        };
      }
      return {
        status: 'ready',
        event: localMatch,
        source: 'local_isolated',
      };
    }

    return (
      remoteResult ?? {
        status: 'loading',
        event: null,
        source: null,
      }
    );
  }, [eventSlug, localMatch, remoteResult]);
}
