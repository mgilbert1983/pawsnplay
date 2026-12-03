// Public settings only. The anon/publishable key is designed to be public;
// it is safe ONLY because the database security rules (01_schema.sql) are in place.
// NEVER put the secret (service_role) key, a database password or any token in this file.
window.PNP_CONFIG = {
  SUPABASE_URL: "https://ukodvggmupifvkqvkfze.supabase.co",
  SUPABASE_ANON_KEY: "sb_publishable_s0nMYuRkY3F5gdvBOtlSoA_c8anx-G6",
  // The booking web app (same address as the website's booking form). Lets staff cancel an appointment from the Staff Area.
  // The social post maker (Apps Script web app from social/SocialPosts.gs). Empty = the Social posts tab stays switched off.
  SOCIAL_API: "https://script.google.com/macros/s/AKfycbwZlpE1eW9NlHAmVyELjKDW6ObAm5eLw2I_XeVu37JIya0JCosJMc6nt3vBnM3FVzqjIw/exec",
  BOOKING_API: "https://script.google.com/macros/s/AKfycbxiA1QCnQxvCxcX52oUKwqWyR7QCeuqzTxVgOubOClVQloZcRQr9dTSVxuNjQjkQ-r1/exec"
};
