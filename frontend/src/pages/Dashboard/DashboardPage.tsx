import { notify } from "../../utils/feedback";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowRight, CalendarDays, ClipboardList, CreditCard, GitBranch, LoaderCircle, Users, Wallet } from "lucide-react";
import { useNavigate, useOutletContext } from "react-router-dom";
import { formatDate, formatMoney, getAmount, getDueAmount, getId, getPaymentDate, getStudentName, getDashboardData } from "../../services/dashboard";
import type { DashboardData } from "../../services/dashboard";
import type { LayoutContext } from "../../layouts/AppLayout";

const emptyData: DashboardData = { students: [], branches: [], dueStudents: [], collections: [], payments: [], dailyCollection: null };

export default function DashboardPage() {
  const { branchId } = useOutletContext<LayoutContext>();
  const navigate = useNavigate();
  const [data, setData] = useState<DashboardData>(emptyData);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const loadDashboard = useCallback(async () => {
    setLoading(true); setError("");
    try { setData(await getDashboardData(branchId)); }
    catch (e: any) { notify.error(e?.response?.data?.message || "Unable to load dashboard data. Check the API connection."); }
    finally { setLoading(false); }
  }, [branchId]);
  useEffect(() => { void loadDashboard(); }, [loadDashboard]);
  const totalDue = useMemo(() => data.dueStudents.reduce((sum, item) => sum + getDueAmount(item), 0), [data.dueStudents]);
  const collectionAmount = useMemo(() => {
    const source = data.dailyCollection;
    const total = source?.totalCollection ?? source?.totalCollected ?? source?.totalAmount ?? source?.collectionAmount ?? source?.total;
    return total !== undefined ? Number(total) || 0 : data.collections.reduce((sum, item) => sum + getAmount(item), 0);
  }, [data.dailyCollection, data.collections]);

  return <>
    <section className="page-heading"><div><h1>Dashboard</h1></div><div className="heading-actions"><button className="button button-light" onClick={() => void loadDashboard()}><CalendarDays size={16} />Refresh</button><button className="button button-primary" onClick={() => navigate("/students")}>+ Add student</button></div></section>
    
    <section className="metrics-surface">
      <Metric label="Total students" value={loading ? "—" : data.students.length.toLocaleString()} icon={Users} />
      <Metric label="Outstanding due" value={loading ? "—" : formatMoney(totalDue)} icon={Wallet} />
      <Metric label="Today's collection" value={loading ? "—" : formatMoney(collectionAmount)} icon={CreditCard} />
      <Metric label="Branches" value={loading ? "—" : data.branches.length.toLocaleString()} icon={GitBranch} />
    </section>
    <section className="dashboard-grid">
      <article className="surface collection-panel"><div className="surface-heading"><h2>Today's collection</h2><span className="date-label">{new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })}</span></div><div className="collection-total">{loading ? "—" : formatMoney(collectionAmount)}</div>
        {loading ? <Loading /> : data.collections.length ? <div className="collection-list">{data.collections.slice(0, 5).map((item, i) => <div className="collection-row" key={i}><span>{String(item.collectionType ?? item.paymentMethod ?? item.description ?? `Collection ${i + 1}`)}</span><strong>{formatMoney(getAmount(item))}</strong></div>)}</div> : <Empty text="No collection records for today" />}
      </article>
      <article className="surface actions-panel"><div className="surface-heading"><h2>Quick actions</h2></div><div className="action-list"><QuickAction icon={Users} label="New admission" detail="Register a student" onClick={() => navigate("/students")} /><QuickAction icon={CreditCard} label="Record payment" detail="Collect a student fee" onClick={() => navigate("/payments")} /><QuickAction icon={ClipboardList} label="View collections" detail="Review daily collections" onClick={() => navigate("/collections")} /></div></article>
    </section>
    <section className="lower-grid">
      <article className="surface list-panel"><div className="surface-heading"><h2>Recent payments</h2><button className="text-link" onClick={() => navigate("/payments")}>View all <ArrowRight size={14} /></button></div>{loading ? <Loading /> : data.payments.length ? <div className="table-wrap">{data.payments.map((p, i) => <div className="data-row" key={i}><div className="row-main"><strong>{String(p.studentName ?? p.receivedFrom ?? `Payment #${p.paymentId ?? i + 1}`)}</strong><span>{formatDate(getPaymentDate(p))}</span></div><strong className="row-amount">{formatMoney(getAmount(p))}</strong></div>)}</div> : <Empty text="No payment records found" />}</article>
      <article className="surface list-panel"><div className="surface-heading"><h2>Outstanding dues</h2><button className="text-link" onClick={() => navigate("/reports")}>View all <ArrowRight size={14} /></button></div>{loading ? <Loading /> : data.dueStudents.length ? <div className="table-wrap">{data.dueStudents.slice(0, 6).map((s, i) => <div className="data-row" key={getId(s) ?? i}><div className="row-main"><strong>{getStudentName(s)}</strong><span>{String(s.studentCode ?? s.mobileNumber ?? "")}</span></div><strong className="row-amount">{formatMoney(getDueAmount(s))}</strong></div>)}</div> : <Empty text="No outstanding dues found" />}</article>
    </section>
  </>;
}

function Metric({ label, value, icon: Icon }: { label: string; value: string; icon: typeof Users }) { return <div className="metric"><div className="metric-heading"><span className="metric-icon"><Icon size={18} strokeWidth={1.75} /></span><span>{label}</span></div><strong className="metric-value">{value}</strong></div>; }
function QuickAction({ icon: Icon, label, detail, onClick }: { icon: typeof Users; label: string; detail: string; onClick: () => void }) { return <button className="action-row" onClick={onClick}><span className="action-icon"><Icon size={18} strokeWidth={1.75} /></span><span className="action-copy"><strong>{label}</strong><small>{detail}</small></span><ArrowRight size={16} /></button>; }
function Empty({ text }: { text: string }) { return <div className="empty-row"><span>{text}</span></div>; }
function Loading() { return <div className="loading-state"><LoaderCircle size={18} className="loading-icon" /></div>; }
