/* Plumbing Estimator — pure calculation functions.
 * Tables from the Revised National Plumbing Code of the Philippines (RNPCP): 6-4, 6-5, 6-6.1/2/3, 7-2, 7-5, 11-1, 11-2a/b;
 * septic tank method and Table 4-2 from Fajardo, "Plumbing Design and Estimate" (2nd ed.), Ch. 4;
 * Hunter's demand curve, tank and pump practice from the user's design workbook ("all plumbing.xls"). */
(function (root) {
  'use strict';
  function n(v) { v = parseFloat(v); return isFinite(v) && v > 0 ? v : 0; }
  function r2(x) { return Math.round(x * 100) / 100; }
  function up(x, step) { return Math.ceil(x / step - 1e-9) * step; }

  /* Fixtures: ws = water supply fixture units [private, public] (Table 6-5, combined hot & cold),
   * dfu = drainage fixture units [private, public] and trap = trap & trap arm size, mm (Table 7-2).
   * fv: flushometer valve, its supply units come from Table 6-4 instead. wc: counts as a water closet (Table 7-5 notes). */
  var FIX = {
    wc:      { name: 'Water closet, flush tank', ws: [3, 5], dfu: [4, 6], trap: 76, wc: 1 },
    wcEco:   { name: 'Water closet, economical flush', ws: [2.5, 4], dfu: [4, 6], trap: 76, wc: 1 },
    wcValve: { name: 'Water closet, flushometer valve', ws: [0, 0], dfu: [4, 6], trap: 76, wc: 1, fv: 'wc' },
    lav:     { name: 'Lavatory (wash basin)', ws: [1, 2], dfu: [1, 1], trap: 32 },
    shower:  { name: 'Shower (each head)', ws: [2, 4], dfu: [2, 2], trap: 51 },
    tub:     { name: 'Bathtub', ws: [2, 4], dfu: [2, 2], trap: 38 },
    bidet:   { name: 'Bidet', ws: [2, 4], dfu: [2, 2], trap: 38 },
    sink:    { name: 'Kitchen sink / dishwasher', ws: [2, 4], dfu: [2, 3], trap: 38 },
    laundry: { name: 'Laundry tub / clothes washer', ws: [2, 4], dfu: [2, 2], trap: 51 },
    service: { name: 'Service sink', ws: [2, 4], dfu: [3, 3], trap: 51 },
    urinal:  { name: 'Urinal, wall (flush tank)', ws: [3, 3], dfu: [2, 2], trap: 51 },
    urValve: { name: 'Urinal, flushometer valve', ws: [0, 0], dfu: [2, 2], trap: 51, fv: 'ur' },
    fountain:{ name: 'Drinking fountain', ws: [1, 2], dfu: [1, 1], trap: 32 },
    floor:   { name: 'Floor drain', ws: [0, 0], dfu: [2, 2], trap: 51 },
    hose:    { name: 'Hose bibb / sill cock', ws: [3, 5], dfu: [0, 0], trap: 0 }
  };

  // Table 6-4 — flushometer valves: units for 1..4 valves, then +10 (+5) for each valve beyond 5
  function flushometerFU(count, kind) {
    var t = kind === 'ur' ? [0, 20, 35, 45, 53, 58] : [0, 40, 70, 90, 105, 115], add = kind === 'ur' ? 5 : 10;
    count = Math.round(n(count));
    return count <= 5 ? t[count] : t[5] + add * (count - 5);
  }

  /* fixtures = [{ k: key, qty, pub: bool }] → totals of water supply FU (Table 6-5 / 6-4) and DFU (Table 7-2) */
  function loads(fixtures) {
    var ws = 0, dfu = 0, wcs = 0, fv = { wc: 0, ur: 0 }, rows = [];
    fixtures.forEach(function (x) {
      var f = FIX[x.k], q = Math.round(n(x.qty)), p = x.pub ? 1 : 0;
      if (!f || !q) return;
      var w = f.ws[p] * q, d = f.dfu[p] * q;
      if (f.fv) fv[f.fv] += q;
      ws += w; dfu += d; if (f.wc) wcs += q;
      rows.push({ k: x.k, name: f.name, qty: q, pub: !!x.pub, ws: w, dfu: d, trap: f.trap });
    });
    var fvFU = flushometerFU(fv.wc, 'wc') + flushometerFU(fv.ur, 'ur');
    return { rows: rows, ws: r2(ws + fvFU), wsTank: r2(ws), fvFU: fvFU, flushValves: fv.wc + fv.ur, dfu: dfu, wcs: wcs };
  }

  /* Table 6-6 — building supply & branch size and meter size by fixture units, pressure range and developed length (m).
   * Rows: [meter mm, pipe mm, max FU per length column]. Each row is capped so FU never rises with length:
   * the printed 6-6.1 has two misprints (row 25/25 at 213 m reads 9, row 25/32 at 122 m reads 29). */
  var LEN = [12, 18, 24, 30, 46, 61, 76, 91, 122, 152, 183, 213, 244, 274, 305];
  var T66 = {
    low: [ // 207–310 kPa (30–45 psi)
      [19, 13, [6, 5, 4, 3, 2, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0]], [19, 19, [16, 16, 14, 12, 9, 6, 5, 5, 4, 4, 3, 2, 2, 2, 1]],
      [19, 25, [29, 25, 23, 21, 17, 15, 13, 12, 10, 8, 6, 6, 6, 6, 6]], [25, 25, [36, 31, 27, 25, 20, 17, 15, 13, 12, 10, 8, 9, 6, 6, 6]],
      [25, 32, [54, 47, 42, 38, 32, 28, 25, 23, 29, 17, 14, 12, 12, 11, 11]], [38, 32, [78, 68, 57, 48, 38, 32, 28, 25, 21, 18, 15, 12, 12, 11, 11]],
      [38, 38, [150, 124, 105, 91, 70, 57, 49, 45, 36, 31, 26, 23, 21, 20, 20]], [51, 38, [151, 129, 129, 110, 80, 64, 53, 46, 38, 32, 27, 23, 21, 20, 20]],
      [38, 51, [220, 205, 190, 176, 155, 138, 127, 120, 104, 85, 70, 61, 57, 54, 51]], [51, 51, [370, 327, 292, 265, 217, 185, 164, 147, 125, 96, 70, 61, 57, 54, 51]],
      [51, 64, [445, 418, 390, 370, 330, 300, 280, 265, 240, 220, 198, 175, 158, 143, 133]]],
    mid: [ // 317–413 kPa (46–60 psi)
      [19, 13, [7, 7, 6, 5, 4, 3, 2, 2, 1, 1, 1, 0, 0, 0, 0]], [19, 19, [20, 20, 19, 17, 14, 11, 9, 8, 6, 5, 4, 4, 3, 3, 3]],
      [19, 25, [39, 39, 36, 33, 28, 23, 21, 19, 17, 14, 12, 10, 9, 8, 8]], [25, 25, [39, 39, 39, 36, 30, 25, 23, 20, 18, 15, 12, 10, 9, 8, 8]],
      [25, 32, [78, 78, 76, 67, 52, 44, 39, 36, 30, 27, 24, 20, 19, 17, 16]], [38, 32, [78, 78, 78, 78, 66, 52, 44, 39, 33, 29, 24, 20, 19, 17, 16]],
      [38, 38, [151, 151, 151, 151, 128, 105, 90, 78, 62, 52, 42, 38, 35, 32, 30]], [51, 38, [151, 151, 151, 151, 150, 117, 98, 84, 67, 55, 42, 38, 35, 32, 30]],
      [38, 51, [370, 370, 340, 318, 272, 240, 220, 198, 170, 150, 135, 123, 110, 102, 94]], [51, 51, [370, 370, 370, 370, 368, 318, 280, 250, 205, 165, 142, 123, 110, 102, 94]],
      [51, 64, [654, 640, 610, 580, 535, 500, 470, 440, 400, 365, 335, 315, 285, 267, 250]]],
    high: [ // over 413 kPa (over 60 psi)
      [19, 13, [7, 7, 7, 6, 5, 4, 3, 3, 2, 1, 1, 1, 1, 1, 0]], [19, 19, [20, 20, 20, 20, 17, 13, 11, 10, 8, 7, 6, 6, 5, 4, 4]],
      [19, 25, [39, 39, 39, 39, 35, 30, 27, 24, 21, 17, 14, 13, 12, 12, 11]], [25, 25, [39, 39, 39, 39, 38, 32, 29, 26, 22, 18, 14, 13, 12, 12, 11]],
      [25, 32, [78, 78, 78, 78, 74, 62, 53, 47, 39, 31, 26, 25, 23, 22, 21]], [38, 32, [78, 78, 78, 78, 78, 74, 65, 54, 43, 34, 26, 25, 23, 22, 21]],
      [38, 38, [151, 151, 151, 151, 151, 151, 130, 113, 88, 73, 51, 51, 46, 43, 40]], [51, 38, [151, 151, 151, 151, 151, 151, 142, 122, 98, 82, 64, 51, 46, 43, 40]],
      [38, 51, [370, 370, 370, 370, 360, 335, 305, 282, 244, 212, 187, 172, 153, 141, 129]], [51, 51, [370, 370, 370, 370, 370, 370, 370, 340, 288, 245, 204, 172, 153, 141, 129]],
      [51, 64, [654, 654, 654, 654, 654, 650, 610, 570, 510, 460, 430, 404, 380, 356, 329]]]
  };
  Object.keys(T66).forEach(function (k) { T66[k].forEach(function (row) { for (var i = 1; i < row[2].length; i++) row[2][i] = Math.min(row[2][i], row[2][i - 1]); }); });
  var PRESS = { low: '207–310 kPa (30–45 psi)', mid: '317–413 kPa (46–60 psi)', high: 'over 413 kPa (over 60 psi)' };

  function supplySize(fu, lengthM, range) {
    var T = T66[range] || T66.low, L = n(lengthM) || 12, col = -1;
    for (var i = 0; i < LEN.length; i++) if (LEN[i] >= L) { col = i; break; }
    if (col < 0) return { over: true, why: 'developed length over 305 m' };
    for (var j = 0; j < T.length; j++) if (T[j][2][col] >= fu) return { meter: T[j][0], pipe: T[j][1], col: LEN[col], cap: T[j][2][col] };
    return { over: true, why: fu + ' FU is beyond Table 6-6 — size by Appendix A (friction method)' };
  }

  /* Hunter's curve (UPC Appendix A, as in the workbook): fixture units → probable demand, gpm, interpolated */
  var HUNTER = [[0, 0, 0], [6, 5, 27], [8, 6.5, 27], [10, 8, 27], [12, 9.2, 28.6], [14, 10.4, 30.2], [16, 11.6, 31.8], [18, 12.8, 33.4], [20, 14, 35],
    [25, 17, 38], [30, 20, 41], [35, 22.5, 43.8], [40, 24.8, 46.5], [45, 27, 49], [50, 29, 51.5], [60, 32, 55], [70, 35, 58.5], [80, 38, 62],
    [90, 41, 64.8], [100, 43.5, 67.5], [120, 48, 72.5], [140, 52.5, 77.5], [160, 57, 82.5], [180, 61, 87], [200, 65, 91.5], [225, 70, 97],
    [250, 75, 101], [275, 80, 105.5], [300, 85, 110], [400, 105, 126], [500, 125, 142], [750, 170, 178], [1000, 208, 208], [1250, 240, 240],
    [1500, 267, 267], [1750, 294, 294], [2000, 321, 321], [2250, 348, 348], [2500, 375, 375], [2750, 402, 402], [3000, 432, 432],
    [4000, 525, 525], [5000, 593, 593], [6000, 643, 643], [7000, 685, 685], [8000, 718, 718], [9000, 745, 745], [10000, 769, 769]];
  function demandGPM(fu, flushValve) {
    var c = flushValve ? 2 : 1, v = n(fu);
    if (!v) return 0;
    for (var i = 1; i < HUNTER.length; i++) {
      var a = HUNTER[i - 1], b = HUNTER[i];
      if (v <= b[0]) { var lo = i === 1 ? b : a; return r2(i === 1 ? b[c] : a[c] + (v - a[0]) * (b[c] - a[c]) / (b[0] - a[0])); }
    }
    return HUNTER[HUNTER.length - 1][c];
  }

  /* Table 7-5 — drainage and vent capacity by pipe size (mm). Horizontal at 2 % slope; × 0.8 at 1 % (note 5). */
  var DSZ = [32, 38, 51, 65, 76, 102, 127, 152, 203, 254, 305];
  var DV = [1, 2, 16, 32, 48, 256, 600, 1380, 3600, 5600, 8400], DH = [1, 2, 8, 14, 35, 216, 428, 720, 2640, 4680, 8200];
  var DVLEN = [14, 20, 26, 45, 65, 91, 119, 155, 228], VFU = [1, 8, 24, 48, 84, 256, 600, 1380, 3600], VLEN = [14, 18, 37, 55, 65, 91, 119, 155, 228];
  /* vertical: a stack; horizontal: a branch, building drain or sewer. wcs = number of water closets on it.
   * Notes 3–4: no water closet on 51/65 mm; 76 mm takes at most 4 (vertical) or 3 (horizontal) water closets. */
  function drainSize(dfu, wcs, vertical, slope) {
    var cap = vertical ? DV : DH, f = !vertical && n(slope) < 0.02 ? 0.8 : 1, d = n(dfu), w = Math.round(n(wcs));
    for (var i = 0; i < DSZ.length; i++) {
      var s = DSZ[i];
      if (cap[i] * f < d) continue;
      if (w && s < 76) continue;
      if (w > (vertical ? 4 : 3) && s === 76) continue;
      return { size: s, cap: r2(cap[i] * f), maxLen: vertical ? DVLEN[i] || null : null };
    }
    return { size: null, over: true };
  }
  // vent: Table 7-5 vent row for the units and developed length; not under 32 mm nor under half the drain it serves (note)
  function ventSize(dfu, lengthM, drainMm) {
    var d = n(dfu), L = n(lengthM);
    for (var i = 0; i < VFU.length; i++) {
      var s = DSZ[i];
      if (VFU[i] >= d && VLEN[i] >= L && s >= 32 && s >= n(drainMm) / 2) return { size: s, cap: VFU[i], maxLen: VLEN[i] };
    }
    return { size: null, over: true };
  }

  /* Table 11-1 (leaders) and 11-2a/b (horizontal storm drains) — projected roof area, m², at 102 mm/hr (Metro Manila).
   * Both tables are proportional to rainfall, so area at rainfall i = area@102 × 102 / i. 11-2: the printed 279.4 mm row is
   * 304.8 mm (12 in, by its values), and 127 mm/hr in that row of 11-2b reads 349.3 for 3493. */
  var LEADER = [[51, 66.9], [76, 204.4], [102, 427.3], [127, 803.6], [152, 1254.2], [178, 2694.1]];
  var HORZ = { s1: [[76, 76.4], [102, 174.7], [127, 310.3], [152, 497], [203, 1068.4], [254, 1923], [305, 3093.6], [381, 5527.6]],
    s2: [[76, 107.8], [102, 246.2], [127, 438.5], [152, 701.4], [203, 1514.3], [254, 2712.7], [305, 4366.3], [381, 7803.6]] };
  function stormSize(roofM2, rainMm, kind, slope) {
    var t = kind === 'leader' ? LEADER : (n(slope) >= 0.02 ? HORZ.s2 : HORZ.s1), A = n(roofM2), k = 102 / (n(rainMm) || 102);
    for (var i = 0; i < t.length; i++) if (t[i][1] * k >= A) return { size: t[i][0], cap: r2(t[i][1] * k) };
    return { size: null, over: true, cap: r2(t[t.length - 1][1] * k) };
  }
  function leaders(roofM2, rainMm, count) { // split the roof over count leaders
    var c = Math.max(1, Math.round(n(count))), each = n(roofM2) / c, s = stormSize(each, rainMm, 'leader');
    return { each: r2(each), size: s.size, cap: s.cap, over: s.over };
  }

  /* Fajardo Ch. 4-5 — septic tank. Liquid volume per person (Technical Data, p. 92):
   * residential 0.14–0.17 m³; schools, commercial, industrial 0.057–0.086 m³. Minimum 0.90 × 1.50 m, liquid 1.20 m deep
   * (1.50 m for large tanks); width 1.20 m per 100 persons; total length = digestion chamber × 1.5 (leaching well, Fig. 4-9). */
  function septicFajardo(persons, perPerson) {
    var P = n(persons), V = r2(P * n(perPerson));
    var W = Math.max(0.9, up(1.2 * P / 100, 0.05)), D = V > 2 ? 1.5 : 1.2;
    var L = Math.max(1.5, up(V / (W * D), 0.05)), Lw = up(L / 2, 0.05);
    return { V: V, W: r2(W), D: D, L: r2(L), leach: r2(Lw), total: r2(L + Lw), gross: r2(W * D * L) };
  }
  /* Sewage flow method (UPC, used in the workbook and in Fajardo Illus. 4-3): Q = persons × gal/person/day (Table 4-2);
   * V = 1.5 Q up to 1,500 gpd, else 1,125 + 0.75 Q, gallons. (The book prints the constant as 1.125 — a slip for 1,125.) */
  var FLOW = {
    'Single family dwelling': 75, 'Multiple family dwelling (apartment)': 60, 'Small dwelling, seasonal': 50, 'Rooming house': 40, 'Boarding house': 50,
    'Hotel without private bath': 50, 'Hotel with private baths (2 per room)': 60, 'Restaurant (per patron, toilet & kitchen)': 7,
    'Motel with bath, toilet & kitchen': 50, 'Work or construction camp': 50, 'Day school, no cafeteria/gym/showers': 15,
    'Day school with cafeteria, gym & showers': 25, 'Day school with cafeteria only': 20, 'Boarding school': 75, 'Hospital': 150,
    'Institution other than hospital': 75, 'Factory (excl. industrial waste)': 15, 'Luxury residence': 100, 'Store (per toilet room)': 10,
    'Airport (per passenger)': 3
  };
  var GAL_M3 = 264.17;
  function septicFlow(persons, gpd) {
    var Q = n(persons) * n(gpd), V = Q <= 1500 ? 1.5 * Q : 1125 + 0.75 * Q;
    return { Q: r2(Q), Vgal: r2(V), Vm3: r2(V / GAL_M3) };
  }

  /* Tanks and pump (workbook practice): daily use × 1.10; roof tank 1 day, ground/cistern tank 2 days.
   * Pump: brake hp = gpm × head(ft) / (3960 × efficiency), next standard motor size. */
  function tanks(persons, lpd) {
    var day = n(persons) * n(lpd) / 1000, d = r2(up(day * 1.1, 0.1));
    return { daily: r2(day), design: d, roof: d, ground: r2(2 * d) };
  }
  var HP = [0.5, 0.75, 1, 1.5, 2, 3, 5, 7.5, 10, 15, 20, 25, 30, 40, 50];
  function pump(gpm, staticM, frictionPct, residualKPa, eff) {
    var hs = n(staticM), hf = hs * n(frictionPct) / 100, hr = n(residualKPa) / 9.81, H = hs + hf + hr;
    var bhp = n(eff) ? n(gpm) * H * 3.281 / (3960 * n(eff)) : 0, motor = null;
    for (var i = 0; i < HP.length; i++) if (HP[i] >= bhp) { motor = HP[i]; break; }
    return { H: r2(H), Hft: r2(H * 3.281), bhp: r2(bhp), motor: motor, lps: r2(n(gpm) * 0.06309) };
  }

  /* RNPCP Table 4-1 — minimum plumbing facilities. A rule is brackets [[up to n persons, fixtures], …] then +add per every
   * persons beyond the last bracket, or { per: N } (1 per N, rounded up). Totals are per sex unless noted. */
  var EMP = { wcM: { br: [[15, 1], [35, 2], [55, 3]], every: 40, add: 1 }, wcF: { br: [[15, 1], [35, 3], [55, 4]], every: 40, add: 1 },
    ur: { br: [[9, 0], [50, 1]], every: 50, add: 1 }, lav: { per: 40 } };
  var OCC = {
    dwelling: { name: 'Dwelling — per dwelling or apartment unit', units: 1, wc: 1, lav: 1, shower: 1 },
    office: { name: 'Office or public building — employees', wcM: EMP.wcM, wcF: EMP.wcF, ur: EMP.ur, lav: EMP.lav, fountain: 75 },
    school: { name: 'School — staff', wcM: EMP.wcM, wcF: EMP.wcF, ur: { per: 50 }, lav: { per: 40 } },
    industrial: { name: 'Industrial, warehouse, workshop — employees', wcM: { br: [[10, 1], [25, 2], [50, 3], [75, 4], [100, 5]], every: 30, add: 1 },
      wcF: { br: [[10, 1], [25, 2], [50, 3], [75, 4], [100, 5]], every: 30, add: 1 }, lavAll: { br: [[100, 0]], perUpTo: 10, perOver: 15 }, fountain: 75 },
    restaurant: { name: 'Restaurant, pub, lounge — patrons', wcM: { br: [[50, 1], [150, 2], [300, 3]], every: 200, add: 1 }, wcF: { br: [[15, 1], [35, 3], [55, 4]], every: 200, add: 1 },
      ur: { br: [[150, 1]], every: 150, add: 1 }, lav: { br: [[150, 1], [200, 2], [400, 3]], every: 400, add: 1 } },
    assembly: { name: 'Assembly place (theater, hall) — public', wcM: { br: [[100, 1], [200, 2], [400, 3]], every: 500, add: 1 }, wcF: { br: [[50, 3], [100, 4], [200, 8], [400, 11]], every: 300, add: 2 },
      ur: { br: [[100, 1], [200, 2], [400, 3], [600, 4]], every: 500, add: 1 }, lav: { br: [[200, 1], [400, 2], [750, 3]], every: 500, add: 1 }, fountain: 75 },
    dorm: { name: 'Dormitory — school or labor', wcM: { per: 10 }, wcF: { per: 8 }, ur: { per: 25 }, lav: { per: 12 }, shower: 8 },
    ward: { name: 'Hospital ward room — patients', wcAll: 8, lavAll: 10, showerAll: 20 }
  };
  function rule(r, p) {
    p = Math.round(n(p)); if (!r || !p) return 0;
    if (r.per) return Math.ceil(p / r.per);
    var last = r.br[r.br.length - 1];
    for (var i = 0; i < r.br.length; i++) if (p <= r.br[i][0]) return r.br[i][1];
    return last[1] + r.add * Math.ceil((p - last[0]) / r.every);
  }
  function minFixtures(key, males, females, units) {
    var o = OCC[key], M = Math.round(n(males)), F = Math.round(n(females)), T = M + F;
    if (!o) return null;
    if (o.units) { var u = Math.round(n(units)) || 1; return { wc: u, ur: 0, lav: u, shower: u, fountain: 0 }; }
    if (o.wcAll) return { wc: Math.ceil(T / o.wcAll), ur: 0, lav: Math.ceil(T / o.lavAll), shower: Math.ceil(T / o.showerAll), fountain: 0 };
    var lav = o.lavAll ? (T <= 100 ? Math.ceil(T / o.lavAll.perUpTo) : 10 + Math.ceil((T - 100) / o.lavAll.perOver)) : rule(o.lav, M) + rule(o.lav, F);
    return { wc: rule(o.wcM, M) + rule(o.wcF, F), ur: rule(o.ur, M), lav: lav, shower: o.shower ? Math.ceil(T / o.shower) : 0, fountain: o.fountain ? Math.ceil(T / o.fountain) : 0 };
  }

  /* Water friction by Hazen-Williams (C = 150, plastic): h = 10.67 L Q^1.852 / (C^1.852 d^4.87), m; × 9.79 kPa/m (RNPCP 609.6).
   * Inside diameters of PPR PN20 pipe (OD 20/25/32/40/50/63/75 mm), keyed by the nominal sizes used here. */
  var ID_PPR = { 13: 13.2, 19: 16.6, 25: 21.2, 32: 26.6, 38: 33.2, 51: 42, 64: 53 };
  function friction(gpm, sizeMm, lenM, C) {
    var Q = n(gpm) * 0.0000630902, d = (ID_PPR[sizeMm] || n(sizeMm)) / 1000;
    if (!Q || !d) return { kPa: 0, v: 0, hf: 0 };
    var hf = 10.67 * n(lenM) * Math.pow(Q, 1.852) / (Math.pow(C || 150, 1.852) * Math.pow(d, 4.87));
    return { hf: r2(hf), kPa: r2(hf * 9.79), v: r2(Q / (Math.PI * d * d / 4)) };
  }

  var api = { FIX: FIX, OCC: OCC, minFixtures: minFixtures, friction: friction, ID_PPR: ID_PPR, T66: T66, LEN: LEN, PRESS: PRESS, HUNTER: HUNTER, DSZ: DSZ, DV: DV, DH: DH, VFU: VFU, VLEN: VLEN, LEADER: LEADER, HORZ: HORZ, FLOW: FLOW,
    flushometerFU: flushometerFU, loads: loads, supplySize: supplySize, demandGPM: demandGPM, drainSize: drainSize, ventSize: ventSize,
    stormSize: stormSize, leaders: leaders, septicFajardo: septicFajardo, septicFlow: septicFlow, tanks: tanks, pump: pump, r2: r2 };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Plumb = api;
})(this);
