import API from "./client";

export async function getProjectAnalytics(projectId) {
  const response = await API.get(`/projects/${projectId}/analytics`);
  return response.data;
}
