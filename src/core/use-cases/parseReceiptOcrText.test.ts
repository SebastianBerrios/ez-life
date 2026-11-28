import { describe, expect, it } from 'vitest';
import { parseReceiptOcrText } from './parseReceiptOcrText';

describe('parseReceiptOcrText (spec 018)', () => {
  const now = new Date(2026, 10, 27, 15, 0, 0);

  it('parses an outgoing Yape screenshot with recipient, message, amount and date', () => {
    const sample = `
      ¡Yapeaste!
      S/ 28.50
      CARLOS MENDOZA RUIZ
      27 nov. 2026 - 01:15 p. m.
      Mensaje: Almuerzo menu
      Nro. de operación: 04928172
      Destino: Yape
    `;
    const parsed = parseReceiptOcrText(sample, now);
    expect(parsed.type).toBe('EXPENSE');
    expect(parsed.provider).toBe('yape');
    expect(parsed.accountHint).toBe('yape');
    expect(parsed.amountCents).toBe(2850);
    expect(parsed.description).toBe('Carlos Mendoza Ruiz · Almuerzo menu');
    expect(parsed.date?.getFullYear()).toBe(2026);
    expect(parsed.date?.getMonth()).toBe(10);
    expect(parsed.date?.getDate()).toBe(27);
    expect(parsed.date?.getHours()).toBe(13);
    expect(parsed.date?.getMinutes()).toBe(15);
    expect(parsed.confidence).toBe('high');
  });

  it('parses an incoming Yape screenshot as INCOME', () => {
    const sample = `
      Te yapearon
      S/ 150.00
      De: Ana Torres
      26 nov. 2026 - 09:30 a. m.
    `;
    const parsed = parseReceiptOcrText(sample, now);
    expect(parsed.type).toBe('INCOME');
    expect(parsed.accountHint).toBe('yape');
    expect(parsed.amountCents).toBe(15000);
    expect(parsed.description).toBe('Ana Torres');
    expect(parsed.confidence).toBe('high');
  });

  it('parses a Plin payment voucher with comma decimal and DD/MM/YYYY date', () => {
    const sample = `
      Plin
      Pagaste
      S/ 45,90
      Para: Bodega San Jose
      Fecha y hora
      25/11/2026 18:40
      Comisión: Gratis
    `;
    const parsed = parseReceiptOcrText(sample, now);
    expect(parsed.type).toBe('EXPENSE');
    expect(parsed.provider).toBe('plin');
    expect(parsed.accountHint).toBe('plin');
    expect(parsed.amountCents).toBe(4590);
    expect(parsed.description).toBe('Bodega San Jose');
    expect(parsed.date?.getDate()).toBe(25);
    expect(parsed.date?.getMonth()).toBe(10);
    expect(parsed.date?.getHours()).toBe(18);
  });

  it('prefers IMPORTE TOTAL over subtotal and IGV on Peruvian printed boletas', () => {
    const sample = `
      TIENDAS TAMBO S.A.C.
      RUC 20563529378
      BOLETA DE VENTA ELECTRONICA
      AV. AREQUIPA 1234 LIMA
      SUBTOTAL S/ 16.95
      IGV 18% S/ 3.05
      IMPORTE TOTAL S/ 20.00
      Fecha: 2026-11-27
    `;
    const parsed = parseReceiptOcrText(sample, now);
    expect(parsed.type).toBe('EXPENSE');
    expect(parsed.provider).toBe('boleta');
    expect(parsed.amountCents).toBe(2000);
    expect(parsed.description).toBe('Tiendas Tambo S.a.c.');
    expect(parsed.date?.getDate()).toBe(27);
    expect(parsed.confidence).toBe('high');
  });

  it('returns low confidence without crashing when OCR text has no recognizable amount', () => {
    const parsed = parseReceiptOcrText('Imagen borrosa sin números válidos', now);
    expect(parsed.type).toBe('EXPENSE');
    expect(parsed.amountCents).toBeUndefined();
    expect(parsed.confidence).toBe('low');
  });
});
