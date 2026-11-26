# AUREVIA — Inventario Real de Base de Datos (PostgreSQL / Supabase)

Proyecto conectado: **`aurevia-platform`** (`xaqlpbtobdnqpooostfd`, PostgreSQL 17, 15 migraciones aplicadas).
Todas las tablas tienen **RLS (Row Level Security)** habilitado para aislar cada evento y cliente.

## 1. Núcleo y Plantillas (Fases 1 y 2)
| Tabla | Para qué sirve | Datos personales | Módulo |
| :--- | :--- | :--- | :--- |
| `profiles` | Perfiles de usuarios y rol (`superadmin`) | Email, nombre | Auth |
| `events` | Registro maestro multi-evento (slug, estado, fechas, `draft_config`, `published_config`) | No | Eventos |
| `event_security_settings` | Hash SHA-256 del PIN de acceso invitado | No | Seguridad |
| `event_guest_access` | Sesiones anónimas autorizadas por evento | `user_id` | Seguridad |
| `event_assets` | Portadas, logotipos y fotos del editor (`aurevia-private`) | No | Editor |
| `event_config_versions` | Historial de borradores y publicaciones | `created_by` | Editor |

## 2. Invitados, RSVP, Mesas y Check-in (Fase 3)
| Tabla | Para qué sirve | Datos personales | Módulo |
| :--- | :--- | :--- | :--- |
| `invitation_groups` | Familias o grupos invitados y cupo autorizado | Nombre grupo, tel, email | Invitados |
| `guests` | Integrantes por grupo, menores y notas alimentarias | Nombre, tel, email, dieta | Invitados/RSVP |
| `invitation_tokens` | Enlaces privados `?t=` con hash SHA-256 | No | Invitaciones |
| `rsvp_responses` | Estado de confirmación y consentimiento | Mensaje, consentimiento | RSVP |
| `event_tables` | Mesas del evento y capacidad | No | Mesas |
| `table_assignments` | Asignación de invitado a mesa | `guest_id` | Mesas |
| `check_ins` | Registro de ingreso en puerta | `guest_id` | Check-in |
| `check_in_audit_logs` | Auditoría de check-in y reversiones | `performed_by` | Check-in |
| `guest_token_attempts` | Rate-limit de tokens inválidos | Hash/IP/intento | Seguridad |

## 3. AUREVIA Memories (Fase 4)
| Tabla | Para qué sirve | Datos personales | Módulo |
| :--- | :--- | :--- | :--- |
| `event_media_settings` | Cuotas, vigencia, moderación y modo QR | No | Memories |
| `event_storage_usage` | Contador transaccional de bytes y fotos | No | Storage Manager |
| `media_uploads` | Sesiones de subida (`initiated`, `completed`, `expired`) | Nombre participante | Memories |
| `media` | Fotos colaborativas, estado de moderación y rutas | Nombre participante | Galería/Álbum |
| `media_variants` | Rutas `original` y `thumbnail` en Storage | No | Memories |
| `media_moderation_logs` | Bitácora de aprobaciones/rechazos | `performed_by` | Moderación |
| `messages` | Dedicatorias y firma manuscrita (`signature_data_url`) | Nombre autor | Dedicatorias |
| `album_favorites` | Fotos marcadas como favoritas por el dueño | `user_id` | Álbum |

## 4. AUREVIA PLAY (Fase 5)
| Tabla | Para qué sirve | Datos personales |
| :--- | :--- | :--- |
| `game_teams` | Equipos sincronizados desde `event_tables` | No |
| `activity_participants` | Participantes activos y su mesa | Alias (`display_name`) |
| `activities` | Juegos configurados (`draft`..`closed`) | No |
| `activity_rounds` | Rondas con reloj del servidor | No |
| `activity_live_state` | Estado en vivo publicado en Realtime | No |
| `score_transactions` | Libro mayor de puntos con `idempotency_key` | No |
| `activity_questions`, `activity_options`, `activity_responses` | Preguntas, respuestas ocultas al público y envíos | No |
| `photo_challenges`, `challenge_submissions` | Tablero Bingo 3×3 y misiones enviadas | No |
| `raffle_prizes`, `raffle_results` | Premios y ganadores de Ruleta VIP | `winner_label` |
| `song_requests`, `song_votes` | Cabina DJ y votos con límite | No |
| `buzzer_entries` | Pulsaciones con orden `server_seq` | No |
| `qr_stations`, `qr_station_claims` | Estaciones QR Hunter con token opaco | No |

## 5. AUREVIA LIVE (Fase 6)
| Tabla | Para qué sirve |
| :--- | :--- |
| `live_scenes` | Biblioteca de 15 tipos de escenas |
| `live_program_state` | Estado maestro PREVIEW vs PROGRAM + `revision` |
| `display_devices`, `display_pairing_tokens` | Pantallas vinculadas con código temporal de 6 dígitos |
| `live_timelines`, `live_timeline_items` | Programador del evento |
| `live_commands`, `live_audit_logs` | Avisos DJ → Director y bitácora |

## 6. Modelo Comercial & Entitlements (Fase 7)
| Tabla | Para qué sirve | Datos personales |
| :--- | :--- | :--- |
| `commercial_packages`, `commercial_addons` | Paquetes editables (`Essential`, `Memories`, `Experience`, `Signature`) | No |
| `customers` | CRM básico de clientes y estados | Nombre, tel, email, ciudad |
| `quotes`, `quote_items` | Cotizaciones verificadas en servidor (`AUR-*`) | Nombre y tel contacto |
| `orders`, `payments` | Contrataciones, anticipos manuales y costos | No |
| `event_entitlements` | Módulos y cuotas activas por evento | No |

## 7. Observación de Auditoría
- No se detectaron tablas duplicadas ni migraciones destructivas. Todas las tablas están enlazadas mediante `event_id` o `owner_id` y activas en los módulos de las Fases 1 a 7.
