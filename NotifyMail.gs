/**
 * PAWS N' PLAY - sends the "please approve or decline" emails (and the answers back to workers).
 * Runs free inside Google Apps Script, signed in as pawsnplayvancouver@gmail.com, so the email comes from that address.
 * Steps are in APPROVALS-SETUP.md. Nothing here costs money.
 *
 * The password below (SECRET) must be the same one saved in the database (notify_config.notify_secret).
 * In the copy that lives in your Google account, replace PUT-THE-SECRET-HERE with the real one. Never put the real one on GitHub.
 */
var SECRET = 'PUT-THE-SECRET-HERE';

function doGet() { return ContentService.createTextOutput('pnp-notify ok'); }

function doPost(e) {
  try {
    var b = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (!SECRET || SECRET === 'PUT-THE-SECRET-HERE' || b.secret !== SECRET) return out_('no');
    var to = String(b.to || '').trim();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(to)) return out_('bad address');
    if (MailApp.getRemainingDailyQuota() < 5) return out_('quota');
    var lines = (b.lines || []).slice(0, 8).map(function (l) { return String(l).slice(0, 600); });
    var heading = String(b.heading || "Paws n' Play").slice(0, 200);
    var yes = safeUrl_(b.yes), no = safeUrl_(b.no);
    var html = '<div style="font-family:Arial,Helvetica,sans-serif;max-width:520px;margin:0 auto;padding:8px">' +
      '<div style="background:#fad4fc;border-radius:16px;padding:20px 22px">' +
      '<div style="font-size:13px;font-weight:700;color:#5b47cf;letter-spacing:.06em">PAWS N\' PLAY</div>' +
      '<div style="font-size:21px;font-weight:700;color:#2b1f4f;margin:6px 0 0">' + esc_(heading) + '</div></div>' +
      '<div style="padding:16px 6px 4px;font-size:16px;line-height:1.5;color:#2b1f4f">' +
      lines.map(function (l) { return '<p style="margin:0 0 10px">' + esc_(l) + '</p>'; }).join('') + '</div>';
    if (yes && no) {
      html += '<div style="padding:8px 0 14px">' +
        '<a href="' + yes + '" style="display:inline-block;background:#1f9d55;color:#fff;text-decoration:none;font-weight:700;font-size:17px;padding:14px 26px;border-radius:999px;margin:0 8px 10px 0">Yes, approve</a>' +
        '<a href="' + no + '" style="display:inline-block;background:#fad4fc;color:#2b1f4f;text-decoration:none;font-weight:700;font-size:17px;padding:14px 26px;border-radius:999px;margin:0 0 10px 0">No, decline</a></div>' +
        '<p style="font-size:13px;color:#6b6188;margin:0">You will get one more page to confirm. The worker is told your answer.</p>';
    }
    html += '</div>';
    var plain = heading + '\n\n' + lines.join('\n\n') + (yes ? '\n\nYes: ' + yes + '\nNo: ' + no : '');
    MailApp.sendEmail({ to: to, subject: String(b.subject || heading).slice(0, 200), body: plain, htmlBody: html, name: "Paws n' Play" });
    return out_('sent');
  } catch (err) {
    console.error(err);
    return out_('error');
  }
}
function out_(t) { return ContentService.createTextOutput(t); }
function esc_(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
function safeUrl_(u) { u = String(u || ''); return /^https:\/\/pawsnplay\.ca\/decide\.html\?t=[a-f0-9]{32,80}&a=(yes|no)$/.test(u) ? u : ''; }
