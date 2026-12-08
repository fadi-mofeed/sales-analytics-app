// js/ui/salesUI.js
import { StorageRepository } from '../storage/storageRepository.js';
import { ExcelService } from '../services/excelService.js';
import { ValidationService } from '../services/validationService.js';

export const SalesUI = {
    modal: null,
    onDataChanged: null,

    init(onDataChanged) {
        this.onDataChanged = onDataChanged;
        this.modal = new bootstrap.Modal(document.getElementById('saleModal'));

        document.getElementById('btn-download-sales-tpl').addEventListener('click', () => ExcelService.downloadSalesTemplate());
        document.getElementById('btn-import-sales').addEventListener('click', () => this.handleExcelImport());
        document.getElementById('btn-add-sale').addEventListener('click', () => this.openModal());
        document.getElementById('sale-form').addEventListener('submit', (e) => this.handleSave(e));

        // مستمعو الفلاتر
        ['sales-filter-branch', 'sales-filter-region', 'sales-filter-from', 'sales-filter-to'].forEach(id => {
            document.getElementById(id).addEventListener('input', () => this.render());
        });

        document.getElementById('sales-tbody').addEventListener('click', (e) => {
            const editBtn = e.target.closest('.btn-edit-sale');
            const delBtn = e.target.closest('.btn-del-sale');
            if (editBtn) this.openModal(Number(editBtn.dataset.id));
            if (delBtn) this.handleDelete(Number(delBtn.dataset.id));
        });
    },

    getNextId(list) {
        return list.length ? Math.max(...list.map(item => Number(item.id))) + 1 : 1;
    },

    populateRegionFilters() {
        const regions = StorageRepository.getRegions();
        const select = document.getElementById('sales-filter-region');
        const currentVal = select.value;
        select.innerHTML = '<option value="">كل الأقاليم</option>' +
            regions.map(r => `<option value="${r.name}">${r.name}</option>`).join('');
        select.value = currentVal;
    },

    render() {
        this.populateRegionFilters();
        let sales = StorageRepository.getSales();

        // تطبيق الفلاتر
        const branchQ = document.getElementById('sales-filter-branch').value.trim().toLowerCase();
        const regionQ = document.getElementById('sales-filter-region').value;
        const fromQ = document.getElementById('sales-filter-from').value;
        const toQ = document.getElementById('sales-filter-to').value;

        sales = sales.filter(row => {
            if (branchQ && !`${row.branchCode} ${row.branchName}`.toLowerCase().includes(branchQ)) return false;
            if (regionQ && row.region !== regionQ) return false;
            if (fromQ && row.date < fromQ) return false;
            if (toQ && row.date > toQ) return false;
            return true;
        });

        const tbody = document.getElementById('sales-tbody');
        if (sales.length === 0) {
            tbody.innerHTML = '<tr><td colspan="10" class="text-center text-muted py-4">لا توجد بيانات مبيعات مطابقة.</td></tr>';
            return;
        }

        tbody.innerHTML = sales.map(row => `
            <tr>
                <td>${row.id}</td>
                <td>${row.branchCode || '<span class="text-danger">-</span>'}</td>
                <td>${row.branchName || '<span class="text-danger">-</span>'}</td>
                <td>${row.region || '<span class="text-danger">-</span>'}</td>
                <td>${row.date || '<span class="text-danger">-</span>'}</td>
                <td>${row.sales !== null ? Number(row.sales).toLocaleString('en-US') : '<span class="text-danger">فارغ</span>'}</td>
                <td>${row.target !== null ? Number(row.target).toLocaleString('en-US') : '<span class="text-danger">فارغ</span>'}</td>
                <td>${row.achievement !== null ? `${row.achievement}%` : '<span class="text-danger">فارغ</span>'}</td>
                <td>
                    ${row.isValid
                        ? '<span class="badge bg-success">سليم</span>'
                        : '<span class="badge bg-warning text-dark">يحتاج فحص</span>'}
                </td>
                <td>
                    <button class="btn btn-sm btn-outline-primary btn-edit-sale" data-id="${row.id}" title="تعديل"><i class="bi bi-pencil"></i></button>
                    <button class="btn btn-sm btn-outline-danger btn-del-sale" data-id="${row.id}" title="حذف"><i class="bi bi-trash"></i></button>
                </td>
            </tr>
        `).join('');
    },

    openModal(id = null) {
        const form = document.getElementById('sale-form');
        form.reset();
        document.getElementById('sale-id').value = '';
        document.getElementById('saleModalTitle').textContent = id ? 'تعديل سجل مبيعات' : 'إضافة سجل مبيعات جديد';

        const regions = StorageRepository.getRegions();
        const regSelect = document.getElementById('sale-region');
        regSelect.innerHTML = '<option value="">-- اختر الإقليم --</option>' +
            regions.map(r => `<option value="${r.name}">${r.name}</option>`).join('');

        if (id) {
            const row = StorageRepository.getSales().find(s => s.id === id);
            if (row) {
                document.getElementById('sale-id').value = row.id;
                document.getElementById('sale-branch-code').value = row.branchCode;
                document.getElementById('sale-branch-name').value = row.branchName;
                regSelect.value = row.region;
                document.getElementById('sale-date').value = row.date;
                document.getElementById('sale-amount').value = row.sales ?? '';
                document.getElementById('sale-target').value = row.target ?? '';
            }
        }
        this.modal.show();
    },

    handleSave(e) {
        e.preventDefault();
        const idVal = document.getElementById('sale-id').value;
        const salesAmount = Number(document.getElementById('sale-amount').value);
        const targetAmount = Number(document.getElementById('sale-target').value);
        const achievement = ValidationService.calculateAchievement(salesAmount, targetAmount);

        const newRow = {
            id: idVal ? Number(idVal) : this.getNextId(StorageRepository.getSales()),
            branchCode: document.getElementById('sale-branch-code').value.trim(),
            branchName: document.getElementById('sale-branch-name').value.trim(),
            region: document.getElementById('sale-region').value.trim(),
            date: document.getElementById('sale-date').value,
            sales: salesAmount,
            target: targetAmount,
            achievement,
            isValid: true // تم التحقق منه لحظياً عبر النموذج
        };

        const registeredRegions = new Set(StorageRepository.getRegions().map(r => r.name.trim()));
        const check = ValidationService.validateSingleRow(newRow, registeredRegions);
        if (!check.isValid) {
            alert('لا يمكن الحفظ بسبب الأخطاء التالية:\n- ' + check.errors.join('\n- '));
            return;
        }

        const sales = StorageRepository.getSales();
        if (idVal) {
            const idx = sales.findIndex(s => s.id === Number(idVal));
            if (idx !== -1) sales[idx] = newRow;
        } else {
            sales.push(newRow);
        }

        // الإضافة/التعديل اليدوي السليم لا يعطّل حالة النظام
        StorageRepository.saveSales(sales, false);
        this.modal.hide();
        this.render();
        if (this.onDataChanged) this.onDataChanged();
    },

    handleDelete(id) {
        if (!confirm('هل أنت متأكد من حذف هذا السجل؟')) return;
        const sales = StorageRepository.getSales().filter(s => s.id !== id);
        StorageRepository.saveSales(sales, false);
        this.render();
        if (this.onDataChanged) this.onDataChanged();
    },

    async handleExcelImport() {
        const fileInput = document.getElementById('sales-excel-file');
        const file = fileInput.files[0];
        if (!file) {
            alert('يرجى اختيار ملف إكسل أولاً.');
            return;
        }

        const startRow = Number(document.getElementById('sales-start-row').value) || 2;
        const mode = document.querySelector('input[name="importMode"]:checked').value;

        try {
            const existingSales = StorageRepository.getSales();
            const startingId = mode === 'append' ? this.getNextId(existingSales) : 1;
            const imported = await ExcelService.parseSalesFile(file, startRow, startingId);

            const finalSales = mode === 'append' ? [...existingSales, ...imported] : imported;
            StorageRepository.saveSales(finalSales, true); // يعيد النظام لحالة "يحتاج فحص"

            fileInput.value = '';
            alert(`تم استيراد ${imported.length} سجل بنجاح. يرجى الانتقال إلى تبويبة "فحص ومعالجة البيانات" للتحقق منها.`);
            this.render();
            if (this.onDataChanged) this.onDataChanged();
        } catch (err) {
            alert(err.message);
        }
    }
};