import { notify, confirmAction, confirmForm } from "../../utils/feedback";
import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { Plus, Pencil, Trash2, Check } from "lucide-react";
import api from "../../api/axios";
import { PageTitle, Field, messageOf, money, Pagination, useGridPagination } from "../../components/ModuleTable";
import SearchableSelect from "../../components/SearchableSelect";

type Program = { programId: number; programName: string };
type Course = { courseId: number; programId: number; programName?: string; courseName: string; fee: number; isActive: boolean };

export default function CoursesPage() {
  const [rows, setRows] = useState<Course[]>([]);
  const [programs, setPrograms] = useState<Program[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<Course | null>(null);
  const [name, setName] = useState("");
  const [programId, setProgramId] = useState("");
  const [fee, setFee] = useState("0");
  const [active, setActive] = useState(true);
  const [show, setShow] = useState(false);
  const [saving, setSaving] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{ name?: string; programId?: string; fee?: string }>({});

  const load = async () => {
    setLoading(true);
    try {
      const [courseResponse, programResponse] = await Promise.all([api.get("/courses"), api.get("/programs")]);
      setRows(Array.isArray(courseResponse.data) ? courseResponse.data : []);
      setPrograms(Array.isArray(programResponse.data) ? programResponse.data : []);
    } catch (error) {
      notify.error(messageOf(error));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void load(); }, []);

  const filtered = useMemo(
    () => rows.filter((course) => course.courseName.toLowerCase().includes(query.toLowerCase())),
    [rows, query]
  );
  const grid = useGridPagination(filtered);

  const open = (course?: Course) => {
    setEditing(course || null);
    setName(course?.courseName || "");
    setProgramId(String(course?.programId || ""));
    setFee(String(course?.fee ?? 0));
    setActive(course?.isActive ?? true);
    setFieldErrors({});
    setShow(true);
  };

  const close = () => {
    setShow(false);
    setEditing(null);
    setFieldErrors({});
  };

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const errors: typeof fieldErrors = {};
    if (!name.trim()) errors.name = "Course name is required.";
    if (!programId) errors.programId = "Program is required.";
    if (fee.trim() === "" || !Number.isFinite(Number(fee)) || Number(fee) < 0) errors.fee = "Enter a valid course fee.";
    setFieldErrors(errors);
    if (Object.keys(errors).length) return;

    if (!(await confirmForm(editing ? "update" : "save", "course"))) return;
    setSaving(true);
    try {
      const body = { programId: Number(programId), courseName: name.trim(), fee: Number(fee), isActive: active };
      if (editing) await api.put(`/courses/${editing.courseId}`, body);
      else await api.post("/courses", body);
      close();
      notify.success(editing ? "Course updated successfully." : "Course created successfully.");
      await load();
    } catch (error) {
      notify.error(messageOf(error));
    } finally {
      setSaving(false);
    }
  };

  const remove = async (course: Course) => {
    if (!(await confirmAction("Delete course?", `This will delete ${course.courseName}.`, "Yes, delete"))) return;
    try {
      await api.delete(`/courses/${course.courseId}`);
      notify.success("Course deleted successfully.");
      await load();
    } catch (error) {
      notify.error(messageOf(error));
    }
  };

  return <>
    <PageTitle title="Courses" action={<button className="button button-primary" onClick={() => open()}><Plus size={16} />Add course</button>} />

    {show && <section className="surface module-form-card">
      <form className="course-form" onSubmit={save} noValidate>
        <div className="course-form-fields">
          <Field label="Course name">
            <input maxLength={150} value={name} onChange={(event) => { setName(event.target.value); setFieldErrors((old) => ({ ...old, name: undefined })); }} />
            {fieldErrors.name && <small className="field-error">{fieldErrors.name}</small>}
          </Field>
          <Field label="Program">
            <SearchableSelect value={programId} placeholder="Select program" options={programs.map((program) => ({ value: String(program.programId), label: program.programName }))} onChange={(value) => { setProgramId(value); setFieldErrors((old) => ({ ...old, programId: undefined })); }} />
            {fieldErrors.programId && <small className="field-error">{fieldErrors.programId}</small>}
          </Field>
          <Field label="Fee (BDT)">
            <input type="number" min="0" step="1" value={fee} onChange={(event) => { setFee(event.target.value); setFieldErrors((old) => ({ ...old, fee: undefined })); }} />
            {fieldErrors.fee && <small className="field-error">{fieldErrors.fee}</small>}
          </Field>
          <label className="branch-checkbox">
            <input type="checkbox" checked={active} onChange={(event) => setActive(event.target.checked)} />
            <span className="branch-checkbox-box"><Check size={13} /></span>
            <span>Active</span>
          </label>
        </div>
        <div className="course-form-actions">
          <button className="button button-primary" disabled={saving}>{saving ? "Saving..." : editing ? "Update course" : "Create course"}</button>
          <button type="button" className="button button-light" onClick={close}>Cancel</button>
        </div>
      </form>
    </section>}

    <section className="surface module-table-card">
      <div className="surface-heading"><h2>Course list</h2><label className="search-field"><input placeholder="Search courses..." value={query} onChange={(event) => setQuery(event.target.value)} /></label></div>
      <div className="table-wrap">
        <table className="module-table">
          <thead><tr><th>SL</th><th>Course</th><th>Program</th><th>Fee</th><th>Status</th><th>Actions</th></tr></thead>
          <tbody>{grid.pageRows.map((course, index) => <tr key={course.courseId}>
            <td>{(grid.page - 1) * grid.pageSize + index + 1}</td>
            <td>{course.courseName}</td>
            <td>{course.programName || programs.find((program) => program.programId === course.programId)?.programName || "—"}</td>
            <td>{money(course.fee)}</td>
            <td><span className={course.isActive ? "status-active" : "status-inactive"}>{course.isActive ? "Active" : "Inactive"}</span></td>
            <td className="module-actions"><button className="action-button action-edit" onClick={() => open(course)} aria-label="Edit course"><Pencil size={14} />Edit</button><button className="action-button action-delete" onClick={() => void remove(course)} aria-label="Delete course"><Trash2 size={14} />Delete</button></td>
          </tr>)}</tbody>
        </table>
        <Pagination page={grid.page} pageSize={grid.pageSize} total={grid.total} onPageChange={grid.setPage} onPageSizeChange={grid.setPageSize} />
        {loading && <div className="loading-state">Loading courses...</div>}
        {!loading && !filtered.length && <div className="empty-row">No courses found.</div>}
      </div>
    </section>
  </>;
}
