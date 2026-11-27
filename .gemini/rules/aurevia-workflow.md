---
description: Reglas permanentes de flujo de desarrollo, pruebas locales, GitHub y control de créditos Netlify para AUREVIA
---

# Reglas Permanentes de Trabajo — AUREVIA

1. **Desarrollo local primero:** Realizar y verificar todos los cambios localmente (`npm run typecheck`, `npm run build`, `npm run dev:lan` / `npm run preview:lan`) antes de cualquier publicación.
2. **Prohibido desplegar a producción sin autorización:** Nunca ejecutar `netlify deploy --prod` ni publicar cambios individuales automáticamente. Solicitar autorización explícita del usuario antes de cualquier despliegue.
3. **Agrupar en versiones estables:** Guardar avances en GitHub mediante ramas de desarrollo (no empujar cambios sin validar a producción) y agrupar en versiones estables antes de usar Deploy Previews o Branch Deploys en Netlify Personal.
4. **Entornos aislados:** Mantener datos y sesiones de demostración aislados de los clientes reales.
5. **Creación dinámica de eventos:** Las nuevas invitaciones creadas desde `/admin` se resuelven dinámicamente desde Supabase (`/:slug`, `/e/:slug`) sin requerir nuevos despliegues en Netlify.
6. **Presupuesto y arquitectura:** No contratar servicios externos, no activar recargas automáticas, no eliminar sitios publicados y mantener Supabase como almacenamiento y base de datos.
