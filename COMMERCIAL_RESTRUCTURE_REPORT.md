# AUREVIA — Reestructuración de Planes Comerciales y Análisis de Rentabilidad

## 1. Validación de Funcionalidades Ofrecidas (Verificado en Código)
Todas las funcionalidades ofrecidas en los 4 paquetes están implementadas en la plataforma:
- **Invita ($49.900 COP):** Invitación editorial (`UniversalInvitationRenderer.tsx`), música (`AudioManager` / `AmbientAudioControl`), animaciones y aperturas (`EventIntroOverlay.tsx`), confirmación por familia (`EventRSVP.tsx`), ubicación Maps/Waze (`EventLocation.tsx`).
- **Recuerda ($119.900 COP):** Todo lo anterior + fotografías QR (`MemoriesPortalPage.tsx`), dedicatorias y firmas (`GuestbookSection.tsx`, `SignatureCanvas.tsx`), imprimibles QR (`AdminPrintablesPage.tsx`), álbum descargable ZIP (`AdminPrivateAlbumPage.tsx`, `AdminStorageManagerPage.tsx`).
- **Celebra ($199.900 COP — Recomendado):** Todo lo anterior + mesas (`TablesManagerTab.tsx`), control de ingreso QR (`ReceptionCheckInPage.tsx`), juegos (`TriviaLiveView`, `PhotoBingoView`, `VipRaffleView`, `TableBattleView`, `LiveBuzzerView`, `QrHunterView`), cabina DJ (`DjBoothView.tsx`) y clasificación (`EventRankingPage.tsx`).
- **Impresiona ($349.900 COP):** Todo lo anterior + pantalla gigante (`BigScreenPage.tsx`), mosaico fotográfico, director digital (`AdminLiveControlCenterPage.tsx`), premiaciones, escenas audiovisuales (`SceneRenderer.tsx`) y cuenta regresiva.

---

## 2. Límites, Vigencias y Condiciones Comerciales
| Paquete | Precio COP | Invitados máx. | Almacenamiento | Galería post-evento | Entrega | Ajustes |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Invita** | $49.900 | 100 | Portada (250 MB) | N/A (90 días invitación) | 24–48 h hábiles | 2 rondas |
| **Recuerda** | $119.900 | 150 | 2 GB | 30 días | 24–48 h hábiles | 2 rondas |
| **Celebra** *(Recomendado)* | $199.900 | 200 | 4 GB | 60 días | 48 h hábiles | 3 rondas |
| **Impresiona** | $349.900 | 300 | 8 GB | 90 días | 48–72 h hábiles | 3 rondas + 1 sesión técnica |

**Exclusiones explícitas:** Ningún paquete incluye televisores, proyectores, pantallas LED físicas, DJ presencial, impresiones en papel ni operadores presenciales. No se ofrece almacenamiento ilimitado.

---

## 3. Análisis de Rentabilidad Estimada por Evento (COP)
Estimación unitaria considerando uso promedio de Supabase Storage (con optimización previa en navegador `optimizeImageForMobile`), transferencia CDN/egress, consultas Realtime y costo operativo de configuración:

| Paquete | Ingreso | Costo estimado (infraestructura + preparación) | Margen neto estimado | Rentabilidad % |
| :--- | :---: | :---: | :---: | :---: |
| **Invita** | $49.900 | ~$14.000 | ~$35.900 | **72 %** |
| **Recuerda** | $119.900 | ~$26.000 | ~$93.900 | **78 %** |
| **Celebra** | $199.900 | ~$39.000 | ~$160.900 | **80 %** |
| **Impresiona** | $349.900 | ~$68.000 | ~$281.000 | **80 %** |

---

## 4. Servicios Independientes, Dependencias y Promociones
- **Crea tu propia experiencia:** Permite contratar módulos sueltos sin obligación de invitación digital, valida dependencias (ej. *Pantalla gigante* requiere *Fotografías QR* o *Juegos*, y los complementos de almacenamiento/vigencia requieren *Fotografías QR*) y recomienda automáticamente el paquete cuando sale más económico.
- **Promociones:** Configurables desde **Administración → Gestión Comercial → Servicios y Promociones**. Todas se crean desactivadas (`authorized: false`) y solo se aplican cuando el administrador las autoriza manualmente.
