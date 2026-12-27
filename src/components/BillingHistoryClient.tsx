"use client";

import { useState } from "react";
import { FileText, Printer, X } from "lucide-react";
import type { PaymentRecord, UserSession } from "@/lib/types";
import { formatBdt, formatBnDate } from "@/lib/bn";

interface Props {
  user: UserSession;
  payments: PaymentRecord[];
}

export default function BillingHistoryClient({ user, payments }: Props) {
  const [selectedInvoice, setSelectedInvoice] = useState<PaymentRecord | null>(null);

  return (
    <div className="card card-pad" style={{ marginBottom: 24 }}>
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 10, marginBottom: 16 }}>
        <div>
          <h2 style={{ fontSize: 22, marginBottom: 2 }}>বিল ও পেমেন্ট ইনভয়েস ইতিহাস</h2>
          <p style={{ margin: 0, fontSize: 13.5, color: "var(--ink-muted)" }}>
            ইউজার আইডি: <strong>{user.user_uid}</strong> · আপনার সকল প্রিপেইড বিল ও রসিদ এখানে সংরক্ষিত থাকে।
          </p>
        </div>
      </div>

      {payments.length === 0 ? (
        <p style={{ color: "var(--ink-secondary)", margin: "8px 0" }}>
          আপনার এখনো কোনো পেইড বিল নেই। আপনি বর্তমানে ফ্রি অ্যাকাউন্ট ব্যবহার করছেন।
        </p>
      ) : (
        <div style={{ overflowX: "auto" }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>ইনভয়েস নং</th>
                <th>প্ল্যান</th>
                <th>পরিমাণ</th>
                <th>মাধ্যম ও TrxID</th>
                <th>অবস্থা</th>
                <th>তারিখ</th>
                <th>রসিদ</th>
              </tr>
            </thead>
            <tbody>
              {payments.map((p) => (
                <tr key={p.id}>
                  <td style={{ fontFamily: "monospace", fontWeight: 700, whiteSpace: "nowrap" }}>
                    {p.invoice_no}
                  </td>
                  <td style={{ whiteSpace: "nowrap" }}>{p.plan_name_bn || p.plan_code}</td>
                  <td style={{ fontWeight: 700 }}>{formatBdt(p.amount_bdt)}</td>
                  <td style={{ whiteSpace: "nowrap" }}>
                    <span style={{ textTransform: "uppercase", fontWeight: 700 }}>{p.provider}</span>
                    <div style={{ fontFamily: "monospace", fontSize: 12, color: "var(--ink-muted)" }}>
                      {p.trx_id}
                    </div>
                  </td>
                  <td>
                    <span
                      className={`badge ${
                        p.status === "verified"
                          ? "badge-green"
                          : p.status === "pending"
                          ? "badge-amber"
                          : "badge-red"
                      }`}
                    >
                      {p.status === "verified"
                        ? "পরিশোধিত"
                        : p.status === "pending"
                        ? "যাচাই চলছে"
                        : "বাতিল"}
                    </span>
                  </td>
                  <td style={{ whiteSpace: "nowrap" }}>{formatBnDate(p.created_at)}</td>
                  <td>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => setSelectedInvoice(p)}
                    >
                      <FileText size={14} />
                      <span>রসিদ</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Printable Official Receipt Modal */}
      {selectedInvoice && (
        <div className="modal-backdrop" onClick={() => setSelectedInvoice(null)} role="dialog" aria-modal="true">
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
              <div>
                <span className="badge badge-green">আলোকপাঠ পেমেন্ট রসিদ</span>
                <h3 style={{ fontSize: 22, marginTop: 6 }}>ইনভয়েস #{selectedInvoice.invoice_no}</h3>
              </div>
              <button type="button" className="icon-btn" onClick={() => setSelectedInvoice(null)} aria-label="বন্ধ করুন">
                <X size={16} />
              </button>
            </div>

            <div
              style={{
                padding: 20,
                borderRadius: 14,
                background: "var(--bg-paper)",
                border: "1px solid var(--border-strong)",
                marginBottom: 18,
              }}
            >
              <div className="grid-2-responsive" style={{ marginBottom: 14 }}>
                <div>
                  <div style={{ fontSize: 12.5, color: "var(--ink-muted)" }}>গ্রাহকের নাম ও ইউজার আইডি</div>
                  <div style={{ fontWeight: 700, fontSize: 16 }}>{user.name}</div>
                  <div style={{ fontFamily: "monospace", fontSize: 13.5, color: "var(--brand-emerald)", fontWeight: 700 }}>
                    ID: {user.user_uid}
                  </div>
                  <div style={{ fontSize: 13.5, color: "var(--ink-secondary)" }}>ফোন: {user.phone}</div>
                </div>
                <div>
                  <div style={{ fontSize: 12.5, color: "var(--ink-muted)" }}>বিলের তারিখ ও অবস্থা</div>
                  <div style={{ fontWeight: 700 }}>{formatBnDate(selectedInvoice.created_at)}</div>
                  <div style={{ marginTop: 4 }}>
                    <span className={`badge ${selectedInvoice.status === "verified" ? "badge-green" : "badge-amber"}`}>
                      {selectedInvoice.status === "verified" ? "পরিশোধিত (Verified)" : "যাচাই অপেক্ষমাণ"}
                    </span>
                  </div>
                </div>
              </div>

              <div style={{ borderTop: "1px solid var(--border-soft)", paddingTop: 14, display: "flex", flexDirection: "column", gap: 8, fontSize: 14.5 }}>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span>সাবস্ক্রিপশন প্ল্যান:</span>
                  <strong>{selectedInvoice.plan_name_bn || selectedInvoice.plan_code}</strong>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span>পেমেন্ট গেটওয়ে:</span>
                  <strong style={{ textTransform: "uppercase" }}>
                    {selectedInvoice.provider} ({selectedInvoice.gateway_mode})
                  </strong>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span>Transaction ID (TrxID):</span>
                  <strong style={{ fontFamily: "monospace" }}>{selectedInvoice.trx_id}</strong>
                </div>
                {selectedInvoice.billing_period_end && (
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span>মেয়াদ:</span>
                    <strong>
                      {formatBnDate(selectedInvoice.billing_period_start)} – {formatBnDate(selectedInvoice.billing_period_end)}
                    </strong>
                  </div>
                )}
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    borderTop: "1px dashed var(--border-strong)",
                    paddingTop: 10,
                    marginTop: 6,
                    fontSize: 18,
                  }}
                >
                  <strong>মোট পরিশোধিত:</strong>
                  <strong style={{ color: "var(--brand-emerald)" }}>{formatBdt(selectedInvoice.amount_bdt)}</strong>
                </div>
              </div>
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
              <button type="button" className="btn btn-primary btn-sm" onClick={() => window.print()}>
                <Printer size={15} />
                <span>রসিদ প্রিন্ট / PDF সেভ করুন</span>
              </button>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setSelectedInvoice(null)}>
                বন্ধ করুন
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
