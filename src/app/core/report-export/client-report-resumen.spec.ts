import {
  filterResumenRowsConDeuda,
  resumenCuentaPdfRow,
  type ClientReportResumenRow,
} from './client-general-report-pdf';
import type { Cuenta } from '../models';
import type { DataService } from '../services/data.service';

describe('informe general — inicio de cobro y deuda abierta', () => {
  const cuenta = { id: '1', identificador: 'A-1' } as Cuenta;

  const data = {
    formatDeudorCorto: () => 'Deudor',
    formatDiasMora: (d: number | null) => (d == null ? '—' : `${d} días`),
    formatFechaCorta: (v: string | null) => v ?? '—',
    formatDeuda: (v: number) => String(v),
    formatCurrency: (v: number) => String(v),
  } as unknown as DataService;

  const activa: ClientReportResumenRow = {
    cuenta,
    identificador: 'A-1',
    documentoLabel: 'CC 1',
    correo: 'a@x.com',
    deuda: 1000,
    honorarios: 100,
    edad_mora_dias: 30,
    fecha_inicio_cobro: '2026-01-10',
    fecha_fin_cobro: null,
    fecha_alta: '2025-12-01',
  };

  const saldada: ClientReportResumenRow = {
    ...activa,
    identificador: 'B-2',
    deuda: 0,
    fecha_inicio_cobro: '2025-06-01',
    fecha_fin_cobro: '2026-02-01',
  };

  it('excluye unidades con deuda 0 del informe', () => {
    expect(filterResumenRowsConDeuda([activa, saldada]).map((r) => r.identificador)).toEqual([
      'A-1',
    ]);
  });

  it('exporta inicio y fin del cobro como columnas propias', () => {
    expect(resumenCuentaPdfRow(data, activa)).toEqual([
      'A-1',
      'Deudor',
      'CC 1',
      'a@x.com',
      '30 días',
      '2026-01-10',
      '—',
      '1000',
      '100',
    ]);
  });
});
