"use client";

import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";

export interface ReceiptPrinterProps {
  store: string;
  address: string;
  date: string;
  orderNumber: string;
  guestName: string;
  guestPhone: string;
  room: string;
  checkIn: string;
  checkOut: string;
  nights: number;
  guests: number;
  nightlyRate: number;
  totalAmount: number;
  amountPaid: number;
  paymentMethod?: string;
  paymentReference?: string | null;
  currency?: string;
  className?: string;
}

const money = (value: number, currency: string) =>
  new Intl.NumberFormat("en-GH", { style: "currency", currency, minimumFractionDigits: 2 }).format(value);

export function ReceiptPrinter({
  store, address, date, orderNumber, guestName, guestPhone, room, checkIn, checkOut,
  nights, guests, nightlyRate, totalAmount, amountPaid, paymentMethod = "Mobile Money", paymentReference, currency = "GHS", className = "",
}: ReceiptPrinterProps) {
  const reduceMotion = useReducedMotion();
  const [printed, setPrinted] = useState(false);

  useEffect(() => {
    if (reduceMotion) {
      setPrinted(true);
      return;
    }
    const timer = window.setTimeout(() => setPrinted(true), 2550);
    return () => window.clearTimeout(timer);
  }, [reduceMotion]);

  const printReceipt = () => window.print();

  return (
    <section className={`marvic-receipt-experience ${className}`} aria-label="Your confirmed MARVIC booking receipt">
      <div className="marvic-printer-shell" aria-hidden="true">
        <div className="marvic-printer-display">
          <div><span>MARVIC RECEIPT</span><strong>{money(amountPaid, currency)}</strong></div>
          <span className="marvic-printer-ready"><i /> {printed ? "READY" : "PRINTING"}</span>
        </div>
        <div className="marvic-printer-brand"><span className="marvic-printer-mark">M</span><span>MARVIC <small>GUESTHOUSE</small></span></div>
        <div className="marvic-printer-slot"><span /></div>
        <div className="marvic-printer-foot"><i /><i /><i /></div>
      </div>

      <motion.div
        className="marvic-receipt-paper"
        initial={reduceMotion ? { height: "auto", opacity: 1 } : { height: 0, opacity: 0.7, y: -8 }}
        animate={{ height: "auto", opacity: 1, y: 0 }}
        transition={reduceMotion ? { duration: 0 } : { height: { duration: 2.25, ease: [0.22, 1, 0.36, 1] }, opacity: { duration: 0.45 }, y: { duration: 0.5 } }}
      >
        <div className="marvic-receipt-content">
          <div className="marvic-receipt-brand">
            <span className="marvic-receipt-monogram">M</span>
            <strong>{store}</strong>
            <small>{address}</small>
            <b>BOOKING CONFIRMATION &amp; PAYMENT RECEIPT</b>
          </div>
          <div className="marvic-receipt-rule" />
          <div className="marvic-receipt-row"><span>BOOKING REFERENCE</span><strong>{orderNumber}</strong></div>
          <div className="marvic-receipt-row"><span>ISSUED</span><strong>{date}</strong></div>
          <div className="marvic-receipt-rule" />
          <p className="marvic-receipt-section-label">GUEST DETAILS</p>
          <div className="marvic-receipt-row"><span>GUEST</span><strong>{guestName}</strong></div>
          <div className="marvic-receipt-row"><span>PHONE</span><strong>{guestPhone}</strong></div>
          <div className="marvic-receipt-rule" />
          <p className="marvic-receipt-section-label">YOUR STAY</p>
          <div className="marvic-receipt-row"><span>ROOM</span><strong>{room}</strong></div>
          <div className="marvic-receipt-row"><span>CHECK-IN</span><strong>{checkIn}</strong></div>
          <div className="marvic-receipt-row"><span>CHECK-OUT</span><strong>{checkOut}</strong></div>
          <div className="marvic-receipt-row"><span>DURATION</span><strong>{nights} night{nights === 1 ? "" : "s"}</strong></div>
          <div className="marvic-receipt-row"><span>GUESTS</span><strong>{guests}</strong></div>
          <div className="marvic-receipt-rule" />
          <div className="marvic-receipt-row"><span>ROOM RATE</span><strong>{money(nightlyRate, currency)} / night</strong></div>
          <div className="marvic-receipt-row"><span>STAY TOTAL</span><strong>{money(totalAmount, currency)}</strong></div>
          <div className="marvic-receipt-row"><span>PAYMENT METHOD</span><strong>{paymentMethod.replaceAll("_", " ")}</strong></div>\n          <div className="marvic-receipt-total"><span>AMOUNT PAID</span><strong>{money(amountPaid, currency)}</strong></div>
          <div className="marvic-receipt-paid"><span /> PAYMENT VERIFIED</div>
          {paymentReference && <div className="marvic-receipt-row marvic-receipt-reference"><span>PAYMENT REFERENCE</span><strong>{paymentReference}</strong></div>}
          <div className="marvic-receipt-barcode" aria-hidden="true"><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /></div>
          <p className="marvic-receipt-thanks">Thank you for choosing MARVIC.<br />We look forward to welcoming you.</p>
          <small className="marvic-receipt-footnote">Please present this confirmation at reception on arrival.</small>
        </div>
      </motion.div>

      <div className="marvic-receipt-actions">
        <span>{printed ? "Your confirmation receipt is ready." : "Preparing your confirmation receipt…"}</span>
        <button type="button" onClick={printReceipt} disabled={!printed}>Print receipt <span>↗</span></button>
        <p>Use your browser's print window to print or save a PDF copy.</p>
      </div>
    </section>
  );
}

export default ReceiptPrinter;
