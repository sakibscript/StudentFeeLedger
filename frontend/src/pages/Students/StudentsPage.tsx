import { notify, confirmForm } from "../../utils/feedback";
import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { useOutletContext } from "react-router-dom";
import type { LayoutContext } from "../../layouts/AppLayout";
import {
  Plus,
  Pencil,
  Eye,
  X,
  GraduationCap,
  Phone,
  Mail,
  MapPin,
  BookOpen,
  Wallet,
} from "lucide-react";
import api from "../../api/axios";
import {
  PageTitle,
  Field,
  messageOf,
  money,
  Pagination,
  useGridPagination,
} from "../../components/ModuleTable";
import SearchableSelect from "../../components/SearchableSelect";

type Branch = { branchId: number; branchName: string };
type Program = { programId: number; programName: string };
type Course = {
  courseId: number;
  programId: number;
  courseName: string;
  fee: number;
};
type Student = {
  studentId: number;
  studentName: string;
  mobileNumber: string;
  email?: string;
  address?: string;
  branchId?: number;
  branchName: string;
  programName: string;
  totalPayable: number;
};
type StudentCourse = {
  studentCourseId: number;
  courseName: string;
  payableAmount: number;
  paidAmount: number;
  dueAmount: number;
};
type StudentDetail = Student & { studentCourses?: StudentCourse[] };

const blank = {
  studentName: "",
  mobileNumber: "",
  email: "",
  address: "",
  branchId: "",
  programId: "",
  courseIds: [] as number[],
  discountPercentage: "0",
};
const discountPresets = [5, 10, 15, 20];

export default function StudentsPage() {
  const { branchId, branches: workspaceBranches } =
    useOutletContext<LayoutContext>();
  const [rows, setRows] = useState<Student[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [programs, setPrograms] = useState<Program[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [show, setShow] = useState(false);
  const [detail, setDetail] = useState<StudentDetail | null>(null);
  const [editing, setEditing] = useState<Student | null>(null);
  const [form, setForm] = useState(blank);
  const [saving, setSaving] = useState(false);
  const [courseError, setCourseError] = useState("");
  const [branchError, setBranchError] = useState("");
  const [programError, setProgramError] = useState("");

  const load = async () => {
    setLoading(true);
    try {
      const [studentResponse, branchResponse, programResponse, courseResponse] =
        await Promise.all([
          api.get("/students"),
          api.get("/branches"),
          api.get("/programs"),
          api.get("/courses"),
        ]);
      setRows(Array.isArray(studentResponse.data) ? studentResponse.data : []);
      setBranches(branchResponse.data || []);
      setPrograms(programResponse.data || []);
      setCourses(courseResponse.data || []);
    } catch (error) {
      notify.error(messageOf(error));
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    void load();
  }, []);

  const branchRows = useMemo(() => {
    if (branchId === null) return rows;
    const selectedBranch = workspaceBranches.find(
      (branch) => branch.branchId === branchId,
    );
    return rows.filter((student) =>
      student.branchId != null
        ? student.branchId === branchId
        : student.branchName?.trim().toLowerCase() ===
          selectedBranch?.branchName.trim().toLowerCase(),
    );
  }, [rows, branchId, workspaceBranches]);
  const filtered = useMemo(
    () =>
      branchRows.filter((student) =>
        `${student.studentName} ${student.mobileNumber} ${student.programName} ${student.branchName}`
          .toLowerCase()
          .includes(query.toLowerCase()),
      ),
    [branchRows, query],
  );
  const grid = useGridPagination(filtered);
  const availableCourses = courses.filter(
    (course) => String(course.programId) === form.programId,
  );

  const open = (student?: Student) => {
    setEditing(student || null);
    setForm({
      ...blank,
      studentName: student?.studentName || "",
      mobileNumber: student?.mobileNumber || "",
      email: student?.email || "",
      address: student?.address || "",
    });
    setCourseError("");
    setBranchError("");
    setProgramError("");
    setShow(true);
  };

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editing) {
      setBranchError(form.branchId ? "" : "Branch is required.");
      setProgramError(form.programId ? "" : "Program is required.");
      setCourseError(
        form.courseIds.length ? "" : "At least one course is required.",
      );
      if (!form.branchId || !form.programId || !form.courseIds.length) return;
    }
    setCourseError("");
    if (!(await confirmForm(editing ? "update" : "save", "student"))) return;
    setSaving(true);
    try {
      if (editing) {
        await api.put(`/students/${editing.studentId}`, {
          studentName: form.studentName,
          mobileNumber: form.mobileNumber,
          email: form.email || null,
          address: form.address || null,
        });
      } else {
        await api.post("/students", {
          studentName: form.studentName,
          mobileNumber: form.mobileNumber,
          email: form.email || null,
          address: form.address || null,
          branchId: Number(form.branchId),
          programId: Number(form.programId),
          courseIds: form.courseIds,
          discountPercentage: Number(form.discountPercentage),
        });
      }
      setShow(false);
      notify.success(
        editing
          ? "Student updated successfully."
          : "Student admitted successfully.",
      );
      await load();
    } catch (error) {
      notify.error(messageOf(error));
    } finally {
      setSaving(false);
    }
  };

  const view = async (id: number) => {
    try {
      const response = await api.get(`/students/${id}`);
      setDetail(response.data);
    } catch (error) {
      notify.error(messageOf(error));
    }
  };

  const detailCourses = detail?.studentCourses || [];
  const totalPaid = detailCourses.reduce(
    (sum, course) => sum + (course.paidAmount || 0),
    0,
  );
  const totalDue = detailCourses.reduce(
    (sum, course) => sum + (course.dueAmount || 0),
    0,
  );

  return (
    <>
      <PageTitle
        title="Students"
        action={
          <button className="button button-primary" onClick={() => open()}>
            <Plus size={16} />
            Add student
          </button>
        }
      />

      {show && (
        <section className="surface module-form-card">
          <div className="surface-heading">
            <h2>{editing ? "Update student" : "New student admission"}</h2>
            <button
              type="button"
              className="modal-close-button"
              onClick={() => setShow(false)}
              aria-label="Close form"
            >
              <X size={17} />
            </button>
          </div>
          <form className="student-form" onSubmit={save}>
            <div className="module-form-row student-form-grid">
              <Field label="Student name">
                <input
                  required
                  maxLength={150}
                  value={form.studentName}
                  onChange={(event) =>
                    setForm({ ...form, studentName: event.target.value })
                  }
                />
              </Field>
              <Field label="Mobile number">
                <input
                  required
                  value={form.mobileNumber}
                  onChange={(event) =>
                    setForm({ ...form, mobileNumber: event.target.value })
                  }
                  placeholder="01XXXXXXXXX"
                />
              </Field>
              <Field label="Email">
                <input
                  type="email"
                  value={form.email}
                  onChange={(event) =>
                    setForm({ ...form, email: event.target.value })
                  }
                />
              </Field>
              <Field label="Address">
                <input
                  className="student-address-input"
                  value={form.address}
                  onChange={(event) =>
                    setForm({ ...form, address: event.target.value })
                  }
                />
              </Field>
              {!editing && (
                <>
                  <Field label="Branch">
                    <SearchableSelect
                      value={form.branchId}
                      placeholder="Select branch"
                      options={branches.map((branch) => ({
                        value: String(branch.branchId),
                        label: branch.branchName,
                      }))}
                      onChange={(value) => {
                        setForm({ ...form, branchId: value });
                        setBranchError("");
                      }}
                    />
                    {branchError && (
                      <small className="field-error">{branchError}</small>
                    )}
                  </Field>
                  <Field label="Program">
                    <SearchableSelect
                      value={form.programId}
                      placeholder="Select program"
                      options={programs.map((program) => ({
                        value: String(program.programId),
                        label: program.programName,
                      }))}
                      onChange={(value) => {
                        setForm({ ...form, programId: value, courseIds: [] });
                        setProgramError("");
                        setCourseError("");
                      }}
                    />
                    {programError && (
                      <small className="field-error">{programError}</small>
                    )}
                  </Field>
                </>
              )}
              {!editing && (
                <div className="discount-field-with-presets student-discount-grid">
                  <Field label="Discount (%)">
                    <input
                      className="discount-input"
                      type="number"
                      min="0"
                      max="100"
                      step="0.01"
                      value={form.discountPercentage}
                      onChange={(event) =>
                        setForm({
                          ...form,
                          discountPercentage: event.target.value,
                        })
                      }
                    />
                  </Field>
                  <div className="discount-preset-row">
                    <span>Previous batch</span>
                    {discountPresets.map((discount) => (
                      <button
                        type="button"
                        key={discount}
                        className={`discount-preset${Number(form.discountPercentage) === discount ? " selected" : ""}`}
                        onClick={() =>
                          setForm({
                            ...form,
                            discountPercentage: String(discount),
                          })
                        }
                      >
                        {discount}%
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
            {!editing && (
              <div
                className={`course-check-list${courseError ? " has-error" : ""}`}
              >
                <div className="course-select-heading">
                  <strong>
                    Select courses <span className="required-mark">*</span>
                  </strong>
                  <span>{form.courseIds.length} selected</span>
                </div>
                {form.programId && availableCourses.length > 0 && (
                  <div className="course-checkbox-grid">
                    {availableCourses.map((course) => {
                      const checked = form.courseIds.includes(course.courseId);
                      return (
                        <label
                          className={`course-checkbox-option${checked ? " selected" : ""}`}
                          key={course.courseId}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(event) => {
                              setForm((current) => ({
                                ...current,
                                courseIds: event.target.checked
                                  ? [...current.courseIds, course.courseId]
                                  : current.courseIds.filter(
                                      (id) => id !== course.courseId,
                                    ),
                              }));
                              setCourseError("");
                            }}
                          />
                          <span className="course-checkbox-mark" />
                          <span className="course-checkbox-copy">
                            <strong>{course.courseName}</strong>
                            <small>{money(course.fee)}</small>
                          </span>
                        </label>
                      );
                    })}
                  </div>
                )}
                {form.programId && !availableCourses.length && (
                  <span>No courses available for this program.</span>
                )}
                {courseError && (
                  <small className="field-error course-required-error">
                    {courseError}
                  </small>
                )}
              </div>
            )}
            <div className="module-form-actions">
              <button className="button button-primary" disabled={saving}>
                {saving
                  ? "Saving..."
                  : editing
                    ? "Update student"
                    : "Admit student"}
              </button>
              <button
                type="button"
                className="button button-light"
                onClick={() => setShow(false)}
              >
                Cancel
              </button>
            </div>
          </form>
        </section>
      )}

      <section className="surface module-table-card">
        <div className="surface-heading">
          <h2>Student list</h2>
          <label className="search-field">
            <input
              placeholder="Search students..."
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </label>
        </div>
        <div className="table-wrap">
          <table className="module-table">
            <thead>
              <tr>
                <th>SL</th>
                <th>Student</th>
                <th>Mobile</th>
                <th>Branch</th>
                <th>Program</th>
                <th>Payable</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {grid.pageRows.map((student, index) => (
                <tr key={student.studentId}>
                  <td>{(grid.page - 1) * grid.pageSize + index + 1}</td>
                  <td>{student.studentName}</td>
                  <td>{student.mobileNumber}</td>
                  <td>{student.branchName}</td>
                  <td>{student.programName}</td>
                  <td>{money(student.totalPayable)}</td>
                  <td className="module-actions">
                    <button
                      className="action-button action-view"
                      onClick={() => void view(student.studentId)}
                      title="View"
                    >
                      <Eye size={14} />
                      View
                    </button>
                    <button
                      className="action-button action-edit"
                      onClick={() => open(student)}
                      title="Edit"
                    >
                      <Pencil size={14} />
                      Edit
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <Pagination
            page={grid.page}
            pageSize={grid.pageSize}
            total={grid.total}
            onPageChange={grid.setPage}
            onPageSizeChange={grid.setPageSize}
          />
          {loading && <div className="loading-state">Loading students...</div>}
          {!loading && !filtered.length && (
            <div className="empty-row">
              {branchId === null
                ? "No students found."
                : "No students found in the selected branch."}
            </div>
          )}
        </div>
      </section>

      {detail && (
        <div className="module-modal-backdrop" onClick={() => setDetail(null)}>
          <section
            className="surface module-modal student-detail-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="student-detail-header">
              <div className="student-detail-heading">
                <div className="student-detail-avatar">
                  <GraduationCap size={23} />
                </div>
                <div>
                  <span>STUDENT PROFILE</span>
                  <h2>{detail.studentName}</h2>
                  <p>Student ID · {detail.studentId}</p>
                </div>
              </div>
              <button
                type="button"
                className="modal-close-button"
                onClick={() => setDetail(null)}
                aria-label="Close details"
              >
                <X size={18} />
              </button>
            </div>
            <div className="student-detail-info-grid">
              <div className="student-detail-info">
                <Phone size={16} />
                <div>
                  <span>Mobile number</span>
                  <strong>{detail.mobileNumber || "—"}</strong>
                </div>
              </div>
              <div className="student-detail-info">
                <Mail size={16} />
                <div>
                  <span>Email address</span>
                  <strong>{detail.email || "Not provided"}</strong>
                </div>
              </div>
              <div className="student-detail-info">
                <MapPin size={16} />
                <div>
                  <span>Address</span>
                  <strong>{detail.address || "Not provided"}</strong>
                </div>
              </div>
              <div className="student-detail-info">
                <BookOpen size={16} />
                <div>
                  <span>Academic placement</span>
                  <strong>
                    {detail.branchName || "—"} · {detail.programName || "—"}
                  </strong>
                </div>
              </div>
            </div>
            <div className="student-detail-metrics">
              <div>
                <span>Total payable</span>
                <strong>{money(detail.totalPayable || 0)}</strong>
              </div>
              <div>
                <span>Total paid</span>
                <strong>{money(totalPaid)}</strong>
              </div>
              <div>
                <span>Outstanding due</span>
                <strong className="student-detail-due">
                  {money(totalDue)}
                </strong>
              </div>
            </div>
            <div className="student-detail-course-heading">
              <div>
                <h3>Enrolled courses</h3>
                <span>
                  {detailCourses.length} course
                  {detailCourses.length === 1 ? "" : "s"}
                </span>
              </div>
              <Wallet size={18} />
            </div>
            <div className="table-wrap student-detail-table-wrap">
              <table className="module-table">
                <thead>
                  <tr>
                    <th>SL</th>
                    <th>Course</th>
                    <th>Payable</th>
                    <th>Paid</th>
                    <th>Due</th>
                  </tr>
                </thead>
                <tbody>
                  {detailCourses.map((course, index) => (
                    <tr key={course.studentCourseId}>
                      <td>{index + 1}</td>
                      <td>
                        <strong>{course.courseName}</strong>
                      </td>
                      <td>{money(course.payableAmount)}</td>
                      <td>{money(course.paidAmount)}</td>
                      <td className={course.dueAmount > 0 ? "due-value" : ""}>
                        {money(course.dueAmount)}
                      </td>
                    </tr>
                  ))}
                  {!detailCourses.length && (
                    <tr>
                      <td colSpan={5} className="empty-row">
                        No course details available.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <div className="student-detail-footer">
              <button
                type="button"
                className="button button-light"
                onClick={() => setDetail(null)}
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
