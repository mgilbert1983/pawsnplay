/**
 * PAWS N' PLAY - emails the approved payroll hours to ADP.
 * Runs free inside Google Apps Script, signed in as pawsnplayvancouver@gmail.com, so the email comes from that address.
 * Steps are in PAYROLL-SETUP.md. Nothing here costs money or signs up for anything.
 */
var PAYROLL = {
  TO: 'will.wagner@adp.com',                 // attention Will Wagner. Fixed here on purpose: the website cannot change it.
  COPY: 'pawsnplayvancouver@gmail.com',      // a copy lands in your own inbox
  SUPABASE_URL: 'https://ukodvggmupifvkqvkfze.supabase.co',
  SUPABASE_ANON_KEY: 'sb_publishable_s0nMYuRkY3F5gdvBOtlSoA_c8anx-G6',   // public key, same as pnp-config.js
  MAX_BYTES: 3000000
};

function doGet() { return json_({ ok: true, service: 'pnp-payroll' }); }

function doPost(e) {
  try {
    var b = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (b.action !== 'sendPayroll') return json_({ ok: false, error: 'Unknown request.' });
    var who = adminFor_(b.token);
    if (!who) return json_({ ok: false, error: 'Only a signed-in admin can send payroll.' });
    if (!/^\d{4}-\d{2}-\d{2}$/.test(b.periodStart || '') || !/^\d{4}-\d{2}-\d{2}$/.test(b.periodEnd || '')) return json_({ ok: false, error: 'The pay period dates look wrong.' });
    if (!b.pdf || !b.csv || String(b.pdf).length > PAYROLL.MAX_BYTES) return json_({ ok: false, error: 'The report is missing or too large.' });
    var pdfBytes = Utilities.base64Decode(b.pdf);
    if (String.fromCharCode(pdfBytes[0], pdfBytes[1], pdfBytes[2], pdfBytes[3]) !== '%PDF') return json_({ ok: false, error: 'The PDF is not valid.' });
    var props = PropertiesService.getScriptProperties(), last = Number(props.getProperty('lastSend') || 0);
    if (Date.now() - last < 30000) return json_({ ok: false, error: 'Please wait a moment and try again.' });
    var name = String(b.pdfName || 'payroll.pdf').replace(/[^A-Za-z0-9_.-]/g, '_'), csvName = String(b.csvName || 'payroll.csv').replace(/[^A-Za-z0-9_.-]/g, '_');
    var lines = (b.lines || []).slice(0, 60).map(function (l) { return '  ' + String(l).slice(0, 200); });
    var body = ['Attention: Will Wagner', '',
      "Please find the Paws n' Play hours for the pay period " + b.periodStart + ' to ' + b.periodEnd + '.',
      'Total hours: ' + String(b.totalHours || ''), ''].concat(lines, ['',
      'Attached: a PDF with every shift, and a CSV summary with one line per employee.',
      'Approved by: ' + String(b.approvedBy || '').slice(0, 100) + '. Sent by: ' + who + '.', '',
      "Paws n' Play, 261 Keefer Street, Vancouver. Reply to this email with any questions."]).join('\n');
    MailApp.sendEmail({
      to: PAYROLL.TO, cc: PAYROLL.COPY, replyTo: PAYROLL.COPY, name: "Paws n' Play",
      subject: "Paws n' Play payroll hours: " + b.periodStart + ' to ' + b.periodEnd,
      body: body,
      attachments: [Utilities.newBlob(pdfBytes, 'application/pdf', name), Utilities.newBlob(String(b.csv), 'text/csv', csvName)]
    });
    props.setProperty('lastSend', String(Date.now()));
    return json_({ ok: true, to: PAYROLL.TO });
  } catch (err) {
    console.error(err);
    return json_({ ok: false, error: 'The email could not be sent. Nothing was sent.' });
  }
}

/** Checks the signed-in person with Supabase and returns their email only if they are an admin. */
function adminFor_(token) {
  if (!token) return '';
  var h = { apikey: PAYROLL.SUPABASE_ANON_KEY, Authorization: 'Bearer ' + token }, o = { headers: h, muteHttpExceptions: true };
  var u = UrlFetchApp.fetch(PAYROLL.SUPABASE_URL + '/auth/v1/user', o);
  if (u.getResponseCode() !== 200) return '';
  var user = JSON.parse(u.getContentText());
  var p = UrlFetchApp.fetch(PAYROLL.SUPABASE_URL + '/rest/v1/profiles?id=eq.' + encodeURIComponent(user.id) + '&select=role', o);
  if (p.getResponseCode() !== 200) return '';
  var rows = JSON.parse(p.getContentText());
  return rows.length && rows[0].role === 'admin' ? (user.email || 'an admin') : '';
}
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
