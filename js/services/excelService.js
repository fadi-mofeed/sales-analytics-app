
export const ExcelService = {
    readWorkbook(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (e) => {
                try {
                    const data = new Uint8Array(e.target.result);
                    const workbook = XLSX.read(data, { type: 'array', cellDates: true });
                    const firstSheetName = workbook.SheetNames[0];
                    if (!firstSheetName) {
                        return reject(new Error('ملف الإكسل فارغ ولا يحتوي على أي ورقة عمل.'));
                    }
                    const sheet = workbook.Sheets[firstSheetName];
                    const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });
                    resolve(rows);
                } catch (err) {
                    reject(new Error('تعذّر قراءة الملف. تأكد أنه ملف إكسل سليم (.xlsx أو .xls أو .csv).'));
                }
            };
            reader.onerror = () => reject(new Error('حدث خطأ أثناء قراءة الملف من الجهاز.'));
            reader.readAsArrayBuffer(file);
        });
    },

    formatExcelDate(value) {
        if (!value) return '';
        if (value instanceof Date && !isNaN(value)) {
            return value.toISOString().split('T')[0];
        }
        return String(value).trim();
    },

    parseNumber(value) {
        if (value === '' || value === null || value === undefined) return null;
        const cleaned = String(value).replace(/[,،\s%]/g, '');
        const num = Number(cleaned);
        return isNaN(num) ? null : num;
    },

    async parseSalesFile(file, startRow = 2, startingId = 1) {
        const rows = await this.readWorkbook(file);
        const startIndex = Math.max(0, Number(startRow) - 1);
        const dataRows = rows.slice(startIndex);

        if (dataRows.length === 0) {
            throw new Error('لا توجد صفوف بيانات بعد سطر البداية المحدد.');
        }

        const parsedSales = [];
        let currentId = startingId;

        for (const row of dataRows) {
            // تجاهل الصفوف الفارغة تماماً
            const isEmptyRow = !row || row.every(cell => String(cell ?? '').trim() === '');
            if (isEmptyRow) continue;

            parsedSales.push({
                id: currentId++,
                branchCode: String(row[0] ?? '').trim(),
                branchName: String(row[1] ?? '').trim(),
                region: String(row[2] ?? '').trim(),
                date: this.formatExcelDate(row[3]),
                sales: this.parseNumber(row[4]),
                target: this.parseNumber(row[5]),
                achievement: this.parseNumber(row[6]),
                isValid: false // كل سجل مستورد يحتاج لفحص
            });
        }

        if (parsedSales.length === 0) {
            throw new Error('الملف لا يحتوي على أي بيانات صالحة للاستيراد.');
        }

        return parsedSales;
    },

    // استيراد المدراء والأقاليم من ملف واحد (اسم المدير | الإيميل | اسم الإقليم)
    async parseManagersRegionsFile(file, startRow = 2) {
        const rows = await this.readWorkbook(file);
        const startIndex = Math.max(0, Number(startRow) - 1);
        const dataRows = rows.slice(startIndex);

        const extracted = [];
        for (const row of dataRows) {
            const isEmptyRow = !row || row.every(cell => String(cell ?? '').trim() === '');
            if (isEmptyRow) continue;

            const managerName = String(row[0] ?? '').trim();
            const managerEmail = String(row[1] ?? '').trim().toLowerCase();
            const regionName = String(row[2] ?? '').trim();

            if (managerName && managerEmail && regionName) {
                extracted.push({ managerName, managerEmail, regionName });
            }
        }
        return extracted;
    },

    // تحميل قالب إكسل تجريبي للمبيعات
    downloadSalesTemplate() {
        const templateData = [
            ['رقم الفرع', 'اسم الفرع', 'الإقليم', 'تاريخ اليوم', 'المبيعات', 'الهدف', 'نسبة التحقيق'],
            ['105', 'معرض الرياض - الياسمين', 'المنطقة الوسطى', '2026-12-03', 95000, 100000, 95],
            ['205', 'معرض جدة - الحمراء', 'المنطقة الغربية', '2026-12-03', 115000, 100000, 115],
            ['501', 'معرض أبها - الرئيسي', 'المنطقة الجنوبية', '2026-12-03', 40000, 60000, 60]
        ];
        const ws = XLSX.utils.aoa_to_sheet(templateData);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, 'المبيعات');
        XLSX.writeFile(wb, 'نموذج_بيانات_المبيعات.xlsx');
    },

    // تحميل قالب إكسل تجريبي للمدراء والأقاليم
    downloadManagersRegionsTemplate() {
        const templateData = [
            ['اسم المدير', 'البريد الإلكتروني', 'اسم الإقليم'],
            ['فهد الدوسري', 'fahad.dosari@company.sa', 'المنطقة الجنوبية'],
            ['أحمد العتيبي', 'ahmed.otaibi@company.sa', 'المنطقة الوسطى']
        ];
        const ws = XLSX.utils.aoa_to_sheet(templateData);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, 'المدراء_والأقاليم');
        XLSX.writeFile(wb, 'نموذج_المدراء_والأقاليم.xlsx');
    }
};