import { Component, computed, effect, inject, input, output, signal } from '@angular/core';
import { fadeInFromLeft } from '../../core/animations/animations';
import type { ActuacionJuridica, Cuenta, ProcesoLegal } from '../../core/models';
import { DataService } from '../../core/services/data.service';
import { StatusBadge } from '../../shared/status-badge/status-badge';
import { todayBogotaYmd } from '../../core/utils/dias-habiles-co';

@Component({
  selector: 'app-proceso-legal-detalle-dialog',
  standalone: true,
  imports: [StatusBadge],
  animations: [fadeInFromLeft],
  template: `
    <div class="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div class="fixed inset-0 bg-black/50" (click)="openChange.emit(false)"></div>
      <div
        class="relative z-50 flex flex-col bg-card rounded-2xl shadow-lg border border-border w-full max-w-3xl max-h-[90vh]"
        (click)="$event.stopPropagation()"
      >
        <div class="shrink-0 border-b border-border px-5 sm:px-6 py-4 flex items-start justify-between gap-3">
          <div class="min-w-0">
            <p class="text-xs font-medium uppercase tracking-wide text-muted-foreground mb-1">Detalle del radicado</p>
            <h2 class="font-display text-lg font-bold text-foreground leading-snug break-all font-mono">
              {{ proceso().numero_cuenta }}
            </h2>
            @if (propiedadLabel()) {
              <p class="text-sm text-muted-foreground mt-1">{{ propiedadLabel() }}</p>
            }
          </div>
          <button
            type="button"
            (click)="openChange.emit(false)"
            class="shrink-0 p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted"
            aria-label="Cerrar"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
          </button>
        </div>

        <div class="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div class="rounded-xl border border-border bg-muted/30 px-3.5 py-3">
              <p class="text-[11px] uppercase tracking-wide text-muted-foreground mb-1">Tipo</p>
              <app-status-badge
                [label]="data.tipoProcesoLegalLabels[proceso().tipo]"
                [variant]="
                  proceso().tipo === 'juridica'
                    ? 'juridica'
                    : proceso().tipo === 'extrajudicial'
                      ? 'pendiente'
                      : 'parcial'
                "
              />
            </div>
            <div class="rounded-xl border border-border bg-muted/30 px-3.5 py-3">
              <p class="text-[11px] uppercase tracking-wide text-muted-foreground mb-1">Estado</p>
              <app-status-badge
                [label]="data.estadoProcesoLegalLabels[proceso().estado]"
                [variant]="proceso().estado"
              />
            </div>
            <div class="rounded-xl border border-border bg-muted/30 px-3.5 py-3 sm:col-span-2">
              <p class="text-[11px] uppercase tracking-wide text-muted-foreground mb-1">Etapa procesal</p>
              <p class="text-sm font-medium text-foreground">{{ data.formatEtapaProceso(proceso().etapa_proceso) }}</p>
            </div>
          </div>

          <div class="border-t border-border pt-5">
            <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
              <h3 class="font-display font-bold text-base flex items-center gap-2">
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="text-primary"><path d="M8 6h13"/><path d="M8 12h13"/><path d="M8 18h13"/><path d="M3 6h.01"/><path d="M3 12h.01"/><path d="M3 18h.01"/></svg>
                Historial jurídico
              </h3>
              <button
                type="button"
                (click)="abrirFormulario()"
                [disabled]="loading() || saving()"
                class="inline-flex items-center gap-2 rounded-xl bg-primary text-primary-foreground px-3.5 py-2 text-sm font-medium hover:opacity-90 disabled:opacity-60"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12h14"/><path d="M12 5v14"/></svg>
                Registrar actuación
              </button>
            </div>

            @if (loadError()) {
              <p class="mb-4 text-sm text-destructive">{{ loadError() }}</p>
            }

            @if (formOpen()) {
              <form
                (submit)="guardarEntrada($event)"
                class="mb-5 rounded-xl border border-border bg-muted/20 p-4 space-y-3"
              >
                <div class="grid grid-cols-1 sm:grid-cols-[10rem_1fr] gap-3">
                  <div>
                    <label class="block text-xs font-medium text-foreground mb-1">Fecha</label>
                    <input
                      type="date"
                      [value]="formFecha()"
                      (input)="formFecha.set($any($event.target).value)"
                      class="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                      required
                    />
                  </div>
                  <div>
                    <label class="block text-xs font-medium text-foreground mb-1">Actuación / descripción</label>
                    <textarea
                      [value]="formDescripcion()"
                      (input)="formDescripcion.set($any($event.target).value)"
                      rows="2"
                      placeholder="Ej.: Auto que libra mandamiento de pago."
                      class="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-primary"
                      required
                    ></textarea>
                  </div>
                </div>
                @if (formError()) {
                  <p class="text-sm text-destructive">{{ formError() }}</p>
                }
                <div class="flex flex-wrap gap-2">
                  <button
                    type="submit"
                    [disabled]="saving()"
                    class="rounded-xl bg-primary text-primary-foreground px-4 py-2 text-sm font-medium hover:opacity-90 disabled:opacity-60"
                  >
                    {{ saving() ? 'Guardando…' : editandoId() ? 'Guardar cambios' : 'Añadir al historial' }}
                  </button>
                  <button
                    type="button"
                    (click)="cerrarFormulario()"
                    [disabled]="saving()"
                    class="rounded-xl border border-border px-4 py-2 text-sm font-medium text-muted-foreground hover:bg-muted disabled:opacity-60"
                  >
                    Cancelar
                  </button>
                </div>
              </form>
            }

            @if (loading()) {
              <p class="text-sm text-muted-foreground py-6 text-center">Cargando actuaciones…</p>
            } @else if (entradas().length === 0) {
              <div class="border-2 border-dashed border-border rounded-xl p-10 flex flex-col items-center justify-center text-center text-muted-foreground">
                <svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" class="mb-3 opacity-60">
                  <path d="M8 6h13"/><path d="M8 12h13"/><path d="M8 18h13"/><path d="M3 6h.01"/><path d="M3 12h.01"/><path d="M3 18h.01"/>
                </svg>
                <p class="text-sm font-medium">Sin actuaciones registradas.</p>
                <p class="text-xs mt-1">Registra autos, notificaciones, liquidaciones y pagos del proceso.</p>
              </div>
            } @else {
              <div class="border-l-2 border-primary/20 pl-6 sm:pl-8 space-y-4">
                @for (e of entradasOrdenadas(); track e.id; let i = $index) {
                  <div
                    [@fadeInFromLeft]="{ value: '', params: { delay: Math.min(i, 12) * 40, duration: 250 } }"
                    class="relative flex items-start justify-between gap-2"
                  >
                    <span
                      class="absolute w-3 h-3 rounded-full bg-primary border-2 border-card -left-[29px] sm:-left-[37px] top-2"
                      aria-hidden="true"
                    ></span>
                    <div class="min-w-0 flex-1">
                      <p class="text-muted-foreground text-xs font-medium tabular-nums mb-1">
                        {{ formatFecha(e.fecha) }}
                      </p>
                      <p class="text-sm text-foreground leading-relaxed">{{ e.descripcion }}</p>
                    </div>
                    <div class="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        (click)="editarEntrada(e)"
                        [disabled]="saving()"
                        class="p-2 rounded-lg text-muted-foreground hover:text-primary hover:bg-secondary disabled:opacity-60"
                        title="Editar"
                        aria-label="Editar actuación"
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/><path d="m15 5 4 4"/></svg>
                      </button>
                      <button
                        type="button"
                        (click)="eliminarEntrada(e.id)"
                        [disabled]="saving()"
                        class="p-2 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 disabled:opacity-60"
                        title="Eliminar"
                        aria-label="Eliminar actuación"
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>
                      </button>
                    </div>
                  </div>
                }
              </div>
            }
          </div>
        </div>

        <div class="shrink-0 border-t border-border px-5 sm:px-6 py-4 flex flex-col sm:flex-row gap-2 sm:justify-end">
          <button
            type="button"
            (click)="openChange.emit(false)"
            class="rounded-xl border-2 border-primary text-primary px-4 py-2.5 text-sm font-medium hover:bg-primary/5"
          >
            Cerrar
          </button>
          <button
            type="button"
            (click)="editar.emit(proceso()); openChange.emit(false)"
            class="rounded-xl bg-primary text-primary-foreground px-4 py-2.5 text-sm font-medium hover:opacity-90"
          >
            Editar radicado
          </button>
        </div>
      </div>
    </div>
  `,
})
export class ProcesoLegalDetalleDialog {
  protected readonly data = inject(DataService);
  /** Expuesto al template para el delay de animación. */
  protected readonly Math = Math;

  proceso = input.required<ProcesoLegal>();
  propiedad = input<Cuenta | null>(null);
  openChange = output<boolean>();
  editar = output<ProcesoLegal>();

  readonly entradas = signal<ActuacionJuridica[]>([]);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly loadError = signal<string | null>(null);
  readonly formOpen = signal(false);
  readonly formFecha = signal(todayBogotaYmd());
  readonly formDescripcion = signal('');
  readonly formError = signal<string | null>(null);
  readonly editandoId = signal<string | null>(null);

  readonly propiedadLabel = computed(() => {
    const p = this.propiedad();
    if (!p) return null;
    return p.direccion ? `${p.identificador} · ${p.direccion}` : p.identificador;
  });

  readonly entradasOrdenadas = computed(() =>
    [...this.entradas()].sort((a, b) => {
      if (a.fecha !== b.fecha) return a.fecha.localeCompare(b.fecha);
      return String(a.created_at ?? a.id).localeCompare(String(b.created_at ?? b.id));
    }),
  );

  constructor() {
    effect(() => {
      const id = this.proceso().id;
      void this.cargarActuaciones(id);
      this.cerrarFormulario();
    });
  }

  formatFecha(ymd: string): string {
    if (!ymd) return '—';
    const [y, m, d] = ymd.split('-');
    if (!y || !m || !d) return ymd;
    return `${d}/${m}/${y}`;
  }

  abrirFormulario(): void {
    this.editandoId.set(null);
    this.formFecha.set(todayBogotaYmd());
    this.formDescripcion.set('');
    this.formError.set(null);
    this.formOpen.set(true);
  }

  cerrarFormulario(): void {
    this.formOpen.set(false);
    this.editandoId.set(null);
    this.formError.set(null);
    this.formDescripcion.set('');
  }

  editarEntrada(e: ActuacionJuridica): void {
    this.editandoId.set(e.id);
    this.formFecha.set(e.fecha);
    this.formDescripcion.set(e.descripcion);
    this.formError.set(null);
    this.formOpen.set(true);
  }

  async guardarEntrada(event: Event): Promise<void> {
    event.preventDefault();
    const fecha = this.formFecha().trim();
    const descripcion = this.formDescripcion().trim();
    if (!fecha || !descripcion) {
      this.formError.set('Indica la fecha y la descripción de la actuación.');
      return;
    }

    const procesoId = this.proceso().id;
    const editId = this.editandoId();
    this.saving.set(true);
    this.formError.set(null);
    try {
      if (editId) {
        await this.data.updateActuacionJuridica(procesoId, editId, { fecha, descripcion });
      } else {
        await this.data.createActuacionJuridica(procesoId, { fecha, descripcion });
      }
      this.entradas.set(this.data.getActuacionesByProceso(procesoId));
      this.cerrarFormulario();
    } catch {
      this.formError.set('No se pudo guardar la actuación. Intenta de nuevo.');
    } finally {
      this.saving.set(false);
    }
  }

  async eliminarEntrada(id: string): Promise<void> {
    const procesoId = this.proceso().id;
    this.saving.set(true);
    this.loadError.set(null);
    try {
      await this.data.deleteActuacionJuridica(procesoId, id);
      this.entradas.set(this.data.getActuacionesByProceso(procesoId));
      if (this.editandoId() === id) this.cerrarFormulario();
    } catch {
      this.loadError.set('No se pudo eliminar la actuación. Intenta de nuevo.');
    } finally {
      this.saving.set(false);
    }
  }

  private async cargarActuaciones(procesoId: string): Promise<void> {
    this.loading.set(true);
    this.loadError.set(null);
    try {
      const items = await this.data.loadActuacionesByProceso(procesoId);
      this.entradas.set(items);
    } catch {
      this.entradas.set([]);
      this.loadError.set('No se pudieron cargar las actuaciones del radicado.');
    } finally {
      this.loading.set(false);
    }
  }
}
