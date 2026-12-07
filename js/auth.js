import { ApiError, getCurrentUser, signIn, signOut } from "./api.js";

export async function restoreSession() {
    try {
        return await getCurrentUser();
    } catch (error) {
        if (error instanceof ApiError && error.status === 401) return null;
        throw error;
    }
}

export function login(username, password) {
    return signIn(username, password);
}

export function logout() {
    return signOut();
}
