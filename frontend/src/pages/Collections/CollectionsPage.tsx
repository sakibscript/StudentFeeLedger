import { useEffect, useMemo, useState } from "react";
import { Eye, FileText, X, RefreshCw } from "lucide-react";
import api from "../../api/axios";
import { notify } from "../../utils/feedback";
import { PageTitle, Field, money, Pagination, useGridPagination, messageOf } from "../../components/ModuleTable";
import type { LayoutContext } from "../../layouts/AppLayout";
import { useOutletContext } from "react-router-dom";

type Payment = {
  paymentId: number; receiptNumber: string; studentId?: number; studentName?: string;
  amount: number; receivedAt: string; createdAt?: string; paymentMethod?: string; isReversed?: boolean;
  branchId?: number; studentId?: number;
  bankName?: string; chequeNumber?: string; chequeDate?: string; chequeStatus?: string; chequeStatusUpdatedAt?: string;
  transactionId?: string; providerName?: string; senderMobileNumber?: string;
};
type Reversal = {
  reversalId: number; paymentId?: number; receiptNumber: string; studentName?: string; paymentMethod?: string;
  reason: string; reversedAt: string; amount: number;
};
type CollectionData = {
  collectionDate: string; totalCollection: number; totalReversed: number; netCollection: number;
  payments: Payment[]; reversals: Reversal[];
};

const dhakaToday = () => new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Dhaka", year: "numeric", month: "2-digit", day: "2-digit",
}).format(new Date());
const dateTime = (value?: string) => value
  ? new Date(value).toLocaleString("en-GB", { timeZone: "Asia/Dhaka", dateStyle: "medium", timeStyle: "short" })
  : "—";
const dateOnly = (value?: string) => value
  ? new Date(value).toLocaleDateString("en-GB", { timeZone: "Asia/Dhaka", day: "2-digit", month: "short", year: "numeric" })
  : "—";
const htmlEscape: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
const safe = (value: unknown) => String(value ?? "—").replace(/[&<>"']/g, (character) => htmlEscape[character]);

const pdfText = (value: unknown) => String(value ?? "—")
  .normalize("NFKD").replace(/[^\x20-\x7E]/g, "-").replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
const pdfAmount = (value: number) => new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(value);

function createCollectionPdf(data: CollectionData, branchName: string, date: string, tab: "payments" | "reversals") {
  const isPayments = tab === "payments";
  const headers = isPayments
    ? ["SL", "RECEIPT NO.", "STUDENT", "PAYMENT METHOD", "RECEIVED AT", "STATUS", "AMOUNT (BDT)"]
    : ["SL", "RECEIPT NO.", "STUDENT", "PAYMENT METHOD", "REASON", "REVERSED AT", "AMOUNT (BDT)"];
  const rows = isPayments
    ? data.payments.map((p, i) => [String(i + 1), p.receiptNumber, p.studentName || "—", p.paymentMethod || "—", dateTime(p.receivedAt), p.isReversed ? "Reversed" : "Collected", pdfAmount(p.amount)])
    : data.reversals.map((r, i) => [String(i + 1), r.receiptNumber, r.studentName || "—", r.paymentMethod || "—", r.reason, dateTime(r.reversedAt), pdfAmount(r.amount)]);

  // A4 landscape: fixed column grid with a shared left/right edge on every page.
  const pageWidth = 842, pageHeight = 595, left = 28, tableWidth = 786;
  const widths = [34, 100, 125, 110, 140, 100, 177];
  const chunks: string[][][] = [];
  for (let i = 0; i < rows.length || i === 0; i += 13) chunks.push(rows.slice(i, i + 13));
  const pageStreams = chunks.map((chunk, pageIndex) => {
    const ops: string[] = [];
    const fill = (r: number, g: number, b: number) => ops.push(`${r} ${g} ${b} rg`);
    const stroke = (r: number, g: number, b: number) => ops.push(`${r} ${g} ${b} RG`);
    const rect = (x: number, y: number, w: number, h: number, color: [number, number, number]) => {
      fill(...color); ops.push(`${x} ${y} ${w} ${h} re f`);
    };
    const line = (x1: number, y1: number, x2: number, y2: number, color: [number, number, number] = [0.87, 0.90, 0.88], weight = 0.6) => {
      stroke(...color); ops.push(`${weight} w ${x1} ${y1} m ${x2} ${y2} l S`);
    };
    const drawText = (value: unknown, x: number, y: number, size = 8, bold = false, color: [number, number, number] = [0.18, 0.23, 0.20]) => {
      fill(...color);
      ops.push(`BT /${bold ? "F2" : "F1"} ${size} Tf 1 0 0 1 ${x.toFixed(2)} ${y.toFixed(2)} Tm (${pdfText(value)}) Tj ET`);
    };
    const helveticaWidths: Record<string, number> = {
      " ":278,"!":278,'"':355,"#":556,"$":556,"%":889,"&":667,"'":191,"(":333,")":333,"*":389,"+":584,",":278,"-":333,".":278,"/":278,
      "0":556,"1":556,"2":556,"3":556,"4":556,"5":556,"6":556,"7":556,"8":556,"9":556,":":278,";":278,"<":584,"=":584,">":584,"?":556,"@":1015,
      A:667,B:667,C:722,D:722,E:667,F:611,G:778,H:722,I:278,J:500,K:667,L:556,M:833,N:722,O:778,P:667,Q:778,R:722,S:667,T:611,U:722,V:667,W:944,X:667,Y:667,Z:611,
      a:556,b:556,c:500,d:556,e:556,f:278,g:556,h:556,i:222,j:222,k:500,l:222,m:833,n:556,o:556,p:556,q:556,r:333,s:500,t:278,u:556,v:500,w:722,x:500,y:500,z:500,
    };
    const approxWidth = (value: string, size: number) => [...value].reduce((sum, character) => sum + (helveticaWidths[character] ?? 556), 0) * size / 1000;
    const centered = (value: string, y: number, size: number, bold = false, color: [number, number, number] = [0.18, 0.20, 0.23]) =>
      drawText(value, (pageWidth - approxWidth(value, size)) / 2, y, size, bold, color);
    const rightText = (value: string, right: number, y: number, size: number, bold = false, color?: [number, number, number]) =>
      drawText(value, right - approxWidth(value, size), y, size, bold, color);

    // Restrained branded header with clear hierarchy.
    centered("CampusFlow", 552, 20, true, [0.16, 0.18, 0.21]);
    centered(isPayments ? "COLLECTION REPORT" : "REVERSAL REPORT", 531, 9, true, [0.30, 0.32, 0.35]);
    centered(`Branch: ${branchName}`, 510, 9, false, [0.30, 0.32, 0.35]);
    centered(`Collection date: ${dateOnly(data.collectionDate || date)}`, 496, 9, false, [0.30, 0.32, 0.35]);
    line(left, 480, pageWidth - left, 480, [0.72, 0.74, 0.77], 1.0);

    const headerY = 451;
    rect(left, 436, tableWidth, 27, [0.95, 0.96, 0.96]);
    let x = left;
    headers.forEach((header, i) => {
      if (i === 6) rightText(header, x + widths[i] - 8, headerY, 7, true, [0.22, 0.24, 0.27]);
      else drawText(header, x + 7, headerY, 7, true, [0.22, 0.24, 0.27]);
      x += widths[i];
    });
    line(left, 436, pageWidth - left, 436, [0.82, 0.84, 0.86], 0.8);

    let y = 416;
    chunk.forEach((row, rowIndex) => {
      x = left;
      row.forEach((rawValue, i) => {
        const value = pdfText(rawValue);
        const size = 7.5;
        const maxChars = Math.max(5, Math.floor((widths[i] - 14) / (size * 0.51)));
        const label = value.length > maxChars ? `${value.slice(0, Math.max(1, maxChars - 3))}...` : value;
        if (i === 6) rightText(label, x + widths[i] - 8, y, size, true, [0.18, 0.20, 0.23]);
        else drawText(label, x + 7, y, size, false, [0.22, 0.27, 0.24]);
        x += widths[i];
      });
      line(left, y - 9, pageWidth - left, y - 9);
      y -= 24;
    });

    if (pageIndex === chunks.length - 1) {
      const summary = [
        ["TOTAL COLLECTION", money(data.totalCollection)],
        ["TOTAL REVERSED", money(data.totalReversed)],
        ["NET COLLECTION", money(data.netCollection)],
      ];
      let summaryY = Math.max(92, y - 10);
      summary.forEach(([label, amount]) => {
        line(left, summaryY + 11, pageWidth - left, summaryY + 11, [0.86, 0.88, 0.89], 0.55);
        rightText(label, left + tableWidth - widths[6] - 12, summaryY, 7.5, true, [0.30, 0.32, 0.35]);
        rightText(amount, pageWidth - left - 8, summaryY, 8.5, true, [0.18, 0.20, 0.23]);
        summaryY -= 19;
      });
      line(left, summaryY + 11, pageWidth - left, summaryY + 11, [0.86, 0.88, 0.89], 0.55);
    }

    line(left, 36, pageWidth - left, 36, [0.87, 0.90, 0.88], 0.6);
    drawText("CampusFlow  |  Collection Management", left, 21, 7, false, [0.49, 0.54, 0.50]);
    rightText(`Page ${pageIndex + 1} of ${chunks.length}`, pageWidth - left, 21, 7, false, [0.49, 0.54, 0.50]);
    return ops.join("\n");
  });

  const objects: string[] = [];
  objects.push("<< /Type /Catalog /Pages 2 0 R >>");
  objects.push(`<< /Type /Pages /Kids [${pageStreams.map((_, i) => `${5 + i * 2} 0 R`).join(" ")}] /Count ${pageStreams.length} >>`);
  objects.push("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>");
  objects.push("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>");
  pageStreams.forEach((stream, i) => {
    const pageId = 5 + i * 2, contentId = pageId + 1;
    objects.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWidth} ${pageHeight}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentId} 0 R >>`);
    objects.push(`<< /Length ${new TextEncoder().encode(stream).length} >>\nstream\n${stream}\nendstream`);
  });
  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  objects.forEach((obj, i) => { offsets.push(new TextEncoder().encode(pdf).length); pdf += `${i + 1} 0 obj\n${obj}\nendobj\n`; });
  const xref = new TextEncoder().encode(pdf).length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  offsets.slice(1).forEach((offset) => { pdf += `${String(offset).padStart(10, "0")} 00000 n \n`; });
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return new Blob([new TextEncoder().encode(pdf)], { type: "application/pdf" });
}

export default function CollectionsPage() {
  const { branchId, branches } = useOutletContext<LayoutContext>();
  const [date, setDate] = useState(dhakaToday);
  const [selectedBranchId, setSelectedBranchId] = useState<number | null>(branchId);
  const [data, setData] = useState<CollectionData | null>(null);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<"payments" | "reversals">("payments");
  const [selectedPayment, setSelectedPayment] = useState<Payment | null>(null);
  const [selectedReversal, setSelectedReversal] = useState<Reversal | null>(null);

  useEffect(() => {
    setSelectedBranchId(branchId ?? branches[0]?.branchId ?? null);
  }, [branchId, branches]);

  const load = async () => {
    if (!selectedBranchId) { setData(null); return; }
    setLoading(true);
    try {
      const response = await api.get(`/branches/${selectedBranchId}/collections`, { params: { date } });
      setData(response.data);
    } catch (error) {
      setData(null);
      notify.error(messageOf(error));
    } finally { setLoading(false); }
  };
  useEffect(() => { void load(); }, [selectedBranchId, date]);

  const payments = useMemo(() => data?.payments ?? [], [data]);
  const reversals = useMemo(() => data?.reversals ?? [], [data]);
  const paymentGrid = useGridPagination(payments);
  const reversalGrid = useGridPagination(reversals);
  const branchName = branches.find((branch) => branch.branchId === selectedBranchId)?.branchName ?? "—";

  const openReport = () => {
    if (!data) return;
    const blob = createCollectionPdf(data, branchName, date, activeTab);
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `CampusFlow_${activeTab === "payments" ? "Collection" : "Reversal"}_Report_${date}.pdf`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return <>
    <PageTitle title="Collections" action={<div className="collection-heading-actions">
      <button className="button button-light" onClick={openReport} disabled={!data}><FileText size={15}/>PDF Report</button>
      <button className="button button-light" onClick={() => void load()} disabled={loading}><RefreshCw size={15}/>Refresh</button>
    </div>} />

    <section className="surface module-form-card collection-filter-card">
      <div className="module-form-row collection-filter-row">
        <Field label="Branch"><select className="collection-branch-select" value={selectedBranchId ?? ""} onChange={(event) => setSelectedBranchId(event.target.value ? Number(event.target.value) : null)}><option value="">Select branch</option>{branches.map((branch) => <option key={branch.branchId} value={branch.branchId}>{branch.branchName}</option>)}</select></Field>
        <Field label="Collection date"><input type="date" value={date} max={dhakaToday()} onChange={(event) => setDate(event.target.value)} /></Field>
      </div>
    </section>

    {loading && <div className="loading-state">Loading collection...</div>}
    {data && <>
      <section className="collection-summary-grid">
        <article className="collection-summary-card collection-summary-total"><span>Total collection</span><strong>{money(data.totalCollection)}</strong></article>
        <article className="collection-summary-card collection-summary-reversed"><span>Total reversed</span><strong>{money(data.totalReversed)}</strong></article>
        <article className="collection-summary-card collection-summary-net"><span>Net collection</span><strong>{money(data.netCollection)}</strong></article>
      </section>

      <section className="surface module-table-card collection-table-card">
        <div className="collection-grid-heading">
          <div><h2>{activeTab === "payments" ? "Payment collection" : "Reversal records"}</h2><span>{branchName} · {dateOnly(data.collectionDate || date)}</span></div>
          <div className="collection-tabs" role="tablist" aria-label="Collection records">
            <button className={activeTab === "payments" ? "active" : ""} onClick={() => setActiveTab("payments")}><span>Payments</span><b>{payments.length}</b></button>
            <button className={activeTab === "reversals" ? "active" : ""} onClick={() => setActiveTab("reversals")}><span>Reversals</span><b>{reversals.length}</b></button>
          </div>
        </div>

        {activeTab === "payments" ? <div className="table-wrap"><table className="module-table collection-table"><thead><tr><th>SL</th><th>Receipt</th><th>Student</th><th>Payment method</th><th>Received at</th><th>Status</th><th>Amount</th><th>Action</th></tr></thead><tbody>
          {paymentGrid.pageRows.map((payment, index) => <tr key={payment.paymentId}><td>{(paymentGrid.page - 1) * paymentGrid.pageSize + index + 1}</td><td>{payment.receiptNumber}</td><td>{payment.studentName || "—"}</td><td>{payment.paymentMethod || "—"}</td><td>{dateTime(payment.receivedAt)}</td><td><span className={payment.isReversed ? "collection-status reversed" : "collection-status collected"}>{payment.isReversed ? "Reversed" : "Collected"}</span></td><td className="collection-amount">{money(payment.amount)}</td><td><button className="collection-view-button" onClick={() => setSelectedPayment(payment)}><Eye size={14}/>View</button></td></tr>)}
        </tbody></table>{!payments.length && <div className="empty-row">No payment records for this date.</div>}<Pagination page={paymentGrid.page} pageSize={paymentGrid.pageSize} total={paymentGrid.total} onPageChange={paymentGrid.setPage} onPageSizeChange={paymentGrid.setPageSize}/></div>
        : <div className="table-wrap"><table className="module-table collection-table"><thead><tr><th>SL</th><th>Receipt</th><th>Student</th><th>Payment method</th><th>Reason</th><th>Reversed at</th><th>Amount</th><th>Action</th></tr></thead><tbody>
          {reversalGrid.pageRows.map((reversal, index) => <tr key={reversal.reversalId}><td>{(reversalGrid.page - 1) * reversalGrid.pageSize + index + 1}</td><td>{reversal.receiptNumber}</td><td>{reversal.studentName || "—"}</td><td>{reversal.paymentMethod || "—"}</td><td>{reversal.reason}</td><td>{dateTime(reversal.reversedAt)}</td><td className="collection-amount">{money(reversal.amount)}</td><td><button className="collection-view-button" onClick={() => setSelectedReversal(reversal)}><Eye size={14}/>View</button></td></tr>)}
        </tbody></table>{!reversals.length && <div className="empty-row">No reversal records for this date.</div>}<Pagination page={reversalGrid.page} pageSize={reversalGrid.pageSize} total={reversalGrid.total} onPageChange={reversalGrid.setPage} onPageSizeChange={reversalGrid.setPageSize}/></div>}
      </section>
    </>}

    {(selectedPayment || selectedReversal) && <div className="module-modal-backdrop" onClick={() => { setSelectedPayment(null); setSelectedReversal(null); }}>
      <section className="surface module-modal collection-details-modal" onClick={(event) => event.stopPropagation()}>
        <div className="surface-heading"><div><h2>{selectedPayment ? "Payment details" : "Reversal details"}</h2><p>Transaction information</p></div><button className="modal-close-button" onClick={() => { setSelectedPayment(null); setSelectedReversal(null); }} aria-label="Close"><X size={18}/></button></div>
        {selectedPayment && <div className="collection-details-grid">
          <div><span>Receipt number</span><strong>{selectedPayment.receiptNumber}</strong></div><div><span>Student</span><strong>{selectedPayment.studentName || "—"}</strong></div>
          <div><span>Student ID</span><strong>{selectedPayment.studentId ?? "—"}</strong></div><div><span>Branch</span><strong>{branchName}</strong></div>
          <div><span>Payment method</span><strong>{selectedPayment.paymentMethod || "—"}</strong></div><div><span>Received at</span><strong>{dateTime(selectedPayment.receivedAt)}</strong></div>
          <div><span>Created at</span><strong>{dateTime(selectedPayment.createdAt)}</strong></div><div><span>Amount</span><strong>{money(selectedPayment.amount)}</strong></div>
          <div><span>Status</span><strong>{selectedPayment.isReversed ? "Reversed" : "Collected"}</strong></div>
          {selectedPayment.bankName && <div><span>Bank name</span><strong>{selectedPayment.bankName}</strong></div>}
          {selectedPayment.chequeNumber && <div><span>Cheque number</span><strong>{selectedPayment.chequeNumber}</strong></div>}
          {selectedPayment.chequeDate && <div><span>Cheque date</span><strong>{dateOnly(selectedPayment.chequeDate)}</strong></div>}
          {selectedPayment.chequeStatus && <div><span>Cheque status</span><strong>{selectedPayment.chequeStatus}</strong></div>}
          {selectedPayment.chequeStatusUpdatedAt && <div><span>Cheque status updated</span><strong>{dateTime(selectedPayment.chequeStatusUpdatedAt)}</strong></div>}
          {selectedPayment.providerName && <div><span>Provider</span><strong>{selectedPayment.providerName}</strong></div>}
          {selectedPayment.transactionId && <div><span>Transaction ID</span><strong>{selectedPayment.transactionId}</strong></div>}
          {selectedPayment.senderMobileNumber && <div><span>Sender mobile</span><strong>{selectedPayment.senderMobileNumber}</strong></div>}
        </div>}
        {selectedReversal && <div className="collection-details-grid"><div><span>Receipt number</span><strong>{selectedReversal.receiptNumber}</strong></div><div><span>Student</span><strong>{selectedReversal.studentName || "—"}</strong></div><div><span>Payment method</span><strong>{selectedReversal.paymentMethod || "—"}</strong></div><div><span>Reversed at</span><strong>{dateTime(selectedReversal.reversedAt)}</strong></div><div><span>Amount</span><strong>{money(selectedReversal.amount)}</strong></div><div className="detail-full"><span>Reason</span><strong>{selectedReversal.reason}</strong></div></div>}
        <div className="collection-modal-footer"><button className="button button-light" onClick={() => { setSelectedPayment(null); setSelectedReversal(null); }}>Close</button></div>
      </section>
    </div>}
  </>;
}
