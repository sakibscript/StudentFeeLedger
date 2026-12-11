import { notify } from "../../utils/feedback";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, CalendarDays, ClipboardList, CreditCard, GitBranch, LoaderCircle, RefreshCw, Users, Wallet } from "lucide-react";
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
  const [loadError, setLoadError] = useState("");
  const [selectedDate, setSelectedDate] = useState(() => {
    const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date());
    const part = (type: string) => parts.find((item) => item.type === type)?.value ?? "";
    return `${part("year")}-${part("month")}-${part("day")}`;
  });
  const [dateInput, setDateInput] = useState(() => {
    const parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Dhaka", day: "2-digit", month: "2-digit", year: "numeric" }).format(new Date());
    return parts;
  });
  const nativeDateRef = useRef<HTMLInputElement>(null);
  const handleDateInput = (value: string) => {
    setDateInput(value);
    const match = value.trim().match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
    if (!match) return;
    const [, day, month, year] = match;
    const candidate = new Date(Number(year), Number(month) - 1, Number(day));
    if (candidate.getFullYear() === Number(year) && candidate.getMonth() === Number(month) - 1 && candidate.getDate() === Number(day)) {
      setSelectedDate(`${year}-${month}-${day}`);
    }
  };
  const syncDateInput = (value: string) => {
    setSelectedDate(value);
    const [year, month, day] = value.split("-");
    setDateInput(`${day}/${month}/${year}`);
  };
  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      setData(await getDashboardData(branchId, selectedDate));
    } catch (e: any) {
      const message = e?.response?.data?.message || "Unable to load complete dashboard data. Check the API connection and try again.";
      setLoadError(message);
      notify.error(message);
    } finally {
      setLoading(false);
    }
  }, [branchId, selectedDate]);
  useEffect(() => { void loadDashboard(); }, [loadDashboard]);

  const totalDue = useMemo(() => data.students.reduce((sum, item) => sum + getDueAmount(item), 0), [data.students]);
  const collectionAmount = useMemo(() => {
    const source = data.dailyCollection;
    const total = source?.netCollection ?? source?.totalCollection ?? source?.totalCollected ?? source?.totalAmount ?? source?.collectionAmount ?? source?.total;
    return total !== undefined ? Number(total) || 0 : 0;
  }, [data.dailyCollection]);

  return <>
    <section className="page-heading"><div><h1>Dashboard</h1></div><div className="heading-actions"><div className="dashboard-date-picker"><input type="text" aria-label="Dashboard date" inputMode="numeric" placeholder="dd/mm/yyyy" value={dateInput} onChange={(e) => handleDateInput(e.target.value)} maxLength={10} /><button type="button" className="date-picker-trigger" aria-label="Choose date" onClick={() => nativeDateRef.current?.showPicker()}><CalendarDays size={16} /></button><input ref={nativeDateRef} className="native-date-picker" type="date" aria-label="Choose dashboard date" value={selectedDate} onChange={(e) => syncDateInput(e.target.value)} /></div><button className="button button-light" onClick={() => void loadDashboard()} disabled={loading}><RefreshCw size={15} className={loading ? "refresh-spinning" : ""} />Refresh</button><button className="button button-primary" onClick={() => navigate("/students")}>+ Add student</button></div></section>

    {loadError && !loading && <div className="surface" style={{ padding: 12, marginBottom: 14, color: "#8a5146", fontSize: 12 }}>{loadError}</div>}

    <section className="metrics-surface">
      <Metric label="Total students" value={loading ? "—" : data.students.length.toLocaleString()} icon={Users} />
      <Metric label="Outstanding due" value={loading ? "—" : formatMoney(totalDue)} icon={Wallet} />
      <Metric label="Net collection" value={loading ? "—" : formatMoney(collectionAmount)} icon={CreditCard} />
      <Metric label="Branches" value={loading ? "—" : (branchId === null ? data.branches.length : 1).toLocaleString()} icon={GitBranch} />
    </section>
    <section className="dashboard-grid">
      <article className="surface collection-panel"><div className="surface-heading"><h2>Net collection</h2><span className="date-label">{dateInput}</span></div><div className="collection-total">{loading ? "—" : formatMoney(collectionAmount)}</div>
        {loading ? <Loading /> : data.collections.length ? <div className="collection-list">{data.collections.slice(0, 5).map((item, i) => <div className="collection-row" key={`${item.paymentId ?? item.receiptNumber ?? i}-${item.branchId ?? ""}`}><span>{String(item.studentName ?? item.receiptNumber ?? item.description ?? `Collection ${i + 1}`)}</span><strong>{formatMoney(getAmount(item))}</strong></div>)}</div> : <Empty text="No collection records for selected date" />}
      </article>
      <article className="surface actions-panel"><div className="surface-heading"><h2>Quick actions</h2></div><div className="action-list"><QuickAction icon={Users} label="New admission" detail="Register a student" onClick={() => navigate("/students")} /><QuickAction icon={CreditCard} label="Record payment" detail="Collect a student fee" onClick={() => navigate("/payments")} /><QuickAction icon={ClipboardList} label="View collections" detail="Review daily collections" onClick={() => navigate("/collections")} /></div></article>
    </section>
    <section className="lower-grid">
      <article className="surface list-panel"><div className="surface-heading"><h2>Recent payments</h2><button className="text-link" onClick={() => navigate("/payments")}>View all <ArrowRight size={14} /></button></div>{loading ? <Loading /> : data.payments.length ? <div className="table-wrap">{data.payments.map((p, i) => <div className="data-row" key={p.paymentId ?? i}><div className="row-main"><strong>{String(p.studentName ?? p.receivedFrom ?? `Payment #${p.paymentId ?? i + 1}`)}</strong><span>{formatDate(getPaymentDate(p))}</span></div><strong className="row-amount">{formatMoney(getAmount(p))}</strong></div>)}</div> : <Empty text="No payment records found" />}</article>
      <article className="surface list-panel"><div className="surface-heading"><h2>Outstanding dues</h2><button className="text-link" onClick={() => navigate("/reports")}>View all <ArrowRight size={14} /></button></div>{loading ? <Loading /> : data.dueStudents.length ? <div className="table-wrap">{data.dueStudents.slice(0, 6).map((s, i) => <div className="data-row" key={getId(s) ?? i}><div className="row-main"><strong>{getStudentName(s)}</strong><span>{String(s.mobileNumber ?? "")}</span></div><strong className="row-amount">{formatMoney(getDueAmount(s))}</strong></div>)}</div> : <Empty text="No outstanding dues found" />}</article>
    </section>
  </>;
}

function Metric({ label, value, icon: Icon }: { label: string; value: string; icon: typeof Users }) { return <div className="metric"><div className="metric-heading"><span className="metric-icon"><Icon size={18} strokeWidth={1.75} /></span><span>{label}</span></div><strong className="metric-value">{value}</strong></div>; }
function QuickAction({ icon: Icon, label, detail, onClick }: { icon: typeof Users; label: string; detail: string; onClick: () => void }) { return <button className="action-row" onClick={onClick}><span className="action-icon"><Icon size={18} strokeWidth={1.75} /></span><span className="action-copy"><strong>{label}</strong><small>{detail}</small></span><ArrowRight size={16} /></button>; }
function Empty({ text }: { text: string }) { return <div className="empty-row"><span>{text}</span></div>; }
function Loading() { return <div className="loading-state"><LoaderCircle size={18} className="loading-icon" /></div>; }
