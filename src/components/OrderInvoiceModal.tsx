import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, Download, Printer, ShieldCheck, X } from 'lucide-react';
import { CODOrder } from '../types/store';
import { downloadOrderInvoicePng } from '../utils/invoiceExport';
import { formatPkrNoBreak } from '../utils/formatters';

interface OrderInvoiceModalProps {
  order: CODOrder | null;
  onClose: () => void;
}

export const OrderInvoiceModal: React.FC<OrderInvoiceModalProps> = ({
  order,
  onClose,
}) => {
  const [downloaded, setDownloaded] = useState(false);

  const handleDownloadPng = () => {
    if (!order) return;
    const ok = downloadOrderInvoicePng(order);
    if (ok) {
      setDownloaded(true);
      window.setTimeout(() => setDownloaded(false), 2600);
    }
  };

  const handlePrint = () => {
    if (typeof window !== 'undefined' && typeof window.print === 'function') {
      window.print();
    }
  };

  return (
    <AnimatePresence>
      {order && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center p-3 sm:p-5 print:static print:p-0">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm print:hidden"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            role="dialog"
            aria-modal="true"
            aria-label={`OZAAS Invoice #${order.id}`}
            className="relative z-10 flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-gray-200 dark:border-white/15 bg-white dark:bg-[#0D2728] shadow-2xl print:max-h-none print:border-0 print:shadow-none print:bg-white"
          >
            {/* Modal Action Header (hidden when printing) */}
            <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-gray-200 dark:border-white/10 bg-[#FAF9F6] dark:bg-[#071A1B] px-4 py-3 sm:px-5 print:hidden">
              <div>
                <p className="font-display text-sm sm:text-base font-bold text-[#112425] dark:text-[#FAF9F6]">
                  Official Sales Invoice · #{order.id}
                </p>
                <p className="text-[11px] text-gray-500 dark:text-[#FAF9F6]/65">
                  Save receipt PNG or print / save as PDF for your records.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleDownloadPng}
                  className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl bg-emerald-luxury px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:opacity-95"
                >
                  {downloaded ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      <span>Saved PNG</span>
                    </>
                  ) : (
                    <>
                      <Download className="h-3.5 w-3.5" />
                      <span>Download PNG</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handlePrint}
                  className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl border border-gray-200 dark:border-white/15 bg-white dark:bg-[#0D2728] px-3 py-2 text-xs font-semibold text-[#112425] dark:text-[#FAF9F6] hover:bg-gray-50 dark:hover:bg-white/10"
                >
                  <Printer className="h-3.5 w-3.5" />
                  <span>Print / PDF</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close invoice"
                  className="flex h-9 w-9 items-center justify-center rounded-xl text-gray-500 dark:text-[#FAF9F6]/70 hover:bg-gray-100 dark:hover:bg-white/10"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Printable Invoice Sheet */}
            <div
              id="ozaas-printable-invoice"
              className="flex-1 overflow-y-auto bg-white p-5 sm:p-7 text-[#112425]"
            >
              {/* Brand Banner */}
              <div className="rounded-xl bg-[#0F3D3E] p-5 text-[#FAF9F6] flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="font-display text-2xl font-bold tracking-tight">
                    OZAAS
                  </h2>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#5EEAD4]">
                    Official Thermex™ Authorized Partner · Pakistan
                  </p>
                  <p className="mt-1 text-xs text-[#FAF9F6]/80">
                    North Karachi Hub · WhatsApp: +92 315 6288844 · ozaaspk.com
                  </p>
                </div>
                <div className="sm:text-right">
                  <span className="inline-block rounded-md bg-[#F59E0B] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#071A1B]">
                    Sales Invoice
                  </span>
                  <p className="font-mono-num mt-1.5 text-xl font-bold text-white">
                    #{order.id}
                  </p>
                  <p className="text-xs text-[#FAF9F6]/80">
                    {new Date(order.createdAt).toLocaleDateString('en-PK', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </p>
                </div>
              </div>

              {/* Customer Details */}
              <div className="mt-5 grid grid-cols-1 gap-3 rounded-xl border border-gray-200 bg-[#FAF9F6] p-4 sm:grid-cols-2">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-gray-500">
                    Billed &amp; Dispatched To
                  </p>
                  <p className="mt-1 text-sm font-bold text-[#112425]">
                    {order.customerName}
                  </p>
                  <p className="font-mono-num text-xs font-semibold text-[#0F3D3E]">
                    {order.mobileNumber}
                  </p>
                  <p className="mt-1 text-xs text-gray-600 leading-relaxed">
                    {order.karachiArea} — {order.streetAddress}
                  </p>
                  {order.notes && (
                    <p className="mt-1 text-[11px] text-gray-500">
                      Note: {order.notes}
                    </p>
                  )}
                </div>

                <div className="sm:text-right flex flex-col sm:items-end justify-between">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-gray-500">
                      Order Status
                    </p>
                    <span
                      className={`mt-1 inline-block rounded-lg px-2.5 py-1 text-xs font-bold ${
                        order.status === 'Delivered'
                          ? 'bg-green-100 text-[#15803D]'
                          : order.status === 'Out for Delivery - Ozaas Rider'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-orange-100 text-[#C2410C]'
                      }`}
                    >
                      {order.status}
                    </span>
                  </div>
                  <p className="mt-2 text-[11px] text-gray-500">
                    Payment Method: <strong>Cash on Delivery (PKR)</strong>
                  </p>
                </div>
              </div>

              {/* Line Items Table */}
              <div className="mt-5 overflow-hidden rounded-xl border border-gray-200">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#0F3D3E] text-white">
                    <tr>
                      <th className="px-3.5 py-2.5 font-semibold">Item</th>
                      <th className="px-3 py-2.5 text-center font-semibold">
                        Qty
                      </th>
                      <th className="px-3 py-2.5 text-right font-semibold">
                        Unit
                      </th>
                      <th className="px-3.5 py-2.5 text-right font-semibold">
                        Total
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {order.items.map((item, idx) => (
                      <tr
                        key={`${item.productId}-${idx}`}
                        className={idx % 2 === 1 ? 'bg-gray-50/70' : 'bg-white'}
                      >
                        <td className="px-3.5 py-3 font-medium text-[#112425]">
                          {item.title}
                        </td>
                        <td className="font-mono-num px-3 py-3 text-center font-semibold">
                          {item.quantity}×
                        </td>
                        <td className="font-mono-num px-3 py-3 text-right text-gray-600 whitespace-nowrap">
                          {formatPkrNoBreak(item.pricePkr)}
                        </td>
                        <td className="font-mono-num px-3.5 py-3 text-right font-bold text-[#112425] whitespace-nowrap">
                          {formatPkrNoBreak(item.pricePkr * item.quantity)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Totals Summary */}
              <div className="mt-5 flex justify-end">
                <div className="w-full max-w-xs space-y-2 text-xs">
                  <div className="flex justify-between text-gray-600">
                    <span>Order Subtotal</span>
                    <span className="font-mono-num font-semibold text-[#112425]">
                      {formatPkrNoBreak(order.subtotalPkr)}
                    </span>
                  </div>
                  <div className="flex justify-between text-gray-600">
                    <span>Delivery Charges</span>
                    <span className="font-mono-num font-semibold text-[#112425]">
                      {formatPkrNoBreak(order.deliveryFeePkr)}
                    </span>
                  </div>
                  <div className="flex justify-between border-t-2 border-[#0F3D3E] pt-2 text-sm font-bold text-[#0F3D3E]">
                    <span>Total Payable</span>
                    <span className="font-mono-num text-base">
                      {formatPkrNoBreak(order.totalPkr)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Guarantee Footer */}
              <div className="mt-6 flex items-center gap-2 rounded-xl border border-gray-200 bg-[#FAF9F6] px-4 py-3 text-[11px] text-gray-600">
                <ShieldCheck className="h-4 w-4 shrink-0 text-[#0F3D3E]" />
                <span>
                  100% Genuine Thermex™ Kitchenware · 7-Day Seal &amp; Vacuum
                  Inspection Guarantee · Track anytime at{' '}
                  <strong>ozaaspk.com/track</strong>
                </span>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
