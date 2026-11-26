import { useState, type FormEvent } from 'react';
import { Plus, Trash2, Users, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import type { MemberInput } from '@/features/guests/api/guestsApi';
import { groupFormSchema, type EnrichedInvitationGroup } from '@/types/rsvp.types';

interface GroupFormModalProps {
  initialGroup?: EnrichedInvitationGroup | null;
  isSubmitting: boolean;
  onClose: () => void;
  onSave: (
    groupValues: {
      group_name: string;
      group_type: 'individual' | 'family' | 'vip' | 'group';
      category_label: string;
      authorized_quota: number;
      contact_phone: string;
      contact_email: string;
      notes: string;
      is_test_data: boolean;
    },
    members: MemberInput[],
  ) => Promise<void>;
}

export function GroupFormModal({
  initialGroup,
  isSubmitting,
  onClose,
  onSave,
}: GroupFormModalProps) {
  const [groupName, setGroupName] = useState(initialGroup?.group_name ?? '');
  const [groupType, setGroupType] = useState<'individual' | 'family' | 'vip' | 'group'>(
    initialGroup?.group_type ?? 'family',
  );
  const [categoryLabel, setCategoryLabel] = useState(initialGroup?.category_label ?? 'General');
  const [authorizedQuota, setAuthorizedQuota] = useState(initialGroup?.authorized_quota ?? 2);
  const [contactPhone, setContactPhone] = useState(initialGroup?.contact_phone ?? '');
  const [contactEmail, setContactEmail] = useState(initialGroup?.contact_email ?? '');
  const [notes, setNotes] = useState(initialGroup?.notes ?? '');
  const [isTestData, setIsTestData] = useState(initialGroup?.is_test_data ?? false);

  const [members, setMembers] = useState<MemberInput[]>(() => {
    if (initialGroup && initialGroup.guests.length > 0) {
      return initialGroup.guests.map((g) => ({
        id: g.id,
        full_name: g.full_name,
        role_in_group: g.role_in_group,
        is_minor: g.is_minor,
        dietary_notes: g.dietary_notes,
        phone: g.phone,
        email: g.email,
      }));
    }
    return [{ full_name: '', role_in_group: 'primary', is_minor: false, dietary_notes: '' }];
  });

  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  function addMember() {
    setMembers((prev) => [
      ...prev,
      { full_name: '', role_in_group: 'companion', is_minor: false, dietary_notes: '' },
    ]);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorMsg(null);

    const parsed = groupFormSchema.safeParse({
      group_name: groupName,
      group_type: groupType,
      category_label: categoryLabel,
      authorized_quota: authorizedQuota,
      contact_phone: contactPhone,
      contact_email: contactEmail,
      notes,
      is_test_data: isTestData,
    });

    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message ?? 'Revisa los datos del grupo.');
      return;
    }

    const validMembers = members.filter((m) => m.full_name.trim().length >= 2);
    if (validMembers.length === 0) {
      setErrorMsg('Agrega al menos 1 invitado con nombre válido (mínimo 2 caracteres).');
      return;
    }

    if (validMembers.length > parsed.data.authorized_quota) {
      setErrorMsg(
        `El número de personas registradas (${validMembers.length}) supera los cupos autorizados (${parsed.data.authorized_quota}).`,
      );
      return;
    }

    try {
      await onSave(parsed.data, validMembers);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'No se pudo guardar el grupo.');
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/55 p-4 backdrop-blur-sm">
      <Card className="my-8 w-full max-w-2xl p-6">
        <div className="mb-4 flex items-center justify-between border-b border-champagne/25 pb-3">
          <div className="flex items-center gap-2 text-emeraldDeep">
            <Users className="h-5 w-5 text-champagne-dark" />
            <h3 className="font-serif text-2xl font-bold">
              {initialGroup ? 'Editar Invitación / Grupo' : 'Nueva Invitación / Grupo'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-graphite-muted hover:bg-ivory-muted"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              label="Nombre de la Invitación / Familia *"
              value={groupName}
              onChange={(e) => setGroupName(e.target.value)}
              placeholder="Ej. Familia Mendoza Restrepo"
            />
            <Input
              label="Categoría / Grupo"
              value={categoryLabel}
              onChange={(e) => setCategoryLabel(e.target.value)}
              placeholder="Ej. Familia Novia, Amigos, VIP"
            />
            <div className="space-y-1.5">
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-emeraldDeep">
                Tipo de Invitación
              </label>
              <select
                value={groupType}
                onChange={(e) =>
                  setGroupType(e.target.value as 'individual' | 'family' | 'vip' | 'group')
                }
                className="w-full rounded-xl border border-champagne/40 bg-ivory-soft px-3 py-2.5 text-sm"
              >
                <option value="individual">Individual</option>
                <option value="family">Familiar</option>
                <option value="vip">VIP</option>
                <option value="group">Grupo</option>
              </select>
            </div>
            <Input
              label="Cupos Autorizados *"
              type="number"
              min={1}
              max={25}
              value={authorizedQuota}
              onChange={(e) => setAuthorizedQuota(Number(e.target.value))}
            />
            <Input
              label="Teléfono de Contacto (Opcional)"
              value={contactPhone}
              onChange={(e) => setContactPhone(e.target.value)}
              placeholder="+57 300 000 0000"
            />
            <Input
              label="Correo Electrónico (Opcional)"
              type="email"
              value={contactEmail}
              onChange={(e) => setContactEmail(e.target.value)}
              placeholder="familia@ejemplo.com"
            />
            <div className="sm:col-span-2">
              <Input
                label="Notas Internas (Opcional)"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Alergias, observaciones VIP, prioridad..."
              />
            </div>
          </div>

          <div className="border-t border-champagne/25 pt-4">
            <div className="mb-3 flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-wider text-emeraldDeep">
                Integrantes ({members.length} / {authorizedQuota} cupos)
              </p>
              <Button type="button" variant="outline" size="sm" onClick={addMember}>
                <Plus className="h-3.5 w-3.5" />
                Añadir Integrante
              </Button>
            </div>

            <div className="max-h-60 space-y-2.5 overflow-y-auto pr-1">
              {members.map((m, idx) => (
                <div
                  key={m.id ?? `new-${idx}`}
                  className="grid gap-2 rounded-xl border border-champagne/30 bg-ivory-soft p-3 sm:grid-cols-12"
                >
                  <div className="sm:col-span-5">
                    <Input
                      label={idx === 0 ? 'Nombre completo *' : undefined}
                      placeholder="Nombre y apellido"
                      value={m.full_name}
                      onChange={(e) => {
                        const copy = [...members];
                        copy[idx] = { ...m, full_name: e.target.value };
                        setMembers(copy);
                      }}
                    />
                  </div>
                  <div className="sm:col-span-3">
                    {idx === 0 && (
                      <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-emeraldDeep">
                        Rol
                      </label>
                    )}
                    <select
                      value={m.role_in_group}
                      onChange={(e) => {
                        const copy = [...members];
                        copy[idx] = {
                          ...m,
                          role_in_group: e.target.value as 'primary' | 'companion',
                        };
                        setMembers(copy);
                      }}
                      className="w-full rounded-xl border border-champagne/40 bg-white px-2.5 py-2 text-xs"
                    >
                      <option value="primary">Titular</option>
                      <option value="companion">Acompañante</option>
                    </select>
                  </div>
                  <div className="flex items-center sm:col-span-3">
                    <label className="flex cursor-pointer items-center gap-1.5 text-[11px] font-semibold text-emeraldDeep">
                      <input
                        type="checkbox"
                        checked={m.is_minor}
                        onChange={(e) => {
                          const copy = [...members];
                          copy[idx] = { ...m, is_minor: e.target.checked };
                          setMembers(copy);
                        }}
                        className="h-3.5 w-3.5 accent-emeraldDeep"
                      />
                      Menor de edad
                    </label>
                  </div>
                  <div className="flex items-center justify-end sm:col-span-1">
                    {members.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setMembers(members.filter((_, i) => i !== idx))}
                        className="p-1 text-red-700 hover:text-red-900"
                        title="Quitar"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <label className="flex items-center gap-2 rounded-xl border border-amber-300/70 bg-amber-50/70 px-3 py-2 text-xs text-amber-900">
            <input
              type="checkbox"
              checked={isTestData}
              onChange={(e) => setIsTestData(e.target.checked)}
              className="h-4 w-4 accent-amber-700"
            />
            <span>Marcar registro como dato de prueba (`is_test_data = true`)</span>
          </label>

          {errorMsg && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs text-red-700">
              {errorMsg}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" variant="primary" isLoading={isSubmitting}>
              {initialGroup ? 'Guardar Cambios' : 'Crear Invitación'}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
