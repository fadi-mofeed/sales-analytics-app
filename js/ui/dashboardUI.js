// js/ui/dashboardUI.js
import { StorageRepository } from '../storage/storageRepository.js';
import { AnalyticsService } from '../services/analyticsService.js';
import { NotificationService } from '../services/notificationService.js';

export const DashboardUI = {
    chartInstance: null,
    emailModal: null,
    currentManagersSummary: [],
    onGoToValidation: null,

    init({ onGoToValidation, onGoToSales }) {
        this.onGoToValidation = onGoToValidation;
        this.onGoToSales = onGoToSales;
        this.emailModal = new bootstrap.Modal(document.getElementById('emailModal'));

        document.getElementById('dashboard-gate-alert').addEventListener('click', (e) => {
            if (e.target.closest('#btn-go-to-validation') && this.onGoToValidation) {
                this.onGoToValidation();
            }
            if (e.target.closest('#btn-go-to-sales') && this.onGoToSales) {
                this.onGoToSales();
            }
        });

        ['dash-filter-region', 'dash-filter-from', 'dash-filter-to', 'dash-threshold', 'dash-view-mode'].forEach(id => {
            document.getElementById(id).addEventListener('input', () => this.render());
        });

        document.getElementById('dash-managers-tbody').addEventListener('click', (e) => {
            const btn = e.target.closest('.btn-notify-manager');
            if (btn) this.openEmailModal(Number(btn.dataset.id));
        });

        document.getElementById('btn-send-mailto').addEventListener('click', () => this.handleSendMailto());
        document.getElementById('btn-send-emailjs').addEventListener('click', () => this.handleSendEmailJS());
    },

    populateRegionFilter() {
        const regions = StorageRepository.getRegions();
        const select = document.getElementById('dash-filter-region');
        const currentVal = select.value;
        select.innerHTML = '<option value="">كل الأقاليم</option>' +
            regions.map(r => `<option value="${r.name}">${r.name}</option>`).join('');
        select.value = currentVal;
    },

    getBadgeClass(achievement, threshold) {
        if (achievement >= threshold) return 'badge-achieved';
        if (achievement >= threshold * 0.8) return 'badge-warning-ach';
        return 'badge-unachieved';
    },

    render() {
        const allSales = StorageRepository.getSales();
        const isSystemValid = StorageRepository.isSystemValid();
        const gateAlert = document.getElementById('dashboard-gate-alert');
        const content = document.getElementById('dashboard-content');

        // 1. حالة عدم وجود أي بيانات مبيعات
        if (allSales.length === 0) {
            gateAlert.className = 'card border-info shadow-sm text-center p-5';
            gateAlert.innerHTML = `
                <i class="bi bi-folder2-open text-info" style="font-size: 3.5rem;"></i>
                <h4 class="fw-bold mt-3">لا توجد بيانات مبيعات حالياً</h4>
                <p class="text-muted">للبدء، يرجى استيراد ملف إكسل لبيانات المبيعات (أو استعادة البيانات الافتراضية من تبويبة إدارة البيانات).</p>
                <div>
                    <button id="btn-go-to-sales" class="btn btn-primary fw-bold px-4">
                        <i class="bi bi-file-earmark-arrow-up me-1"></i> الانتقال إلى استيراد المبيعات
                    </button>
                </div>
            `;
            content.classList.add('d-none');
            return;
        }

        // 2. حالة وجود بيانات بانتظار التحقق
        if (!isSystemValid) {
            gateAlert.className = 'card border-warning shadow-sm text-center p-5';
            gateAlert.innerHTML = `
                <i class="bi bi-exclamation-triangle-fill text-warning" style="font-size: 3.5rem;"></i>
                <h4 class="fw-bold mt-3">البيانات بحاجة إلى فحص وتحقق أولاً</h4>
                <p class="text-muted">لضمان دقة التقارير ومؤشرات الأداء، يرجى إجراء فحص لجودة البيانات ومعالجة أي ملاحظات قبل عرض الملخص.</p>
                <div>
                    <button id="btn-go-to-validation" class="btn btn-warning fw-bold px-4">
                        <i class="bi bi-shield-check me-1"></i> الانتقال إلى فحص البيانات
                    </button>
                </div>
            `;
            content.classList.add('d-none');
            return;
        }

        gateAlert.classList.add('d-none');
        content.classList.remove('d-none');
        this.populateRegionFilter();

        // تطبيق الفلاتر
        let sales = allSales;
        const regionQ = document.getElementById('dash-filter-region').value;
        const fromQ = document.getElementById('dash-filter-from').value;
        const toQ = document.getElementById('dash-filter-to').value;
        const threshold = Number(document.getElementById('dash-threshold').value) || 100;
        const viewMode = document.getElementById('dash-view-mode').value;

        sales = sales.filter(row => {
            if (regionQ && row.region !== regionQ) return false;
            if (fromQ && row.date < fromQ) return false;
            if (toQ && row.date > toQ) return false;
            return true;
        });

        const regions = StorageRepository.getRegions();
        const managers = StorageRepository.getManagers();
        const analytics = AnalyticsService.generateDashboardData(sales, regions, managers, threshold);
        this.currentManagersSummary = analytics.managersSummary;

        this.renderKPIs(analytics.kpis, threshold);
        this.renderChart(analytics.regionsSummary);
        this.renderManagersTable(analytics.managersSummary, threshold);
        this.renderSummaryTable(analytics.regionsSummary, sales, viewMode, threshold);
    },
    
    renderKPIs(kpis, threshold) {
        const container = document.getElementById('dash-kpis');
        const achColor = kpis.overallAchievement >= threshold ? 'text-success' : 'text-danger';

        container.innerHTML = `
            <div class="col-md-3">
                <div class="card kpi-card shadow-sm p-3">
                    <span class="text-muted small">إجمالي المبيعات</span>
                    <h3 class="fw-bold text-primary mb-0 mt-1">${kpis.totalSales.toLocaleString('en-US')}</h3>
                </div>
            </div>
            <div class="col-md-3">
                <div class="card kpi-card shadow-sm p-3">
                    <span class="text-muted small">إجمالي الهدف</span>
                    <h3 class="fw-bold text-dark mb-0 mt-1">${kpis.totalTarget.toLocaleString('en-US')}</h3>
                </div>
            </div>
            <div class="col-md-3">
                <div class="card kpi-card shadow-sm p-3">
                    <span class="text-muted small">نسبة التحقيق الإجمالية</span>
                    <h3 class="fw-bold ${achColor} mb-0 mt-1">${kpis.overallAchievement}%</h3>
                </div>
            </div>
            <div class="col-md-3">
                <div class="card kpi-card shadow-sm p-3">
                    <span class="text-muted small">المعارض (محقق / غير محقق)</span>
                    <h3 class="fw-bold mb-0 mt-1">
                        <span class="text-success">${kpis.achievedCount}</span> / <span class="text-danger">${kpis.unachievedCount}</span>
                    </h3>
                </div>
            </div>
        `;
    },

    renderChart(regionsSummary) {
        const ctx = document.getElementById('regions-chart').getContext('2d');
        if (this.chartInstance) this.chartInstance.destroy();

        this.chartInstance = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: regionsSummary.map(r => r.regionName),
                datasets: [
                    {
                        label: 'المبيعات',
                        data: regionsSummary.map(r => r.totalSales),
                        backgroundColor: 'rgba(13, 110, 253, 0.8)',
                        borderRadius: 6
                    },
                    {
                        label: 'الهدف',
                        data: regionsSummary.map(r => r.totalTarget),
                        backgroundColor: 'rgba(108, 117, 125, 0.4)',
                        borderRadius: 6
                    }
                ]
            },
            options: {
                responsive: true,
                plugins: { legend: { position: 'top' } },
                scales: { y: { beginAtZero: true } }
            }
        });
    },

    renderManagersTable(managersSummary, threshold) {
        const tbody = document.getElementById('dash-managers-tbody');
        const emailLog = StorageRepository.getEmailLog();

        if (managersSummary.length === 0) {
            tbody.innerHTML = '<tr><td colspan="7" class="text-center text-muted py-3">لا توجد بيانات للمدراء ضمن الفلتر الحالي.</td></tr>';
            return;
        }

        tbody.innerHTML = managersSummary.map(m => {
            const unachievedCount = m.unachievedBranches.length;
            const lastSent = emailLog[m.managerId] ? `<div class="text-muted" style="font-size: 0.72rem;">آخر إرسال: ${emailLog[m.managerId]}</div>` : '';
            const btnHtml = unachievedCount > 0
                ? `<button class="btn btn-sm btn-danger btn-notify-manager" data-id="${m.managerId}">
                        <i class="bi bi-envelope-fill me-1"></i> إشعار بالمعارض غير المحققة (${unachievedCount})
                   </button>${lastSent}`
                : `<span class="badge bg-success"><i class="bi bi-check-lg me-1"></i> جميع المعارض محققة</span>`;

            return `
                <tr>
                    <td class="fw-bold">${m.managerName}<div class="text-muted small">${m.managerEmail}</div></td>
                    <td>${m.regions.map(r => `<span class="badge bg-light text-dark border me-1">${r}</span>`).join('')}</td>
                    <td>${m.totalSales.toLocaleString('en-US')}</td>
                    <td>${m.totalTarget.toLocaleString('en-US')}</td>
                    <td><span class="badge ${this.getBadgeClass(m.achievement, threshold)}">${m.achievement}%</span></td>
                    <td class="fw-bold ${unachievedCount > 0 ? 'text-danger' : 'text-success'}">${unachievedCount} من ${m.totalBranches}</td>
                    <td>${btnHtml}</td>
                </tr>
            `;
        }).join('');
    },

    renderSummaryTable(regionsSummary, sales, viewMode, threshold) {
        const title = document.getElementById('dash-summary-title');
        const thead = document.getElementById('dash-summary-thead');
        const tbody = document.getElementById('dash-summary-tbody');

        if (viewMode === 'regions') {
            title.textContent = 'ملخص الأداء حسب الأقاليم';
            thead.innerHTML = '<tr><th>الإقليم</th><th>المدير المسؤول</th><th>عدد المعارض</th><th>المبيعات</th><th>الهدف</th><th>نسبة التحقيق</th><th>غير محققة</th></tr>';
            tbody.innerHTML = regionsSummary.map(r => `
                <tr>
                    <td class="fw-bold">${r.regionName}</td>
                    <td>${r.managerName}</td>
                    <td>${r.branchesCount}</td>
                    <td>${r.totalSales.toLocaleString('en-US')}</td>
                    <td>${r.totalTarget.toLocaleString('en-US')}</td>
                    <td><span class="badge ${this.getBadgeClass(r.achievement, threshold)}">${r.achievement}%</span></td>
                    <td class="${r.unachievedCount > 0 ? 'text-danger fw-bold' : 'text-success'}">${r.unachievedCount}</td>
                </tr>
            `).join('');
        } else {
            title.textContent = 'تفاصيل الأداء حسب الفروع (المعارض)';
            thead.innerHTML = '<tr><th>رقم الفرع</th><th>اسم الفرع</th><th>الإقليم</th><th>التاريخ</th><th>المبيعات</th><th>الهدف</th><th>نسبة التحقيق</th></tr>';
            tbody.innerHTML = sales.map(s => `
                <tr>
                    <td>${s.branchCode}</td>
                    <td class="fw-semibold">${s.branchName}</td>
                    <td>${s.region}</td>
                    <td>${s.date}</td>
                    <td>${Number(s.sales).toLocaleString('en-US')}</td>
                    <td>${Number(s.target).toLocaleString('en-US')}</td>
                    <td><span class="badge ${this.getBadgeClass(s.achievement, threshold)}">${s.achievement}%</span></td>
                </tr>
            `).join('');
        }
    },

    openEmailModal(managerId) {
        const mgr = this.currentManagersSummary.find(m => m.managerId === managerId);
        if (!mgr) return;

        const threshold = Number(document.getElementById('dash-threshold').value) || 100;
        const { subject, message } = NotificationService.buildEmailContent(mgr, threshold);

        document.getElementById('email-manager-id').value = mgr.managerId;
        document.getElementById('email-to').value = mgr.managerEmail;
        document.getElementById('email-subject').value = subject;
        document.getElementById('email-body').value = message;

        const statusMsg = document.getElementById('email-status-msg');
        statusMsg.classList.add('d-none');
        this.emailModal.show();
    },

    handleSendMailto() {
        const managerId = Number(document.getElementById('email-manager-id').value);
        const to = document.getElementById('email-to').value.trim();
        const subject = document.getElementById('email-subject').value;
        const body = document.getElementById('email-body').value;

        NotificationService.openMailto(to, subject, body);
        StorageRepository.logEmailSent(managerId);
        this.render();
    },

    async handleSendEmailJS() {
        const managerId = Number(document.getElementById('email-manager-id').value);
        const mgr = this.currentManagersSummary.find(m => m.managerId === managerId);
        const to = document.getElementById('email-to').value.trim();
        const subject = document.getElementById('email-subject').value;
        const body = document.getElementById('email-body').value;
        const statusMsg = document.getElementById('email-status-msg');
        const btn = document.getElementById('btn-send-emailjs');

        btn.disabled = true;
        statusMsg.className = 'alert alert-info py-2 small';
        statusMsg.textContent = 'جاري إرسال البريد الإلكتروني...';
        statusMsg.classList.remove('d-none');

        try {
            await NotificationService.sendViaEmailJS(to, mgr ? mgr.managerName : '', subject, body);
            StorageRepository.logEmailSent(managerId);
            statusMsg.className = 'alert alert-success py-2 small';
            statusMsg.textContent = 'تم إرسال الإشعار بنجاح إلى بريد المدير!';
            this.render();
        } catch (err) {
            statusMsg.className = 'alert alert-danger py-2 small';
            statusMsg.textContent = err.message || 'فشل الإرسال. تأكد من إعدادات EmailJS.';
        } finally {
            btn.disabled = false;
        }
    }
};