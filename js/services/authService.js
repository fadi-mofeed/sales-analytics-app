
import { AUTH_CONFIG, STORAGE_KEYS } from '../config/constants.js';

export const AuthService = {
    async hashText(text) {
        const encoder = new TextEncoder();
        const data = encoder.encode(text.trim());
        const hashBuffer = await crypto.subtle.digest('SHA-256', data);
        const hashArray = Array.from(new Uint8Array(hashBuffer));
        return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
    },

    async login(username, password) {
        const userHash = await this.hashText(username);
        const passHash = await this.hashText(password);

        if (userHash === AUTH_CONFIG.USERNAME_HASH && passHash === AUTH_CONFIG.PASSWORD_HASH) {
            sessionStorage.setItem(STORAGE_KEYS.AUTH_SESSION, 'true');
            return true;
        }
        return false;
    },

    isAuthenticated() {
        return sessionStorage.getItem(STORAGE_KEYS.AUTH_SESSION) === 'true';
    },

    logout() {
        sessionStorage.removeItem(STORAGE_KEYS.AUTH_SESSION);
    }
};