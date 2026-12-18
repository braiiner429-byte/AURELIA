# Instrucciones permanentes de Aurevia

- Responder y documentar siempre en español de Colombia. Conservar los nombres técnicos y comandos originales cuando corresponda.
- Usar UTF-8 para textos, archivos y datos.
- Consultar primero `SESSION_STATUS.md`, `AUREVIA_MASTER_PLAN.md` y `DATABASE_STATUS.md`; aprovechar la documentación existente y evitar repetir auditorías.
- Preservar cambios locales y respaldos. Mantener la rama `feat/aurevia-play-individual`.
- Trabajar exclusivamente en local y en `aurevia-dev` (`qyjiqluwzhkyiwvfwepe`) para tareas de Play. Verificar el proyecto y el destino antes de cualquier escritura remota.
- No modificar `aurevia-platform`, no publicar en Netlify, no cambiar credenciales, ni ejecutar acciones destructivas sin autorización explícita.
- Mantener mínimo privilegio, RLS y aislamiento entre eventos. Supabase es la fuente oficial de progreso y puntuación.
- Conservar los contratos de RSVP, invitaciones, Studio, Social y Photo Live. Reutilizar módulos existentes.
- Ejecutar TypeScript, compilación y pruebas pertinentes por bloque; registrar resultados comprobados y pendientes.
- No incluir secretos en el chat, archivos versionados ni registros.
