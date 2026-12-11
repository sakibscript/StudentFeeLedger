import { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, Search, X } from "lucide-react";
type Option = { value: string; label: string; meta?: string };
export default function SearchableSelect({
  value,
  placeholder,
  options,
  onChange,
  disabled = false,
}: {
  value: string;
  placeholder: string;
  options: Option[];
  onChange: (value: string) => void;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const root = useRef<HTMLDivElement>(null);
  const selected = options.find((o) => o.value === value);
  const filtered = useMemo(
    () =>
      options.filter((o) =>
        `${o.label} ${o.meta || ""}`
          .toLowerCase()
          .includes(query.toLowerCase()),
      ),
    [options, query],
  );
  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);
  return (
    <div className="searchable-select" ref={root}>
      <button
        type="button"
        className={`searchable-select-trigger ${open ? "is-open" : ""}`}
        disabled={disabled}
        onClick={() => {
          setOpen((v) => !v);
          setQuery("");
        }}
      >
        <span className={!selected ? "placeholder" : ""}>
          {selected?.label || placeholder}
        </span>
        <ChevronDown className="select-chevron" size={15} />
      </button>
      {open && (
        <div className="searchable-select-menu">
          <label className="searchable-select-search">
            <Search size={14} />
            <input
              autoFocus
              placeholder="Search..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            {query && (
              <button type="button" onClick={() => setQuery("")}>
                <X size={13} />
              </button>
            )}
          </label>
          <div className="searchable-select-options">
            {filtered.map((o) => (
              <button
                type="button"
                key={o.value}
                className={`searchable-select-option ${o.value === value ? "selected" : ""}`}
                onClick={() => {
                  onChange(o.value);
                  setOpen(false);
                }}
              >
                <span>{o.label}</span>
                {o.value === value && <Check size={14} />}
              </button>
            ))}
            {!filtered.length && (
              <div className="searchable-select-empty">No results found</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
