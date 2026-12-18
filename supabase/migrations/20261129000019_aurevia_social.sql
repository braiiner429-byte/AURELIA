-- ============================================================================
-- Migración 019: Aurevia Social — Reacciones y Comentarios sobre Memories
-- Reutiliza public.media y public.messages existentes sin duplicar tablas de fotos.
-- Aislamiento estricto por event_id + validación en servidor contra duplicados.
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.media_reactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  media_id uuid NOT NULL REFERENCES public.media(id) ON DELETE CASCADE,
  actor_key text NOT NULL CHECK (char_length(trim(actor_key)) BETWEEN 4 AND 120),
  actor_name text NOT NULL DEFAULT 'Invitado' CHECK (char_length(trim(actor_name)) BETWEEN 1 AND 80),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_media_reaction_per_actor UNIQUE (media_id, actor_key)
);

CREATE INDEX IF NOT EXISTS idx_media_reactions_event_media
  ON public.media_reactions(event_id, media_id);

CREATE TABLE IF NOT EXISTS public.media_comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  media_id uuid NOT NULL REFERENCES public.media(id) ON DELETE CASCADE,
  author_key text NOT NULL CHECK (char_length(trim(author_key)) BETWEEN 4 AND 120),
  author_name text NOT NULL CHECK (char_length(trim(author_name)) BETWEEN 2 AND 80),
  body text NOT NULL CHECK (char_length(trim(body)) BETWEEN 1 AND 280),
  moderation_status text NOT NULL DEFAULT 'approved'
    CHECK (moderation_status IN ('pending', 'approved', 'rejected', 'hidden')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_media_comments_event_media
  ON public.media_comments(event_id, media_id, created_at DESC);

ALTER TABLE public.media_reactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.media_comments ENABLE ROW LEVEL SECURITY;

-- Privilegios explícitos de mínimo alcance (compatibilidad con Supabase CLI login role)
GRANT USAGE ON SCHEMA public TO anon, authenticated;
REVOKE ALL ON TABLE public.media_reactions FROM PUBLIC;
REVOKE ALL ON TABLE public.media_comments FROM PUBLIC;
GRANT SELECT ON TABLE public.media_reactions TO anon, authenticated;
GRANT SELECT ON TABLE public.media_comments TO anon;
GRANT SELECT, UPDATE, DELETE ON TABLE public.media_comments TO authenticated;

-- Lectura únicamente sobre eventos publicados/live o propietario del evento
DROP POLICY IF EXISTS media_reactions_select_policy ON public.media_reactions;
CREATE POLICY media_reactions_select_policy ON public.media_reactions
  FOR SELECT USING (
    public.is_event_owner(media_reactions.event_id)
    OR EXISTS (
      SELECT 1 FROM public.events e
      WHERE e.id = media_reactions.event_id
        AND (e.owner_id = auth.uid() OR e.status IN ('published', 'live'))
    )
  );

DROP POLICY IF EXISTS media_comments_select_policy ON public.media_comments;
CREATE POLICY media_comments_select_policy ON public.media_comments
  FOR SELECT USING (
    (
      moderation_status = 'approved'
      AND EXISTS (
        SELECT 1 FROM public.events e
        WHERE e.id = media_comments.event_id
          AND e.status IN ('published', 'live')
      )
    )
    OR public.is_event_owner(media_comments.event_id)
    OR EXISTS (
      SELECT 1 FROM public.events e
      WHERE e.id = media_comments.event_id
        AND e.owner_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS media_comments_admin_manage ON public.media_comments;
CREATE POLICY media_comments_admin_manage ON public.media_comments
  FOR ALL USING (
    public.is_event_owner(media_comments.event_id)
    OR EXISTS (
      SELECT 1 FROM public.events e
      WHERE e.id = media_comments.event_id
        AND e.owner_id = auth.uid()
    )
  )
  WITH CHECK (
    public.is_event_owner(media_comments.event_id)
    OR EXISTS (
      SELECT 1 FROM public.events e
      WHERE e.id = media_comments.event_id
        AND e.owner_id = auth.uid()
    )
  );

-- RPC con validación en servidor para alternar reacción única de corazón por participante y foto
CREATE OR REPLACE FUNCTION public.toggle_media_reaction(
  p_slug text,
  p_media_id uuid,
  p_actor_key text,
  p_actor_name text DEFAULT 'Invitado'
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_event_id uuid;
  v_existing_id uuid;
  v_liked boolean;
  v_count integer;
BEGIN
  SELECT e.id INTO v_event_id
  FROM public.events e
  JOIN public.media m ON m.event_id = e.id
  WHERE e.slug = trim(p_slug)
    AND e.status IN ('published', 'live')
    AND m.id = p_media_id
    AND m.moderation_status = 'approved';

  IF v_event_id IS NULL THEN
    RAISE EXCEPTION 'Publicación o celebración no disponible.';
  END IF;

  SELECT id INTO v_existing_id
  FROM public.media_reactions
  WHERE media_id = p_media_id AND actor_key = trim(p_actor_key);

  IF v_existing_id IS NOT NULL THEN
    DELETE FROM public.media_reactions WHERE id = v_existing_id;
    v_liked := false;
  ELSE
    INSERT INTO public.media_reactions (event_id, media_id, actor_key, actor_name)
    VALUES (v_event_id, p_media_id, trim(p_actor_key), coalesce(nullif(trim(p_actor_name), ''), 'Invitado'))
    ON CONFLICT (media_id, actor_key) DO NOTHING;
    v_liked := true;
  END IF;

  SELECT count(*)::integer INTO v_count
  FROM public.media_reactions
  WHERE media_id = p_media_id;

  RETURN jsonb_build_object('liked', v_liked, 'count', v_count);
END;
$$;

CREATE OR REPLACE FUNCTION public.add_media_comment(
  p_slug text,
  p_media_id uuid,
  p_author_key text,
  p_author_name text,
  p_body text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_event_id uuid;
  v_row public.media_comments;
BEGIN
  SELECT e.id INTO v_event_id
  FROM public.events e
  JOIN public.media m ON m.event_id = e.id
  WHERE e.slug = trim(p_slug)
    AND e.status IN ('published', 'live')
    AND m.id = p_media_id
    AND m.moderation_status = 'approved';

  IF v_event_id IS NULL THEN
    RAISE EXCEPTION 'Publicación no disponible para comentar.';
  END IF;

  INSERT INTO public.media_comments (event_id, media_id, author_key, author_name, body, moderation_status)
  VALUES (v_event_id, p_media_id, trim(p_author_key), trim(p_author_name), trim(p_body), 'approved')
  RETURNING * INTO v_row;

  RETURN to_jsonb(v_row);
END;
$$;

CREATE OR REPLACE FUNCTION public.delete_own_media_comment(
  p_comment_id uuid,
  p_author_key text
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_deleted integer;
BEGIN
  DELETE FROM public.media_comments
  WHERE id = p_comment_id
    AND (
      author_key = trim(p_author_key)
      OR public.is_event_owner(media_comments.event_id)
      OR EXISTS (
        SELECT 1 FROM public.events e
        WHERE e.id = media_comments.event_id AND e.owner_id = auth.uid()
      )
    );
  GET DIAGNOSTICS v_deleted = ROW_COUNT;
  RETURN v_deleted > 0;
END;
$$;

GRANT EXECUTE ON FUNCTION public.toggle_media_reaction(text, uuid, text, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.add_media_comment(text, uuid, text, text, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.delete_own_media_comment(uuid, text) TO anon, authenticated;
