-- ==============================================================================
-- AUREVIA — REESTRUCTURACIÓN DE PLANES COMERCIALES
-- ==============================================================================
-- Actualiza nombres, precios y cuotas de los 4 paquetes existentes sin alterar
-- UUIDs ni contratos/órdenes previas.
-- ==============================================================================

UPDATE public.commercial_packages
SET
    name = 'Invita',
    tagline = 'Tu invitación digital elegante con música, animaciones y confirmaciones.',
    price_cop = 49900,
    max_guests = 100,
    storage_quota_bytes = 262144000,
    validity_days = 90,
    included_modules = '{"invite":true,"guest":true,"memories":false,"play":false,"live":false}'::jsonb,
    features = '["Invitación digital personalizada con tu historia y fotos","Música ambiental opcional y animaciones suaves","Confirmación de asistencia por familia desde WhatsApp","Ubicación directa en Google Maps y Waze","Hasta 100 invitados y 2 rondas de ajustes"]'::jsonb,
    updated_at = NOW()
WHERE code = 'essential';

UPDATE public.commercial_packages
SET
    name = 'Recuerda',
    tagline = 'Invitación completa más fotografías compartidas y dedicatorias.',
    price_cop = 119900,
    max_guests = 150,
    storage_quota_bytes = 2147483648,
    validity_days = 120,
    included_modules = '{"invite":true,"guest":true,"memories":true,"play":false,"live":false}'::jsonb,
    features = '["Todo lo incluido en Invita","Fotografías colaborativas con QR por mesa","Libro de dedicatorias con mensajes y firmas","Tarjetas QR imprimibles y álbum descargable","Hasta 150 invitados, 2 GB y 30 días de galería tras el evento"]'::jsonb,
    updated_at = NOW()
WHERE code = 'memories';

UPDATE public.commercial_packages
SET
    name = 'Celebra',
    tagline = 'Suma organización de mesas, control de ingreso, juegos y cabina DJ.',
    price_cop = 199900,
    max_guests = 200,
    storage_quota_bytes = 4294967296,
    validity_days = 150,
    included_modules = '{"invite":true,"guest":true,"memories":true,"play":true,"live":false}'::jsonb,
    features = '["Todo lo incluido en Recuerda","Organización de mesas y control de ingreso QR","Todos los juegos, cabina DJ y clasificación por mesas","Hasta 200 invitados, 4 GB y 60 días de galería tras el evento"]'::jsonb,
    updated_at = NOW()
WHERE code = 'experience';

UPDATE public.commercial_packages
SET
    name = 'Impresiona',
    tagline = 'Experiencia total con pantalla gigante, director digital y preparación técnica.',
    price_cop = 349900,
    max_guests = 300,
    storage_quota_bytes = 8589934592,
    validity_days = 180,
    included_modules = '{"invite":true,"guest":true,"memories":true,"play":true,"live":true}'::jsonb,
    features = '["Todo lo incluido en Celebra","Pantalla gigante con mosaico fotográfico y premiaciones","Director digital de escenas audiovisuales y cuenta regresiva","1 sesión virtual de preparación técnica","Hasta 300 invitados, 8 GB y 90 días de galería tras el evento"]'::jsonb,
    updated_at = NOW()
WHERE code = 'signature';
