/* Construction Estimator — estimate sheet (report) logic.
 * Maps calculator results (stash) into Philippine-style division/item rows,
 * computes amounts and the Abstract of Estimate. Pure functions, node-testable. */
(function (root) {
  'use strict';
  function n(v) { v = parseFloat(v); return isFinite(v) ? v : 0; }

  // template row: qty editable & persisted (derived rows take qty from the calculators)
  function t(key, desc, unit, qty) { return { key: key, desc: desc, unit: unit, qty: qty == null ? 0 : qty, derived: false }; }
  // a lump sum that defaults to pct % of the direct cost until it is given a price (see totals)
  function lotPct(key, desc, pct) { var r = t(key, desc + ' — ' + pct + ' % of direct cost unless priced', 'lot', 1); r.pct = pct; return r; }
  function d(key, desc, qty, unit) { return { key: key, desc: desc, unit: unit, qty: n(qty), derived: true }; }

  /* stash = live results of the calculators (concrete, masonry, rebar, lumber,
   * roof, paint, forms, scaff, tiles, stairs, fill) */
  function sections(st) {
    st = st || {};
    var c = st.concrete || {}, m = st.masonry || {}, rb = st.rebar || {}, lm = st.lumber || {},
      rf = st.roof || {}, pn = st.paint || {}, fm = st.forms || {}, sc = st.scaff || {},
      tl = st.tiles || {}, sg = st.stairs || {}, fl = st.fill || {},
      fin = st.finish || {}, pw = fin.wall || {}, pc = fin.ceil || {}, mc = fin.clad || {};
    var bs = st.bars && st.bars.kg ? st.bars : null, cf = st.colft || null, bm = st.beams || null, sl = st.slab || null;
    // following the 3D model: its columns, beams, slabs and stairs (II-S, T, U) carry the concrete, steel and forms, so the
    // Concrete, Rebar, Forms and Staging tabs' own figures are left out (their rows stay, to type extra work in)
    if (st.follow && (cf || bm || sl)) { c = {}; rb = {}; bs = null; fm = {}; sc = {}; }
    var formLumber = n(fm.ribs) + n(sc.colV) + n(sc.colH) + n(sc.colB) + n(sc.beamV) + n(sc.beamH) + n(sc.slab);
    var pl = st.plumbing || {}, sv = pl.septic || {}, dr = pl.drain || {}, fx = pl.fx || {};
    var dw = st.doors || {}, dwf = dw.frame || {}, dwl = dw.flush || {}, jw = st.windows || {};
    var nl = st.nails || {}, tp = st.truss || {};
    var dwRows = [];
    var nDr = Math.max(1, n(dw.qty)), nJw = Math.max(1, n(jw.qty));     // frame lumber and nails are worked out for one frame
    if (n(dwf.bf)) dwRows.push(d('n1', 'Door frame lumber — ' + (dw.transom ? 'door with transom' : 'simple door') + (nDr > 1 ? ', ' + nDr + ' doors' : ''), +(dwf.bf * nDr).toFixed(2), 'bd.ft'));
    if (n(dwl.mouldingBf)) dwRows.push(d('n2', 'Flush door edge moulding 1″ × 2″', dwl.mouldingBf, 'bd.ft'));
    if (n(dwl.framingBf)) dwRows.push(d('n3', 'Flush door framing 1½″ × 2″', dwl.framingBf, 'bd.ft'));
    if (n(dwl.plywood)) dwRows.push(d('n4', 'Plywood / hardboard 6 or 4 mm × 1.22 × 2.43 m', dwl.plywood, 'pc'));
    if (n(dwl.nail10)) dwRows.push(d('n5', 'Finishing nails 10d — flush doors', dwl.nail10, 'kg'));
    if (n(dwl.nail3)) dwRows.push(d('n6', 'Finishing nails 3d — plywood faces', dwl.nail3, 'kg'));
    if (n(dwl.glue)) dwRows.push(d('n7', 'Wood glue — flush doors', dwl.glue, 'pint'));
    if (n(dwl.hinges)) dwRows.push(d('n8', 'Square loose-pin hinges with screws', dwl.hinges, 'pair'));
    if (n(dwl.lockset)) dwRows.push(d('n9', 'Door lockset', dwl.lockset, 'set'));
    if (n(dwf.nailKg)) dwRows.push(d('n10', 'Frame nails — door frames', +(dwf.nailKg * nDr).toFixed(3), 'kg'));
    if (n(jw.bf)) dwRows.push(d('n11', 'Jalousie frame lumber — ' + (jw.slatMm || 100) + ' mm slats' + (nJw > 1 ? ', ' + nJw + ' windows' : ''), +(jw.bf * nJw).toFixed(2), 'bd.ft'));
    if (n(jw.slats)) dwRows.push(d('n12', 'Jalousie glass slats ' + (jw.slatMm || 100) + ' mm', jw.slats, 'pc'));
    if (n(jw.operators)) dwRows.push(d('n13', 'Jalousie hardware operators', jw.operators, 'pair'));
    if (n(jw.clips)) dwRows.push(d('n14', 'Jalousie metal clips (2 per slat)', jw.clips, 'pc'));
    if (n(jw.nailKg)) dwRows.push(d('n15', 'Frame nails — jalousie windows', +(jw.nailKg * nJw).toFixed(3), 'kg'));
    var hRows = [
      { key: 'h1', desc: lm.bf ? ('Framing lumber (' + lm.pieces + ' pcs)') : 'Framing lumber', unit: 'bd.ft', qty: n(lm.bf), derived: !!n(lm.bf) },
      t('h2', 'Commercial plywood / ceiling', 'pc')
    ];
    function addH(key, desc, unit, qty) { if (n(qty)) hRows.push(d(key, desc, qty, unit)); }
    addH('h3', 'Nails 10d — CW studs & joists', 'kg', nl.studKg);
    addH('h4', 'Nails 20d — CW floor joists', 'kg', nl.joistKg);
    addH('h5', 'Nails 20d — bridging', 'kg', nl.bridgeKg);
    addH('h6', 'Nails 8d finishing — T&G flooring', 'kg', nl.floorKg);
    addH('h7', 'Truss nails — ' + (tp.type || 'T-1'), 'pc', tp.nails);
    addH('h8', 'Truss bolts — ' + (tp.type || 'T-1'), 'pc', tp.bolts);
    var plRows = [];
    if (n(sv.chb)) {
      plRows.push(d('m1', 'Septic vault 10-person — CHB 150 × 200 × 400 (Tagayun I.9)', sv.chb, 'pc'));
      plRows.push(d('m2', 'Portland cement — septic vault', sv.cement, 'bags'));
      plRows.push(d('m3', 'Sand — septic vault', sv.sand, 'm³'));
      plRows.push(d('m4', 'Gravel — septic vault', sv.gravel, 'm³'));
      plRows.push(d('m5', 'Steel bars 10 mm × 6.0 m — vault walls & slab', sv.bars, 'pc'));
      plRows.push(d('m6', 'Tie wire No. 16 G.I. — vault', sv.tie, 'kg'));
      plRows.push(d('m7', 'Sanitary tee 4″ — vault', sv.tee, 'pc'));
    }
    if (n(dr.pcs)) plRows.push(d('m8', 'Concrete drainage pipe ' + Math.round(n(dr.dia) * 1000) + ' mm × 1.00 m', dr.pcs, 'pc'));
    [['m9', 'Water closet', fx.wc], ['m10', 'Lavatory', fx.lav], ['m11', 'Shower', fx.sh],
      ['m12', 'Kitchen sink', fx.ks], ['m13', 'Floor drain', fx.fd], ['m14', 'Hose bibb', fx.hb]]
      .forEach(function (x) { if (n(x[2])) plRows.push(d(x[0], x[1], x[2], 'pc')); });

    var f = [];
    if (tl.type === 'ceramic') {
      f.push(d('f1', 'Ceramic tiles — ' + (tl.label || ''), tl.pcs, 'pc'));
      f.push(d('f2', 'Portland cement paste (tile setting)', tl.paste, 'bag'));
      f.push(d('f3', 'White cement filler mortar', tl.filler, 'kg'));
    } else if (tl.type === 'cement') {
      f.push(d('f1', 'Cement / granolithic tiles — ' + tl.size + ' × ' + tl.size + ' m', tl.pcs, 'pc'));
      f.push(d('f2', 'Mortar bed cement (class ' + (st.tcls || 'A') + ')', tl.cement, 'bag'));
      f.push(d('f3', 'Sand for mortar bed', tl.sand, 'm³'));
      f.push(d('f4', 'Brass divider strips', tl.divider, 'm'));
    } else if (tl.type === 'terrazzo') {
      f.push(d('f1', 'Terrazzo cast-in-place', n(st.tarea), 'm²'));
      f.push(d('f2', 'White cement', tl.whiteCement, 'bag'));
      f.push(d('f3', 'Marble chips', tl.chips, 'kg'));
    } else if (tl.type === 'vinyl') {
      f.push(d('f1', 'Vinyl / rubber tiles — ' + (tl.label || ''), tl.pcs, 'pc'));
      f.push(d('f2', 'Tile adhesive', tl.adhesive, 'gal'));
    }

    return [
      {
        id: 'I', title: 'GENERAL REQUIREMENTS', rows: [
          lotPct('g1', 'Mobilization and Demobilization', 1),
          lotPct('g2', 'Safety Productive Measures / PPE', 0.5),
          lotPct('g3', 'Tools & Equipment Support', 1),
          lotPct('g4', 'Temporary Facilities & Utilities', 1),
          lotPct('g5', 'Supervision & Support', 3)
        ]
      },
      {
        id: 'II', title: 'DIRECT COST', subs: [
          {
            id: 'A', title: 'SITE WORKS', rows: [
              t('a1', 'Excavation', 'm³'),
              { key: 'a2', desc: 'Backfill / fill material (loose)', unit: 'm³', qty: n(fl.loose), derived: !!n(fl.loose) },
              t('a3', 'Gravel bedding', 'm³'),
              lotPct('a4', 'Layout, site clearing & general cleaning', 0.5),
              t('a5', 'Hauling and handling of materials', 'TL')
            ]
          },
          {
            id: 'B', title: 'FORMS & SCAFFOLDS', rows: [
              { key: 'b1', desc: 'Phenolic board / plywood forms', unit: 'pc', qty: n(fm.plywood), derived: !!n(fm.plywood) },
              { key: 'b2', desc: 'Form lumber & staging lumber', unit: 'bd.ft', qty: formLumber, derived: !!formLumber },
              lotPct('b3', 'Scaffolding & staging erection', 1),
              t('b4', 'Assorted nails', 'kg')
            ]
          },
          {
            id: 'C', title: 'STRUCTURAL CONCRETE', rows: [
              { key: 'c0', desc: 'Structural concrete placed' + (c.prop ? ' (class ' + st.ccls + ')' : '') + ' — forms, pour & cure labor', unit: 'm³', qty: n(c.volume), derived: !!n(c.volume) },
              { key: 'c1', desc: 'Portland cement (' + (c.prop ? 'class ' + st.ccls + ' — ' + c.prop : '') + ' )', unit: 'bags', qty: n(c.bags), derived: !!n(c.bags) },
              { key: 'c2', desc: 'Sand', unit: 'm³', qty: n(c.sand), derived: !!n(c.sand) },
              { key: 'c3', desc: 'Gravel 3/4″', unit: 'm³', qty: n(c.gravel), derived: !!n(c.gravel) }
            ]
          },
          cf ? {
            id: 'S', title: 'COLUMNS & FOOTINGS (3D Room — ' + cf.n + ' columns)', rows: [
              { key: 's0', alias: 'c0', desc: 'Concrete placed — columns & footings (class ' + cf.cls + ') — forms, pour & cure labor', unit: 'm³', qty: +cf.vol.toFixed(3), derived: true },
              { key: 's1', alias: 'c1', desc: 'Portland cement 40 kg (class ' + cf.cls + ' — ' + cf.prop + ')', unit: 'bags', qty: cf.bags, derived: true },
              { key: 's2', alias: 'c2', desc: 'Sand', unit: 'm³', qty: cf.sand, derived: true },
              { key: 's3', alias: 'c3', desc: 'Gravel 3/4″', unit: 'm³', qty: cf.gravel, derived: true },
              { key: 's4', alias: 'e1', desc: 'Deformed steel bars × ' + (cf.stock || 6) + ' m — ' + cf.bars, unit: 'kg', qty: Math.round(cf.kg), derived: true },
              { key: 's5', alias: 'e2', desc: 'Tie wire No. 16 G.I.', unit: 'kg', qty: cf.tieKg, derived: true },
              { key: 's6', alias: 'b1', desc: 'Plywood forms 1.2 × 2.4 — columns & footings', unit: 'pc', qty: cf.ply, derived: true },
              { key: 's7', alias: 'b2', desc: 'Form frames 2″ × 2″ — columns & footings', unit: 'bd.ft', qty: cf.bdft, derived: true },
              { key: 's8', alias: 'a1', desc: 'Excavation — column footings', unit: 'm³', qty: +cf.excav.toFixed(2), derived: true },
              { key: 's9', alias: 'a2', desc: 'Backfill — column footings', unit: 'm³', qty: +cf.backfill.toFixed(2), derived: true }
            ]
          } : null,
          bm ? {
            id: 'T', title: 'BEAMS (3D Room — ' + bm.what + ')', rows: [
              { key: 'bm0', alias: 'c0', desc: 'Concrete placed — beams (class ' + bm.cls + ') — forms, pour & cure labor', unit: 'm³', qty: +bm.vol.toFixed(3), derived: true },
              { key: 'bm1', alias: 'c1', desc: 'Portland cement 40 kg (class ' + bm.cls + ' — ' + bm.prop + ')', unit: 'bags', qty: bm.bags, derived: true },
              { key: 'bm2', alias: 'c2', desc: 'Sand', unit: 'm³', qty: bm.sand, derived: true },
              { key: 'bm3', alias: 'c3', desc: 'Gravel 3/4″', unit: 'm³', qty: bm.gravel, derived: true },
              { key: 'bm4', alias: 'e1', desc: 'Deformed steel bars × ' + (bm.stock || 6) + ' m — ' + bm.bars, unit: 'kg', qty: Math.round(bm.kg), derived: true },
              { key: 'bm5', alias: 'e2', desc: 'Tie wire No. 16 G.I.', unit: 'kg', qty: bm.tieKg, derived: true },
              { key: 'bm6', alias: 'b1', desc: 'Plywood forms 1.2 × 2.4 — beams', unit: 'pc', qty: bm.ply, derived: true },
              { key: 'bm7', alias: 'b2', desc: 'Form frames 2″ × 2″ — beams', unit: 'bd.ft', qty: bm.bdft, derived: true }
            ]
          } : null,
          sl ? {
            id: 'U', title: 'SLABS & STAIRS (3D Room — ' + sl.what + ')', rows: [
              { key: 'sl0', alias: 'c0', desc: 'Concrete placed — slabs & stairs (class ' + sl.cls + ') — forms, pour & cure labor', unit: 'm³', qty: +sl.vol.toFixed(3), derived: true },
              { key: 'sl1', alias: 'c1', desc: 'Portland cement 40 kg (class ' + sl.cls + ' — ' + sl.prop + ')', unit: 'bags', qty: sl.bags, derived: true },
              { key: 'sl2', alias: 'c2', desc: 'Sand', unit: 'm³', qty: sl.sand, derived: true },
              { key: 'sl3', alias: 'c3', desc: 'Gravel 3/4″', unit: 'm³', qty: sl.gravel, derived: true },
              sl.bed ? { key: 'sl4', alias: 'c3', desc: 'Gravel bedding under the slab on grade', unit: 'm³', qty: +sl.bed.toFixed(2), derived: true } : null,
              { key: 'sl5', alias: 'e1', desc: 'Deformed steel bars × ' + (sl.stock || 6) + ' m — ' + sl.bars, unit: 'kg', qty: Math.round(sl.kg), derived: true },
              { key: 'sl6', alias: 'e2', desc: 'Tie wire No. 16 G.I.', unit: 'kg', qty: sl.tieKg, derived: true },
              sl.ply ? { key: 'sl7', alias: 'b1', desc: 'Plywood forms 1.2 × 2.4 — suspended slab & stairs', unit: 'pc', qty: sl.ply, derived: true } : null,
              sl.bdft ? { key: 'sl8', alias: 'b2', desc: 'Form frames 2″ × 2″ — suspended slab & stairs', unit: 'bd.ft', qty: sl.bdft, derived: true } : null,
              sl.shore ? { key: 'sl9', alias: 'b2', desc: 'Shoring lumber 2″ × 2″ — suspended slab & stairs', unit: 'bd.ft', qty: sl.shore, derived: true } : null
            ].filter(Boolean)
          } : null,
          {
            id: 'D', title: 'MASONRY (CHB WALL)', rows: [
              m.bySize && m.bySize.length > 1
                ? { key: 'd1', desc: 'Concrete hollow blocks ' + m.bySize[0].size + ' × 20 × 40 — ' + m.bySize[0].m + ' m of wall (incl. wastage; labor: laying & plaster)', unit: 'pc', qty: m.bySize[0].blocks, derived: true }
                : { key: 'd1', desc: 'Concrete hollow blocks ' + (m.blocks ? '(incl. wastage; labor: laying & plaster)' : ''), unit: 'pc', qty: n(m.blocks), derived: !!n(m.blocks) },
              { key: 'd2', desc: 'Cement — mortar & footing', unit: 'bags', qty: n(m.totalBags), derived: !!n(m.totalBags) },
              { key: 'd3', desc: 'Sand — mortar & footing', unit: 'm³', qty: n(m.totalSand), derived: !!n(m.totalSand) },
              m.totalGravel != null ? { key: 'd4', desc: 'Gravel — CHB footing', unit: 'm³', qty: n(m.totalGravel), derived: !!n(m.totalGravel) } : t('d4', 'Gravel — CHB footing', 'm³')
            ].concat(m.bySize && m.bySize.length > 1 ? m.bySize.slice(1).map(function (b) { return { key: 'd1s' + b.size, desc: 'Concrete hollow blocks ' + b.size + ' × 20 × 40 — ' + b.m + ' m of wall (incl. wastage; labor: laying & plaster)', unit: 'pc', qty: b.blocks, derived: true }; }) : [])
          },
          {
            id: 'E', title: 'METAL REINFORCEMENT', rows: [
              { key: 'e1', desc: bs ? ('Steel bars — bar schedule (' + bs.rows.length + ' item' + (bs.rows.length > 1 ? 's' : '') + (bs.lapPct ? ', +' + bs.lapPct + '% laps & waste' : '') + ')') : rb.kg ? ('Steel bars ' + st.rdia + ' mm ⌀') : 'Steel bars', unit: 'kg', qty: n(bs ? bs.kg : rb.kg), derived: !!(bs ? bs.kg : rb.kg) },
              bs ? { key: 'e2', desc: 'Tie wire No. 16 G.I. — ' + bs.tiePct + '% of steel weight (≈53 m per kg, Ch. 3)', unit: 'kg', qty: bs.tieKg, derived: true } : t('e2', 'Tie wire No. 16 G.I.', 'kg')
            ]
          },
          { id: 'F', title: 'TILEWORK', rows: f.length ? f : [t('f0', 'Tilework (set tile size & type in the Tilework tab)', 'pc', 0)] },
          {
            id: 'G', title: 'ROOFING', rows: [
              { key: 'g1r', desc: 'Roofing sheets — ' + (rf.profile || 'corrugated G.I.') + (rf.effective ? ' (' + rf.effective + ' m effective)' : ''), unit: 'pc', qty: n(rf.total), derived: !!n(rf.total) },
              t('g2r', 'Ridge roll / flashing', 'pc'),
              { key: 'g3r', desc: 'Gutter (both eaves)', unit: 'lin.m', qty: n(st.trim && st.trim.eaves), derived: !!(st.trim && st.trim.eaves) },
              { key: 'g4r', desc: 'Flashing (both rakes)', unit: 'lin.m', qty: n(st.trim && st.trim.rakes), derived: !!(st.trim && st.trim.rakes) },
              { key: 'g5r', desc: 'Ridge roll', unit: 'lin.m', qty: n(st.trim && st.trim.ridge), derived: !!(st.trim && st.trim.ridge) },
              { key: 'g6r', desc: 'Sealant tubes', unit: 'tube', qty: n(st.trim && st.trim.sealant), derived: !!(st.trim && st.trim.sealant) }
            ].concat(st.roofFrame ? [
              d('gf1', 'Roof framing — C-purlin 2″ × 3″ × 6.0 m: ' + st.roofFrame.rafters + ' rafters @ 1.0 m + ' + st.roofFrame.purlins + ' purlin rows @ 0.60 m (3D Room roof)', st.roofFrame.pcs, 'pc'),
              d('gf2', 'Tek screws — roofing to purlins (8 per sq.m)', st.roofFrame.screws, 'pc')
            ] : [])
          },
          {
            id: 'H', title: 'LUMBER & FRAMING', rows: hRows
          },
          {
            id: 'I2', title: 'PAINTING', rows: [
              { key: 'i1', desc: 'Latex paint @ 4 L can', unit: 'can', qty: n(pn.cans), derived: !!n(pn.cans) },
              t('i2', 'Concrete neutralizer', 'gal')
            ]
          },
          {
            id: 'J', title: 'STAIRCASE', rows: [
              { key: 'j1', desc: 'Tread boards', unit: 'm²', qty: n(sg.treadArea), derived: !!n(sg.treadArea) },
              { key: 'j2', desc: 'Riser boards', unit: 'm²', qty: n(sg.riserArea), derived: !!n(sg.riserArea) },
              t('j3', 'Stringer lumber', 'bd.ft')
            ]
          },
          {
            id: 'K', title: 'FILLING & BACKFILL', rows: [
              { key: 'k1', desc: 'Fill material — ' + (fl.pct != null ? ('compaction +' + Math.round(fl.pct * 100) + '%') : ''), unit: 'm³', qty: n(fl.loose), derived: !!n(fl.loose) }
            ]
          },
          {
            id: 'L', title: 'FINISHES (PVC & METAL)', rows: [
              { key: 'l1', desc: 'PVC wall panels', unit: 'pc', qty: n(pw.panels), derived: !!n(pw.panels) },
              { key: 'l2', desc: 'PVC wall furring (5 m)', unit: 'pc', qty: n(pw.furringPcs), derived: !!n(pw.furringPcs) },
              { key: 'l3', desc: 'PVC wall trim', unit: 'lin.m', qty: n(pw.trimLinM), derived: !!n(pw.trimLinM) },
              { key: 'l4', desc: 'PVC ceiling panels', unit: 'pc', qty: n(pc.panels), derived: !!n(pc.panels) },
              { key: 'l5', desc: 'PVC ceiling furring (5 m)', unit: 'pc', qty: n(pc.furringPcs), derived: !!n(pc.furringPcs) },
              { key: 'l6', desc: 'PVC wall angle (perimeter)', unit: 'lin.m', qty: n(pc.angleLinM), derived: !!n(pc.angleLinM) },
              { key: 'l7', desc: 'Metal cladding sheets', unit: 'pc', qty: n(mc.sheets), derived: !!n(mc.sheets) },
              { key: 'l8', desc: 'Cladding framing (6 m)', unit: 'pc', qty: n(mc.framePcs), derived: !!n(mc.framePcs) },
              { key: 'l9', desc: 'Tek screws', unit: 'pc', qty: n(mc.screws), derived: !!n(mc.screws) },
              { key: 'l10', desc: 'Installation labor', unit: 'm²', qty: n(pw.area) + n(pc.area) + n(mc.area), derived: !!(n(pw.area) + n(pc.area) + n(mc.area)) }
            ].concat(st.ceiling ? [d('l11', 'Ceiling — 4.5 mm fiber-cement board on metal furring, all indoor rooms (3D Room)', +st.ceiling.area.toFixed(2), 'm²')] : [])
          },
          {
            id: 'M', title: 'PLUMBING & SANITARY', rows: plRows.length ? plRows : [t('m1', 'Plumbing & sanitary fixtures (set counts in the Plumbing tab)', 'pc', 0)]
          },
          {
            id: 'N', title: 'DOORS & WINDOWS', rows: dwRows.length ? dwRows : [t('n1', 'Doors & windows (set sizes in the Doors & Windows tab)', 'pc', 0)]
          }
        ].filter(Boolean)                                         // the columns & footings section only when the 3D Room has columns
      }
    ];
  }

  function amount(row) { return n(row.qty) * (n(row.mat) + n(row.lab)); }

  /* attach {amt, subAmt, direct} to the structure; returns totals */
  /* A lump-sum row with a `pct` and no price of its own costs that % of the direct cost (Division II's priced work):
   * general requirements, site clearing and scaffolding erection grow with the building instead of staying at ₱0. */
  function pctRow(row) { return !!row.pct && !n(row.mat) && !n(row.lab); }
  function totals(secs) {
    var direct = 0, matT = 0, labT = 0, pct = [], base = 0;
    var walk = function (rows) {
      rows.forEach(function (row) {
        if (pctRow(row)) { row.amt = 0; pct.push(row); return; }
        row.amt = amount(row);
        matT += n(row.qty) * n(row.mat);
        labT += n(row.qty) * n(row.lab);
        if (row.inII) base += row.amt;
      });
    };
    secs.forEach(function (s) { (s.subs || []).forEach(function (b) { b.rows.forEach(function (r) { r.inII = true; }); }); });
    secs.forEach(function (s) { walk(s.rows || []); (s.subs || []).forEach(function (b) { walk(b.rows); }); });
    pct.forEach(function (row) { row.amt = Math.round(base * row.pct) / 100; labT += row.amt; });
    var sum = function (rows) { return rows.reduce(function (a, r) { return a + r.amt; }, 0); };
    secs.forEach(function (s) {
      s.amt = sum(s.rows || []);
      if (s.subs) { s.amt = 0; s.subs.forEach(function (b) { b.amt = sum(b.rows); s.amt += b.amt; }); }
      direct += s.amt;
    });
    return { direct: direct, materials: matT, labor: labT };
  }

  /* Abstract of Estimate: division totals + markups.
   * Order: direct + contingency → + overhead/misc & profit % → + VAT % on the running total. */
  function abstract(secs, pct, ohp, vat) {
    var t = totals(secs);
    var p = n(pct);
    var lines = [];
    var cont = 0;
    secs.forEach(function (s) {
      lines.push({ label: (s.id === 'I' ? s.id + '. ' + s.title : s.title), amt: s.amt });
      if (s.subs) s.subs.forEach(function (b) { lines.push({ label: '    ' + b.id + '. ' + b.title, amt: b.amt, sub: true }); });
      cont += s.amt;
    });
    var contingency = cont * p / 100;
    var sub1 = cont + contingency;
    var ohpAmt = sub1 * n(ohp) / 100;
    var vatAmt = (sub1 + ohpAmt) * n(vat) / 100;
    return {
      lines: lines, direct: cont, pct: p,
      materials: t.materials, labor: t.labor,
      contingency: contingency, ohp: ohpAmt, vat: vatAmt,
      grand: sub1 + ohpAmt + vatAmt
    };
  }

  var api = { sections: sections, amount: amount, totals: totals, abstract: abstract };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Sheet = api;
})(typeof window !== 'undefined' ? window : globalThis);
