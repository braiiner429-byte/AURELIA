-- Sincroniza el catálogo del cotizador con los tres precios de lanzamiento.
-- Conserva identificadores y los importes de órdenes y contratos existentes.
UPDATE public.commercial_packages AS package
SET price_cop = official.price_cop,
    updated_at = now()
FROM (VALUES
    ('essential', 50000),
    ('memories', 80000),
    ('experience', 130000)
) AS official(code, price_cop)
WHERE package.code = official.code
  AND package.price_cop IS DISTINCT FROM official.price_cop;
