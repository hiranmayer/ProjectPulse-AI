import API from "./client";

export async function listProjects() {
  const response = await API.get("/projects/");
  return response.data;
}

export async function createProject(project) {
  const response = await API.post("/projects/", project);
  return response.data;
}

export async function updateProject(projectId, project) {
  const response = await API.patch(`/projects/${projectId}`, project);
  return response.data;
}

export async function deleteProject(projectId) {
  await API.delete(`/projects/${projectId}`);
}
