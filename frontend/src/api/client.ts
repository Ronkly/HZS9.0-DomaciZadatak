import axios from "axios";

const rawBaseUrl = (import.meta as { env?: Record<string, string | undefined> }).env?.VITE_API_BASE_URL;
export const API_BASE_URL = (rawBaseUrl && rawBaseUrl.trim() ? rawBaseUrl.trim() : "/api").replace(/\/+$/, "");

export const apiClient = axios.create({
    baseURL: API_BASE_URL,
    withCredentials: true,
});

export function authConfig(jwt: string) {
    return {
        headers: {
            Authorization: `Bearer ${jwt}`,
        },
    };
}

export function getApiErrorMessage(error: unknown, fallback = "Request failed"): string {
    if (axios.isAxiosError(error)) {
        const message = (error.response?.data as { error?: unknown } | undefined)?.error;
        if (typeof message === "string" && message.trim()) {
            return message;
        }
    }
    if (error instanceof Error && error.message) {
        return error.message;
    }
    return fallback;
}
