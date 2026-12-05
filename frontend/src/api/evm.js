import API from "./client";

export async function getProjectEVM(projectId) {
  const response = await API.get(`/projects/${projectId}/evm`);
  return response.data;
}
