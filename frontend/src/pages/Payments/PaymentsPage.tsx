import { notify, confirmAction, confirmForm } from "../../utils/feedback";
import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Plus, RotateCcw, X, ClipboardCheck, Eye } from "lucide-react";
import Swal from "sweetalert2";
import api from "../../api/axios";
import { PageTitle, Field, messageOf, money, Pagination, useGridPagination } from "../../components/ModuleTable";
import SearchableSelect from "../../components/SearchableSelect";

type Student = { studentId: number; studentName: string; mobileNumber: string };
type DueStudent = Student & { dueBalance: number };
type Payment = { paymentId: number; studentId: number; studentName?: string; receiptNumber: string; amount: number; receivedAt: string; createdAt?: string; paymentMethod: string; chequeStatus?: string; chequeStatusUpdatedAt?: string; isReversed: boolean; chequeNumber?: string; chequeDate?: string; bankName?: string; transactionId?: string; providerName?: string; senderMobileNumber?: string };
function dhakaToday() { return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date()); }
function dateOnly(value: string) { return new Date(value).toLocaleDateString("en-GB", { timeZone: "Asia/Dhaka" }); }

export default function PaymentsPage() {
  const [students, setStudents] = useState<DueStudent[]>([]); const [studentId, setStudentId] = useState(""); const [payments, setPayments] = useState<Payment[]>([]);
  const [show, setShow] = useState(false); const [amount, setAmount] = useState(""); const [method, setMethod] = useState("Cash"); const [receivedAt, setReceivedAt] = useState(dhakaToday());
  const [chequeNumber, setChequeNumber] = useState(""); const [chequeDate, setChequeDate] = useState(dhakaToday()); const [bankName, setBankName] = useState(""); const [paymentDetails, setPaymentDetails] = useState<Payment | null>(null); const [transactionId, setTransactionId] = useState(""); const [providerName, setProviderName] = useState(""); const [senderMobileNumber, setSenderMobileNumber] = useState("");
  const [saving, setSaving] = useState(false); const [loadingStudents, setLoadingStudents] = useState(true); const [showCheques, setShowCheques] = useState(false); const [pendingCheques, setPendingCheques] = useState<Payment[]>([]); const [loadingCheques, setLoadingCheques] = useState(false);
  const selectedStudent = students.find(s => String(s.studentId) === studentId); const grid = useGridPagination(payments);
  const refreshStudents = async () => {
    setLoadingStudents(true);
    try { const response = await api.get("/students"); const all: Student[] = Array.isArray(response.data) ? response.data : [];
      const rows = await Promise.all(all.map(async s => { try { const r = await api.get(`/students/${s.studentId}/due`); return { ...s, dueBalance: Math.max(0, Number(r.data?.dueBalance ?? 0)) }; } catch { return { ...s, dueBalance: 0 }; } }));
      setStudents(rows);
    } catch (e) { notify.error(messageOf(e)); } finally { setLoadingStudents(false); }
  };
  useEffect(() => { void refreshStudents(); }, []);
  const load = async (id = studentId) => { if (!id) { setPayments([]); return; } try { const r = await api.get(`/students/${id}/payments`); setPayments(r.data || []); } catch (e) { notify.error(messageOf(e)); } };
  const create = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); if (!selectedStudent) { notify.warning("Select a student first."); return; }
    if (selectedStudent.dueBalance <= 0) { notify.warning("This student has no outstanding due amount."); return; }
    if (receivedAt > dhakaToday()) { notify.warning("Future payment dates are not allowed."); return; }
    if (Number(amount) > selectedStudent.dueBalance) { notify.warning("Payment amount cannot exceed the student's due amount."); return; }
    if (!(await confirmForm("save", "payment"))) return; setSaving(true);
    try {
      await api.post(`/students/${studentId}/payments`, { amount: Number(amount), receivedAt: `${receivedAt}T00:00:00`, paymentMethod: method,
        chequeNumber: method === "Cheque" ? chequeNumber : null, chequeDate: method === "Cheque" ? `${chequeDate}T00:00:00` : null, bankName: method === "Cheque" || method === "BankTransfer" ? bankName : null,
        transactionId: method === "BankTransfer" || method === "MobileBanking" ? transactionId : null, providerName: method === "MobileBanking" ? providerName : null, senderMobileNumber: method === "MobileBanking" ? senderMobileNumber : null });
      setShow(false); setAmount(""); setChequeNumber(""); setChequeDate(dhakaToday()); setBankName(""); setTransactionId(""); setProviderName(""); setSenderMobileNumber(""); notify.success("Payment recorded successfully."); await load(); await refreshStudents();
    } catch (e) { notify.error(messageOf(e)); } finally { setSaving(false); }
  };
  const reverse = async (p: Payment) => {
    const answer = await Swal.fire({ title: "Reverse payment?", input: "textarea", inputLabel: "Reason", inputPlaceholder: "Enter reversal reason...", showCancelButton: true, reverseButtons: true, confirmButtonText: "Reverse payment", cancelButtonText: "Cancel", inputValidator: v => !v?.trim() ? "A reason is required." : undefined });
    if (!answer.isConfirmed || !answer.value?.trim()) return;
    try { await api.post(`/payments/${p.paymentId}/reversal`, { reason: answer.value }); notify.success("Payment reversed successfully."); await load(); await refreshStudents(); }
    catch (e) { notify.error(messageOf(e)); }
  };
  const cheque = async (p: Payment, status: string) => {
    if (!(await confirmAction("Update cheque status?", `Mark this cheque as ${status.toLowerCase()}?`, "Confirm"))) return;
    try { await api.patch(`/payments/${p.paymentId}/cheque-status`, { status }); notify.success("Cheque status updated."); await Promise.all([load(), refreshStudents()]); if (showCheques) await loadPendingCheques(); }
    catch (e) { notify.error(messageOf(e)); }
  };
  const loadPendingCheques = async () => {
    setLoadingCheques(true); setShowCheques(true);
    try { const r = await api.get("/students"); const all: Student[] = Array.isArray(r.data) ? r.data : [];
      const lists = await Promise.all(all.map(async s => { try { const pr = await api.get(`/students/${s.studentId}/payments`); return (pr.data || []).filter((p: Payment) => p.paymentMethod === "Cheque" && !p.isReversed && (p.chequeStatus || "Pending") === "Pending").map((p: Payment) => ({ ...p, studentName: s.studentName })); } catch { return []; } }));
      setPendingCheques(lists.flat());
    } catch (e) { notify.error(messageOf(e)); } finally { setLoadingCheques(false); }
  };
  return <>
    <PageTitle title="Payments" action={<div className="payment-heading-actions"><button className="button button-light" onClick={() => void loadPendingCheques()}><ClipboardCheck size={15}/>Cheque clearance</button><button className="button button-primary" disabled={!studentId || !selectedStudent || selectedStudent.dueBalance <= 0} onClick={() => { setReceivedAt(dhakaToday()); setChequeDate(dhakaToday()); setShow(true); }}><Plus size={16}/>Record payment</button></div>} />
    <section className="surface module-form-card payment-student-panel"><div className="payment-student-select-wrap"><div className="payment-student-field"><Field label="Select student"><SearchableSelect value={studentId} placeholder={loadingStudents ? "Loading students..." : "Choose a student"} options={students.map(s => ({ value: String(s.studentId), label: `${s.studentName} · ${s.mobileNumber}` }))} onChange={v => { setStudentId(v); void load(v); }} disabled={loadingStudents}/></Field></div>
      {selectedStudent && <div className="payment-due-summary"><span>Outstanding due</span><strong>{money(selectedStudent.dueBalance)}</strong></div>}{!loadingStudents && students.length === 0 && <small className="payment-no-due">No students found.</small>}</div></section>
    {show && <section className="surface module-form-card"><form className="payment-entry-form" onSubmit={create}><div className={`payment-entry-fields${method === "Cheque" || method === "MobileBanking" ? " payment-entry-fields-six" : ""}`}>
      <Field label="Amount (BDT)"><input type="number" min="1" max={selectedStudent?.dueBalance} step="1" required value={amount} onChange={e => setAmount(e.target.value)}/></Field>
      <Field label="Received date"><input className="payment-date-input" type="date" max={dhakaToday()} required value={receivedAt} onChange={e => setReceivedAt(e.target.value)}/></Field>
      <Field label="Payment method"><select value={method} onChange={e => { setMethod(e.target.value); if (e.target.value === "Cheque" && !chequeDate) setChequeDate(dhakaToday()); }}><option value="Cash">Cash</option><option value="Cheque">Cheque</option><option value="BankTransfer">Bank transfer</option><option value="MobileBanking">Mobile banking</option></select></Field>
      {method === "Cheque" && <><Field label="Bank name"><input required value={bankName} onChange={e => setBankName(e.target.value)}/></Field><Field label="Cheque number"><input required value={chequeNumber} onChange={e => setChequeNumber(e.target.value)}/></Field><Field label="Cheque date"><input className="payment-date-input" type="date" required value={chequeDate || dhakaToday()} onChange={e => setChequeDate(e.target.value)}/></Field></>}
      {method === "BankTransfer" && <><Field label="Bank name"><input required value={bankName} onChange={e => setBankName(e.target.value)}/></Field><Field label="Transaction ID"><input required value={transactionId} onChange={e => setTransactionId(e.target.value)}/></Field></>}
      {method === "MobileBanking" && <><Field label="Provider"><input required value={providerName} onChange={e => setProviderName(e.target.value)}/></Field><Field label="Transaction ID"><input required value={transactionId} onChange={e => setTransactionId(e.target.value)}/></Field><Field label="Sender mobile"><input required value={senderMobileNumber} onChange={e => setSenderMobileNumber(e.target.value)}/></Field></>}
    </div><div className="payment-entry-actions"><button className="button button-primary" disabled={saving}>{saving ? "Saving..." : "Save payment"}</button><button type="button" className="button button-light" onClick={() => setShow(false)}>Cancel</button></div></form></section>}
    {showCheques && <section className="surface module-table-card payment-cheque-panel"><div className="surface-heading"><h2>Pending cheque clearance</h2><button className="icon-button" onClick={() => setShowCheques(false)} aria-label="Close"><X size={16}/></button></div>{loadingCheques ? <div className="loading-state">Loading pending cheques...</div> : !pendingCheques.length ? <div className="empty-row">No pending cheques found.</div> : <div className="table-wrap"><table className="module-table"><thead><tr><th>Student</th><th>Receipt</th><th>Cheque number</th><th>Bank</th><th>Amount</th><th>Received date</th><th>Cheque date</th><th>Update status</th></tr></thead><tbody>{pendingCheques.map(p => <tr key={p.paymentId}><td>{p.studentName}</td><td>{p.receiptNumber}</td><td>{p.chequeNumber || "—"}</td><td>{p.bankName || "—"}</td><td>{money(p.amount)}</td><td>{dateOnly(p.receivedAt)}</td><td>{p.chequeDate ? dateOnly(p.chequeDate) : "—"}</td><td className="module-actions"><button className="action-button action-edit" onClick={() => void cheque(p,"Cleared")}>Mark cleared</button><button className="action-button action-delete" onClick={() => void cheque(p,"Bounced")}>Mark bounced</button></td></tr>)}</tbody></table></div>}</section>}
    <section className="surface module-table-card"><div className="surface-heading"><h2>Payment history</h2></div><div className="table-wrap"><table className="module-table"><thead><tr><th>SL</th><th>Receipt</th><th>Date</th><th>Method</th><th>Amount</th><th>Status</th><th>Actions</th></tr></thead><tbody>{grid.pageRows.map((p,i)=><tr key={p.paymentId}><td>{(grid.page-1)*grid.pageSize+i+1}</td><td>{p.receiptNumber}</td><td>{dateOnly(p.receivedAt)}</td><td>{p.paymentMethod}</td><td>{money(p.amount)}</td><td>{p.isReversed ? "Reversed" : p.chequeStatus || "Completed"}</td><td className="module-actions"><button type="button" className="action-button action-edit payment-view-button" onClick={() => setPaymentDetails(p)}><Eye size={14}/>View</button>{!p.isReversed && <button className="action-button action-delete payment-reverse-button" onClick={() => void reverse(p)}><RotateCcw size={14}/>Reverse</button>}</td></tr>)}</tbody></table><Pagination page={grid.page} pageSize={grid.pageSize} total={grid.total} onPageChange={grid.setPage} onPageSizeChange={grid.setPageSize}/>{studentId && !payments.length && <div className="empty-row">No payments found for this student.</div>}</div></section>
    {paymentDetails && <div className="module-modal-backdrop" role="presentation" onClick={() => setPaymentDetails(null)}><section className="module-modal payment-cheque-details-modal" role="dialog" aria-modal="true" aria-labelledby="payment-details-title" onClick={e => e.stopPropagation()}><div className="surface-heading"><h2 id="payment-details-title">{paymentDetails.paymentMethod === "MobileBanking" ? "Mobile banking" : paymentDetails.paymentMethod === "BankTransfer" ? "Bank transfer" : paymentDetails.paymentMethod} payment details</h2><button type="button" className="modal-close-button" onClick={() => setPaymentDetails(null)} aria-label="Close"><X size={16}/></button></div><dl className="payment-cheque-details-grid"><div><dt>Student</dt><dd>{paymentDetails.studentName || selectedStudent?.studentName || "—"}</dd></div><div><dt>Receipt number</dt><dd>{paymentDetails.receiptNumber || "—"}</dd></div><div><dt>Payment method</dt><dd>{paymentDetails.paymentMethod}</dd></div><div><dt>Amount</dt><dd>{money(paymentDetails.amount)}</dd></div><div><dt>Received date</dt><dd>{paymentDetails.receivedAt ? dateOnly(paymentDetails.receivedAt) : "—"}</dd></div>{paymentDetails.paymentMethod === "Cheque" && <><div><dt>Bank name</dt><dd>{paymentDetails.bankName || "—"}</dd></div><div><dt>Cheque number</dt><dd>{paymentDetails.chequeNumber || "—"}</dd></div><div><dt>Cheque date</dt><dd>{paymentDetails.chequeDate ? dateOnly(paymentDetails.chequeDate) : "—"}</dd></div><div><dt>Cheque status</dt><dd>{paymentDetails.chequeStatus || "Pending"}</dd></div>{paymentDetails.chequeStatusUpdatedAt && <div><dt>Status updated date</dt><dd>{dateOnly(paymentDetails.chequeStatusUpdatedAt)}</dd></div>}</>}{paymentDetails.paymentMethod === "BankTransfer" && <><div><dt>Bank name</dt><dd>{paymentDetails.bankName || "—"}</dd></div><div><dt>Transaction ID</dt><dd>{paymentDetails.transactionId || "—"}</dd></div></>}{paymentDetails.paymentMethod === "MobileBanking" && <><div><dt>Provider</dt><dd>{paymentDetails.providerName || "—"}</dd></div><div><dt>Transaction ID</dt><dd>{paymentDetails.transactionId || "—"}</dd></div><div><dt>Sender mobile</dt><dd>{paymentDetails.senderMobileNumber || "—"}</dd></div></>}<div><dt>Status</dt><dd>{paymentDetails.isReversed ? "Reversed" : paymentDetails.paymentMethod === "Cheque" ? paymentDetails.chequeStatus || "Pending" : "Completed"}</dd></div></dl><div className="payment-cheque-details-footer"><button type="button" className="button button-light" onClick={() => setPaymentDetails(null)}>Close</button></div></section></div>}
  </>;
}
