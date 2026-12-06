import API from "./api";

export async function getAdminOverview() {
  const response = await API.get("/admin/overview");
  return response.data.overview;
}

export async function getAdminUsers() {
  const response = await API.get("/admin/users");
  return response.data.users;
}
