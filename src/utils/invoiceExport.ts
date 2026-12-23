import { CODOrder } from '../types/store';
import { formatPkr } from './formatters';

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines.length > 0 ? lines : [''];
}

export function downloadOrderInvoicePng(order: CODOrder): boolean {
  if (typeof document === 'undefined') return false;

  const width = 1120;
  const paddingX = 64;
  const contentWidth = width - paddingX * 2;

  // Measure item rows first so canvas height fits cleanly
  const probeCanvas = document.createElement('canvas');
  const probeCtx = probeCanvas.getContext('2d');
  if (!probeCtx) return false;

  probeCtx.font = '600 22px "Plus Jakarta Sans", system-ui, sans-serif';
  const itemLayouts = order.items.map((item) => {
    const titleLines = wrapCanvasText(probeCtx, item.title, contentWidth - 360);
    const rowHeight = Math.max(58, titleLines.length * 28 + 26);
    return { item, titleLines, rowHeight };
  });

  probeCtx.font = '500 21px "Plus Jakarta Sans", system-ui, sans-serif';
  const addressLines = wrapCanvasText(
    probeCtx,
    `${order.karachiArea} — ${order.streetAddress}`,
    contentWidth - 40
  );

  const itemsTotalHeight = itemLayouts.reduce((s, r) => s + r.rowHeight, 0);
  const notesHeight = order.notes ? 52 : 0;
  const height =
    430 +
    addressLines.length * 28 +
    notesHeight +
    70 +
    itemsTotalHeight +
    280;

  const scale = 2;
  const canvas = document.createElement('canvas');
  canvas.width = width * scale;
  canvas.height = height * scale;
  const ctx = canvas.getContext('2d');
  if (!ctx) return false;

  ctx.scale(scale, scale);

  // Clean paper background
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);

  // Outer receipt border
  ctx.strokeStyle = '#E5E7EB';
  ctx.lineWidth = 2;
  ctx.strokeRect(20, 20, width - 40, height - 40);

  // Deep Emerald header banner
  ctx.fillStyle = '#0F3D3E';
  ctx.fillRect(20, 20, width - 40, 148);

  // Brand headline
  ctx.fillStyle = '#FAF9F6';
  ctx.font = '700 40px Georgia, serif';
  ctx.fillText('OZAAS', paddingX, 82);

  ctx.fillStyle = '#5EEAD4';
  ctx.font = '600 18px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(
    'OFFICIAL THERMEX™ AUTHORIZED PARTNER · PAKISTAN',
    paddingX,
    114
  );

  ctx.fillStyle = 'rgba(250, 249, 246, 0.78)';
  ctx.font = '400 16px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(
    'North Karachi Dispatch Hub · WhatsApp: +92 315 6288844 · ozaaspk.com',
    paddingX,
    144
  );

  // Invoice badge on top right
  ctx.textAlign = 'right';
  ctx.fillStyle = '#F59E0B';
  ctx.font = '700 16px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('OFFICIAL SALES INVOICE', width - paddingX, 74);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 30px "DM Sans", system-ui, sans-serif';
  ctx.fillText(`#${order.id}`, width - paddingX, 114);

  const formattedDate = new Date(order.createdAt).toLocaleDateString('en-PK', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  ctx.fillStyle = 'rgba(250, 249, 246, 0.85)';
  ctx.font = '500 17px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(formattedDate, width - paddingX, 144);
  ctx.textAlign = 'left';

  // Customer & Status strip
  let y = 212;
  ctx.fillStyle = '#FAF9F6';
  const customerBoxH = 126 + addressLines.length * 28 + notesHeight;
  ctx.fillRect(paddingX, y, contentWidth, customerBoxH);
  ctx.strokeStyle = '#E5E7EB';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(paddingX, y, contentWidth, customerBoxH);

  ctx.fillStyle = '#6B7280';
  ctx.font = '700 15px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('CUSTOMER & DELIVERY DETAILS', paddingX + 24, y + 34);

  // Status pill top right inside box
  ctx.textAlign = 'right';
  ctx.fillStyle =
    order.status === 'Delivered'
      ? '#15803D'
      : order.status === 'Pending'
      ? '#C2410C'
      : '#B45309';
  ctx.font = '700 17px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(`STATUS: ${order.status.toUpperCase()}`, width - paddingX - 24, y + 34);
  ctx.textAlign = 'left';

  ctx.fillStyle = '#112425';
  ctx.font = '700 24px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(order.customerName, paddingX + 24, y + 72);

  ctx.fillStyle = '#0F3D3E';
  ctx.font = '600 20px "DM Sans", system-ui, sans-serif';
  ctx.fillText(`Phone: ${order.mobileNumber}`, paddingX + 24, y + 104);

  let addrY = y + 138;
  ctx.fillStyle = '#374151';
  ctx.font = '500 20px "Plus Jakarta Sans", system-ui, sans-serif';
  for (const line of addressLines) {
    ctx.fillText(line, paddingX + 24, addrY);
    addrY += 28;
  }
  if (order.notes) {
    ctx.fillStyle = '#6B7280';
    ctx.font = '400 18px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(`Note: ${order.notes.slice(0, 95)}`, paddingX + 24, addrY + 12);
  }

  y += customerBoxH + 34;

  // Items header
  ctx.fillStyle = '#0F3D3E';
  ctx.fillRect(paddingX, y, contentWidth, 46);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 16px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('ITEM DESCRIPTION', paddingX + 20, y + 29);
  ctx.textAlign = 'center';
  ctx.fillText('QTY', width - paddingX - 240, y + 29);
  ctx.textAlign = 'right';
  ctx.fillText('LINE TOTAL', width - paddingX - 20, y + 29);
  ctx.textAlign = 'left';

  y += 46;

  // Items rows
  itemLayouts.forEach(({ item, titleLines, rowHeight }, index) => {
    ctx.fillStyle = index % 2 === 0 ? '#FFFFFF' : '#F9FAFB';
    ctx.fillRect(paddingX, y, contentWidth, rowHeight);
    ctx.strokeStyle = '#E5E7EB';
    ctx.beginPath();
    ctx.moveTo(paddingX, y + rowHeight);
    ctx.lineTo(paddingX + contentWidth, y + rowHeight);
    ctx.stroke();

    ctx.fillStyle = '#112425';
    ctx.font = '600 21px "Plus Jakarta Sans", system-ui, sans-serif';
    titleLines.forEach((line, li) => {
      ctx.fillText(line, paddingX + 20, y + 32 + li * 27);
    });

    ctx.textAlign = 'center';
    ctx.fillStyle = '#374151';
    ctx.font = '700 21px "DM Sans", system-ui, sans-serif';
    ctx.fillText(`${item.quantity}x`, width - paddingX - 240, y + 34);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#112425';
    ctx.font = '700 21px "DM Sans", system-ui, sans-serif';
    ctx.fillText(
      formatPkr(item.pricePkr * item.quantity),
      width - paddingX - 20,
      y + 34
    );
    ctx.textAlign = 'left';

    y += rowHeight;
  });

  // Totals block
  y += 28;
  const totalsWidth = 420;
  const totalsX = width - paddingX - totalsWidth;

  ctx.fillStyle = '#4B5563';
  ctx.font = '500 20px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('Order Subtotal', totalsX, y);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#112425';
  ctx.font = '600 20px "DM Sans", system-ui, sans-serif';
  ctx.fillText(formatPkr(order.subtotalPkr), width - paddingX, y);
  ctx.textAlign = 'left';

  y += 36;
  ctx.fillStyle = '#4B5563';
  ctx.font = '500 20px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('Delivery Charges', totalsX, y);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#112425';
  ctx.font = '600 20px "DM Sans", system-ui, sans-serif';
  ctx.fillText(formatPkr(order.deliveryFeePkr), width - paddingX, y);
  ctx.textAlign = 'left';

  y += 22;
  ctx.strokeStyle = '#0F3D3E';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(totalsX, y);
  ctx.lineTo(width - paddingX, y);
  ctx.stroke();

  y += 42;
  ctx.fillStyle = '#0F3D3E';
  ctx.font = '700 24px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('Total Payable (COD)', totalsX, y);
  ctx.textAlign = 'right';
  ctx.font = '700 30px "DM Sans", system-ui, sans-serif';
  ctx.fillText(formatPkr(order.totalPkr), width - paddingX, y);
  ctx.textAlign = 'left';

  // Warranty & Footer guarantee
  const footerY = height - 88;
  ctx.fillStyle = '#FAF9F6';
  ctx.fillRect(paddingX, footerY - 22, contentWidth, 56);
  ctx.fillStyle = '#0F3D3E';
  ctx.font = '600 16px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(
    'Original Thermex™ Authenticity Guaranteed · 7-Day Seal & Vacuum Inspection · Track anytime at ozaaspk.com/track',
    paddingX + 20,
    footerY + 12
  );

  const dataUrl = canvas.toDataURL('image/png');
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = `OZAAS-Invoice-${order.id}.png`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  return true;
}
