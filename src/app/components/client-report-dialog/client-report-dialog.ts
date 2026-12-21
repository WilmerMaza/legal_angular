import { Component, computed, effect, inject, input, output, signal } from '@angular/core';
import { BaseChartDirective } from 'ng2-charts';
import type { ChartConfiguration } from 'chart.js';
import { DataService } from '../../core/services/data.service';
import { PqrsService, type PqrInforme } from '../../core/services/pqrs.service';
import { TutelasService, type TutelaInforme } from '../../core/services/tutelas.service';
import {
  buildPqrsInformeRows,
  buildPqrsTrazabilidadRows,
  PQRS_INFORME_HEADERS,
  PQRS_TRAZABILIDAD_HEADERS,
} from '../../core/report-export/pqrs-report';
import {
  buildTutelasInformeRows,
  buildTutelasTrazabilidadRows,
  TUTELAS_INFORME_HEADERS,
  TUTELAS_TRAZABILIDAD_HEADERS,
} from '../../core/report-export/tutelas-report';
import type { Cliente, Cuenta } from '../../core/models';
import { DeudorCell } from '../../shared/deudor-cell/deudor-cell';
import * as XLSX from 'xlsx';
import {
  buildClientReportResumenRows,
  CLIENT_REPORT_RESUMEN_HEADERS,
  cuentasConDeudaAbierta,
  downloadClientGeneralReportPdf,
  filterResumenRowsConDeuda,
  resumenCuentaPdfRow,
} from '../../core/report-export/client-general-report-pdf';
import {
  buildUnidadGestionExportRows,
  GESTION_EXPORT_HEADERS_CON_UNIDAD,
} from '../../core/report-export/gestion-report';
import {
  buildHeading,
  buildKeyValueLines,
  buildParagraph,
  buildSpacer,
  buildSubheading,
  buildTable,
  saveDocx,
} from '../../core/report-export/report-docx';
import {
  buildClienteCobradoPagadoChartData,
  buildClienteDeudaPorCuentaChartData,
  buildClienteHonorariosPorCuentaChartData,
  buildClienteResumenFinancieroChartData,
  buildClienteUnidadesPorEdadMoraChartData,
  buildEdadMoraChartOptions,
  buildHistorialConCuenta,
  PREVIEW_CHART_BAR_OPTIONS,
  PREVIEW_CHART_DEUDA_UNIDAD_OPTIONS,
  PREVIEW_CHART_DOUGHNUT_OPTIONS,
  REPORT_CHART_PALETTE_OPTIONS,
  type ReportChartPalette,
  suggestedUnidadChartHeightPx,
  unidadesEjeYFromEdadMoraChartData,
} from '../../core/report-export/client-chart-data';

@Component({
  selector: 'app-client-report-dialog',
  standalone: true,
  imports: [DeudorCell, BaseChartDirective],
  template: `
    <div class="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div class="fixed inset-0 bg-black/50" (click)="openChange.emit(false)"></div>
      <div
        class="relative z-50 bg-card rounded-2xl shadow-lg border border-border max-w-5xl w-full max-h-[90vh] overflow-auto"
        (click)="$event.stopPropagation()"
      >
        <div class="sticky top-0 bg-card border-b border-border px-6 py-4 flex items-center justify-between shrink-0">
          <h2 class="font-display text-xl font-bold text-foreground">Informe General del Cliente</h2>
          <button
            type="button"
            (click)="openChange.emit(false)"
            class="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted"
            aria-label="Cerrar"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
          </button>
        </div>

        <div class="p-6 space-y-5">
          <div>
            <label class="block text-sm font-medium text-foreground mb-1.5">Título del informe</label>
            <input
              type="text"
              [value]="titulo()"
              (input)="titulo.set($any($event.target).value)"
              class="w-full rounded-xl border-2 border-primary/30 bg-background px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary"
            />
          </div>

          <div class="text-sm text-muted-foreground space-y-1">
            <p><strong class="text-foreground">Fecha:</strong> {{ fecha }}</p>
            <p><strong class="text-foreground">Cliente:</strong> {{ cliente().nombre }}</p>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div class="min-w-0 rounded-xl border border-border/50 bg-muted/50 p-4">
              <p class="text-xs text-muted-foreground mb-1 text-center">Cobrado</p>
              <p class="font-bold tabular-nums text-foreground text-center text-lg leading-tight break-words">
                {{ data.formatCurrency(totalCobrado()) }}
              </p>
            </div>
            <div class="min-w-0 rounded-xl border border-border/50 bg-muted/50 p-4">
              <p class="text-xs text-muted-foreground mb-1 text-center">Pagado</p>
              <p class="font-bold tabular-nums text-foreground text-center text-lg leading-tight break-words">
                {{ data.formatCurrency(totalPagado()) }}
              </p>
            </div>
            <div class="min-w-0 rounded-xl border-2 border-primary/30 bg-primary/5 p-4">
              <p class="text-xs text-muted-foreground mb-1 text-center">Deuda a la fecha</p>
              <p class="font-bold tabular-nums text-primary text-center text-lg leading-tight break-words">
                {{ data.formatCurrency(saldo()) }}
              </p>
            </div>
            <div class="min-w-0 rounded-xl border border-border/50 bg-muted/50 p-4">
              <p class="text-xs text-muted-foreground mb-1 text-center">Honorarios</p>
              <p class="font-bold tabular-nums text-foreground text-center text-lg leading-tight break-words">
                {{ data.formatCurrency(totalHonorarios()) }}
              </p>
            </div>
          </div>

          <div>
            <p class="block text-sm font-medium text-foreground mb-2">Color de las gráficas</p>
            <div class="flex flex-wrap gap-2">
              @for (opt of paletteOptions; track opt.id) {
                <button
                  type="button"
                  (click)="chartPalette.set(opt.id)"
                  class="inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-sm font-medium transition-colors"
                  [class.border-foreground]="chartPalette() === opt.id"
                  [class.bg-muted]="chartPalette() === opt.id"
                  [class.border-border]="chartPalette() !== opt.id"
                  [attr.aria-pressed]="chartPalette() === opt.id"
                >
                  <span
                    class="h-4 w-4 rounded-full shrink-0 ring-1 ring-black/10"
                    [style.background-color]="opt.color"
                  ></span>
                  {{ opt.label }}
                </button>
              }
            </div>
          </div>

          <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
            @if (resumenFinancieroData(); as dough) {
              <div class="rounded-xl border border-border p-4">
                <h3 class="text-sm font-semibold text-foreground mb-3">Resumen financiero</h3>
                <div class="h-[240px]">
                  <canvas
                    baseChart
                    [data]="dough"
                    [options]="doughnutOptions"
                    type="doughnut"
                  ></canvas>
                </div>
              </div>
            }

            @if (cuentasAbiertas().length > 0) {
              <div class="rounded-xl border border-border p-4">
                <h3 class="text-sm font-semibold text-foreground mb-3">Deuda a la fecha por edad en mora</h3>
                <div class="h-[240px]">
                  <canvas
                    baseChart
                    [data]="barEdadMoraData()"
                    [options]="barEdadMoraOptions()"
                    type="bar"
                  ></canvas>
                </div>
              </div>
            }
          </div>

          @if (cuentasAbiertas().length > 0) {
            <div class="rounded-xl border border-border p-4">
              <h3 class="text-sm font-semibold text-foreground mb-3">Deuda a la fecha por unidad</h3>
              <div [style.height.px]="unidadChartHeight()">
                <canvas
                  baseChart
                  [data]="barDeudaUnidadData()"
                  [options]="barDeudaUnidadOptions"
                  type="bar"
                ></canvas>
              </div>
            </div>
          }

          @if (barHonorariosUnidadData(); as honorariosChart) {
            <div class="rounded-xl border border-border p-4">
              <h3 class="text-sm font-semibold text-foreground mb-3">Honorarios por unidad</h3>
              <div [style.height.px]="honorariosChartHeight()">
                <canvas
                  baseChart
                  [data]="honorariosChart"
                  [options]="barDeudaUnidadOptions"
                  type="bar"
                ></canvas>
              </div>
            </div>
          }

          @if (hasCobradoPagadoChart()) {
            <div class="rounded-xl border border-border p-4">
              <h3 class="text-sm font-semibold text-foreground mb-3">Cobrado vs Pagado por periodo</h3>
              <div class="h-[280px]">
                <canvas
                  baseChart
                  [data]="barCobradoPagadoData()"
                  [options]="barCobradoPagadoOptions"
                  type="bar"
                ></canvas>
              </div>
            </div>
          }

          <div>
            <h3 class="text-sm font-semibold text-foreground mb-2">Por cuenta (unidad)</h3>
            <p class="text-xs text-muted-foreground mb-2">
              Solo propiedades con deuda abierta (excluye deuda 0). Incluye inicio y fin del cobro.
            </p>
            <div class="overflow-x-auto rounded-xl border border-border">
              <table class="w-full min-w-[64rem] text-sm">
                <thead>
                  <tr class="border-b border-border bg-muted/30">
                    <th class="text-left px-3 py-2 font-semibold text-muted-foreground">Unidad</th>
                    <th class="deudor-col text-left px-3 py-2 font-semibold text-muted-foreground">Deudor</th>
                    <th class="text-left px-3 py-2 font-semibold text-muted-foreground">Documento</th>
                    <th class="text-left px-3 py-2 font-semibold text-muted-foreground">Correo</th>
                    <th class="text-right px-3 py-2 font-semibold text-muted-foreground">Edad en mora</th>
                    <th class="text-right px-3 py-2 font-semibold text-muted-foreground">Inicio del cobro</th>
                    <th class="text-right px-3 py-2 font-semibold text-muted-foreground">Fin del cobro</th>
                    <th class="text-right px-3 py-2 font-semibold text-muted-foreground">Deuda a la fecha</th>
                    <th class="text-right px-3 py-2 font-semibold text-muted-foreground">Honorarios</th>
                  </tr>
                </thead>
                <tbody>
                  @for (row of resumenActivas(); track row.identificador) {
                    <tr class="border-b border-border/50">
                      <td class="px-3 py-2 font-medium align-top">{{ row.identificador }}</td>
                      <td class="deudor-col px-3 py-2 align-top max-w-[11rem]">
                        <app-deudor-cell [cuenta]="row.cuenta" />
                      </td>
                      <td class="px-3 py-2 text-muted-foreground align-top whitespace-nowrap">
                        {{ row.documentoLabel }}
                      </td>
                      <td class="px-3 py-2 text-muted-foreground align-top max-w-[12rem]">
                        <div class="truncate" [title]="row.correo">{{ row.correo }}</div>
                      </td>
                      <td
                        class="px-3 py-2 text-right align-top max-w-[14rem]"
                        [title]="data.formatResumenMoraTooltip(row)"
                      >
                        <div class="font-medium tabular-nums text-foreground">
                          {{ data.formatDiasMora(row.edad_mora_dias) }}
                        </div>
                        <div class="text-xs text-muted-foreground mt-1 leading-snug">
                          {{ data.formatEtapaCobranzaCorta(row.edad_mora_dias, row.deuda) }}
                        </div>
                      </td>
                      <td class="px-3 py-2 text-right tabular-nums align-top whitespace-nowrap text-muted-foreground">
                        {{ data.formatFechaCorta(row.fecha_inicio_cobro) }}
                      </td>
                      <td class="px-3 py-2 text-right tabular-nums align-top whitespace-nowrap text-muted-foreground">
                        {{ data.formatFechaCorta(row.fecha_fin_cobro) }}
                      </td>
                      <td class="px-3 py-2 text-right tabular-nums font-semibold align-top whitespace-nowrap">
                        {{ data.formatDeuda(row.deuda) }}
                      </td>
                      <td class="px-3 py-2 text-right tabular-nums align-top whitespace-nowrap">
                        @if (row.honorarios != null) {
                          {{ data.formatCurrency(row.honorarios) }}
                        } @else {
                          <span class="text-muted-foreground">—</span>
                        }
                      </td>
                    </tr>
                  } @empty {
                    <tr>
                      <td colspan="9" class="px-3 py-4 text-sm text-muted-foreground">
                        No hay unidades con deuda activa.
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          </div>

          <div>
            <h3 class="text-sm font-semibold text-foreground mb-2">Historial de pagos</h3>
            <div class="overflow-x-auto rounded-xl border border-border">
              <table class="w-full text-sm">
                <thead>
                  <tr class="border-b border-border bg-muted/30">
                    <th class="text-left px-3 py-2 font-semibold text-muted-foreground">Cuenta</th>
                    <th class="text-left px-3 py-2 font-semibold text-muted-foreground">Periodo</th>
                    <th class="text-left px-3 py-2 font-semibold text-muted-foreground">Concepto</th>
                    <th class="text-right px-3 py-2 font-semibold text-muted-foreground">Valor cobrado</th>
                    <th class="text-right px-3 py-2 font-semibold text-muted-foreground">Valor pagado</th>
                    <th class="text-left px-3 py-2 font-semibold text-muted-foreground">Estado</th>
                    <th class="text-left px-3 py-2 font-semibold text-muted-foreground">Fecha pago</th>
                    <th class="text-right px-3 py-2 font-semibold text-muted-foreground">Deuda a la fecha</th>
                  </tr>
                </thead>
                <tbody>
                  @if (allData().length === 0) {
                    <tr>
                      <td colspan="8" class="px-3 py-4 text-sm text-muted-foreground">
                        No hay historial de pagos en las propiedades de este cliente.
                      </td>
                    </tr>
                  } @else {
                    @for (h of allData(); track h.id) {
                      <tr class="border-b border-border/50">
                        <td class="px-3 py-2">{{ h.cuenta }}</td>
                        <td class="px-3 py-2 font-mono">{{ h.periodo }}</td>
                        <td class="px-3 py-2">{{ data.conceptoLabels[h.concepto] }}</td>
                        <td class="px-3 py-2 text-right tabular-nums">{{ data.formatCurrency(h.valor_cobrado) }}</td>
                        <td class="px-3 py-2 text-right tabular-nums">{{ data.formatCurrency(h.valor_pagado) }}</td>
                        <td class="px-3 py-2">{{ data.estadoPagoLabels[h.estado_pago] }}</td>
                        <td class="px-3 py-2 text-muted-foreground whitespace-nowrap">{{ data.formatFechaPago(h) }}</td>
                        <td class="px-3 py-2 text-right tabular-nums">{{ data.formatDeuda(data.getDeudaParaHistorialPago(h.cuentaRef, h)) }}</td>
                      </tr>
                    }
                  }
                </tbody>
              </table>
            </div>
          </div>

          <div>
            <h3 class="text-sm font-semibold text-foreground mb-2">Trazabilidad de cobro por unidad</h3>
            <div class="overflow-x-auto rounded-xl border border-border">
              <table class="w-full text-sm">
                <thead>
                  <tr class="border-b border-border bg-muted/30">
                    <th class="text-left px-3 py-2 font-semibold text-muted-foreground">Unidad</th>
                    <th class="text-left px-3 py-2 font-semibold text-muted-foreground">Fecha</th>
                    <th class="text-left px-3 py-2 font-semibold text-muted-foreground">Estado</th>
                    <th class="text-left px-3 py-2 font-semibold text-muted-foreground">Tipo</th>
                    <th class="text-left px-3 py-2 font-semibold text-muted-foreground">Descripción</th>
                  </tr>
                </thead>
                <tbody>
                  @if (gestionesPorUnidad().length === 0) {
                    <tr>
                      <td colspan="5" class="px-3 py-4 text-sm text-muted-foreground">
                        No hay trazabilidad de cobro registrada en las unidades de este cliente.
                      </td>
                    </tr>
                  } @else {
                    @for (row of gestionesPorUnidad(); track $index) {
                      <tr class="border-b border-border/50">
                        <td class="px-3 py-2 font-medium">{{ row[0] }}</td>
                        <td class="px-3 py-2 text-muted-foreground whitespace-nowrap">{{ row[1] }}</td>
                        <td class="px-3 py-2">{{ row[2] }}</td>
                        <td class="px-3 py-2">{{ row[3] }}</td>
                        <td class="px-3 py-2">{{ row[4] }}</td>
                      </tr>
                    }
                  }
                </tbody>
              </table>
            </div>
          </div>

          @if (tutelasError()) {
            <div class="rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">
              {{ tutelasError() }}
            </div>
          }

          @if (tutelas().length > 0) {
            <div>
              <h3 class="text-sm font-semibold text-foreground mb-2">Acciones de tutela</h3>
              <div class="overflow-x-auto rounded-xl border border-border">
                <table class="w-full text-sm">
                  <thead>
                    <tr class="border-b border-border bg-muted/30">
                      @for (h of tutelasHeaders; track h) {
                        <th class="text-left px-3 py-2 font-semibold text-muted-foreground whitespace-nowrap">{{ h }}</th>
                      }
                    </tr>
                  </thead>
                  <tbody>
                    @for (row of tutelasRows(); track $index) {
                      <tr class="border-b border-border/50">
                        @for (cell of row; track $index; let first = $first) {
                          <td class="px-3 py-2" [class.font-mono]="first" [class.text-xs]="first">{{ cell }}</td>
                        }
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            </div>

            <div>
              <h3 class="text-sm font-semibold text-foreground mb-2">Trazabilidad de tutelas</h3>
              <div class="overflow-x-auto rounded-xl border border-border">
                <table class="w-full text-sm">
                  <thead>
                    <tr class="border-b border-border bg-muted/30">
                      @for (h of tutelasTrazabilidadHeaders; track h) {
                        <th class="text-left px-3 py-2 font-semibold text-muted-foreground whitespace-nowrap">{{ h }}</th>
                      }
                    </tr>
                  </thead>
                  <tbody>
                    @for (row of tutelasTrazabilidadRows(); track $index) {
                      <tr class="border-b border-border/50 align-top">
                        <td class="px-3 py-2 font-mono text-xs">{{ row[0] }}</td>
                        <td class="px-3 py-2 text-muted-foreground whitespace-nowrap">{{ row[1] }}</td>
                        <td class="px-3 py-2 whitespace-nowrap">{{ row[2] }}</td>
                        <td class="px-3 py-2 whitespace-pre-line">{{ row[3] }}</td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            </div>
          }

          @if (pqrsError()) {
            <div class="rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">
              {{ pqrsError() }}
            </div>
          }

          @if (pqrs().length > 0) {
            <div>
              <h3 class="text-sm font-semibold text-foreground mb-2">Radicados y PQR</h3>
              <div class="overflow-x-auto rounded-xl border border-border">
                <table class="w-full text-sm">
                  <thead>
                    <tr class="border-b border-border bg-muted/30">
                      @for (h of pqrsHeaders; track h) {
                        <th class="text-left px-3 py-2 font-semibold text-muted-foreground whitespace-nowrap">{{ h }}</th>
                      }
                    </tr>
                  </thead>
                  <tbody>
                    @for (row of pqrsRows(); track $index) {
                      <tr class="border-b border-border/50">
                        @for (cell of row; track $index; let first = $first) {
                          <td class="px-3 py-2" [class.font-mono]="first" [class.text-xs]="first">{{ cell }}</td>
                        }
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            </div>

            <div>
              <h3 class="text-sm font-semibold text-foreground mb-2">Trazabilidad de PQR</h3>
              <div class="overflow-x-auto rounded-xl border border-border">
                <table class="w-full text-sm">
                  <thead>
                    <tr class="border-b border-border bg-muted/30">
                      @for (h of pqrsTrazabilidadHeaders; track h) {
                        <th class="text-left px-3 py-2 font-semibold text-muted-foreground whitespace-nowrap">{{ h }}</th>
                      }
                    </tr>
                  </thead>
                  <tbody>
                    @for (row of pqrsTrazabilidadRows(); track $index) {
                      <tr class="border-b border-border/50 align-top">
                        <td class="px-3 py-2 font-mono text-xs">{{ row[0] }}</td>
                        <td class="px-3 py-2 text-muted-foreground whitespace-nowrap">{{ row[1] }}</td>
                        <td class="px-3 py-2 whitespace-nowrap">{{ row[2] }}</td>
                        <td class="px-3 py-2 whitespace-pre-line">{{ row[3] }}</td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            </div>
          }

          <div>
            <label class="block text-sm font-medium text-foreground mb-1.5">Notas adicionales (opcional)</label>
            <textarea
              [value]="notasExtra()"
              (input)="notasExtra.set($any($event.target).value)"
              placeholder="Agrega observaciones al informe..."
              rows="3"
              class="w-full rounded-xl border border-input bg-background px-4 py-2.5 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-primary"
            ></textarea>
          </div>

          <div class="flex flex-wrap gap-3 pt-2">
            <button
              type="button"
              (click)="downloadPdf()"
              class="flex-1 min-w-[140px] inline-flex items-center justify-center gap-2 rounded-xl bg-primary text-primary-foreground px-4 py-3 text-sm font-medium hover:opacity-90"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M12 18v-6"/><path d="M9 15l3 3 3-3"/></svg>
              Descargar PDF
            </button>
            <button
              type="button"
              (click)="downloadExcel()"
              class="flex-1 min-w-[140px] inline-flex items-center justify-center gap-2 rounded-xl border-2 border-primary text-primary px-4 py-3 text-sm font-medium hover:bg-primary/5"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M8 13h8"/><path d="M8 17h8"/><path d="M10 9h4"/></svg>
              Descargar Excel
            </button>
            <button
              type="button"
              (click)="downloadWord()"
              class="flex-1 min-w-[140px] inline-flex items-center justify-center gap-2 rounded-xl border-2 border-primary text-primary px-4 py-3 text-sm font-medium hover:bg-primary/5"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M16 13H8"/><path d="M16 17H8"/><path d="M10 9H8"/></svg>
              Descargar Word
            </button>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class ClientReportDialog {
  open = input<boolean>(true);
  cliente = input.required<Cliente>();
  cuentas = input.required<Cuenta[]>();
  openChange = output<boolean>();

  titulo = signal('');
  notasExtra = signal('');
  chartPalette = signal<ReportChartPalette>('morado');
  readonly paletteOptions = REPORT_CHART_PALETTE_OPTIONS;

  fecha = new Date().toLocaleDateString('es-CO', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  protected cuentasAbiertas = computed(() => cuentasConDeudaAbierta(this.data, this.cuentas()));

  allData = computed(() => {
    const props = this.cuentasAbiertas();
    return props.flatMap((p) => {
      const hist = this.data.getHistorialByCuenta(p.id);
      return hist.map((h) => ({ ...h, cuenta: p.identificador, cuentaRef: p }));
    });
  });

  totalCobrado = computed(() =>
    this.cuentasAbiertas().reduce((sum, p) => sum + this.data.getTotalCobradoParaCuenta(p), 0)
  );
  totalPagado = computed(() =>
    this.cuentasAbiertas().reduce((sum, p) => sum + this.data.getTotalPagadoParaCuenta(p), 0),
  );
  saldo = computed(() =>
    this.cuentasAbiertas().reduce((sum, p) => sum + this.data.getDeudaActualParaCuenta(p), 0)
  );
  totalHonorarios = computed(() => this.data.getTotalHonorariosParaCuentas(this.cuentasAbiertas()));

  resumenPorCuenta = computed(() =>
    buildClientReportResumenRows(this.data, this.cuentasAbiertas()),
  );
  resumenActivas = computed(() => filterResumenRowsConDeuda(this.resumenPorCuenta()));

  gestionesPorUnidad = computed(() =>
    buildUnidadGestionExportRows(this.data, this.cuentasAbiertas()),
  );

  private readonly tutelasService = inject(TutelasService);
  readonly tutelas = signal<TutelaInforme[]>([]);
  readonly tutelasError = signal<string | null>(null);
  readonly tutelasHeaders = TUTELAS_INFORME_HEADERS;
  readonly tutelasTrazabilidadHeaders = TUTELAS_TRAZABILIDAD_HEADERS;
  readonly tutelasRows = computed(() => buildTutelasInformeRows(this.tutelas()));
  readonly tutelasTrazabilidadRows = computed(() => buildTutelasTrazabilidadRows(this.tutelas()));

  private readonly pqrsService = inject(PqrsService);
  readonly pqrs = signal<PqrInforme[]>([]);
  readonly pqrsError = signal<string | null>(null);
  readonly pqrsHeaders = PQRS_INFORME_HEADERS;
  readonly pqrsTrazabilidadHeaders = PQRS_TRAZABILIDAD_HEADERS;
  readonly pqrsRows = computed(() => buildPqrsInformeRows(this.pqrs()));
  readonly pqrsTrazabilidadRows = computed(() => buildPqrsTrazabilidadRows(this.pqrs()));

  readonly barEdadMoraData = computed((): ChartConfiguration<'bar'>['data'] =>
    buildClienteUnidadesPorEdadMoraChartData(this.data, this.cuentasAbiertas(), {
      palette: this.chartPalette(),
    }),
  );

  readonly barEdadMoraOptions = computed(() =>
    buildEdadMoraChartOptions(unidadesEjeYFromEdadMoraChartData(this.barEdadMoraData()), {
      preview: true,
    }),
  );

  readonly resumenFinancieroData = computed(() =>
    buildClienteResumenFinancieroChartData(
      this.totalCobrado(),
      this.totalPagado(),
      this.saldo(),
      this.chartPalette(),
    ),
  );

  readonly doughnutOptions = PREVIEW_CHART_DOUGHNUT_OPTIONS;

  readonly barDeudaUnidadData = computed((): ChartConfiguration<'bar'>['data'] =>
    buildClienteDeudaPorCuentaChartData(this.data, this.cuentasAbiertas(), {
      palette: this.chartPalette(),
    }),
  );

  readonly barDeudaUnidadOptions = PREVIEW_CHART_DEUDA_UNIDAD_OPTIONS;

  readonly barHonorariosUnidadData = computed(() =>
    buildClienteHonorariosPorCuentaChartData(this.data, this.cuentasAbiertas(), {
      palette: this.chartPalette(),
    }),
  );

  readonly honorariosChartHeight = computed(() => {
    const chart = this.barHonorariosUnidadData();
    const n = chart?.labels?.length ?? 0;
    return suggestedUnidadChartHeightPx(n || 1);
  });

  readonly barCobradoPagadoData = computed((): ChartConfiguration<'bar'>['data'] =>
    buildClienteCobradoPagadoChartData(
      buildHistorialConCuenta(this.data, this.cuentasAbiertas()),
    ),
  );

  readonly hasCobradoPagadoChart = computed(
    () => (this.barCobradoPagadoData().labels?.length ?? 0) > 0,
  );

  readonly barCobradoPagadoOptions = PREVIEW_CHART_BAR_OPTIONS;

  readonly unidadChartHeight = computed(() =>
    suggestedUnidadChartHeightPx(this.cuentasAbiertas().length),
  );

  /** Solo inicializa título/notas al abrir el informe, no en cada refresco de datos del cliente. */
  private lastSyncedClienteKey: string | null = null;

  constructor(protected data: DataService) {
    effect(() => {
      if (!this.open()) {
        this.lastSyncedClienteKey = null;
        return;
      }
      const c = this.cliente();
      const key = c?.id ?? '';
      if (!key || this.lastSyncedClienteKey === key) return;
      this.lastSyncedClienteKey = key;
      if (c.nombre) this.titulo.set(`Informe General – ${c.nombre}`);
      this.notasExtra.set('');
      this.chartPalette.set('morado');
      void this.data.loadGestionesForCuentas(this.cuentas());
      this.tutelas.set([]);
      this.tutelasError.set(null);
      void this.tutelasService
        .listarParaInformeCliente(key)
        .then((items) => {
          if (this.lastSyncedClienteKey === key) this.tutelas.set(items);
        })
        .catch(() => {
          if (this.lastSyncedClienteKey === key) {
            this.tutelas.set([]);
            this.tutelasError.set('No se pudieron cargar las tutelas vinculadas a este cliente.');
          }
        });
      this.pqrs.set([]);
      this.pqrsError.set(null);
      void this.pqrsService
        .listarParaInformeCliente(key)
        .then((items) => {
          if (this.lastSyncedClienteKey === key) this.pqrs.set(items);
        })
        .catch(() => {
          if (this.lastSyncedClienteKey === key) {
            this.pqrs.set([]);
            this.pqrsError.set('No se pudieron cargar las PQR vinculadas a este cliente.');
          }
        });
    });
  }

  downloadPdf(): void {
    downloadClientGeneralReportPdf({
      data: this.data,
      cliente: this.cliente(),
      cuentas: this.cuentasAbiertas(),
      titulo: this.titulo(),
      notas: this.notasExtra(),
      fecha: this.fecha,
      chartPalette: this.chartPalette(),
      tutelas: this.tutelas(),
      pqrs: this.pqrs(),
    });
  }

  downloadExcel(): void {
    const c = this.cliente();
    const tituloDoc = this.titulo() || `Informe General – ${c.nombre}`;
    const allData = this.allData();
    const notas = this.notasExtra()?.trim();
    const resumenActivasRows = this.resumenActivas().map((row) => this.resumenCuentaExportRow(row));
    const gestionRows = this.gestionesPorUnidad();
    const wsData: (string | number)[][] = [
      [tituloDoc],
      [`Fecha: ${this.fecha}`],
      [`Cliente: ${c.nombre}`],
      [],
      ['Total Cobrado', this.data.formatCurrency(this.totalCobrado())],
      ['Total Pagado', this.data.formatCurrency(this.totalPagado())],
      ['Deuda a la fecha', this.data.formatCurrency(this.saldo())],
      ['Honorarios', this.data.formatCurrency(this.totalHonorarios())],
      ...(notas ? [[], ['Notas', notas], []] : []),
      [],
      ['Por cuenta (unidad)'],
      [...CLIENT_REPORT_RESUMEN_HEADERS],
      ...(resumenActivasRows.length
        ? resumenActivasRows
        : [['Sin unidades con deuda abierta', '', '', '', '', '', '', '', '']]),
      [],
      ['Historial de pagos'],
      ['Cuenta', 'Periodo', 'Concepto', 'Valor cobrado', 'Valor pagado', 'Estado', 'Fecha pago', 'Deuda a la fecha'],
      ...(allData.length > 0
        ? allData.map((h) => [
            h.cuenta,
            h.periodo,
            this.data.conceptoLabels[h.concepto],
            h.valor_cobrado,
            h.valor_pagado,
            this.data.estadoPagoLabels[h.estado_pago],
            this.data.formatFechaPago(h),
            this.data.getDeudaParaHistorialPago(h.cuentaRef, h),
          ])
        : [['Sin historial de pagos', '', '', '', '', '', '', '']]),
      [],
      ['Trazabilidad de cobro por unidad'],
      [...GESTION_EXPORT_HEADERS_CON_UNIDAD],
      ...(gestionRows.length
        ? gestionRows
        : [['No hay trazabilidad de cobro registrada en las unidades de este cliente.', '', '', '', '']]),
      ...(this.tutelas().length
        ? [
            [],
            ['Acciones de tutela'],
            [...TUTELAS_INFORME_HEADERS],
            ...this.tutelasRows(),
            [],
            ['Trazabilidad de tutelas'],
            [...TUTELAS_TRAZABILIDAD_HEADERS],
            ...this.tutelasTrazabilidadRows(),
          ]
        : []),
      ...(this.pqrs().length
        ? [
            [],
            ['Radicados y PQR'],
            [...PQRS_INFORME_HEADERS],
            ...this.pqrsRows(),
            [],
            ['Trazabilidad de PQR'],
            [...PQRS_TRAZABILIDAD_HEADERS],
            ...this.pqrsTrazabilidadRows(),
          ]
        : []),
    ];
    const ws = XLSX.utils.aoa_to_sheet(wsData);
    (ws as unknown as { '!cols': { wch: number }[] })['!cols'] = [
      { wch: 20 },
      { wch: 16 },
      { wch: 18 },
      { wch: 16 },
      { wch: 40 },
      { wch: 12 },
    ];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Informe General');
    XLSX.writeFile(
      wb,
      `informe_general_${c.nombre.replace(/\s/g, '_')}.xlsx`
    );
  }

  async downloadWord(): Promise<void> {
    const c = this.cliente();
    const tituloDoc = this.titulo() || `Informe General – ${c.nombre}`;
    const allData = this.allData();
    const notas = this.notasExtra()?.trim();
    const resumenActivas = this.resumenActivas();
    const gestionRows = this.gestionesPorUnidad();

    const children = [
      buildHeading(tituloDoc),
      buildParagraph(`Fecha: ${this.fecha}`),
      buildParagraph(`Cliente: ${c.nombre}`),
      buildSubheading('Resumen Financiero'),
      ...buildKeyValueLines([
        ['Total Cobrado', this.data.formatCurrency(this.totalCobrado())],
        ['Total Pagado', this.data.formatCurrency(this.totalPagado())],
        ['Deuda a la fecha', this.data.formatCurrency(this.saldo())],
        ['Honorarios', this.data.formatCurrency(this.totalHonorarios())],
      ]),
      ...(notas
        ? [buildSubheading('Notas'), buildParagraph(notas), buildSpacer()]
        : [buildSpacer()]),
      buildSubheading('Por cuenta (unidad)'),
      buildTable(
        [...CLIENT_REPORT_RESUMEN_HEADERS],
        resumenActivas.length
          ? resumenActivas.map((row) => this.resumenCuentaExportRow(row))
          : [['Sin unidades con deuda abierta', '—', '—', '—', '—', '—', '—', '—', '—']],
      ),
      buildSpacer(),
      buildSubheading('Historial de pagos'),
      ...(allData.length > 0
        ? [
            buildTable(
              ['Cuenta', 'Periodo', 'Concepto', 'Valor cobrado', 'Valor pagado', 'Estado', 'Fecha pago', 'Deuda a la fecha'],
              allData.map((h) => [
                h.cuenta,
                h.periodo,
                this.data.conceptoLabels[h.concepto],
                this.data.formatCurrency(h.valor_cobrado),
                this.data.formatCurrency(h.valor_pagado),
                this.data.estadoPagoLabels[h.estado_pago],
                this.data.formatFechaPago(h),
                this.data.formatDeuda(this.data.getDeudaParaHistorialPago(h.cuentaRef, h)),
              ]),
            ),
          ]
        : [buildParagraph('No hay historial de pagos en las propiedades de este cliente.')]),
      buildSpacer(),
      buildSubheading('Trazabilidad de cobro por unidad'),
      ...(gestionRows.length
        ? [buildTable([...GESTION_EXPORT_HEADERS_CON_UNIDAD], gestionRows)]
        : [
            buildParagraph(
              'No hay trazabilidad de cobro registrada en las unidades de este cliente.',
            ),
          ]),
      ...(this.tutelas().length
        ? [
            buildSpacer(),
            buildSubheading('Acciones de tutela'),
            buildTable([...TUTELAS_INFORME_HEADERS], this.tutelasRows()),
            buildSpacer(),
            buildSubheading('Trazabilidad de tutelas'),
            buildTable(
              [...TUTELAS_TRAZABILIDAD_HEADERS],
              this.tutelasTrazabilidadRows().map((row) => row.map((cell) => cell.replaceAll('\n', ' · '))),
            ),
          ]
        : []),
      ...(this.pqrs().length
        ? [
            buildSpacer(),
            buildSubheading('Radicados y PQR'),
            buildTable([...PQRS_INFORME_HEADERS], this.pqrsRows()),
            buildSpacer(),
            buildSubheading('Trazabilidad de PQR'),
            buildTable(
              [...PQRS_TRAZABILIDAD_HEADERS],
              this.pqrsTrazabilidadRows().map((row) => row.map((cell) => cell.replaceAll('\n', ' · '))),
            ),
          ]
        : []),
    ];

    await saveDocx(`informe_general_${c.nombre.replace(/\s/g, '_')}.docx`, children);
  }

  private resumenCuentaExportRow(row: ReturnType<typeof buildClientReportResumenRows>[number]): string[] {
    return resumenCuentaPdfRow(this.data, row);
  }

}
