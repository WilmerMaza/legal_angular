import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { Cliente, Cuenta } from '../models';
import type { DataService } from '../services/data.service';
import { renderChartToPng, type ChartPngResult } from './chart-to-png';
import {
  buildClienteCobradoPagadoChartData,
  buildClienteDeudaPorCuentaChartData,
  buildClienteHonorariosPorCuentaChartData,
  buildClienteResumenFinancieroChartData,
  buildClienteUnidadesPorEdadMoraChartData,
  buildEdadMoraChartOptions,
  buildHistorialConCuenta,
  CLIENT_CHART_BAR_HORIZONTAL_OPTIONS,
  CLIENT_CHART_BAR_OPTIONS,
  CLIENT_CHART_DOUGHNUT_OPTIONS,
  type ReportChartPalette,
  unidadesEjeYFromEdadMoraChartData,
} from './client-chart-data';
import type { PqrInforme } from '../services/pqrs.service';
import type { TutelaInforme } from '../services/tutelas.service';
import {
  buildUnidadGestionExportRows,
  GESTION_EXPORT_HEADERS_CON_UNIDAD,
} from './gestion-report';
import {
  buildPqrsInformeRows,
  buildPqrsTrazabilidadRows,
  PQRS_INFORME_HEADERS,
  PQRS_TRAZABILIDAD_HEADERS,
} from './pqrs-report';
import {
  buildTutelasInformeRows,
  buildTutelasTrazabilidadRows,
  TUTELAS_INFORME_HEADERS,
  TUTELAS_TRAZABILIDAD_HEADERS,
} from './tutelas-report';

export type ClientReportResumenRow = {
  cuenta: Cuenta;
  identificador: string;
  documentoLabel: string;
  correo: string;
  deuda: number;
  honorarios: number | null;
  edad_mora_dias: number | null;
  fecha_inicio_cobro: string | null;
  fecha_fin_cobro: string | null;
  fecha_alta: string | null;
};

export function buildClientReportResumenRows(
  data: DataService,
  cuentas: Cuenta[],
): ClientReportResumenRow[] {
  return cuentas.map((p) => {
    const r = data.getResumenMoraCobroParaCuenta(p);
    const docLabel = p.cobro_tipo_persona === 'natural' ? 'CC' : 'NIT';
    const documento = p.cobro_documento?.trim() || '—';
    return {
      cuenta: p,
      identificador: p.identificador,
      documentoLabel: documento === '—' ? '—' : `${docLabel} ${documento}`,
      correo: data.formatDeudorEmailCorto(p) || '—',
      deuda: data.getDeudaActualParaCuenta(p),
      honorarios: data.getHonorariosParaCuenta(p).monto,
      edad_mora_dias: r.edad_mora_dias,
      fecha_inicio_cobro: r.fecha_inicio_cobro,
      fecha_fin_cobro: r.fecha_fin_cobro,
      fecha_alta: r.fecha_alta,
    };
  });
}

export const CLIENT_REPORT_RESUMEN_HEADERS = [
  'Unidad',
  'Deudor',
  'Documento',
  'Correo',
  'Edad en mora',
  'Inicio del cobro',
  'Fin del cobro',
  'Deuda a la fecha',
  'Honorarios',
] as const;

/** Unidades con deuda abierta (excluye deuda 0 del informe y gráficas de cartera). */
export function cuentasConDeudaAbierta(data: DataService, cuentas: Cuenta[]): Cuenta[] {
  return cuentas.filter((p) => data.getDeudaActualParaCuenta(p) > 0);
}

export function filterResumenRowsConDeuda(rows: ClientReportResumenRow[]): ClientReportResumenRow[] {
  return rows.filter((row) => row.deuda > 0);
}

export function resumenCuentaPdfRow(data: DataService, row: ClientReportResumenRow): string[] {
  return [
    row.identificador,
    data.formatDeudorCorto(row.cuenta),
    row.documentoLabel,
    row.correo,
    data.formatDiasMora(row.edad_mora_dias),
    data.formatFechaCorta(row.fecha_inicio_cobro),
    data.formatFechaCorta(row.fecha_fin_cobro),
    data.formatDeuda(row.deuda),
    row.honorarios != null ? data.formatCurrency(row.honorarios) : '—',
  ];
}

export type ClientReportChartImages = {
  resumenFinanciero: ChartPngResult | null;
  deudaPorUnidad: ChartPngResult | null;
  honorariosPorUnidad: ChartPngResult | null;
  cobradoPagado: ChartPngResult | null;
  unidadesPorEdadMora: ChartPngResult | null;
};

/** Genera PNG offscreen de las gráficas del cliente (portal / informe). */
export function buildClientReportChartImages(
  data: DataService,
  cuentas: Cuenta[],
  options?: { palette?: ReportChartPalette },
): ClientReportChartImages {
  const palette = options?.palette ?? 'morado';
  const historial = buildHistorialConCuenta(data, cuentas);
  const cuentasAbiertas = cuentasConDeudaAbierta(data, cuentas);

  const cobrado = cuentas.reduce((sum, p) => sum + data.getTotalCobradoParaCuenta(p), 0);
  const pagado = cuentas.reduce((sum, p) => sum + data.getTotalPagadoParaCuenta(p), 0);
  const deuda = cuentasAbiertas.reduce((sum, p) => sum + data.getDeudaActualParaCuenta(p), 0);
  const resumenData = buildClienteResumenFinancieroChartData(cobrado, pagado, deuda, palette);
  const resumenFinanciero = resumenData
    ? renderChartToPng(
        {
          type: 'doughnut',
          data: resumenData,
          options: CLIENT_CHART_DOUGHNUT_OPTIONS,
        },
        { width: 700, height: 380 },
      )
    : null;

  const deudaPorUnidad =
    cuentasAbiertas.length > 0
      ? renderChartToPng(
          {
            type: 'bar',
            data: buildClienteDeudaPorCuentaChartData(data, cuentasAbiertas, { palette }),
            options: CLIENT_CHART_BAR_HORIZONTAL_OPTIONS,
          },
          {
            width: 900,
            height: Math.min(700, Math.max(280, 56 + cuentasAbiertas.length * 36)),
          },
        )
      : null;

  const honorariosData = buildClienteHonorariosPorCuentaChartData(data, cuentas, { palette });
  const honorariosPorUnidad = honorariosData
    ? renderChartToPng(
        {
          type: 'bar',
          data: honorariosData,
          options: CLIENT_CHART_BAR_HORIZONTAL_OPTIONS,
        },
        {
          width: 900,
          height: Math.min(
            700,
            Math.max(280, 56 + (honorariosData.labels?.length ?? 1) * 36),
          ),
        },
      )
    : null;

  const cobradoPagado =
    historial.length > 0
      ? renderChartToPng(
          {
            type: 'bar',
            data: buildClienteCobradoPagadoChartData(historial),
            options: CLIENT_CHART_BAR_OPTIONS,
          },
          { width: 900, height: 400 },
        )
      : null;

  const unidadesPorEdadMoraData =
    cuentasAbiertas.length > 0
      ? buildClienteUnidadesPorEdadMoraChartData(data, cuentasAbiertas, { palette })
      : null;
  const unidadesPorEdadMora = unidadesPorEdadMoraData
    ? renderChartToPng(
        {
          type: 'bar',
          data: unidadesPorEdadMoraData,
          options: buildEdadMoraChartOptions(
            unidadesEjeYFromEdadMoraChartData(unidadesPorEdadMoraData),
          ),
        },
        { width: 900, height: 380 },
      )
    : null;

  return {
    resumenFinanciero,
    deudaPorUnidad,
    honorariosPorUnidad,
    cobradoPagado,
    unidadesPorEdadMora,
  };
}

function appendChartToPdf(
  doc: jsPDF,
  title: string,
  chart: ChartPngResult,
  startY: number,
): number {
  const pageHeight = doc.internal.pageSize.getHeight();
  const pageWidth = doc.internal.pageSize.getWidth();
  const marginX = 14;
  const maxWidth = pageWidth - marginX * 2;
  const aspect = chart.height / chart.width;
  const imgWidth = maxWidth;
  const imgHeight = imgWidth * aspect;
  let y = startY;

  if (y + 10 + imgHeight > pageHeight - 14) {
    doc.addPage();
    y = 20;
  }

  doc.setFontSize(11);
  doc.text(title, marginX, y);
  y += 6;
  doc.addImage(chart.dataUrl, 'PNG', marginX, y, imgWidth, imgHeight);
  return y + imgHeight + 10;
}

export function downloadClientGeneralReportPdf(options: {
  data: DataService;
  cliente: Cliente;
  cuentas: Cuenta[];
  titulo?: string;
  notas?: string;
  fecha?: string;
  chartPalette?: ReportChartPalette;
  tutelas?: TutelaInforme[];
  pqrs?: PqrInforme[];
}): void {
  const { data, cliente, cuentas } = options;
  const tituloDoc = options.titulo?.trim() || `Informe General – ${cliente.nombre}`;
  const fecha =
    options.fecha ??
    new Date().toLocaleDateString('es-CO', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  const notas = options.notas?.trim();
  const cuentasAbiertas = cuentasConDeudaAbierta(data, cuentas);
  const totalCobrado = cuentasAbiertas.reduce((sum, p) => sum + data.getTotalCobradoParaCuenta(p), 0);
  const totalPagado = cuentasAbiertas.reduce((sum, p) => sum + data.getTotalPagadoParaCuenta(p), 0);
  const saldo = cuentasAbiertas.reduce((sum, p) => sum + data.getDeudaActualParaCuenta(p), 0);
  const totalHonorarios = data.getTotalHonorariosParaCuentas(cuentasAbiertas);
  const resumenActivas = filterResumenRowsConDeuda(buildClientReportResumenRows(data, cuentasAbiertas));
  const transacciones = cuentasAbiertas.flatMap((p) => {
    const hist = data.getHistorialByCuenta(p.id);
    return hist.map((h) => ({ ...h, cuenta: p.identificador, cuentaRef: p }));
  });
  const charts = buildClientReportChartImages(data, cuentasAbiertas, {
    palette: options.chartPalette ?? 'morado',
  });

  const doc = new jsPDF();
  doc.setFontSize(16);
  doc.text(tituloDoc, 14, 20);
  doc.setFontSize(10);
  doc.text(`Fecha: ${fecha}`, 14, 28);
  doc.text(`Cliente: ${cliente.nombre}`, 14, 34);
  doc.setFontSize(11);
  doc.text('Resumen Financiero', 14, 46);
  doc.setFontSize(10);
  doc.text(`Total Cobrado: ${data.formatCurrency(totalCobrado)}`, 14, 53);
  doc.text(`Total Pagado: ${data.formatCurrency(totalPagado)}`, 14, 59);
  doc.setFont(undefined as unknown as string, 'bold');
  doc.text(`Deuda a la fecha: ${data.formatCurrency(saldo)}`, 14, 65);
  doc.setFont(undefined as unknown as string, 'normal');
  doc.text(`Honorarios: ${data.formatCurrency(totalHonorarios)}`, 14, 71);

  let startY = 80;
  if (notas) {
    doc.setFontSize(10);
    doc.text('Notas:', 14, startY);
    startY += 6;
    const lines = doc.splitTextToSize(notas, 180);
    doc.text(lines, 14, startY);
    startY += lines.length * 5 + 8;
  }

  if (charts.resumenFinanciero) {
    startY = appendChartToPdf(doc, 'Resumen financiero', charts.resumenFinanciero, startY);
  }
  if (charts.deudaPorUnidad) {
    startY = appendChartToPdf(doc, 'Deuda a la fecha por unidad', charts.deudaPorUnidad, startY);
  }
  if (charts.honorariosPorUnidad) {
    startY = appendChartToPdf(doc, 'Honorarios por unidad', charts.honorariosPorUnidad, startY);
  }
  if (charts.cobradoPagado) {
    startY = appendChartToPdf(
      doc,
      'Cobrado vs Pagado por periodo',
      charts.cobradoPagado,
      startY,
    );
  }
  if (charts.unidadesPorEdadMora) {
    startY = appendChartToPdf(
      doc,
      'Deuda a la fecha por edad en mora',
      charts.unidadesPorEdadMora,
      startY,
    );
  }

  doc.setFontSize(11);
  doc.text('Por cuenta (unidad)', 14, startY);
  doc.setFontSize(10);
  startY += 6;
  autoTable(doc, {
    startY,
    head: [[...CLIENT_REPORT_RESUMEN_HEADERS]],
    body:
      resumenActivas.length > 0
        ? resumenActivas.map((row) => resumenCuentaPdfRow(data, row))
        : [['Sin unidades con deuda abierta', '—', '—', '—', '—', '—', '—', '—', '—']],
    styles: { fontSize: 8 },
    headStyles: { fillColor: [107, 60, 200] },
  });

  const docLt = doc as unknown as { lastAutoTable?: { finalY: number } };
  const yAfterResumen = docLt.lastAutoTable?.finalY ?? startY + 24;

  doc.setFontSize(11);
  doc.text('Historial de pagos', 14, yAfterResumen + 8);
  doc.setFontSize(10);
  autoTable(doc, {
    startY: yAfterResumen + 14,
    head: [['Cuenta', 'Periodo', 'Concepto', 'Valor cobrado', 'Valor pagado', 'Estado', 'Fecha pago', 'Deuda a la fecha']],
    body:
      transacciones.length > 0
        ? transacciones.map((h) => [
            h.cuenta,
            h.periodo,
            data.conceptoLabels[h.concepto],
            data.formatCurrency(h.valor_cobrado),
            data.formatCurrency(h.valor_pagado),
            data.estadoPagoLabels[h.estado_pago],
            data.formatFechaPago(h),
            data.formatDeuda(data.getDeudaParaHistorialPago(h.cuentaRef, h)),
          ])
        : [['Sin historial de pagos', '—', '—', '—', '—', '—', '—', '—']],
    styles: { fontSize: 8 },
    headStyles: { fillColor: [107, 60, 200] },
  });

  const yAfterTx = docLt.lastAutoTable?.finalY ?? yAfterResumen + 24;
  const gestionRows = buildUnidadGestionExportRows(data, cuentasAbiertas);
  doc.setFontSize(11);
  doc.text('Trazabilidad de cobro por unidad', 14, yAfterTx + 10);
  if (gestionRows.length === 0) {
    doc.setFontSize(10);
    doc.text(
      'No hay trazabilidad de cobro registrada en las unidades de este cliente.',
      14,
      yAfterTx + 16,
    );
  } else {
    autoTable(doc, {
      startY: yAfterTx + 14,
      head: [[...GESTION_EXPORT_HEADERS_CON_UNIDAD]],
      body: gestionRows,
      styles: { fontSize: 8, overflow: 'linebreak' },
      columnStyles: { 4: { cellWidth: 70 } },
      headStyles: { fillColor: [107, 60, 200] },
    });
  }

  const tutelas = options.tutelas ?? [];
  let yCursor =
    gestionRows.length > 0 ? (docLt.lastAutoTable?.finalY ?? yAfterTx + 24) : yAfterTx + 18;
  if (tutelas.length > 0) {
    let y = yCursor + 10;
    if (y > doc.internal.pageSize.getHeight() - 40) {
      doc.addPage();
      y = 20;
    }
    doc.setFontSize(11);
    doc.text('Acciones de tutela', 14, y);
    autoTable(doc, {
      startY: y + 4,
      head: [[...TUTELAS_INFORME_HEADERS]],
      body: buildTutelasInformeRows(tutelas),
      styles: { fontSize: 8, overflow: 'linebreak' },
      headStyles: { fillColor: [107, 60, 200] },
    });

    const yAfterTutelas = (docLt.lastAutoTable?.finalY ?? y + 24) + 10;
    y = yAfterTutelas;
    if (y > doc.internal.pageSize.getHeight() - 40) {
      doc.addPage();
      y = 20;
    }
    doc.setFontSize(11);
    doc.text('Trazabilidad de tutelas', 14, y);
    autoTable(doc, {
      startY: y + 4,
      head: [[...TUTELAS_TRAZABILIDAD_HEADERS]],
      body: buildTutelasTrazabilidadRows(tutelas),
      styles: { fontSize: 8, overflow: 'linebreak' },
      columnStyles: { 3: { cellWidth: 90 } },
      headStyles: { fillColor: [107, 60, 200] },
    });
    yCursor = docLt.lastAutoTable?.finalY ?? y + 24;
  }

  const pqrs = options.pqrs ?? [];
  if (pqrs.length > 0) {
    let y = yCursor + 10;
    if (y > doc.internal.pageSize.getHeight() - 40) {
      doc.addPage();
      y = 20;
    }
    doc.setFontSize(11);
    doc.text('Radicados y PQR', 14, y);
    autoTable(doc, {
      startY: y + 4,
      head: [[...PQRS_INFORME_HEADERS]],
      body: buildPqrsInformeRows(pqrs),
      styles: { fontSize: 8, overflow: 'linebreak' },
      headStyles: { fillColor: [107, 60, 200] },
    });

    const yAfterPqrs = (docLt.lastAutoTable?.finalY ?? y + 24) + 10;
    y = yAfterPqrs;
    if (y > doc.internal.pageSize.getHeight() - 40) {
      doc.addPage();
      y = 20;
    }
    doc.setFontSize(11);
    doc.text('Trazabilidad de PQR', 14, y);
    autoTable(doc, {
      startY: y + 4,
      head: [[...PQRS_TRAZABILIDAD_HEADERS]],
      body: buildPqrsTrazabilidadRows(pqrs),
      styles: { fontSize: 8, overflow: 'linebreak' },
      columnStyles: { 3: { cellWidth: 90 } },
      headStyles: { fillColor: [107, 60, 200] },
    });
  }

  doc.save(`informe_general_${cliente.nombre.replace(/\s/g, '_')}.pdf`);
}
