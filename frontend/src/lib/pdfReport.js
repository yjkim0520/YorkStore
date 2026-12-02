import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { money, dayKey } from './format';

const RED = [227, 24, 55];

/**
 * Builds the sales report and saves it as a PDF file (browser download).
 * charts: optional [{ title, image (PNG data URL), width, height }] captured from the on-screen charts.
 */
export function downloadSalesPdf(summary, { startDate, endDate }, charts = []) {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  let y = 18;

  doc.setFontSize(20).setFont('helvetica', 'bold').text('YorkStore Sales Report', 14, y);
  y += 7;
  doc.setFontSize(10).setFont('helvetica', 'normal');
  doc.text(`Period: ${startDate || 'beginning'} to ${endDate || 'today'}`, 14, y);
  y += 5;
  doc.text(`Generated: ${new Date().toLocaleString('en-CA')}`, 14, y);
  y += 4;

  const table = (title, head, body) => {
    doc.setFontSize(13).setFont('helvetica', 'bold');
    if (y > pageH - 40) { doc.addPage(); y = 18; }
    doc.text(title, 14, y + 8);
    autoTable(doc, { startY: y + 11, head: [head], body, headStyles: { fillColor: RED }, styles: { fontSize: 9 }, margin: { left: 14, right: 14 } });
    y = doc.lastAutoTable.finalY + 4;
  };

  table('Summary', ['Metric', 'Value'], [
    ['Total revenue', money(summary.revenue)],
    ['Orders', String(summary.orderCount)],
    ['Units sold', String(summary.units)],
    ['Average order value', money(summary.average)],
  ]);

  if (summary.orderCount === 0) {
    doc.setFontSize(10).setFont('helvetica', 'normal').text('No sales were recorded in this period.', 14, y + 6);
    doc.save(fileName());
    return;
  }

  for (const c of charts) {                       // charts as images, scaled to the page width
    const w = pageW - 28;
    const h = Math.min(w * (c.height / c.width), 90);
    if (y + h + 12 > pageH - 14) { doc.addPage(); y = 18; }
    doc.setFontSize(13).setFont('helvetica', 'bold').text(c.title, 14, y + 8);
    doc.addImage(c.image, 'PNG', 14, y + 11, h * (c.width / c.height), h);
    y += h + 16;
  }

  table('Products', ['Product', 'Units', 'Revenue'], summary.byProduct.map(p => [p.name, String(p.units), money(p.revenue)]));
  table('Categories', ['Category', 'Units', 'Revenue'], summary.byCategory.map(c => [c.category, String(c.units), money(c.revenue)]));
  table('Top customers', ['Customer', 'Orders', 'Spent'], summary.topCustomers.map(c => [c.name, String(c.orders), money(c.revenue)]));
  table('Revenue by day', ['Date', 'Orders', 'Revenue'], summary.byDay.map(d => [d.date, String(d.orders), money(d.revenue)]));
  table('All orders', ['Order', 'Date', 'Customer', 'Total', 'Status'],
    summary.orders.map(o => [`#${o.id}`, dayKey(o.dateOfPurchase), o.customerName, money(o.totalAmount), o.status || '']));

  doc.save(fileName());
}

const fileName = () => `yorkstore-sales-report-${new Date().toISOString().slice(0, 10)}.pdf`;
