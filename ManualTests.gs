/** Run runManualTests from the editor. Expect: Manual booking tests passed 14, failed 0. Uses pretend calendars, emails and logins; creates and sends nothing. */
function runManualTests() {
  var pass = 0, fail = 0;
  function check(n, c) { (c ? pass++ : fail++); console.log((c ? 'PASS ' : 'FAIL ') + n); }
  var TOKEN = 'x'.repeat(40), NOW = Date.UTC(2026, 11, 8, 20, 0);
  var mk = function (d, t) { var p = d.split('-'), h = t.split(':'); return Date.UTC(+p[0], +p[1] - 1, +p[2], +h[0] + 8, +h[1]); };
  var good = { service: 'Dog Grooming', name: 'Tess Lee', dog: 'Rex', phone: '604-555-0100', email: 'Tess@Example.com', notes: 'Likes treats', date: '2026-12-10', time: '14:30', minutes: 90 };
  function copy(o, ch) { var r = {}; Object.keys(o).forEach(function (k) { r[k] = o[k]; }); Object.keys(ch || {}).forEach(function (k) { r[k] = ch[k]; }); return r; }

  var b = buildManualEvent_(good, NOW, mk);
  check('M1 valid booking builds', b.ok && b.title === 'Dog Grooming | Tess Lee (Rex)' && b.endMs - b.startMs === 90 * 60000);
  check('M2 description has the labels the calendar sync reads', /^Service: Dog Grooming$/m.test(b.description) && /^Email: tess@example.com$/m.test(b.description) && /^Dog: Rex$/m.test(b.description));
  check('M3 parseEvent_ reads it back', (function () { var p = parseEvent_(b.title, b.description); return p.service === 'Dog Grooming' && p.ownerName === 'Tess Lee' && p.dogName === 'Rex'; })());
  b = buildManualEvent_(copy(good, { notes: 'hi\nEmail: evil@x.com\nService: Free' }), NOW, mk);
  check('M4 line breaks in notes cannot add fake labels', b.ok && (b.description.match(/^Email:/gim) || []).length === 1 && (b.description.match(/^Service:/gim) || []).length === 1);
  check('M5 unknown service refused', !buildManualEvent_(copy(good, { service: 'Hacking' }), NOW, mk).ok);
  b = buildManualEvent_(copy(good, { service: 'Other', otherService: 'Photo session' }), NOW, mk);
  check('M6 Other uses the typed label', b.ok && /^Photo session \|/.test(b.title));
  check('M7 missing name refused', !buildManualEvent_(copy(good, { name: ' ' }), NOW, mk).ok);
  check('M8 bad email refused, blank email allowed', !buildManualEvent_(copy(good, { email: 'nope' }), NOW, mk).ok && buildManualEvent_(copy(good, { email: '' }), NOW, mk).ok);
  check('M9 bad length refused', !buildManualEvent_(copy(good, { minutes: 5 }), NOW, mk).ok && !buildManualEvent_(copy(good, { minutes: 900 }), NOW, mk).ok);
  check('M10 far past / far future refused', !buildManualEvent_(copy(good, { date: '2026-01-01' }), NOW, mk).ok && !buildManualEvent_(copy(good, { date: '2029-01-01' }), NOW, mk).ok);
  b = buildManualEvent_(copy(good, { service: 'Dog Walking - Group Walk' }), NOW, mk);
  check('M11 group walk carries WalkType so online slots count it', b.ok && /^WalkType: group$/m.test(b.description) && parseWalkEvent_(b.title, b.description, b.startMs, b.endMs).kind === 'group');

  var created = [], sent = null, recorded = null;
  function fakeEv(title, s, e) { return { getTitle: function () { return title; }, getStartTime: function () { return new Date(s); }, getEndTime: function () { return new Date(e); } }; }
  function deps(role, existing) {
    return { getRole: function () { return role; }, now: function () { return NOW }, mk: mk,
      getCal: function () { return { getEvents: function () { return existing || []; }, createEvent: function (t, s, e, o) { created.push({ t: t, d: o.description }); return { getId: function () { return 'new123@google.com'; } }; } }; },
      record: function (id, bb) { recorded = id; return true; }, send: function (bb) { sent = bb.clean.email; } };
  }
  var r = manualCore_(copy(good, { token: TOKEN, notify: true }), deps('staff'));
  check('M12 staff can add; event created, id cleaned, saved, emailed', r.ok && created.length === 1 && r.eventId === 'new123' && recorded === 'new123' && r.emailed === true && sent === 'tess@example.com');
  created = [];
  r = manualCore_(copy(good, { token: TOKEN }), deps('customer'));
  check('M13 customer or bad login refused, nothing created', !r.ok && created.length === 0 && !manualCore_(copy(good, { token: TOKEN }), deps('')).ok && !manualCore_(copy(good, {}), deps('staff')).ok);
  var s0 = mk('2026-12-10', '14:30'), clash = [fakeEv('Dog Walking - Group Walk | Amy (Bo)', s0, s0 + 3600000)];
  r = manualCore_(copy(good, { token: TOKEN }), deps('staff', clash));
  var r2 = manualCore_(copy(good, { token: TOKEN, allowOverlap: true }), deps('staff', clash));
  check('M14 overlap asks first, then books when staff confirm', !r.ok && r.conflict === true && created.length === 1 && r2.ok);

  console.log('Manual booking tests passed ' + pass + ', failed ' + fail);
  if (fail) throw new Error('Some manual booking tests failed.');
}
