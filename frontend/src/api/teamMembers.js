import API from "./client";

export async function listProjectTeamMembers(projectId) {
  const response = await API.get(`/projects/${projectId}/team-members/`);
  return response.data;
}

export async function getTeamMember(memberId) {
  const response = await API.get(`/team-members/${memberId}`);
  return response.data;
}

export async function createTeamMember(projectId, member) {
  const response = await API.post(`/projects/${projectId}/team-members/`, member);
  return response.data;
}

export async function replaceTeamMember(memberId, member) {
  const response = await API.put(`/team-members/${memberId}`, member);
  return response.data;
}

export async function deleteTeamMember(memberId) {
  await API.delete(`/team-members/${memberId}`);
}
