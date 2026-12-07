import { apiClient, authConfig } from "./client";

export const userApi = {
    login: async (loginData: { email: string; password: string }): Promise<{ success: boolean; jwt_token: string }> => {
        const res = await apiClient.post("/user/login", {
            ...loginData,
            email: loginData.email.trim(),
        });
        return res.data;
    },
    register: async (registerData: { first_name: string; last_name: string; email: string; password: string }): Promise<{ success: boolean }> => {
        const res = await apiClient.post("/user/register", {
            ...registerData,
            first_name: registerData.first_name.trim(),
            last_name: registerData.last_name.trim(),
            email: registerData.email.trim(),
        });
        return res.data;
    },
    me: async (jwt: string): Promise<{ first_name: string; last_name: string; email: string; admin: boolean }> => {
        const res = await apiClient.get("/user/me", authConfig(jwt));
        return res.data;
    },
    changePassword: async (passwordData: { old_password: string; new_password: string }, jwt: string): Promise<{ success: boolean }> => {
        const res = await apiClient.put("/user/passedit", passwordData, authConfig(jwt));
        return res.data;
    },
    edit: async (editData: { first_name: string; last_name: string; email: string; password?: string }, jwt: string): Promise<{ success: boolean }> => {
        const res = await apiClient.put("/user/edit", {
            ...editData,
            first_name: editData.first_name.trim(),
            last_name: editData.last_name.trim(),
            email: editData.email.trim(),
            password: editData.password ?? "",
        }, authConfig(jwt));
        return res.data;
    },
    delete: async (jwt: string): Promise<{ success: boolean }> => {
        const res = await apiClient.delete("/user/delete", authConfig(jwt));
        return res.data;
    },
};
