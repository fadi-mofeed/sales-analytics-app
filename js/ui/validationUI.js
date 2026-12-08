// js/ui/validationUI.js
import { StorageRepository } from '../storage/storageRepository.js';
import { ValidationService } from '../services/validationService.js';

export const ValidationUI = {
    hasActiveReport: false,
    onDataChanged: null,
    onQuickAddRegion: null,
    onQuickEditSale: null,
    onGoDashboard: null,

    init({ onDataChanged, onQuickAddRegion, onQuickEditSale, onGoDashboard }) {
        this.onDataChanged = onDataChanged;
        this.onQuickAddRegion = onQuickAddRegion;
        this.onQuickEditSale = onQuickEditSale;
        this.onGoDashboard = onGoDashboard;

        document.getElementById('btn-run-validation').addEventListener('click', () => this.runCheck());
        document.getElementById('btn-go-dashboard').addEventListener('click', () => {
            if (this.onGoDashboard) this.onGoDashboard();
        });

        document.getElementById('validation-results').addEventListener('click', (e) => {
            const addRegBtn = e.target.closest('.btn-quick-add-region');
            const editSaleBtn = e.target.closest('.btn-quick-edit-sale');
            const delSaleBtn = e.target.closest('.btn-quick-del-sale');
            const fixAchBtn = e.target.closest('#btn-fix-all-achievements');

            if (addRegBtn && this.onQuickAddRegion) {
                this.onQuickAddRegion(addRegBtn.dataset.region);
            }
            if (editSaleBtn && this.onQuickEditSale) {
                this.onQuickEditSale(Number(editSaleBtn.dataset.id));
            }
            if (delSaleBtn) {
                this.deleteInvalidSale(Number(delSaleBtn.dataset.id));
            }
            if (fixAchBtn) {
                this.fixAllAchievements();
            }
        });
    },


    render(lastCheckedCount = null) {
        const allSales = StorageRepository.getSales();
        const isSystemValid = StorageRepository.isSystemValid();
        const runBtn = document.getElementById('btn-run-validation');
        const goBtn = document.getElementById('btn-go-dashboard');
        const container = document.getElementById('validation-results');

        if (allSales.length === 0) {
            runBtn.disabled = true;
            goBtn.classList.add('d-none');
            container.innerHTML = `
                <div class="alert alert-info shadow-sm">
                    لا توجد بيانات مبيعات لفحصها حالياً. يرجى الانتقال إلى تبويبة <strong>"بيانات المبيعات والاستيراد"</strong> لرفع ملف إكسل أو إضافة سجلات.
                </div>
            `;
            return;
        }

        runBtn.disabled = isSystemValid;
        goBtn.classList.toggle('d-none', !isSystemValid);

        if (isSystemValid) {
            const countMsg = lastCheckedCount !== null
                ? `تم فحص <strong>${lastCheckedCount}</strong> سجل بنجاح، وجميع البيانات الآن معتمدة وسليمة.`
                : 'لا توجد سجلات بحاجة إلى فحص حالياً. يمكنك الانتقال مباشرة إلى لوحة التحكم والملخص.';

            container.innerHTML = `
                <div class="alert alert-success d-flex align-items-center gap-3 shadow-sm">
                    <i class="bi bi-check-circle-fill fs-2"></i>
                    <div>
                        <h5 class="mb-1 fw-bold">جميع البيانات معتمدة وسليمة</h5>
                        <p class="mb-0">${countMsg}</p>
                    </div>
                </div>
            `;
        } else {
            const unvalidatedCount = allSales.filter(r => !r.isValid).length;
            container.innerHTML = `
                <div class="alert alert-warning shadow-sm">
                    يوجد <strong>${unvalidatedCount}</strong> سجل بحاجة إلى فحص. اضغط على زر <strong>"فحص البيانات المتبقية الآن"</strong> للبدء.
                </div>
            `;
        }
    },
    
    runCheck() {
        if (StorageRepository.isSystemValid()) {
            this.render();
            return;
        }

        const allSales = StorageRepository.getSales();
        const regions = StorageRepository.getRegions();
        const container = document.getElementById('validation-results');

        if (allSales.length === 0) {
            container.innerHTML = '<div class="alert alert-info">لا توجد بيانات مبيعات لفحصها. يرجى استيراد ملف إكسل أو إضافة بيانات أولاً.</div>';
            return;
        }

        const unvalidatedRows = allSales.filter(row => row.isValid !== true);
        const rowsToCheck = unvalidatedRows.length > 0 ? unvalidatedRows : allSales;

        const report = ValidationService.runValidationReport(rowsToCheck, regions);

        const validIdSet = new Set(report.validIds);
        const updatedSales = allSales.map(row => {
            if (validIdSet.has(row.id)) return { ...row, isValid: true };
            return row;
        });
        StorageRepository.saveSales(updatedSales, false);

        const allSystemValid = !report.hasIssues && updatedSales.length > 0 && updatedSales.every(r => r.isValid === true);
        StorageRepository.setSystemValid(allSystemValid);

        this.hasActiveReport = !allSystemValid;
        if (this.onDataChanged) this.onDataChanged();

        if (allSystemValid) {
            this.render(rowsToCheck.length);
        } else {
            this.renderReport(report);
        }
    },

    renderReport(report) {
        const container = document.getElementById('validation-results');
        let html = '';

        // 1. أقاليم غير مسجلة
        if (report.missingRegions.length > 0) {
            html += `
                <div class="card border-danger mb-3 shadow-sm">
                    <div class="card-header bg-danger text-white fw-bold">
                        <i class="bi bi-geo-alt-fill me-1"></i> أقاليم مذكورة في المبيعات وغير مسجلة في النظام (${report.missingRegions.length})
                    </div>
                    <div class="card-body d-flex flex-wrap gap-2">
                        ${report.missingRegions.map(reg => `
                            <div class="border rounded p-2 d-flex align-items-center gap-2 bg-light">
                                <span class="fw-bold">${reg}</span>
                                <button class="btn btn-sm btn-primary btn-quick-add-region" data-region="${reg}">
                                    <i class="bi bi-plus-circle me-1"></i> إضافة وربط بمدير
                                </button>
                            </div>
                        `).join('')}
                    </div>
                </div>
            `;
        }

        // 2. أخطاء في نسبة التحقيق
        if (report.achievementMismatchRows.length > 0) {
            html += `
                <div class="card border-warning mb-3 shadow-sm">
                    <div class="card-header bg-warning text-dark fw-bold d-flex justify-content-between align-items-center">
                        <span><i class="bi bi-calculator me-1"></i> سجلات تحتوي على خطأ في نسبة التحقيق (${report.achievementMismatchRows.length})</span>
                        <button id="btn-fix-all-achievements" class="btn btn-dark btn-sm fw-bold">
                            <i class="bi bi-magic me-1"></i> تصحيح وإعادة حساب جميع النسب تلقائياً
                        </button>
                    </div>
                    <div class="table-responsive">
                        <table class="table table-sm mb-0">
                            <thead>
                                <tr><th>#</th><th>الفرع</th><th>المبيعات</th><th>الهدف</th><th>النسبة الحالية</th><th>النسبة الصحيحة</th></tr>
                            </thead>
                            <tbody>
                                ${report.achievementMismatchRows.map(item => `
                                    <tr>
                                        <td>${item.row.id}</td>
                                        <td>${item.row.branchName}</td>
                                        <td>${item.row.sales}</td>
                                        <td>${item.row.target}</td>
                                        <td class="text-danger fw-bold">${item.row.achievement ?? 'فارغ'}%</td>
                                        <td class="text-success fw-bold">${item.expected}%</td>
                                    </tr>
                                `).join('')}
                            </tbody>
                        </table>
                    </div>
                </div>
            `;
        }

        // 3. قيم ناقصة أو غير صالحة
        if (report.invalidValueRows.length > 0) {
            html += `
                <div class="card border-danger mb-3 shadow-sm">
                    <div class="card-header bg-danger text-white fw-bold">
                        <i class="bi bi-exclamation-octagon me-1"></i> سجلات تحتوي على بيانات ناقصة أو غير صالحة (${report.invalidValueRows.length})
                    </div>
                    <div class="table-responsive">
                        <table class="table table-sm align-middle mb-0">
                            <thead>
                                <tr><th>#</th><th>الفرع</th><th>الأخطاء المكتشفة</th><th>إجراء</th></tr>
                            </thead>
                            <tbody>
                                ${report.invalidValueRows.map(item => `
                                    <tr>
                                        <td>${item.row.id}</td>
                                        <td>${item.row.branchName || '<span class="text-muted">غير محدد</span>'}</td>
                                        <td class="text-danger small">${item.errors.join(' | ')}</td>
                                        <td>
                                            <button class="btn btn-sm btn-outline-primary btn-quick-edit-sale" data-id="${item.row.id}">تعديل</button>
                                            <button class="btn btn-sm btn-outline-danger btn-quick-del-sale" data-id="${item.row.id}">حذف</button>
                                        </td>
                                    </tr>
                                `).join('')}
                            </tbody>
                        </table>
                    </div>
                </div>
            `;
        }

        container.innerHTML = html;
    },

    fixAllAchievements() {
        const sales = StorageRepository.getSales().map(row => {
            const calc = ValidationService.calculateAchievement(row.sales, row.target);
            if (calc !== null) return { ...row, achievement: calc };
            return row;
        });
        StorageRepository.saveSales(sales, false);
        this.runCheck();
    },

    deleteInvalidSale(id) {
        if (!confirm('هل تريد حذف هذا السجل غير الصالح؟')) return;
        const sales = StorageRepository.getSales().filter(s => s.id !== id);
        StorageRepository.saveSales(sales, false);
        this.runCheck();
    }
};