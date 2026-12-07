import { apiClient, authConfig } from "./client";

export const adminApi = {
    itemCreate: async (itemData: { name: string; price: number; photo_path: string }, jwt: string): Promise<{ success: boolean }> => {
        const res = await apiClient.post("/admin/item/create", itemData, authConfig(jwt));
        return res.data;
    },
    itemUpdate: async (itemData: { item_id: number; name: string; price: number; photo_path: string }, jwt: string): Promise<{ success: boolean }> => {
        const res = await apiClient.put("/admin/item/update", itemData, authConfig(jwt));
        return res.data;
    },
    itemDelete: async (item_id: number, jwt: string): Promise<{ success: boolean }> => {
        const res = await apiClient.delete("/admin/item/delete", { ...authConfig(jwt), data: { item_id } });
        return res.data;
    },
    upload: async (file: File, jwt: string): Promise<{ success: boolean; filename: string }> => {
        const formData = new FormData();
        formData.append("file", file);
        const res = await apiClient.post("/admin/upload", formData, authConfig(jwt));
        return res.data;
    },
};
