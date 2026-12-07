import axios from "axios";

const API_URL = "/api/admin";

export const adminApi = {
    itemCreate: async (itemData: {name: string; price: number; photo_path: string}, jwt: string): Promise<{success: boolean}> => {
        const res = await axios.post(API_URL + "/item/create", itemData, {headers: {"Authorization": `Bearer ${jwt}`}, withCredentials: true});
        return res.data;
    },
    itemUpdate: async (itemData: {item_id: number; name: string; price: number; photo_path: string}, jwt: string): Promise<{success: boolean}> => {
        const res = await axios.put(API_URL + "/item/update", itemData, {headers: {"Authorization": `Bearer ${jwt}`}, withCredentials: true});
        return res.data;
    },
    itemDelete: async (item_id: number, jwt: string): Promise<{success: boolean}> => {
        const res = await axios.delete(API_URL + "/item/delete", {data: {item_id}, headers: {"Authorization": `Bearer ${jwt}`}, withCredentials: true});
        return res.data;
    }
};