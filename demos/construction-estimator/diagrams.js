/* Construction Estimator — live figures ("simulator").
 * Each function takes the calculator's inputs + result and returns an SVG
 * drawing (to scale from the inputs) plus a figure caption, in the style of
 * the book's own FIGURE / ILLUSTRATION drawings. */
(function (root) {
  'use strict';
  function n(v) { v = parseFloat(v); return isFinite(v) && v > 0 ? v : 0; }
  function r2(x) { return Math.round(x * 100) / 100; }
  function fnum(v, d) { return (+v).toLocaleString('en-US', { maximumFractionDigits: d == null ? 2 : d }); }

  // drawing sheet 640x340; main area reserved for the object, margins for dims
  var X0 = 56, X1 = 560, Y0 = 26, Y1 = 262;

  function fit(wm, hm, x0, x1, y0, y1) {
    x0 = x0 || X0; x1 = x1 || X1; y0 = y0 || Y0; y1 = y1 || Y1;
    var s = Math.min((x1 - x0) / Math.max(wm, 1e-6), (y1 - y0) / Math.max(hm, 1e-6));
    if (!isFinite(s) || s <= 0) s = 1;
    return { s: s, ox: x0 + ((x1 - x0) - wm * s) / 2, oy: y0 + ((y1 - y0) - hm * s) / 2 };
  }
  function ln(x1, y1, x2, y2, st, w) {
    return '<line x1="' + r2(x1) + '" y1="' + r2(y1) + '" x2="' + r2(x2) + '" y2="' + r2(y2) + '" stroke="' + (st || '#3d3831') + '" stroke-width="' + (w || 1.2) + '" fill="none"/>';
  }
  function rc(x, y, w, h, fill, st, sw, extra) {
    return '<rect x="' + r2(x) + '" y="' + r2(y) + '" width="' + r2(Math.max(0, w)) + '" height="' + r2(Math.max(0, h)) + '" fill="' + (fill || 'none') + '" stroke="' + (st || '#3d3831') + '" stroke-width="' + (sw == null ? 1.2 : sw) + '"' + (extra ? ' ' + extra : '') + '/>';
  }
  function pg(pts, fill, st, sw, extra) {
    return '<polygon points="' + pts.map(function (p) { return r2(p[0]) + ',' + r2(p[1]); }).join(' ') + '" fill="' + (fill || 'none') + '" stroke="' + (st || '#3d3831') + '" stroke-width="' + (sw == null ? 1.2 : sw) + '"' + (extra ? ' ' + extra : '') + '/>';
  }
  function tx(x, y, s, cls, anchor) {
    return '<text x="' + r2(x) + '" y="' + r2(y) + '" class="' + (cls || 't') + '"' + (anchor ? ' text-anchor="' + anchor + '"' : '') + '>' + s + '</text>';
  }
  function dimH(x1, x2, y, label) {
    return ln(x1, y, x2, y, '#a05a2c', 1) + ln(x1, y - 5, x1, y + 5, '#a05a2c', 1) + ln(x2, y - 5, x2, y + 5, '#a05a2c', 1) +
      tx((x1 + x2) / 2, y + 14, label, 'd', 'middle');
  }
  function dimV(y1, y2, x, label) {
    var my = (y1 + y2) / 2;
    return ln(x, y1, x, y2, '#a05a2c', 1) + ln(x - 5, y1, x + 5, y1, '#a05a2c', 1) + ln(x - 5, y2, x + 5, y2, '#a05a2c', 1) +
      '<text x="' + r2(x - 6) + '" y="' + r2(my) + '" class="d" text-anchor="middle" transform="rotate(-90 ' + r2(x - 6) + ' ' + r2(my) + ')">' + label + '</text>';
  }
  function badge(x, y, txt) {
    var w = 14 + txt.length * 6.4;
    return '<g>' + rc(x, y, w, 22, '#f5b301', '#8a6d00', 1, 'rx="11"') +
      tx(x + w / 2, y + 15, txt, 'b', 'middle') + '</g>';
  }
  function defs(u) {
    return '<defs>' +
      '<pattern id="hatch-' + u + '" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="6" stroke="#c8c2b4" stroke-width="1.4"/></pattern>' +
      '<pattern id="h2-' + u + '" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)"><line x1="0" y1="0" x2="0" y2="7" stroke="#e0b23c" stroke-width="1.1"/></pattern>' +
      '<pattern id="conc-' + u + '" width="11" height="11" patternUnits="userSpaceOnUse"><rect width="11" height="11" fill="#ece6d6"/><circle cx="3" cy="3" r="1" fill="#b9ad8f"/><circle cx="8" cy="8" r="1.3" fill="#b9ad8f"/><path d="M2 9 L4 7 M8 2 L10 4" stroke="#b9ad8f" stroke-width="1" fill="none"/></pattern>' +
      '</defs>';
  }
  function paper(inner, cap) {
    return '<svg viewBox="0 0 640 340" xmlns="http://www.w3.org/2000/svg" role="img">' + inner + '</svg><div class="cap">' + cap + '</div>';
  }
  function sheet(u, inner) { return '<rect x="0" y="0" width="640" height="340" fill="#fdfcf7"/>' + defs(u) + inner; }
  function awaiting(msg) {
    return paper(sheet('z', tx(320, 168, msg || 'Enter dimensions to draw the estimate', 'm', 'middle')), 'FIGURE · awaiting your dimensions');
  }
  function bagIcon(x, y) {
    return '<g>' + rc(x, y, 26, 15, '#f0c419', '#8a6d00', 1, 'rx="3"') + ln(x + 5, y + 5, x + 21, y + 5, '#8a6d00', 1) + '</g>';
  }
  function canIcon(x, y) {
    return '<g>' + rc(x, y + 4, 15, 20, '#cfd6df', '#4a5560', 1) + ln(x, y + 10, x + 15, y + 10, '#4a5560', 1) + '</g>';
  }
  function mound(x, y, w, h, fill) {
    return '<path d="M ' + r2(x) + ' ' + r2(y) + ' Q ' + r2(x + w / 2) + ' ' + r2(y - h * 2) + ' ' + r2(x + w) + ' ' + r2(y) + ' Z" fill="' + fill + '" stroke="#3d3831" stroke-width="1.2"/>';
  }

  /* 1 · CONCRETE — plan + section + material piles */
  function concrete(i, r) {
    var u = i.uid, inner = '';
    if (i.L && i.W && i.T) {
      var f = fit(i.L, i.W, X0, X1, Y0, 128);
      var w = i.L * f.s, h = i.W * f.s, x = f.ox, y = f.oy;
      inner += rc(x, y, w, h, 'url(#conc-' + u + ')');
      inner += tx(x + w / 2, y + h / 2 + 4, 'PLAN', 'm', 'middle');
      inner += dimH(x, x + w, y + h + 12, fnum(i.L) + ' m');
      inner += dimV(y, y + h, x - 14, fnum(i.W) + ' m');
      var th = Math.max(i.T * f.s, 24);
      var sy = 172;
      inner += rc(x, sy, w, th, 'url(#conc-' + u + ')');
      inner += tx(x + w / 2, sy + th / 2 + 4, 'SECTION' + (th > i.T * f.s + 1 ? ' (thickness exaggerated)' : ''), 'm', 'middle');
      inner += dimV(sy, sy + th, x + w + 14, fnum(i.T) + ' m');
      inner += badge(X1 - 168, Y0 - 2, 'Class ' + i.cls + ' · V = ' + fnum(r.volume) + ' cu.m');
    } else {
      var bw = 210, bh = 86, sk = 30, bx = 200, by = 120;
      inner += pg([[bx, by], [bx + bw, by], [bx + bw + sk, by - 16], [bx + sk, by - 16]], '#f4efdf');
      inner += pg([[bx + bw, by], [bx + bw + sk, by - 16], [bx + bw + sk, by + bh - 16], [bx + bw, by + bh]], '#ded6c0');
      inner += rc(bx, by, bw, bh, 'url(#conc-' + u + ')');
      inner += tx(bx + bw / 2, by + bh / 2 + 4, 'V = ' + fnum(r.volume) + ' cu.m · Class ' + i.cls, 't', 'middle');
    }
    var nb = Math.min(r.bags, 8);
    for (var k = 0; k < nb; k++) inner += bagIcon(64 + k * 30, 262);
    inner += tx(64 + nb * 30 + 8, 274, (r.bags > nb ? '× ' : '') + fnum(r.bags, 0) + ' bags (' + i.bag + ' kg)', 'd');
    inner += mound(300, 306, 96, 22, '#e6d9a8');
    inner += tx(348, 322, 'sand ' + fnum(r.sand, 2) + ' cu.m', 'd', 'middle');
    inner += mound(452, 306, 96, 22, '#c9c2b4');
    inner += tx(500, 322, 'gravel ' + fnum(r.gravel, 2) + ' cu.m', 'd', 'middle');
    return paper(sheet(u, inner), 'FIGURE 1-A · CONCRETE — PLAN, SECTION & MATERIALS · ' + r.prop + ' (Table 1-2)');
  }

  /* 2 · CHB WALL — elevation with block courses */
  function chb(i, r) {
    var u = i.uid, inner = '';
    if (!i.L || !i.H) return awaiting('Enter wall length and height');
    var f = fit(i.L, i.H, X0, X1, Y0, i.footingOn ? 218 : 240);
    var w = i.L * f.s, h = i.H * f.s, x = f.ox, y = f.oy;
    var courses = Math.max(1, Math.round(i.H / 0.2)), ch = h / courses;
    inner += rc(x, y, w, h, '#e7e2d6');
    for (var k = 1; k < courses; k++) inner += ln(x, y + k * ch, x + w, y + k * ch, '#9a917c', 0.8);
    var cols = Math.round(i.L / 0.4);
    if (w / cols >= 9) for (var j = 1; j < cols; j++) inner += ln(x + j * w / cols, y, x + j * w / cols, y + h, '#9a917c', 0.8);
    if (i.plasterOn) {
      inner += rc(x, y, w, h, 'url(#h2-' + u + ')', 'none', 0, 'opacity="0.5" stroke="none"');
      inner += tx(x + w - 6, y + 14, 'plaster ' + fnum(i.plasterT) + ' mm · ' + (i.faces === 2 ? 'both faces' : 'one face'), 'm', 'end');
    }
    var fh = 0;
    if (i.footingOn) {
      fh = Math.max(0.15 * f.s, 12);
      inner += rc(x - 0.05 * f.s, y + h, w + 0.1 * f.s, fh, 'url(#conc-' + u + ')');
      inner += tx(x + w / 2, y + h + fh - 4, 'CHB footing ' + fnum(i.footW) + ' × ' + fnum(i.footT) + ' m', 'm', 'middle');
    }
    inner += dimH(x, x + w, y + h + fh + 16, fnum(i.L) + ' m');
    inner += dimV(y, y + h, x - 14, fnum(i.H) + ' m');
    inner += tx(x + 6, y + h - 6, courses + ' courses', 'm');
    inner += badge(x, Y0 - 2, fnum(r.blocks, 0) + ' pcs ' + fnum(i.t, 0) + '×20×40 CHB');
    return paper(sheet(u, inner), 'FIGURE 2-A · CHB WALL ELEVATION — ' + fnum(i.L) + ' × ' + fnum(i.H) + ' m (Illustration 2-1)');
  }

  /* 3 · REBAR — bar with cross-section */
  function rebar(i, r) {
    var u = i.uid, inner = '';
    if (!i.Lm) return awaiting('Enter total bar length');
    var f = fit(i.Lm, 0.1, 150, X1, 150, 190);
    var w = i.Lm * f.s, x = f.ox, yc = 170;
    var bh = Math.min(Math.max(i.d * 1.1, 8), 16);
    inner += rc(x, yc - bh / 2, w, bh, '#b9bfc7');
    for (var k = 1; k * 14 < w; k++) inner += ln(x + k * 14, yc - bh / 2 + 1, x + k * 14 + 4, yc + bh / 2 - 1, '#8d949d', 1);
    var cr = Math.min(Math.max(i.d * 1.5, 9), 22);
    inner += '<circle cx="' + (x - 46) + '" cy="' + yc + '" r="' + cr + '" fill="#d6dbe1" stroke="#3d3831" stroke-width="1.2"/>' +
      '<circle cx="' + (x - 46) + '" cy="' + yc + '" r="' + r2(cr * i.d / (i.d + 8)) + '" fill="none" stroke="#8d949d" stroke-width="1"/>';
    inner += tx(x - 46, yc + cr + 14, i.d + ' mm ⌀', 'd', 'middle');
    inner += dimH(x, x + w, yc + 26, fnum(i.Lm) + ' m total');
    inner += badge(X1 - 150, Y0 - 2, fnum(r.kg) + ' kg of ' + i.d + ' mm ⌀');
    inner += tx(X0, 232, 'Unit weight ' + fnum(r.kgm, 3) + ' kg/m · tie wire: No. 16 G.I., ≈ 53 m per kg (Ch. 3)', 'm');
    return paper(sheet(u, inner), 'FIGURE 3-A · STEEL BAR — LENGTH & CROSS-SECTION (Ch. 3)');
  }

  /* 4 · LUMBER — board, exploded 3D */
  function lumber(i, r) {
    var u = i.uid, inner = '';
    var w = Math.min(Math.max(i.w * 13, 40), 150), h = Math.min(Math.max(i.L * 7, 60), 180);
    var x = 120, y = 70, sk = 22;
    inner += pg([[x, y], [x + w, y], [x + w + sk, y - 13], [x + sk, y - 13]], '#eec489');
    inner += pg([[x + w, y], [x + w + sk, y - 13], [x + w + sk, y + h - 13], [x + w, y + h]], '#c8924f');
    inner += rc(x, y, w, h, '#d9a05b');
    for (var k = 1; k <= 3; k++) inner += ln(x + 6, y + h * k / 4, x + w - 6, y + h * k / 4, '#b98a4d', 0.8);
    inner += tx(x + sk - 6, y - 18, 't = ' + fnum(i.t) + '″', 'd');
    inner += dimH(x, x + w, y + h + 14, 'w = ' + fnum(i.w) + '″');
    inner += dimV(y, y + h, x - 14, 'L = ' + fnum(i.L) + '′');
    if (r.pieces <= 14) { for (var p = 0; p < r.pieces; p++) inner += rc(430 + (p % 7) * 24, 90 + Math.floor(p / 7) * 16, 20, 10, '#d9a05b', '#8a6d00', 0.8); }
    inner += badge(400, Y0 - 2, fnum(r.bf) + ' bd.ft');
    inner += tx(430, 150, r.pieces + ' pcs', 't');
    return paper(sheet(u, inner), 'FIGURE 4-A · LUMBER — ' + fnum(i.t) + '″ × ' + fnum(i.w) + '″ × ' + fnum(i.L) + '′ · BF = t × w × L ÷ 12 (Sec. 4-7)');
  }

  /* 5 · ROOFING — plan with effective widths & laps */
  function roofing(i, r) {
    var u = i.uid, inner = '';
    if (!i.span || !i.slope) return awaiting('Enter span and slope length');
    var eff = r.effective || 0.76, end = r.endLap == null ? 0.20 : r.endLap;
    var lap = Math.min(0.10, eff * 0.15); // visual band only — manufacturers' side laps vary
    var f = fit(i.span, i.slope, X0, X1, Y0, 216);
    var w = i.span * f.s, h = i.slope * f.s, x = f.ox, y = f.oy;
    inner += rc(x, y, w, h, '#eef2f6');
    for (var k = 1; k < r.perRow; k++) {
      var lx = x + (k * eff - lap) * f.s;
      if (lx > x && lap > 0) inner += rc(lx, y, lap * f.s, h, '#f2c94c', 'none', 0, 'opacity="0.45" stroke="none"');
      inner += ln(x + k * eff * f.s, y, x + k * eff * f.s, y + h, '#5a7d9a', 1);
    }
    for (var q = 1; q < r.rows; q++) {
      var yq = y + h - q * (i.len - end) * f.s;
      if (yq > y) { inner += ln(x, yq, x + w, yq, '#5a7d9a', 1); inner += rc(x, yq, w, end * f.s, '#f2c94c', 'none', 0, 'opacity="0.3" stroke="none"'); }
    }
    inner += dimH(x, x + w, y + h + 14, 'span ' + fnum(i.span) + ' m');
    inner += dimV(y, y + h, x - 14, 'slope ' + fnum(i.slope) + ' m');
    inner += tx(x + 8, y + h - 8, fnum(eff, 2) + ' m effective width · ' + fnum(end, 2) + ' m end lap', 'm');
    inner += badge(x, Y0 - 2, fnum(r.total, 0) + ' sheets (' + r.perRow + ' × ' + r.rows + ')');
    return paper(sheet(u, inner), 'FIGURE 6-A · ROOFING PLAN — ' + (i.profile || 'corrugated G.I.') + ', ' + fnum(eff, 2) + ' m effective width');
  }

  /* 6 · PAINT — wall with coats & cans */
  function paint(i, r) {
    var u = i.uid, inner = '';
    var Lw = i.Lw || Math.sqrt(i.area || 1), Hw = i.Hw || Math.sqrt(i.area || 1);
    if (!i.area) return awaiting('Enter wall area');
    var f = fit(Lw, Hw, X0, X1, Y0, 218);
    var w = Lw * f.s, h = Hw * f.s, x = f.ox, y = f.oy;
    inner += rc(x, y, w, h, '#f4efe2');
    inner += rc(x, y, w, h, 'url(#hatch-' + u + ')', 'none', 0, 'opacity="0.65" stroke="none"');
    if (i.coats >= 2) inner += rc(x, y, w, h, 'url(#h2-' + u + ')', 'none', 0, 'opacity="0.6" stroke="none"');
    inner += tx(x + w / 2, y + h / 2 + 4, i.coats + (i.coats >= 2 ? ' coats' : ' coat') + ' · ' + r.coverage + ' sq.m per 4-L can', 't', 'middle');
    var nc = Math.min(r.cans, 10);
    for (var k = 0; k < nc; k++) inner += canIcon(90 + k * 24, 262);
    inner += tx(90 + nc * 24 + 10, 278, (r.cans > nc ? '× ' : '') + fnum(r.cans, 0) + ' cans @ 4 L (+10% allowance)', 'd');
    inner += dimH(x, x + w, y + h + 14, fnum(Lw) + ' m');
    inner += dimV(y, y + h, x - 14, fnum(Hw) + ' m');
    return paper(sheet(u, inner), 'FIGURE 10-A · PAINTED WALL — Ch. 10 coverage rules');
  }

  /* 7 · FORMS — column cross-section with plywood & ribs */
  function forms(i, r) {
    var u = i.uid, inner = '';
    if (!i.a || !i.b) return awaiting('Enter column cross-section');
    var s = Math.min(170 / Math.max(i.a, i.b), 120);
    var w = i.a * s, h = i.b * s, x = 150, y = 90;
    inner += rc(x - 4, y - 4, w + 8, h + 8, '#f0d9a0', '#b58900', 4);
    inner += rc(x, y, w, h, 'url(#conc-' + u + ')');
    var rib = 10;
    [[x - 4, y - 4], [x + w / 2, y - 4], [x + w + 4, y - 4], [x - 4, y + h / 2], [x + w + 4, y + h / 2], [x - 4, y + h + 4], [x + w / 2, y + h + 4], [x + w + 4, y + h + 4]].forEach(function (p) {
      inner += rc(p[0] - rib / 2, p[1] - rib / 2, rib, rib, '#d9a05b', '#8a6d00', 0.8);
    });
    inner += dimH(x, x + w, y + h + 26, 'a = ' + fnum(i.a) + ' m');
    inner += dimV(y, y + h, x - 18, 'b = ' + fnum(i.b) + ' m');
    inner += tx(360, 80, 'plywood 12 mm on', 'm'); inner += tx(360, 94, i.plySize.replace('x', ' × ') + ' m sheets', 'm');
    inner += tx(360, 118, '2″×' + i.ribSize + '″ ribs @', 'm'); inner += tx(360, 132, fnum(i.ribSize === 3 ? 18.96 : 12.71) + ' bd.ft/sq.m', 'm');
    inner += badge(360, 160, fnum(r.plywood, 0) + ' pcs plywood');
    inner += badge(360, 188, fnum(r.ribs, 0) + ' bd.ft ribs');
    inner += badge(360, 216, fnum(r.area) + ' sq.m lateral area');
    return paper(sheet(u, inner), 'FIGURE 5-A · COLUMN FORM — CROSS-SECTION (Table 5-2, Illustration 5-3)');
  }

  /* 8 · SCAFFOLDING — one bay elevation */
  function scaff(i, r) {
    var u = i.uid, inner = '';
    if (!i.colH) return awaiting('Enter column height');
    var bw = 3.0, ch = i.colH;
    var f = fit(bw + 0.7, ch + 0.65, X0, 470, Y0, Y1);
    var s = f.s, x0 = f.ox + 0.35 * s, yB = f.oy + 0.4 * s + ch * s; // ground line
    inner += ln(X0 - 20, yB + 0.2 * s, 460, yB + 0.2 * s, '#8a7f68', 1.4);
    inner += rc(x0 - 0.35 * s, yB - ch * s - 0.4 * s, (bw + 0.7) * s, 0.4 * s, '#cfd6df'); // slab
    inner += tx(x0 + bw * s / 2, yB - ch * s - 0.4 * s + 14, 'floor slab', 'm', 'middle');
    var cx1 = x0, cx2 = x0 + bw * s - 0.3 * s;
    [cx1, cx2].forEach(function (cx) {
      inner += rc(cx, yB - ch * s, 0.3 * s, ch * s, '#c9c2b4'); // column
      inner += rc(cx - 0.07 * s, yB - ch * s, 0.05 * s, ch * s, '#d9a05b', '#8a6d00', 0.6); // vertical support
      inner += rc(cx + 0.32 * s, yB - ch * s, 0.05 * s, ch * s, '#d9a05b', '#8a6d00', 0.6);
    });
    inner += rc(cx1 + 0.3 * s, yB - ch * s - 0.02 * s, bw * s - 0.6 * s, 0.14 * s, '#c8924f'); // beam
    for (var k = 1; k <= Math.floor(ch); k++) {
      var yk = yB - k * s;
      inner += ln(cx1 - 0.07 * s, yk, cx2 + 0.37 * s, yk, '#d9a05b', 3);
      if (k < Math.floor(ch)) {
        inner += ln(cx1, yk, cx2 + 0.3 * s, yk + s, '#b58900', 1);
        inner += ln(cx2 + 0.3 * s, yk, cx1, yk + s, '#b58900', 1);
      }
    }
    var lx = 490;
    inner += tx(lx, 60, '2″×' + i.v + '″ verticals', 'm'); inner += tx(lx, 76, fnum(r.colV, 0) + ' bd.ft', 't');
    inner += tx(lx, 104, '2″×' + i.hz + '″ horizontals', 'm'); inner += tx(lx, 120, fnum(r.colH, 0) + ' bd.ft', 't');
    inner += tx(lx, 148, 'diagonal braces', 'm'); inner += tx(lx, 164, fnum(r.colB, 0) + ' bd.ft', 't');
    inner += tx(lx, 192, 'beam staging', 'm'); inner += tx(lx, 208, fnum(r.beamV + r.beamH, 0) + ' bd.ft', 't');
    inner += tx(lx, 236, 'slab flooring', 'm'); inner += tx(lx, 252, fnum(r.slab, 0) + ' bd.ft', 't');
    inner += badge(lx, 266, 'TOTAL ' + fnum(r.colV + r.colH + r.colB + r.beamV + r.beamH + r.slab, 0) + ' bd.ft');
    inner += tx(X0, 316, 'One bay shown · ' + fnum(i.colN, 0) + ' columns @ ' + fnum(i.colH) + ' m · beams ' + fnum(i.beamL) + ' m · slab ' + fnum(i.slabA) + ' sq.m', 'm');
    return paper(sheet(u, inner), 'FIGURE 5-B · STAGING ELEVATION — Table 5-5 (Illustration 5-7)');
  }

  /* 9 · TILEWORK — floor plan with tile grid */
  function tiles(i, r) {
    var u = i.uid, inner = '';
    if (!i.area) return awaiting('Enter floor area');
    var Lw = i.L || Math.sqrt(i.area), Ww = i.W || Math.sqrt(i.area);
    var f = fit(Lw, Ww, X0, X1, Y0, 216);
    var w = Lw * f.s, h = Ww * f.s, x = f.ox, y = f.oy;
    inner += rc(x, y, w, h, '#f7f3ea');
    var tm = i.tm, cap = '';
    if (i.type === 'terrazzo') {
      for (var k = 0; k < 150; k++) {
        var px = x + ((k * 37) % 97) / 97 * w, py = y + ((k * 61) % 83) / 83 * h;
        inner += '<circle cx="' + r2(px) + '" cy="' + r2(py) + '" r="1.4" fill="' + (k % 3 ? '#c9b8a8' : '#8a8f98') + '"/>';
      }
      inner += tx(x + w / 2, y + h / 2 + 4, 'terrazzo — marble chips ' + fnum(r.chips, 0) + ' kg', 't', 'middle');
      cap = 'white cement ' + fnum(r.whiteCement, 0) + ' bags';
    } else if (tm > 0) {
      var nx = Math.floor(Lw / tm), ny = Math.floor(Ww / tm);
      if (nx <= 46 && ny <= 46 && tm * f.s >= 7) {
        for (var a = 1; a < nx; a++) inner += ln(x + a * tm * f.s, y, x + a * tm * f.s, y + h, '#b9ad8f', 0.7);
        for (var b = 1; b < ny; b++) inner += ln(x, y + b * tm * f.s, x + w, y + b * tm * f.s, '#b9ad8f', 0.7);
        if (i.type === 'cement' && tm * f.s >= 12) {
          for (var c = 0; c <= nx; c++) for (var d = 0; d <= ny; d++)
            inner += '<circle cx="' + r2(x + c * tm * f.s) + '" cy="' + r2(y + d * tm * f.s) + '" r="1.6" fill="#a05a2c"/>';
        }
      } else {
        var ps = Math.min(96 / (8 * tm), 14);
        for (var e = 0; e <= 8; e++) {
          inner += ln(x + 8, y + h - 8 - e * tm * ps, x + 8 + 8 * tm * ps, y + h - 8 - e * tm * ps, '#b9ad8f', 0.7);
          inner += ln(x + 8 + e * tm * ps, y + h - 8, x + 8 + e * tm * ps, y + h - 8 - 8 * tm * ps, '#b9ad8f', 0.7);
        }
        inner += tx(x + 8 + 8 * tm * ps + 8, y + h - 12, '8 × 8 sample of ' + fnum(r.pcs, 0) + ' pcs', 'm');
      }
      cap = i.type === 'ceramic' ? ('paste ' + fnum(r.paste) + ' bags · filler ' + fnum(r.filler) + ' kg')
        : i.type === 'cement' ? ('class ' + i.cls + ' bed: ' + fnum(r.cement) + ' bags · ' + fnum(r.sand) + ' cu.m sand · divider ' + fnum(r.divider, 0) + ' m')
        : ('adhesive ' + fnum(r.adhesive) + ' gallons');
      inner += badge(x, Y0 - 2, fnum(r.pcs, 0) + ' pcs tiles');
    }
    inner += dimH(x, x + w, y + h + 14, fnum(Lw) + ' m');
    inner += dimV(y, y + h, x - 14, fnum(Ww) + ' m');
    return paper(sheet(u, inner), 'FIGURE 7-A · TILE LAYOUT — ' + cap);
  }

  /* 10 · STAIRCASE — stringer elevation */
  function stairs(i, r) {
    var u = i.uid, inner = '';
    if (!i.rise || !r.steps) return awaiting('Enter floor-to-floor rise');
    var p = r.run / r.steps;                    // effective pitch
    var f = fit(r.run + 1.6, i.rise + 0.5, X0, X1, Y0, Y1 - 26);
    var s = f.s, x0 = f.ox + 0.6 * s, yB = f.oy + 0.25 * s + i.rise * s;
    var pts = [[x0, yB]];
    for (var k = 1; k <= r.steps; k++) {
      pts.push([x0 + (k - 1) * p * s, yB - k * i.riser * s]);
      pts.push([x0 + k * p * s, yB - k * i.riser * s]);
    }
    var top = pts[pts.length - 1];
    inner += pg(pts.concat([[top[0], top[1] - 0.38 * s], [x0, yB - 0.38 * s]]), '#d9a05b', '#8a6d00', 1);
    inner += rc(top[0], top[1] - 0.17 * s, Math.max(90, 0.9 * s), 0.17 * s, 'url(#h2-' + u + ')'); // upper landing
    inner += tx(top[0] + 45, top[1] - 2, 'floor line', 'm');
    inner += ln(X0 - 20, yB, x0 + r.run * s + 60, yB, '#8a7f68', 1.4);
    // nosing dots
    for (var q = 1; q <= r.steps; q++) inner += '<circle cx="' + r2(x0 + q * p * s) + '" cy="' + r2(yB - q * i.riser * s) + '" r="2.4" fill="#8a6d00"/>';
    // labels on first step
    inner += tx(x0 - 8, yB - i.riser * s / 2, 'r = ' + fnum(i.riser * 100, 1) + ' cm', 'd', 'end');
    inner += tx(x0 + p * s / 2, yB - 10, 'eff ' + fnum(p) + ' m', 'd', 'middle');
    // angle arc
    var ang = Math.atan2(i.rise, r.run);
    var ax = x0 + 46, ay = yB;
    inner += '<path d="M ' + r2(x0 + 56) + ' ' + r2(yB) + ' A 56 56 0 0 0 ' + r2(x0 + 56 * Math.cos(ang)) + ' ' + r2(yB - 56 * Math.sin(ang)) + '" fill="none" stroke="#a05a2c" stroke-width="1"/>';
    inner += tx(x0 + 74, yB - 12, fnum(r.angle, 1) + '°', 'd');
    inner += dimH(x0, x0 + r.run * s, yB + 22, 'run ' + fnum(r.run) + ' m');
    inner += dimV(yB - i.rise * s, yB, x0 - 26, 'rise ' + fnum(i.rise) + ' m');
    inner += badge(X1 - 210, Y0 - 2, r.steps + ' risers @ ' + fnum(i.riser * 100, 1) + ' cm');
    inner += tx(X1 - 200, 48, 'stringer = √(run² + rise²)', 'm');
    inner += tx(X1 - 200, 63, '= ' + fnum(r.stringer) + ' m (' + fnum(r.stringerFt) + ' ft)', 't');
    return paper(sheet(u, inner), 'FIGURE 9-A · STAIR ELEVATION — Table 9-1, Illustration 9-3');
  }

  /* 11 · FILL — compact vs loose section */
  function fill(i, r) {
    var u = i.uid, inner = '';
    if (!i.D) return awaiting('Enter fill depth');
    var f = fit(7, Math.max(i.D * (1 + r.pct), i.D) + 0.4, X0, X1, Y0, 218);
    var s = f.s, yG = f.oy + 0.3 * s + (i.D * (1 + r.pct)) * s;
    var w = 2.6 * s;
    var xA = f.ox + 0.4 * s, xB = f.ox + 3.8 * s;
    inner += ln(X0 - 20, yG, X1 + 20, yG, '#8a7f68', 1.4);
    inner += rc(xA, yG - i.D * s, w, i.D * s, 'url(#hatch-' + u + ')');
    inner += tx(xA + w / 2, yG + 16, 'compact', 'd', 'middle');
    inner += tx(xA + w / 2, yG - i.D * s / 2 + 4, fnum(r.compact) + ' cu.m', 't', 'middle');
    inner += dimV(yG - i.D * s, yG, xA - 12, fnum(i.D) + ' m');
    inner += rc(xB, yG - i.D * (1 + r.pct) * s, w, i.D * (1 + r.pct) * s, 'url(#h2-' + u + ')', '#8a6d00', 1, 'stroke-dasharray="4 3"');
    inner += tx(xB + w / 2, yG + 16, 'loose to order', 'd', 'middle');
    inner += tx(xB + w / 2, yG - i.D * (1 + r.pct) * s / 2 + 4, fnum(r.loose) + ' cu.m', 't', 'middle');
    inner += dimV(yG - i.D * (1 + r.pct) * s, yG, xB - 12, fnum(i.D * (1 + r.pct)) + ' m');
    inner += '<path d="M ' + r2(xA + w + 6) + ' ' + r2(yG - i.D * s / 2) + ' L ' + r2(xB - 6) + ' ' + r2(yG - i.D * s / 2 - i.D * r.pct * s / 2) + '" stroke="#a05a2c" stroke-width="1.4" marker-end="none"/>';
    inner += badge(X1 - 130, Y0 - 2, '+' + fnum(r.pct * 100, 0) + '% ' + (i.kind === 'earth' ? 'earthfill' : i.kind === 'earthSand' ? 'earth & sand' : 'selected borrow'));
    return paper(sheet(u, inner), 'FIGURE 11-A · FILL SECTION — Table 11-11 compaction allowance');
  }

  /* 12 · ROOM 3D — isometric view, explicit far→near painter order */
  function room3d(i, r) {
    var u = i.uid, inner = '';
    if (!i.L || !i.W || !i.H) return awaiting('Enter room dimensions');
    var A = Math.PI / 6, c = Math.cos(A), s = Math.sin(A);
    var o = i.roofOn ? i.o : 0, xm = -o, xM = i.L + o, zA = -o, zB = i.W + o, zR = i.W / 2, rise = i.roofOn ? i.rise : 0;
    var top = i.H + rise;
    var sc = Math.min(470 / Math.max(1e-6, (i.L + i.W) * c), 225 / Math.max(1e-6, (i.L + i.W) * s * 0.5 + top));
    function pt(x, y, z) { return [320 + ((x - z) * c - (i.L - i.W) * c / 2) * sc, 252 + ((x + z) * s * 0.5 - y - (i.L + i.W) * s * 0.25 + top / 2) * sc]; }
    function fq(pts, fill, st, sw) { return pg(pts.map(function (p) { return pt(p[0], p[1], p[2]); }), fill, st, sw == null ? 1.2 : sw); }
    // far walls, then floor, far roof, near walls (+openings), near roof
    inner += fq([[i.L, 0, i.W], [i.L, i.H, i.W], [0, i.H, i.W], [0, 0, i.W]], '#ded6c0');
    inner += fq([[i.L, 0, 0], [i.L, i.H, 0], [i.L, i.H, i.W], [i.L, 0, i.W]], '#cfc6b0');
    inner += fq([[0, 0, 0], [i.L, 0, 0], [i.L, 0, i.W], [0, 0, i.W]], '#f1ecdd');
    if (i.roofOn) {
      inner += fq([[xM, i.H, zA], [xM, i.H, zB], [xM, i.H + rise, zR]], '#e7e2d6');      // far gable
      inner += fq([[xm, i.H, zB], [xM, i.H, zB], [xM, i.H + rise, zR], [xm, i.H + rise, zR]], '#b34814'); // far slope
    }
    inner += fq([[0, 0, i.W], [0, i.H, i.W], [0, i.H, 0], [0, 0, 0]], '#efe9da');          // near wall z=0? (side)
    inner += fq([[0, 0, 0], [0, i.H, 0], [i.L, i.H, 0], [i.L, 0, 0]], '#f5f0e2');          // near wall x=0
    if (i.doorN > 0) {
      var dz = Math.max(i.W / 2 - i.doorW / 2, 0.2);
      inner += fq([[0, 0, dz], [0, i.doorH, dz], [0, i.doorH, dz + i.doorW], [0, 0, dz + i.doorW]], '#8a7f68', '#3d3831', 1.4);
      var dp = pt(0, i.doorH + 0.1, dz + i.doorW / 2);
      inner += tx(dp[0], dp[1], 'door', 'd', 'middle');
    }
    for (var k = 0; k < i.winN; k++) {
      var wx = i.L * (k + 1) / (i.winN + 1), wy = Math.min(0.9, i.H * 0.35);
      inner += fq([[wx - i.winW / 2, wy, 0], [wx - i.winW / 2, wy + i.winH, 0], [wx + i.winW / 2, wy + i.winH, 0], [wx + i.winW / 2, wy, 0]], '#cfe0ee', '#3d3831', 1.2);
    }
    if (i.roofOn) {
      inner += fq([[xm, i.H, zA], [xm, i.H, zB], [xm, i.H + rise, zR]], '#e7e2d6');      // near gable
      inner += fq([[xm, i.H, zA], [xM, i.H, zA], [xM, i.H + rise, zR], [xm, i.H + rise, zR]], '#c0440e'); // near slope
    }
    var a = pt(i.L / 2, 0, 0); inner += tx(a[0], a[1] + 16, fnum(i.L) + ' m', 'd', 'middle');
    var b = pt(0, 0, i.W); inner += tx(b[0] - 26, b[1] + 4, fnum(i.W) + ' m', 'd', 'end');
    inner += badge(X1 - 170, Y0 - 2, fnum(r.area, 1) + ' sq.m floor · H ' + fnum(i.H) + ' m');
    inner += tx(X0, 316, 'Walls: ' + fnum(r.wallArea, 1) + ' sq.m · volume ' + fnum(r.volume, 1) + ' cu.m · perimeter ' + fnum(r.perimeter, 1) + ' m', 'm');
    return paper(sheet(u, inner), 'FIGURE R-A · ROOM — ISOMETRIC VIEW' + (i.roofOn ? ' · ' + fnum(i.pitch, 0) + '° GABLE ROOF' : ''));
  }

  /* 13 · FLOOR PLAN — top-down, openings & roof overhang */
  function plan(i, r) {
    var u = i.uid, inner = '';
    if (!i.L || !i.W) return awaiting('Enter room dimensions');
    var f = fit(i.L + 1.2, i.W + 1.2, X0, X1, Y0, 230), s = f.s;
    var x = f.ox + 0.6 * s, y = f.oy + 0.6 * s, w = i.L * s, h = i.W * s, t = Math.max(0.1 * s, 6);
    inner += rc(x - t, y - t, w + 2 * t, h + 2 * t, '#f5f0e2');
    inner += rc(x, y, w, h, '#fdfcf7');
    if (i.roofOn) inner += rc(x - i.o * s, y - i.o * s, w + 2 * i.o * s, h + 2 * i.o * s, 'none', '#a05a2c', 1, 'stroke-dasharray="5 4"');
    // door gap + swing arc on the bottom wall
    var dx = x + w / 2 - i.doorW * s / 2;
    inner += rc(dx, y + h - t, i.doorW * s, t, '#fdfcf7', 'none', 0);
    inner += ln(dx, y + h, dx, y + h + t, '#3d3831', 1.2) + ln(dx + i.doorW * s, y + h, dx + i.doorW * s, y + h + t, '#3d3831', 1.2);
    inner += '<path d="M ' + r2(dx) + ' ' + r2(y + h + t) + ' A ' + r2(i.doorW * s) + ' ' + r2(i.doorW * s) + ' 0 0 0 ' + r2(dx) + ' ' + r2(y + h + t - i.doorW * s) + '" fill="none" stroke="#a05a2c" stroke-width="1"/>';
    inner += ln(dx, y + h + t - i.doorW * s, dx + i.doorW * s, y + h + t, '#3d3831', 1.2);
    // windows: gaps with sill lines on top wall
    for (var k = 0; k < i.winN; k++) {
      var cx = x + w * (k + 1) / (i.winN + 1);
      inner += rc(cx - i.winW * s / 2, y - t, i.winW * s, t, '#fdfcf7', 'none', 0);
      inner += ln(cx - i.winW * s / 2, y - t / 2, cx + i.winW * s / 2, y - t / 2, '#5a7d9a', 2);
      inner += ln(cx - i.winW * s / 2, y - t / 4, cx + i.winW * s / 2, y - t / 4, '#5a7d9a', 0.8);
    }
    inner += tx(x + w / 2, y + h / 2 + 4, fnum(r.area, 1) + ' sq.m', 't', 'middle');
    inner += dimH(x, x + w, y + h + t + 16, fnum(i.L) + ' m');
    inner += dimV(y, y + h, x - t - 12, fnum(i.W) + ' m');
    inner += badge(X1 - 170, Y0 - 2, i.doorN + ' door · ' + i.winN + ' windows');
    return paper(sheet(u, inner), 'FIGURE R-B · FLOOR PLAN' + (i.roofOn ? ' — dashed: roof overhang ' + fnum(i.o) + ' m' : ''));
  }

  /* 14 · PVC PANELING — elevation with furring & panel joints */
  function pvc(i, r) {
    var u = i.uid, inner = '';
    if (!i.Lw || !i.Hw) return awaiting('Enter wall area or dimensions');
    var f = fit(i.Lw, i.Hw, X0, X1, Y0, 224), w = i.Lw * f.s, h = i.Hw * f.s, x = f.ox, y = f.oy;
    inner += rc(x, y, w, h, '#f7f3ea');
    for (var k = 1; k * 0.4 * f.s < w; k++) inner += ln(x + k * 0.4 * f.s, y + 3, x + k * 0.4 * f.s, y + h - 3, '#b98a4d', 1);
    var pw = i.panelW * f.s;
    if (pw >= 5) for (var j = 1; j * pw < w; j++) inner += ln(x + j * pw, y, x + j * pw, y + h, '#8a7f68', 0.9);
    inner += rc(x + 2, y + 2, w - 4, h - 4, 'none', '#e8a020', 2.4);
    inner += tx(x + w / 2, y + h / 2 + 4, 'PVC panels ' + fnum(i.panelW, 2) + ' × ' + fnum(i.panelH, 2) + ' m · furring @ 0.40 m', 'm', 'middle');
    inner += dimH(x, x + w, y + h + 14, fnum(i.Lw) + ' m');
    inner += dimV(y, y + h, x - 14, fnum(i.Hw) + ' m');
    inner += badge(x, Y0 - 2, fnum(r.panels, 0) + ' panels (+10%)');
    inner += badge(x + 160, Y0 - 2, fnum(r.furringPcs, 0) + ' furring 5 m');
    inner += tx(x + 320, Y0 - 2 + 15, 'trim ' + fnum(r.trimLinM, 1) + ' lin.m', 'm');
    return paper(sheet(u, inner), 'FIGURE F-A · PVC WALL PANELING ELEVATION');
  }

  /* 15 · METAL CLADDING — elevation with girts & screws */
  function metalclad(i, r) {
    var u = i.uid, inner = '';
    if (!i.Lw || !i.Hw) return awaiting('Enter wall area or dimensions');
    var f = fit(i.Lw, i.Hw, X0, X1, Y0, 224), w = i.Lw * f.s, h = i.Hw * f.s, x = f.ox, y = f.oy;
    inner += rc(x, y, w, h, '#eef2f6');
    for (var k = 1; k * 0.6 * f.s < h; k++) {
      var gy = y + k * 0.6 * f.s;
      inner += ln(x + 2, gy, x + w - 2, gy, '#b58900', 1.4);
      for (var j = 1; j * 22 < w; j++) inner += '<circle cx="' + r2(x + j * 22) + '" cy="' + r2(gy) + '" r="1.7" fill="#c0440e"/>';
    }
    for (var m = 1; m * (i.sheetW * f.s) < w; m++) inner += ln(x + m * i.sheetW * f.s, y, x + m * i.sheetW * f.s, y + h, '#5a7d9a', 1);
    inner += tx(x + w / 2, y + h / 2 + 4, 'sheets ' + fnum(i.sheetW, 2) + ' m wide · girts @ 0.60 m · 8 screws/sq.m', 'm', 'middle');
    inner += dimH(x, x + w, y + h + 14, fnum(i.Lw) + ' m');
    inner += dimV(y, y + h, x - 14, fnum(i.Hw) + ' m');
    inner += badge(x, Y0 - 2, fnum(r.sheets, 0) + ' sheets (+8%)');
    inner += badge(x + 150, Y0 - 2, fnum(r.framePcs, 0) + ' framing 6 m');
    return paper(sheet(u, inner), 'FIGURE F-B · METAL CLADDING ELEVATION — girts & tek screws');
  }

  /* 16 · SEPTIC VAULT — plan of the book's 10-person vault */
  function septic(i, r) {
    var u = i.uid, inner = '';
    if (!i.n) return awaiting('Set the number of vaults');
    var f = fit(2.80, 1.50, 96, 520, 62, 214), s = f.s;
    var w = 2.80 * s, h = 1.50 * s, x = f.ox, y = f.oy, t = Math.max(0.15 * s, 7);
    inner += rc(x, y, w, h, '#ece6d6');                                  // CHB walls
    inner += rc(x + t, y + t, w - 2 * t, h - 2 * t, '#fdfcf7');
    var xd = x + 1.60 * s;                                                // digestion | leaching
    inner += rc(xd, y + t, t, h - 2 * t, '#e2d8bf');
    // gravel bed in the leaching chamber
    var gx = xd + t + 6, gw = x + w - t - gx - 6, gy = y + t + 8, gh = h - 2 * t - 16;
    for (var gy2 = gy; gy2 < gy + gh; gy2 += 13) {
      for (var gx2 = gx + ((gy2 - gy) % 26 ? 8 : 0); gx2 < gx + gw; gx2 += 16) {
        inner += '<circle cx="' + r2(gx2) + '" cy="' + r2(gy2) + '" r="1.6" fill="#b9ad8f"/>';
      }
    }
    // inlet / outlet stubs
    inner += ln(x, y + h / 2, x - 26, y + h / 2, '#3d3831', 3) + badge(x - 74, y + h / 2 - 30, 'INLET');
    inner += ln(x + w, y + h / 2, x + w + 26, y + h / 2, '#3d3831', 3) + badge(x + w + 34, y + h / 2 - 30, 'OUTLET');
    // handholes along the cover
    [0.30, 0.62].forEach(function (p) { inner += rc(x + t + (xd - x - t) * p, y + 3, 16, 10, '#c9bfa6'); });
    [0.25, 0.55, 0.82].forEach(function (p) { inner += rc(xd + t + (x + w - t - xd - t) * p, y + 3, 16, 10, '#c9bfa6'); });
    inner += tx((x + t + xd) / 2, y + h / 2 + 4, 'DIGESTION', 'm', 'middle');
    inner += tx((xd + t + x + w - t) / 2, y + h / 2 + 4, 'LEACHING', 'm', 'middle');
    inner += dimH(x, x + w, y + h + 22, '2.80 m');
    inner += dimV(y, y + h, x - 46, '1.50 m');
    inner += dimH(x, xd, y - 14, '1.60 m');
    inner += badge(X1 - 176, Y0 - 2, r.n + ' vault' + (r.n > 1 ? 's' : '') + ' · 185 CHB each');
    inner += tx(X0, 316, 'Walls & slab: 150 mm CHB · Class A concrete · 10 mm bars bothways', 'm');
    return paper(sheet(u, inner), 'FIGURE I-A · 10-PERSON SEPTIC VAULT — PLAN (Tagayun, Section I)');
  }

  /* 17 · DRAINAGE PIPE RUN — 1.00 m pipes, straight run */
  function drain(i, r) {
    var u = i.uid, inner = '';
    if (!i.len) return awaiting('Enter the drainage run length');
    var x0 = 118, x1 = 512, yL = 128, yR = 146, top = 7;
    // building at the upstream end
    inner += rc(x0 - 64, yL - 62, 54, 62, '#f1ecdd');
    inner += pg([[x0 - 74, yL - 62], [x0 - 37, yL - 92], [x0, yL - 62]], '#b34814');
    inner += tx(x0 - 37, yL - 30, 'BLDG', 'm', 'middle');
    // pipe barrel with joints
    inner += pg([[x0, yL - top], [x1, yR - top], [x1, yR + top], [x0, yL + top]], '#cfd6df', '#3d3831', 1.2);
    var step = (x1 - x0) / Math.max(r.pcs, 1);
    if (step > 6) for (var k = 1; k < r.pcs; k++) {
      var jx = x0 + step * k, jy = yL + (yR - yL) * k / r.pcs;
      inner += ln(jx, jy - top, jx, jy + top, '#4a5560', 1);
    }
    // catch basin at the downstream end
    inner += rc(x1 + 8, yR - 4, 42, 46, '#ece6d6');
    inner += ln(x1 + 8, yR - 4, x1 + 50, yR + 42, '#8a7f68', 1) + ln(x1 + 50, yR - 4, x1 + 8, yR + 42, '#8a7f68', 1);
    inner += tx(x1 + 29, yR + 62, 'CATCH BASIN', 'm', 'middle');
    // slope hint
    inner += tx((x0 + x1) / 2, yL - 26, 'fall →', 'd', 'middle');
    inner += dimH(x0, x1, yR + 78, fnum(i.len) + ' m run');
    inner += badge(X1 - 200, Y0 - 2, r.pcs + ' pcs ' + fnum(i.dia * 1000, 0) + ' mm ⌀ × 1.00 m');
    inner += tx(X0, 316, 'One pipe per metre; any fraction of a metre is rounded up to one pipe.', 'm');
    return paper(sheet(u, inner), 'FIGURE I-B · CONCRETE DRAINAGE PIPE RUN — ' + fnum(i.len) + ' m (' + (i.dia * 1000) + ' mm)');
  }

  /* 18 · DOOR — elevation with frame & optional transom */
  function door(i, r) {
    var u = i.uid, inner = '';
    if (!i.W || !i.H) return awaiting('Enter door width and height');
    var tr = !!i.transom, th = tr ? (i.t || 0) : 0;
    var fr = r.frame || {}, fd = r.flush || {};
    var f = fit(i.W, i.H + th, 150, 420, 46, 228);
    var w = i.W * f.s, h = i.H * f.s, ht = th * f.s, x = f.ox, y = f.oy + ht;
    var ft = Math.max(0.07 * f.s, 6);
    inner += rc(x - 2 * ft, y - ht - 2 * ft, w + 4 * ft, h + ht + 4 * ft, '#efe9da'); // wall opening
    if (tr) {
      inner += rc(x, y - ht, w, ht, '#dfe8ef', '#3d3831', 1.1);
      inner += ln(x, y - 2 * ft, x + w, y - 2 * ft, '#8a7f68', 2);                  // transom sill
      inner += tx(x + w / 2, y - ht / 2 + 4, 'TRANSOM ' + fnum(th) + ' m', 'm', 'middle');
    }
    inner += rc(x, y, w, h, '#d9a05b', '#5b4632', 1.4);
    inner += rc(x + ft, y + ft, w - 2 * ft, h - 2 * ft, '#e2b273', '#8a6d3b', 1);
    inner += rc(x + ft * 2.4, y + ft * 2.4, w - ft * 4.8, h - ft * 4.8, 'none', '#b9854a', 1);
    [0.18, 0.5, 0.82].forEach(function (p) { inner += rc(x - ft * 0.7, y + h * p - 3, ft * 0.7, 6, '#8d8d8d', '#4a4a4a', 0.8); });
    inner += '<circle cx="' + r2(x + w - ft * 2.2) + '" cy="' + r2(y + h * 0.5) + '" r="3.2" fill="#6b5a37"/>';
    inner += dimH(x, x + w, y + h + 24, 'W = ' + fnum(i.W) + ' m');
    inner += dimV(y, y + h, x - 2 * ft - 16, 'H = ' + fnum(i.H) + ' m');
    if (tr) inner += dimV(y - ht, y, x + w + 2 * ft + 16, 't = ' + fnum(th) + ' m');
    inner += badge(X1 - 220, Y0 - 2, (i.qty || 1) + ' door' + ((i.qty || 1) > 1 ? 's' : '') + ' · ' + fnum(fr.bf) + ' bd.ft frame');
    inner += tx(X0, 300, 'Frame: ' + (tr ? '2 × (H + t + W + .38) = ' + fnum(fr.lenM) + ' m → ' + fr.ft + ' ft' : '2H + W + .45 = ' + fnum(fr.lenM) + ' m → ' + fr.ft + ' ft') +
      ' · nails ' + fnum(fr.nailKg, 2) + ' kg @ ' + fr.nailRate + ' kg/m', 'm');
    inner += tx(X0, 316, 'Leaf: 3.3 + 8.5 bd.ft moulding & framing · 2 plywood · 0.120 kg 10d · 0.122 kg 3d · 1 pint glue · 3 pairs hinges · 1 lockset', 'm');
    return paper(sheet(u, inner), 'FIGURE G-11 · FLUSH DOOR — ' + fnum(i.W) + ' × ' + fnum(i.H) + ' m' + (tr ? ' with transom' : '') + ' (Tagayun, Section G)');
  }

  /* 19 · JALOUSIE WINDOW — slats by the book's standard heights */
  function jalousie(i, r) {
    var u = i.uid, inner = '';
    if (!i.W || !r.height) return awaiting('Choose a slat count and window width');
    var f = fit(i.W, r.height, 150, 430, 48, 226);
    var w = i.W * f.s, h = r.height * f.s, x = f.ox, y = f.oy;
    var ft = Math.max(0.06 * f.s, 6), innerX = x + ft, innerW = w - 2 * ft;
    inner += rc(x, y, w, h, '#ece6d6', '#3d3831', 1.3);
    inner += rc(innerX, y + ft, innerW, h - 2 * ft, '#f3eee0');
    var n = Math.max(r.slatCount, 1);
    for (var k = 0; k < n; k++) {
      var sy = y + ft + (h - 2 * ft) * (k + 0.5) / n;
      inner += ln(innerX, sy, innerX + innerW, sy, '#8fa4b5', 2.2);
      inner += ln(innerX, sy + 2.5, innerX + innerW, sy + 2.5, '#d7e0e7', 1.2);
    }
    inner += tx(x + w / 2, y + h + 30, fnum(i.slatMm || r.slatMm, 0) + ' mm slats × ' + n, 'd', 'middle');
    inner += rc(x + w + 4, y + h / 2 - 14, 9, 28, '#cfd6df', '#4a5560', 1);
    inner += ln(x + w + 8, y + h / 2, x + w + 26, y + h / 2 + 10, '#4a5560', 2.4);
    inner += '<circle cx="' + r2(x + w + 28) + '" cy="' + r2(y + h / 2 + 11) + '" r="4" fill="#8a6d3b"/>';
    inner += tx(x + w + 22, y + h / 2 + 34, 'operator', 'm');
    inner += dimH(x, x + w, y + h + 12, 'W = ' + fnum(i.W) + ' m');
    inner += dimV(y, y + h, x - 18, 'H = ' + fnum(r.height) + ' m');
    inner += badge(X1 - 210, Y0 - 2, r.slats + ' slats · ' + r.qty + ' window' + (r.qty > 1 ? 's' : ''));
    inner += tx(X0, 300, 'Standard height for ' + n + ' × ' + fnum(i.slatMm || r.slatMm, 0) + ' mm slats: ' + fnum(r.height) + ' m (Fig. G-4/G-5)', 'm');
    inner += tx(X0, 316, 'Parts: head, jambs, sill, mouldings · ' + r.operators + ' pair operators · ' + r.clips + ' metal clips · glass ' + fnum(r.glassArea) + ' sq.m flat', 'm');
    return paper(sheet(u, inner), 'FIGURE G-3 · JALOUSIE WINDOW — ' + fnum(i.W) + ' × ' + fnum(r.height) + ' m (' + (i.slatMm || r.slatMm) + ' mm slats)');
  }

  /* 20 · NAILS & BOLTS — stud wall, floor joists, truss */
  function nails(i, r) {
    var u = i.uid, inner = '';
    var hasWall = i.studs > 0 && i.height > 0, hasTruss = i.trussQty > 0;
    if (!hasWall && !hasTruss && !(r.totalKg > 0)) return awaiting('Enter studs, joists or truss quantities');
    if (hasWall) {
      var f = fit(3.6, i.height, 60, 300, 52, 200);
      var w = 3.4 * f.s, h = i.height * f.s, x = f.ox + 10, y = f.oy;
      inner += rc(x, y, w, 8, '#c8924f');                                  // top plate
      inner += rc(x, y + h - 8, w, 8, '#c8924f');                          // bottom plate
      var Vs = Math.max(Math.round(i.studs), 2), step = w / (Vs - 1);
      for (var k = 0; k < Vs; k++) {
        var sx = x + k * step - 3;
        inner += rc(sx, y + 8, 6, h - 16, '#d9a05b', '#8a6d3b', 0.8);
        inner += '<circle cx="' + r2(sx + 3) + '" cy="' + r2(y + 14) + '" r="1.5" fill="#4a4a4a"/>';
        inner += '<circle cx="' + r2(sx + 3) + '" cy="' + r2(y + h - 14) + '" r="1.5" fill="#4a4a4a"/>';
      }
      inner += dimV(y, y + h, x - 16, fnum(i.height) + ' m');
      inner += tx(x + w / 2, y + h + 22, Vs + ' studs · 10d nails', 'd', 'middle');
      if (i.joists > 0) {
        inner += rc(x, y + h + 34, w, 7, '#c8924f');
        var Jn = Math.min(Math.round(i.joists), 10), js = w / Jn;
        for (var j = 0; j < Jn; j++) {
          inner += ln(x + j * js, y + h + 34, x + j * js, y + h + 55, '#8a6d3b', 1.4);
          if (i.bridging > 0 && j < Jn - 1) inner += ln(x + j * js, y + h + 41, x + (j + 1) * js, y + h + 52, '#5a7d9a', 1.2);
        }
        inner += tx(x + w / 2, y + h + 70, Jn + ' floor joists · 20d nails', 'd', 'middle');
      }
    }
    if (hasTruss) {
      var tx0 = 360, tw = 190, ty = 196;
      var tri = [[tx0, ty], [tx0 + tw, ty], [tx0 + tw / 2, ty - 120]];
      inner += pg(tri, '#f1ecdd', '#5b4632', 1.6);
      inner += ln(tx0 + tw / 2, ty, tx0 + tw / 2, ty - 120, '#8a6d3b', 1.4);
      inner += ln(tx0 + tw / 4, ty - 60, tx0 + 3 * tw / 4, ty - 60, '#8a6d3b', 1.2);
      inner += ln(tx0 + tw / 2, ty - 60, tx0, ty, '#8a6d3b', 1.1) + ln(tx0 + tw / 2, ty - 60, tx0 + tw, ty, '#8a6d3b', 1.1);
      [[tx0, ty], [tx0 + tw, ty], [tx0 + tw / 2, ty - 120], [tx0 + tw / 2, ty - 60]].forEach(function (p) {
        inner += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="3.6" fill="#cfd6df" stroke="#4a5560" stroke-width="1.3"/>';
      });
      inner += badge(tx0 - 10, ty - 158, i.truss + ' × ' + i.trussQty + ' truss');
      inner += tx(tx0 + tw / 2, ty + 20, 'nails ' + (r.tr ? r.tr.nails : 0) + ' pcs · bolts ' + (r.tr ? r.tr.bolts : 0) + ' pcs', 'd', 'middle');
    }
    inner += badge(X1 - 220, Y0 - 2, fnum(r.totalKg, 2) + ' kg nails + truss bolts');
    inner += tx(X0, 310, '10d studs 0.027 kg/m · 20d joists 0.0349/support · bridging 0.0698 · 8d T&G flooring 0.0029 per board-joist crossing', 'm');
    return paper(sheet(u, inner), 'FIGURE E-3 · NAILS & BOLTS — stud wall, floor framing and Howe truss (Tagayun, Section E)');
  }

  /* 21 · MEMBER — painted girth & length */
  function member(i, r) {
    var u = i.uid, inner = '';
    var A = +i.a || 0, B = +i.b || 0, L = +i.L || 0;
    if (!(A > 0) || !(L > 0)) return awaiting('Enter the member section and length');
    var shape = i.shape || 'rect';
    var maxD = Math.max(A, B, 0.01), s = 104 / maxD;
    var cx = 150, cy = 140;
    if (shape === 'circle') {
      var cr = A * s / 2;
      inner += '<circle cx="' + cx + '" cy="' + cy + '" r="' + r2(cr) + '" fill="#ece6d6" stroke="#b34814" stroke-width="4"/>';
      if (i.sides === 3) inner += '<path d="M ' + r2(cx - cr) + ' ' + cy + ' A ' + r2(cr) + ' ' + r2(cr) + ' 0 0 1 ' + r2(cx + cr) + ' ' + cy + '" fill="none" stroke="#fdfcf7" stroke-width="5"/>';
      inner += tx(cx, cy + 4, '⌀ ' + fnum(A) + ' m', 'd', 'middle');
      inner += tx(cx, cy + cr + 18, i.sides === 3 ? 'half exposed' : 'all round', 'm', 'middle');
    } else {
      var sw = (shape === 'square' ? A : A) * s, sh = (shape === 'square' ? A : B) * s;
      var x0 = cx - sw / 2, y0 = cy - sh / 2;
      inner += rc(x0, y0, sw, sh, '#ece6d6', '#b34814', 4);
      if (i.sides === 3) {
        inner += ln(x0 + 2, y0 + 2, x0 + sw - 2, y0 + 2, '#fdfcf7', 5);
        inner += ln(x0 + 2, y0 + 2, x0 + 2, y0 + sh - 2, '#fdfcf7', 5);
        inner += ln(x0 + 2, y0 + sh - 2, x0 + sw - 2, y0 + sh - 2, '#fdfcf7', 5);
      }
      inner += tx(cx, y0 - 8, fnum(A) + ' m', 'd', 'middle');
      inner += tx(x0 + sw + 10, cy + 4, shape === 'square' ? '' : fnum(B) + ' m', 'd');
      inner += tx(cx, y0 + sh + 18, shape === 'square' ? 'square ' + fnum(A) + ' m' : 'section', 'm', 'middle');
    }
    var lw = Math.min(230, Math.max(70, L * 26));
    var ex = 330, ey = 116;
    inner += rc(ex, ey, lw, 30, '#d9a05b', '#5b4632', 1.3);
    inner += rc(ex, ey, lw, 30, 'url(#hatch-' + u + ')', 'none', 0, 'opacity="0.55" stroke="none"');
    inner += dimH(ex, ex + lw, ey + 46, 'L = ' + fnum(L) + ' m');
    inner += tx(ex + lw / 2, ey - 10, (i.pieces || 1) + ' pc' + ((i.pieces || 1) > 1 ? 's' : ''), 'd', 'middle');
    inner += badge(X1 - 190, Y0 - 2, fnum(r.area) + ' sq.m painted');
    inner += tx(X0, 300, 'Girth ' + fnum(r.girth, 2) + ' m (' + (shape === 'circle' ? (i.sides === 3 ? 'πd ÷ 2' : 'πd') : (i.sides === 3 ? (shape === 'square' ? '3a' : '2a + b') : (shape === 'square' ? '4a' : '2(a + b)'))) + ') × ' + fnum(L) + ' m × ' + (i.pieces || 1) + ' pc', 'm');
    inner += tx(X0, 316, 'Painted area fills the Painting tab — add it to the wall area, then the 4-L can coverage applies.', 'm');
    return paper(sheet(u, inner), 'FIGURE 10-A · MEMBER GIRTH — painted area of a beam, post or pipe');
  }

  var api = {
    concrete: concrete, chb: chb, rebar: rebar, lumber: lumber, roofing: roofing,
    paint: paint, forms: forms, scaff: scaff, tiles: tiles, stairs: stairs, fill: fill,
    room3d: room3d, plan: plan, pvc: pvc, metalclad: metalclad, septic: septic, drain: drain,
    door: door, jalousie: jalousie, nails: nails, member: member
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Diagrams = api;
})(typeof window !== 'undefined' ? window : globalThis);
