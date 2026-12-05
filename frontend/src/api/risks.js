import API from "./client";

export async function listProjectRisks(projectId) {
  const response = await API.get(`/projects/${projectId}/risks/`);
  return response.data;
}

export async function createRisk(projectId, risk) {
  const response = await API.post(`/projects/${projectId}/risks/`, risk);
  return response.data;
}

export async function getRisk(riskId) {
  const response = await API.get(`/risks/${riskId}`);
  return response.data;
}

export async function updateRisk(riskId, risk) {
  const response = await API.put(`/risks/${riskId}`, risk);
  return response.data;
}

export async function patchRisk(riskId, changes) {
  const response = await API.patch(`/risks/${riskId}`, changes);
  return response.data;
}

export async function deleteRisk(riskId) {
  await API.delete(`/risks/${riskId}`);
}
