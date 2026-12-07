import { apiClient, authConfig } from "./client";
import type { Item } from "./itemApi";

export const basketApi = {
    read: async (jwt: string): Promise<{
        items: Item[];
        item_count: number;
        total_price: number;
    }> => {
        const res = await apiClient.get("/basket/read", authConfig(jwt));
        return res.data;
    },
    add: async (item_id: number, jwt: string): Promise<{ success: boolean }> => {
        const res = await apiClient.post("/basket/add", { item_id }, authConfig(jwt));
        return res.data;
    },
    remove: async (item_id: number, jwt: string): Promise<{ success: boolean }> => {
        const res = await apiClient.delete("/basket/remove", { ...authConfig(jwt), data: { item_id } });
        return res.data;
    },
    clear: async (jwt: string): Promise<{ success: boolean }> => {
        const { items } = await basketApi.read(jwt);
        for (const item of items) {
            await basketApi.remove(item.item_id, jwt);
        }
        return { success: true };
    },
};
