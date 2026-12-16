/* Construction Estimator — pure estimating functions.
 * Methods, tables and mixtures taken from "Simplified Construction Estimate"
 * by Max Fajardo Jr. (Tables 1-2, 2-1; Illustrations 1-1, 2-1; Ch. 3, 4, 6, 10). */
(function (root) {
  'use strict';

  // Table 1-2 — concrete mixture per 1.0 cu.m (sand .50, gravel 1.00 constant)
  var CONCRETE = {
    AA: { prop: '1 : 1.5 : 3', b40: 12.0, b50: 9.5 },
    A:  { prop: '1 : 2 : 4',   b40: 9.0,  b50: 7.0 },
    B:  { prop: '1 : 2.5 : 5', b40: 7.5,  b50: 6.0 },
    C:  { prop: '1 : 3 : 6',   b40: 6.0,  b50: 5.0 }
  };

  // Table 2-1 — mortar & plaster per 1.0 cu.m (sand 1.0 cu.m constant)
  var MORTAR = {
    A: { prop: '1 : 2', b40: 18.0, b50: 14.5 },
    B: { prop: '1 : 3', b40: 12.0, b50: 9.5 },
    C: { prop: '1 : 4', b40: 9.0,  b50: 7.0 },
    D: { prop: '1 : 5', b40: 7.5,  b50: 6.0 }
  };

  // Ch. 3 — steel bar unit weights, kg per linear meter
  var REBAR = { 8: 0.395, 10: 0.617, 12: 0.888, 16: 1.578, 20: 2.466, 25: 3.853, 28: 4.835, 32: 6.316, 36: 7.99 };

  function num(v) { v = parseFloat(v); return isFinite(v) && v > 0 ? v : 0; }
  function ceilBags(v) { return Math.ceil(v - 1e-9); }

  function concrete(volume, cls, bag) {
    var v = num(volume), m = CONCRETE[cls] || CONCRETE.A;
    var bags = v * (bag === 50 ? m.b50 : m.b40);
    return {
      volume: v,
      bags: ceilBags(bags), bagsExact: bags,
      sand: +(v * 0.5).toFixed(3),
      gravel: +(v * 1.0).toFixed(3),
      prop: m.prop, table: 'Table 1-2'
    };
  }

  function mortar(volume, cls, bag) {
    var v = num(volume), m = MORTAR[cls] || MORTAR.B;
    return {
      volume: v,
      bags: ceilBags(v * (bag === 50 ? m.b50 : m.b40)),
      bagsExact: +(v * (bag === 50 ? m.b50 : m.b40)).toFixed(2),
      sand: +(v * 1.0).toFixed(3),
      prop: m.prop, table: 'Table 2-1'
    };
  }

  /* Illustration 2-1 method: blocks by dividing wall into block lengths/heights,
   * laying mortar from bed + vertical joints at 12.5 mm, plaster by area x thickness. */
  function chbWall(o) {
    var L = num(o.length), H = num(o.height), t = num(o.thick) / 100; // block thickness cm -> m
    var net = Math.max(0, L * H - num(o.openArea));                   // wall face less doors & windows
    var raw = net / (0.40 * 0.20);                                    // blocks by exact division
    var blocks = Math.ceil(raw * (1 + num(o.wastage) / 100));
    var courses = H / 0.20;
    var bed = 0.0125 * t * net / 0.20;                                // bed joints: one per course along the laid wall
    var vertical = 0.0125 * t * 0.20 * raw;                           // vertical joints
    var laying = mortar(bed + vertical, o.layCls, o.bag);

    var plaster = null;
    if (o.plasterOn) {
      var area = net * (o.faces === 2 ? 2 : 1);
      plaster = mortar(area * num(o.plasterThick) / 1000, o.plasterCls, o.bag);
      plaster.area = +area.toFixed(2);
    }

    var footing = null;
    if (o.footingOn) {
      footing = concrete(num(o.footT) * num(o.footW) * L, o.footCls, o.bag);
    }

    var out = { rawBlocks: Math.round(raw), blocks: blocks, courses: courses, laying: laying, plaster: plaster, footing: footing };
    // totals by chosen bag size
    var cement = laying.bags, sand = laying.sand;
    [plaster, footing].forEach(function (r) {
      if (r) { cement += r.bags; sand += r.sand; }
    });
    out.totalBags = cement;
    out.totalSand = +sand.toFixed(3);
    if (footing) out.totalGravel = footing.gravel;
    return out;
  }

  function rebar(diameter, length) {
    var kgm = REBAR[diameter] || 0;
    var L = num(length);
    return { kgm: kgm, kg: +(L * kgm).toFixed(2), tieNote: 'No. 16 G.I. tie wire: about 53 m per kg (Ch. 3)' };
  }

  // Sec. 4-7 — board foot = thickness(in) x width(in) x length(ft) / 12
  function lumber(tIn, wIn, lFt, pieces) {
    var bf = (num(tIn) * num(wIn) * num(lFt) / 12) * (num(pieces) || 1);
    return { bf: +bf.toFixed(2), pieces: Math.round(num(pieces) || 1) };
  }

  /* Reverse of the bar weight: pieces to order for a required steel weight.
   * Rounds up — you cannot buy a fraction of a bar. */
  function barsFromKg(kg, len, dia) {
    var per = num(len) * (REBAR[dia] || 0);
    return per > 0 && num(kg) > 0 ? Math.ceil(num(kg) / per) : 0;
  }

  // Ch. 6 / Fig. F-4 — effective width depends on the sheet profile; 0.20 m end lap
  function roofing(span, slope, sheetLen, effW) {
    var e = num(effW);
    if (!(e > 0.1 && e < 3)) e = 0.76;
    var perRow = Math.ceil(num(span) / e);
    var usable = num(sheetLen) - 0.20;               // end lap; a sheet this short covers no slope
    var rows = usable > 0 ? Math.ceil(num(slope) / usable) : 0;
    return { perRow: perRow, rows: rows, total: perRow * rows, effective: +e.toFixed(3), endLap: 0.20 };
  }

  // Ch. 10 — coverage per 4-L can per coat: rough 30 sq.m, semi-rough 35 sq.m; +10% allowance
  function paint(area, surface, coats) {
    var cov = surface === 'semi' ? 35 : 30;
    var a = num(area), c = num(coats) || 1;
    var cans = Math.ceil(a / cov * c * 1.10);
    return { coverage: cov, cans: cans, exact: +(a / cov * c).toFixed(2) };
  }

  /* Ch. 5 — Table 5-2: plywood forms per sq.m lateral area (frame ribs in bd.ft/sq.m) */
  var PLY = { '0.9x1.8': 0.842, '1.2x2.4': 0.488 };
  var RIBS = { 2: 12.71, 3: 18.96 };
  function forms(count, a, b, h, plySize, ribSize) {
    var area = 2 * (num(a) + num(b)) * num(h) * Math.max(0, num(count));
    return {
      area: +area.toFixed(2),
      plywood: Math.round(area * (PLY[plySize] || PLY['1.2x2.4'])),
      ribs: Math.round(area * (RIBS[ribSize] || RIBS[2])),
      ribSize: ribSize || 2
    };
  }

  /* Ch. 5 — Table 5-5: scaffolding/staging lumber in bd.ft
   * Verified by Illustration 5-7 (cols 36m: 252/756/420; beams 51m: 306/238; slab 72 sq.m: 655) */
  var SCAFF = {
    2: { floor: 6.10, colV: 4.67, colH: 21.00, colB: 11.67, beamV: 4.00, beamH: 4.67 },
    3: { floor: 9.10, colV: 7.00, colH: 31.67, colB: 17.50, beamV: 6.00, beamH: 7.00 },
    4: { floor: 12.10, colV: 9.33, colH: 42.22, colB: 23.33, beamV: 8.00, beamH: 9.33 }
  };
  function scaffolding(colCount, colH, beamLen, slabArea, vSize, hSize) {
    var v = SCAFF[vSize] || SCAFF[3], h = SCAFF[hSize] || SCAFF[2];
    var colM = (num(colCount) || 0) * num(colH);
    return {
      colM: +colM.toFixed(2),
      colV: +(colM * v.colV).toFixed(0),
      colH: +(colM * h.colH).toFixed(0),
      colB: +(colM * h.colB).toFixed(0),
      beamV: +(num(beamLen) * v.beamV).toFixed(0),
      beamH: +(num(beamLen) * h.beamH).toFixed(0),
      slab: +(num(slabArea) * v.floor).toFixed(0)
    };
  }

  /* Ch. 7 — Table 7-1: ceramic tiles per sq.m */
  var CERAMIC = {
    '12': { pcs: 10.76, label: '12″ × 12″ glazed' },
    '3': { pcs: 177.78, label: '3″ × 3″ mosaic' },
    '4': { pcs: 100.00, label: '4″ × 4″' },
    '425': { pcs: 85.73, label: '4¼″ × 4¼″' },
    '6': { pcs: 44.44, label: '6″ × 6″' },
    'hex5': { pcs: 480.00, label: '5-point hexagonal' },
    'hex4': { pcs: 190.00, label: '4-point hexagonal' }
  };
  function ceramicTiles(area, size, wastage) {
    var m = CERAMIC[size] || CERAMIC['12'], a = num(area);
    var pcs = a * m.pcs * (1 + num(wastage) / 100);
    return {
      pcs: Math.ceil(pcs), pcsExact: +pcs.toFixed(0), label: m.label,
      paste: +(a * 0.076).toFixed(2),   // Portland cement paste, bags/sq.m
      filler: +(a * 1.0).toFixed(1)     // white cement filler mortar, kg/sq.m
    };
  }

  /* Ch. 7 — Table 7-3: vinyl & rubber tiles, adhesive .042 gal/sq.m */
  function vinylTiles(area, sizeM) {
    var s = num(sizeM) || 0.20, a = num(area);
    return { pcs: Math.ceil(a / (s * s)), adhesive: +(a * 0.042).toFixed(1), label: s + ' m × ' + s + ' m' };
  }

  /* Ch. 7 — Table 7-2: cement/granolithic tiles per sq.m — mortar bed .0188 cu.m;
   * pcs = 1/size²; brass divider m/sq.m. Cement uses the printed rates
   * (class A .338, class B .225 bags of 40 kg per sq.m) — verified by
   * Illustrations 7-3 (200 sq.m class B = 45 bags) and 7-5 (264 × .338 = 89.2) */
  var GTILE = { 0.20: 10.8, 0.225: 10.0, 0.25: 8.9, 0.30: 8.0, 0.35: 6.0, 0.40: 5.8 };
  function cementTiles(area, sizeM, cls, bag, wastage) {
    var s = num(sizeM) || 0.25, a = num(area);
    var bed = a * 0.0188;
    var w = 1 + num(wastage) / 100;
    var bags;
    if (bag === 50) { var m = MORTAR[cls] || MORTAR.A; bags = bed * m.b50; }
    else bags = a * (cls === 'B' ? 0.225 : 0.338);
    return {
      pcs: Math.ceil(a / (s * s) * w),
      divider: +(a * (GTILE[s] || GTILE[0.25])).toFixed(0),
      cement: +bags.toFixed(1),
      sand: +bed.toFixed(2),
      size: s, bed: 0.0188
    };
  }

  /* Ch. 7 — Illustration 7-2: terrazzo cast-in-place per sq.m */
  function terrazzo(area) {
    var a = num(area);
    return { whiteCement: Math.ceil(a * 0.112), chips: Math.round(a * 12.5) };
  }

  /* Ch. 9 — Laying out stairs (Sec. 9-2/9-3) and Table 9-1:
   * riser adjusted to stay within 17–19 cm; per Table 9-1 the run is
   * steps × effective tread width (tread − .05 nosing) and the stringer
   * is the Pythagorean hypotenuse (Illustration 9-3) */
  function stairs(rise, riserAssumed, treadW, stairW) {
    var H = num(rise), rA = num(riserAssumed) || 0.18, t = num(treadW) || 0.30;
    var steps = Math.round(H / rA);
    if (steps < 1) steps = 1;
    var riser = H / steps;
    while (riser > 0.19 && steps > 1) { steps++; riser = H / steps; }
    while (riser < 0.17 && steps > 1) { steps--; riser = H / steps; }
    var run = steps * (t - 0.05);
    var stringer = Math.sqrt(run * run + H * H);
    return {
      steps: steps, riser: +riser.toFixed(3), ideal: riser >= 0.17 && riser <= 0.19,
      treads: steps, run: +run.toFixed(2), treadW: t,
      stringer: +stringer.toFixed(2), stringerFt: +(stringer / 0.3048).toFixed(2),
      angle: +(Math.atan2(H, run) * 180 / Math.PI).toFixed(1),
      riserArea: +(H * num(stairW)).toFixed(2), treadArea: +(run * num(stairW)).toFixed(2)
    };
  }

  /* Ch. 11 - Table 11-11: filling materials, loose volume to order */
  var FILL = { earth: 0.23, earthSand: 0.18, borrow: 0.15 };
  function fill(volume, kind) {
    var p = FILL[kind] || FILL.earth, v = num(volume);
    return { compact: v, pct: p, loose: +(v * (1 + p)).toFixed(2) };
  }

  /* --- Finishes: PVC paneling & metal cladding (industry-typical rates) --- */
  function pvcWall(area, panelSqm, wastePct) {
    var a = num(area), ps = panelSqm > 0 ? panelSqm : 0.725, w = num(wastePct) / 100;
    var aw = a * (1 + w);
    return {
      area: a, panels: Math.ceil(aw / ps), furringLinM: +(a / 0.4).toFixed(2),
      furringPcs: Math.ceil(a / 0.4 / 5), trimLinM: +(a * 0.7).toFixed(2)
    };
  }
  function pvcCeil(area, panelSqm, wastePct) {
    var a = num(area), ps = panelSqm > 0 ? panelSqm : 0.725, w = num(wastePct) / 100;
    var aw = a * (1 + w);
    return {
      area: a, panels: Math.ceil(aw / ps), furringLinM: +(a * 3.2).toFixed(2),
      furringPcs: Math.ceil(a * 3.2 / 5), angleLinM: +(a * 0.8).toFixed(2)
    };
  }
  function metalClad(area, sheetSqm, wastePct) {
    var a = num(area), ss = sheetSqm > 0 ? sheetSqm : 1.92, w = num(wastePct) / 100;
    var aw = a * (1 + w);
    return {
      area: a, sheets: Math.ceil(aw / ss), frameLinM: +(a / 0.6).toFixed(2),
      framePcs: Math.ceil(a / 0.6 / 6), screws: Math.ceil(a * 8)
    };
  }

  /* --- Roof trims from the gable geometry the roofing tab already uses ---
   * span runs along the eaves; slope is the roof-surface length.
   * Overhang wraps the gable ends (+2·o on every eave/ridge run) and hangs
   * past the rake toe (+o on each rake). */
  function roofTrim(span, slope, overhang) {
    var s = num(span), sl = num(slope), o = num(overhang);
    return {
      eaves: +(2 * (s + 2 * o)).toFixed(2),      // gutter, both eaves
      rakes: +(2 * (sl + o)).toFixed(2),         // flashing, both gable edges
      ridge: +(s + 2 * o).toFixed(2),            // ridge roll
      sealant: Math.ceil((s + 2 * o + 2 * (sl + o)) / 5) + 2  // 1 tube / 5 lin.m + joints
    };
  }

  /* --- Bar schedule (Ch. 3): each row = pcs × cut length × unit weight (kg/m).
   * Laps & wastage % is added on top; tie wire charged as % of steel weight
   * (No. 16 G.I., about 53 m per kg). --- */
  function barSchedule(rows, tiePct, lapPct) {
    var out = { rows: [], raw: 0, tiePct: num(tiePct), lapPct: num(lapPct) };
    (rows || []).forEach(function (b) {
      var kg = +(num(b.pcs) * num(b.len) * (REBAR[b.dia] || 0)).toFixed(2);
      out.rows.push({ dia: +b.dia || 0, len: num(b.len), pcs: Math.round(num(b.pcs)), kg: kg });
      out.raw += kg;
    });
    out.raw = +out.raw.toFixed(2);
    out.kg = +(out.raw * (1 + out.lapPct / 100)).toFixed(2);
    out.tieKg = +(out.kg * out.tiePct / 100).toFixed(2);
    out.tieM = Math.round(out.tieKg * 53);
    return out;
  }

  /* Multi-item takeoff helper: sum numeric quantity keys across saved entries.
   * Ratio-ish keys (percent, coverage, unit weights) are not summable — skipped. */
  var QSKIP = { pct: 1, coverage: 1, kgm: 1, ribSize: 1, courses: 1, effective: 1 };
  function sumQ(entries) {
    var out = {};
    (entries || []).forEach(function (e) {
      Object.keys(e).forEach(function (k) {
        if (!QSKIP[k] && typeof e[k] === 'number' && isFinite(e[k])) out[k] = +((out[k] || 0) + e[k]).toFixed(4);
      });
    });
    return out;
  }

  /* --- Plumbing (Tagayun, Section I) ---
   * 10-person septic vault: 2.80 × 1.50 m, 150 mm CHB walls & slab, Class A
   * concrete, 10 mm bars bothways. BOM per vault from p. I.9. */
  function septicVault(count) {
    var n = Math.max(1, Math.round(num(count) || 1));
    return {
      n: n,
      chb: 185 * n,
      cement: 22 * n,
      sand: 2 * n,
      gravel: 2 * n,
      bars: 22 * n,
      tie: 1 * n,
      tee: 3 * n
    };
  }

  /* Concrete drainage/sewer pipes, 1.00 m lengths. Straight run (Case 1,
   * p. I.11): one pipe per metre, any fraction of a metre rounded up. */
  function drainPipes(length, dia) {
    var L = num(length), d = num(dia) || 0.10;
    return { len: L, dia: d, pcs: L > 0 ? Math.ceil(L) : 0, reinforced: d >= 0.30 };
  }

  /* --- Doors, windows & nails (Tagayun, Sections G and E) --- */

  // Fig. G-4/G-5 — standard jalousie heights by number of slats
  var JAL_100 = [0.370, 0.476, 0.584, 0.650, 0.734, 0.826, 0.902, 1.003, 1.058, 1.178, 1.267];
  var JAL_150 = [0.444, 0.584, 0.724, 0.864, 1.003, 1.145];
  function jalousieHeight(slatMm, count) {
    var wide = num(slatMm) >= 150, arr = wide ? JAL_150 : JAL_100;
    var i = Math.round(num(count)) - (wide ? 3 : 4);
    return i >= 0 && i < arr.length ? arr[i] : 0;
  }

  // Frame nails per metre of frame length (G.9)
  var FRAME_NAIL = { '16d': 0.10, '20d': 0.16, '30d': 0.20, '40d': 0.27 };

  /* Door frame lumber, G.7–G.10. Simple: 2H + W + 0.45 m, rounded up to
   * the next even foot. Transom (G.10): two equal jamb+head pieces of
   * H + t + W + 0.38 m, each rounded up separately. Nails use the frame
   * length less the transom jamb above the door (G.9). */
  function doorFrame(W, H, t, transom, tIn, wIn, nail) {
    var w = num(W), h = num(H), ht = num(t);
    var lenM, ft, pieceM = 0, pieceFt = 0, nailM;
    if (transom) {
      pieceM = h + ht + w + 0.38;
      pieceFt = pieceM > 0 ? Math.ceil(pieceM * 3.281 / 2) * 2 : 0;
      lenM = 2 * pieceM;
      ft = 2 * pieceFt;
      nailM = Math.max(lenM - ht, 0);
    } else {
      lenM = 2 * h + w + 0.45;
      ft = lenM > 0 ? Math.ceil(lenM * 3.281 / 2) * 2 : 0;
      nailM = lenM;
    }
    var bf = ft * (num(tIn) || 2) * (num(wIn) || 4) / 12;
    var rate = FRAME_NAIL[nail] != null ? FRAME_NAIL[nail] : FRAME_NAIL['16d'];
    return {
      lenM: +lenM.toFixed(3), ft: ft, bf: +bf.toFixed(2),
      pieceM: +pieceM.toFixed(3), pieceFt: pieceFt, nailM: +nailM.toFixed(3),
      nailKg: +(nailM * rate).toFixed(3), nailRate: rate
    };
  }

  // G.11 — bill of materials per flush door; 3d nails follow the door width
  function flushDoor(qty, width) {
    var q = Math.max(1, Math.round(num(qty) || 1)), w = num(width) || 0.90;
    var n3 = w >= 0.875 ? 0.122 : w >= 0.775 ? 0.115 : 0.108;
    return {
      qty: q,
      mouldingBf: +(3.3 * q).toFixed(2),
      framingBf: +(8.5 * q).toFixed(2),
      plywood: 2 * q,
      nail10: +(0.120 * q).toFixed(3),
      nail3: +(n3 * q).toFixed(3),
      glue: q, hinges: 3 * q, lockset: q
    };
  }

  // Jalousie window: frame + slats. Frame adds a sill to the G.7 method.
  function jalousie(slatMm, count, width, qty, tIn, wIn, nail) {
    var q = Math.max(1, Math.round(num(qty) || 1)), c = Math.round(num(count));
    var h = jalousieHeight(slatMm, c), w = num(width) || 0.60;
    var lenM = h > 0 ? 2 * h + 2 * w + 0.45 : 0;
    var ft = lenM > 0 ? Math.ceil(lenM * 3.281 / 2) * 2 : 0;
    var bf = ft * (num(tIn) || 2) * (num(wIn) || 3) / 12;
    var rate = FRAME_NAIL[nail] != null ? FRAME_NAIL[nail] : FRAME_NAIL['16d'];
    var slats = h > 0 ? c * q : 0;
    return {
      qty: q, slatMm: num(slatMm) >= 150 ? 150 : 100, slatCount: c, height: h,
      lenM: +lenM.toFixed(3), ft: ft, bf: +bf.toFixed(2), nailKg: +(lenM * rate).toFixed(3),
      slats: slats, clips: 2 * slats, operators: h > 0 ? q : 0,
      glassArea: +(w * (num(slatMm) >= 150 ? 0.15 : 0.10) * slats).toFixed(2)
    };
  }

  /* Nails, Section E (10% waste already included by the book's coefficients):
   * 10d studs/joists = studs × height × 0.027; 20d floor joists =
   * joists × supports × 0.0349 and bridging × 0.0698; 8d T&G flooring =
   * boards × joists × 0.0029. */
  function nails(o) {
    o = o || {};
    var studKg = num(o.studs) * num(o.height) * 0.027;
    var joistKg = num(o.joists) * num(o.supports) * 0.0349;
    var bridgeKg = num(o.bridging) * 0.0698;
    var floorKg = num(o.boards) * num(o.floorJoists) * 0.0029;
    return {
      studKg: +studKg.toFixed(2), joistKg: +joistKg.toFixed(2),
      bridgeKg: +bridgeKg.toFixed(2), floorKg: +floorKg.toFixed(2),
      totalKg: +(studKg + joistKg + bridgeKg + floorKg).toFixed(2)
    };
  }

  // Fig. E-13/E-14 — nails and bolts per Howe truss
  var TRUSS = {
    'T-1': [32, 14], 'T-2': [60, 26], 'T-3': [80, 34],
    'HT-1': [16, 8], 'HT-2': [32, 14], 'HT-3': [42, 18]
  };
  function trussParts(type, qty) {
    var t = TRUSS[type] || TRUSS['T-1'], q = Math.max(0, Math.round(num(qty) || 0));
    return { type: TRUSS[type] ? type : 'T-1', qty: q, nails: t[0] * q, bolts: t[1] * q };
  }

  /* Painted girth of a member (Ch. 10 areas): rectangle 2(a+b), minus one
   * side 2a + b; square 4a / 3a; circle πd / half exposed. Area = girth × L × pieces. */
  function paintMember(shape, a, b, L, pieces, sides) {
    var A = num(a), B = num(b), l = num(L);
    var q = pieces == null || pieces === '' ? 1 : Math.max(1, Math.round(num(pieces))) || 1;
    var three = sides === 3 || sides === '3';
    var girth;
    if (shape === 'circle') girth = Math.PI * A * (three ? 0.5 : 1);
    else if (shape === 'square') girth = A * (three ? 3 : 4);
    else girth = three ? 2 * A + B : 2 * (A + B);
    return { girth: +girth.toFixed(3), pieces: q, area: +(girth * l * q).toFixed(2) };
  }

  /* --- Region price presets (philconprices 2024-25 levels, ₱) --- */
  var REGIONS = {
    ncr:     { cement: 295, hb: 18,  sand: 1400, gravel: 1600, rebarKg: 75,  masonryLabor: 700,  concreteLabor: 3500, laborFactor: 1.00 },
    luzon:   { cement: 270, hb: 16,  sand: 1100, gravel: 1300, rebarKg: 70,  masonryLabor: 550,  concreteLabor: 3000, laborFactor: 0.79 },
    visayas: { cement: 260, hb: 14,  sand: 1000, gravel: 1200, rebarKg: 67,  masonryLabor: 480,  concreteLabor: 2600, laborFactor: 0.69 }
  };

  var api = {
    CONCRETE: CONCRETE, MORTAR: MORTAR, REBAR: REBAR,
    CERAMIC: CERAMIC, GTILE: GTILE, SCAFF: SCAFF, PLY: PLY, RIBS: RIBS, FILL: FILL, REGIONS: REGIONS,
    concrete: concrete, mortar: mortar, chbWall: chbWall,
    rebar: rebar, lumber: lumber, barsFromKg: barsFromKg, roofing: roofing, paint: paint,
    forms: forms, scaffolding: scaffolding,
    ceramicTiles: ceramicTiles, vinylTiles: vinylTiles, cementTiles: cementTiles, terrazzo: terrazzo,
    stairs: stairs, fill: fill,
    pvcWall: pvcWall, pvcCeil: pvcCeil, metalClad: metalClad, roofTrim: roofTrim,
    barSchedule: barSchedule, sumQ: sumQ, septicVault: septicVault, drainPipes: drainPipes,
    doorFrame: doorFrame, flushDoor: flushDoor, jalousie: jalousie, jalousieHeight: jalousieHeight,
    nails: nails, trussParts: trussParts, paintMember: paintMember
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Estimator = api;
})(typeof window !== 'undefined' ? window : globalThis);
