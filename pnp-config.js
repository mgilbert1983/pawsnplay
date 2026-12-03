// Public settings only. The anon/publishable key is designed to be public;
// it is safe ONLY because the database security rules (01_schema.sql) are in place.
// NEVER put the secret (service_role) key, a database password or any token in this file.
window.PNP_CONFIG = {
  SUPABASE_URL: "https://ukodvggmupifvkqvkfze.supabase.co",
  SUPABASE_ANON_KEY: "sb_publishable_s0nMYuRkY3F5gdvBOtlSoA_c8anx-G6",
  // The booking web app (same address as the website's booking form). Lets staff cancel an appointment from the Staff Area.
  // Payroll: first day of a two-week pay period, and where hours are emailed. PAYROLL_API is the address of the PayrollMail.gs web app (see PAYROLL-SETUP.md); leave empty until it is set up.
  PAY_PERIOD_START: "2026-12-01",
  PAYROLL_TO: "will.wagner@adp.com",
  PAYROLL_CC: "pawsnplayvancouver@gmail.com",
  PAYROLL_API: "",
  BOOKING_API: "https://script.google.com/macros/s/AKfycbxiA1QCnQxvCxcX52oUKwqWyR7QCeuqzTxVgOubOClVQloZcRQr9dTSVxuNjQjkQ-r1/exec"
};
