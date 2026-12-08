/** Run runManualTests from the editor. Expect: Manual booking tests passed 20, failed 0. Uses pretend calendars, emails and logins; creates and sends nothing. */
function runManualTests() {
  var pass = 0, fail = 0;
  function check(n, c) { (c ? pass++ : fail++); console.log((c ? 'PASS ' : 'FAIL ') + n); }
  var TOKEN = 'x'.repeat(40), NOW = Date.UTC(2026, 11, 8, 20, 0);
  var mk = function (d, t) { var p = d.split('-'), h = t.split(':'); return Date.UTC(+p[0], +p[1] - 1, +p[2], +h[0] + 8, +h[1]); };
  var base = { name: 'Tess Lee', dog: 'Rex', phone: '604-555-0100', email: 'Tess@Example.com', notes: 'Likes treats', date: '2026-12-10', time: '14:30' };
  function with_(ch) { var r = {}; Object.keys(base).forEach(function (k) { r[k] = base[k]; }); Object.keys(ch).forEach(function (k) { r[k] = ch[k]; }); return r; }

  // Grooming: the same package and add-on steps as the website
  var b = buildManualEvent_(with_({ service: 'groom', pkg: 'bbt', addons: ['face', 'nails'], breed: 'Goldendoodle, large' }), NOW, mk);
  check('M1 grooming uses the package + add-on length', b.ok && b.minutes === 90 + 15 + 15 && b.title === 'Dog Grooming - Bath, Brush & Tidy | Tess Lee (Rex)');
  check('M2 grooming description matches the website format', b.ok && /^Breed: Goldendoodle, large$/m.test(b.description) && /^AddOns: Face Trim, Nail Trim & Filing$/m.test(b.description) && /^GroomType: bbt$/m.test(b.description));
  check('M3 parseEvent_ reads it back', (function () { var p = parseEvent_(b.title, b.description); return p.ownerName === 'Tess Lee' && p.dogName === 'Rex' && /Dog Grooming/.test(p.service); })());
  check('M4 grooming needs a breed and a real package', !buildManualEvent_(with_({ service: 'groom', pkg: 'bbt', addons: [], breed: '' }), NOW, mk).ok && !buildManualEvent_(with_({ service: 'groom', pkg: 'zzz', breed: 'x' }), NOW, mk).ok && !buildManualEvent_(with_({ service: 'groom', pkg: 'bb', addons: ['nope'], breed: 'x' }), NOW, mk).ok);

  // Walking
  b = buildManualEvent_(with_({ service: 'walk', walkType: 'group', extraDogs: 2 }), NOW, mk);
  check('M5 group walk: 60 min, counts the extra dogs and carries WalkType', b.ok && b.minutes === 60 && /^WalkType: group$/m.test(b.description) && /^Dogs: 3$/m.test(b.description) && /Price: \$44\.00/.test(b.description));
  check('M6 online walk slots count it', parseWalkEvent_(b.title, b.description, b.startMs, b.endMs).kind === 'group');
  b = buildManualEvent_(with_({ service: 'walk', walkType: 'p90', extraDogs: 3 }), NOW, mk);
  check('M7 private walk ignores extra dogs, uses its own length', b.ok && b.minutes === 90 && /^Dogs: 1$/m.test(b.description));
  check('M8 unknown walk type refused', !buildManualEvent_(with_({ service: 'walk', walkType: 'p5' }), NOW, mk).ok);

  // Party, cafe, play centre, teeth
  b = buildManualEvent_(with_({ service: 'party', guests: 4, humans: 3, space: 'room' }), NOW, mk);
  check('M9 party lasts 90 minutes and records guests, people and space', b.ok && b.minutes === 90 && /^Guest dogs: 4$/m.test(b.description) && /^Space: Private indoor play room$/m.test(b.description));
  b = buildManualEvent_(with_({ service: 'cafe', minutes: 60 }), NOW, mk);
  check('M10 cafe uses the chosen length', b.ok && b.minutes === 60 && b.title === 'Dog Cafe | Tess Lee (Rex)');
  check('M11 play centre and teeth cleaning work', buildManualEvent_(with_({ service: 'play', minutes: 30 }), NOW, mk).ok && buildManualEvent_(with_({ service: 'teeth', minutes: 45 }), NOW, mk).ok);
  check('M12 bad length refused for cafe', !buildManualEvent_(with_({ service: 'cafe', minutes: 5 }), NOW, mk).ok && !buildManualEvent_(with_({ service: 'cafe', minutes: 900 }), NOW, mk).ok);

  // Safety of what is typed
  b = buildManualEvent_(with_({ service: 'cafe', minutes: 60, notes: 'hi\nEmail: evil@x.com\nService: Free' }), NOW, mk);
  check('M13 line breaks cannot add fake labels', b.ok && (b.description.match(/^Email:/gim) || []).length === 1 && (b.description.match(/^Service:/gim) || []).length === 1);
  check('M14 unknown service, missing name or dog, bad email refused', !buildManualEvent_(with_({ service: 'hack', minutes: 60 }), NOW, mk).ok && !buildManualEvent_(with_({ service: 'cafe', minutes: 60, name: ' ' }), NOW, mk).ok && !buildManualEvent_(with_({ service: 'cafe', minutes: 60, dog: '' }), NOW, mk).ok && !buildManualEvent_(with_({ service: 'cafe', minutes: 60, email: 'nope' }), NOW, mk).ok);
  check('M15 blank email allowed (phone-only client); far past/future refused', buildManualEvent_(with_({ service: 'cafe', minutes: 60, email: '' }), NOW, mk).ok && !buildManualEvent_(with_({ service: 'cafe', minutes: 60, date: '2026-01-01' }), NOW, mk).ok && !buildManualEvent_(with_({ service: 'cafe', minutes: 60, date: '2029-01-01' }), NOW, mk).ok);

  // The full flow with pretend calendar, login, database and email
  var created = [], sent = null, recorded = null, invitedTo = null;
  function fakeEv(title, s, e) { return { getTitle: function () { return title; }, getStartTime: function () { return new Date(s); }, getEndTime: function () { return new Date(e); } }; }
  function deps(role, existing) {
    return { getRole: function () { return role; }, now: function () { return NOW; }, mk: mk,
      getCal: function () { return { getEvents: function () { return existing || []; }, createEvent: function (t, s, e, o) { created.push({ t: t, d: o.description }); return { getId: function () { return 'new123@google.com'; } }; } }; },
      record: function (id) { recorded = id; return true; }, send: function (bb) { sent = bb.clean.email; }, invite: function (em) { invitedTo = em; return { invited: true }; } };
  }
  var req = with_({ service: 'cafe', minutes: 60, token: TOKEN });
  var r = manualCore_(Object.assign({}, req, { notify: true, invite: true }), deps('staff'));
  check('M16 staff can add; saved, emailed and the new client invited', r.ok && created.length === 1 && r.eventId === 'new123' && recorded === 'new123' && r.emailed === true && sent === 'tess@example.com' && r.invited === true && invitedTo === 'tess@example.com');
  created = []; invitedTo = null;
  r = manualCore_(Object.assign({}, req, { notify: false }), deps('staff'));
  check('M17 no invite or email unless asked', r.ok && !r.emailed && !r.invited && invitedTo === null);
  created = [];
  r = manualCore_(req, deps('customer'));
  check('M18 customer or bad login refused, nothing created', !r.ok && created.length === 0 && !manualCore_(req, deps('')).ok && !manualCore_(Object.assign({}, req, { token: '' }), deps('staff')).ok);
  var s0 = mk('2026-12-10', '14:30'), clash = [fakeEv('Dog Walking - Group Walk | Amy (Bo)', s0, s0 + 3600000)];
  r = manualCore_(req, deps('staff', clash));
  var r2 = manualCore_(Object.assign({}, req, { allowOverlap: true }), deps('staff', clash));
  check('M19 overlap asks first, then books when staff confirm', !r.ok && r.conflict === true && created.length === 1 && r2.ok);
  var dd = deps('staff'); dd.invite = function () { throw new Error('mail down'); }; created = [];
  r = manualCore_(Object.assign({}, req, { invite: true }), dd);
  check('M20 a failed invitation never undoes the booking', r.ok && created.length === 1 && r.invited === false && /invitation/.test(r.inviteError));

  console.log('Manual booking tests passed ' + pass + ', failed ' + fail);
  if (fail) throw new Error('Some manual booking tests failed.');
}
