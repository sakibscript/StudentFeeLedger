import { notify, confirmForm } from "../../utils/feedback";
import { useCallback, useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Check, Edit2, Plus, RefreshCw, X } from "lucide-react";
import {
  createBranch,
  getBranchById,
  getBranches,
  updateBranch,
  type Branch,
} from "./branchService";

const emptyForm = { branchName: "", branchCode: "", isActive: true };

export default function BranchesPage() {
  const [branches, setBranches] = useState<Branch[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [fieldError, setFieldError] = useState<{ branchName?: string; branchCode?: string }>({});

  const loadBranches = useCallback(async () => {
    setLoading(true);
    try {
      setBranches(await getBranches());
    } catch (e: any) {
      notify.error(e?.response?.data?.message || "Unable to load branches. Check the API connection.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void loadBranches(); }, [loadBranches]);

  function openCreateForm() {
    setEditingId(null);
    setForm(emptyForm);
    setFieldError({});
    setShowForm(true);
  }

  async function openEditForm(branch: Branch) {
    try {
      const latest = await getBranchById(branch.branchId);
      setEditingId(latest.branchId);
      setForm({ branchName: latest.branchName, branchCode: latest.branchCode, isActive: latest.isActive });
      setFieldError({});
      setShowForm(true);
    } catch (e: any) {
      notify.error(e?.response?.data?.message || "Unable to load branch details for editing.");
    }
  }

  function closeForm() {
    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm);
    setFieldError({});
  }

  function validate() {
    const errors: typeof fieldError = {};
    if (!form.branchName.trim()) errors.branchName = "Branch name is required.";
    else if (form.branchName.trim().length > 100) errors.branchName = "Branch name cannot exceed 100 characters.";
    if (!form.branchCode.trim()) errors.branchCode = "Branch code is required.";
    else if (form.branchCode.trim().length > 20) errors.branchCode = "Branch code cannot exceed 20 characters.";
    setFieldError(errors);
    return Object.keys(errors).length === 0;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!validate()) { notify.warning("Please complete the required branch fields."); return; }
    setSaving(true);
    const payload = {
      branchName: form.branchName.trim(),
      branchCode: form.branchCode.trim(),
      isActive: form.isActive,
    };
    try {
      if (editingId !== null) {
        await updateBranch(editingId, payload);
        notify.success("Branch updated successfully.");
      } else {
        await createBranch(payload);
        notify.success("Branch created successfully.");
      }
      closeForm();
      await loadBranches();
    } catch (e: any) {
      const status = e?.response?.status;
      notify.error(status === 409
        ? (e?.response?.data?.message || "A branch with this code already exists.")
        : (e?.response?.data?.message || `Unable to ${editingId !== null ? "update" : "create"} branch.`));
    } finally {
      setSaving(false);
    }
  }

  return <>
    <section className="page-heading branch-page-heading">
      <div><h1>Branches</h1></div>
      <div className="heading-actions">
        <button className="button button-light" onClick={() => void loadBranches()} disabled={loading}><RefreshCw size={15} />Refresh</button>
        <button className="button button-primary" onClick={openCreateForm}><Plus size={16} />Add branch</button>
      </div>
    </section>

    
    

    {showForm && <section className="surface branch-form-panel">
      <div className="surface-heading"><h2>{editingId !== null ? "Update branch" : "New branch"}</h2><button className="icon-button" onClick={closeForm} aria-label="Close form"><X size={17} /></button></div>
      <form onSubmit={handleSubmit} noValidate>
        <div className="branch-form-grid">
          <label className="branch-field">Branch name<input maxLength={100} value={form.branchName} onChange={(e) => setForm((v) => ({ ...v, branchName: e.target.value }))} placeholder="e.g. Dhanmondi Branch" />{fieldError.branchName && <small>{fieldError.branchName}</small>}</label>
          <label className="branch-field">Branch code<input maxLength={20} value={form.branchCode} onChange={(e) => setForm((v) => ({ ...v, branchCode: e.target.value }))} placeholder="e.g. DHK-01" />{fieldError.branchCode && <small>{fieldError.branchCode}</small>}</label>
          <label className="branch-checkbox"><input type="checkbox" checked={form.isActive} onChange={(e) => setForm((v) => ({ ...v, isActive: e.target.checked }))} /><span className="branch-checkbox-box"><Check size={13} /></span><span>Active branch</span></label>
        </div>
        <div className="branch-form-actions">
          <button type="submit" className="button button-primary" disabled={saving}>{saving ? "Saving..." : editingId !== null ? "Update branch" : "Create branch"}</button>
          <button type="button" className="button button-light" onClick={closeForm}>Cancel</button>
        </div>
      </form>
    </section>}

    <section className="surface branch-table-panel">
      <div className="surface-heading"><div><h2>All branches</h2><span className="branch-count">{branches.length} branches</span></div></div>
      {loading ? <div className="loading-state">Loading branches...</div> : branches.length === 0 ? <div className="empty-row">No branches found. Create your first branch.</div> : <div className="table-wrap"><table className="branch-table"><colgroup><col /><col /><col /><col /></colgroup><thead><tr><th>Branch name</th><th>Branch code</th><th>Status</th><th>Action</th></tr></thead><tbody>{branches.map((branch) => <tr key={branch.branchId}><td><strong>{branch.branchName}</strong></td><td><span className="branch-code-cell">{branch.branchCode}</span></td><td><span className={`branch-status ${branch.isActive ? "active" : "inactive"}`}>{branch.isActive ? "Active" : "Inactive"}</span></td><td><div className="branch-row-actions"><button className="branch-edit-button action-button action-edit" onClick={() => void openEditForm(branch)} aria-label={`Edit ${branch.branchName}`}><Edit2 size={14} />Edit</button></div></td></tr>)}</tbody></table></div>}
    </section>

  </>;
}
