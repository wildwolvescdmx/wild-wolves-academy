'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Edit3,
  Eye,
  MessageCircle,
  Plus,
  RotateCcw,
  Search,
  Settings2,
  Tags,
  Trash2,
  UserCheck,
  Users,
} from 'lucide-react';
import {
  buildWhatsAppLink,
  calculateAgeFromBirthDate,
  formatShortDateEs,
  generateId,
  getCategoriaMap,
  getEffectiveAge,
  getSedeMap,
} from '@/lib/gestion/calculations';
import { CLASS_PRICE_PRESETS, RAMAS } from '@/lib/gestion/constants';
import type { Alumno, Categoria, GestionDatabase, RamaCategoria, Sede } from '@/lib/gestion/types';
import { SedeBadges } from './BrandAssets';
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

interface AlumnosModuleProps {
  db: GestionDatabase;
  selectedSedeId: string;
  onSaveAlumno: (alumno: Alumno) => void;
  onToggleAlumnoActivo: (alumno: Alumno) => void;
  onSaveCategoria: (categoria: Categoria) => void;
  onDeleteCategoria: (categoriaId: string) => void;
  onSaveSede: (sede: Sede) => void;
}

const EMPTY_ALUMNO_FORM = (defaultSedeId: string, defaultCatId: string) => ({
  id: '',
  sede_id: defaultSedeId,
  categoria_id: defaultCatId,
  nombre_completo: '',
  fecha_nacimiento: '',
  edad: '',
  telefono_alumno: '',
  nombre_padre_tutor: '',
  telefono_padre_tutor: '',
  notas_medicas_o_emergencia: '',
  activo: true,
});

export function AlumnosModule({
  db,
  selectedSedeId,
  onSaveAlumno,
  onToggleAlumnoActivo,
  onSaveCategoria,
  onDeleteCategoria,
  onSaveSede,
}: AlumnosModuleProps) {
  const [subTab, setSubTab] = useState<'alumnos' | 'categorias' | 'sedes'>('alumnos');

  // Filters
  const [search, setSearch] = useState('');
  const [filterSede, setFilterSede] = useState<string>('global');
  const [filterCategoria, setFilterCategoria] = useState<string>('all');
  const [filterRama, setFilterRama] = useState<string>('all');
  const [filterEdad, setFilterEdad] = useState<string>('all');
  const [filterEstado, setFilterEstado] = useState<'activos' | 'inactivos' | 'todos'>('activos');

  // Modals
  const [alumnoModalOpen, setAlumnoModalOpen] = useState(false);
  const [detailAlumno, setDetailAlumno] = useState<Alumno | null>(null);
  const [categoriaModalOpen, setCategoriaModalOpen] = useState(false);
  const [formError, setFormError] = useState('');

  const defaultSedeId =
    selectedSedeId !== 'all' ? selectedSedeId : db.sedes[0]?.id || '';
  const defaultCatId = db.categorias[0]?.id || '';

  const [alumnoForm, setAlumnoForm] = useState(() =>
    EMPTY_ALUMNO_FORM(defaultSedeId, defaultCatId)
  );
  const [catForm, setCatForm] = useState<{
    id: string;
    nombre: string;
    rama: RamaCategoria;
    edad_min: string;
    edad_max: string;
    activa: boolean;
  }>({
    id: '',
    nombre: '',
    rama: 'Mixta',
    edad_min: '6',
    edad_max: '12',
    activa: true,
  });

  const sedeMap = useMemo(() => getSedeMap(db.sedes), [db.sedes]);
  const catMap = useMemo(() => getCategoriaMap(db.categorias), [db.categorias]);

  const effectiveSedeFilter = filterSede === 'global' ? selectedSedeId : filterSede;

  const filteredAlumnos = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.alumnos
      .filter((a) => {
        if (filterEstado === 'activos' && !a.activo) return false;
        if (filterEstado === 'inactivos' && a.activo) return false;
        if (effectiveSedeFilter !== 'all' && a.sede_id !== effectiveSedeFilter) return false;
        if (filterCategoria !== 'all' && a.categoria_id !== filterCategoria) return false;

        const cat = catMap.get(a.categoria_id);
        if (filterRama !== 'all' && cat?.rama !== filterRama) return false;

        const age = getEffectiveAge(a);
        if (filterEdad === '0-11' && (age === null || age > 11)) return false;
        if (filterEdad === '12-17' && (age === null || age < 12 || age > 17)) return false;
        if (filterEdad === '18-39' && (age === null || age < 18 || age > 39)) return false;
        if (filterEdad === '40+' && (age === null || age < 40)) return false;

        if (q) {
          const hay = [
            a.nombre_completo,
            a.nombre_padre_tutor,
            a.telefono_alumno,
            a.telefono_padre_tutor,
            cat?.nombre || '',
          ]
            .join(' ')
            .toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((x, y) => x.nombre_completo.localeCompare(y.nombre_completo, 'es'));
  }, [
    db.alumnos,
    search,
    effectiveSedeFilter,
    filterCategoria,
    filterRama,
    filterEdad,
    filterEstado,
    catMap,
  ]);

  const openNewAlumno = () => {
    setFormError('');
    setAlumnoForm(EMPTY_ALUMNO_FORM(defaultSedeId, defaultCatId));
    setAlumnoModalOpen(true);
  };

  const openEditAlumno = (a: Alumno) => {
    setFormError('');
    setAlumnoForm({
      id: a.id,
      sede_id: a.sede_id,
      categoria_id: a.categoria_id,
      nombre_completo: a.nombre_completo,
      fecha_nacimiento: a.fecha_nacimiento || '',
      edad: a.edad !== null && a.edad !== undefined ? String(a.edad) : '',
      telefono_alumno: a.telefono_alumno || '',
      nombre_padre_tutor: a.nombre_padre_tutor || '',
      telefono_padre_tutor: a.telefono_padre_tutor || '',
      notas_medicas_o_emergencia: a.notas_medicas_o_emergencia || '',
      activo: a.activo,
    });
    setAlumnoModalOpen(true);
  };

  const handleAlumnoSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!alumnoForm.nombre_completo.trim()) {
      setFormError('Escribe el nombre completo del alumno.');
      return;
    }
    if (!alumnoForm.sede_id || !alumnoForm.categoria_id) {
      setFormError('Selecciona una sede y una categoría.');
      return;
    }

    const parsedEdad =
      alumnoForm.edad.trim() !== ''
        ? Math.max(0, Math.min(120, Math.round(Number(alumnoForm.edad))))
        : calculateAgeFromBirthDate(alumnoForm.fecha_nacimiento || null);

    const record: Alumno = {
      id: alumnoForm.id || generateId(),
      sede_id: alumnoForm.sede_id,
      categoria_id: alumnoForm.categoria_id,
      nombre_completo: alumnoForm.nombre_completo.trim(),
      edad: Number.isFinite(parsedEdad as number) ? (parsedEdad as number) : null,
      fecha_nacimiento: alumnoForm.fecha_nacimiento || null,
      telefono_alumno: alumnoForm.telefono_alumno.trim(),
      nombre_padre_tutor: alumnoForm.nombre_padre_tutor.trim(),
      telefono_padre_tutor: alumnoForm.telefono_padre_tutor.trim(),
      notas_medicas_o_emergencia: alumnoForm.notas_medicas_o_emergencia.trim(),
      activo: alumnoForm.activo,
    };

    onSaveAlumno(record);
    setAlumnoModalOpen(false);
    if (detailAlumno?.id === record.id) setDetailAlumno(record);
  };

  const openNewCategoria = () => {
    setFormError('');
    setCatForm({
      id: '',
      nombre: '',
      rama: 'Mixta',
      edad_min: '6',
      edad_max: '12',
      activa: true,
    });
    setCategoriaModalOpen(true);
  };

  const openEditCategoria = (c: Categoria) => {
    setFormError('');
    setCatForm({
      id: c.id,
      nombre: c.nombre,
      rama: c.rama,
      edad_min: String(c.edad_min),
      edad_max: String(c.edad_max),
      activa: c.activa,
    });
    setCategoriaModalOpen(true);
  };

  const handleCategoriaSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!catForm.nombre.trim()) {
      setFormError('Escribe el nombre de la categoría.');
      return;
    }
    const minAge = Math.max(0, Number(catForm.edad_min) || 0);
    const maxAge = Math.max(minAge, Number(catForm.edad_max) || minAge);

    onSaveCategoria({
      id: catForm.id || generateId(),
      nombre: catForm.nombre.trim(),
      rama: catForm.rama,
      edad_min: minAge,
      edad_max: maxAge,
      activa: catForm.activa,
    });
    setCategoriaModalOpen(false);
  };

  const detailStats = useMemo(() => {
    if (!detailAlumno) return null;
    const records = db.asistencias
      .filter((a) => a.alumno_id === detailAlumno.id)
      .sort((x, y) => y.fecha.localeCompare(x.fecha));
    const presentes = records.filter((r) => r.presente).length;
    const faltas = records.filter((r) => !r.presente).length;
    return { records: records.slice(0, 8), presentes, faltas };
  }, [detailAlumno, db.asistencias]);

  return (
    <div className="space-y-4">
      {/* Sub-navigation */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="inline-flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSubTab('alumnos')}
            className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-black min-h-[42px] transition ${
              subTab === 'alumnos'
                ? 'border-[#00D8FF] bg-[#00D8FF]/20 text-white'
                : 'border-white/15 bg-[#111827] text-slate-300 hover:text-white'
            }`}
          >
            <Users className="h-4 w-4" />
            Alumnos ({db.alumnos.filter((a) => a.activo).length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('categorias')}
            className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-black min-h-[42px] transition ${
              subTab === 'categorias'
                ? 'border-[#FF6B00] bg-[#FF6B00]/20 text-white'
                : 'border-white/15 bg-[#111827] text-slate-300 hover:text-white'
            }`}
          >
            <Tags className="h-4 w-4" />
            Categorías ({db.categorias.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('sedes')}
            className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-black min-h-[42px] transition ${
              subTab === 'sedes'
                ? 'border-[#E6007E] bg-[#E6007E]/20 text-white'
                : 'border-white/15 bg-[#111827] text-slate-300 hover:text-white'
            }`}
          >
            <Settings2 className="h-4 w-4" />
            Sedes y Tarifas
          </button>
        </div>

        {subTab === 'alumnos' && (
          <button type="button" onClick={openNewAlumno} className={btnPrimary}>
            <Plus className="h-4 w-4" />
            Registrar alumno
          </button>
        )}
        {subTab === 'categorias' && (
          <button type="button" onClick={openNewCategoria} className={btnOrange}>
            <Plus className="h-4 w-4" />
            Nueva categoría
          </button>
        )}
      </div>

      {/* ALUMNOS TAB */}
      {subTab === 'alumnos' && (
        <>
          <GlassCard className="p-4 space-y-3">
            <div className="relative">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar por nombre del alumno, tutor o teléfono…"
                className={`${inputClass} pl-10`}
              />
            </div>

            <div className="grid grid-cols-2 md:grid-cols-5 gap-2.5">
              <select
                value={filterSede}
                onChange={(e) => setFilterSede(e.target.value)}
                className={inputClass}
                aria-label="Filtrar por sede"
              >
                <option value="global">Según selector global</option>
                <option value="all">Todas las sedes</option>
                {db.sedes.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.nombre}
                  </option>
                ))}
              </select>

              <select
                value={filterCategoria}
                onChange={(e) => setFilterCategoria(e.target.value)}
                className={inputClass}
                aria-label="Filtrar por categoría"
              >
                <option value="all">Todas categorías</option>
                {db.categorias.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nombre} ({c.rama})
                  </option>
                ))}
              </select>

              <select
                value={filterRama}
                onChange={(e) => setFilterRama(e.target.value)}
                className={inputClass}
                aria-label="Filtrar por rama"
              >
                <option value="all">Todas ramas</option>
                {RAMAS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>

              <select
                value={filterEdad}
                onChange={(e) => setFilterEdad(e.target.value)}
                className={inputClass}
                aria-label="Filtrar por rango de edad"
              >
                <option value="all">Todas edades</option>
                <option value="0-11">Niños (0–11 años)</option>
                <option value="12-17">Jóvenes (12–17 años)</option>
                <option value="18-39">Adultos (18–39 años)</option>
                <option value="40+">Veteranos / Masters (40+)</option>
              </select>

              <select
                value={filterEstado}
                onChange={(e) =>
                  setFilterEstado(e.target.value as 'activos' | 'inactivos' | 'todos')
                }
                className={`${inputClass} col-span-2 md:col-span-1`}
                aria-label="Filtrar por estado"
              >
                <option value="activos">Solo activos</option>
                <option value="inactivos">Baja lógica</option>
                <option value="todos">Todos</option>
              </select>
            </div>
          </GlassCard>

          {filteredAlumnos.length === 0 ? (
            <EmptyState
              icon={<Users className="h-6 w-6" />}
              title="Sin alumnos que coincidan"
              description={
                db.alumnos.length === 0
                  ? 'Registra a tu primer alumno para empezar a pasar lista y generar reportes.'
                  : 'Ajusta la búsqueda o los filtros para ver más resultados.'
              }
              action={
                db.alumnos.length === 0 ? (
                  <button type="button" onClick={openNewAlumno} className={btnPrimary}>
                    <Plus className="h-4 w-4" />
                    Registrar primer alumno
                  </button>
                ) : undefined
              }
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {filteredAlumnos.map((a) => {
                const sede = sedeMap.get(a.sede_id);
                const cat = catMap.get(a.categoria_id);
                const age = getEffectiveAge(a);
                const waAlumno = buildWhatsAppLink(
                  a.telefono_alumno,
                  `Hola ${a.nombre_completo}, te escribimos de Wild Wolves Basketball.`
                );
                const waTutor = buildWhatsAppLink(
                  a.telefono_padre_tutor,
                  `Hola ${a.nombre_padre_tutor || 'padre/tutor'}, le escribimos de Wild Wolves Basketball sobre ${a.nombre_completo}.`
                );

                return (
                  <GlassCard
                    key={a.id}
                    className={`p-4 flex flex-col gap-3 ${!a.activo ? 'opacity-70 border-slate-600' : ''}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-base font-black text-white truncate">
                            {a.nombre_completo}
                          </h3>
                          {!a.activo && (
                            <span className="rounded-md bg-slate-700 px-2 py-0.5 text-[10px] font-black uppercase text-slate-200">
                              Baja
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-xs font-semibold text-slate-300">
                          {cat?.nombre || 'Sin categoría'} · {cat?.rama || '-'} ·{' '}
                          {age !== null ? `${age} años` : 'Sin edad'}
                        </p>
                      </div>
                      {sede && <SedeBadges estadoRegion={sede.estado_region} size="sm" />}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                      <div className="rounded-xl border border-white/10 bg-[#0B0F19]/75 px-3 py-2">
                        <span className="text-[10px] font-bold uppercase text-slate-400">
                          Sede / Tel. Alumno
                        </span>
                        <p className="mt-0.5 font-semibold text-white truncate">
                          {sede?.nombre || 'Sin sede'}
                        </p>
                        <p className="text-slate-300">{a.telefono_alumno || 'Sin teléfono'}</p>
                      </div>
                      <div className="rounded-xl border border-white/10 bg-[#0B0F19]/75 px-3 py-2">
                        <span className="text-[10px] font-bold uppercase text-slate-400">
                          Padre / Tutor
                        </span>
                        <p className="mt-0.5 font-semibold text-white truncate">
                          {a.nombre_padre_tutor || 'No registrado'}
                        </p>
                        <p className="text-slate-300">{a.telefono_padre_tutor || 'Sin teléfono'}</p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      {waAlumno && (
                        <a
                          href={waAlumno}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500/20 border border-emerald-400/50 px-3 py-2 text-xs font-black text-emerald-200 hover:bg-emerald-500/30 min-h-[38px]"
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                          WA Alumno
                        </a>
                      )}
                      {waTutor && (
                        <a
                          href={waTutor}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-xl bg-[#00D8FF]/15 border border-[#00D8FF]/50 px-3 py-2 text-xs font-black text-[#00D8FF] hover:bg-[#00D8FF]/25 min-h-[38px]"
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                          WA Tutor
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => setDetailAlumno(a)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/5 px-3 py-2 text-xs font-bold text-white hover:bg-white/15 min-h-[38px]"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Ficha
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditAlumno(a)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/5 px-3 py-2 text-xs font-bold text-white hover:bg-white/15 min-h-[38px]"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        Editar
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleAlumnoActivo(a)}
                        className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold min-h-[38px] ml-auto ${
                          a.activo
                            ? 'border-[#E6007E]/50 bg-[#E6007E]/15 text-pink-200 hover:bg-[#E6007E]/25'
                            : 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25'
                        }`}
                      >
                        {a.activo ? (
                          <>
                            <Trash2 className="h-3.5 w-3.5" />
                            Baja
                          </>
                        ) : (
                          <>
                            <RotateCcw className="h-3.5 w-3.5" />
                            Reactivar
                          </>
                        )}
                      </button>
                    </div>
                  </GlassCard>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* CATEGORIAS TAB */}
      {subTab === 'categorias' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {db.categorias.map((c) => {
            const count = db.alumnos.filter((a) => a.categoria_id === c.id && a.activo).length;
            return (
              <GlassCard key={c.id} className="p-4 flex flex-col justify-between gap-3">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-base font-black text-white">{c.nombre}</h3>
                    <span
                      className={`rounded-md border px-2 py-0.5 text-[10px] font-black uppercase ${
                        c.rama === 'Femenil'
                          ? 'border-[#E6007E]/60 bg-[#E6007E]/20 text-pink-100'
                          : c.rama === 'Varonil'
                            ? 'border-[#00D8FF]/60 bg-[#00D8FF]/20 text-[#00D8FF]'
                            : 'border-[#FF6B00]/60 bg-[#FF6B00]/20 text-orange-100'
                      }`}
                    >
                      {c.rama}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-300 font-semibold">
                    Edades: {c.edad_min} a {c.edad_max} años · {count} alumno(s) activo(s)
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openEditCategoria(c)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/20 bg-white/5 px-3 py-2 text-xs font-bold text-white hover:bg-white/15 min-h-[38px]"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    Editar
                  </button>
                  <button
                    type="button"
                    disabled={count > 0}
                    onClick={() => onDeleteCategoria(c.id)}
                    title={
                      count > 0
                        ? 'No se puede eliminar mientras tenga alumnos activos'
                        : 'Eliminar categoría'
                    }
                    className="inline-flex items-center justify-center rounded-xl border border-[#E6007E]/50 bg-[#E6007E]/15 px-3 py-2 text-xs font-bold text-pink-200 hover:bg-[#E6007E]/25 disabled:opacity-40 min-h-[38px]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </GlassCard>
            );
          })}
        </div>
      )}

      {/* SEDES Y TARIFAS TAB */}
      {subTab === 'sedes' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {db.sedes.map((s) => (
            <SedeConfigCard key={s.id} sede={s} onSave={onSaveSede} />
          ))}
        </div>
      )}

      {/* MODAL ALUMNO */}
      <Modal
        open={alumnoModalOpen}
        title={alumnoForm.id ? 'Editar alumno' : 'Registrar nuevo alumno'}
        subtitle="Completa los datos básicos para asistencia, WhatsApp directo y reportes."
        onClose={() => setAlumnoModalOpen(false)}
      >
        <form onSubmit={handleAlumnoSubmit} className="space-y-4">
          {formError && (
            <div className="flex items-center gap-2 rounded-xl border border-[#E6007E]/60 bg-[#E6007E]/15 p-3 text-xs font-bold text-pink-100">
              <AlertCircle className="h-4 w-4 shrink-0" />
              {formError}
            </div>
          )}

          <div>
            <FieldLabel required>Nombre completo</FieldLabel>
            <input
              type="text"
              value={alumnoForm.nombre_completo}
              onChange={(e) => setAlumnoForm((f) => ({ ...f, nombre_completo: e.target.value }))}
              className={inputClass}
              placeholder="Ej. Santiago Morales López"
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <FieldLabel required>Sede</FieldLabel>
              <select
                value={alumnoForm.sede_id}
                onChange={(e) => setAlumnoForm((f) => ({ ...f, sede_id: e.target.value }))}
                className={inputClass}
                required
              >
                {db.sedes.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.nombre} ({s.estado_region})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <FieldLabel required>Categoría / Rama</FieldLabel>
              <select
                value={alumnoForm.categoria_id}
                onChange={(e) => setAlumnoForm((f) => ({ ...f, categoria_id: e.target.value }))}
                className={inputClass}
                required
              >
                {db.categorias.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nombre} — {c.rama} ({c.edad_min}-{c.edad_max})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <FieldLabel>Fecha de nacimiento</FieldLabel>
              <input
                type="date"
                value={alumnoForm.fecha_nacimiento}
                onChange={(e) => {
                  const val = e.target.value;
                  const calc = calculateAgeFromBirthDate(val);
                  setAlumnoForm((f) => ({
                    ...f,
                    fecha_nacimiento: val,
                    edad: calc !== null ? String(calc) : f.edad,
                  }));
                }}
                className={inputClass}
              />
            </div>
            <div>
              <FieldLabel>Edad (años)</FieldLabel>
              <input
                type="number"
                min={0}
                max={120}
                value={alumnoForm.edad}
                onChange={(e) => setAlumnoForm((f) => ({ ...f, edad: e.target.value }))}
                className={inputClass}
                placeholder="Se calcula sola o captura manual"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <FieldLabel>Teléfono del alumno (10 dígitos)</FieldLabel>
              <input
                type="tel"
                value={alumnoForm.telefono_alumno}
                onChange={(e) => setAlumnoForm((f) => ({ ...f, telefono_alumno: e.target.value }))}
                className={inputClass}
                placeholder="Ej. 5512345678"
              />
            </div>
            <div>
              <FieldLabel>Nombre del padre o tutor</FieldLabel>
              <input
                type="text"
                value={alumnoForm.nombre_padre_tutor}
                onChange={(e) =>
                  setAlumnoForm((f) => ({ ...f, nombre_padre_tutor: e.target.value }))
                }
                className={inputClass}
                placeholder="Ej. Laura López"
              />
            </div>
          </div>

          <div>
            <FieldLabel>Teléfono del padre o tutor (10 dígitos)</FieldLabel>
            <input
              type="tel"
              value={alumnoForm.telefono_padre_tutor}
              onChange={(e) =>
                setAlumnoForm((f) => ({ ...f, telefono_padre_tutor: e.target.value }))
              }
              className={inputClass}
              placeholder="Ej. 5598765432"
            />
          </div>

          <div>
            <FieldLabel>Notas médicas o de emergencia</FieldLabel>
            <textarea
              rows={3}
              value={alumnoForm.notas_medicas_o_emergencia}
              onChange={(e) =>
                setAlumnoForm((f) => ({ ...f, notas_medicas_o_emergencia: e.target.value }))
              }
              className={inputClass}
              placeholder="Alergias, lesiones previas, asma, contacto alterno…"
            />
          </div>

          <div className="flex flex-wrap justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setAlumnoModalOpen(false)}
              className={btnSecondary}
            >
              Cancelar
            </button>
            <button type="submit" className={btnPrimary}>
              <UserCheck className="h-4 w-4" />
              {alumnoForm.id ? 'Guardar cambios' : 'Registrar alumno'}
            </button>
          </div>
        </form>
      </Modal>

      {/* MODAL FICHA COMPLETA */}
      <Modal
        open={Boolean(detailAlumno)}
        title={detailAlumno?.nombre_completo || 'Ficha del alumno'}
        subtitle="Información de contacto rápido, notas médicas e historial reciente"
        onClose={() => setDetailAlumno(null)}
      >
        {detailAlumno && (() => {
          const sede = sedeMap.get(detailAlumno.sede_id);
          const cat = catMap.get(detailAlumno.categoria_id);
          const age = getEffectiveAge(detailAlumno);
          const waAlumno = buildWhatsAppLink(
            detailAlumno.telefono_alumno,
            `Hola ${detailAlumno.nombre_completo}, te contactamos de Wild Wolves.`
          );
          const waTutor = buildWhatsAppLink(
            detailAlumno.telefono_padre_tutor,
            `Hola ${detailAlumno.nombre_padre_tutor || 'tutor'}, le contactamos de Wild Wolves respecto a ${detailAlumno.nombre_completo}.`
          );

          return (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                {sede && (
                  <SedeBadges
                    estadoRegion={sede.estado_region}
                    size="md"
                    showModality
                    permiteCobro={sede.permite_cobro_clase}
                    precioDefault={sede.precio_clase_default}
                  />
                )}
                <span className="rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-xs font-bold text-white">
                  {cat?.nombre || 'Sin categoría'} · {cat?.rama || '-'}
                </span>
                <span className="rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-xs font-bold text-white">
                  {age !== null ? `${age} años` : 'Sin edad'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="rounded-xl border border-white/15 bg-[#111827] p-3.5 space-y-2">
                  <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                    Contacto Alumno
                  </p>
                  <p className="text-sm font-bold text-white">
                    {detailAlumno.telefono_alumno || 'Sin teléfono registrado'}
                  </p>
                  {waAlumno && (
                    <a
                      href={waAlumno}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-3 py-2 text-xs font-black text-[#0B0F19] hover:bg-emerald-400 min-h-[40px]"
                    >
                      <MessageCircle className="h-4 w-4" />
                      Abrir WhatsApp Alumno
                    </a>
                  )}
                </div>

                <div className="rounded-xl border border-white/15 bg-[#111827] p-3.5 space-y-2">
                  <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                    Padre / Tutor
                  </p>
                  <p className="text-sm font-black text-white">
                    {detailAlumno.nombre_padre_tutor || 'No registrado'}
                  </p>
                  <p className="text-xs text-slate-300">
                    {detailAlumno.telefono_padre_tutor || 'Sin teléfono registrado'}
                  </p>
                  {waTutor && (
                    <a
                      href={waTutor}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#00D8FF] px-3 py-2 text-xs font-black text-[#0B0F19] hover:bg-[#38e2ff] min-h-[40px]"
                    >
                      <MessageCircle className="h-4 w-4" />
                      Abrir WhatsApp Tutor
                    </a>
                  )}
                </div>
              </div>

              <div className="rounded-xl border border-amber-400/50 bg-amber-500/10 p-3.5">
                <p className="text-[10px] font-black uppercase tracking-wider text-amber-300">
                  Notas médicas / emergencia
                </p>
                <p className="mt-1 text-sm font-medium text-amber-50">
                  {detailAlumno.notas_medicas_o_emergencia || 'Sin notas registradas.'}
                </p>
              </div>

              {detailStats && (
                <div className="rounded-xl border border-white/15 bg-[#111827] p-3.5">
                  <p className="text-xs font-black uppercase tracking-wider text-slate-300 mb-2">
                    Asistencia acumulada: {detailStats.presentes} presente(s) ·{' '}
                    {detailStats.faltas} falta(s)
                  </p>
                  {detailStats.records.length === 0 ? (
                    <p className="text-xs text-slate-400">Aún sin registros de asistencia.</p>
                  ) : (
                    <div className="space-y-1.5">
                      {detailStats.records.map((r) => (
                        <div
                          key={r.id}
                          className="flex items-center justify-between text-xs border-b border-white/10 pb-1.5 last:border-b-0 last:pb-0"
                        >
                          <span className="font-semibold text-slate-200">
                            {formatShortDateEs(r.fecha)}
                          </span>
                          <span
                            className={`font-black ${
                              r.presente ? 'text-emerald-300' : 'text-pink-300'
                            }`}
                          >
                            {r.presente
                              ? `Presente · ${r.metodo_pago}${r.monto_cobrado > 0 ? ` ($${r.monto_cobrado})` : ''}`
                              : 'Falta'}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => openEditAlumno(detailAlumno)}
                  className={btnOrange}
                >
                  <Edit3 className="h-4 w-4" />
                  Editar ficha
                </button>
              </div>
            </div>
          );
        })()}
      </Modal>

      {/* MODAL CATEGORIA */}
      <Modal
        open={categoriaModalOpen}
        title={catForm.id ? 'Editar categoría' : 'Nueva categoría'}
        subtitle="Define nombre, rama y rango de edad sugerido."
        onClose={() => setCategoriaModalOpen(false)}
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleCategoriaSubmit} className="space-y-4">
          {formError && (
            <div className="rounded-xl border border-[#E6007E]/60 bg-[#E6007E]/15 p-3 text-xs font-bold text-pink-100">
              {formError}
            </div>
          )}

          <div>
            <FieldLabel required>Nombre de categoría</FieldLabel>
            <input
              type="text"
              value={catForm.nombre}
              onChange={(e) => setCatForm((f) => ({ ...f, nombre: e.target.value }))}
              className={inputClass}
              placeholder="Ej. Infantil, Cadete, Masters 80+"
              required
            />
          </div>

          <div>
            <FieldLabel required>Rama</FieldLabel>
            <select
              value={catForm.rama}
              onChange={(e) =>
                setCatForm((f) => ({ ...f, rama: e.target.value as RamaCategoria }))
              }
              className={inputClass}
            >
              {RAMAS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <FieldLabel required>Edad mínima</FieldLabel>
              <input
                type="number"
                min={0}
                max={120}
                value={catForm.edad_min}
                onChange={(e) => setCatForm((f) => ({ ...f, edad_min: e.target.value }))}
                className={inputClass}
              />
            </div>
            <div>
              <FieldLabel required>Edad máxima</FieldLabel>
              <input
                type="number"
                min={0}
                max={120}
                value={catForm.edad_max}
                onChange={(e) => setCatForm((f) => ({ ...f, edad_max: e.target.value }))}
                className={inputClass}
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setCategoriaModalOpen(false)}
              className={btnSecondary}
            >
              Cancelar
            </button>
            <button type="submit" className={btnOrange}>
              Guardar categoría
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

function SedeConfigCard({ sede, onSave }: { sede: Sede; onSave: (s: Sede) => void }) {
  const [price, setPrice] = useState(String(sede.precio_clase_default));

  useEffect(() => {
    setPrice(String(sede.precio_clase_default));
  }, [sede.precio_clase_default]);

  const savePrice = (nextVal: number) => {
    setPrice(String(nextVal));
    onSave({
      ...sede,
      precio_clase_default: Math.max(0, nextVal),
    });
  };

  return (
    <GlassCard className="p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-lg font-black text-white">{sede.nombre}</h3>
          <div className="mt-1.5">
            <SedeBadges
              estadoRegion={sede.estado_region}
              size="md"
              showModality
              permiteCobro={sede.permite_cobro_clase}
              precioDefault={sede.precio_clase_default}
            />
          </div>
        </div>
      </div>

      {sede.permite_cobro_clase ? (
        <div className="space-y-2.5">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-300">
            Precio por clase default (MXN)
          </p>
          <div className="flex flex-wrap items-center gap-2">
            {CLASS_PRICE_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => savePrice(preset)}
                className={`rounded-xl border px-4 py-2 text-sm font-black min-h-[42px] transition ${
                  Number(sede.precio_clase_default) === preset
                    ? 'border-[#FF6B00] bg-[#FF6B00] text-white'
                    : 'border-white/20 bg-[#0B0F19] text-slate-200 hover:border-[#FF6B00]/70'
                }`}
              >
                ${preset} MXN
              </button>
            ))}
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={0}
                step={1}
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className={`${inputClass} w-28`}
                aria-label="Tarifa personalizada"
              />
              <button
                type="button"
                onClick={() => savePrice(Number(price) || 0)}
                className={btnPrimary}
              >
                Aplicar
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-emerald-400/40 bg-emerald-500/10 p-3.5 text-xs font-semibold text-emerald-100">
          Esta sede opera en modalidad de <strong>Clase Gratuita ($0 MXN)</strong>. No genera
          alertas de adeudo; la monetización se registra en el módulo de <strong>Tienda Interna</strong>.
        </div>
      )}
    </GlassCard>
  );
}
