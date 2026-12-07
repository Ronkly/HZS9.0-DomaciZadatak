import axios from "axios";

const API_URL = "/api/user/";

export const userApi = {
    login: async (loginData: {email: string, password: string}): Promise<{success: boolean; jwt_token: string }> => {
        const res = await axios.post(API_URL + "login", loginData, {withCredentials: true});
        return res.data;
    },
    register: async (registerData: { first_name: string; last_name: string; email: string; password: string }): Promise<{success: boolean}> => {
        const res = await axios.post(API_URL + "register", registerData, {withCredentials: true});
        return res.data;
    },
    me: async (jwt: string): Promise<{first_name: string; last_name: string; email: string }> => {
        const res = await axios.get(API_URL + "me", {headers: {"Authorization": `Bearer ${jwt}`}, withCredentials: true});
        return res.data;
    },
    edit: async (editData: { first_name: string; last_name: string; email: string; password: string }, jwt: string): Promise<{success: boolean}> => {
        const res = await axios.put(API_URL + "edit", editData, {headers: {"Authorization": `Bearer ${jwt}`}, withCredentials: true});
        return res.data;
    },
    delete: async (jwt: string): Promise<{success: boolean}> => {
        const res = await axios.delete(API_URL + "delete", {headers: {"Authorization": `Bearer ${jwt}`}, withCredentials: true});
        return res.data;
    }
};