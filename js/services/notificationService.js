// js/services/notificationService.js
import { EMAILJS_CONFIG } from '../config/constants.js';

export const NotificationService = {
    buildEmailContent(managerSummary, threshold = 100) {
        const subject = `تنبيه أداء الفروع غير المحققة للهدف (${threshold}%) - ${managerSummary.managerName}`;

        const branchesText = managerSummary.unachievedBranches.map((b, idx) => {
            const deficit = (b.target - b.sales).toLocaleString('en-US');
            return `${idx + 1}. فرع [${b.branchCode}] ${b.branchName} (${b.region}) | التاريخ: ${b.date}\n` +
                   `   - المبيعات: ${b.sales.toLocaleString('en-US')} | الهدف: ${b.target.toLocaleString('en-US')} | العجز: ${deficit} | نسبة التحقيق: ${b.achievement}%`;
        }).join('\n\n');

        const message =
            `السلام عليكم أستاذ ${managerSummary.managerName}،\n\n` +
            `نحيطكم علماً بأن الفروع التالية ضمن الأقاليم التابعة لإشرافكم لم تحقق نسبة الهدف المطلوبة (${threshold}%):\n\n` +
            `${branchesText}\n\n` +
            `عدد الفروع المتعثرة: ${managerSummary.unachievedBranches.length} من أصل ${managerSummary.totalBranches}.\n` +
            `نرجو التكرم بالمتابعة واتخاذ اللازم.\n\n` +
            `مع خالص التحية،\nنظام تحليل المبيعات`;

        return { subject, message };
    },

    isEmailJSConfigured() {
        return Boolean(EMAILJS_CONFIG.PUBLIC_KEY && EMAILJS_CONFIG.SERVICE_ID && EMAILJS_CONFIG.TEMPLATE_ID);
    },

    async sendViaEmailJS(toEmail, toName, subject, message) {
        if (!this.isEmailJSConfigured()) {
            throw new Error('لم يتم ربط مفاتيح EmailJS بعد في ملف constants.js.');
        }
        emailjs.init(EMAILJS_CONFIG.PUBLIC_KEY);
        return await emailjs.send(EMAILJS_CONFIG.SERVICE_ID, EMAILJS_CONFIG.TEMPLATE_ID, {
            to_email: toEmail,
            to_name: toName,
            subject: subject,
            message: message
        });
    },

    openMailto(toEmail, subject, message) {
        const url = `mailto:${encodeURIComponent(toEmail)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`;
        window.open(url, '_blank');
    }
};