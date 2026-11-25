// src/utils/statusConstants.ts

export const MAIN_STATUS_DESCRIPTIONS: Record<number, string> = {
  
  1: "چک نشده (قدیمی)",
  2: "چک از منابع آنلاین (قدیمی)",
  3: "اصلاح داده قدیمی از طریق APP (داده اصلاح شده توسط کاربر)",
  4: "چک نشده (جدید-دستی)",
  5: "چک از منابع آنلاین (جدید-دستی)",
  6: "چک از طریق APP (جدید-دستی)",
  7: "چک نشده (داده جدید وارد شده توسط کاربر)",
  8: "چک از منابع آنلاین (جدید-APP)",
  9: "چک از طریق APP (جدید-APP)",
  10: "عدم وجود اطلاعات آنلاین (قدیمی)",
  11: "تأیید داده قدیمی از طریق APP (داده تأیید شده توسط کاربر)",

  
  80: "کالای جدید کرال - بارکددار (جدول تغذیه کامل)",
  81: "کالای جدید کرال - بارکددار (جدول تغذیه ناقص)",
  82: "کالای جدید کرال - بارکددار (فاقد جدول تغذیه)",
  90: "کالای جدید کرال - بدون بارکد (جدول تغذیه کامل)",
  91: "کالای جدید کرال - بدون بارکد (جدول تغذیه ناقص)",
  100: "کالای غنی‌شده (تکمیل تغذیه/برند/بارکد از کرال)",
  101: "کالای سرور که از دیتاست شاپ بارکد گرفت",
  102: "کالای ادغامی Mongo/Postgres در سرور",
  104: "کالای جدید بارکددار اضافه‌شده از دیتاست شاپ (دیتاست خریداری شده)",
};


export const getMainStatusDescription = (status: number | string | undefined | null): string => {
  if (status === undefined || status === null || status === "") return "نامشخص";
  const num = Number(status);
  return MAIN_STATUS_DESCRIPTIONS[num] || "نامشخص";
};

export const getMainStatusLabel = (status: number | string | undefined | null): string => {
  if (status === undefined || status === null || status === "") return "نامشخص";
  const num = Number(status);
  const desc = MAIN_STATUS_DESCRIPTIONS[num];
  return desc ? `${num} - ${desc}` : `کد ${num}`;
};



export const PRODUCT_STATUS_CONFIG: Record<
  string, 
  { label: string; color: string; badgeColor: string }
> = {
  APPROVED: {
    label: "تأیید شده",
    color: "#52c41a",       // سبز
    badgeColor: "#f6ffed",
  },
  SUSPENDED: {
    label: "معلق (ویرایش در انتظار)",
    color: "#fa8c16",       // نارنجی
    badgeColor: "#fff7e6",
  },
  NOT_APPROVED: {
    label: "تأیید نشده",
    color: "#ff4d4f",       // قرمز
    badgeColor: "#fff1f0",
  },
};

export const getProductStatusInfo = (status?: string) => {
  if (!status || !PRODUCT_STATUS_CONFIG[status]) {
    return { label: "نامشخص", color: "#8c8c8c", badgeColor: "#f5f5f5" };
  }
  return PRODUCT_STATUS_CONFIG[status];
};