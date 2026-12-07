import axios from "axios";

const API_URL = "/api/item/";

export const itemApi = {
    read: async (item_id: number): Promise<{name: string; price: number; photo_path: string}> => {
        const res = await axios.get(API_URL + "read", {params: {item_id}, withCredentials: true});
        return res.data;
    },
    list: async (): Promise<{item_id: number; name: string; price: number; photo_path: string}[]> => {
        const res = await axios.get(API_URL + "list", {withCredentials: true});
        return res.data.items;
    }
};