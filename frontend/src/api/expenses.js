import API from "./client";

export async function listProjectExpenses(projectId) {
  const response = await API.get(`/projects/${projectId}/expenses/`);
  return response.data;
}

export async function getExpense(expenseId) {
  const response = await API.get(`/expenses/${expenseId}`);
  return response.data;
}

export async function createExpense(projectId, expense) {
  const response = await API.post(`/projects/${projectId}/expenses/`, expense);
  return response.data;
}

export async function replaceExpense(expenseId, expense) {
  const response = await API.put(`/expenses/${expenseId}`, expense);
  return response.data;
}

export async function deleteExpense(expenseId) {
  await API.delete(`/expenses/${expenseId}`);
}
