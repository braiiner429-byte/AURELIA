import { useMemo, useState } from 'react';
import { Check, FolderOpen, Search, Shield, Sparkles, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import type { EventAssetWithUrl } from '@/features/events/api/eventsApi';

export interface SharedMediaResource {
  id: string;
  category: 'covers' | 'backgrounds' | 'ornaments' | 'screen';
  title: string;
  origin: 'Aurevia Editorial' | 'Plantilla';
  license: 'Uso autorizado dentro de AUREVIA';
  url: string;
}

const SHARED_MEDIA_CATALOG: SharedMediaResource[] = [
  {
    id: 'ed-hero',
    category: 'covers',
    title: 'Salón de Gala Marfil y Velas',
    origin: 'Aurevia Editorial',
    license: 'Uso autorizado dentro de AUREVIA',
    url: '/images/editorial/hero-celebration.jpg',
  },
  {
    id: 'ed-wedding',
    category: 'covers',
    title: 'Atardecer Romántico en Jardín',
    origin: 'Aurevia Editorial',
    license: 'Uso autorizado dentro de AUREVIA',
    url: '/images/editorial/demo-wedding-cover.jpg',
  },
  {
    id: 'ed-xv',
    category: 'covers',
    title: 'Gala Royal Esmeralda',
    origin: 'Aurevia Editorial',
    license: 'Uso autorizado dentro de AUREVIA',
    url: '/images/editorial/demo-xv-cover.jpg',
  },
  {
    id: 'ed-golden',
    category: 'covers',
    title: 'Brindis Golden Night',
    origin: 'Aurevia Editorial',
    license: 'Uso autorizado dentro de AUREVIA',
    url: '/images/editorial/demo-birthday-cover.jpg',
  },
  {
    id: 'ed-step2',
    category: 'backgrounds',
    title: 'Detalles Botánicos & Champaña',
    origin: 'Plantilla',
    license: 'Uso autorizado dentro de AUREVIA',
    url: '/images/steps/step-2-personalizamos.jpg',
  },
  {
    id: 'ed-step4',
    category: 'screen',
    title: 'Ambiente Cena con Velas',
    origin: 'Aurevia Editorial',
    license: 'Uso autorizado dentro de AUREVIA',
    url: '/images/steps/step-4-disfruta.jpg',
  },
];

interface MediaLibraryModalProps {
  open: boolean;
  onClose: () => void;
  privateAssets: EventAssetWithUrl[];
  referencedPaths: string[];
  onSelectPrivateAsset?: (storagePath: string) => void;
}

export function MediaLibraryModal({
  open,
  onClose,
  privateAssets,
  referencedPaths,
  onSelectPrivateAsset,
}: MediaLibraryModalProps) {
  const [tab, setTab] = useState<'private' | 'shared'>('private');
  const [search, setSearch] = useState('');

  const filteredShared = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return SHARED_MEDIA_CATALOG;
    return SHARED_MEDIA_CATALOG.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q),
    );
  }, [search]);

  const filteredPrivate = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return privateAssets;
    return privateAssets.filter(
      (a) =>
        a.asset_kind.toLowerCase().includes(q) ||
        a.storage_path.toLowerCase().includes(q),
    );
  }, [privateAssets, search]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
      <div className="flex max-h-[85vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-[#B99A61]/40 bg-[#FAF8F3] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#EDE5D8] bg-white px-6 py-4">
          <div className="flex items-center gap-2.5">
            <FolderOpen className="h-5 w-5 text-[#193B32]" />
            <div>
              <h3 className="font-serif text-xl font-semibold text-[#193B32]">
                Biblioteca Centralizada de Recursos
              </h3>
              <p className="text-[11px] text-[#585E58]">
                Archivos privados del evento (Supabase Storage) y recursos editoriales autorizados.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1.5 text-[#585E58] hover:bg-[#EDE5D8]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EDE5D8] bg-[#FDFCF9] px-6 py-3">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setTab('private')}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold ${
                tab === 'private'
                  ? 'bg-[#193B32] text-[#FAF8F3]'
                  : 'border border-[#EDE5D8] bg-white text-[#585E58]'
              }`}
            >
              <Shield className="h-3.5 w-3.5" />
              Privados del Evento ({privateAssets.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('shared')}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold ${
                tab === 'shared'
                  ? 'bg-[#193B32] text-[#FAF8F3]'
                  : 'border border-[#EDE5D8] bg-white text-[#585E58]'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5 text-[#B99A61]" />
              Catálogo Aurevia ({SHARED_MEDIA_CATALOG.length})
            </button>
          </div>

          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-[#585E58]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar recurso..."
              className="rounded-full border border-[#EDE5D8] bg-white py-1.5 pl-8 pr-3 text-xs"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {tab === 'private' ? (
            filteredPrivate.length === 0 ? (
              <p className="py-10 text-center text-xs text-[#585E58]">
                Aún no hay archivos privados subidos en este evento. Sube imágenes desde la pestaña «Portada y Fotos».
              </p>
            ) : (
              <div className="grid gap-4 sm:grid-cols-3">
                {filteredPrivate.map((asset) => {
                  const inUse = referencedPaths.includes(asset.storage_path);
                  return (
                    <div
                      key={asset.id}
                      className="overflow-hidden rounded-2xl border border-[#EDE5D8] bg-white shadow-sm"
                    >
                      {asset.signedUrl ? (
                        <img
                          src={asset.signedUrl}
                          alt={asset.asset_kind}
                          className="aspect-[4/3] w-full object-cover"
                        />
                      ) : (
                        <div className="flex aspect-[4/3] items-center justify-center bg-[#EDE5D8]/40 text-xs text-[#585E58]">
                          Archivo privado
                        </div>
                      )}
                      <div className="space-y-1.5 p-3 text-[11px]">
                        <div className="flex items-center justify-between">
                          <span className="font-bold uppercase text-[#193B32]">
                            {asset.asset_kind}
                          </span>
                          <span className="text-[#585E58]">
                            {(asset.file_size / 1024).toFixed(0)} KB
                          </span>
                        </div>
                        <p className="truncate text-[10px] text-[#585E58]">
                          {asset.storage_path}
                        </p>
                        <div className="flex items-center justify-between pt-1">
                          {inUse ? (
                            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-800">
                              <Check className="h-3 w-3" /> En uso
                            </span>
                          ) : (
                            <span className="text-[10px] text-[#585E58]">Disponible</span>
                          )}
                          {onSelectPrivateAsset && (
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                onSelectPrivateAsset(asset.storage_path);
                                onClose();
                              }}
                            >
                              Usar
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )
          ) : (
            <div className="grid gap-4 sm:grid-cols-3">
              {filteredShared.map((item) => (
                <div
                  key={item.id}
                  className="overflow-hidden rounded-2xl border border-[#EDE5D8] bg-white shadow-sm"
                >
                  <img
                    src={item.url}
                    alt={item.title}
                    className="aspect-[4/3] w-full object-cover"
                  />
                  <div className="space-y-1 p-3 text-[11px]">
                    <p className="font-semibold text-[#193B32]">{item.title}</p>
                    <p className="text-[10px] text-[#826735]">{item.origin}</p>
                    <p className="text-[10px] text-[#585E58]">{item.license}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
