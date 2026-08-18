import { jsPDF } from 'jspdf';

export default function generateIDCard(worker, qrDataUrl) {
  // ID card size: 85.6mm x 54mm landscape
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: [85.6, 54],
  });

  // ─── Border ────────────────────────────────────────────────────────────────
  doc.setDrawColor(29, 78, 216);
  doc.setLineWidth(0.5);
  doc.rect(1, 1, 83.6, 52, 'S');

  // ─── Header ────────────────────────────────────────────────────────────────
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(29, 78, 216);
  doc.text('LaborLink', 4, 7);

  doc.setFontSize(5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(100, 100, 100);
  doc.text('Digital Worker Identity', 4, 10);

  // ─── Divider line ──────────────────────────────────────────────────────────
  doc.setDrawColor(200, 200, 200);
  doc.setLineWidth(0.2);
  doc.line(4, 12, 81.6, 12);

  // ─── Worker Name ───────────────────────────────────────────────────────────
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(30, 30, 30);
  const name = worker.name || 'Worker';
  doc.text(name, 42.8, 19, { align: 'center' });

  // ─── Worker ID ─────────────────────────────────────────────────────────────
  doc.setFontSize(13);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(29, 78, 216);
  doc.text(worker.workerId, 42.8, 26, { align: 'center' });

  // ─── Skills ────────────────────────────────────────────────────────────────
  doc.setFontSize(7);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(80, 80, 80);
  const skills = (worker.skills || []).map(s =>
    s.charAt(0).toUpperCase() + s.slice(1)
  ).join(', ');
  doc.text(`Skills: ${skills || 'N/A'}`, 42.8, 31, { align: 'center' });

  // ─── Phone (masked) ────────────────────────────────────────────────────────
  doc.setFontSize(6);
  doc.setTextColor(100, 100, 100);
  const phone = worker.phone || '0000000000';
  const masked = 'XXXXXX' + phone.slice(-4);
  doc.text(`Phone: ${masked}`, 4, 44);

  // ─── Helpline ──────────────────────────────────────────────────────────────
  doc.setFontSize(5);
  doc.setTextColor(120, 120, 120);
  doc.text('Helpline: 1800-XXX-XXXX', 42.8, 51, { align: 'center' });

  // ─── QR Code ───────────────────────────────────────────────────────────────
  if (qrDataUrl) {
    doc.addImage(qrDataUrl, 'PNG', 63, 35, 18, 18);
  }

  // ─── Download ──────────────────────────────────────────────────────────────
  doc.save(`${worker.workerId}-laborlink-card.pdf`);
}
