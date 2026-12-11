import { notify, confirmAction, confirmForm } from "../../utils/feedback";
import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { Plus, Pencil, Trash2 } from "lucide-react";
import api from "../../api/axios";
import { PageTitle, Field, messageOf } from "../../components/ModuleTable";

type Program={programId:number;programName:string;isActive:boolean};
export default function ProgramsPage(){
 const [rows,setRows]=useState<Program[]>([]),[loading,setLoading]=useState(true),[query,setQuery]=useState("");
 const [editing,setEditing]=useState<Program|null>(null),[show,setShow]=useState(false),[name,setName]=useState(""),[active,setActive]=useState(true),[saving,setSaving]=useState(false);
 const load=async()=>{setLoading(true);try{const r=await api.get("/programs");setRows(Array.isArray(r.data)?r.data:[])}catch(e){notify.error(messageOf(e))}finally{setLoading(false)}};
 useEffect(()=>{void load()},[]);
 const filtered=useMemo(()=>rows.filter(x=>x.programName.toLowerCase().includes(query.toLowerCase())),[rows,query]);
 const open=(p?:Program)=>{setEditing(p||null);setName(p?.programName||"");setActive(p?.isActive??true);setShow(true)};
 const save=async(e:FormEvent<HTMLFormElement>)=>{e.preventDefault();if(!name.trim()){notify.warning("Program name is required.");return;}if(!(await confirmForm(editing?"update":"save","program")))return;setSaving(true);try{const body={programName:name.trim(),isActive:active};if(editing)await api.put(`/programs/${editing.programId}`,body);else await api.post("/programs",body);setShow(false);setEditing(null);setName("");notify.success(editing?"Program updated successfully.":"Program created successfully.");await load()}catch(e){notify.error(messageOf(e))}finally{setSaving(false)}};
 const remove=async(p:Program)=>{if(!(await confirmAction("Delete program?",`This will delete ${p.programName}.`,"Yes, delete")))return;try{await api.delete(`/programs/${p.programId}`);notify.success("Program deleted successfully.");await load()}catch(e){notify.error(messageOf(e))}};
 return <><PageTitle title="Programs" action={<button className="button button-primary" onClick={()=>open()}><Plus size={16}/>Add program</button>}/>
 {show ? <section className="surface module-form-card"><form onSubmit={save} className="program-form"><div className="program-form-fields"><Field label="Program name"><input required maxLength={100} value={name} onChange={e=>setName(e.target.value)}/></Field><label className="branch-checkbox"><input type="checkbox" checked={active} onChange={e=>setActive(e.target.checked)}/><span className="branch-checkbox-box"/><span>Active</span></label></div><div className="program-form-actions"><button className="button button-primary" disabled={saving}>{saving?"Saving...":editing?"Update program":"Create program"}</button><button type="button" className="button button-light" onClick={()=>{setShow(false);setEditing(null);setName("")}}>Cancel</button></div></form></section>:null}
 <section className="surface module-table-card"><div className="surface-heading"><h2>Program list</h2><label className="search-field"><input placeholder="Search programs..." value={query} onChange={e=>setQuery(e.target.value)}/></label></div>
 <div className="table-wrap"><table className="module-table"><thead><tr><th>SL</th><th>Program</th><th>Status</th><th>Actions</th></tr></thead><tbody>{filtered.map((p,i)=><tr key={p.programId}><td>{i+1}</td><td>{p.programName}</td><td><span className={p.isActive?"status-active":"status-inactive"}>{p.isActive?"Active":"Inactive"}</span></td><td className="module-actions"><button className="action-button action-edit" onClick={()=>open(p)} aria-label="Edit program"><Pencil size={14}/>Edit</button><button className="action-button action-delete" onClick={()=>void remove(p)} aria-label="Delete program"><Trash2 size={14}/>Delete</button></td></tr>)}</tbody></table>{loading&&<div className="loading-state">Loading programs...</div>}{!loading&&!filtered.length&&<div className="empty-row">No programs found.</div>}</div></section></>;
}
