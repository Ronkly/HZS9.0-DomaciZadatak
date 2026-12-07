import axios from "axios";

const API_URL = "/api/payment/";

export const paymentApi = {
    createCheckoutSession: async (success_url: string, cancel_url: string, jwt: string): Promise<{success: boolean; checkout_url: string}> => {
        const res = await axios.post(API_URL + "create-checkout-session", {success_url, cancel_url}, {headers: {"Authorization": `Bearer ${jwt}`}, withCredentials: true});
        return res.data;
    }
};