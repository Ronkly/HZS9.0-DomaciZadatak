import { apiClient, authConfig } from "./client";

export const paymentApi = {
    createCheckoutSession: async (jwt: string): Promise<{ success: boolean; checkout_url: string }> => {
        const res = await apiClient.post("/payment/create-checkout-session", {}, authConfig(jwt));
        return res.data;
    },
    verifyCheckoutSession: async (session_id: string, jwt: string): Promise<{
        success: boolean;
        payment_status: string;
        basket_cleared: boolean;
    }> => {
        const res = await apiClient.post("/payment/verify-checkout-session", { session_id }, authConfig(jwt));
        return res.data;
    },
};
