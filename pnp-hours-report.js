/* Paws n' Play: hours report for checking and sign-off.
   PNPHours.print(data)  -> opens the print box (choose "Save as PDF" to keep a copy)
   PNPHours.xlsx(data)   -> downloads a real Excel file (Summary sheet + one row per shift)
   data = { from, to, generated, emps: [ { name, shifts: [ { day, dayLabel, inT, outT, mins, note, flag } ] } ] }  */
(function () {
  "use strict";
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function hm(m) { return Math.floor(m / 60) + ":" + ("0" + (m % 60)).slice(-2); }
  function dec(m) { return (Math.round(m / 60 * 100) / 100).toFixed(2); }
  function empTotal(e) { return e.shifts.reduce(function (a, s) { return a + s.mins; }, 0); }
  function niceDay(ymd) { return new Date(ymd + "T12:00:00Z").toLocaleDateString("en-CA", { timeZone: "UTC", weekday: "short", month: "short", day: "numeric", year: "numeric" }); }

  function html(d) {
    var all = 0, cnt = 0, h = "";
    d.emps.forEach(function (e) { all += empTotal(e); cnt += e.shifts.length; });
    h += '<!doctype html><html><head><meta charset="utf-8"><title>Hours report ' + esc(d.from) + " to " + esc(d.to) + '</title><style>' +
      '@page{size:letter;margin:14mm}*{box-sizing:border-box}body{font-family:Arial,Helvetica,sans-serif;color:#222;font-size:11pt;margin:0}' +
      'h1{font-size:19pt;margin:0 0 2px}h2{font-size:13pt;margin:0}.sub{color:#555;margin:0 0 14px}' +
      'table{width:100%;border-collapse:collapse;margin:6px 0 0}th,td{border:1px solid #bbb;padding:5px 8px;text-align:left;font-size:10pt}th{background:#eee}td.n,th.n{text-align:right;white-space:nowrap}' +
      'tr.tot td{font-weight:700;background:#f4f4f4}.emp{page-break-inside:avoid;margin:0 0 22px}.flag{color:#a33;font-size:9pt}' +
      '.sig{display:flex;gap:28px;margin-top:16px}.sig div{flex:1;border-top:1px solid #222;padding-top:3px;font-size:9pt;color:#444}' +
      '.sum{page-break-after:always}.pg{page-break-before:always}</style></head><body>';
    h += '<div class="sum"><h1>Paws n\' Play: Hours report</h1><p class="sub">' + esc(niceDay(d.from)) + " to " + esc(niceDay(d.to)) + " &nbsp;|&nbsp; printed " + esc(d.generated) + "</p>";
    h += "<h2>Summary</h2><table><tr><th>Employee</th><th class='n'>Shifts</th><th class='n'>Hours (h:mm)</th><th class='n'>Hours (decimal)</th><th>Needs a look</th></tr>";
    d.emps.forEach(function (e) {
      var f = e.shifts.filter(function (s) { return s.flag; }).length;
      h += "<tr><td>" + esc(e.name) + "</td><td class='n'>" + e.shifts.length + "</td><td class='n'>" + hm(empTotal(e)) + "</td><td class='n'>" + dec(empTotal(e)) + "</td><td>" + (f ? f + " shift" + (f === 1 ? "" : "s") + " flagged" : "") + "</td></tr>";
    });
    h += "<tr class='tot'><td>Everyone</td><td class='n'>" + cnt + "</td><td class='n'>" + hm(all) + "</td><td class='n'>" + dec(all) + "</td><td></td></tr></table>";
    h += "<p style='font-size:9pt;color:#555;margin-top:10px'>Hours are worked time between clock in and clock out, to the minute. Decimal hours are the h:mm total divided by 60. Flagged shifts are still open, were added or changed by a manager, or are shorter than 2 or longer than 10 hours. Details for each person follow.</p>";
    h += '<div class="sig"><div>Manager sign-off</div><div>Date</div></div></div>';
    d.emps.forEach(function (e, i) {
      h += '<div class="emp' + (i ? "" : "") + '"><h2>' + esc(e.name) + "</h2><table><tr><th>Day</th><th>In</th><th>Out</th><th class='n'>Hours</th><th>Note</th></tr>";
      e.shifts.forEach(function (s) {
        h += "<tr><td>" + esc(s.dayLabel) + "</td><td>" + esc(s.inT) + "</td><td>" + esc(s.outT) + "</td><td class='n'>" + hm(s.mins) + "</td><td>" + esc(s.note || "") + (s.flag ? '<div class="flag">' + esc(s.flag) + "</div>" : "") + "</td></tr>";
      });
      if (!e.shifts.length) h += "<tr><td colspan='5'>No shifts.</td></tr>";
      h += "<tr class='tot'><td colspan='3'>Total for " + esc(e.name) + "</td><td class='n'>" + hm(empTotal(e)) + " (" + dec(empTotal(e)) + ")</td><td></td></tr></table>";
      h += '<div class="sig"><div>' + esc(e.name) + " signature</div><div>Manager initials</div><div>Date</div></div></div>";
    });
    return h + "</body></html>";
  }
  function print(d) {
    var f = document.createElement("iframe"); f.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0";
    document.body.appendChild(f); var w = f.contentWindow; w.document.open(); w.document.write(html(d)); w.document.close();
    setTimeout(function () { try { w.focus(); w.print(); } catch (e) {} setTimeout(function () { f.remove(); }, 60000); }, 350);
  }

  /* ---- a small real .xlsx writer (zip, no compression) ---- */
  var CT = (function () { var t = [], n, k; for (n = 0; n < 256; n++) { var c = n; for (k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  function crc(b) { var c = 0xFFFFFFFF; for (var i = 0; i < b.length; i++) c = CT[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  function u16(n) { return [n & 255, (n >>> 8) & 255]; } function u32(n) { return [n & 255, (n >>> 8) & 255, (n >>> 16) & 255, (n >>> 24) & 255]; }
  function zip(files) {
    var enc = new TextEncoder(), out = [], cen = [], off = 0;
    files.forEach(function (f) {
      var nm = enc.encode(f.name), data = enc.encode(f.data), cr = crc(data);
      var lh = [].concat(u32(0x04034b50), u16(20), u16(0x0800), u16(0), u16(0), u16(0x21), u32(cr), u32(data.length), u32(data.length), u16(nm.length), u16(0));
      out.push(new Uint8Array(lh), nm, data);
      cen.push(new Uint8Array([].concat(u32(0x02014b50), u16(20), u16(20), u16(0x0800), u16(0), u16(0), u16(0x21), u32(cr), u32(data.length), u32(data.length), u16(nm.length), u16(0), u16(0), u16(0), u16(0), u32(0), u32(off))), nm);
      off += lh.length + nm.length + data.length;
    });
    var cs = 0; cen.forEach(function (c) { cs += c.length; });
    out = out.concat(cen); out.push(new Uint8Array([].concat(u32(0x06054b50), u16(0), u16(0), u16(files.length), u16(files.length), u32(cs), u32(off), u16(0))));
    return new Blob(out, { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
  }
  function col(i) { var s = ""; i++; while (i) { var m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; }
  function sheet(rows, widths) {   // cell: string | number | {v, s: styleIndex, f: formula}
    var x = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><cols>';
    widths.forEach(function (w, i) { x += '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + w + '" customWidth="1"/>'; });
    x += "</cols><sheetData>";
    rows.forEach(function (r, ri) {
      x += '<row r="' + (ri + 1) + '">';
      r.forEach(function (c, ci) {
        if (c == null || c === "") return;
        var o = typeof c === "object" ? c : { v: c }, ref = col(ci) + (ri + 1), st = o.s ? ' s="' + o.s + '"' : "";
        if (o.f) x += '<c r="' + ref + '"' + st + "><f>" + esc(o.f) + "</f><v>" + o.v + "</v></c>";
        else if (typeof o.v === "number") x += '<c r="' + ref + '"' + st + "><v>" + o.v + "</v></c>";
        else x += '<c r="' + ref + '"' + st + ' t="inlineStr"><is><t xml:space="preserve">' + esc(o.v) + "</t></is></c>";
      });
      x += "</row>";
    });
    return x + "</sheetData></worksheet>";
  }
  function xlsx(d) {
    var B = 1, T = 2, N2 = 3, TOT = 4, rows = [["Employee", "Date", "Day", "Clock in", "Clock out", "Hours (h:mm)", "Hours (decimal)", "Note / flag"].map(function (v) { return { v: v, s: B }; })];
    var all = 0, cnt = 0;
    d.emps.forEach(function (e) {
      e.shifts.forEach(function (s) {
        var r = rows.length + 1;
        rows.push([e.name, s.day, s.dayLabel, s.inT, s.outT, { v: s.mins / 1440, s: T }, { v: Math.round(s.mins / 60 * 100) / 100, s: N2, f: "ROUND(F" + r + "*24,2)" }, ((s.note || "") + (s.flag ? (s.note ? "  | " : "") + s.flag : ""))]);
      });
    });
    var last = rows.length;
    rows.push([{ v: "TOTAL", s: TOT }, "", "", "", "", { v: d.emps.reduce(function (a, e) { return a + empTotal(e); }, 0) / 1440, s: TOT, f: "SUM(F2:F" + last + ")" }, { v: Math.round(d.emps.reduce(function (a, e) { return a + empTotal(e); }, 0) / 60 * 100) / 100, s: TOT, f: "ROUND(F" + (last + 1) + "*24,2)" }, ""]);
    var sum = [[{ v: "Paws n' Play: Hours report", s: B }], ["Period", d.from + " to " + d.to], ["Printed", d.generated], [], ["Employee", "Shifts", "Hours (h:mm)", "Hours (decimal)", "Signature", "Date"].map(function (v) { return { v: v, s: B }; })];
    d.emps.forEach(function (e) {
      var r = sum.length + 1, nm = e.name.replace(/"/g, '""'), tot = empTotal(e);
      sum.push([e.name, { v: e.shifts.length, f: 'COUNTIF(Shifts!A:A,A' + r + ")" }, { v: tot / 1440, s: T, f: "SUMIF(Shifts!A:A,A" + r + ",Shifts!F:F)" }, { v: Math.round(tot / 60 * 100) / 100, s: N2, f: "ROUND(C" + r + "*24,2)" }]);
    });
    var a = 6, z = sum.length, all2 = d.emps.reduce(function (q, e) { return q + empTotal(e); }, 0);
    sum.push([{ v: "Everyone", s: TOT }, { v: d.emps.reduce(function (q, e) { return q + e.shifts.length; }, 0), s: TOT, f: "SUM(B" + a + ":B" + z + ")" }, { v: all2 / 1440, s: TOT, f: "SUM(C" + a + ":C" + z + ")" }, { v: Math.round(all2 / 60 * 100) / 100, s: TOT, f: "SUM(D" + a + ":D" + z + ")" }]);
    var styles = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="1"><numFmt numFmtId="164" formatCode="[h]:mm"/></numFmts><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts>' +
      '<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFFAD4FC"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
      '<cellXfs count="5"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf fontId="1" fillId="2" applyFont="1" applyFill="1"/><xf numFmtId="164" applyNumberFormat="1"/><xf numFmtId="2" applyNumberFormat="1"/><xf fontId="1" fillId="2" numFmtId="164" applyFont="1" applyFill="1" applyNumberFormat="1"/></cellXfs></styleSheet>';
    var files = [
      { name: "[Content_Types].xml", data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/worksheets/sheet2.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>' },
      { name: "_rels/.rels", data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>' },
      { name: "xl/workbook.xml", data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Summary" sheetId="1" r:id="rId1"/><sheet name="Shifts" sheetId="2" r:id="rId2"/></sheets><calcPr fullCalcOnLoad="1"/></workbook>' },
      { name: "xl/_rels/workbook.xml.rels", data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet2.xml"/><Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>' },
      { name: "xl/styles.xml", data: styles },
      { name: "xl/worksheets/sheet1.xml", data: sheet(sum, [26, 10, 14, 16, 30, 14]) },
      { name: "xl/worksheets/sheet2.xml", data: sheet(rows, [24, 12, 16, 11, 11, 13, 15, 48]) }
    ];
    var a2 = document.createElement("a"); a2.href = URL.createObjectURL(zip(files)); a2.download = "PawsNPlay-Hours-" + d.from + "-to-" + d.to + ".xlsx"; document.body.appendChild(a2); a2.click(); a2.remove();
  }
  window.PNPHours = { print: print, xlsx: xlsx, html: html, _zip: zip };
})();
