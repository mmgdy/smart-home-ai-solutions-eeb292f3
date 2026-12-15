import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  AdminOrderItemRecord,
  AdminOrderRecord,
  formatEGP,
  getInvoiceNumber,
  getInvoicePaymentSummary,
  getOrderCustomerName,
  getOrderCustomerPhone,
  getOrderDeliveryAddress,
  getOrderFinancialBreakdown,
} from '@/lib/manualOrders';

const ARABIC_RE = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;

export interface InvoiceFontData {
  regularBase64: string;
  boldBase64: string;
}

let cachedBrowserFontsPromise: Promise<InvoiceFontData> | null = null;

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

export async function loadInvoiceFontsFromPublic(): Promise<InvoiceFontData> {
  if (!cachedBrowserFontsPromise) {
    cachedBrowserFontsPromise = (async () => {
      const [regRes, boldRes] = await Promise.all([
        fetch('/fonts/IBMPlexSansArabic-Regular.ttf'),
        fetch('/fonts/IBMPlexSansArabic-Bold.ttf'),
      ]);
      if (!regRes.ok || !boldRes.ok) {
        throw new Error('Failed to load embedded Arabic invoice fonts');
      }
      const [regBuf, boldBuf] = await Promise.all([regRes.arrayBuffer(), boldRes.arrayBuffer()]);
      return {
        regularBase64: arrayBufferToBase64(regBuf),
        boldBase64: arrayBufferToBase64(boldBuf),
      };
    })().catch((err) => {
      cachedBrowserFontsPromise = null;
      throw err;
    });
  }
  return cachedBrowserFontsPromise;
}

function hasArabicText(text: string): boolean {
  return ARABIC_RE.test(text);
}

/**
 * Draws single or multi-line logical text in jsPDF with full Arabic contextual shaping
 * and UAX#9 BiDi visual reordering (keeping embedded English/numbers like "414A" LTR).
 */
function drawBidiParagraph(
  doc: jsPDF,
  text: string,
  opts: {
    leftX: number;
    rightX: number;
    startY: number;
    maxWidth: number;
    lineHeight: number;
    forceAlign?: 'left' | 'right';
  },
): number {
  const rawParagraphs = String(text || '')
    .split(/\r?\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  if (rawParagraphs.length === 0) return opts.startY;

  let cursorY = opts.startY;
  for (const para of rawParagraphs) {
    const isRtl = hasArabicText(para);
    const align = opts.forceAlign ?? (isRtl ? 'right' : 'left');
    const anchorX = align === 'right' ? opts.rightX : opts.leftX;
    const wrappedLines: string[] = doc.splitTextToSize(para, opts.maxWidth);

    for (const line of wrappedLines) {
      const lineHasAr = hasArabicText(line);
      if (lineHasAr) {
        doc.text(line, anchorX, cursorY, {
          align,
          isInputVisual: false,
          isOutputVisual: true,
          isInputRtl: isRtl,
          isOutputRtl: false,
        } as any);
      } else {
        doc.text(line, anchorX, cursorY, { align });
      }
      cursorY += opts.lineHeight;
    }
  }
  return cursorY;
}

export function formatInvoiceDate(dateStr: string): string {
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

/**
 * Builds an A4 jsPDF document for an AzkaSmart order invoice with embedded Arabic + Latin fonts.
 */
export async function buildOrderInvoicePdfDocument(
  order: AdminOrderRecord,
  items: AdminOrderItemRecord[],
  preloadedFonts?: InvoiceFontData,
): Promise<{ doc: jsPDF; filename: string; invoiceNumber: string }> {
  const fonts = preloadedFonts ?? (await loadInvoiceFontsFromPublic());

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'pt',
    format: 'a4',
  });

  doc.addFileToVFS('IBMPlexSansArabic-Regular.ttf', fonts.regularBase64);
  doc.addFont('IBMPlexSansArabic-Regular.ttf', 'IBMPlexSansArabic', 'normal');
  doc.addFileToVFS('IBMPlexSansArabic-Bold.ttf', fonts.boldBase64);
  doc.addFont('IBMPlexSansArabic-Bold.ttf', 'IBMPlexSansArabic', 'bold');

  const FONT_NAME = 'IBMPlexSansArabic';
  const pageWidth = doc.internal.pageSize.getWidth(); // 595.28 pt
  const pageHeight = doc.internal.pageSize.getHeight(); // 841.89 pt
  const margin = 42;
  const contentWidth = pageWidth - margin * 2;

  const invoiceNumber = getInvoiceNumber(order);
  const invoiceDate = formatInvoiceDate(order.created_at);
  const customerName = getOrderCustomerName(order);
  const customerPhone = getOrderCustomerPhone(order);
  const deliveryAddress = getOrderDeliveryAddress(order);
  const notes = typeof order.shipping_address?.notes === 'string' ? order.shipping_address.notes.trim() : '';
  const paymentSummary = getInvoicePaymentSummary(order);
  const financials = getOrderFinancialBreakdown(order, items);

  // ─── 1. Header (#070D16 dark navy, white text, azkasmart.com) ────────
  const headerHeight = 92;
  doc.setFillColor(7, 13, 22); // #070D16
  doc.rect(0, 0, pageWidth, headerHeight, 'F');

  doc.setFont(FONT_NAME, 'bold');
  doc.setFontSize(24);
  doc.setTextColor(255, 255, 255);
  doc.text('AzkaSmart', margin, 44);

  doc.setFont(FONT_NAME, 'normal');
  doc.setFontSize(10.5);
  doc.setTextColor(210, 220, 235);
  doc.text('azkasmart.com', margin, 64);

  doc.setFont(FONT_NAME, 'bold');
  doc.setFontSize(18);
  doc.setTextColor(255, 255, 255);
  doc.text('INVOICE', pageWidth - margin, 44, { align: 'right' });

  doc.setFont(FONT_NAME, 'normal');
  doc.setFontSize(10);
  doc.setTextColor(210, 220, 235);
  doc.text(`#${invoiceNumber}`, pageWidth - margin, 64, { align: 'right' });

  // ─── 2. Invoice Metadata & Payment Status Strip ──────────────────────
  let y = headerHeight + 28;

  // Meta card background
  doc.setFillColor(248, 250, 252); // slate-50
  doc.setDrawColor(226, 232, 240); // slate-200
  doc.setLineWidth(0.8);
  doc.roundedRect(margin, y, contentWidth, 56, 6, 6, 'FD');

  const col1X = margin + 16;
  const col2X = margin + 195;
  const col3RightX = pageWidth - margin - 16;

  // Invoice Number
  doc.setFont(FONT_NAME, 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139);
  doc.text('INVOICE NUMBER', col1X, y + 20);
  doc.setFont(FONT_NAME, 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text(invoiceNumber, col1X, y + 39);

  // Invoice Date
  doc.setFont(FONT_NAME, 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139);
  doc.text('INVOICE DATE', col2X, y + 20);
  doc.setFont(FONT_NAME, 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text(invoiceDate, col2X, y + 39);

  // Payment Status + Method Badge (e.g. "Paid — InstaPay" in green)
  doc.setFont(FONT_NAME, 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139);
  doc.text('PAYMENT', col3RightX, y + 20, { align: 'right' });

  doc.setFont(FONT_NAME, 'bold');
  doc.setFontSize(10.5);
  if (paymentSummary.paymentStatus === 'paid') {
    doc.setTextColor(21, 128, 61); // emerald-700 / green
  } else if (paymentSummary.paymentStatus === 'partially_paid') {
    doc.setTextColor(180, 83, 9); // amber-700
  } else {
    doc.setTextColor(185, 28, 28); // red-700
  }
  doc.text(paymentSummary.combinedLabel, col3RightX, y + 39, { align: 'right' });

  y += 78;

  // ─── 3. Customer Name & Delivery Address Box (RTL Arabic supported) ──
  const customerIsRtl = hasArabicText(customerName) || hasArabicText(deliveryAddress);
  const innerPad = 16;
  const boxInnerWidth = contentWidth - innerPad * 2;

  // Pre-measure customer block height
  doc.setFont(FONT_NAME, 'bold');
  doc.setFontSize(12);
  const nameLines = doc.splitTextToSize(customerName, boxInnerWidth);

  doc.setFont(FONT_NAME, 'normal');
  doc.setFontSize(10.5);
  const addrLines = deliveryAddress ? doc.splitTextToSize(deliveryAddress, boxInnerWidth) : [];
  const hasPhone = Boolean(customerPhone);

  const customerBoxHeight =
    34 +
    nameLines.length * 17 +
    (hasPhone ? 16 : 0) +
    (addrLines.length > 0 ? 6 + addrLines.length * 16 : 0) +
    12;

  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.8);
  doc.roundedRect(margin, y, contentWidth, customerBoxHeight, 6, 6, 'FD');

  doc.setFont(FONT_NAME, 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139);
  if (customerIsRtl) {
    doc.text('BILL TO / DELIVERY DETAILS', pageWidth - margin - innerPad, y + 18, { align: 'right' });
  } else {
    doc.text('BILL TO / DELIVERY DETAILS', margin + innerPad, y + 18);
  }

  let custY = y + 37;
  doc.setFont(FONT_NAME, 'bold');
  doc.setFontSize(12);
  doc.setTextColor(15, 23, 42);
  custY = drawBidiParagraph(doc, customerName, {
    leftX: margin + innerPad,
    rightX: pageWidth - margin - innerPad,
    startY: custY,
    maxWidth: boxInnerWidth,
    lineHeight: 17,
    forceAlign: customerIsRtl ? 'right' : undefined,
  });

  if (hasPhone) {
    doc.setFont(FONT_NAME, 'normal');
    doc.setFontSize(10);
    doc.setTextColor(71, 85, 105);
    const phoneAlign = customerIsRtl ? 'right' : 'left';
    const phoneX = phoneAlign === 'right' ? pageWidth - margin - innerPad : margin + innerPad;
    doc.text(`Tel: ${customerPhone}`, phoneX, custY, { align: phoneAlign });
    custY += 16;
  }

  if (deliveryAddress) {
    custY += 3;
    doc.setFont(FONT_NAME, 'normal');
    doc.setFontSize(10.5);
    doc.setTextColor(51, 65, 85);
    drawBidiParagraph(doc, deliveryAddress, {
      leftX: margin + innerPad,
      rightX: pageWidth - margin - innerPad,
      startY: custY,
      maxWidth: boxInnerWidth,
      lineHeight: 16,
      forceAlign: customerIsRtl ? 'right' : undefined,
    });
  }

  y += customerBoxHeight + 22;

  // ─── 4. Items Table ──────────────────────────────────────────────────
  const arabicCellOriginals = new Map<number, string[]>();

  const tableRows = items.map((item) => [
    item.product_name,
    String(item.quantity),
    formatEGP(item.price),
    formatEGP(Number(item.quantity) * Number(item.price)),
  ]);

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [['Product', 'Qty', 'Unit Price', 'Line Total']],
    body: tableRows,
    theme: 'grid',
    styles: {
      font: FONT_NAME,
      fontSize: 10,
      cellPadding: { top: 9, right: 10, bottom: 9, left: 10 },
      textColor: [15, 23, 42],
      lineColor: [226, 232, 240],
      lineWidth: 0.6,
      valign: 'middle',
    },
    headStyles: {
      font: FONT_NAME,
      fontStyle: 'bold',
      fillColor: [7, 13, 22], // #070D16
      textColor: [255, 255, 255],
      fontSize: 9.5,
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
    columnStyles: {
      0: { cellWidth: contentWidth - 245, halign: 'left' },
      1: { cellWidth: 55, halign: 'center' },
      2: { cellWidth: 95, halign: 'right' },
      3: { cellWidth: 95, halign: 'right', fontStyle: 'bold' },
    },
    willDrawCell: (data) => {
      if (data.section === 'body' && data.column.index === 0) {
        const joined = data.cell.text.join(' ');
        if (hasArabicText(joined)) {
          arabicCellOriginals.set(data.row.index, [...data.cell.text]);
          data.cell.text = [];
        }
      }
    },
    didDrawCell: (data) => {
      if (data.section === 'body' && data.column.index === 0) {
        const savedLines = arabicCellOriginals.get(data.row.index);
        if (savedLines && savedLines.length > 0) {
          doc.setFont(FONT_NAME, 'normal');
          doc.setFontSize(10);
          doc.setTextColor(15, 23, 42);
          const rightX = data.cell.x + data.cell.width - 10;
          const lineH = 13;
          const blockH = savedLines.length * lineH;
          let lineY = data.cell.y + (data.cell.height - blockH) / 2 + 9.5;
          for (const ln of savedLines) {
            doc.text(ln, rightX, lineY, {
              align: 'right',
              isInputVisual: false,
              isOutputVisual: true,
              isInputRtl: true,
              isOutputRtl: false,
            } as any);
            lineY += lineH;
          }
        }
      }
    },
  });

  const tableEndY = (doc as any).lastAutoTable?.finalY
    ? Number((doc as any).lastAutoTable.finalY)
    : y + 90;

  // ─── 5. Totals Summary Block ─────────────────────────────────────────
  let summaryY = tableEndY + 18;
  if (summaryY + 140 > pageHeight - 60) {
    doc.addPage();
    summaryY = 48;
  }

  const summaryWidth = 240;
  const summaryLeftX = pageWidth - margin - summaryWidth;
  const summaryRightX = pageWidth - margin;

  const drawSummaryRow = (
    label: string,
    value: string,
    options?: { bold?: boolean; highlightGreen?: boolean; isTotal?: boolean },
  ) => {
    if (options?.isTotal) {
      doc.setFillColor(7, 13, 22); // #070D16
      doc.roundedRect(summaryLeftX, summaryY - 14, summaryWidth, 32, 5, 5, 'F');
      doc.setFont(FONT_NAME, 'bold');
      doc.setFontSize(11.5);
      doc.setTextColor(255, 255, 255);
      doc.text(label, summaryLeftX + 12, summaryY + 6);
      doc.text(value, summaryRightX - 12, summaryY + 6, { align: 'right' });
      summaryY += 32;
      return;
    }

    doc.setFont(FONT_NAME, options?.bold ? 'bold' : 'normal');
    doc.setFontSize(10);
    doc.setTextColor(71, 85, 105);
    doc.text(label, summaryLeftX + 8, summaryY);

    if (options?.highlightGreen) {
      doc.setTextColor(21, 128, 61);
    } else {
      doc.setTextColor(15, 23, 42);
    }
    doc.setFont(FONT_NAME, 'bold');
    doc.text(value, summaryRightX - 8, summaryY, { align: 'right' });
    summaryY += 20;
  };

  drawSummaryRow('Subtotal', formatEGP(financials.itemsSubtotal));
  drawSummaryRow('Shipping', formatEGP(financials.shippingFee));
  if (financials.installationFee > 0) {
    drawSummaryRow('Installation', formatEGP(financials.installationFee));
  }
  if (financials.cardFee > 0) {
    drawSummaryRow('Payment Processing Fee', formatEGP(financials.cardFee));
  }
  if (financials.discount > 0) {
    drawSummaryRow('Discount', `-${formatEGP(financials.discount)}`, { highlightGreen: true });
  }

  summaryY += 6;
  drawSummaryRow('Grand Total', formatEGP(financials.total), { isTotal: true });

  // Payment status line directly beneath total
  summaryY += 8;
  doc.setFont(FONT_NAME, 'bold');
  doc.setFontSize(10);
  if (paymentSummary.paymentStatus === 'paid') {
    doc.setFillColor(220, 252, 231); // green-100
    doc.setDrawColor(134, 239, 172); // green-300
    doc.setTextColor(21, 128, 61); // green-700
  } else if (paymentSummary.paymentStatus === 'partially_paid') {
    doc.setFillColor(254, 243, 199);
    doc.setDrawColor(252, 211, 77);
    doc.setTextColor(180, 83, 9);
  } else {
    doc.setFillColor(254, 226, 226);
    doc.setDrawColor(252, 165, 165);
    doc.setTextColor(185, 28, 28);
  }
  doc.roundedRect(summaryLeftX, summaryY - 12, summaryWidth, 24, 4, 4, 'FD');
  doc.text(paymentSummary.combinedLabel, summaryLeftX + summaryWidth / 2, summaryY + 3.5, {
    align: 'center',
  });

  // Optional Notes block on the left side of the summary
  if (notes) {
    const notesWidth = contentWidth - summaryWidth - 24;
    let notesY = tableEndY + 20;
    doc.setFont(FONT_NAME, 'bold');
    doc.setFontSize(9);
    doc.setTextColor(100, 116, 139);
    const notesRtl = hasArabicText(notes);
    doc.text(
      'NOTES',
      notesRtl ? margin + notesWidth : margin,
      notesY,
      { align: notesRtl ? 'right' : 'left' },
    );
    notesY += 15;
    doc.setFont(FONT_NAME, 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(51, 65, 85);
    drawBidiParagraph(doc, notes, {
      leftX: margin,
      rightX: margin + notesWidth,
      startY: notesY,
      maxWidth: notesWidth,
      lineHeight: 14,
    });
  }

  // ─── 6. Footer (AzkaSmart · azkasmart.com · 01501896456) ────────────
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    const footerY = pageHeight - 30;
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.7);
    doc.line(margin, footerY - 14, pageWidth - margin, footerY - 14);

    doc.setFont(FONT_NAME, 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(100, 116, 139);
    doc.text('AzkaSmart · azkasmart.com · 01501896456', pageWidth / 2, footerY, {
      align: 'center',
    });
  }

  return {
    doc,
    filename: `AzkaSmart-Invoice-${invoiceNumber}.pdf`,
    invoiceNumber,
  };
}

export async function downloadOrderInvoicePdf(
  order: AdminOrderRecord,
  items: AdminOrderItemRecord[],
): Promise<string> {
  const { doc, filename } = await buildOrderInvoicePdfDocument(order, items);
  doc.save(filename);
  return filename;
}
