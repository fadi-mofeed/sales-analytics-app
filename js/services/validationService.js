
export const ValidationService = {
    // حساب نسبة التحقيق بدقة رقمين عشريين
    calculateAchievement(sales, target) {
        if (sales === null || target === null || target <= 0) return null;
        return Number(((sales / target) * 100).toFixed(2));
    },

    // فحص صف واحد (يُستخدم أيضاً عند الإضافة والتعديل اليدوي)
    validateSingleRow(row, registeredRegionNames) {
        const errors = [];

        if (!row.branchCode) errors.push('رقم الفرع فارغ');
        if (!row.branchName) errors.push('اسم الفرع فارغ');
        if (!row.region) {
            errors.push('الإقليم فارغ');
        } else if (!registeredRegionNames.has(row.region.trim())) {
            errors.push(`الإقليم "${row.region}" غير مسجل في النظام`);
        }
        if (!row.date) errors.push('التاريخ فارغ');

        if (row.sales === null || row.sales < 0) errors.push('قيمة المبيعات غير صالحة أو فارغة');
        if (row.target === null || row.target <= 0) errors.push('قيمة الهدف يجب أن تكون أكبر من صفر');

        // التحقق من صحة نسبة التحقيق فقط إذا كانت المبيعات والهدف سليمين
        let achievementMismatch = false;
        let expectedAchievement = null;
        if (row.sales !== null && row.sales >= 0 && row.target !== null && row.target > 0) {
            expectedAchievement = this.calculateAchievement(row.sales, row.target);
            if (row.achievement === null || Math.abs(row.achievement - expectedAchievement) > 0.15) {
                achievementMismatch = true;
                errors.push(`نسبة التحقيق غير دقيقة (المتوقع: ${expectedAchievement}%)`);
            }
        }

        return {
            isValid: errors.length === 0,
            errors,
            achievementMismatch,
            expectedAchievement
        };
    },

    // فحص مجموعة صفوف وإخراج تقرير مفصل بالمشاكل
    runValidationReport(salesRows, regions) {
        const registeredRegionNames = new Set(regions.map(r => r.name.trim()));
        const missingRegionsSet = new Set();
        const invalidValueRows = [];
        const achievementMismatchRows = [];
        const validIds = [];

        for (const row of salesRows) {
            const check = this.validateSingleRow(row, registeredRegionNames);

            if (row.region && !registeredRegionNames.has(row.region.trim())) {
                missingRegionsSet.add(row.region.trim());
            }

            if (check.isValid) {
                validIds.push(row.id);
            } else {
                const hasDataErrors = check.errors.some(e => !e.includes('نسبة التحقيق') && !e.includes('غير مسجل'));
                if (hasDataErrors) {
                    invalidValueRows.push({ row, errors: check.errors });
                }
                if (check.achievementMismatch) {
                    achievementMismatchRows.push({
                        row,
                        expected: check.expectedAchievement
                    });
                }
            }
        }

        return {
            missingRegions: Array.from(missingRegionsSet),
            invalidValueRows,
            achievementMismatchRows,
            validIds,
            totalChecked: salesRows.length,
            hasIssues: missingRegionsSet.size > 0 || invalidValueRows.length > 0 || achievementMismatchRows.length > 0
        };
    }
};