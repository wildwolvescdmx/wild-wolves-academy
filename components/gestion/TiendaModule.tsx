'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Edit3,
  Package,
  Plus,
  ShoppingBag,
  ShoppingCart,
  TrendingUp,
} from 'lucide-react';
import {
  formatCurrencyMXN,
  generateId,
  getProductMargin,
  getSedeMap,
  getTodayLocal,
  isLowStock,
} from '@/lib/gestion/calculations';
import {
  CATEGORIAS_PRODUCTO,
  DEFAULT_STOCK_MINIMO,
  METODOS_PAGO_TIENDA,
  SEDE_IDS,
} from '@/lib/gestion/constants';
import type {
  CategoriaProducto,
  GestionDatabase,
  MetodoPago,
  MovimientoFinanza,
  ProductoTienda,
} from '@/lib/gestion/types';
import {
  EmptyState,
  FieldLabel,
  GlassCard,
  Modal,
  btnOrange,
  btnPrimary,
  btnSecondary,
  inputClass,
} from './ui';

interface TiendaModuleProps {
  db: GestionDatabase;
  selectedSedeId: string;
  onSaveProducto: (producto: ProductoTienda) => void;
  onRegisterSale: (params: {
    producto: ProductoTienda;
    cantidad: number;
    sedeId: string;
    alumnoId: string | null;
    metodoPago: MetodoPago;
    fecha: string;
  }) => void;
}

export function TiendaModule({
  db,
  selectedSedeId,
  onSaveProducto,
  onRegisterSale,
}: TiendaModuleProps) {
  const [filterCat, setFilterCat] = useState<string>('all');
  const [showInactive, setShowInactive] = useState(false);

  // Product modal
  const [prodModalOpen, setProdModalOpen] = useState(false);
  const [prodError, setProdError] = useState('');
  const [prodForm, setProdForm] = useState<{
    id: string;
    nombre: string;
    categoria_producto: CategoriaProducto;
    precio_costo: string;
    precio_venta: string;
    stock_actual: string;
    stock_minimo: string;
    sede_asignada: string;
    activo: boolean;
  }>({
    id: '',
    nombre: '',
    categoria_producto: 'Balones',
    precio_costo: '0',
    precio_venta: '0',
    stock_actual: '10',
    stock_minimo: String(DEFAULT_STOCK_MINIMO),
    sede_asignada: '',
    activo: true,
  });

  // 2-click POS quick sale state
  const [saleProduct, setSaleProduct] = useState<ProductoTienda | null>(null);
  const [saleQty, setSaleQty] = useState(1);
  const [saleSedeId, setSaleSedeId] = useState<string>(() =>
    selectedSedeId !== 'all'
      ? selectedSedeId
      : db.sedes.find((s) => s.id === SEDE_IDS.EDEN_JUVENTINO_ROSAS)?.id || db.sedes[0]?.id || ''
  );
  const [saleAlumnoId, setSaleAlumnoId] = useState<string>('');
  const [saleMetodo, setSaleMetodo] = useState<MetodoPago>('Efectivo');
  const [saleFecha, setSaleFecha] = useState(getTodayLocal());
  const [saleError, setSaleError] = useState('');

  const sedeMap = useMemo(() => getSedeMap(db.sedes), [db.sedes]);

  const visibleProducts = useMemo(() => {
    return db.productos_tienda
      .filter((p) => {
        if (!showInactive && !p.activo) return false;
        if (filterCat !== 'all' && p.categoria_producto !== filterCat) return false;
        if (selectedSedeId !== 'all' && p.sede_asignada && p.sede_asignada !== selectedSedeId) {
          return false;
        }
        return true;
      })
      .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  }, [db.productos_tienda, filterCat, showInactive, selectedSedeId]);

  const recentSales: MovimientoFinanza[] = useMemo(() => {
    return db.movimientos_finanzas
      .filter((m) => m.tipo === 'Ingreso' && m.origen === 'Tienda')
      .filter((m) => selectedSedeId === 'all' || m.sede_id === selectedSedeId)
      .sort((a, b) => b.fecha.localeCompare(a.fecha))
      .slice(0, 8);
  }, [db.movimientos_finanzas, selectedSedeId]);

  const inventoryStats = useMemo(() => {
    const active = db.productos_tienda.filter((p) => p.activo);
    const totalValorVenta = active.reduce(
      (sum, p) => sum + Number(p.precio_venta) * Number(p.stock_actual),
      0
    );
    const totalValorCosto = active.reduce(
      (sum, p) => sum + Number(p.precio_costo) * Number(p.stock_actual),
      0
    );
    const bajoStock = active.filter(isLowStock).length;
    return { totalValorVenta, totalValorCosto, bajoStock };
  }, [db.productos_tienda]);

  const openNewProduct = () => {
    setProdError('');
    setProdForm({
      id: '',
      nombre: '',
      categoria_producto: 'Balones',
      precio_costo: '',
      precio_venta: '',
      stock_actual: '10',
      stock_minimo: String(DEFAULT_STOCK_MINIMO),
      sede_asignada: selectedSedeId !== 'all' ? selectedSedeId : '',
      activo: true,
    });
    setProdModalOpen(true);
  };

  const openEditProduct = (p: ProductoTienda) => {
    setProdError('');
    setProdForm({
      id: p.id,
      nombre: p.nombre,
      categoria_producto: p.categoria_producto,
      precio_costo: String(p.precio_costo),
      precio_venta: String(p.precio_venta),
      stock_actual: String(p.stock_actual),
      stock_minimo: String(p.stock_minimo ?? DEFAULT_STOCK_MINIMO),
      sede_asignada: p.sede_asignada || '',
      activo: p.activo,
    });
    setProdModalOpen(true);
  };

  const handleSaveProd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!prodForm.nombre.trim()) {
      setProdError('Escribe el nombre del producto.');
      return;
    }
    const costo = Math.max(0, Number(prodForm.precio_costo) || 0);
    const venta = Math.max(0, Number(prodForm.precio_venta) || 0);
    const stock = Math.max(0, Math.round(Number(prodForm.stock_actual) || 0));
    const min = Math.max(0, Math.round(Number(prodForm.stock_minimo) || 0));

    onSaveProducto({
      id: prodForm.id || generateId(),
      nombre: prodForm.nombre.trim(),
      categoria_producto: prodForm.categoria_producto,
      precio_costo: costo,
      precio_venta: venta,
      stock_actual: stock,
      stock_minimo: min,
      sede_asignada: prodForm.sede_asignada || null,
      activo: prodForm.activo,
    });
    setProdModalOpen(false);
  };

  const openQuickSale = (p: ProductoTienda) => {
    setSaleError('');
    setSaleProduct(p);
    setSaleQty(1);
    setSaleSedeId(
      selectedSedeId !== 'all'
        ? selectedSedeId
        : p.sede_asignada ||
            db.sedes.find((s) => s.id === SEDE_IDS.EDEN_JUVENTINO_ROSAS)?.id ||
            db.sedes[0]?.id ||
            ''
    );
    setSaleAlumnoId('');
    setSaleMetodo('Efectivo');
    setSaleFecha(getTodayLocal());
  };

  const confirmSale = (e: React.FormEvent) => {
    e.preventDefault();
    if (!saleProduct) return;
    if (saleQty <= 0) {
      setSaleError('La cantidad debe ser al menos 1.');
      return;
    }
    if (saleQty > saleProduct.stock_actual) {
      setSaleError(`Stock insuficiente. Disponible: ${saleProduct.stock_actual}.`);
      return;
    }
    if (!saleSedeId) {
      setSaleError('Selecciona la sede donde se realizó la venta.');
      return;
    }

    onRegisterSale({
      producto: saleProduct,
      cantidad: saleQty,
      sedeId: saleSedeId,
      alumnoId: saleAlumnoId || null,
      metodoPago: saleMetodo,
      fecha: saleFecha,
    });
    setSaleProduct(null);
  };

  const formPreviewMargin = useMemo(() => {
    const c = Number(prodForm.precio_costo) || 0;
    const v = Number(prodForm.precio_venta) || 0;
    const diff = v - c;
    const pct = v > 0 ? (diff / v) * 100 : 0;
    return { diff, pct };
  }, [prodForm.precio_costo, prodForm.precio_venta]);

  return (
    <div className="space-y-4">
      {/* Header & Summary */}
      <GlassCard className="p-4 flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-[#FF6B00]/30">
        <div>
          <h1 className="text-xl font-black text-white flex items-center gap-2">
            <ShoppingBag className="h-5 w-5 text-[#FF6B00]" />
            Tienda Interna · Punto de Venta Rápido
          </h1>
          <p className="text-xs text-slate-300 mt-0.5">
            Monetización clave para EDEN Juventino Rosas (CDMX / GAM) y general. Cada venta descuenta
            stock y suma en Finanzas automáticamente.
          </p>
        </div>

        <button type="button" onClick={openNewProduct} className={btnOrange}>
          <Plus className="h-4 w-4" />
          Nuevo producto
        </button>
      </GlassCard>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-2xl border border-white/15 bg-[#111827] p-3.5">
          <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
            Valor inventario (venta)
          </span>
          <div className="mt-1 text-2xl font-black text-white">
            {formatCurrencyMXN(inventoryStats.totalValorVenta)}
          </div>
          <span className="text-xs text-emerald-300 font-semibold">
            Utilidad potencial:{' '}
            {formatCurrencyMXN(inventoryStats.totalValorVenta - inventoryStats.totalValorCosto)}
          </span>
        </div>

        <div className="rounded-2xl border border-white/15 bg-[#111827] p-3.5">
          <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
            Productos activos
          </span>
          <div className="mt-1 text-2xl font-black text-[#00D8FF]">
            {db.productos_tienda.filter((p) => p.activo).length}
          </div>
          <span className="text-xs text-slate-300">Catálogo disponible en cancha</span>
        </div>

        <div
          className={`rounded-2xl border p-3.5 ${
            inventoryStats.bajoStock > 0
              ? 'border-amber-400/70 bg-amber-500/15'
              : 'border-white/15 bg-[#111827]'
          }`}
        >
          <span className="text-[10px] font-black uppercase tracking-wider text-slate-300">
            Bajo stock
          </span>
          <div className="mt-1 text-2xl font-black text-amber-300">
            {inventoryStats.bajoStock}
          </div>
          <span className="text-xs text-amber-100">Productos por resurtir</span>
        </div>
      </div>

      {/* Category Filter */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setFilterCat('all')}
          className={`rounded-xl border px-3 py-2 text-xs font-black min-h-[38px] ${
            filterCat === 'all'
              ? 'border-[#FF6B00] bg-[#FF6B00]/25 text-white'
              : 'border-white/15 bg-[#111827] text-slate-300'
          }`}
        >
          Todos
        </button>
        {CATEGORIAS_PRODUCTO.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setFilterCat(cat)}
            className={`rounded-xl border px-3 py-2 text-xs font-bold min-h-[38px] ${
              filterCat === cat
                ? 'border-[#00D8FF] bg-[#00D8FF]/20 text-white'
                : 'border-white/15 bg-[#111827] text-slate-300 hover:text-white'
            }`}
          >
            {cat}
          </button>
        ))}
        <label className="ml-auto inline-flex items-center gap-2 text-xs font-bold text-slate-300 cursor-pointer">
          <input
            type="checkbox"
            checked={showInactive}
            onChange={(e) => setShowInactive(e.target.checked)}
            className="h-4 w-4 accent-[#00D8FF]"
          />
          Mostrar inactivos
        </label>
      </div>

      {/* Product Grid */}
      {visibleProducts.length === 0 ? (
        <EmptyState
          icon={<Package className="h-6 w-6" />}
          title="Sin productos en el catálogo"
          description="Agrega uniformes, balones, cuerdas, paracaídas, polainas, accesorios o bebidas para vender en 2 clics."
          action={
            <button type="button" onClick={openNewProduct} className={btnOrange}>
              <Plus className="h-4 w-4" />
              Agregar primer producto
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {visibleProducts.map((p) => {
            const { gananciaUnitaria, margenPct } = getProductMargin(p);
            const low = isLowStock(p);
            const sedeName = p.sede_asignada
              ? sedeMap.get(p.sede_asignada)?.nombre || 'Sede'
              : 'General';

            return (
              <GlassCard
                key={p.id}
                className={`p-4 flex flex-col justify-between gap-3 ${
                  low ? 'border-amber-400/70' : ''
                } ${!p.activo ? 'opacity-65' : ''}`}
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="inline-block rounded-md bg-white/10 px-2 py-0.5 text-[10px] font-black uppercase text-[#00D8FF]">
                        {p.categoria_producto}
                      </span>
                      <h3 className="mt-1 text-base font-black text-white leading-tight">
                        {p.nombre}
                      </h3>
                      <p className="text-[11px] font-semibold text-slate-400">
                        Sede: {sedeName}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => openEditProduct(p)}
                      className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/20 bg-white/5 text-slate-200 hover:bg-white/15"
                      aria-label={`Editar ${p.nombre}`}
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="grid grid-cols-3 gap-2 rounded-xl border border-white/10 bg-[#0B0F19]/80 p-2.5 text-center">
                    <div>
                      <div className="text-[10px] font-bold uppercase text-slate-400">Costo</div>
                      <div className="text-xs font-extrabold text-slate-200">
                        {formatCurrencyMXN(p.precio_costo)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] font-bold uppercase text-slate-400">Venta</div>
                      <div className="text-sm font-black text-white">
                        {formatCurrencyMXN(p.precio_venta)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] font-bold uppercase text-slate-400">Margen</div>
                      <div className="text-xs font-black text-emerald-300">
                        {margenPct.toFixed(0)}%
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-1 text-emerald-300 font-bold">
                      <TrendingUp className="h-3.5 w-3.5" />
                      +{formatCurrencyMXN(gananciaUnitaria)} / pza
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 font-black ${
                        p.stock_actual === 0
                          ? 'bg-[#E6007E]/25 text-pink-200'
                          : low
                            ? 'bg-amber-500/25 text-amber-200'
                            : 'bg-emerald-500/20 text-emerald-200'
                      }`}
                    >
                      {low && <AlertTriangle className="h-3 w-3" />}
                      Stock: {p.stock_actual}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={!p.activo || p.stock_actual <= 0}
                  onClick={() => openQuickSale(p)}
                  className={`${btnPrimary} w-full`}
                >
                  <ShoppingCart className="h-4 w-4" />
                  {p.stock_actual <= 0 ? 'Sin stock' : 'Vender rápido'}
                </button>
              </GlassCard>
            );
          })}
        </div>
      )}

      {/* Recent Store Sales */}
      {recentSales.length > 0 && (
        <GlassCard className="p-4">
          <h2 className="text-sm font-black uppercase tracking-wider text-slate-200 mb-3">
            Últimas ventas registradas
          </h2>
          <div className="space-y-2">
            {recentSales.map((s) => (
              <div
                key={s.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#0B0F19]/80 px-3 py-2 text-xs"
              >
                <div className="min-w-0">
                  <span className="font-black text-white">{s.concepto}</span>
                  <span className="ml-2 text-slate-400">
                    {s.fecha} · {s.sede_id ? sedeMap.get(s.sede_id)?.nombre : 'General'} ·{' '}
                    {s.metodo_pago}
                  </span>
                </div>
                <span className="font-black text-emerald-300">
                  +{formatCurrencyMXN(s.monto_total)}
                </span>
              </div>
            ))}
          </div>
        </GlassCard>
      )}

      {/* MODAL PRODUCTO */}
      <Modal
        open={prodModalOpen}
        title={prodForm.id ? 'Editar producto' : 'Nuevo producto en tienda'}
        subtitle="El margen de ganancia se calcula automáticamente."
        onClose={() => setProdModalOpen(false)}
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleSaveProd} className="space-y-4">
          {prodError && (
            <div className="flex items-center gap-2 rounded-xl border border-[#E6007E]/60 bg-[#E6007E]/15 p-3 text-xs font-bold text-pink-100">
              <AlertCircle className="h-4 w-4 shrink-0" />
              {prodError}
            </div>
          )}

          <div>
            <FieldLabel required>Nombre del producto</FieldLabel>
            <input
              type="text"
              value={prodForm.nombre}
              onChange={(e) => setProdForm((f) => ({ ...f, nombre: e.target.value }))}
              className={inputClass}
              placeholder="Ej. Balón #7 Exterior Wild Wolves"
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <FieldLabel required>Categoría</FieldLabel>
              <select
                value={prodForm.categoria_producto}
                onChange={(e) =>
                  setProdForm((f) => ({
                    ...f,
                    categoria_producto: e.target.value as CategoriaProducto,
                  }))
                }
                className={inputClass}
              >
                {CATEGORIAS_PRODUCTO.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <FieldLabel>Sede asignada</FieldLabel>
              <select
                value={prodForm.sede_asignada}
                onChange={(e) => setProdForm((f) => ({ ...f, sede_asignada: e.target.value }))}
                className={inputClass}
              >
                <option value="">General (ambas sedes)</option>
                {db.sedes.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.nombre}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <FieldLabel required>Precio costo (MXN)</FieldLabel>
              <input
                type="number"
                min={0}
                step="0.01"
                value={prodForm.precio_costo}
                onChange={(e) => setProdForm((f) => ({ ...f, precio_costo: e.target.value }))}
                className={inputClass}
                required
              />
            </div>
            <div>
              <FieldLabel required>Precio venta (MXN)</FieldLabel>
              <input
                type="number"
                min={0}
                step="0.01"
                value={prodForm.precio_venta}
                onChange={(e) => setProdForm((f) => ({ ...f, precio_venta: e.target.value }))}
                className={inputClass}
                required
              />
            </div>
          </div>

          <div className="rounded-xl border border-emerald-400/40 bg-emerald-500/10 px-3.5 py-2 text-xs font-bold text-emerald-100 flex items-center justify-between">
            <span>Ganancia automática por pieza:</span>
            <span className="text-sm font-black text-emerald-300">
              {formatCurrencyMXN(formPreviewMargin.diff)} ({formPreviewMargin.pct.toFixed(1)}%)
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <FieldLabel required>Stock actual</FieldLabel>
              <input
                type="number"
                min={0}
                value={prodForm.stock_actual}
                onChange={(e) => setProdForm((f) => ({ ...f, stock_actual: e.target.value }))}
                className={inputClass}
                required
              />
            </div>
            <div>
              <FieldLabel>Alerta bajo stock (mín.)</FieldLabel>
              <input
                type="number"
                min={0}
                value={prodForm.stock_minimo}
                onChange={(e) => setProdForm((f) => ({ ...f, stock_minimo: e.target.value }))}
                className={inputClass}
              />
            </div>
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={prodForm.activo}
              onChange={(e) => setProdForm((f) => ({ ...f, activo: e.target.checked }))}
              className="h-4 w-4 accent-[#00D8FF]"
            />
            Producto activo y visible en punto de venta
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setProdModalOpen(false)}
              className={btnSecondary}
            >
              Cancelar
            </button>
            <button type="submit" className={btnOrange}>
              Guardar producto
            </button>
          </div>
        </form>
      </Modal>

      {/* MODAL VENTA RÁPIDA (2 CLICS) */}
      <Modal
        open={Boolean(saleProduct)}
        title={`Vender: ${saleProduct?.nombre || ''}`}
        subtitle="Descuenta stock y registra el ingreso automáticamente en Finanzas."
        onClose={() => setSaleProduct(null)}
        maxWidth="max-w-lg"
      >
        {saleProduct && (
          <form onSubmit={confirmSale} className="space-y-4">
            {saleError && (
              <div className="rounded-xl border border-[#E6007E]/60 bg-[#E6007E]/15 p-3 text-xs font-bold text-pink-100">
                {saleError}
              </div>
            )}

            <div className="flex items-center justify-between rounded-xl border border-white/15 bg-[#111827] px-4 py-3">
              <div>
                <p className="text-xs text-slate-300">Precio unitario</p>
                <p className="text-lg font-black text-white">
                  {formatCurrencyMXN(saleProduct.precio_venta)}
                </p>
              </div>
              <div className="text-right">
                <p className="text-xs text-slate-300">Stock disponible</p>
                <p className="text-lg font-black text-[#00D8FF]">{saleProduct.stock_actual}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <FieldLabel required>Cantidad</FieldLabel>
                <input
                  type="number"
                  min={1}
                  max={saleProduct.stock_actual}
                  value={saleQty}
                  onChange={(e) => setSaleQty(Math.max(1, Number(e.target.value) || 1))}
                  className={inputClass}
                />
              </div>
              <div>
                <FieldLabel required>Fecha</FieldLabel>
                <input
                  type="date"
                  value={saleFecha}
                  onChange={(e) => setSaleFecha(e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>

            <div>
              <FieldLabel required>Sede de la venta</FieldLabel>
              <select
                value={saleSedeId}
                onChange={(e) => setSaleSedeId(e.target.value)}
                className={inputClass}
              >
                {db.sedes
                  .filter((s) => s.activa)
                  .map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.nombre} ({s.estado_region})
                    </option>
                  ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <FieldLabel>Método de pago</FieldLabel>
                <select
                  value={saleMetodo}
                  onChange={(e) => setSaleMetodo(e.target.value as MetodoPago)}
                  className={inputClass}
                >
                  {METODOS_PAGO_TIENDA.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <FieldLabel>Asociar alumno (opcional)</FieldLabel>
                <select
                  value={saleAlumnoId}
                  onChange={(e) => setSaleAlumnoId(e.target.value)}
                  className={inputClass}
                >
                  <option value="">Venta mostrador / público</option>
                  {db.alumnos
                    .filter((a) => a.activo)
                    .map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.nombre_completo}
                      </option>
                    ))}
                </select>
              </div>
            </div>

            <div className="rounded-xl border border-[#00D8FF]/50 bg-[#00D8FF]/15 px-4 py-3 flex items-center justify-between">
              <span className="text-sm font-black text-white">TOTAL A COBRAR</span>
              <span className="text-2xl font-black text-[#00D8FF]">
                {formatCurrencyMXN(saleProduct.precio_venta * saleQty)}
              </span>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setSaleProduct(null)}
                className={btnSecondary}
              >
                Cancelar
              </button>
              <button type="submit" className={btnPrimary}>
                <ShoppingCart className="h-4 w-4" />
                Confirmar venta
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
