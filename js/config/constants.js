
export const STORAGE_KEYS = {
    MANAGERS: 'sa_managers',
    REGIONS: 'sa_regions',
    SALES: 'sa_sales',
    IS_SYSTEM_VALID: 'sa_is_system_valid',
    AUTH_SESSION: 'sa_auth_session',
    EMAIL_LOG: 'sa_email_log'
};

// ضع هنا ناتج تشفير SHA-256 لاسم المستخدم وكلمة المرور (انظر الأمر أسفل الكود)
export const AUTH_CONFIG = {
    USERNAME_HASH: 'bc49e4eea9b7326262b74601cc3bfd24de3d30e83b9ec33f7015c1b735151af0',
    PASSWORD_HASH: 'bc49e4eea9b7326262b74601cc3bfd24de3d30e83b9ec33f7015c1b735151af0'
};

export const EMAILJS_CONFIG = {
    PUBLIC_KEY: 'nNOS2qJvguAqJ5zcu',
    SERVICE_ID: 'service_0n35rk2',
    TEMPLATE_ID: 'template_j5yx63d'
};

export const DEFAULT_DATA = {
    managers: [
        { id: 1, name: 'أحمد العتيبي', email: 'ahmed.otaibi@company.sa' },
        { id: 2, name: 'سارة القحطاني', email: 'sara.qahtani@company.sa' },
        { id: 3, name: 'خالد الشمري', email: 'khaled.shammari@company.sa' }
    ],
    regions: [
        { id: 1, name: 'المنطقة الوسطى', managerId: 1 },
        { id: 2, name: 'المنطقة الغربية', managerId: 2 },
        { id: 3, name: 'المنطقة الشرقية', managerId: 3 },
        { id: 4, name: 'المنطقة الشمالية', managerId: 1 }
    ],
    sales: [
        { id: 1, branchCode: '101', branchName: 'معرض الرياض - العليا', region: 'المنطقة الوسطى', date: '2026-12-01', sales: 120000, target: 100000, achievement: 120, isValid: false },
        { id: 2, branchCode: '102', branchName: 'معرض الرياض - النخيل', region: 'المنطقة الوسطى', date: '2026-12-01', sales: 75000, target: 100000, achievement: 75, isValid: false },
        { id: 3, branchCode: '103', branchName: 'معرض الرياض - الملقا', region: 'المنطقة الوسطى', date: '2026-12-02', sales: 110000, target: 95000, achievement: 115.79, isValid: false },
        { id: 4, branchCode: '104', branchName: 'معرض القصيم - بريدة', region: 'المنطقة الوسطى', date: '2026-12-02', sales: 52000, target: 70000, achievement: 74.29, isValid: false },
        { id: 5, branchCode: '201', branchName: 'معرض جدة - التحلية', region: 'المنطقة الغربية', date: '2026-12-01', sales: 95000, target: 90000, achievement: 105.56, isValid: false },
        { id: 6, branchCode: '202', branchName: 'معرض مكة - العزيزية', region: 'المنطقة الغربية', date: '2026-12-01', sales: 60000, target: 85000, achievement: 70.59, isValid: false },
        { id: 7, branchCode: '203', branchName: 'معرض المدينة - قباء', region: 'المنطقة الغربية', date: '2026-12-02', sales: 88000, target: 80000, achievement: 110, isValid: false },
        { id: 8, branchCode: '204', branchName: 'معرض الطائف - شهار', region: 'المنطقة الغربية', date: '2026-12-02', sales: 42000, target: 60000, achievement: 70, isValid: false },
        { id: 9, branchCode: '301', branchName: 'معرض الدمام - الشاطئ', region: 'المنطقة الشرقية', date: '2026-12-01', sales: 80000, target: 80000, achievement: 100, isValid: false },
        { id: 10, branchCode: '302', branchName: 'معرض الخبر - الكورنيش', region: 'المنطقة الشرقية', date: '2026-12-01', sales: 45000, target: 70000, achievement: 64.29, isValid: false },
        { id: 11, branchCode: '303', branchName: 'معرض الأحساء - الهفوف', region: 'المنطقة الشرقية', date: '2026-12-02', sales: 67000, target: 65000, achievement: 103.08, isValid: false },
        { id: 12, branchCode: '401', branchName: 'معرض تبوك - الرئيسي', region: 'المنطقة الشمالية', date: '2026-12-01', sales: 35000, target: 50000, achievement: 70, isValid: false },
        { id: 13, branchCode: '402', branchName: 'معرض حائل - الدائري', region: 'المنطقة الشمالية', date: '2026-12-02', sales: 55000, target: 50000, achievement: 110, isValid: false },
        { id: 14, branchCode: '403', branchName: 'معرض الجوف - سكاكا', region: 'المنطقة الشمالية', date: '2026-12-02', sales: 28000, target: 45000, achievement: 62.22, isValid: false }
    ]
};