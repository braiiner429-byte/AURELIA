import { useState, type FormEvent } from 'react';
import { Copy, X } from 'lucide-react';
import { duplicateEventSchema, type EventRecord } from '@/types/event.types';
import { slugify } from '@/lib/utils';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';

interface DuplicateEventModalProps {
  sourceEvent: EventRecord;
  isSubmitting: boolean;
  onClose: () => void;
  onConfirm: (newSlug: string, newTitle: string) => Promise<void>;
}

export function DuplicateEventModal({
  sourceEvent,
  isSubmitting,
  onClose,
  onConfirm,
}: DuplicateEventModalProps) {
  const [newTitle, setNewTitle] = useState(`${sourceEvent.title} (Copia)`);
  const [newSlug, setNewSlug] = useState(`${sourceEvent.slug}-copia`);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorMsg(null);

    const parsed = duplicateEventSchema.safeParse({
      new_slug: newSlug,
      new_title: newTitle,
    });

    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message ?? 'Datos inválidos.');
      return;
    }

    try {
      await onConfirm(parsed.data.new_slug, parsed.data.new_title);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Error al duplicar el evento.');
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
      <Card className="w-full max-w-md p-6">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2 text-emeraldDeep">
            <Copy className="h-4 w-4 text-champagne-dark" />
            <h3 className="font-serif text-2xl font-bold">Duplicar Evento</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-graphite-muted hover:bg-ivory-muted"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mb-4 text-xs text-graphite-muted">
          Se copiará la configuración visual y los módulos de{' '}
          <strong className="text-emeraldDeep">{sourceEvent.title}</strong> en un nuevo borrador
          con UUID propio.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Nuevo Título *"
            value={newTitle}
            onChange={(e) => {
              setNewTitle(e.target.value);
              setNewSlug(slugify(e.target.value));
            }}
          />
          <Input
            label="Nuevo Slug Único *"
            value={newSlug}
            onChange={(e) => setNewSlug(slugify(e.target.value))}
            hint={`URL resultante: /e/${newSlug || 'nuevo-slug'}`}
          />

          {errorMsg && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {errorMsg}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" variant="primary" isLoading={isSubmitting}>
              Duplicar Ahora
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
