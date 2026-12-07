import { API_BASE_URL, apiClient } from "./client";

export interface Item {
    item_id: number;
    name: string;
    price: number;
    photo_path: string;
}

export const itemApi = {
    read: async (item_id: number): Promise<{ name: string; price: number; photo_path: string }> => {
        const items = await itemApi.list();
        const item = items.find((entry) => entry.item_id === item_id);
        if (!item) {
            throw new Error("Item not found");
        }
        return {
            name: item.name,
            price: item.price,
            photo_path: item.photo_path,
        };
    },
    list: async (): Promise<Item[]> => {
        const res = await apiClient.get("/item/list");
        return res.data.items;
    },
    getPhotoUrl: (photoPath: string): string => {
        if (!photoPath) return "";
        if (photoPath.startsWith("http://") || photoPath.startsWith("https://")) {
            return photoPath;
        }
        if (photoPath.startsWith("/api/")) {
            return `${API_BASE_URL}${photoPath.slice(4)}`;
        }
        if (photoPath.startsWith("/")) {
            return photoPath;
        }
        return `${API_BASE_URL}/static/uploads/${encodeURIComponent(photoPath)}`;
    },
};
