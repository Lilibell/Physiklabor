// 3D-Ansicht des Versuchstischs. Kennt keine Prüflogik, zeigt nur den übergebenen Zustand.
(function () {
'use strict';
const KABEL = [0xd7263d, 0x1746d1, 0x222222, 0xf2b705, 0x7a3fb0, 0x0b8a8f];

window.baueSzene = function (canvas, { teile, weg: plan, beiBuchse }) {
  const { ORT, wege3d } = plan;
  const T = window.THREE;
  if (!T) return null;
  let renderer;
  try { renderer = new T.WebGLRenderer({ canvas, antialias: true }); } catch { return null; }
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.outputEncoding = T.sRGBEncoding;
  const szene = new T.Scene(), kamera = new T.PerspectiveCamera(36, 1, 0.1, 100);
  szene.background = new T.Color(0xcfdcf7);
  szene.add(new T.HemisphereLight(0xffffff, 0xd8c8b0, 0.7));
  const sonne = new T.DirectionalLight(0xffffff, 0.65); sonne.position.set(-5, 10, 6); szene.add(sonne);

  const lin = c => new T.Color(c).convertSRGBToLinear(); // Farben sind als sRGB notiert
  const mat = (c, x) => new T.MeshStandardMaterial({ color: lin(c), roughness: 0.6, ...x });
  const box = (g, b, h, t, x, y, z, m) => { const o = new T.Mesh(new T.BoxGeometry(b, h, t), m); o.position.set(x, y, z); g.add(o); return o; };
  const tisch = new T.Group(); szene.add(tisch);
  box(tisch, 13.4, 0.35, 9.6, 0, -0.18, 0, mat(0xe3bd86));
  box(tisch, 13.4, 0.5, 0.2, 0, -0.5, 4.7, mat(0xc79a5f));

  const tafel = (w, h, malen) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 4;
    const neu = (...a) => { malen(c.getContext('2d'), w, h, ...a); t.needsUpdate = true; };
    return { t, neu };
  };
  const schild = (g, text, x, y, z, s = 0.42, farbe = '#fff', grund = '#14204a') => {
    const { t, neu } = tafel(512, 96, (k, w, h) => {
      k.font = 'bold 54px "Atkinson Hyperlegible",Arial,sans-serif';
      const b = Math.min(w, k.measureText(text).width + 50);
      k.fillStyle = grund; k.beginPath(); k.rect((w - b) / 2, 6, b, h - 12); k.fill();
      k.fillStyle = farbe; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillText(text, w / 2, h / 2 + 3);
    });
    neu();
    const sp = new T.Sprite(new T.SpriteMaterial({ map: t, transparent: true }));
    sp.scale.set(s * 512 / 96, s, 1); sp.position.set(x, y, z); g.add(sp);
  };
  const zeichneSkala = (k, w, h, max, wert, ein) => {
    k.fillStyle = '#fff'; k.fillRect(0, 0, w, h);
    const cx = w / 2, cy = h * 0.92, r = h * 0.72, wi = v => Math.PI * (1.17 + 0.66 * v / max);
    k.strokeStyle = k.fillStyle = '#111'; k.textAlign = 'center'; k.font = 'bold 22px Arial';
    for (let i = 0; i <= 15; i++) {
      const a = wi(max * i / 15), l = i % 5 ? 10 : 22;
      k.lineWidth = i % 5 ? 2 : 4; k.beginPath();
      k.moveTo(cx + r * Math.cos(a), cy + r * Math.sin(a)); k.lineTo(cx + (r - l) * Math.cos(a), cy + (r - l) * Math.sin(a)); k.stroke();
      if (i % 5 === 0) k.fillText(max * i / 15, cx + (r + 16) * Math.cos(a), cy + (r + 16) * Math.sin(a) + 6);
    }
    k.font = 'bold 34px Arial'; k.fillText(ein, cx, cy - 34);
    const a = wi(Math.max(-0.05 * max, Math.min(max * 1.04, wert)));
    k.strokeStyle = '#d7263d'; k.lineWidth = 5; k.beginPath(); k.moveTo(cx, cy); k.lineTo(cx + (r - 4) * Math.cos(a), cy + (r - 4) * Math.sin(a)); k.stroke();
  };

  const birne = g => { // liefert Funktion zum Einstellen der Helligkeit 0…1
    const kopf = new T.Group(); g.add(kopf);
    const fass = new T.Mesh(new T.CylinderGeometry(0.24, 0.28, 0.4, 24), mat(0xb08d2e, { metalness: 0.7, roughness: 0.35 })); fass.position.y = 0.55; kopf.add(fass);
    const glueh = new T.MeshStandardMaterial({ color: lin(0x9fc3e0), transparent: true, opacity: 0.45, roughness: 0.15, emissive: lin(0xffc020), emissiveIntensity: 0 });
    const glas = new T.Mesh(new T.SphereGeometry(0.42, 28, 20), glueh); glas.position.y = 1.08; kopf.add(glas);
    const draht = mat(0x555555, { emissive: 0xffa020, emissiveIntensity: 0 });
    const dr = new T.Mesh(new T.TorusGeometry(0.15, 0.025, 8, 24, Math.PI), draht); dr.position.y = 1.02; kopf.add(dr);
    const licht = new T.PointLight(0xffc860, 0, 7); licht.position.y = 1.3; kopf.add(licht);
    return { kopf, hell(h) { glueh.emissiveIntensity = h; glueh.opacity = 0.45 + h * 0.5; draht.emissiveIntensity = Math.min(1, h * 6); licht.intensity = h * 0.8; } };
  };
  const widerstand = (g, l) => {
    const zy = new T.Mesh(new T.CylinderGeometry(0.2, 0.2, l, 24), mat(0xd8b27a)); zy.rotation.z = Math.PI / 2; zy.position.y = 0.72; g.add(zy);
    [[-0.25, 0x7a4a20], [0, 0x222222], [0.25, 0x7a4a20]].forEach(([dx, c]) => {
      const r = new T.Mesh(new T.CylinderGeometry(0.207, 0.207, 0.09, 24), mat(c)); r.rotation.z = Math.PI / 2; r.position.set(dx, 0.72, 0); g.add(r);
    });
    for (const s of [-1, 1]) box(g, 0.05, 0.36, 0.05, s * l / 2, 0.55, 0, mat(0x999999));
  };
  const messing = () => mat(0xb08d2e, { metalness: 0.6 });
  // Jeder Gerätetyp baut sich in g auf und liefert eine Funktion (Zustand s, Anzeige a), die ihn aktualisiert.
  const BAU = {
    netz(g, t) {
      box(g, 3.4, 1.7, 1.5, 0, 0.85, 0, mat(0x1746d1)); box(g, 3.1, 1.35, 0.06, 0, 0.9, 0.76, mat(0xf4f6fb)); box(g, 3.0, 0.4, 0.7, 0, 0.2, 1.0, mat(0x14204a));
      const knopf = new T.Group(); knopf.position.set(0.75, 1.05, 0.85); g.add(knopf);
      const kn = new T.Mesh(new T.CylinderGeometry(0.34, 0.38, 0.24, 28), mat(0x222222)); kn.rotation.x = Math.PI / 2; knopf.add(kn);
      box(knopf, 0.06, 0.3, 0.05, 0, 0.17, 0.13, mat(0xffffff));
      const warn = mat(0x33aa55, { emissive: 0x33aa55, emissiveIntensity: 0.6 });
      const wl = new T.Mesh(new T.SphereGeometry(0.1, 16, 12), warn); wl.position.set(-1.1, 1.15, 0.8); g.add(wl);
      schild(g, teile[t].name, 0, 2.1, 0);
      return (s, a) => { knopf.rotation.z = 2.3 - 4.6 * s.regler / 100; const w = a.sicherung ? 0xff2020 : 0x33aa55; warn.color.setHex(w); warn.emissive.setHex(w); };
    },
    messgeraet(g, t) {
      box(g, 2.3, 1.9, 0.7, 0, 0.95, 0, mat(t === 'ampere' ? 0x1746d1 : 0xd7263d)); box(g, 2.3, 0.3, 0.9, 0, 0.15, 0.75, mat(0x222222));
      const sk = tafel(384, 256, zeichneSkala);
      const p = new T.Mesh(new T.PlaneGeometry(2.0, 1.33), new T.MeshBasicMaterial({ map: sk.t })); p.position.set(0, 1.08, 0.36); g.add(p);
      schild(g, teile[t].name, 0, 2.25, 0);
      return (s, a) => t === 'ampere' ? sk.neu(150, a.I, 'mA') : sk.neu(15, a.U, 'V');
    },
    halter(g) {
      box(g, 3.3, 0.38, 1.1, 0, 0.19, 0, mat(0xf4f6fb));
      const r = new T.Group(), l = new T.Group(); g.add(r); g.add(l); widerstand(r, 1.1); const b = birne(l);
      return (s, a) => { r.visible = s.prueffling === 'R'; l.visible = s.prueffling === 'L'; b.hell(l.visible ? Math.min(1, a.P / 1.2) : 0); };
    },
    schalter(g, t) {
      box(g, 2.6, 0.38, 1.1, 0, 0.19, 0, mat(0xf4f6fb));
      const h = new T.Group(); h.position.set(-0.4, 0.45, 0); g.add(h); box(h, 0.95, 0.09, 0.2, 0.42, 0, 0, messing());
      schild(g, teile[t].name, 0, 1.35, 0);
      return s => { h.rotation.z = (s.schalter ? s.schalter[t] : s.schalterZu) ? 0 : 0.6; };
    },
    wechsel(g, t) {
      box(g, 2.6, 0.38, 1.5, 0, 0.19, 0, mat(0xf4f6fb));
      const h = new T.Group(); h.position.set(-0.45, 0.45, 0); g.add(h); box(h, 1.0, 0.09, 0.18, 0.5, 0, 0, messing());
      schild(g, teile[t].name, 0, 1.35, 0);
      return s => { h.rotation.y = s.schalter[t] ? -0.34 : 0.34; };
    },
    zusatz(g, t) { box(g, 2.6, 0.38, 1.1, 0, 0.19, 0, mat(0xf4f6fb)); widerstand(g, 1.0); schild(g, teile[t].name, 0, 1.4, 0); },
    batterie(g, t) {
      box(g, 2.2, 1.6, 0.8, 0, 0.8, -0.1, mat(0xd7263d)); box(g, 2.22, 0.5, 0.82, 0, 1.0, -0.1, mat(0xf4f6fb)); box(g, 2.2, 0.38, 0.9, 0, 0.19, 0.75, mat(0x222222));
      schild(g, '4,5 V', 0, 1.0, 0.62, 0.4, '#14204a', '#f4f6fb'); schild(g, teile[t].name, 0, 2.0, 0);
    },
    lampe(g, t) {
      box(g, 2.6, 0.38, 1.1, 0, 0.19, 0, mat(0xf4f6fb)); const b = birne(g); schild(g, teile[t].name, 0, 1.85, 0);
      return (s, a) => { const raus = !!s.entfernt[t]; b.hell(raus ? 0 : a.hell[t] || 0); b.kopf.position.set(0, raus ? 0.05 : 0, raus ? 1.15 : 0); b.kopf.rotation.x = raus ? 1.35 : 0; };
    },
    probe(g, t) {
      box(g, 2.6, 0.38, 1.1, 0, 0.19, 0, mat(0xf4f6fb)); for (const s of [-1, 1]) box(g, 0.14, 0.34, 0.5, s * 0.5, 0.55, 0, messing());
      const m = mat(0xffffff), st = box(g, 1.3, 0.16, 0.26, 0, 0.8, 0, m); schild(g, teile[t].name, 0, 1.4, 0);
      return (s, a) => { st.visible = a.materialfarbe !== null; if (st.visible) m.color.copy(lin(a.materialfarbe)); };
    },
  };
  const gruppen = {}, buchsen = {}, treffer = [], neuern = [];
  for (const t in ORT) {
    const { x, z, b, typ } = ORT[t], g = gruppen[t] = new T.Group(); g.position.set(x, 0, z); szene.add(g);
    const f = BAU[typ](g, t); if (f) neuern.push([t, f]);
    b.forEach((p, i) => {
      const id = teile[t].buchsen[i], rot = i === 0;
      const m = mat(rot ? 0xd7263d : 0x1d3f9e, { emissive: 0x000000 });
      const z = new T.Mesh(new T.CylinderGeometry(0.17, 0.2, 0.24, 20), m); z.position.set(p[0], p[1] + 0.05, p[2]); g.add(z);
      const loch = new T.Mesh(new T.CylinderGeometry(0.08, 0.08, 0.02, 16), mat(0x111111)); loch.position.set(p[0], p[1] + 0.175, p[2]); g.add(loch);
      const h = new T.Mesh(new T.SphereGeometry(0.42, 10, 8), new T.MeshBasicMaterial({ visible: false })); h.position.copy(z.position); h.userData.id = id; g.add(h); treffer.push(h);
      if (ORT[t].vorn) schild(g, rot ? '+' : '–', p[0], p[1] - 0.17, p[2] + (typ === 'netz' ? 0.35 : 0.5), 0.26, '#fff', rot ? '#a5142a' : '#1d3f9e');
      buchsen[id] = { m, pos: new T.Vector3(x + p[0], p[1] + 0.15, ORT[t].z + p[2]) };
    });
  }
  const kabelGruppe = new T.Group(); szene.add(kabelGruppe);

  let th = -0.25, ph = 0.95, rad = 14.5, geplant = false, breite = 0, hoehe = 0;
  const ziel = new T.Vector3(0, 0.3, 0);
  function male() {
    geplant = false;
    const f = Math.max(1, 1.45 / (kamera.aspect || 1)), r = rad * f;
    kamera.position.set(ziel.x + r * Math.sin(ph) * Math.sin(th), ziel.y + r * Math.cos(ph), ziel.z + r * Math.sin(ph) * Math.cos(th));
    kamera.lookAt(ziel); renderer.render(szene, kamera);
  }
  const plane = () => { if (!geplant) { geplant = true; requestAnimationFrame(male); } };
  const groesse = new ResizeObserver(() => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h || (w === breite && h === hoehe)) return;
    breite = w; hoehe = h; renderer.setSize(w, h, false); kamera.aspect = w / h; kamera.updateProjectionMatrix(); plane();
  });
  groesse.observe(canvas);
  const zoom = f => { rad = Math.max(6, Math.min(24, rad * f)); plane(); };
  const drehe = (a, b) => { th += a; ph = Math.max(0.08, Math.min(1.45, ph + b)); plane(); };

  const finger = new Map(); let weg = 0, abstand = 0;
  canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); finger.set(e.pointerId, [e.clientX, e.clientY]); if (finger.size === 1) weg = 0; else { weg = 99; abstand = 0; } });
  canvas.addEventListener('pointermove', e => {
    const f = finger.get(e.pointerId); if (!f) return;
    const dx = e.clientX - f[0], dy = e.clientY - f[1]; f[0] = e.clientX; f[1] = e.clientY;
    if (finger.size === 2) {
      const [a, b] = [...finger.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (abstand) zoom(abstand / d); abstand = d;
    } else { weg += Math.abs(dx) + Math.abs(dy); if (weg > 6) drehe(-dx * 0.008, -dy * 0.006); }
  });
  const strahl = new T.Raycaster();
  canvas.addEventListener('pointerup', e => {
    finger.delete(e.pointerId); if (weg > 6) return;
    const r = canvas.getBoundingClientRect();
    strahl.setFromCamera(new T.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), kamera);
    const t = strahl.intersectObjects(treffer.filter(h => h.parent.visible))[0];
    if (t) beiBuchse(t.object.userData.id);
  });
  canvas.addEventListener('pointercancel', e => finger.delete(e.pointerId));
  canvas.addEventListener('wheel', e => { e.preventDefault(); zoom(e.deltaY > 0 ? 1.08 : 0.93); }, { passive: false });

  let kabelStand = '';
  return {
    zoom, drehe,
    blick(art) { [th, ph, rad] = { schraeg: [-0.25, 0.95, 14.5], oben: [0, 0.08, 14.5], vorn: [0, 1.32, 13] }[art]; plane(); },
    bild() { male(); try { return canvas.toDataURL('image/jpeg', 0.8); } catch { return ''; } },
    // Für Tests: Bildschirmposition einer Buchse
    punkt(id) { const v = buchsen[id].pos.clone().project(kamera), r = canvas.getBoundingClientRect(); return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]; },
    zeige(s, a, wahl) {
      for (const t in gruppen) gruppen[t].visible = s.teile.includes(t);
      for (const [t, f] of neuern) if (gruppen[t].visible) f(s, a);
      for (const id in buchsen) buchsen[id].m.emissive.setHex(id === wahl ? 0xffc400 : 0);
      const neu = JSON.stringify([s.teile, s.kabel]);
      if (neu !== kabelStand) {
        kabelStand = neu;
        while (kabelGruppe.children.length) { const k = kabelGruppe.children[0]; k.geometry.dispose(); k.material.dispose(); kabelGruppe.remove(k); }
        wege3d(s.teile, s.kabel).forEach(({ punkte, stecker }, i) => {
          const farbe = KABEL[i % KABEL.length], kurve = new T.CatmullRomCurve3(punkte.map(p => new T.Vector3(...p)));
          kabelGruppe.add(new T.Mesh(new T.TubeGeometry(kurve, punkte.length * 2, 0.055, 8), mat(farbe)));
          for (const e of stecker) { const st = new T.Mesh(new T.CylinderGeometry(0.1, 0.1, 0.34, 12), mat(farbe)); st.position.set(e[0], e[1] + 0.18, e[2]); kabelGruppe.add(st); }
        });
      }
      plane();
    },
  };
};
window.KABELFARBEN = KABEL.map(c => '#' + c.toString(16).padStart(6, '0'));
})();
