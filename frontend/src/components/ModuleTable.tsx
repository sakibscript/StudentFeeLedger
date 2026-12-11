import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import type { ReactNode } from "react";
import SearchableSelect from "./SearchableSelect";

export function PageTitle({
  title,
  action,
}: {
  title: string;
  action?: ReactNode;
}) {
  return (
    <section className="page-heading">
      <div>
        <h1>{title}</h1>
      </div>
      {action}
    </section>
  );
}
export function ModuleTable({
  title,
  search,
  onSearch,
  loading,
  error,
  children,
  action,
}: {
  title: string;
  search?: string;
  onSearch?: (v: string) => void;
  loading?: boolean;
  error?: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <>
      <PageTitle title={title} action={action} />
      {error && <div className="error-banner">{error}</div>}
      <section className="surface module-table-card">
        <div className="surface-heading">
          <h2>{title} list</h2>
          <div className="module-toolbar">
            {onSearch && (
              <label className="search-field">
                <Search size={16} />
                <input
                  value={search}
                  onChange={(e) => onSearch(e.target.value)}
                  placeholder="Search..."
                />
              </label>
            )}
          </div>
        </div>
        <div className="table-wrap">
          <table className="module-table">
            <thead>{children && null}</thead>
          </table>
        </div>
        {loading && <div className="loading-state">Loading...</div>}
      </section>
    </>
  );
}
export function Field({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <label className="module-field">
      <span>{label}</span>
      {children}
    </label>
  );
}
export const messageOf = (error: any): string => {
  const data = error?.response?.data;
  if (typeof data === "string" && data.trim()) return data;
  if (data?.message && typeof data.message === "string") return data.message;
  if (data?.detail && typeof data.detail === "string") return data.detail;
  if (
    data?.title &&
    typeof data.title === "string" &&
    data.title !== "One or more validation errors occurred."
  )
    return data.title;
  const errors = data?.errors;
  if (errors && typeof errors === "object") {
    const messages = Object.values(errors)
      .flatMap((value: any) => (Array.isArray(value) ? value : [value]))
      .filter((value: any) => typeof value === "string" && value.trim());
    if (messages.length) return messages.join(" ");
  }
  const status = error?.response?.status;
  if (status === 400)
    return "Please check the form and required fields, then try again.";
  if (status === 409)
    return "This record already exists or conflicts with another record.";
  const fallback = error?.message;
  if (
    typeof fallback === "string" &&
    fallback.trim() &&
    !/^request failed with status code \d+$/i.test(fallback)
  )
    return fallback;
  return "Something went wrong. Please try again.";
};
export const money = (v: number) =>
  new Intl.NumberFormat("en-BD", {
    style: "currency",
    currency: "BDT",
    maximumFractionDigits: 0,
  }).format(v || 0);

export function Pagination({
  page,
  pageSize,
  total,
  onPageChange,
  onPageSizeChange,
}: {
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (v: number) => void;
  onPageSizeChange: (v: number) => void;
}) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const start = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, total);
  return (
    <div className="grid-pagination">
      <span>
        Showing {start}–{end} of {total}
      </span>
      <label className="pagination-size-select">
        Rows{" "}
        <SearchableSelect
          placeholder="Select an option"
          value={String(pageSize)}
          options={[10, 25, 50, 100].map((n) => ({
            value: String(n),
            label: String(n),
          }))}
          onChange={(value) => {
            onPageSizeChange(Number(value));
            onPageChange(1);
          }}
        />
      </label>
      <button disabled={page <= 1} onClick={() => onPageChange(page - 1)}>
        Previous
      </button>
      <span>
        Page {page} of {pages}
      </span>
      <button disabled={page >= pages} onClick={() => onPageChange(page + 1)}>
        Next
      </button>
    </div>
  );
}

export function useGridPagination<T>(rows: T[], defaultPageSize = 25) {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(defaultPageSize);
  const pageRows = useMemo(
    () => rows.slice((page - 1) * pageSize, page * pageSize),
    [rows, page, pageSize],
  );
  return { pageRows, page, pageSize, setPage, setPageSize, total: rows.length };
}
