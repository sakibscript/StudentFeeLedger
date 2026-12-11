import { useEffect, useMemo, useState } from "react";
import { Download, Eye, History, Search, X, Users, Wallet, CreditCard, CircleDollarSign } from "lucide-react";
import { useOutletContext } from "react-router-dom";
import api from "../../api/axios";
import { PageTitle, messageOf, money, Pagination, useGridPagination } from "../../components/ModuleTable";
import type { LayoutContext } from "../../layouts/AppLayout";
import { notify } from "../../utils/feedback";

type DueStudent = {
  studentId: number; studentName: string; mobileNumber: string; email?: string; address?: string;
  programName?: string; totalPayable: number; totalPaid: number; totalDue: number;
};
type Payment = {
  paymentId: number; receiptNumber?: string; amount: number; receivedAt: string; paymentMethod: string;
  isReversed?: boolean; chequeStatus?: string;
};
const dateTime = (value?: string) => value ? new Date(value).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" }) : "—";

export default function ReportsPage() {
  const { branchId, branches } = useOutletContext<LayoutContext>();
  const [localBranchId, setLocalBranchId] = useState(branchId ? String(branchId) : "");
  const selectedBranchId = localBranchId ? Number(localBranchId) : null;
  const [report, setReport] = useState<any>(null);
  const [onlyDue, setOnlyDue] = useState(true);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [detail, setDetail] = useState<any>(null);
  const [history, setHistory] = useState<Payment[]>([]);
  const [modalLoading, setModalLoading] = useState(false);
  const [modalTab, setModalTab] = useState<"details" | "payments">("details");

  useEffect(() => {
    setLocalBranchId(branchId ? String(branchId) : "");
  }, [branchId]);

  useEffect(() => {
    let active = true;
    const load = async () => {
      if (!selectedBranchId) { setReport(null); return; }
      setLoading(true);
      try {
        const response = await api.get(`/branches/${selectedBranchId}/students/due`, { params: { onlyDue } });
        if (active) setReport(response.data);
      } catch (error) {
        if (active) { notify.error(messageOf(error)); setReport(null); }
      } finally { if (active) setLoading(false); }
    };
    void load();
    return () => { active = false; };
  }, [selectedBranchId, onlyDue]);

  const rows: DueStudent[] = useMemo(() => (report?.students || []).filter((student: DueStudent) =>
    `${student.studentName} ${student.mobileNumber} ${student.programName || ""}`.toLowerCase().includes(search.toLowerCase())), [report, search]);
  const grid = useGridPagination(rows);
  const reportStudents: DueStudent[] = Array.isArray(report?.students) ? report.students : [];
  const totalStudents = reportStudents.length;
  const totalPayable = reportStudents.reduce((sum, student) => sum + Number(student.totalPayable || 0), 0);
  const totalPaid = reportStudents.reduce((sum, student) => sum + Number(student.totalPaid || 0), 0);
  const totalDue = reportStudents.reduce((sum, student) => sum + Number(student.totalDue || 0), 0);

  const exportCsv = () => {
    const headers = ["Student", "Mobile", "Program", "Total Payable", "Total Paid", "Total Due"];
    const csv = [headers, ...rows.map(student => [student.studentName, student.mobileNumber, student.programName || "", student.totalPayable, student.totalPaid, student.totalDue])]
      .map(row => row.map(value => `"${String(value ?? "").replace(/"/g, '""')}"`).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }));
    const anchor = document.createElement("a"); anchor.href = url; anchor.download = `CampusFlow_Due_Report_${report?.branchName || "Branch"}.csv`; anchor.click(); URL.revokeObjectURL(url);
  };

  const openStudent = async (studentId: number, tab: "details" | "payments") => {
    setModalLoading(true); setModalTab(tab); setDetail(null); setHistory([]);
    try {
      const [studentResponse, paymentResponse] = await Promise.all([
        api.get(`/students/${studentId}`), api.get(`/students/${studentId}/payments`),
      ]);
      setDetail(studentResponse.data); setHistory(Array.isArray(paymentResponse.data) ? paymentResponse.data : []);
    } catch (error) { notify.error(messageOf(error)); }
    finally { setModalLoading(false); }
  };

  return <>
    <PageTitle title="Reports" action={<button className="button button-light" disabled={!rows.length} onClick={exportCsv}><Download size={16} />Export CSV</button>} />

    <section className="surface report-toolbar">
        <label className="report-branch-picker">
          <span>BRANCH REPORT</span>
          <select value={localBranchId} onChange={event => setLocalBranchId(event.target.value)}>
            <option value="">Select branch</option>
            {branches.map(branch => <option key={branch.branchId} value={branch.branchId}>{branch.branchName}</option>)}
          </select>
        </label>
        <label className="report-search"><Search size={16} /><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search student or mobile" /></label>
        <label className="report-check"><input type="checkbox" checked={onlyDue} onChange={event => setOnlyDue(event.target.checked)} />Only students with due</label>
      </section>

      <div className="report-summary-grid">
        <div className="surface report-summary"><span><Users size={16} /> TOTAL STUDENTS</span><strong>{totalStudents.toLocaleString()}</strong></div>
        <div className="surface report-summary"><span><CircleDollarSign size={16} /> TOTAL AMOUNT</span><strong>{money(totalPayable)}</strong></div>
        <div className="surface report-summary"><span><CreditCard size={16} /> TOTAL PAID</span><strong>{money(totalPaid)}</strong></div>
        <div className="surface report-summary"><span><Wallet size={16} /> TOTAL DUE</span><strong>{money(totalDue)}</strong></div>
      </div>

      <section className="surface module-table-card report-table-card">
        <div className="surface-heading report-table-heading"><div><h2>Student due report</h2></div><span className="report-record-count">{rows.length} records</span></div>
        <div className="table-wrap"><table className="module-table report-table"><thead><tr><th>SL</th><th>STUDENT</th><th>MOBILE</th><th>PROGRAM</th><th className="number-cell">PAYABLE</th><th className="number-cell">PAID</th><th className="number-cell">DUE</th><th className="action-cell">ACTIONS</th></tr></thead>
          <tbody>{grid.pageRows.map((student, index) => <tr key={student.studentId}>
            <td>{(grid.page - 1) * grid.pageSize + index + 1}</td><td><strong className="report-student-name">{student.studentName}</strong></td><td>{student.mobileNumber}</td><td>{student.programName || "—"}</td>
            <td className="number-cell">{money(student.totalPayable)}</td><td className="number-cell">{money(student.totalPaid)}</td><td className="number-cell report-due">{money(student.totalDue)}</td>
            <td className="report-actions"><button className="report-action-button" title="Student details" onClick={() => void openStudent(student.studentId, "details")}><Eye size={15} /><span>Details</span></button><button className="report-action-button" title="Payment history" onClick={() => void openStudent(student.studentId, "payments")}><History size={15} /><span>History</span></button></td>
          </tr>)}</tbody></table>
          {loading && <div className="loading-state">Loading report...</div>}
          {!loading && !rows.length && <div className="empty-row">{selectedBranchId ? "No matching report records." : "Select a branch to view its student due report."}</div>}
          <Pagination page={grid.page} pageSize={grid.pageSize} total={grid.total} onPageChange={grid.setPage} onPageSizeChange={grid.setPageSize} />
        </div>
      </section>

    {(detail || modalLoading) && <div className="report-modal-backdrop" onClick={() => { setDetail(null); setModalLoading(false); }}>
      <section className="surface report-student-modal" onClick={event => event.stopPropagation()}>
        <header className="report-modal-header"><div><span>STUDENT PROFILE</span><h2>{detail?.studentName || (modalLoading ? "Loading student..." : "Student details")}</h2><p>{detail?.mobileNumber || "Please wait"}</p></div><button className="report-modal-close" onClick={() => setDetail(null)} aria-label="Close"><X size={19} /></button></header>
        {modalLoading ? <div className="loading-state">Loading student details and payment history...</div> : detail && <>
          <div className="report-modal-tabs"><button className={modalTab === "details" ? "active" : ""} onClick={() => setModalTab("details")}>Student details</button><button className={modalTab === "payments" ? "active" : ""} onClick={() => setModalTab("payments")}>Payment history <span>{history.length}</span></button></div>
          {modalTab === "details" ? <div className="report-profile-content">
            <div className="report-profile-grid"><div><span>Mobile number</span><strong>{detail.mobileNumber || "—"}</strong></div><div><span>Email</span><strong>{detail.email || "—"}</strong></div><div><span>Branch</span><strong>{detail.branchName || report?.branchName || "—"}</strong></div><div><span>Program</span><strong>{detail.programName || "—"}</strong></div><div className="profile-full"><span>Address</span><strong>{detail.address || "—"}</strong></div></div>
            <div className="report-course-heading"><h3>Enrolled courses</h3><span>{(detail.studentCourses || []).length} courses</span></div>
            <div className="table-wrap"><table className="module-table"><thead><tr><th>COURSE</th><th className="number-cell">PAYABLE</th><th className="number-cell">PAID</th><th className="number-cell">DUE</th></tr></thead><tbody>{(detail.studentCourses || []).map((course: any) => <tr key={course.studentCourseId}><td>{course.courseName}</td><td className="number-cell">{money(course.payableAmount)}</td><td className="number-cell">{money(course.paidAmount)}</td><td className="number-cell report-due">{money(course.dueAmount)}</td></tr>)}</tbody></table></div>
          </div> : <div className="report-history-content"><div className="report-history-total"><span>Total payment records</span><strong>{history.length}</strong></div><div className="table-wrap"><table className="module-table"><thead><tr><th>RECEIPT</th><th>DATE</th><th>METHOD</th><th>STATUS</th><th className="number-cell">AMOUNT</th></tr></thead><tbody>{history.map(payment => <tr key={payment.paymentId}><td>{payment.receiptNumber || "—"}</td><td>{dateTime(payment.receivedAt)}</td><td>{payment.paymentMethod || "—"}</td><td><span className={`report-status ${payment.isReversed ? "reversed" : "paid"}`}>{payment.isReversed ? "Reversed" : payment.chequeStatus || "Collected"}</span></td><td className="number-cell">{money(payment.amount)}</td></tr>)}</tbody></table>{!history.length && <div className="empty-row">No payment history found.</div>}</div></div>}
        </>}
      </section>
    </div>}
  </>;
}
