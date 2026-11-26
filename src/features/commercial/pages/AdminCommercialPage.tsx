import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  Briefcase,
  CreditCard,
  HardDrive,
  Package,
  Plus,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { useAuth } from '@/features/auth/AuthContext';
import { listMyEvents } from '@/features/events/api/eventsApi';
import {
  createCustomer,
  createOrder,
  fetchStorageAndCostMetrics,
  formatCop,
  linkOrderAndActivateEvent,
  listCommercialPackages,
  listCustomers,
  listOrders,
  registerManualPayment,
  updateCommercialPackage,
  updateCustomerStatus,
  type CommercialPackage,
  type CustomerStatus,
} from '@/features/commercial/api/commercialApi';

const CUSTOMER_STATUSES: CustomerStatus[] = [
  'nuevo_contacto',
  'cotizado',
  'en_negociacion',
  'contratado',
  'en_preparacion',
  'entregado',
  'finalizado',
  'cancelado',
];

export function AdminCommercialPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<'packages' | 'crm' | 'orders' | 'costs'>('packages');
  const [banner, setBanner] = useState<string | null>(null);

  // CRM form
  const [cName, setCName] = useState('');
  const [cPhone, setCPhone] = useState('');
  const [cEmail, setCEmail] = useState('');
  const [cCity, setCCity] = useState('Bogotá');

  // Order form
  const [oCustomerId, setOCustomerId] = useState('');
  const [oPackageId, setOPackageId] = useState('');
  const [oTotal, setOTotal] = useState(249900);
  const [oManualCost, setOManualCost] = useState(0);

  // Payment inline
  const [payAmount, setPayAmount] = useState(100000);
  const [payMethod, setPayMethod] = useState<'transferencia' | 'nequi' | 'daviplata' | 'efectivo'>(
    'nequi',
  );
  const [payRef, setPayRef] = useState('');
  const [activateEventId, setActivateEventId] = useState('');

  const packagesQuery = useQuery({
    queryKey: ['admin', 'commercial', 'packages'],
    queryFn: () => listCommercialPackages(true),
  });

  const customersQuery = useQuery({
    queryKey: ['admin', 'commercial', 'customers'],
    queryFn: listCustomers,
    enabled: tab === 'crm' || tab === 'orders',
  });

  const ordersQuery = useQuery({
    queryKey: ['admin', 'commercial', 'orders'],
    queryFn: listOrders,
    enabled: tab === 'orders',
  });

  const eventsQuery = useQuery({
    queryKey: ['events', 'list'],
    queryFn: listMyEvents,
    enabled: tab === 'orders',
  });

  const metricsQuery = useQuery({
    queryKey: ['admin', 'commercial', 'metrics'],
    queryFn: fetchStorageAndCostMetrics,
    enabled: tab === 'costs',
  });

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: ['admin', 'commercial'] });
  };

  const pkgMutation = useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: Partial<CommercialPackage> }) =>
      updateCommercialPackage(id, patch),
    onSuccess: () => {
      setBanner('Paquete comercial actualizado.');
      refresh();
    },
  });

  const customerMutation = useMutation({
    mutationFn: () =>
      createCustomer({
        owner_id: user!.id,
        full_name: cName,
        phone: cPhone,
        email: cEmail,
        city: cCity,
        event_type: 'wedding',
      }),
    onSuccess: () => {
      setCName('');
      setCPhone('');
      setCEmail('');
      setBanner('Cliente registrado en CRM.');
      refresh();
    },
  });

  const orderMutation = useMutation({
    mutationFn: () =>
      createOrder({
        owner_id: user!.id,
        customer_id: oCustomerId || null,
        package_id: oPackageId,
        agreed_total_cop: oTotal,
        manual_cost_cop: oManualCost,
      }),
    onSuccess: () => {
      setBanner('Orden de contratación creada.');
      refresh();
    },
  });

  return (
    <AdminLayout>
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <Link
              to="/admin"
              className="inline-flex items-center gap-1 text-xs font-semibold text-emeraldDeep hover:underline"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Volver al Dashboard
            </Link>
            <h1 className="mt-1 font-serif text-3xl font-bold text-emeraldDeep">
              Gestión Comercial, Paquetes &amp; Costos
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {[
            { id: 'packages', label: 'Paquetes y Precios', icon: Package },
            { id: 'crm', label: 'CRM Clientes', icon: Users },
            { id: 'orders', label: 'Pedidos, Pagos & Activación', icon: CreditCard },
            { id: 'costs', label: 'Almacenamiento y Márgenes', icon: HardDrive },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id as typeof tab)}
                className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition ${
                  tab === item.id
                    ? 'bg-emeraldDeep text-ivory'
                    : 'border border-sand bg-white text-graphite hover:bg-sand/40'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>

        {banner && (
          <div className="rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-900">
            {banner}
          </div>
        )}

        {/* TAB 1: PAQUETES */}
        {tab === 'packages' && (
          <div className="grid gap-4 md:grid-cols-2">
            {(packagesQuery.data ?? []).map((pkg) => (
              <Card key={pkg.id} className="p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="font-serif text-2xl font-bold text-emeraldDeep">{pkg.name}</h2>
                  <Badge tone={pkg.is_active ? 'emerald' : 'slate'}>
                    {pkg.is_active ? 'Activo' : 'Inactivo'}
                  </Badge>
                </div>
                <p className="text-xs text-graphite-muted">{pkg.tagline}</p>

                <div className="grid grid-cols-3 gap-2 text-xs">
                  <div>
                    <span className="text-graphite-muted">Precio COP</span>
                    <p className="font-mono font-bold text-emeraldDeep">{formatCop(pkg.price_cop)}</p>
                  </div>
                  <div>
                    <span className="text-graphite-muted">Invitados máx.</span>
                    <p className="font-mono font-bold">{pkg.max_guests}</p>
                  </div>
                  <div>
                    <span className="text-graphite-muted">Vigencia</span>
                    <p className="font-mono font-bold">{pkg.validity_days} días</p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 border-t border-sand pt-3">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      const next = window.prompt(
                        `Nuevo precio en COP para ${pkg.name}:`,
                        String(pkg.price_cop),
                      );
                      if (next && Number.isFinite(Number(next))) {
                        pkgMutation.mutate({ id: pkg.id, patch: { price_cop: Number(next) } });
                      }
                    }}
                  >
                    Editar Precio
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() =>
                      pkgMutation.mutate({ id: pkg.id, patch: { is_active: !pkg.is_active } })
                    }
                  >
                    {pkg.is_active ? 'Desactivar' : 'Activar'}
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )}

        {/* TAB 2: CRM BÁSICO */}
        {tab === 'crm' && (
          <div className="space-y-5">
            <Card className="p-5">
              <h2 className="font-serif text-xl font-bold text-emeraldDeep">Nuevo Cliente</h2>
              <form
                onSubmit={(e: FormEvent) => {
                  e.preventDefault();
                  customerMutation.mutate();
                }}
                className="mt-3 grid gap-3 sm:grid-cols-4"
              >
                <Input
                  label="Nombre completo"
                  value={cName}
                  onChange={(e) => setCName(e.target.value)}
                  required
                />
                <Input
                  label="WhatsApp / Teléfono"
                  value={cPhone}
                  onChange={(e) => setCPhone(e.target.value)}
                />
                <Input
                  label="Correo"
                  type="email"
                  value={cEmail}
                  onChange={(e) => setCEmail(e.target.value)}
                />
                <div className="flex items-end gap-2">
                  <Input
                    label="Ciudad"
                    value={cCity}
                    onChange={(e) => setCCity(e.target.value)}
                  />
                  <Button type="submit" variant="primary" size="sm">
                    <Plus className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </form>
            </Card>

            <Card className="p-5 space-y-2">
              <h2 className="font-serif text-xl font-bold text-emeraldDeep">
                Clientes Registrados ({customersQuery.data?.length ?? 0})
              </h2>
              {(customersQuery.data ?? []).map((c) => (
                <div
                  key={c.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-ivory-soft p-3 text-xs"
                >
                  <div>
                    <p className="font-bold text-emeraldDeep">
                      {c.full_name} · {c.city}
                    </p>
                    <p className="text-graphite-muted">
                      {c.phone} {c.email ? `· ${c.email}` : ''}
                    </p>
                  </div>
                  <select
                    value={c.status}
                    onChange={async (e) => {
                      await updateCustomerStatus(c.id, e.target.value as CustomerStatus);
                      refresh();
                    }}
                    className="rounded-lg border border-sand bg-white px-2.5 py-1.5 text-xs font-semibold"
                  >
                    {CUSTOMER_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st.replace('_', ' ')}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </Card>
          </div>
        )}

        {/* TAB 3: PEDIDOS, PAGOS MANUALES Y ACTIVACIÓN */}
        {tab === 'orders' && (
          <div className="space-y-5">
            <Card className="p-5">
              <h2 className="font-serif text-xl font-bold text-emeraldDeep">
                Registrar Contratación
              </h2>
              <form
                onSubmit={(e: FormEvent) => {
                  e.preventDefault();
                  orderMutation.mutate();
                }}
                className="mt-3 grid gap-3 sm:grid-cols-4"
              >
                <div>
                  <label className="mb-1 block text-xs font-semibold">Cliente</label>
                  <select
                    value={oCustomerId}
                    onChange={(e) => setOCustomerId(e.target.value)}
                    className="w-full rounded-xl border border-sand bg-white px-3 py-2 text-xs"
                  >
                    <option value="">Sin cliente asociado</option>
                    {(customersQuery.data ?? []).map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.full_name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold">Paquete</label>
                  <select
                    required
                    value={oPackageId}
                    onChange={(e) => {
                      setOPackageId(e.target.value);
                      const p = packagesQuery.data?.find((x) => x.id === e.target.value);
                      if (p) setOTotal(p.price_cop);
                    }}
                    className="w-full rounded-xl border border-sand bg-white px-3 py-2 text-xs"
                  >
                    <option value="">Seleccionar...</option>
                    {(packagesQuery.data ?? []).map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({formatCop(p.price_cop)})
                      </option>
                    ))}
                  </select>
                </div>

                <Input
                  label="Precio acordado (COP)"
                  type="number"
                  value={oTotal}
                  onChange={(e) => setOTotal(Number(e.target.value))}
                />

                <div className="flex items-end gap-2">
                  <Input
                    label="Costo manual (COP)"
                    type="number"
                    value={oManualCost}
                    onChange={(e) => setOManualCost(Number(e.target.value))}
                  />
                  <Button type="submit" variant="primary" size="sm">
                    Crear
                  </Button>
                </div>
              </form>
            </Card>

            <div className="space-y-3">
              {(ordersQuery.data ?? []).map((ord) => (
                <Card key={ord.id} className="p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-serif text-lg font-bold text-emeraldDeep">
                        {ord.commercial_packages?.name ?? 'Paquete'} ·{' '}
                        {ord.customers?.full_name ?? 'Cliente directo'}
                      </p>
                      <p className="text-xs text-graphite-muted">
                        Acordado: <strong>{formatCop(ord.agreed_total_cop)}</strong> · Pagado:{' '}
                        <strong>{formatCop(ord.paid_total_cop)}</strong> · Saldo:{' '}
                        <strong className="text-rose-700">{formatCop(ord.balance_cop)}</strong>
                      </p>
                    </div>
                    <Badge tone={ord.balance_cop === 0 ? 'emerald' : 'amber'}>{ord.status}</Badge>
                  </div>

                  {/* Registrar pago manual */}
                  <div className="flex flex-wrap items-center gap-2 border-t border-sand pt-3 text-xs">
                    <input
                      type="number"
                      value={payAmount}
                      onChange={(e) => setPayAmount(Number(e.target.value))}
                      className="w-28 rounded-lg border border-sand px-2.5 py-1.5"
                      placeholder="Abono COP"
                    />
                    <select
                      value={payMethod}
                      onChange={(e) => setPayMethod(e.target.value as typeof payMethod)}
                      className="rounded-lg border border-sand bg-white px-2.5 py-1.5"
                    >
                      <option value="nequi">Nequi</option>
                      <option value="daviplata">Daviplata</option>
                      <option value="transferencia">Transferencia</option>
                      <option value="efectivo">Efectivo</option>
                    </select>
                    <input
                      type="text"
                      value={payRef}
                      onChange={(e) => setPayRef(e.target.value)}
                      placeholder="Referencia"
                      className="w-32 rounded-lg border border-sand px-2.5 py-1.5"
                    />
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={async () => {
                        await registerManualPayment({
                          orderId: ord.id,
                          amountCop: payAmount,
                          paymentMethod: payMethod,
                          referenceCode: payRef,
                        });
                        setPayRef('');
                        setBanner('Pago manual registrado.');
                        refresh();
                      }}
                    >
                      Registrar Abono
                    </Button>

                    {/* Activar módulos en un evento */}
                    <select
                      value={activateEventId}
                      onChange={(e) => setActivateEventId(e.target.value)}
                      className="ml-auto rounded-lg border border-sand bg-white px-2.5 py-1.5"
                    >
                      <option value="">Activar en evento...</option>
                      {(eventsQuery.data ?? []).map((ev) => (
                        <option key={ev.id} value={ev.id}>
                          {ev.title}
                        </option>
                      ))}
                    </select>
                    <Button
                      variant="primary"
                      size="sm"
                      disabled={!activateEventId}
                      onClick={async () => {
                        await linkOrderAndActivateEvent(ord.id, activateEventId, ord.package_id);
                        setBanner('Módulos y cuotas activados en el evento.');
                        refresh();
                      }}
                    >
                      <ShieldCheck className="h-3.5 w-3.5" />
                      Activar Paquete
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        )}

        {/* TAB 4: COSTOS Y ALMACENAMIENTO */}
        {tab === 'costs' && metricsQuery.data && (
          <div className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-4">
              <Card className="p-4">
                <p className="text-[11px] uppercase text-graphite-muted">Ingresos Registrados (Real)</p>
                <p className="mt-1 font-serif text-2xl font-bold text-emeraldDeep">
                  {formatCop(metricsQuery.data.recordedRevenue)}
                </p>
              </Card>
              <Card className="p-4">
                <p className="text-[11px] uppercase text-graphite-muted">Costos Manuales (Real)</p>
                <p className="mt-1 font-serif text-2xl font-bold text-graphite">
                  {formatCop(metricsQuery.data.recordedCosts)}
                </p>
              </Card>
              <Card className="p-4">
                <p className="text-[11px] uppercase text-graphite-muted">Margen Bruto (Estimado)</p>
                <p className="mt-1 font-serif text-2xl font-bold text-champagne-dark">
                  {formatCop(metricsQuery.data.estimatedGrossMargin)}
                </p>
              </Card>
              <Card className="p-4">
                <p className="text-[11px] uppercase text-graphite-muted">Storage Total (Real)</p>
                <p className="mt-1 font-serif text-2xl font-bold text-emeraldDeep">
                  {(metricsQuery.data.totalUsedBytes / (1024 * 1024)).toFixed(2)} MB
                </p>
                <p className="text-[11px] text-graphite-muted">
                  {metricsQuery.data.totalMediaCount} fotografías
                </p>
              </Card>
            </div>

            <Card className="p-5">
              <h2 className="flex items-center gap-2 font-serif text-xl font-bold text-emeraldDeep">
                <Briefcase className="h-5 w-5 text-champagne-dark" />
                Uso de Almacenamiento por Evento
              </h2>
              <div className="mt-3 space-y-2 text-xs">
                {metricsQuery.data.perEventUsage.map((ev) => (
                  <div
                    key={ev.id}
                    className="flex items-center justify-between rounded-xl bg-ivory-soft px-3.5 py-2.5"
                  >
                    <span>
                      <strong>{ev.title}</strong> ({ev.status})
                    </span>
                    <span className="font-mono">
                      {ev.mediaCount} fotos · {(ev.usedBytes / (1024 * 1024)).toFixed(2)} MB
                    </span>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
