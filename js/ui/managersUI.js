// js/ui/managersUI.js
import { StorageRepository } from '../storage/storageRepository.js';
import { ExcelService } from '../services/excelService.js';

export const ManagersUI = {
    modal: null,
    onDataChanged: null,

    init(onDataChanged) {
        this.onDataChanged = onDataChanged;
        this.modal = new bootstrap.Modal(document.getElementById('managerModal'));

        document.getElementById('btn-add-manager').addEventListener('click', () => this.openModal());
        document.getElementById('manager-form').addEventListener('submit', (e) => this.handleSave(e));
        document.getElementById('btn-download-mgr-tpl').addEventListener('click', () => ExcelService.downloadManagersRegionsTemplate());
        document.getElementById('btn-import-mgr').addEventListener('click', () => this.handleExcelImport());

        document.getElementById('managers-tbody').addEventListener('click', (e) => {
            const editBtn = e.target.closest('.btn-edit-mgr');
            const delBtn = e.target.closest('.btn-del-mgr');
            if (editBtn) this.openModal(Number(editBtn.dataset.id));
            if (delBtn) this.handleDelete(Number(delBtn.dataset.id));
        });
    },

    getNextId(list) {
        return list.length ? Math.max(...list.map(item => Number(item.id))) + 1 : 1;
    },

    render() {
        const managers = StorageRepository.getManagers();
        const regions = StorageRepository.getRegions();
        const tbody = document.getElementById('managers-tbody');

        if (managers.length === 0) {
            tbody.innerHTML = '<tr><td colspan="5" class="text-center text-muted py-4">لا يوجد مدراء مسجلون حالياً.</td></tr>';
            return;
        }

        tbody.innerHTML = managers.map(m => {
            const mgrRegions = regions.filter(r => r.managerId === m.id).map(r => `<span class="badge bg-info text-dark me-1">${r.name}</span>`).join('');
            return `
                <tr>
                    <td>${m.id}</td>
                    <td class="fw-semibold">${m.name}</td>
                    <td>${m.email}</td>
                    <td>${mgrRegions || '<span class="text-muted small">لا توجد أقاليم</span>'}</td>
                    <td>
                        <button class="btn btn-sm btn-outline-primary btn-edit-mgr" data-id="${m.id}" title="تعديل"><i class="bi bi-pencil"></i></button>
                        <button class="btn btn-sm btn-outline-danger btn-del-mgr" data-id="${m.id}" title="حذف"><i class="bi bi-trash"></i></button>
                    </td>
                </tr>
            `;
        }).join('');
    },

    openModal(id = null) {
        const form = document.getElementById('manager-form');
        form.reset();
        document.getElementById('mgr-id').value = '';
        document.getElementById('managerModalTitle').textContent = id ? 'تعديل بيانات مدير' : 'إضافة مدير جديد';

        if (id) {
            const mgr = StorageRepository.getManagers().find(m => m.id === id);
            if (mgr) {
                document.getElementById('mgr-id').value = mgr.id;
                document.getElementById('mgr-name').value = mgr.name;
                document.getElementById('mgr-email').value = mgr.email;
            }
        }
        this.modal.show();
    },

    handleSave(e) {
        e.preventDefault();
        const idVal = document.getElementById('mgr-id').value;
        const name = document.getElementById('mgr-name').value.trim();
        const email = document.getElementById('mgr-email').value.trim().toLowerCase();

        const managers = StorageRepository.getManagers();
        const duplicate = managers.find(m => m.email.toLowerCase() === email && String(m.id) !== String(idVal));
        if (duplicate) {
            alert('هذا البريد الإلكتروني مسجل لمدير آخر بالفعل.');
            return;
        }

        if (idVal) {
            const idx = managers.findIndex(m => m.id === Number(idVal));
            if (idx !== -1) managers[idx] = { ...managers[idx], name, email };
        } else {
            managers.push({ id: this.getNextId(managers), name, email });
        }

        StorageRepository.saveManagers(managers);
        this.modal.hide();
        this.render();
        if (this.onDataChanged) this.onDataChanged();
    },

    handleDelete(id) {
        const regions = StorageRepository.getRegions();
        const linked = regions.some(r => r.managerId === id);
        if (linked && !confirm('هذا المدير مرتبط بأقاليم حالياً. هل تريد حذفه على أي حال؟')) return;
        if (!linked && !confirm('هل أنت متأكد من حذف هذا المدير؟')) return;

        const managers = StorageRepository.getManagers().filter(m => m.id !== id);
        StorageRepository.saveManagers(managers);
        this.render();
        if (this.onDataChanged) this.onDataChanged();
    },

async handleExcelImport() {
        const fileInput = document.getElementById('mgr-excel-file');
        const file = fileInput.files[0];
        if (!file) {
            alert('يرجى اختيار ملف إكسل أولاً.');
            return;
        }

        const startRow = Number(document.getElementById('mgr-start-row').value) || 2;
        const mode = document.querySelector('input[name="mgrImportMode"]:checked').value;

        try {
            const rows = await ExcelService.parseManagersRegionsFile(file, startRow);
            if (rows.length === 0) {
                alert('لم يتم العثور على صفوف صالحة في الملف.');
                return;
            }

            const isReplace = mode === 'replace';
            const managers = isReplace ? [] : StorageRepository.getManagers();
            const regions = isReplace ? [] : StorageRepository.getRegions();
            let addedMgrs = 0;
            let addedRegs = 0;

            for (const row of rows) {
                let mgr = managers.find(m => m.email.toLowerCase() === row.managerEmail);
                if (!mgr) {
                    mgr = { id: this.getNextId(managers), name: row.managerName, email: row.managerEmail };
                    managers.push(mgr);
                    addedMgrs++;
                }

                const existingReg = regions.find(r => r.name.trim() === row.regionName);
                if (!existingReg) {
                    regions.push({ id: this.getNextId(regions), name: row.regionName, managerId: mgr.id });
                    addedRegs++;
                } else {
                    existingReg.managerId = mgr.id;
                }
            }

            StorageRepository.saveManagers(managers);
            StorageRepository.saveRegions(regions, isReplace);

            // في حال استبدال الأقاليم، نعيد حالة سجلات المبيعات إلى غير متحقق منها
            if (isReplace) {
                const sales = StorageRepository.getSales().map(s => ({ ...s, isValid: false }));
                StorageRepository.saveSales(sales, true);
            }

            fileInput.value = '';
            alert(`تم الاستيراد بنجاح: أُضيف ${addedMgrs} مدير و ${addedRegs} إقليم.`);
            this.render();
            if (this.onDataChanged) this.onDataChanged();
        } catch (err) {
            alert(err.message);
        }
    }
};