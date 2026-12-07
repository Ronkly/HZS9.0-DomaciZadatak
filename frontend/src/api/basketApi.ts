import axios from "axios";

const API_URL = "/api/basket/";

export const basketApi = {
    read: async (jwt: string): Promise<{
        items: {item_id: number; name: string; price: number; photo_path: string}[];
        item_count: number;
        total_price: number;
    }> => {
        const res = await axios.get(API_URL + "read", {headers: {"Authorization": `Bearer ${jwt}`}, withCredentials: true});
        return res.data;
    },
    add: async (item_id: number, jwt: string): Promise<{success: boolean}> => {
        const res = await axios.post(API_URL + "add", {item_id}, {headers: {"Authorization": `Bearer ${jwt}`}, withCredentials: true});
        return res.data;
    },
    remove: async (item_id: number, jwt: string): Promise<{success: boolean}> => {
        const res = await axios.delete(API_URL + "remove", {data: {item_id}, headers: {"Authorization": `Bearer ${jwt}`}, withCredentials: true});
        return res.data;
    }
};