import { useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  Check,
  Gift,
  Grid3X3,
  Play,
  Plus,
  QrCode,
  Square,
  X,
} from 'lucide-react';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { getEventById } from '@/features/events/api/eventsApi';
import {
  adminResolveBuzzer,
  adminUpdateSongStatus,
  closeActivityRound,
  createAdminQrStation,
  createRafflePrize,
  createTriviaQuestionWithOptions,
  drawRaffleWinner,
  fetchBuzzerRoundView,
  fetchRaffleView,
  getAdminActivity,
  listAdminBingoSubmissions,
  listAdminPhotoChallenges,
  listAdminQrStations,
  listAdminQuestions,
  listAdminSongRequests,
  reviewBingoSubmission,
  startActivityRound,
  transitionActivityStatus,
  updateAdminActivity,
  upsertDefaultBingoBoard,
} from '@/features/play/api/playApi';
import {
  ACTIVITY_STATUS_LABELS,
  ACTIVITY_TYPE_META,
  VALID_STATUS_TRANSITIONS,
  type ActivityStatus,
} from '@/types/play.types';

export function AdminPlayActivityPage() {
  const { eventId = '', activityId = '' } = useParams<{ eventId: string; activityId: string }>();
  const queryClient = useQueryClient();
  const [banner, setBanner] = useState<string | null>(null);

  // Trivia states
  const [qText, setQText] = useState('');
  const [opt1, setOpt1] = useState('');
  const [opt2, setOpt2] = useState('');
  const [opt3, setOpt3] = useState('');
  const [opt4, setOpt4] = useState('');
  const [correctIdx, setCorrectIdx] = useState(0);
  const [activeRoundId, setActiveRoundId] = useState<string | null>(null);

  // Raffle states
  const [prizeTitle, setPrizeTitle] = useState('');
  const [raffleMode, setRaffleMode] = useState<'individual' | 'team'>('individual');
  const [excludePrev, setExcludePrev] = useState(true);

  // QR Hunter states
  const [stationTitle, setStationTitle] = useState('');
  const [stationClue, setStationClue] = useState('');
  const [stationPoints, setStationPoints] = useState(100);

  const eventQuery = useQuery({
    queryKey: ['events', 'detail', eventId],
    queryFn: () => getEventById(eventId),
    enabled: Boolean(eventId),
  });

  const activityQuery = useQuery({
    queryKey: ['admin', 'play', 'activity', activityId],
    queryFn: () => getAdminActivity(activityId),
    enabled: Boolean(activityId),
  });

  const act = activityQuery.data;
  const ev = eventQuery.data;

  const questionsQuery = useQuery({
    queryKey: ['admin', 'play', 'questions', activityId],
    queryFn: () => listAdminQuestions(activityId),
    enabled: Boolean(act && act.activity_type === 'trivia_live'),
  });

  const bingoQuery = useQuery({
    queryKey: ['admin', 'play', 'bingo', activityId],
    queryFn: async () => ({
      challenges: await listAdminPhotoChallenges(activityId),
      submissions: await listAdminBingoSubmissions(activityId),
    }),
    enabled: Boolean(act && act.activity_type === 'photo_bingo'),
  });

  const raffleQuery = useQuery({
    queryKey: ['admin', 'play', 'raffle', activityId],
    queryFn: () => fetchRaffleView(activityId),
    enabled: Boolean(act && act.activity_type === 'vip_raffle'),
  });

  const djQuery = useQuery({
    queryKey: ['admin', 'play', 'dj', activityId],
    queryFn: () => listAdminSongRequests(activityId),
    enabled: Boolean(act && act.activity_type === 'dj_booth'),
    refetchInterval: 6000,
  });

  const buzzerQuery = useQuery({
    queryKey: ['admin', 'play', 'buzzer', activityId, activeRoundId],
    queryFn: () => fetchBuzzerRoundView(activityId, activeRoundId),
    enabled: Boolean(act && act.activity_type === 'live_buzzer'),
    refetchInterval: 3500,
  });

  const qrQuery = useQuery({
    queryKey: ['admin', 'play', 'qr', activityId],
    queryFn: () => listAdminQrStations(activityId),
    enabled: Boolean(act && act.activity_type === 'qr_hunter'),
  });

  const statusMutation = useMutation({
    mutationFn: (next: ActivityStatus) => transitionActivityStatus(activityId, next),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['admin', 'play', 'activity', activityId] });
    },
  });

  const addQuestionMutation = useMutation({
    mutationFn: () => {
      const nextRound = (questionsQuery.data?.questions.length ?? 0) + 1;
      const opts = [opt1, opt2, opt3, opt4]
        .map((text, idx) => ({ text: text.trim(), isCorrect: idx === correctIdx }))
        .filter((o) => o.text.length > 0);
      return createTriviaQuestionWithOptions({
        eventId,
        activityId,
        roundNumber: nextRound,
        questionText: qText,
        durationSeconds: act?.duration_seconds ?? 25,
        points: act?.base_points ?? 100,
        speedBonusMax: act?.speed_bonus_max ?? 50,
        options: opts,
      });
    },
    onSuccess: async () => {
      setQText('');
      setOpt1('');
      setOpt2('');
      setOpt3('');
      setOpt4('');
      setBanner('Pregunta agregada a la Trivia.');
      await queryClient.invalidateQueries({ queryKey: ['admin', 'play', 'questions', activityId] });
    },
  });

  const launchQuestionMutation = useMutation({
    mutationFn: (q: { id: string; round_number: number; question_text: string; duration_seconds: number }) =>
      startActivityRound({
        activityId,
        roundNumber: q.round_number,
        title: q.question_text.slice(0, 60),
        durationSeconds: q.duration_seconds,
        metadata: { question_id: q.id },
      }),
    onSuccess: async (round) => {
      setActiveRoundId(round.id);
      setBanner(`Ronda #${round.round_number} activada en tiempo real.`);
      await queryClient.invalidateQueries({ queryKey: ['admin', 'play', 'activity', activityId] });
    },
  });

  const closeRoundMutation = useMutation({
    mutationFn: (roundId: string) => closeActivityRound(roundId),
    onSuccess: async () => {
      setBanner('Ronda cerrada y respuesta correcta publicada.');
      await queryClient.invalidateQueries({ queryKey: ['admin', 'play'] });
    },
  });

  if (activityQuery.isLoading || !act) {
    return (
      <AdminLayout>
        <div className="p-8 text-center text-xs text-graphite-muted">Cargando actividad...</div>
      </AdminLayout>
    );
  }

  const meta = ACTIVITY_TYPE_META[act.activity_type];
  const nextStates = VALID_STATUS_TRANSITIONS[act.status] ?? [];

  return (
    <AdminLayout>
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <Link
              to={`/admin/events/${eventId}/play`}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-emeraldDeep hover:underline"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Volver a AUREVIA PLAY
            </Link>
            <div className="mt-1 flex items-center gap-2">
              <h1 className="font-serif text-3xl font-bold text-emeraldDeep">{act.title}</h1>
              <Badge tone="champagne">{meta.label}</Badge>
              <Badge tone={act.status === 'active' ? 'emerald' : 'slate'}>
                {ACTIVITY_STATUS_LABELS[act.status]}
              </Badge>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {nextStates.map((ns) => (
              <Button
                key={ns}
                variant={ns === 'active' ? 'primary' : 'outline'}
                size="sm"
                onClick={() => statusMutation.mutate(ns)}
              >
                {ACTIVITY_STATUS_LABELS[ns]}
              </Button>
            ))}
          </div>
        </div>

        {banner && (
          <div className="rounded-2xl border border-emerald-300 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-900">
            {banner}
          </div>
        )}

        {/* 1. TRIVIA LIVE */}
        {act.activity_type === 'trivia_live' && (
          <div className="space-y-5">
            <Card className="p-5">
              <h2 className="font-serif text-xl font-bold text-emeraldDeep">Nueva Pregunta</h2>
              <form
                onSubmit={(e: FormEvent) => {
                  e.preventDefault();
                  addQuestionMutation.mutate();
                }}
                className="mt-3 space-y-3"
              >
                <Input
                  label="Pregunta"
                  value={qText}
                  onChange={(e) => setQText(e.target.value)}
                  placeholder="¿En qué ciudad se conocieron los homenajeados?"
                  required
                />
                <div className="grid gap-2 sm:grid-cols-2">
                  {[
                    { val: opt1, set: setOpt1, idx: 0, label: 'Opción A' },
                    { val: opt2, set: setOpt2, idx: 1, label: 'Opción B' },
                    { val: opt3, set: setOpt3, idx: 2, label: 'Opción C' },
                    { val: opt4, set: setOpt4, idx: 3, label: 'Opción D' },
                  ].map((item) => (
                    <div key={item.idx} className="flex items-center gap-2">
                      <input
                        type="radio"
                        name="correctOpt"
                        checked={correctIdx === item.idx}
                        onChange={() => setCorrectIdx(item.idx)}
                        title="Marcar como correcta"
                      />
                      <Input
                        label={item.label}
                        value={item.val}
                        onChange={(e) => item.set(e.target.value)}
                        required={item.idx < 2}
                      />
                    </div>
                  ))}
                </div>
                <Button type="submit" variant="primary" size="sm" isLoading={addQuestionMutation.isPending}>
                  <Plus className="h-3.5 w-3.5" />
                  Guardar Pregunta
                </Button>
              </form>
            </Card>

            <Card className="p-5">
              <div className="flex items-center justify-between">
                <h2 className="font-serif text-xl font-bold text-emeraldDeep">
                  Banco de Preguntas ({questionsQuery.data?.questions.length ?? 0})
                </h2>
                {activeRoundId && (
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() => closeRoundMutation.mutate(activeRoundId)}
                  >
                    <Square className="h-3.5 w-3.5" />
                    Cerrar Ronda Actual
                  </Button>
                )}
              </div>
              <div className="mt-3 space-y-2.5">
                {(questionsQuery.data?.questions ?? []).map((q) => (
                  <div
                    key={q.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-ivory-soft p-3.5 text-xs"
                  >
                    <div>
                      <p className="font-bold text-emeraldDeep">
                        Ronda {q.round_number}: {q.question_text}
                      </p>
                      <p className="text-graphite-muted">
                        {q.duration_seconds}s · {q.points} pts (+{q.speed_bonus_max} bonus)
                      </p>
                    </div>
                    <Button
                      variant="champagne"
                      size="sm"
                      onClick={() => launchQuestionMutation.mutate(q)}
                    >
                      <Play className="h-3.5 w-3.5" />
                      Lanzar en Vivo
                    </Button>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        )}

        {/* 2. BINGO FOTOGRÁFICO */}
        {act.activity_type === 'photo_bingo' && (
          <div className="space-y-5">
            <Card className="p-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Grid3X3 className="h-5 w-5 text-champagne-dark" />
                  <h2 className="font-serif text-xl font-bold text-emeraldDeep">
                    Tablero 3×3 ({bingoQuery.data?.challenges.length ?? 0}/9 casillas)
                  </h2>
                </div>
                {(bingoQuery.data?.challenges.length ?? 0) === 0 && (
                  <Button
                    variant="champagne"
                    size="sm"
                    onClick={async () => {
                      await upsertDefaultBingoBoard(eventId, activityId);
                      setBanner('Tablero 3×3 de misiones fotográficas inicializado.');
                      await queryClient.invalidateQueries({ queryKey: ['admin', 'play', 'bingo', activityId] });
                    }}
                  >
                    Generar 9 Misiones Estándar
                  </Button>
                )}
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2">
                {(bingoQuery.data?.challenges ?? []).map((c) => (
                  <div key={c.id} className="rounded-xl bg-ivory-soft p-3 text-xs">
                    <p className="font-bold text-emeraldDeep">{c.title}</p>
                    <p className="text-[11px] text-champagne-dark">+{c.points} pts</p>
                  </div>
                ))}
              </div>
            </Card>

            <Card className="p-5">
              <h2 className="font-serif text-xl font-bold text-emeraldDeep">
                Moderación de Misiones Enviadas ({bingoQuery.data?.submissions.length ?? 0})
              </h2>
              <div className="mt-3 space-y-2.5">
                {(bingoQuery.data?.submissions ?? []).map((sub) => (
                  <div
                    key={sub.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-ivory-soft p-3 text-xs"
                  >
                    <div>
                      <p className="font-bold text-emeraldDeep">
                        {sub.activity_participants?.display_name ?? 'Participante'} ·{' '}
                        {sub.photo_challenges?.title}
                      </p>
                      <p className="text-graphite-muted">Estado: {sub.status}</p>
                    </div>
                    {sub.status !== 'approved' && (
                      <div className="flex gap-2">
                        <Button
                          variant="primary"
                          size="sm"
                          onClick={async () => {
                            await reviewBingoSubmission(sub.id, 'approved');
                            setBanner('Misión aprobada y puntos otorgados.');
                            await queryClient.invalidateQueries({ queryKey: ['admin', 'play', 'bingo', activityId] });
                          }}
                        >
                          <Check className="h-3.5 w-3.5" /> Aprobar
                        </Button>
                        <Button
                          variant="danger"
                          size="sm"
                          onClick={async () => {
                            await reviewBingoSubmission(sub.id, 'rejected', 'No cumple la misión.');
                            await queryClient.invalidateQueries({ queryKey: ['admin', 'play', 'bingo', activityId] });
                          }}
                        >
                          <X className="h-3.5 w-3.5" /> Rechazar
                        </Button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </Card>
          </div>
        )}

        {/* 3. RULETA VIP */}
        {act.activity_type === 'vip_raffle' && (
          <div className="space-y-5">
            <Card className="p-5">
              <h2 className="font-serif text-xl font-bold text-emeraldDeep">Premios del Sorteo</h2>
              <form
                onSubmit={async (e: FormEvent) => {
                  e.preventDefault();
                  if (!prizeTitle.trim()) return;
                  await createRafflePrize(eventId, activityId, prizeTitle.trim());
                  setPrizeTitle('');
                  await queryClient.invalidateQueries({ queryKey: ['admin', 'play', 'raffle', activityId] });
                }}
                className="mt-3 flex gap-2"
              >
                <Input
                  label="Nombre del premio"
                  value={prizeTitle}
                  onChange={(e) => setPrizeTitle(e.target.value)}
                  placeholder="Ej. Botella de Champaña / Bono Spa"
                  required
                />
                <div className="flex items-end">
                  <Button type="submit" variant="primary" size="sm">
                    Agregar
                  </Button>
                </div>
              </form>

              <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-graphite/10 pt-4 text-xs">
                <select
                  value={raffleMode}
                  onChange={(e) => setRaffleMode(e.target.value as 'individual' | 'team')}
                  className="rounded-xl border border-graphite/15 px-3 py-2"
                >
                  <option value="individual">Sorteo Individual</option>
                  <option value="team">Sorteo por Mesas</option>
                </select>
                <label className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={excludePrev}
                    onChange={(e) => setExcludePrev(e.target.checked)}
                  />
                  Excluir ganadores anteriores
                </label>
              </div>

              <div className="mt-4 space-y-2">
                {(raffleQuery.data?.prizes ?? []).map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between rounded-xl bg-ivory-soft p-3 text-xs"
                  >
                    <span className="font-bold text-emeraldDeep">{p.title}</span>
                    <Button
                      variant="champagne"
                      size="sm"
                      onClick={async () => {
                        const res = await drawRaffleWinner({
                          activityId,
                          prizeId: p.id,
                          mode: raffleMode,
                          excludePrevious: excludePrev,
                        });
                        setBanner(`¡Ganador seleccionado en servidor: ${res.winner_label}!`);
                        await queryClient.invalidateQueries({ queryKey: ['admin', 'play', 'raffle', activityId] });
                      }}
                    >
                      <Gift className="h-3.5 w-3.5" />
                      Sortear Ahora
                    </Button>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        )}

        {/* 4. CABINA DJ */}
        {act.activity_type === 'dj_booth' && (
          <Card className="p-5">
            <h2 className="font-serif text-xl font-bold text-emeraldDeep">
              Cola de Solicitudes Musicales ({djQuery.data?.length ?? 0})
            </h2>
            <div className="mt-3 space-y-2">
              {(djQuery.data ?? []).map((song) => (
                <div
                  key={song.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-ivory-soft p-3 text-xs"
                >
                  <div>
                    <p className="font-bold text-emeraldDeep">
                      {song.title} — {song.artist} ({song.votes_count} votos)
                    </p>
                    <p className="text-graphite-muted">Estado: {song.status}</p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {(['approved', 'played', 'rejected', 'blocked'] as const).map((st) => (
                      <Button
                        key={st}
                        variant={st === 'played' ? 'primary' : 'outline'}
                        size="sm"
                        onClick={async () => {
                          await adminUpdateSongStatus(song.id, st);
                          await queryClient.invalidateQueries({ queryKey: ['admin', 'play', 'dj', activityId] });
                        }}
                      >
                        {st}
                      </Button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </Card>
        )}

        {/* 5. LIVE BUZZER */}
        {act.activity_type === 'live_buzzer' && (
          <Card className="p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-serif text-xl font-bold text-emeraldDeep">Control de Pulsadores</h2>
              <div className="flex gap-2">
                <Button
                  variant="primary"
                  size="sm"
                  onClick={async () => {
                    const nextNum = (buzzerQuery.data?.round?.round_number ?? 0) + 1;
                    const r = await startActivityRound({
                      activityId,
                      roundNumber: nextNum,
                      title: `Buzzer #${nextNum}`,
                      durationSeconds: 120,
                    });
                    setActiveRoundId(r.id);
                    setBanner(`Pulsador abierto (Ronda #${nextNum}).`);
                    await queryClient.invalidateQueries({ queryKey: ['admin', 'play', 'buzzer', activityId] });
                  }}
                >
                  <Play className="h-3.5 w-3.5" /> Abrir / Reiniciar Pulsador
                </Button>
                {buzzerQuery.data?.round && buzzerQuery.data.round.status === 'active' && (
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={async () => {
                      await closeActivityRound(buzzerQuery.data!.round!.id);
                      await queryClient.invalidateQueries({ queryKey: ['admin', 'play', 'buzzer', activityId] });
                    }}
                  >
                    Cerrar Ronda
                  </Button>
                )}
              </div>
            </div>

            <div className="space-y-2">
              {(buzzerQuery.data?.entries ?? []).map((e, i) => (
                <div
                  key={e.id}
                  className="flex items-center justify-between rounded-xl bg-ivory-soft p-3 text-xs"
                >
                  <span>
                    <strong>#{i + 1}</strong> · {e.display_name} ({e.status})
                  </span>
                  {e.status === 'queued' && (
                    <div className="flex gap-1.5">
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={async () => {
                          await adminResolveBuzzer(e.id, 'selected', act.base_points);
                          setBanner(`+${act.base_points} pts otorgados a ${e.display_name}.`);
                          await queryClient.invalidateQueries({ queryKey: ['admin', 'play', 'buzzer', activityId] });
                        }}
                      >
                        Validar (+{act.base_points} pts)
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={async () => {
                          await adminResolveBuzzer(e.id, 'dismissed', 0);
                          await queryClient.invalidateQueries({ queryKey: ['admin', 'play', 'buzzer', activityId] });
                        }}
                      >
                        Descartar
                      </Button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </Card>
        )}

        {/* 6. QR HUNTER */}
        {act.activity_type === 'qr_hunter' && (
          <Card className="p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-xl font-bold text-emeraldDeep">Estaciones QR Hunter</h2>
              <label className="flex items-center gap-2 text-xs">
                <input
                  type="checkbox"
                  checked={Boolean(act.config_json?.sequential)}
                  onChange={async (e) => {
                    await updateAdminActivity(activityId, {
                      config_json: { ...act.config_json, sequential: e.target.checked },
                    });
                    await queryClient.invalidateQueries({ queryKey: ['admin', 'play', 'activity', activityId] });
                  }}
                />
                Orden Secuencial Obligatorio
              </label>
            </div>

            <form
              onSubmit={async (e: FormEvent) => {
                e.preventDefault();
                await createAdminQrStation({
                  eventId,
                  activityId,
                  stationOrder: (qrQuery.data?.length ?? 0) + 1,
                  title: stationTitle,
                  clue: stationClue,
                  points: stationPoints,
                });
                setStationTitle('');
                setStationClue('');
                await queryClient.invalidateQueries({ queryKey: ['admin', 'play', 'qr', activityId] });
              }}
              className="grid gap-3 sm:grid-cols-3"
            >
              <Input
                label="Título de estación"
                value={stationTitle}
                onChange={(e) => setStationTitle(e.target.value)}
                placeholder="Ej. Mesa de Postres"
                required
              />
              <Input
                label="Pista para invitados"
                value={stationClue}
                onChange={(e) => setStationClue(e.target.value)}
                placeholder="Cerca del pastel principal"
              />
              <div className="flex items-end gap-2">
                <Input
                  label="Puntos"
                  type="number"
                  value={stationPoints}
                  onChange={(e) => setStationPoints(Number(e.target.value))}
                />
                <Button type="submit" variant="primary" size="sm">
                  Crear
                </Button>
              </div>
            </form>

            <div className="space-y-2">
              {(qrQuery.data ?? []).map((st) => {
                const url = `${window.location.origin}/e/${ev?.slug ?? ''}/play/${activityId}?station=${st.station_token}`;
                return (
                  <div
                    key={st.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-ivory-soft p-3 text-xs"
                  >
                    <div>
                      <p className="font-bold text-emeraldDeep">
                        #{st.station_order} · {st.title} ({st.points} pts)
                      </p>
                      <p className="font-mono text-[11px] text-graphite-muted">
                        Token: {st.station_token}
                      </p>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        void navigator.clipboard.writeText(url);
                        setBanner(`Enlace QR de "${st.title}" copiado al portapapeles.`);
                      }}
                    >
                      <QrCode className="h-3.5 w-3.5" />
                      Copiar Enlace QR
                    </Button>
                  </div>
                );
              })}
            </div>
          </Card>
        )}

        {/* 7. BATALLA DE MESAS */}
        {act.activity_type === 'table_battle' && (
          <Card className="p-5 space-y-3">
            <h2 className="font-serif text-xl font-bold text-emeraldDeep">
              Reglas de Batalla de Mesas
            </h2>
            <p className="text-xs text-graphite-muted">
              Modo actual:{' '}
              <strong>
                {act.scoring_mode === 'average_eligible'
                  ? 'Promedio por participante elegible (evita ventaja de mesas grandes)'
                  : 'Puntos Totales acumulados'}
              </strong>
            </p>
            <div className="flex gap-2">
              <Button
                variant={act.scoring_mode === 'total' ? 'primary' : 'outline'}
                size="sm"
                onClick={async () => {
                  await updateAdminActivity(activityId, { scoring_mode: 'total' });
                  await queryClient.invalidateQueries({ queryKey: ['admin', 'play', 'activity', activityId] });
                }}
              >
                Usar Puntos Totales
              </Button>
              <Button
                variant={act.scoring_mode === 'average_eligible' ? 'primary' : 'outline'}
                size="sm"
                onClick={async () => {
                  await updateAdminActivity(activityId, { scoring_mode: 'average_eligible' });
                  await queryClient.invalidateQueries({ queryKey: ['admin', 'play', 'activity', activityId] });
                }}
              >
                Usar Promedio Justo
              </Button>
            </div>
          </Card>
        )}
      </div>
    </AdminLayout>
  );
}
