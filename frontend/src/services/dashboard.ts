import api from "../api/axios";
export type AnyRecord = Record<string, any>;
export interface DashboardData { students: AnyRecord[]; branches: AnyRecord[]; dueStudents: AnyRecord[]; collections: AnyRecord[]; payments: AnyRecord[]; dailyCollection: AnyRecord | null; }
const getValue = (obj: AnyRecord, keys: string[]) => {
  if (!obj || typeof obj !== "object") return undefined;
  const normalized = Object.keys(obj).reduce<Record<string, string>>((acc, key) => { acc[key.toLowerCase()] = key; return acc; }, {});
  for (const key of keys) { const actual = normalized[key.toLowerCase()]; if (actual && obj[actual] !== null && obj[actual] !== undefined) return obj[actual]; }
  return undefined;
};
const getArray = (data: any): AnyRecord[] => {
  if (Array.isArray(data)) return data;
  if (data && typeof data === "object") for (const key of ["data", "items", "result", "students", "records", "payments"]) if (Array.isArray(data[key])) return data[key];
  return [];
};
export const getId = (item: AnyRecord) => getValue(item, ["studentId", "branchId", "id"]);
export const getStudentName = (item: AnyRecord) => getValue(item, ["studentName", "name", "fullName"]) || "Unnamed student";
export const getAmount = (item: AnyRecord) => Number(getValue(item, ["amount", "paidAmount", "paymentAmount", "totalAmount", "collectionAmount", "dueBalance", "totalDue", "dueAmount"]) || 0);
export const getDueAmount = (item: AnyRecord) => Number(getValue(item, ["dueBalance", "dueAmount", "totalDue", "remainingDue"]) || 0);
export const getPaymentDate = (item: AnyRecord) => getValue(item, ["paymentDate", "paidAt", "createdAt", "date"]) || "";
export const formatMoney = (amount: number) => new Intl.NumberFormat("en-BD", { style: "currency", currency: "BDT", maximumFractionDigits: 0 }).format(amount);
export const formatDate = (date: string) => { if (!date) return "—"; const parsed = new Date(date); if (Number.isNaN(parsed.getTime())) return String(date); return parsed.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }); };
export async function getDashboardData(branchId: number | null): Promise<DashboardData> {
  const [studentsRes, branchesRes] = await Promise.all([api.get("/students"), api.get("/branches")]);
  const students = getArray(studentsRes.data); const branches = getArray(branchesRes.data);
  if (!branchId) return { students, branches, dueStudents: [], collections: [], payments: [], dailyCollection: null };
  const today = new Date().toISOString().slice(0, 10);
  const [dueRes, collectionRes] = await Promise.allSettled([api.get(`/branches/${branchId}/students/due`, { params: { onlyDue: true } }), api.get(`/branches/${branchId}/collections`, { params: { date: today } })]);
  const dueStudents = dueRes.status === "fulfilled" ? getArray(dueRes.value.data) : [];
  const collectionData = collectionRes.status === "fulfilled" ? collectionRes.value.data : null;
  const collections = getArray(collectionData);
  const branchStudents = students.filter((s) => { const id = getValue(s, ["branchId"]); return !id || Number(id) === branchId; });
  const paymentResults = await Promise.allSettled(branchStudents.slice(0, 8).map((s) => api.get(`/students/${getId(s)}/payments`)));
  const payments = paymentResults.filter((r): r is PromiseFulfilledResult<any> => r.status === "fulfilled").flatMap((r) => getArray(r.value.data)).sort((a, b) => new Date(getPaymentDate(b)).getTime() - new Date(getPaymentDate(a)).getTime()).slice(0, 6);
  return { students: branchStudents, branches, dueStudents, collections, payments, dailyCollection: collectionData };
}
