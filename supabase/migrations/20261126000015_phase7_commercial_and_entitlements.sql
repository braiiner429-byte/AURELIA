-- ==============================================================================
-- AUREVIA — FASE 7: MODELO COMERCIAL, PAQUETES, COTIZADOR, CRM, PEDIDOS
-- Y ACTIVACIÓN DE MÓDULOS (ENTITLEMENTS)
-- ==============================================================================

-- 1. PAQUETES COMERCIALES CONFIGURABLES (commercial_packages)
CREATE TABLE IF NOT EXISTS public.commercial_packages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    tagline TEXT NOT NULL DEFAULT '',
    price_cop INTEGER NOT NULL CHECK (price_cop >= 0),
    max_guests INTEGER NOT NULL DEFAULT 100 CHECK (max_guests >= 1),
    storage_quota_bytes BIGINT NOT NULL DEFAULT 262144000,
    validity_days INTEGER NOT NULL DEFAULT 180 CHECK (validity_days >= 7),
    included_modules JSONB NOT NULL DEFAULT '{}'::jsonb,
    features JSONB NOT NULL DEFAULT '[]'::jsonb,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. SERVICIOS ADICIONALES CONFIGURABLES (commercial_addons)
CREATE TABLE IF NOT EXISTS public.commercial_addons (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    price_cop INTEGER NOT NULL CHECK (price_cop >= 0),
    addon_type TEXT NOT NULL DEFAULT 'custom' CHECK (addon_type IN ('extra_storage', 'custom_design', 'onsite_support', 'extra_guests', 'custom')),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Semilla inicial idempotente de 4 paquetes de referencia y addons
INSERT INTO public.commercial_packages (code, name, tagline, price_cop, max_guests, storage_quota_bytes, validity_days, included_modules, features, sort_order)
VALUES
(
    'essential',
    'Essential',
    'Invitación editorial personalizada y confirmación digital.',
    79900,
    80,
    52428800,
    90,
    '{"invite":true,"guest":true,"memories":false,"play":false,"live":false}'::jsonb,
    '["Invitación digital con plantilla comercial","Cuenta regresiva, ubicación Maps/Waze y cronograma","Enlaces privados RSVP y control de cupos","Hasta 80 invitados"]'::jsonb,
    1
),
(
    'memories',
    'Memories',
    'Invitación completa más álbum colaborativo y libro de firmas.',
    149900,
    150,
    262144000,
    180,
    '{"invite":true,"guest":true,"memories":true,"play":false,"live":false}'::jsonb,
    '["Todo lo incluido en Essential","AUREVIA Memories: carga móvil de fotos por mesa","Libro digital de dedicatorias con firma táctil","Moderación y descarga privada en ZIP (250 MB)"]'::jsonb,
    2
),
(
    'experience',
    'Experience',
    'Celebración interactiva con juegos en vivo y ranking por mesas.',
    249900,
    250,
    524288000,
    270,
    '{"invite":true,"guest":true,"memories":true,"play":true,"live":false}'::jsonb,
    '["Todo lo incluido en Memories","AUREVIA PLAY: Trivia Live, Bingo 3×3 y Ruleta VIP","Batalla de Mesas, Cabina DJ, Live Buzzer y QR Hunter","Check-in digital QR en recepción (500 MB)"]'::jsonb,
    3
),
(
    'signature',
    'Signature',
    'Ecosistema completo con Control Center y pantalla gigante en vivo.',
    399900,
    500,
    1073741824,
    365,
    '{"invite":true,"guest":true,"memories":true,"play":true,"live":true}'::jsonb,
    '["Todo lo incluido en Experience","AUREVIA LIVE: Control Center PREVIEW/PROGRAM","Pantalla gigante 1080p/4K con vinculación segura","Panel auxiliar DJ y programador de momentos (1 GB)"]'::jsonb,
    4
)
ON CONFLICT (code) DO NOTHING;

INSERT INTO public.commercial_addons (code, name, description, price_cop, addon_type, sort_order)
VALUES
('extra_storage_500mb', 'Almacenamiento Extra +500 MB', 'Amplía la capacidad de fotografías en alta calidad para tu evento.', 35000, 'extra_storage', 1),
('custom_monogram', 'Personalización Exclusiva & Monograma', 'Diseño editorial a medida de portada, paleta y monograma del evento.', 55000, 'custom_design', 2),
('remote_support_live', 'Acompañamiento Técnico Remoto en Vivo', 'Asistencia prioritaria durante el montaje de pantalla y prueba de sonido.', 80000, 'onsite_support', 3),
('extra_guests_100', 'Ampliación +100 Invitados', 'Aumenta el cupo autorizado para listas grandes o corporativas.', 40000, 'extra_guests', 4)
ON CONFLICT (code) DO NOTHING;

-- 3. CRM COMERCIAL BÁSICO (customers)
CREATE TABLE IF NOT EXISTS public.customers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    full_name TEXT NOT NULL CHECK (char_length(trim(full_name)) BETWEEN 2 AND 120),
    phone TEXT NOT NULL DEFAULT '',
    email TEXT NOT NULL DEFAULT '',
    city TEXT NOT NULL DEFAULT 'Colombia',
    event_type TEXT NOT NULL DEFAULT 'wedding',
    event_date_estimate DATE,
    status TEXT NOT NULL DEFAULT 'nuevo_contacto' CHECK (
        status IN (
            'nuevo_contacto',
            'cotizado',
            'en_negociacion',
            'contratado',
            'en_preparacion',
            'entregado',
            'finalizado',
            'cancelado'
        )
    ),
    notes TEXT NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_customers_owner_status ON public.customers(owner_id, status, created_at DESC);

CREATE TRIGGER trg_customers_updated_at
BEFORE UPDATE ON public.customers
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 4. COTIZACIONES (quotes, quote_items)
CREATE TABLE IF NOT EXISTS public.quotes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    customer_id UUID REFERENCES public.customers(id) ON DELETE SET NULL,
    quote_code TEXT NOT NULL UNIQUE DEFAULT ('AUR-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6))),
    contact_name TEXT NOT NULL DEFAULT '',
    contact_phone TEXT NOT NULL DEFAULT '',
    event_type TEXT NOT NULL DEFAULT 'wedding',
    event_date DATE,
    guest_count INTEGER NOT NULL DEFAULT 100 CHECK (guest_count >= 1),
    package_id UUID NOT NULL REFERENCES public.commercial_packages(id),
    package_price_cop INTEGER NOT NULL CHECK (package_price_cop >= 0),
    addons_total_cop INTEGER NOT NULL DEFAULT 0 CHECK (addons_total_cop >= 0),
    discount_cop INTEGER NOT NULL DEFAULT 0 CHECK (discount_cop >= 0),
    total_cop INTEGER NOT NULL CHECK (total_cop >= 0),
    status TEXT NOT NULL DEFAULT 'sent' CHECK (status IN ('draft', 'sent', 'accepted', 'expired')),
    notes TEXT NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.quote_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    quote_id UUID NOT NULL REFERENCES public.quotes(id) ON DELETE CASCADE,
    item_type TEXT NOT NULL CHECK (item_type IN ('package', 'addon')),
    reference_id UUID NOT NULL,
    label TEXT NOT NULL,
    unit_price_cop INTEGER NOT NULL,
    quantity INTEGER NOT NULL DEFAULT 1,
    subtotal_cop INTEGER NOT NULL
);

-- 5. PEDIDOS Y PAGOS MANUALES (orders, payments)
CREATE TABLE IF NOT EXISTS public.orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    customer_id UUID REFERENCES public.customers(id) ON DELETE SET NULL,
    quote_id UUID REFERENCES public.quotes(id) ON DELETE SET NULL,
    event_id UUID REFERENCES public.events(id) ON DELETE SET NULL,
    package_id UUID NOT NULL REFERENCES public.commercial_packages(id),
    agreed_total_cop INTEGER NOT NULL CHECK (agreed_total_cop >= 0),
    paid_total_cop INTEGER NOT NULL DEFAULT 0 CHECK (paid_total_cop >= 0),
    balance_cop INTEGER NOT NULL DEFAULT 0 CHECK (balance_cop >= 0),
    manual_cost_cop INTEGER NOT NULL DEFAULT 0 CHECK (manual_cost_cop >= 0),
    status TEXT NOT NULL DEFAULT 'pending_deposit' CHECK (
        status IN ('pending_deposit', 'confirmed', 'in_preparation', 'delivered', 'closed', 'cancelled')
    ),
    notes TEXT NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_orders_updated_at
BEFORE UPDATE ON public.orders
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.payments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
    amount_cop INTEGER NOT NULL CHECK (amount_cop > 0),
    payment_method TEXT NOT NULL CHECK (payment_method IN ('transferencia', 'nequi', 'daviplata', 'efectivo', 'otro')),
    reference_code TEXT NOT NULL DEFAULT '',
    receipt_path TEXT NOT NULL DEFAULT '',
    paid_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    notes TEXT NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. ACTIVACIÓN COMERCIAL DE MÓDULOS POR EVENTO (event_entitlements)
CREATE TABLE IF NOT EXISTS public.event_entitlements (
    event_id UUID PRIMARY KEY REFERENCES public.events(id) ON DELETE CASCADE,
    package_id UUID REFERENCES public.commercial_packages(id) ON DELETE SET NULL,
    max_guests INTEGER NOT NULL DEFAULT 100,
    storage_quota_bytes BIGINT NOT NULL DEFAULT 262144000,
    validity_days INTEGER NOT NULL DEFAULT 180,
    expires_at TIMESTAMPTZ,
    invite_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    guest_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    memories_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    play_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    live_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    updated_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. RLS ESTRICTO
ALTER TABLE public.commercial_packages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.commercial_addons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quotes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quote_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_entitlements ENABLE ROW LEVEL SECURITY;

-- Catálogo comercial legible por el público (sin exponer clientes ni pedidos)
CREATE POLICY "commercial_packages_public_select" ON public.commercial_packages
    FOR SELECT TO anon, authenticated USING (is_active = TRUE);

CREATE POLICY "commercial_packages_admin_all" ON public.commercial_packages
    FOR ALL TO authenticated
    USING (EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.role = 'superadmin'))
    WITH CHECK (EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.role = 'superadmin'));

CREATE POLICY "commercial_addons_public_select" ON public.commercial_addons
    FOR SELECT TO anon, authenticated USING (is_active = TRUE);

CREATE POLICY "commercial_addons_admin_all" ON public.commercial_addons
    FOR ALL TO authenticated
    USING (EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.role = 'superadmin'))
    WITH CHECK (EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.role = 'superadmin'));

-- CRM, Cotizaciones, Pedidos y Pagos estrictamente aislados por owner_id
CREATE POLICY "customers_owner_all" ON public.customers FOR ALL USING (owner_id = auth.uid()) WITH CHECK (owner_id = auth.uid());
CREATE POLICY "quotes_owner_all" ON public.quotes FOR ALL USING (owner_id = auth.uid()) WITH CHECK (owner_id = auth.uid());
CREATE POLICY "quote_items_owner_all" ON public.quote_items FOR ALL
    USING (EXISTS (SELECT 1 FROM public.quotes q WHERE q.id = quote_id AND q.owner_id = auth.uid()))
    WITH CHECK (EXISTS (SELECT 1 FROM public.quotes q WHERE q.id = quote_id AND q.owner_id = auth.uid()));
CREATE POLICY "orders_owner_all" ON public.orders FOR ALL USING (owner_id = auth.uid()) WITH CHECK (owner_id = auth.uid());
CREATE POLICY "payments_owner_all" ON public.payments FOR ALL USING (owner_id = auth.uid()) WITH CHECK (owner_id = auth.uid());
CREATE POLICY "event_entitlements_owner_all" ON public.event_entitlements FOR ALL USING (public.is_event_owner(event_id)) WITH CHECK (public.is_event_owner(event_id));

GRANT SELECT ON public.commercial_packages, public.commercial_addons TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.commercial_packages, public.commercial_addons TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.customers, public.quotes, public.quote_items, public.orders, public.payments, public.event_entitlements TO authenticated;

-- 8. RPCs DE COTIZACIÓN Y ACTIVACIÓN COMERCIAL EN SERVIDOR
CREATE OR REPLACE FUNCTION public.create_verified_quote(
    p_package_id UUID,
    p_addon_ids UUID[] DEFAULT ARRAY[]::UUID[],
    p_event_type TEXT DEFAULT 'wedding',
    p_event_date DATE DEFAULT NULL,
    p_guest_count INTEGER DEFAULT 100,
    p_contact_name TEXT DEFAULT '',
    p_contact_phone TEXT DEFAULT '',
    p_discount_cop INTEGER DEFAULT 0,
    p_customer_id UUID DEFAULT NULL
)
RETURNS JSONB AS $$
DECLARE
    v_pkg public.commercial_packages%ROWTYPE;
    v_addons_sum INTEGER := 0;
    v_discount INTEGER := GREATEST(0, COALESCE(p_discount_cop, 0));
    v_total INTEGER;
    v_quote public.quotes%ROWTYPE;
    v_addon RECORD;
BEGIN
    SELECT * INTO v_pkg FROM public.commercial_packages WHERE id = p_package_id AND is_active = TRUE;
    IF v_pkg.id IS NULL THEN
        RAISE EXCEPTION 'Paquete comercial no disponible.';
    END IF;

    -- Solo el propietario autenticado (no anónimo) puede aplicar descuentos manuales
    IF v_discount > 0 AND NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND is_anonymous = FALSE) THEN
        v_discount := 0;
    END IF;

    IF p_addon_ids IS NOT NULL AND array_length(p_addon_ids, 1) > 0 THEN
        SELECT COALESCE(SUM(price_cop), 0)::INTEGER INTO v_addons_sum
        FROM public.commercial_addons
        WHERE id = ANY(p_addon_ids) AND is_active = TRUE;
    END IF;

    v_total := GREATEST(0, v_pkg.price_cop + v_addons_sum - v_discount);

    INSERT INTO public.quotes (
        owner_id, customer_id, contact_name, contact_phone, event_type, event_date,
        guest_count, package_id, package_price_cop, addons_total_cop, discount_cop, total_cop
    ) VALUES (
        auth.uid(), p_customer_id, left(trim(COALESCE(p_contact_name, '')), 120), left(trim(COALESCE(p_contact_phone, '')), 40),
        p_event_type, p_event_date, GREATEST(1, COALESCE(p_guest_count, 100)),
        v_pkg.id, v_pkg.price_cop, v_addons_sum, v_discount, v_total
    )
    RETURNING * INTO v_quote;

    INSERT INTO public.quote_items (quote_id, item_type, reference_id, label, unit_price_cop, quantity, subtotal_cop)
    VALUES (v_quote.id, 'package', v_pkg.id, 'Paquete ' || v_pkg.name, v_pkg.price_cop, 1, v_pkg.price_cop);

    IF p_addon_ids IS NOT NULL AND array_length(p_addon_ids, 1) > 0 THEN
        FOR v_addon IN
            SELECT * FROM public.commercial_addons WHERE id = ANY(p_addon_ids) AND is_active = TRUE
        LOOP
            INSERT INTO public.quote_items (quote_id, item_type, reference_id, label, unit_price_cop, quantity, subtotal_cop)
            VALUES (v_quote.id, 'addon', v_addon.id, v_addon.name, v_addon.price_cop, 1, v_addon.price_cop);
        END LOOP;
    END IF;

    RETURN jsonb_build_object(
        'quote', to_jsonb(v_quote),
        'package_name', v_pkg.name,
        'total_cop', v_total
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE OR REPLACE FUNCTION public.register_manual_payment(
    p_order_id UUID,
    p_amount_cop INTEGER,
    p_payment_method TEXT,
    p_reference_code TEXT DEFAULT '',
    p_notes TEXT DEFAULT ''
)
RETURNS public.orders AS $$
DECLARE
    v_order public.orders%ROWTYPE;
    v_paid INTEGER;
BEGIN
    SELECT * INTO v_order FROM public.orders WHERE id = p_order_id FOR UPDATE;
    IF v_order.id IS NULL OR v_order.owner_id <> auth.uid() THEN
        RAISE EXCEPTION 'No autorizado.';
    END IF;

    INSERT INTO public.payments (
        owner_id, order_id, amount_cop, payment_method, reference_code, notes
    ) VALUES (
        auth.uid(), p_order_id, p_amount_cop, p_payment_method, COALESCE(p_reference_code, ''), COALESCE(p_notes, '')
    );

    SELECT COALESCE(SUM(amount_cop), 0)::INTEGER INTO v_paid
    FROM public.payments WHERE order_id = p_order_id;

    UPDATE public.orders
    SET
        paid_total_cop = v_paid,
        balance_cop = GREATEST(0, agreed_total_cop - v_paid),
        status = CASE WHEN v_paid > 0 AND status = 'pending_deposit' THEN 'confirmed' ELSE status END,
        updated_at = NOW()
    WHERE id = p_order_id
    RETURNING * INTO v_order;

    RETURN v_order;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE OR REPLACE FUNCTION public.activate_event_entitlements_from_package(
    p_event_id UUID,
    p_package_id UUID
)
RETURNS public.event_entitlements AS $$
DECLARE
    v_pkg public.commercial_packages%ROWTYPE;
    v_ent public.event_entitlements%ROWTYPE;
    v_invite BOOLEAN;
    v_guest BOOLEAN;
    v_memories BOOLEAN;
    v_play BOOLEAN;
    v_live BOOLEAN;
BEGIN
    IF NOT public.is_event_owner(p_event_id) THEN
        RAISE EXCEPTION 'No autorizado.';
    END IF;

    SELECT * INTO v_pkg FROM public.commercial_packages WHERE id = p_package_id;
    IF v_pkg.id IS NULL THEN
        RAISE EXCEPTION 'Paquete no encontrado.';
    END IF;

    v_invite := COALESCE((v_pkg.included_modules->>'invite')::BOOLEAN, TRUE);
    v_guest := COALESCE((v_pkg.included_modules->>'guest')::BOOLEAN, TRUE);
    v_memories := COALESCE((v_pkg.included_modules->>'memories')::BOOLEAN, FALSE);
    v_play := COALESCE((v_pkg.included_modules->>'play')::BOOLEAN, FALSE);
    v_live := COALESCE((v_pkg.included_modules->>'live')::BOOLEAN, FALSE);

    INSERT INTO public.event_entitlements (
        event_id, package_id, max_guests, storage_quota_bytes, validity_days, expires_at,
        invite_enabled, guest_enabled, memories_enabled, play_enabled, live_enabled, updated_by, updated_at
    ) VALUES (
        p_event_id, v_pkg.id, v_pkg.max_guests, v_pkg.storage_quota_bytes, v_pkg.validity_days,
        NOW() + make_interval(days => v_pkg.validity_days),
        v_invite, v_guest, v_memories, v_play, v_live, auth.uid(), NOW()
    )
    ON CONFLICT (event_id) DO UPDATE SET
        package_id = v_pkg.id,
        max_guests = v_pkg.max_guests,
        storage_quota_bytes = v_pkg.storage_quota_bytes,
        validity_days = v_pkg.validity_days,
        invite_enabled = v_invite,
        guest_enabled = v_guest,
        memories_enabled = v_memories,
        play_enabled = v_play,
        live_enabled = v_live,
        updated_by = auth.uid(),
        updated_at = NOW()
    RETURNING * INTO v_ent;

    -- Sincronizar cuotas en event_media_settings sin borrar fotos existentes
    UPDATE public.event_media_settings
    SET
        storage_quota_bytes = v_pkg.storage_quota_bytes,
        gallery_enabled = v_memories,
        guestbook_enabled = v_memories
    WHERE event_id = p_event_id;

    UPDATE public.events
    SET
        enabled_modules = jsonb_build_object(
            'rsvp', v_guest,
            'tables', v_guest,
            'gallery', v_memories,
            'guestbook', v_memories,
            'games', v_play,
            'big_screen', v_live
        ),
        updated_at = NOW()
    WHERE id = p_event_id;

    RETURN v_ent;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;
