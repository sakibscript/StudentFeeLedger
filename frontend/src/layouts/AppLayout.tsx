import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import {
  Bell, BookOpen, Check, ChevronDown, ChevronLeft, ChevronRight, CircleHelp,
  ClipboardList, CreditCard, GitBranch, GraduationCap, LayoutDashboard,
  Menu, Search, Settings, Users, Wallet, X,
} from "lucide-react";
import { getBranches, type Branch } from "../pages/Branches/branchService";
import "../App.css";

export interface LayoutContext {
  branchId: number | null;
  branches: Branch[];
}

const navigation = [
  { label: "Dashboard", path: "/dashboard", icon: LayoutDashboard, group: "OVERVIEW" },
  { label: "Branches", path: "/branches", icon: GitBranch, group: "ACADEMIC" },
  { label: "Programs", path: "/programs", icon: BookOpen, group: "ACADEMIC" },
  { label: "Courses", path: "/courses", icon: GraduationCap, group: "ACADEMIC" },
  { label: "Students", path: "/students", icon: Users, group: "ACADEMIC" },
  { label: "Payments", path: "/payments", icon: CreditCard, group: "FINANCE" },
  { label: "Collections", path: "/collections", icon: Wallet, group: "FINANCE" },
  { label: "Reports", path: "/reports", icon: ClipboardList, group: "FINANCE" },
];
const groups = ["OVERVIEW", "ACADEMIC", "FINANCE"];

export default function AppLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [branchId, setBranchId] = useState<number | null>(null);
  const [branchMenuOpen, setBranchMenuOpen] = useState(false);
  const location = useLocation();
  const active = navigation.find((item) => item.path === location.pathname)?.label ?? "Dashboard";

  useEffect(() => {
    getBranches().then(setBranches).catch(() => setBranches([]));
  // Load branch options; selection intentionally remains empty until user chooses one.
  }, []);

  return (
    <div className={`app-shell ${collapsed ? "is-collapsed" : ""}`}>
      {mobileOpen && <button className="mobile-backdrop" onClick={() => setMobileOpen(false)} aria-label="Close navigation" />}
      <aside className={`sidebar ${mobileOpen ? "mobile-open" : ""}`}>
        <div className="brand-row">
          <div className="brand-mark"><img src="/campusflow-mark.svg" alt="CampusFlow logo" /></div>
          {!collapsed && <div className="brand-copy"><strong>CampusFlow</strong><span>CAMPUS MANAGEMENT</span></div>}
          <button className="icon-button mobile-close" onClick={() => setMobileOpen(false)} aria-label="Close sidebar"><X size={18} /></button>
        </div>
        <div className={`branch-select-wrap${branchMenuOpen ? " is-open" : ""}`}>
          <span className="branch-symbol"><GitBranch size={15} /></span>
          {!collapsed && <>
            <button type="button" className="branch-select-trigger" onClick={() => setBranchMenuOpen((open) => !open)} aria-expanded={branchMenuOpen} aria-label="Choose active branch">
              <span><small>ACTIVE BRANCH</small><strong>{branches.find((branch) => branch.branchId === branchId)?.branchName || "Select a branch"}</strong></span>
              <ChevronDown size={15} />
            </button>
            {branchMenuOpen && <>
              <button type="button" className="branch-menu-dismiss" aria-label="Close branch selector" onClick={() => setBranchMenuOpen(false)} />
              <div className="branch-select-menu">
                <div className="branch-menu-heading">Choose workspace branch</div>
                {branches.map((branch) => <button type="button" key={branch.branchId} className={`branch-option${branchId === branch.branchId ? " selected" : ""}`} onClick={() => { setBranchId(branch.branchId); setBranchMenuOpen(false); }}><span>{branch.branchName}</span>{branchId === branch.branchId && <Check size={15} />}</button>)}
                {!branches.length && <div className="branch-menu-empty">No branches available</div>}
              </div>
            </>}
          </>}
        </div>
        <nav className="side-navigation">
          {groups.map((group) => <div className="nav-group" key={group}>
            {!collapsed && <div className="nav-group-title">{group}</div>}
            {navigation.filter((item) => item.group === group).map(({ label, path, icon: Icon }) => <NavLink
              key={path} to={path} title={collapsed ? label : undefined}
              className={({ isActive }) => `nav-link ${isActive ? "selected" : ""}`}
              onClick={() => setMobileOpen(false)}
            ><Icon size={18} strokeWidth={1.75} />{!collapsed && <span>{label}</span>}</NavLink>)}
          </div>)}
        </nav>
        <div className="sidebar-footer">
          <button className="nav-link"><Settings size={18} strokeWidth={1.75} />{!collapsed && <span>Settings</span>}</button>
          <button className="nav-link"><CircleHelp size={18} strokeWidth={1.75} />{!collapsed && <span>Help &amp; support</span>}</button>
          <button className="collapse-control" onClick={() => setCollapsed((v) => !v)}>{collapsed ? <ChevronRight size={17} /> : <ChevronLeft size={17} />}{!collapsed && <span>Collapse sidebar</span>}</button>
        </div>
      </aside>
      <main className="main-area">
        <header className="topbar">
          <div className="topbar-start">
            <button className="icon-button mobile-menu" onClick={() => setMobileOpen(true)} aria-label="Open navigation"><Menu size={20} /></button>
            <div className="breadcrumb"><span>Workspace</span><ChevronRight size={14} /><strong>{active}</strong></div>
          </div>
          <div className="topbar-end">
            <label className="search-field"><Search size={17} /><input placeholder="Search..." aria-label="Search" /></label>
            <button className="icon-button" aria-label="Notifications"><Bell size={19} /></button>
            <div className="user-profile"><div className="user-avatar">SA</div><strong>Administrator</strong><ChevronDown size={15} /></div>
          </div>
        </header>
        <div className="page-content"><Outlet context={{ branchId, branches } satisfies LayoutContext} /><footer className="page-footer">CampusFlow · Campus Management</footer></div>
      </main>
    </div>
  );
}
