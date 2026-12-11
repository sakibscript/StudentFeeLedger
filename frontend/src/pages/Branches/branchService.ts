import api from "../../api/axios";

export interface Branch {
  branchId: number;
  branchName: string;
  branchCode: string;
  isActive: boolean;
}

export interface BranchRequest {
  branchName: string;
  branchCode: string;
  isActive: boolean;
}

export async function getBranches(): Promise<Branch[]> {
  const response = await api.get<Branch[]>("/branches");
  return Array.isArray(response.data) ? response.data : [];
}

export async function getBranchById(id: number): Promise<Branch> {
  const response = await api.get<Branch>(`/branches/${id}`);
  return response.data;
}

export async function createBranch(payload: BranchRequest): Promise<void> {
  await api.post("/branches", payload);
}

export async function updateBranch(id: number, payload: BranchRequest): Promise<void> {
  await api.put(`/branches/${id}`, payload);
}
