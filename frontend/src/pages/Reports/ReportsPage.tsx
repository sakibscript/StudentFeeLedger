import { notify, confirmAction, confirmForm } from "../../utils/feedback";
import {useEffect,useState} from "react";
import {Download} from "lucide-react";
import api from "../../api/axios";
import {PageTitle,Field,messageOf,money,Pagination,useGridPagination} from "../../components/ModuleTable";
import {useOutletContext} from "react-router-dom";
import type {LayoutContext} from "../../layouts/AppLayout";
export default function ReportsPage(){
 const {branchId,branches}=useOutletContext<LayoutContext>();const [report,setReport]=useState<any>(null),[onlyDue,setOnlyDue]=useState(true),[error,setError]=useState(""),[loading,setLoading]=useState(false),[search,setSearch]=useState("");
 const load=async()=>{if(!branchId){setReport(null);return}setLoading(true);setError("");try{const r=await api.get(`/branches/${branchId}/students/due`,{params:{onlyDue}});setReport(r.data)}catch(e){notify.error(messageOf(e));setReport(null)}finally{setLoading(false)}};
 useEffect(()=>{void load()},[branchId,onlyDue]);
 const rows=(report?.students||[]).filter((s:any)=>`${s.studentName} ${s.mobileNumber}`.toLowerCase().includes(search.toLowerCase()));
 const grid=useGridPagination(rows);
 const exportCsv=()=>{const header=["Student","Mobile","Total Payable","Total Paid","Total Due"];const lines=[header,...rows.map((s:any)=>[s.studentName,s.mobileNumber,s.totalPayable,s.totalPaid,s.totalDue])].map(r=>r.map((v:any)=>`"${String(v??"").replace(/"/g,'""')}"`).join(",")).join("\r\n");const url=URL.createObjectURL(new Blob([lines],{type:"text/csv;charset=utf-8"}));const a=document.createElement("a");a.href=url;a.download=`${report?.branchName||"branch"}-due-report.csv`;a.click();URL.revokeObjectURL(url)};
 return <><PageTitle title="Reports" action={<button className="button button-light" disabled={!rows.length} onClick={exportCsv}><Download size={16}/>Export CSV</button>}/><section className="surface module-form-card"><div className="module-form-row"><Field label="Branch"><div className="branch-context-display">{branches.find(b=>b.branchId===branchId)?.branchName||"Select a branch from the sidebar"}</div></Field><label className="module-check"><input type="checkbox" checked={onlyDue} onChange={e=>setOnlyDue(e.target.checked)}/>Only students with due</label><Field label="Search student"><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Name or mobile"/></Field></div></section>
 {loading&&<div className="loading-state">Loading report...</div>}
 {report&&<><div className="metrics-surface collection-metrics"><div className="metric"><span>Branch</span><strong>{report.branchName}</strong></div><div className="metric"><span>Total due</span><strong>{money(report.totalDue)}</strong></div><div className="metric"><span>Students</span><strong>{rows.length}</strong></div></div>
 <section className="surface module-table-card"><div className="surface-heading"><h2>Branch due report</h2></div><div className="table-wrap"><table className="module-table"><thead><tr><th>SL</th><th>Student</th><th>Mobile</th><th>Payable</th><th>Paid</th><th>Due</th></tr></thead><tbody>{grid.pageRows.map((s:any,i)=><tr key={s.studentId}><td>{(grid.page-1)*grid.pageSize+i+1}</td><td>{s.studentName}</td><td>{s.mobileNumber}</td><td>{money(s.totalPayable)}</td><td>{money(s.totalPaid)}</td><td className="due-value">{money(s.totalDue)}</td></tr>)}</tbody></table><Pagination page={grid.page} pageSize={grid.pageSize} total={grid.total} onPageChange={grid.setPage} onPageSizeChange={grid.setPageSize}/>{!rows.length&&<div className="empty-row">No matching report records.</div>}</div></section></>}</>;
}
