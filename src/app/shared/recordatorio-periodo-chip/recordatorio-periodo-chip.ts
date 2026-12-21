import { Component, computed, input } from '@angular/core';
import type { ResumenRecordatorios } from '../../core/utils/cuenta-recordatorio-periodo';

export type EstadoRecordatorioChip = 'pendiente' | 'enviado' | 'finalizado';

/**
 * Recordatorio del periodo (solo visual).
 * Pasteles alineados a la gama de badges (`enviado` azul / ámbar suave / finalizado muted).
 */
@Component({
  selector: 'app-recordatorio-periodo-chip',
  standalone: true,
  template: `
    @if (resumen(); as r) {
      @if (r.total === 0) {
        <span class="text-sm text-muted-foreground">—</span>
      } @else {
        <span
          class="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium tabular-nums"
          [class]="r.pendiente ? pastelPendiente : pastelEnviado"
          [title]="ratioTitle()"
        >
          {{ r.label }}
        </span>
      }
    } @else {
      <span
        class="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium"
        [class]="estadoClass()"
        [title]="unitTitle()"
      >
        {{ estadoLabel() }}
      </span>
    }
  `,
})
export class RecordatorioPeriodoChip {
  /** @deprecated Preferir `estado`. Se mantiene por compat: true = enviado. */
  enviado = input(false);
  /** Estado de la unidad: pendiente | enviado | finalizado (deuda 0). */
  estado = input<EstadoRecordatorioChip | null>(null);
  resumen = input<ResumenRecordatorios | null>(null);

  /** Misma gama azul pastel que el badge `enviado`. */
  protected readonly pastelEnviado =
    'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400';
  /** Ámbar más suave que `contactado`. */
  protected readonly pastelPendiente =
    'bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300';
  /** Neutro: caso saldado, ya no exige recordatorio. */
  protected readonly pastelFinalizado =
    'bg-muted text-muted-foreground';

  private resolvedEstado = computed<EstadoRecordatorioChip>(() => {
    const explicit = this.estado();
    if (explicit) return explicit;
    return this.enviado() ? 'enviado' : 'pendiente';
  });

  estadoLabel = computed(() => {
    const e = this.resolvedEstado();
    if (e === 'finalizado') return 'Finalizado';
    if (e === 'enviado') return 'Enviado';
    return 'Pendiente';
  });

  estadoClass = computed(() => {
    const e = this.resolvedEstado();
    if (e === 'finalizado') return this.pastelFinalizado;
    if (e === 'enviado') return this.pastelEnviado;
    return this.pastelPendiente;
  });

  ratioTitle = computed(() => {
    const r = this.resumen();
    if (!r) return '';
    if (r.total === 0) return 'Sin propiedades con deuda abierta';
    if (r.pendiente) return `${r.enviados} de ${r.total} con recordatorio en el periodo`;
    return 'Todas las unidades con deuda tienen recordatorio en el periodo';
  });

  unitTitle = computed(() => {
    const e = this.resolvedEstado();
    if (e === 'finalizado') return 'Propiedad saldada (deuda 0): no requiere recordatorio';
    if (e === 'enviado') return 'Recordatorio enviado en el periodo mensual';
    return 'Sin recordatorio enviado en el periodo mensual';
  });
}
