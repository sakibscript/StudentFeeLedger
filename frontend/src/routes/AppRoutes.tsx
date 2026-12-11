import {Navigate,Route,Routes} from "react-router-dom";
import AppLayout from "../layouts/AppLayout";
import DashboardPage from "../pages/Dashboard/DashboardPage";
import BranchesPage from "../pages/Branches/BranchesPage";
import StudentsPage from "../pages/Students/StudentsPage";
import ProgramsPage from "../pages/Programs/ProgramsPage";
import CoursesPage from "../pages/Courses/CoursesPage";
import PaymentsPage from "../pages/Payments/PaymentsPage";
import CollectionsPage from "../pages/Collections/CollectionsPage";
import ReportsPage from "../pages/Reports/ReportsPage";
export default function AppRoutes(){return <Routes><Route element={<AppLayout/>}>
<Route index element={<Navigate to="/dashboard" replace/>}/>
<Route path="dashboard" element={<DashboardPage/>}/>
<Route path="branches" element={<BranchesPage/>}/>
<Route path="students" element={<StudentsPage/>}/>
<Route path="programs" element={<ProgramsPage/>}/>
<Route path="courses" element={<CoursesPage/>}/>
<Route path="payments" element={<PaymentsPage/>}/>
<Route path="collections" element={<CollectionsPage/>}/>
<Route path="reports" element={<ReportsPage/>}/>
</Route></Routes>}
