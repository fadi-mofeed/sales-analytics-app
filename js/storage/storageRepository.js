
import { STORAGE_KEYS, DEFAULT_DATA } from '../config/constants.js';

export const StorageRepository = {
    get(key, defaultValue = []) {
        try {
            const raw = localStorage.getItem(key);
            return raw ? JSON.parse(raw) : defaultValue;
        } catch (error) {
            console.error(`Error reading ${key}:`, error);
            return defaultValue;
        }
    },

    set(key, value) {
        localStorage.setItem(key, JSON.stringify(value));
    },

    // --- Managers ---
    getManagers() {
        return this.get(STORAGE_KEYS.MANAGERS, []);
    },
    
    saveManagers(managers) {
        this.set(STORAGE_KEYS.MANAGERS, managers);
    },

    // --- Regions ---
    getRegions() {
        return this.get(STORAGE_KEYS.REGIONS, []);
    },

    saveRegions(regions, invalidateSystem = false) {
        this.set(STORAGE_KEYS.REGIONS, regions);
        if (invalidateSystem) {
            this.setSystemValid(false);
        }
    },

    // --- Sales ---
    getSales() {
        return this.get(STORAGE_KEYS.SALES, []);
    },

    saveSales(sales, invalidateSystem = false) {
        this.set(STORAGE_KEYS.SALES, sales);
        if (invalidateSystem) {
            this.setSystemValid(false);
        }
    },

    // --- حالة النظام العامة (O(1) Check للوحة التحكم) ---
    isSystemValid() {
        return this.get(STORAGE_KEYS.IS_SYSTEM_VALID, false) === true;
    },
    setSystemValid(status) {
        this.set(STORAGE_KEYS.IS_SYSTEM_VALID, Boolean(status));
    },

    // --- سجل الإشعارات المرسلة للمدراء ---
    getEmailLog() {
        return this.get(STORAGE_KEYS.EMAIL_LOG, {});
    },
    logEmailSent(managerId) {
        const logs = this.getEmailLog();
        logs[managerId] = new Date().toLocaleString('ar-SA');
        this.set(STORAGE_KEYS.EMAIL_LOG, logs);
    },

    // --- التهيئة وإعادة التعيين ---
    initDefaultDataIfEmpty() {
        const hasManagers = localStorage.getItem(STORAGE_KEYS.MANAGERS);
        const hasRegions = localStorage.getItem(STORAGE_KEYS.REGIONS);
        const hasSales = localStorage.getItem(STORAGE_KEYS.SALES);

        if (!hasManagers && !hasRegions && !hasSales) {
            this.restoreDefaults();
        }
    },

    restoreDefaults() {
        this.saveManagers(DEFAULT_DATA.managers);
        this.saveRegions(DEFAULT_DATA.regions, false);
        this.saveSales(DEFAULT_DATA.sales, true);
        this.set(STORAGE_KEYS.EMAIL_LOG, {});
    },

    clearSales() {
        this.saveSales([], true);
    },
    clearRegions() {
        this.saveRegions([], true);
        const sales = this.getSales().map(s => ({ ...s, isValid: false }));
        this.saveSales(sales, true);
    },
    clearManagers() {
        this.saveManagers([]);
    },
    clearAll() {
        this.saveManagers([]);
        this.saveRegions([], true);
        this.saveSales([], true);
        this.set(STORAGE_KEYS.EMAIL_LOG, {});
    }
};