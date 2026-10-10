export const COMPANY = {
  legalName: "Bikash Engineering Pvt. Ltd.",
  email: process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? "",
  phone: process.env.NEXT_PUBLIC_CONTACT_PHONE ?? "",
};

// Nepal Standard Time is UTC+5:45. Working hours below are an assumption:
// the company must confirm them before launch (used by the "When can we talk?" tool).
export const NEPAL_UTC_OFFSET_MINUTES = 345;
export const WORK_START_HOUR = 9;
export const WORK_END_HOUR = 18;