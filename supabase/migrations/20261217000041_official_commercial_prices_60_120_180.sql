-- Actualiza el catálogo comercial a los nuevos precios oficiales (Invita $60.000, Recuerda $120.000, Celebra $180.000 COP).
-- Conserva identificadores y los importes de órdenes y contratos ya existentes.
UPDATE public.commercial_packages AS package
SET price_cop = official.price_cop,
    updated_at = now()
FROM (VALUES
    ('essential', 60000),
    ('memories', 120000),
    ('experience', 180000)
) AS official(code, price_cop)
WHERE package.code = official.code
  AND package.price_cop IS DISTINCT FROM official.price_cop;
