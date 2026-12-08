// js/ui/regionsUI.js
import { StorageRepository } from '../storage/storageRepository.js';

export const RegionsUI = {
    modal: null,
    onDataChanged: null,

    init(onDataChanged) {
        this.onDataChanged = onDataChanged;
        this.modal = new bootstrap.Modal(document.getElementById('regionModal'));

        document.getElementById('btn-add-region').addEventListener('click', () => this.openModal());
        document.getElementById('region-form').addEventListener('submit', (e) => this.handleSave(e));

        document.getElementById('regions-tbody').addEventListener('click', (e) => {
            const editBtn = e.target.closest('.btn-edit-reg');
            const delBtn = e.target.closest('.btn-del-reg');
            if (editBtn) this.openModal(Number(editBtn.dataset.id));
            if (delBtn) this.handleDelete(Number(delBtn.dataset.id));
        });
    },

    getNextId(list) {
        return list.length ? Math.max(...list.map(item => Number(item.id))) + 1 : 1;
    },

    render() {
        const regions = StorageRepository.getRegions();
        const managers = StorageRepository.getManagers();
        const mgrMap = new Map(managers.map(m => [m.id, m.name]));
        const tbody = document.getElementById('regions-tbody');

        if (regions.length === 0) {
            tbody.innerHTML = '<tr><td colspan="4" class="text-center text-muted py-4">لا توجد أقاليم مسجلة حالياً.</td></tr>';
            return;
        }

        tbody.innerHTML = regions.map(r => `
            <tr>
                <td>${r.id}</td>
                <td class="fw-semibold">${r.name}</td>
                <td>${mgrMap.get(r.managerId) || '<span class="text-danger small">غير معيّن</span>'}</td>
                <td>
                    <button class="btn btn-sm btn-outline-primary btn-edit-reg" data-id="${r.id}" title="تعديل"><i class="bi bi-pencil"></i></button>
                    <button class="btn btn-sm btn-outline-danger btn-del-reg" data-id="${r.id}" title="حذف"><i class="bi bi-trash"></i></button>
                </td>
            </tr>
        `).join('');
    },

    populateManagersSelect(selectedId = null) {
        const managers = StorageRepository.getManagers();
        const select = document.getElementById('reg-manager');
        select.innerHTML = '<option value="">-- اختر المدير المسؤول --</option>' +
            managers.map(m => `<option value="${m.id}" ${m.id === selectedId ? 'selected' : ''}>${m.name} (${m.email})</option>`).join('');
    },

    openModal(id = null, prefillName = '') {
        const form = document.getElementById('region-form');
        form.reset();
        document.getElementById('reg-id').value = '';
        document.getElementById('regionModalTitle').textContent = id ? 'تعديل إقليم' : 'إضافة إقليم جديد';

        let selectedManagerId = null;
        if (id) {
            const reg = StorageRepository.getRegions().find(r => r.id === id);
            if (reg) {
                document.getElementById('reg-id').value = reg.id;
                document.getElementById('reg-name').value = reg.name;
                selectedManagerId = reg.managerId;
            }
        } else if (prefillName) {
            document.getElementById('reg-name').value = prefillName;
        }

        this.populateManagersSelect(selectedManagerId);
        this.modal.show();
    },

    handleSave(e) {
        e.preventDefault();
        const idVal = document.getElementById('reg-id').value;
        const name = document.getElementById('reg-name').value.trim();
        const managerId = Number(document.getElementById('reg-manager').value);

        const regions = StorageRepository.getRegions();
        const duplicate = regions.find(r => r.name.trim() === name && String(r.id) !== String(idVal));
        if (duplicate) {
            alert('اسم الإقليم موجود بالفعل.');
            return;
        }

        let invalidateSystem = false;
        if (idVal) {
            const idx = regions.findIndex(r => r.id === Number(idVal));
            if (idx !== -1) {
                // إذا تغيّر اسم الإقليم، قد تتأثر صفوف المبيعات المرتبطة به
                if (regions[idx].name !== name) invalidateSystem = true;
                regions[idx] = { ...regions[idx], name, managerId };
            }
        } else {
            regions.push({ id: this.getNextId(regions), name, managerId });
        }

        StorageRepository.saveRegions(regions, invalidateSystem);
        this.modal.hide();
        this.render();
        if (this.onDataChanged) this.onDataChanged();
    },

    handleDelete(id) {
        if (!confirm('حذف الإقليم سيتطلب إعادة فحص بيانات المبيعات. هل أنت متأكد؟')) return;
        const regions = StorageRepository.getRegions().filter(r => r.id !== id);
        StorageRepository.saveRegions(regions, true);
        this.render();
        if (this.onDataChanged) this.onDataChanged();
    }
};