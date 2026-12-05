import API from "./client";

export async function listProjectTasks(projectId) {
  const response = await API.get(`/projects/${projectId}/tasks/`);
  return response.data;
}

export async function getTask(taskId) {
  const response = await API.get(`/tasks/${taskId}`);
  return response.data;
}

export async function createTask(projectId, task) {
  const response = await API.post(`/projects/${projectId}/tasks/`, task);
  return response.data;
}

export async function replaceTask(taskId, task) {
  const response = await API.put(`/tasks/${taskId}`, task);
  return response.data;
}

export async function deleteTask(taskId) {
  await API.delete(`/tasks/${taskId}`);
}
