import { useEffect, useMemo, useState } from "react";
import { Eye, FileText, X, RefreshCw } from "lucide-react";
import api from "../../api/axios";
import { notify, confirmAction, confirmForm } from "../../utils/feedback";

import { messageOf } from "../../components/ModuleTable";
import {
  PageTitle,
  Field,
  money,
  Pagination,
  useGridPagination,
} from "../../components/ModuleTable";
import type { LayoutContext } from "../../layouts/AppLayout";
import { useOutletContext } from "react-router-dom";

type Payment = {
  paymentId: number;
  receiptNumber: string;
  studentId?: number;
  studentName?: string;
  amount: number;
  receivedAt: string;
  paymentMethod?: string;
  isReversed?: boolean;
  bankName?: string;
  chequeNumber?: string;
  chequeDate?: string;
  chequeStatus?: string;
  transactionId?: string;
  providerName?: string;
  senderMobileNumber?: string;
};
type Reversal = {
  reversalId: number;
  paymentId?: number;
  receiptNumber: string;
  studentName?: string;
  reason: string;
  reversedAt: string;
  amount: number;
};
type CollectionData = {
  collectionDate: string;
  totalCollection: number;
  totalReversed: number;
  netCollection: number;
  payments: Payment[];
  reversals: Reversal[];
};

const dhakaToday = () =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Dhaka",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
const dateTime = (value?: string) =>
  value
    ? new Date(value).toLocaleString("en-GB", {
        timeZone: "Asia/Dhaka",
        dateStyle: "medium",
        timeStyle: "short",
      })
    : "—";
const dateOnly = (value?: string) =>
  value
    ? new Date(value).toLocaleDateString("en-GB", {
        timeZone: "Asia/Dhaka",
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "—";
const htmlEscape: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};
const safe = (value: unknown) =>
  String(value ?? "—").replace(
    /[&<>"']/g,
    (character) => htmlEscape[character],
  );

export default function CollectionsPage() {
  const { branchId, branches } = useOutletContext<LayoutContext>();
  const [date, setDate] = useState(dhakaToday);
  const [data, setData] = useState<CollectionData | null>(null);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<"payments" | "reversals">(
    "payments",
  );
  const [selectedPayment, setSelectedPayment] = useState<Payment | null>(null);
  const [selectedReversal, setSelectedReversal] = useState<Reversal | null>(
    null,
  );

  const load = async () => {
    if (!branchId) {
      setData(null);
      return;
    }
    setLoading(true);
    try {
      const response = await api.get(`/branches/${branchId}/collections`, {
        params: { date },
      });
      setData(response.data);
    } catch (error) {
      setData(null);
      notify.error(messageOf(error));
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    void load();
  }, [branchId, date]);

  const payments = useMemo(() => data?.payments ?? [], [data]);
  const reversals = useMemo(() => data?.reversals ?? [], [data]);
  const paymentGrid = useGridPagination(payments);
  const reversalGrid = useGridPagination(reversals);
  const branchName =
    branches.find((branch) => branch.branchId === branchId)?.branchName ?? "—";

  const openReport = () => {
    if (!data) return;
    const paymentRows = payments
      .map(
        (p, i) =>
          `<tr><td>${i + 1}</td><td>${safe(p.receiptNumber)}</td><td>${safe(p.studentName)}</td><td>${safe(p.paymentMethod)}</td><td>${safe(dateTime(p.receivedAt))}</td><td>${safe(money(p.amount))}</td><td>${p.isReversed ? "Reversed" : "Collected"}</td></tr>`,
      )
      .join("");
    const reversalRows = reversals
      .map(
        (r, i) =>
          `<tr><td>${i + 1}</td><td>${safe(r.receiptNumber)}</td><td>${safe(r.studentName)}</td><td>${safe(r.reason)}</td><td>${safe(dateTime(r.reversedAt))}</td><td>${safe(money(r.amount))}</td></tr>`,
      )
      .join("");
    const report = `<!doctype html><html><head><meta charset="utf-8"><title>Daily Collection Report</title><style>
      *{box-sizing:border-box}body{font:13px Arial,sans-serif;color:#202b24;margin:0;background:#fff}.report{max-width:1050px;margin:28px auto;padding:0 24px}.report-header{border-bottom:3px solid #173d32;padding:0 0 18px;margin-bottom:20px}.brand{font-size:12px;font-weight:700;letter-spacing:2px;color:#557064}.report-header h1{font-size:25px;margin:8px 0 5px;color:#173d32}.meta{display:flex;gap:26px;color:#56645b}.summary{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin:20px 0}.summary div{border:1px solid #dce5dd;padding:13px}.summary span{display:block;color:#65746a;font-size:11px}.summary strong{display:block;font-size:19px;margin-top:7px;color:#173d32}.section-title{font-size:15px;margin:24px 0 9px;color:#173d32}table{width:100%;border-collapse:collapse}th,td{padding:9px 8px;border:1px solid #dfe6df;text-align:left}th{background:#edf3ee;color:#173d32;font-size:11px}td{font-size:11px}.report-footer{margin-top:28px;padding-top:12px;border-top:1px solid #dfe6df;color:#78867c;font-size:10px}.print-actions{display:flex;justify-content:flex-end;margin-bottom:14px}.print-actions button{padding:8px 14px;border:0;background:#173d32;color:#fff;cursor:pointer}@media print{.report{margin:0 auto;padding:0}.print-actions{display:none}}
      </style></head><body><main class="report"><div class="print-actions"><button onclick="window.print()">Print report</button></div>
      <header class="report-header"><div class="brand">CAMPUSFLOW · FEE MANAGEMENT</div><h1>Daily Payment Collection Report</h1><div class="meta"><span><b>Branch:</b> ${safe(branchName)}</span><span><b>Collection date:</b> ${safe(dateOnly(data.collectionDate || date))}</span><span><b>Generated:</b> ${safe(dateTime(new Date().toISOString()))}</span></div></header>
      <section class="summary"><div><span>Total collection</span><strong>${safe(money(data.totalCollection))}</strong></div><div><span>Total reversed</span><strong>${safe(money(data.totalReversed))}</strong></div><div><span>Net collection</span><strong>${safe(money(data.netCollection))}</strong></div></section>
      <h2 class="section-title">Payment collection</h2><table><thead><tr><th>SL</th><th>Receipt</th><th>Student</th><th>Method</th><th>Received at</th><th>Amount</th><th>Status</th></tr></thead><tbody>${paymentRows || '<tr><td colspan="7">No payment records.</td></tr>'}</tbody></table>
      <h2 class="section-title">Reversal records</h2><table><thead><tr><th>SL</th><th>Receipt</th><th>Student</th><th>Reason</th><th>Reversed at</th><th>Amount</th></tr></thead><tbody>${reversalRows || '<tr><td colspan="6">No reversal records.</td></tr>'}</tbody></table>
      <footer class="report-footer">This report is generated by CampusFlow. All dates and times are shown in Bangladesh Standard Time (Asia/Dhaka).</footer></main></body></html>`;
    const reportWindow = window.open("", "_blank", "width=1100,height=800");
    if (!reportWindow) {
      notify.warning("Please allow pop-ups to open the collection report.");
      return;
    }
    reportWindow.document.open();
    reportWindow.document.write(report);
    reportWindow.document.close();
  };

  return (
    <>
      <PageTitle
        title="Collections"
        action={
          <div className="collection-heading-actions">
            <button
              className="button button-light"
              onClick={openReport}
              disabled={!data}
            >
              <FileText size={15} />
              HTML report
            </button>
            <button
              className="button button-light"
              onClick={() => void load()}
              disabled={loading}
            >
              <RefreshCw size={15} />
              Refresh
            </button>
          </div>
        }
      />

      <section className="surface module-form-card collection-filter-card">
        <div className="module-form-row collection-filter-row">
          <Field label="Branch">
            <select value={branchId ?? ""} disabled>
              <option value="">{branchName || "Select branch"}</option>
            </select>
          </Field>
          <Field label="Collection date">
            <input
              type="date"
              value={date}
              max={dhakaToday()}
              onChange={(event) => setDate(event.target.value)}
            />
          </Field>
        </div>
      </section>

      {loading && <div className="loading-state">Loading collection...</div>}
      {data && (
        <>
          <section className="collection-summary-grid">
            <article className="collection-summary-card collection-summary-total">
              <span>Total collection</span>
              <strong>{money(data.totalCollection)}</strong>
              <small>Payments received on this date</small>
            </article>
            <article className="collection-summary-card collection-summary-reversed">
              <span>Total reversed</span>
              <strong>{money(data.totalReversed)}</strong>
              <small>Payments reversed on this date</small>
            </article>
            <article className="collection-summary-card collection-summary-net">
              <span>Net collection</span>
              <strong>{money(data.netCollection)}</strong>
              <small>Collection less reversals</small>
            </article>
          </section>

          <section className="surface module-table-card collection-table-card">
            <div className="collection-grid-heading">
              <div>
                <h2>
                  {activeTab === "payments"
                    ? "Payment collection"
                    : "Reversal records"}
                </h2>
                <span>
                  {branchName} · {dateOnly(data.collectionDate || date)}
                </span>
              </div>
              <div
                className="collection-tabs"
                role="tablist"
                aria-label="Collection records"
              >
                <button
                  className={activeTab === "payments" ? "active" : ""}
                  onClick={() => setActiveTab("payments")}
                >
                  <span>Payments</span>
                  <b>{payments.length}</b>
                </button>
                <button
                  className={activeTab === "reversals" ? "active" : ""}
                  onClick={() => setActiveTab("reversals")}
                >
                  <span>Reversals</span>
                  <b>{reversals.length}</b>
                </button>
              </div>
            </div>

            {activeTab === "payments" ? (
              <div className="table-wrap">
                <table className="module-table collection-table">
                  <thead>
                    <tr>
                      <th>SL</th>
                      <th>Receipt</th>
                      <th>Student</th>
                      <th>Payment method</th>
                      <th>Received at</th>
                      <th>Status</th>
                      <th>Amount</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paymentGrid.pageRows.map((payment, index) => (
                      <tr key={payment.paymentId}>
                        <td>
                          {(paymentGrid.page - 1) * paymentGrid.pageSize +
                            index +
                            1}
                        </td>
                        <td>{payment.receiptNumber}</td>
                        <td>{payment.studentName || "—"}</td>
                        <td>{payment.paymentMethod || "—"}</td>
                        <td>{dateTime(payment.receivedAt)}</td>
                        <td>
                          <span
                            className={
                              payment.isReversed
                                ? "collection-status reversed"
                                : "collection-status collected"
                            }
                          >
                            {payment.isReversed ? "Reversed" : "Collected"}
                          </span>
                        </td>
                        <td className="collection-amount">
                          {money(payment.amount)}
                        </td>
                        <td>
                          <button
                            className="collection-view-button"
                            onClick={() => setSelectedPayment(payment)}
                          >
                            <Eye size={14} />
                            View
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {!payments.length && (
                  <div className="empty-row">
                    No payment records for this date.
                  </div>
                )}
                <Pagination
                  page={paymentGrid.page}
                  pageSize={paymentGrid.pageSize}
                  total={paymentGrid.total}
                  onPageChange={paymentGrid.setPage}
                  onPageSizeChange={paymentGrid.setPageSize}
                />
              </div>
            ) : (
              <div className="table-wrap">
                <table className="module-table collection-table">
                  <thead>
                    <tr>
                      <th>SL</th>
                      <th>Receipt</th>
                      <th>Student</th>
                      <th>Reason</th>
                      <th>Reversed at</th>
                      <th>Amount</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reversalGrid.pageRows.map((reversal, index) => (
                      <tr key={reversal.reversalId}>
                        <td>
                          {(reversalGrid.page - 1) * reversalGrid.pageSize +
                            index +
                            1}
                        </td>
                        <td>{reversal.receiptNumber}</td>
                        <td>{reversal.studentName || "—"}</td>
                        <td>{reversal.reason}</td>
                        <td>{dateTime(reversal.reversedAt)}</td>
                        <td className="collection-amount">
                          {money(reversal.amount)}
                        </td>
                        <td>
                          <button
                            className="collection-view-button"
                            onClick={() => setSelectedReversal(reversal)}
                          >
                            <Eye size={14} />
                            View
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {!reversals.length && (
                  <div className="empty-row">
                    No reversal records for this date.
                  </div>
                )}
                <Pagination
                  page={reversalGrid.page}
                  pageSize={reversalGrid.pageSize}
                  total={reversalGrid.total}
                  onPageChange={reversalGrid.setPage}
                  onPageSizeChange={reversalGrid.setPageSize}
                />
              </div>
            )}
          </section>
        </>
      )}

      {(selectedPayment || selectedReversal) && (
        <div
          className="module-modal-backdrop"
          onClick={() => {
            setSelectedPayment(null);
            setSelectedReversal(null);
          }}
        >
          <section
            className="surface module-modal collection-details-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="surface-heading">
              <div>
                <h2>
                  {selectedPayment ? "Payment details" : "Reversal details"}
                </h2>
                <p>Transaction information</p>
              </div>
              <button
                className="modal-close-button"
                onClick={() => {
                  setSelectedPayment(null);
                  setSelectedReversal(null);
                }}
                aria-label="Close"
              >
                <X size={18} />
              </button>
            </div>
            {selectedPayment && (
              <div className="collection-details-grid">
                <div>
                  <span>Receipt number</span>
                  <strong>{selectedPayment.receiptNumber}</strong>
                </div>
                <div>
                  <span>Student</span>
                  <strong>{selectedPayment.studentName || "—"}</strong>
                </div>
                <div>
                  <span>Payment method</span>
                  <strong>{selectedPayment.paymentMethod || "—"}</strong>
                </div>
                <div>
                  <span>Received at</span>
                  <strong>{dateTime(selectedPayment.receivedAt)}</strong>
                </div>
                <div>
                  <span>Amount</span>
                  <strong>{money(selectedPayment.amount)}</strong>
                </div>
                <div>
                  <span>Status</span>
                  <strong>
                    {selectedPayment.isReversed ? "Reversed" : "Collected"}
                  </strong>
                </div>
                {selectedPayment.bankName && (
                  <div>
                    <span>Bank name</span>
                    <strong>{selectedPayment.bankName}</strong>
                  </div>
                )}
                {selectedPayment.chequeNumber && (
                  <div>
                    <span>Cheque number</span>
                    <strong>{selectedPayment.chequeNumber}</strong>
                  </div>
                )}
                {selectedPayment.chequeDate && (
                  <div>
                    <span>Cheque date</span>
                    <strong>{dateOnly(selectedPayment.chequeDate)}</strong>
                  </div>
                )}
                {selectedPayment.chequeStatus && (
                  <div>
                    <span>Cheque status</span>
                    <strong>{selectedPayment.chequeStatus}</strong>
                  </div>
                )}
                {selectedPayment.providerName && (
                  <div>
                    <span>Provider</span>
                    <strong>{selectedPayment.providerName}</strong>
                  </div>
                )}
                {selectedPayment.transactionId && (
                  <div>
                    <span>Transaction ID</span>
                    <strong>{selectedPayment.transactionId}</strong>
                  </div>
                )}
                {selectedPayment.senderMobileNumber && (
                  <div>
                    <span>Sender mobile</span>
                    <strong>{selectedPayment.senderMobileNumber}</strong>
                  </div>
                )}
              </div>
            )}
            {selectedReversal && (
              <div className="collection-details-grid">
                <div>
                  <span>Receipt number</span>
                  <strong>{selectedReversal.receiptNumber}</strong>
                </div>
                <div>
                  <span>Student</span>
                  <strong>{selectedReversal.studentName || "—"}</strong>
                </div>
                <div>
                  <span>Reversed at</span>
                  <strong>{dateTime(selectedReversal.reversedAt)}</strong>
                </div>
                <div>
                  <span>Amount</span>
                  <strong>{money(selectedReversal.amount)}</strong>
                </div>
                <div className="detail-full">
                  <span>Reason</span>
                  <strong>{selectedReversal.reason}</strong>
                </div>
              </div>
            )}
            <div className="collection-modal-footer">
              <button
                className="button button-light"
                onClick={() => {
                  setSelectedPayment(null);
                  setSelectedReversal(null);
                }}
              >
                Close
              </button>
            </div>
          </section>
        </div>
      )}
    </>
  );
}
