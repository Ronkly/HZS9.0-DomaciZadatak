import { apiClient, authConfig } from "./client";

export const paymentApi = {
    createCheckoutSession: async (success_url: string, cancel_url: string, jwt: string): Promise<{ success: boolean; checkout_url: string }> => {
        const res = await apiClient.post("/payment/create-checkout-session", { success_url, cancel_url }, authConfig(jwt));
        return res.data;
    },
};
