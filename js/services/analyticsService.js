import { ValidationService } from './validationService.js';

export const AnalyticsService = {
    generateDashboardData(sales, regions, managers, threshold = 100) {
        const managerMap = new Map(managers.map(m => [m.id, m]));
        const regionMap = new Map(regions.map(r => [r.name.trim(), r]));

        let totalSales = 0;
        let totalTarget = 0;
        let achievedCount = 0;
        let unachievedCount = 0;

        const byRegionMap = new Map();
        const byManagerMap = new Map();

        for (const row of sales) {
            const rowSales = Number(row.sales) || 0;
            const rowTarget = Number(row.target) || 0;
            const rowAch = ValidationService.calculateAchievement(rowSales, rowTarget) ?? 0;
            const isAchieved = rowAch >= threshold;

            totalSales += rowSales;
            totalTarget += rowTarget;
            if (isAchieved) achievedCount++;
            else unachievedCount++;

            // 1. التجميع حسب الإقليم
            const regName = row.region.trim();
            const regObj = regionMap.get(regName);
            const mgrObj = regObj ? managerMap.get(regObj.managerId) : null;

            if (!byRegionMap.has(regName)) {
                byRegionMap.set(regName, {
                    regionName: regName,
                    managerId: mgrObj ? mgrObj.id : null,
                    managerName: mgrObj ? mgrObj.name : 'غير معيّن',
                    managerEmail: mgrObj ? mgrObj.email : '',
                    totalSales: 0,
                    totalTarget: 0,
                    achievement: 0,
                    branchesCount: 0,
                    unachievedCount: 0,
                    branches: []
                });
            }

            const regEntry = byRegionMap.get(regName);
            regEntry.totalSales += rowSales;
            regEntry.totalTarget += rowTarget;
            regEntry.branchesCount++;
            if (!isAchieved) regEntry.unachievedCount++;
            regEntry.branches.push({ ...row, achievement: rowAch, isAchieved });

            // 2. التجميع حسب المدير (لأن المدير قد يدير أكثر من إقليم)
            if (mgrObj) {
                if (!byManagerMap.has(mgrObj.id)) {
                    byManagerMap.set(mgrObj.id, {
                        managerId: mgrObj.id,
                        managerName: mgrObj.name,
                        managerEmail: mgrObj.email,
                        regions: new Set(),
                        totalSales: 0,
                        totalTarget: 0,
                        achievement: 0,
                        totalBranches: 0,
                        unachievedBranches: []
                    });
                }
                const mgrEntry = byManagerMap.get(mgrObj.id);
                mgrEntry.regions.add(regName);
                mgrEntry.totalSales += rowSales;
                mgrEntry.totalTarget += rowTarget;
                mgrEntry.totalBranches++;
                if (!isAchieved) {
                    mgrEntry.unachievedBranches.push({ ...row, achievement: rowAch });
                }
            }
        }

        // حساب نسبة التحقيق الإجمالية لكل إقليم (إجمالي المبيعات ÷ إجمالي الهدف)
        const regionsSummary = Array.from(byRegionMap.values()).map(r => ({
            ...r,
            achievement: ValidationService.calculateAchievement(r.totalSales, r.totalTarget) ?? 0
        }));

        // حساب نسبة التحقيق الإجمالية لكل مدير
        const managersSummary = Array.from(byManagerMap.values()).map(m => ({
            ...m,
            regions: Array.from(m.regions),
            achievement: ValidationService.calculateAchievement(m.totalSales, m.totalTarget) ?? 0
        }));

        return {
            kpis: {
                totalSales,
                totalTarget,
                overallAchievement: ValidationService.calculateAchievement(totalSales, totalTarget) ?? 0,
                totalBranches: sales.length,
                achievedCount,
                unachievedCount
            },
            regionsSummary,
            managersSummary
        };
    }
};
