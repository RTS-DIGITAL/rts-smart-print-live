import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ShieldCheck, FileText, Mail } from 'lucide-react';

export const VendorPolicyPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 py-10 px-4">
      <div className="max-w-4xl mx-auto bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-10 shadow-2xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-5">
          <div>
            <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Vendor Terms, Settlement &amp; Refund Policy</span>
            </span>
            <h1 className="text-2xl sm:text-3xl font-black text-white mt-2 flex items-center gap-2">
              <FileText className="w-6 h-6 text-emerald-400 shrink-0" />
              <span>RTS Print Online — Vendor Terms, Settlement &amp; Refund Policy</span>
            </h1>
            <p className="text-xs text-slate-400 mt-1">
              Effective Date: December 2026 • Platform: https://www.rtsprint.online/ • Operated by: RTS Digital Seva (Reliable Technology Service), Kerala, India
            </p>
          </div>

          <Link
            to="/"
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold inline-flex items-center gap-1.5 transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Home</span>
          </Link>
        </div>

        <section className="space-y-2 text-xs sm:text-sm text-slate-300 leading-relaxed">
          <h2 className="text-base font-black text-emerald-400">1. Overview &amp; Onboarding</h2>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>
              <strong>No Payment Gateway Required:</strong> Partner print shops (&ldquo;Vendors&rdquo;) do not need their own payment gateway or merchant account. Customer payments are collected through RTS Print Online&apos;s authorized payment gateway (Cashfree Payments or another approved payment partner) and settled per the agreed split schedule.
            </li>
            <li>
              <strong>Accurate Bank / UPI Details:</strong> Vendors must provide valid, active bank account details (Account Number, IFSC, Account Holder Name) or a verified UPI ID, along with valid business/KYC details. RTS Print Online is not responsible for failed or delayed settlements caused by incorrect bank or UPI details submitted by the Vendor.
            </li>
          </ul>
        </section>

        <section className="space-y-2 text-xs sm:text-sm text-slate-300 leading-relaxed">
          <h2 className="text-base font-black text-emerald-400">2. Commission &amp; Split Settlement Structure</h2>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>
              <strong>Revenue Split:</strong> For every paid print order assigned to a Vendor, the total customer payment is divided into:
              <ul className="list-disc pl-5 mt-1 space-y-1">
                <li><strong>Vendor Share:</strong> The agreed print job rate/payout.</li>
                <li><strong>Platform Fee:</strong> RTS Print Online&apos;s service/technology commission (and applicable payment gateway charges, as agreed during onboarding).</li>
              </ul>
            </li>
            <li>
              <strong>Settlement Cycle:</strong> Vendor payouts are typically settled within T+1 to T+2 business days after order completion (excluding bank/public holidays), subject to payment gateway settlement timelines and verification.
            </li>
            <li>
              <strong>Deferred / Held Settlements:</strong> RTS Print Online reserves the right to temporarily defer or hold a Vendor&apos;s settlement if:
              <ul className="list-disc pl-5 mt-1 space-y-1">
                <li>The print job has not yet been marked as printed/handed over.</li>
                <li>A customer raises a quality, missing-page, or non-delivery complaint.</li>
                <li>The transaction is flagged for fraud, chargeback, or compliance review.</li>
              </ul>
            </li>
          </ul>
        </section>

        <section className="space-y-2 text-xs sm:text-sm text-slate-300 leading-relaxed">
          <h2 className="text-base font-black text-emerald-400">3. Order Execution, Privacy &amp; Auto-Deletion</h2>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>
              Vendors must print documents strictly according to the customer&apos;s selected specifications (page count, color/B&amp;W, paper size, single/double-sided, binding) within the promised turnaround time.
            </li>
            <li>
              Vendors must protect customer privacy and delete/shred any downloaded customer files or misprints after order fulfillment—customer documents must never be stored, shared, or reused.
            </li>
            <li>
              <strong>Automated Cloud Cleanup:</strong> RTS Print Online also automatically deletes uploaded print files from cloud storage once an order is marked printed/completed or after the shop&apos;s configured retention period (default 6 hours).
            </li>
          </ul>
        </section>

        <section className="space-y-2 text-xs sm:text-sm text-slate-300 leading-relaxed">
          <h2 className="text-base font-black text-emerald-400">4. Cancellation, Reprints &amp; Refund Policy (Vendor Liability)</h2>
          <p>When a customer requests a cancellation or refund, the split adjustment follows these rules:</p>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>
              <strong>Before Printing Starts (Customer Cancellation):</strong> If an order is cancelled before the Vendor begins printing, a 100% refund is issued to the customer, and the Vendor&apos;s unsettled split for that order is reversed to ₹0. Any non-refundable payment gateway processing charges are borne or adjusted per the platform onboarding terms.
            </li>
            <li>
              <strong>After Printing Starts (Customer Cancellation):</strong> Once a print job is already printed or in progress, customer-initiated cancellations are generally non-refundable unless approved by RTS Print Online.
            </li>
            <li>
              <strong>Vendor Error / Poor Print Quality / Non-Delivery:</strong> If a refund or free reprint is required due to Vendor fault (wrong print settings, smudged/damaged pages, missing pages, or failure to fulfill on time), 100% of the refunded amount is deducted from the Vendor&apos;s unsettled split balance (or adjusted against upcoming settlements).
            </li>
            <li>
              <strong>Technical / Platform Failure:</strong> If an order fails due to a verified system or payment glitch not caused by the Vendor, RTS Print Online will absorb or adjust platform fees accordingly.
            </li>
          </ul>
        </section>

        <section className="space-y-2 text-xs sm:text-sm text-slate-300 leading-relaxed">
          <h2 className="text-base font-black text-emerald-400">5. Chargebacks &amp; Payment Disputes</h2>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>
              If a customer files a bank/UPI chargeback or payment dispute on a Vendor&apos;s order, RTS Print Online will notify the Vendor and hold the disputed amount from pending or future settlements until the dispute is resolved.
            </li>
            <li>
              Vendors must provide proof of print completion/pickup/delivery (such as pickup logs, timestamps, or OTP confirmation) within 24 hours when requested to contest a dispute.
            </li>
          </ul>
        </section>

        <section className="space-y-2 text-xs sm:text-sm text-slate-300 leading-relaxed">
          <h2 className="text-base font-black text-emerald-400">6. Taxes &amp; Compliance</h2>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>
              Each Vendor is independently responsible for declaring their print income and complying with applicable Indian tax laws (including GST, if registered/applicable).
            </li>
            <li>
              RTS Print Online will provide periodic payout statements/settlement summaries showing gross order value, platform commission deducted, and net amount settled to the Vendor.
            </li>
          </ul>
        </section>

        <section className="space-y-2 text-xs sm:text-sm text-slate-300 leading-relaxed">
          <h2 className="text-base font-black text-emerald-400">7. Termination &amp; Account Suspension</h2>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>
              Either party may terminate the vendor partnership with 7 days&apos; written notice, subject to clearing all pending orders, refunds, and chargeback holds.
            </li>
            <li>
              RTS Print Online may immediately suspend a Vendor account for repeated print quality complaints, privacy breaches of customer documents, or fraudulent activity.
            </li>
          </ul>
        </section>

        <div className="pt-4 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-400">
          <span>Operated by RTS Digital Seva (Reliable Technology Service), Kerala, India</span>
          <a
            href="mailto:info@rtsdigitalseva.online"
            className="text-emerald-400 hover:underline font-bold inline-flex items-center gap-1"
          >
            <Mail className="w-3.5 h-3.5" />
            <span>info@rtsdigitalseva.online</span>
          </a>
        </div>
      </div>
    </div>
  );
};

export default VendorPolicyPage;
