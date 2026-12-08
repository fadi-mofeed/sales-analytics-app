// js/app.js
import { AuthService } from './services/authService.js';
import { StorageRepository } from './storage/storageRepository.js';
import { ManagersUI } from './ui/managersUI.js';
import { RegionsUI } from './ui/regionsUI.js';
import { SalesUI } from './ui/salesUI.js';
import { ValidationUI } from './ui/validationUI.js';
import { DashboardUI } from './ui/dashboardUI.js';

const App = {
    currentTab: 'dashboard',

    init() {
        StorageRepository.initDefaultDataIfEmpty();
        this.bindAuthEvents();
        this.bindNavigationEvents();
        this.bindSettingsEvents();
        this.initModules();
        this.checkAuthState();
    },

initModules() {
        const refreshAll = () => {
            this.updateSystemStatusBadge();
            if (this.currentTab === 'validation' && ValidationUI.hasActiveReport) {
                ValidationUI.runCheck();
            } else {
                this.renderActiveTab();
            }
        };

        ManagersUI.init(refreshAll);
        RegionsUI.init(refreshAll);
        SalesUI.init(refreshAll);
        DashboardUI.init({
            onGoToValidation: () => this.switchTab('validation'),
            onGoToSales: () => this.switchTab('sales')
        });
        ValidationUI.init({
            onDataChanged: () => this.updateSystemStatusBadge(),
            onQuickAddRegion: (regionName) => RegionsUI.openModal(null, regionName),
            onQuickEditSale: (saleId) => SalesUI.openModal(saleId),
            onGoDashboard: () => this.switchTab('dashboard')
        });
    },

    bindAuthEvents() {
        document.getElementById('login-form').addEventListener('submit', async (e) => {
            e.preventDefault();
            const user = document.getElementById('login-username').value;
            const pass = document.getElementById('login-password').value;
            const errBox = document.getElementById('login-error');

            const ok = await AuthService.login(user, pass);
            if (ok) {
                errBox.classList.add('d-none');
                this.checkAuthState();
            } else {
                errBox.textContent = 'اسم المستخدم أو كلمة المرور غير صحيحة.';
                errBox.classList.remove('d-none');
            }
        });

        document.getElementById('btn-logout').addEventListener('click', () => {
            AuthService.logout();
            this.checkAuthState();
        });
    },

    checkAuthState() {
        const isAuth = AuthService.isAuthenticated();
        document.getElementById('login-screen').classList.toggle('d-none', isAuth);
        document.getElementById('app-container').classList.toggle('d-none', !isAuth);

        if (isAuth) {
            this.updateSystemStatusBadge();
            this.switchTab('dashboard');
        }
    },

    bindNavigationEvents() {
        document.querySelectorAll('#main-tabs button[data-tab]').forEach(btn => {
            btn.addEventListener('click', () => this.switchTab(btn.dataset.tab));
        });
    },

    switchTab(tabName) {
        this.currentTab = tabName;
        document.querySelectorAll('#main-tabs button[data-tab]').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.tab === tabName);
        });
        document.querySelectorAll('.tab-section').forEach(sec => {
            sec.classList.toggle('d-none', sec.id !== `tab-${tabName}`);
        });
        this.renderActiveTab();
    },

    renderActiveTab() {
        if (this.currentTab === 'dashboard') DashboardUI.render();
        if (this.currentTab === 'validation') ValidationUI.render();
        if (this.currentTab === 'sales') SalesUI.render();
        if (this.currentTab === 'regions') RegionsUI.render();
        if (this.currentTab === 'managers') ManagersUI.render();
    },

    updateSystemStatusBadge() {
        const badge = document.getElementById('system-status-badge');
        const hasSales = StorageRepository.getSales().length > 0;

        if (!hasSales) {
            badge.className = 'badge bg-secondary';
            badge.textContent = 'لا توجد بيانات';
        } else if (StorageRepository.isSystemValid()) {
            badge.className = 'badge bg-success';
            badge.textContent = 'البيانات معتمدة';
        } else {
            badge.className = 'badge bg-warning text-dark';
            badge.textContent = 'بانتظار التحقق';
        }
    },
    
    bindSettingsEvents() {
        document.getElementById('btn-restore-defaults').addEventListener('click', () => {
            if (!confirm('سيتم استعادة البيانات الافتراضية واستبدال الحالية. هل تريد المتابعة؟')) return;
            StorageRepository.restoreDefaults();
            this.updateSystemStatusBadge();
            alert('تمت استعادة البيانات الافتراضية بنجاح.');
            this.switchTab('validation');
        });

        document.getElementById('btn-clear-sales').addEventListener('click', () => {
            if (!confirm('هل تريد مسح جميع بيانات المبيعات؟')) return;
            StorageRepository.clearSales();
            this.updateSystemStatusBadge();
            alert('تم مسح بيانات المبيعات.');
        });

        document.getElementById('btn-clear-regions').addEventListener('click', () => {
            if (!confirm('هل تريد مسح جميع الأقاليم؟')) return;
            StorageRepository.clearRegions();
            this.updateSystemStatusBadge();
            alert('تم مسح الأقاليم.');
        });

        document.getElementById('btn-clear-managers').addEventListener('click', () => {
            if (!confirm('هل تريد مسح جميع المدراء؟')) return;
            StorageRepository.clearManagers();
            alert('تم مسح المدراء.');
        });

        document.getElementById('btn-clear-all').addEventListener('click', () => {
            if (!confirm('تحذير: سيتم مسح جميع البيانات بالكامل! هل أنت متأكد؟')) return;
            StorageRepository.clearAll();
            this.updateSystemStatusBadge();
            alert('تم مسح جميع البيانات.');
        });
    }
};

document.addEventListener('DOMContentLoaded', () => App.init());