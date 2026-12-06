
import API from "./api";

// Get budgets for a month and year
export const getBudgets = async (month, year) => {
  const response = await API.get("/budgets", {
    params: { month, year }
  });

  return response.data.budgets;
};

// Add a budget
export const addBudget = async (budgetData) => {
  const response = await API.post("/budgets", budgetData);

  return response.data.budget;
};

// Update a budget
export const updateBudget = async (id, budgetData) => {
  const response = await API.put(`/budgets/${id}`, budgetData);

  return response.data.budget;
};

// Delete a budget
export const deleteBudget = async (id) => {
  const response = await API.delete(`/budgets/${id}`);

  return response.data;
};
