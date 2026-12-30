/**
 * PAWS N' PLAY - lets signed-in staff add a booking by hand from the Staff Area ("Add a booking").
 * It creates the event on the appointment Google Calendar (the calendar is the master copy), shows it in the
 * Staff Area straight away, and can email the customer a confirmation.
 * New clients can be invited at the same time (invite:true + email): that creates their login and emails a set-password link (Accounts.gs).
 * Safety: same as cancelling. The Staff Area sends the staff member's login token; this script asks the
 * database who that is and only continues for roles "staff" or "admin" (roleOf_ and CANCEL are in CancelBooking.gs).
 * Everything typed is flattened to one line, so nobody can slip extra "Email:" or "Service:" lines into the event.
 */
var MANUAL = {
  MIN_MINUTES: 15,
  MAX_MINUTES: 480,
  MAX_DAYS_AHEAD: 400,
  MAX_DAYS_BACK: 31,
  PARTY_MINUTES: 90,                 // parties last 1.5 hours (same as the website)
  PARTY_SPACES: { room: 'Private indoor play room', playground: 'Playground', unsure: 'Not sure yet' },
  // The same services as the booking form on the front page. Walks and grooming use WALK.TYPES and GROOM (WalkBooking.gs / GroomBooking.gs).
  SERVICES: { cafe: 'Dog Cafe', daycare: 'Dog Daycare', play: 'Dog Play Center', groom: 'Dog Grooming', teeth: 'Teeth Cleaning', walk: 'Dog Walking', party: 'Birthday Party' }
};

function oneLine_(s, max) { return String(s == null ? '' : s).replace(/[\r\n\t]+/g, ' ').replace(/\s{2,}/g, ' ').trim().slice(0, max); }

/** Pure: checks the form, applies the same steps as the website for that service, and builds the calendar event.
 * Returns {ok:false,error} or {ok:true,title,description,startMs,endMs,minutes,clean}. Staff are not held to the website's
 * opening hours, notice period or capacity limits (they can see the calendar), but an overlap still asks first. */
function buildManualEvent_(body, nowMs, mk) {
  function bad(m) { return { ok: false, error: m }; }
  body = body || {};
  var key = String(body.service || '');
  if (!MANUAL.SERVICES.hasOwnProperty(key)) return bad('Please pick a service.');
  var name = oneLine_(body.name, 80).replace(/[()|]/g, ''), dog = oneLine_(body.dog, 60).replace(/[()|]/g, '');
  var phone = oneLine_(body.phone, 30), notes = oneLine_(body.notes, 500), email = oneLine_(body.email, 120).toLowerCase();
  if (!name) return bad("Please add the customer's name.");
  if (!dog) return bad("Please add the dog's name.");
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return bad('That email address does not look right.');
  var date = String(body.date || ''), time = String(body.time || '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || isNaN(new Date(date + 'T12:00:00Z').getTime())) return bad('Please pick a date.');
  if (!/^([01]?\d|2[0-3]):[0-5]\d$/.test(time)) return bad('Please pick a start time.');

  var label = MANUAL.SERVICES[key], minutes = parseInt(body.minutes, 10), extra = [];
  if (key === 'walk') {
    var t = WALK.TYPES[String(body.walkType)];
    if (!t) return bad('Please choose the type of walk.');
    label = 'Dog Walking - ' + t.label; minutes = t.minutes;
    var dogs = 1, more = 0;
    if (t.kind === 'group') { more = Math.max(0, Math.min(WALK.MAX_EXTRA_DOGS, parseInt(body.extraDogs, 10) || 0)); dogs = 1 + more; }
    var price = t.price + (t.kind === 'group' ? more * WALK.EXTRA_DOG_PRICE : 0);
    extra = ['WalkType: ' + String(body.walkType), 'Dogs: ' + dogs, 'Price: $' + price.toFixed(2) + ' + GST'];
  } else if (key === 'groom') {
    var p = GROOM.PACKAGES[String(body.pkg)];
    if (!p) return bad('Please choose a grooming package.');
    var addons = Array.isArray(body.addons) ? body.addons.map(String) : [];
    minutes = groomMinutes_(GROOM, body.pkg, addons);
    if (isNaN(minutes)) return bad('Please check the add-ons you chose.');
    var breed = oneLine_(body.breed, 80);
    if (!breed) return bad("Please add the dog's breed and size.");
    var names = addons.map(function (k) { return GROOM.ADDONS[k].label; });
    var addTotal = addons.reduce(function (sum, k) { return sum + GROOM.ADDONS[k].price; }, 0);
    label = 'Dog Grooming - ' + p.label;
    extra = ['Breed: ' + breed, 'AddOns: ' + (names.join(', ') || 'none'), 'GroomType: ' + String(body.pkg), 'Minutes: ' + minutes,
      'Price: ' + (p.from ? 'Starting at $' + p.from : p.range) + (addTotal ? ', plus $' + addTotal + ' in add-ons' : '') + ', plus GST (final price depends on size, coat and behaviour)',
      'Deposit: $50 deposit required - team to arrange'];
  } else if (key === 'party') {
    minutes = MANUAL.PARTY_MINUTES;
    var space = MANUAL.PARTY_SPACES[String(body.space)] || MANUAL.PARTY_SPACES.unsure;
    var guests = Math.max(0, Math.min(5, parseInt(body.guests, 10) || 0)), humans = Math.max(1, Math.min(10, parseInt(body.humans, 10) || 1));
    extra = ['Guest dogs: ' + guests, 'People: ' + humans, 'Space: ' + space, 'Status: booked by staff (quote agreed)'];
  } else if (!(minutes >= MANUAL.MIN_MINUTES && minutes <= MANUAL.MAX_MINUTES)) {
    return bad('Length must be between ' + MANUAL.MIN_MINUTES + ' and ' + MANUAL.MAX_MINUTES + ' minutes.');
  }
  var startMs = mk(date, ('0' + time).slice(-5)), endMs = startMs + minutes * 60000;
  if (startMs < nowMs - MANUAL.MAX_DAYS_BACK * 86400000) return bad('That date is too far in the past.');
  if (startMs > nowMs + MANUAL.MAX_DAYS_AHEAD * 86400000) return bad('That date is too far ahead.');
  var lines = ['Service: ' + label, 'Name: ' + name, 'Dog: ' + dog, 'Phone: ' + phone, 'Email: ' + email, 'Notes: ' + notes].concat(extra);
  lines.push('Booked by: staff (Staff Area)');
  return {
    ok: true, startMs: startMs, endMs: endMs, minutes: minutes,
    title: label + ' | ' + name + ' (' + dog + ')',
    description: lines.join('\n'),
    clean: { service: label, name: name, dog: dog, phone: phone, email: email, notes: notes }
  };
}

/** Other events that overlap this time (titles only), to warn staff. */
function overlapsOf_(cal, startMs, endMs) {
  return cal.getEvents(new Date(startMs), new Date(endMs)).filter(function (e) {
    return e.getStartTime().getTime() < endMs && e.getEndTime().getTime() > startMs;
  }).map(function (e) { return e.getTitle(); });
}

/** Puts the new appointment in the database right away so the Staff Area shows it now instead of at the next 5-minute sync.
 * Best effort: needs the script property SUPABASE_SECRET_KEY. Never blocks the booking (the sync would add it anyway). */
function recordManualInDb_(eventId, b) {
  try {
    var key = PropertiesService.getScriptProperties().getProperty('SUPABASE_SECRET_KEY');
    if (!key || !eventId) return false;
    var row = {
      calendar_event_id: eventId, service: b.clean.service, owner_name: b.clean.name, dog_name: b.clean.dog || null,
      customer_email: b.clean.email || null, notes: b.clean.notes || null,
      start_time: iso_(b.startMs), end_time: iso_(b.endMs), status: 'confirmed', synced_at: new Date().toISOString()
    };
    var res = UrlFetchApp.fetch(CANCEL.SUPABASE_URL + '/rest/v1/appointments?on_conflict=calendar_event_id', {
      method: 'post', contentType: 'application/json', muteHttpExceptions: true, payload: JSON.stringify([row]),
      headers: { apikey: key, Prefer: 'resolution=merge-duplicates,return=minimal' } });
    if (res.getResponseCode() >= 300) { console.error('db insert failed', res.getResponseCode(), res.getContentText().slice(0, 200)); return false; }
    return true;
  } catch (err) { console.error('db insert failed', err); return false; }
}

function sendManualEmail_(b) {
  var when = Utilities.formatDate(new Date(b.startMs), WALK.TZ, "EEEE, MMMM d 'at' h:mm a");
  var details = [b.clean.service + (b.clean.dog ? ' for ' + b.clean.dog : ''), when, b.minutes + ' minutes'];
  var paras = ['If you need to change or cancel, just reply to this email or call us. Please complete the Dog Owner Waiver at pawsnplay.ca before your visit if you have not already.'];
  var phoneLine = 'Questions? Reply to this email or call ' + WALK.BUSINESS_PHONE + '.';
  var intro = 'Your appointment at Paws n\' Play is booked:';
  var plain = ['Hi ' + b.clean.name + ',', '', intro, '', details.join('\n'), '', paras[0], '', phoneLine, '', 'Paws n\' Play'].join('\n');
  MailApp.sendEmail({ to: b.clean.email, subject: 'Your Paws n\' Play appointment: ' + when, body: plain,
    htmlBody: emailHtml_(b.clean.name, intro, details, paras, phoneLine), name: 'Paws n\' Play', replyTo: WALK.BUSINESS_EMAIL });
}

/** The testable heart. deps (all optional) lets tests replace the login check, calendar, database and email. */
function manualCore_(body, deps) {
  deps = deps || {};
  var token = String((body && body.token) || '');
  if (token.length < 20) return { ok: false, error: 'Please sign in again and retry.' };
  if (CANCEL.ALLOWED_ROLES.indexOf((deps.getRole || roleOf_)(token)) < 0) return { ok: false, error: 'Only staff can add bookings.' };
  var b = buildManualEvent_(body, (deps.now || Date.now)(), deps.mk || mkDate_);
  if (!b.ok) return b;
  var cal = (deps.getCal || calendar_)();
  var over = overlapsOf_(cal, b.startMs, b.endMs);
  if (over.length && body.allowOverlap !== true) {
    return { ok: false, conflict: true, overlaps: over.slice(0, 5), error: 'That time overlaps another booking: ' + over.slice(0, 3).join('; ') + '.' };
  }
  var ev = cal.createEvent(b.title, new Date(b.startMs), new Date(b.endMs), { description: b.description });
  var id = String(ev.getId()).replace(/@google\.com$/, '');
  var recorded = (deps.record || recordManualInDb_)(id, b);
  var emailed = false;
  if (body.notify === true && b.clean.email) {
    try { (deps.send || sendManualEmail_)(b); emailed = true; } catch (err) { console.error('Confirmation email failed', err); }
  }
  var invited = false, existed = false, inviteError = '';
  if (body.invite === true && b.clean.email) {
    try { var iv = (deps.invite || inviteNewClient_)(b.clean.email, b.clean.name); invited = !!iv.invited; existed = !!iv.existed; }
    catch (err) { console.error('Invite failed', err); inviteError = 'The booking is on the calendar, but the invitation email could not be sent.'; }
  }
  return { ok: true, eventId: id, recorded: recorded, emailed: emailed, invited: invited, existed: existed, inviteError: inviteError, title: b.title, minutes: b.minutes, start: iso_(b.startMs), end: iso_(b.endMs) };
}

/** Creates the login for a brand-new client and emails them a one-time "set your password" link. Their waiver, dogs and bookings
 * (matched by this email) then show in their account. Returns {invited:true} or {existed:true}. */
function inviteNewClient_(email, name) {
  var d = { db: dbFetch_, mail: sendAccountEmail_ };
  var c = createAccount_(d, email, name);
  if (!c.created) return { existed: true };
  d.mail({ to: email, name: name || 'there', link: setPasswordLink_(d, email), kind: 'customer' });
  return { invited: true };
}

function manualBook_(body) {
  var lock = LockService.getScriptLock(), locked = false;
  try {
    lock.waitLock(15000); locked = true;
    return json_(manualCore_(body));
  } catch (err) {
    console.error('manual booking failed', err);
    return json_({ ok: false, error: 'Could not add that right now. ' + cancelHint_(err) });
  } finally { if (locked) { try { lock.releaseLock(); } catch (_) {} } }
}
