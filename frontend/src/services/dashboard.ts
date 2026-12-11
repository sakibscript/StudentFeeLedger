import api from "../api/axios";

export type AnyRecord = Record<string, any>;
export interface DashboardData {
  students: AnyRecord[];
  branches: AnyRecord[];
  dueStudents: AnyRecord[];
  collections: AnyRecord[];
  payments: AnyRecord[];
  dailyCollection: AnyRecord | null;
}

const getValue = (obj: AnyRecord | null | undefined, keys: string[]) => {
  if (!obj || typeof obj !== "object") return undefined;
  const normalized = Object.keys(obj).reduce<Record<string, string>>((acc, key) => {
    acc[key.toLowerCase()] = key;
    return acc;
  }, {});
  for (const key of keys) {
    const actual = normalized[key.toLowerCase()];
    if (actual && obj[actual] !== null && obj[actual] !== undefined) return obj[actual];
  }
  return undefined;
};

const getArray = (data: any, preferredKeys: string[] = []) : AnyRecord[] => {
  if (Array.isArray(data)) return data;
  if (!data || typeof data !== "object") return [];
  const keys = [...preferredKeys, "items", "records", "result", "data"];
  for (const key of keys) {
    const value = getValue(data, [key]);
    if (Array.isArray(value)) return value;
  }
  return [];
};

const dateKeyInDhaka = (value: unknown) => {
  if (!value) return "";
  const raw = String(value);
  // Date-only API values must remain date-only; converting them through Date can shift a day.
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw;
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return raw.slice(0, 10);
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Dhaka", year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(parsed);
  const part = (type: string) => parts.find((item) => item.type === type)?.value ?? "";
  return `${part("year")}-${part("month")}-${part("day")}`;
};

const asNumber = (value: unknown) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

export const getId = (item: AnyRecord) => getValue(item, ["studentId", "branchId", "id"]);
export const getStudentName = (item: AnyRecord) => getValue(item, ["studentName", "name", "fullName"]) || "Unnamed student";
export const getAmount = (item: AnyRecord) => asNumber(getValue(item, ["amount", "paidAmount", "paymentAmount", "totalAmount", "collectionAmount", "dueBalance", "totalDue", "dueAmount"]));
export const getDueAmount = (item: AnyRecord) => asNumber(getValue(item, ["totalDue", "dueBalance", "dueAmount", "remainingDue"]));
export const getPaymentDate = (item: AnyRecord) => getValue(item, ["receivedAt", "paymentDate", "paidAt", "createdAt", "date"]) || "";
export const formatMoney = (amount: number) => new Intl.NumberFormat("en-BD", { style: "currency", currency: "BDT", maximumFractionDigits: 0 }).format(amount);
export const formatDate = (date: string) => {
  if (!date) return "—";
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return String(date);
  return parsed.toLocaleDateString("en-GB", { timeZone: "Asia/Dhaka", day: "2-digit", month: "short", year: "numeric" });
};

interface BranchReportResult {
  students: AnyRecord[];
  dueStudents: AnyRecord[];
  payments: AnyRecord[];
  collections: AnyRecord[];
  grossCollection: number;
  reversedCollection: number;
  netCollection: number;
}

async function getBranchDashboardData(branchId: number, date: string): Promise<BranchReportResult> {
  // This endpoint returns each student's payable, paid, due and complete payment history.
  const [dueResponse, collectionResponse] = await Promise.all([
    api.get(`/branches/${branchId}/students/due`, { params: { onlyDue: false } }),
    api.get(`/branches/${branchId}/collections`, { params: { date } }),
  ]);

  const report = dueResponse.data as AnyRecord;
  const collectionReport = collectionResponse.data as AnyRecord;
  const branchName = String(getValue(report, ["branchName"]) ?? "");
  const reportBranchId = asNumber(getValue(report, ["branchId"]) ?? branchId);
  const students = getArray(report, ["students"]).map((student) => ({
    ...student,
    branchId: reportBranchId,
    branchName: branchName || student.branchName,
  }));
  const dueStudents = students.filter((student) => getDueAmount(student) > 0);
  const payments = students.flatMap((student) => getArray(student, ["payments"]).map((payment) => ({
    ...payment,
    studentName: getStudentName(student),
    branchId: reportBranchId,
    branchName,
  })));
  const collections = getArray(collectionReport, ["payments", "collections"]).map((item) => ({
    ...item,
    branchId: reportBranchId,
    branchName: String(getValue(collectionReport, ["branchName"]) ?? branchName),
  }));
  const grossCollection = asNumber(getValue(collectionReport, ["totalCollection"]));
  const reversedCollection = asNumber(getValue(collectionReport, ["totalReversed"]));
  const netFromApi = getValue(collectionReport, ["netCollection"]);

  return {
    students,
    dueStudents,
    payments,
    collections,
    grossCollection,
    reversedCollection,
    netCollection: netFromApi === undefined ? grossCollection - reversedCollection : asNumber(netFromApi),
  };
}

export async function getDashboardData(branchId: number | null, selectedDate: string): Promise<DashboardData> {
  const branchesResponse = await api.get("/branches");
  const branches = getArray(branchesResponse.data, ["branches"]);
  const branchIds = branchId !== null
    ? [branchId]
    : branches.map((branch) => asNumber(getValue(branch, ["branchId", "id"]))).filter((id) => id > 0);

  if (branchIds.length === 0) {
    return { students: [], branches, dueStudents: [], collections: [], payments: [], dailyCollection: { totalCollection: 0, totalReversed: 0, netCollection: 0 } };
  }

  // Aggregate branch-scoped API reports instead of filtering /students by BranchId:
  // StudentListDTO exposes BranchName, not BranchId, so client-side ID filtering is unreliable.
  const results = await Promise.all(branchIds.map((id) => getBranchDashboardData(id, selectedDate)));
  const students = results.flatMap((result) => result.students);
  const dueStudents = results.flatMap((result) => result.dueStudents)
    .sort((a, b) => getDueAmount(b) - getDueAmount(a));
  const collections = results.flatMap((result) => result.collections)
    .sort((a, b) => new Date(getPaymentDate(b)).getTime() - new Date(getPaymentDate(a)).getTime());
  const payments = results.flatMap((result) => result.payments)
    .filter((payment) => dateKeyInDhaka(getPaymentDate(payment)) === selectedDate)
    .sort((a, b) => new Date(getPaymentDate(b)).getTime() - new Date(getPaymentDate(a)).getTime())
    .slice(0, 6);
  const grossCollection = results.reduce((sum, result) => sum + result.grossCollection, 0);
  const reversedCollection = results.reduce((sum, result) => sum + result.reversedCollection, 0);
  const netCollection = results.reduce((sum, result) => sum + result.netCollection, 0);

  return {
    students,
    branches,
    dueStudents,
    collections,
    payments,
    dailyCollection: { totalCollection: grossCollection, totalReversed: reversedCollection, netCollection },
  };
}
