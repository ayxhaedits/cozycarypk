import { formatPrice } from './config.js';

// Generate A4 PDF Report for Monthly, Yearly, or Custom Date Range
export function downloadA4ReportPDF(orders, settings, { mode, startDate, endDate }) {
  if (!window.jspdf) {
    alert('PDF library still loading. Please try again in a second.');
    return;
  }
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  const now = new Date();
  let filtered = orders;
  let periodLabel = 'All Time';

  if (mode === 'month') {
    filtered = orders.filter(o => {
      const d = new Date(o.created_at);
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    });
    periodLabel = now.toLocaleString('en-US', { month: 'long', year: 'numeric' });
  } else if (mode === 'year') {
    filtered = orders.filter(o => new Date(o.created_at).getFullYear() === now.getFullYear());
    periodLabel = `Year ${now.getFullYear()}`;
  } else if (mode === 'custom' && startDate && endDate) {
    const s = new Date(startDate);
    const e = new Date(endDate);
    e.setHours(23, 59, 59, 999);
    filtered = orders.filter(o => {
      const d = new Date(o.created_at);
      return d >= s && d <= e;
    });
    periodLabel = `${startDate} to ${endDate}`;
  }

  const totalRevenue = filtered.reduce((sum, o) => sum + Number(o.total_amount || 0), 0);
  const statusCounts = { Pending: 0, Confirmed: 0, Delivered: 0, Returned: 0 };
  filtered.forEach(o => { statusCounts[o.status] = (statusCounts[o.status] || 0) + 1; });

  // Header
  doc.setFillColor(15, 118, 110);
  doc.rect(0, 0, 210, 28, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(18);
  doc.text(`${settings.store_name || 'LuxeStore Pro'} - Sales Report`, 14, 14);
  doc.setFontSize(10);
  doc.text(`Period: ${periodLabel}  |  Generated: ${now.toLocaleString()}`, 14, 22);

  // Summary Boxes
  doc.setTextColor(15, 23, 42);
  doc.setFontSize(11);
  doc.text(`Total Orders: ${filtered.length}`, 14, 40);
  doc.text(`Total Revenue: ${formatPrice(totalRevenue, settings)}`, 70, 40);
  doc.text(`Delivered: ${statusCounts.Delivered} | Pending: ${statusCounts.Pending} | Returned: ${statusCounts.Returned}`, 14, 48);

  // Table Header
  let y = 60;
  doc.setFillColor(241, 245, 249);
  doc.rect(14, y - 6, 182, 8, 'F');
  doc.setFontSize(9);
  doc.text('Order ID', 16, y);
  doc.text('Customer', 44, y);
  doc.text('Date', 92, y);
  doc.text('Via', 124, y);
  doc.text('Status', 144, y);
  doc.text('Amount', 172, y);
  y += 7;

  filtered.forEach((o) => {
    if (y > 275) {
      doc.addPage();
      y = 20;
    }
    doc.text(String(o.id).slice(0, 12), 16, y);
    doc.text(String(o.customer_name || 'Guest').slice(0, 20), 44, y);
    doc.text(new Date(o.created_at).toLocaleDateString(), 92, y);
    doc.text(String(o.order_via || 'web').toUpperCase(), 124, y);
    doc.text(String(o.status || 'Pending'), 144, y);
    doc.text(formatPrice(o.total_amount, settings), 172, y);
    y += 6.5;
  });

  doc.save(`${(settings.store_name || 'luxestore').toLowerCase().replace(/\s+/g, '-')}-report-${mode}.pdf`);
}
