ALTER TABLE public.play_individual_events
    ADD COLUMN content_ready boolean NOT NULL DEFAULT true,
    ADD COLUMN client_editing boolean NOT NULL DEFAULT false,
    ADD COLUMN prize text CHECK (char_length(prize) BETWEEN 1 AND 120),
    ADD COLUMN rehearsal_for uuid REFERENCES public.events(id) ON DELETE CASCADE,
    ADD COLUMN content_revision bigint NOT NULL DEFAULT 0;

CREATE TABLE public.play_individual_prize_claims (
    event_id uuid NOT NULL,
    user_id uuid NOT NULL,
    group_id uuid NOT NULL,
    PRIMARY KEY (event_id,user_id),
    UNIQUE (event_id,group_id),
    FOREIGN KEY (event_id,user_id) REFERENCES public.play_individual_participants ON DELETE CASCADE
);
CREATE TABLE public.play_individual_awards (
    event_id uuid PRIMARY KEY REFERENCES public.play_individual_events ON DELETE CASCADE,
    winner_user_id uuid,
    winner_name text,
    score bigint,
    tied_count integer NOT NULL,
    prize text,
    awarded_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
ALTER TABLE public.play_individual_prize_claims ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.play_individual_awards ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.play_individual_prize_claims,public.play_individual_awards FROM PUBLIC,anon,authenticated;

CREATE OR REPLACE FUNCTION public.play_individual_available(p_event_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
    SELECT public.has_event_guest_access(p_event_id) AND EXISTS (
        SELECT 1 FROM public.play_individual_events WHERE event_id=p_event_id AND enabled AND content_ready
    )
$$;

-- Un borrador incompleto se puede preparar aunque la fecha prevista ya haya pasado.
CREATE FUNCTION public.play_individual_before_settings()
RETURNS trigger LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
    IF EXISTS (SELECT 1 FROM public.play_individual_awards WHERE event_id=OLD.event_id)
       AND ROW(OLD.starts_at,OLD.closes_at,OLD.prize) IS DISTINCT FROM ROW(NEW.starts_at,NEW.closes_at,NEW.prize) THEN
        RAISE EXCEPTION 'La premiación ya se cerró' USING ERRCODE='55000';
    END IF;
    IF OLD.content_ready AND OLD.starts_at <= clock_timestamp()
       AND ROW(OLD.prize,OLD.secret_phrase) IS DISTINCT FROM ROW(NEW.prize,NEW.secret_phrase)
       AND NOT (OLD.secret_phrase IS NULL AND OLD.prize IS NOT DISTINCT FROM NEW.prize) THEN
        RAISE EXCEPTION 'La configuración ya está bloqueada' USING ERRCODE='55000';
    END IF;
    RETURN NEW;
END;
$$;
CREATE TRIGGER play_individual_before_settings BEFORE UPDATE ON public.play_individual_events
FOR EACH ROW EXECUTE FUNCTION public.play_individual_before_settings();

CREATE FUNCTION public.play_individual_settings(p_slug text)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
DECLARE
    e public.events%ROWTYPE;
    p public.play_individual_events%ROWTYPE;
    admin boolean := public.is_superadmin();
BEGIN
    SELECT * INTO e FROM public.events WHERE slug=p_slug;
    IF NOT FOUND OR NOT (admin OR public.is_verified_event_client(e.id)) THEN RETURN NULL; END IF;
    SELECT * INTO p FROM public.play_individual_events WHERE event_id=e.id;
    IF NOT FOUND AND NOT admin THEN RETURN NULL; END IF;
    IF NOT admin AND NOT p.client_editing THEN RETURN NULL; END IF;
    RETURN jsonb_build_object('enabled',coalesce(p.enabled,false),'startsAt',p.starts_at,
      'awardsAt',p.closes_at,'prize',p.prize,'clientEditing',coalesce(p.client_editing,false),
      'ready',coalesce(p.content_ready,false),'locked',coalesce(p.content_ready AND p.starts_at<=statement_timestamp(),false),
      'trivia',p.trivia,'dilemma',p.dilemma,'phrase',p.secret_phrase,'revision',coalesce(p.content_revision,0));
END;
$$;

CREATE FUNCTION public.play_individual_configure(p_slug text,p_enabled boolean,p_start timestamptz,
                                              p_award timestamptz,p_prize text,p_client boolean)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
    target uuid;
    blank_trivia jsonb;
    blank_dilemma jsonb;
BEGIN
    IF NOT public.is_superadmin() THEN RAISE EXCEPTION 'Acceso restringido' USING ERRCODE='42501'; END IF;
    SELECT id INTO target FROM public.events WHERE slug=p_slug AND status<>'archived';
    IF target IS NULL OR p_start IS NULL OR (p_award IS NOT NULL AND p_award<=p_start) THEN
        RAISE EXCEPTION 'Revisa el horario de la celebración' USING ERRCODE='22023';
    END IF;
    SELECT jsonb_agg(jsonb_build_object('prompt','Pregunta '||n,'options',jsonb_build_array('A','B','C','D'),'correct',1))
    INTO blank_trivia FROM generate_series(1,10) n;
    SELECT jsonb_agg(jsonb_build_object('prompt','Dilema '||n,'options',jsonb_build_array('A','B'),'correct',1))
    INTO blank_dilemma FROM generate_series(1,5) n;
    INSERT INTO public.play_individual_events(event_id,enabled,starts_at,closes_at,prize,client_editing,content_ready,trivia,dilemma)
    VALUES(target,p_enabled,p_start,p_award,CASE WHEN p_award IS NOT NULL THEN nullif(btrim(p_prize),'') END,
           p_client,false,blank_trivia,blank_dilemma)
    ON CONFLICT(event_id) DO UPDATE SET enabled=excluded.enabled, starts_at=excluded.starts_at,
        closes_at=excluded.closes_at,prize=excluded.prize,client_editing=excluded.client_editing;
END;
$$;

CREATE FUNCTION public.play_individual_save_settings(p_slug text,p_trivia jsonb,p_dilemma jsonb,p_phrase text,p_revision bigint)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
    target uuid;
    phrase text := btrim(regexp_replace(p_phrase,'[[:space:]]+',' ','g'));
BEGIN
    SELECT e.id INTO target FROM public.events e JOIN public.play_individual_events p ON p.event_id=e.id
    WHERE e.slug=p_slug AND e.status<>'archived' AND (public.is_superadmin()
        OR (p.client_editing AND public.is_verified_event_client(e.id))) FOR UPDATE OF p;
    IF NOT FOUND THEN RAISE EXCEPTION 'Acceso restringido' USING ERRCODE='42501'; END IF;
    IF p_trivia IS NULL OR p_dilemma IS NULL OR phrase IS NULL OR char_length(phrase) NOT BETWEEN 4 AND 160
       OR cardinality(string_to_array(phrase,' ')) NOT BETWEEN 2 AND 18
       OR (SELECT count(DISTINCT w) FROM unnest(string_to_array(phrase,' ')) AS t(w))<2 THEN
        RAISE EXCEPTION 'Completa las preguntas y una frase de 2 a 18 palabras' USING ERRCODE='22023';
    END IF;
    UPDATE public.play_individual_events
    SET trivia=p_trivia,dilemma=p_dilemma,secret_phrase=phrase,content_ready=true,content_revision=content_revision+1
    WHERE event_id=target AND starts_at>clock_timestamp() AND content_revision=p_revision;
    IF NOT FOUND THEN RAISE EXCEPTION 'La partida inició o alguien guardó otra versión' USING ERRCODE='55000'; END IF;
END;
$$;

CREATE FUNCTION public.play_individual_check_finish()
RETURNS trigger LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
    IF TG_TABLE_NAME='play_individual_participants' THEN
        IF NEW.game<4 THEN RETURN NEW; END IF;
    END IF;
    PERFORM 1 FROM public.play_individual_events
    WHERE event_id=NEW.event_id AND enabled AND (closes_at IS NULL OR closes_at>clock_timestamp()) FOR SHARE;
    IF NOT FOUND OR EXISTS (SELECT 1 FROM public.play_individual_awards WHERE event_id=NEW.event_id) THEN
        RAISE EXCEPTION 'La partida cerró' USING ERRCODE='55000';
    END IF;
    RETURN NEW;
END;
$$;
CREATE TRIGGER play_individual_check_finish BEFORE UPDATE OF game ON public.play_individual_participants
FOR EACH ROW EXECUTE FUNCTION public.play_individual_check_finish();
CREATE TRIGGER play_individual_check_answer BEFORE INSERT ON public.play_individual_answers
FOR EACH ROW EXECUTE FUNCTION public.play_individual_check_finish();
CREATE TRIGGER play_individual_check_moment BEFORE INSERT ON public.play_individual_moments
FOR EACH ROW EXECUTE FUNCTION public.play_individual_check_finish();

ALTER FUNCTION public.play_individual_progress(uuid) RENAME TO play_individual_stage_progress;
REVOKE ALL ON FUNCTION public.play_individual_stage_progress(uuid) FROM PUBLIC,anon,authenticated;
CREATE FUNCTION public.play_individual_progress(p_event_id uuid)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
DECLARE result jsonb;
BEGIN
    result:=public.play_individual_stage_progress(p_event_id);
    IF result->>'status'='open' AND EXISTS (SELECT 1 FROM public.play_individual_awards WHERE event_id=p_event_id) THEN
        RETURN result || '{"status":"closed"}'::jsonb;
    END IF;
    RETURN result;
END;
$$;
REVOKE ALL ON FUNCTION public.play_individual_progress(uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.play_individual_progress(uuid) TO authenticated;

REVOKE ALL ON FUNCTION public.play_individual_check_finish(),
 public.set_play_individual_phrase(text,text), public.play_individual_phrase_editor(text) FROM PUBLIC,anon,authenticated;

CREATE FUNCTION public.play_individual_claim_prize(p_event_id uuid,p_token text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
    invitation_group uuid;
BEGIN
    IF NOT public.play_individual_can_participate(p_event_id) OR char_length(coalesce(p_token,'')) NOT BETWEEN 12 AND 200 THEN
        RAISE EXCEPTION 'Invitación no válida para premiación' USING ERRCODE='42501';
    END IF;
    PERFORM 1 FROM public.play_individual_events WHERE event_id=p_event_id AND enabled
       AND content_ready AND closes_at>clock_timestamp() FOR SHARE;
    IF NOT FOUND OR EXISTS (SELECT 1 FROM public.play_individual_awards WHERE event_id=p_event_id) THEN
        RAISE EXCEPTION 'La inscripción a premiación no está disponible' USING ERRCODE='55000';
    END IF;
    SELECT group_id INTO invitation_group FROM public.invitation_tokens
    WHERE event_id=p_event_id AND is_active AND token_hash=encode(extensions.digest(p_token,'sha256'),'hex');
    IF NOT FOUND THEN RAISE EXCEPTION 'Invitación no válida para premiación' USING ERRCODE='42501'; END IF;
    INSERT INTO public.play_individual_prize_claims VALUES(p_event_id,auth.uid(),invitation_group)
    ON CONFLICT (event_id,user_id) DO NOTHING;
    IF NOT EXISTS (SELECT 1 FROM public.play_individual_prize_claims
        WHERE event_id=p_event_id AND user_id=auth.uid() AND group_id=invitation_group) THEN
        RAISE EXCEPTION 'La partida ya tiene otra invitación' USING ERRCODE='55000';
    END IF;
END;
$$;

CREATE FUNCTION public.play_individual_finalize(p_event_id uuid,p_simulate boolean DEFAULT false)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
    config public.play_individual_events%ROWTYPE;
BEGIN
    SELECT * INTO config FROM public.play_individual_events
        WHERE event_id=p_event_id AND enabled AND content_ready
        AND (closes_at<=clock_timestamp() OR (p_simulate AND rehearsal_for IS NOT NULL AND public.is_superadmin()))
        FOR UPDATE;
    IF NOT FOUND OR EXISTS (SELECT 1 FROM public.play_individual_awards WHERE event_id=p_event_id) THEN RETURN; END IF;
    INSERT INTO public.play_individual_awards(event_id,winner_user_id,winner_name,score,tied_count,prize)
    WITH eligible AS (
       SELECT p.user_id,p.display_name, public.play_individual_score(p.event_id,p.user_id) AS score
       FROM public.play_individual_participants p JOIN public.play_individual_prize_claims c USING(event_id,user_id)
       WHERE p.event_id=p_event_id AND p.game=5
         AND EXISTS (SELECT 1 FROM public.invitation_tokens t WHERE t.event_id=p_event_id AND t.group_id=c.group_id AND t.is_active)
    ), ties AS (
       SELECT * FROM eligible WHERE score=(SELECT max(score) FROM eligible)
    ), picked AS (
       SELECT * FROM ties ORDER BY extensions.gen_random_bytes(16) LIMIT 1
    )
    SELECT p_event_id,(SELECT user_id FROM picked),(SELECT display_name FROM picked),
           (SELECT score FROM picked),(SELECT count(*) FROM ties),config.prize;
END;
$$;

CREATE FUNCTION public.play_individual_rehearsal(p_slug text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
    original public.events%ROWTYPE;
    cfg public.play_individual_events%ROWTYPE;
    test_event uuid;
    test_slug text := 'ensayo-play-'||encode(extensions.gen_random_bytes(8),'hex');
    pin text := encode(extensions.gen_random_bytes(5),'hex');
    token text;
    passes jsonb := '[]';
    invited uuid;
BEGIN
    IF NOT public.is_superadmin() THEN RAISE EXCEPTION 'Acceso restringido' USING ERRCODE='42501'; END IF;
    SELECT * INTO original FROM public.events WHERE slug=p_slug FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'Celebración inexistente' USING ERRCODE='22023'; END IF;
    SELECT * INTO cfg FROM public.play_individual_events WHERE event_id=original.id AND content_ready;
    IF NOT FOUND OR cfg.secret_phrase IS NULL THEN RAISE EXCEPTION 'Primero completa los juegos' USING ERRCODE='55000'; END IF;
    UPDATE public.events SET status='archived'
    WHERE id IN (SELECT event_id FROM public.play_individual_events WHERE rehearsal_for=original.id);
    INSERT INTO public.events(owner_id,slug,title,status,template_id,theme_config,published_config,require_guest_pin,is_test_data)
    VALUES(auth.uid(),test_slug,'Ensayo · '||left(original.title,120),'published',original.template_id,original.theme_config,
           jsonb_build_object('title','Ensayo · '||left(original.title,120),'theme',original.theme_config),true,true)
    RETURNING id INTO test_event;
    INSERT INTO public.event_security_settings(event_id,access_pin_hash)
    VALUES(test_event,encode(extensions.digest(pin,'sha256'),'hex'))
    ON CONFLICT(event_id) DO UPDATE SET access_pin_hash=excluded.access_pin_hash;
    INSERT INTO public.play_individual_events(event_id,enabled,starts_at,closes_at,secret_phrase,trivia,dilemma,prize,rehearsal_for)
    VALUES(test_event,true,clock_timestamp(),clock_timestamp()+interval '4 hours',cfg.secret_phrase,cfg.trivia,cfg.dilemma,'Premio de ensayo',original.id);
    FOR i IN 1..2 LOOP
        INSERT INTO public.invitation_groups(event_id,group_name,group_type,is_test_data)
        VALUES(test_event,'Invitación de ensayo '||i,'individual',true) RETURNING id INTO invited;
        token:=encode(extensions.gen_random_bytes(24),'hex');
        INSERT INTO public.invitation_tokens(event_id,group_id,token_value,token_hash)
        VALUES(test_event,invited,token,encode(extensions.digest(token,'sha256'),'hex'));
        passes:=passes||jsonb_build_array(token);
    END LOOP;
    RETURN jsonb_build_object('slug',test_slug,'pin',pin,'passes',passes);
END;
$$;

CREATE FUNCTION public.play_individual_simulate(p_slug text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE target uuid;
BEGIN
    IF NOT public.is_superadmin() THEN RAISE EXCEPTION 'Acceso restringido' USING ERRCODE='42501'; END IF;
    SELECT e.id INTO target FROM public.events e JOIN public.play_individual_events p ON p.event_id=e.id
    WHERE e.slug=p_slug AND e.status='published' AND e.is_test_data AND p.rehearsal_for IS NOT NULL;
    IF NOT FOUND THEN RAISE EXCEPTION 'Solo se puede simular un ensayo' USING ERRCODE='42501'; END IF;
    PERFORM public.play_individual_finalize(target,true);
END;
$$;

CREATE FUNCTION public.play_individual_public_summary(p_event_id uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
    IF NOT public.play_individual_available(p_event_id) THEN RETURN NULL; END IF;
    PERFORM public.play_individual_finalize(p_event_id);
    RETURN jsonb_build_object(
      'participants',(SELECT count(*) FROM public.play_individual_participants WHERE event_id=p_event_id AND display_name IS NOT NULL),
      'completed',(SELECT count(*) FROM public.play_individual_participants WHERE event_id=p_event_id AND game=5),
      'awardEnabled',(SELECT closes_at IS NOT NULL FROM public.play_individual_events WHERE event_id=p_event_id),
      'ranking',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',name,'score',score) ORDER BY score DESC,name),'[]')
                 FROM (SELECT p.display_name AS name,public.play_individual_score(p.event_id,p.user_id) AS score
                       FROM public.play_individual_participants p JOIN public.play_individual_prize_claims c USING(event_id,user_id)
                       WHERE p.event_id=p_event_id AND p.game=5 ORDER BY score DESC,name LIMIT 8) r),
      'award',(SELECT jsonb_build_object('name',winner_name,'score',score,'tied',tied_count,'prize',prize)
               FROM public.play_individual_awards WHERE event_id=p_event_id));
END;
$$;

REVOKE ALL ON FUNCTION public.play_individual_before_settings(),public.play_individual_settings(text),
 public.play_individual_configure(text,boolean,timestamptz,timestamptz,text,boolean),
 public.play_individual_save_settings(text,jsonb,jsonb,text,bigint),public.play_individual_claim_prize(uuid,text),
 public.play_individual_finalize(uuid,boolean),public.play_individual_public_summary(uuid),
 public.play_individual_rehearsal(text),public.play_individual_simulate(text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.play_individual_settings(text),
 public.play_individual_configure(text,boolean,timestamptz,timestamptz,text,boolean),
 public.play_individual_save_settings(text,jsonb,jsonb,text,bigint),public.play_individual_claim_prize(uuid,text),
 public.play_individual_public_summary(uuid),public.play_individual_rehearsal(text),public.play_individual_simulate(text) TO authenticated;

CREATE FUNCTION public.play_individual_finalize_due()
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE target uuid;
BEGIN
    FOR target IN SELECT p.event_id FROM public.play_individual_events p
                  JOIN public.events e ON e.id=p.event_id AND e.status IN ('published','live')
                  WHERE p.enabled AND p.content_ready AND p.closes_at<=clock_timestamp()
                  AND NOT EXISTS (SELECT 1 FROM public.play_individual_awards a WHERE a.event_id=p.event_id)
    LOOP
        PERFORM public.play_individual_finalize(target);
    END LOOP;
END;
$$;
REVOKE ALL ON FUNCTION public.play_individual_finalize_due() FROM PUBLIC,anon,authenticated;

DO $$
BEGIN
    CREATE EXTENSION IF NOT EXISTS pg_cron;
    PERFORM cron.schedule('aurevia-play-premiacion','* * * * *','SELECT public.play_individual_finalize_due()');
EXCEPTION WHEN insufficient_privilege OR feature_not_supported OR undefined_file OR object_not_in_prerequisite_state THEN
    RAISE NOTICE 'pg_cron no disponible; la consulta de pantalla finaliza premiaciones vencidas';
END;
$$;
