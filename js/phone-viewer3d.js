/**
 * ============================================================================
 * js/phone-viewer3d.js — Motor 3D WebGL PBR en tiempo real (Three.js 100% offline)
 * ============================================================================
 * Renderiza las 11 piezas del Smartphone Moderno en un estudio 3D WebGL real con:
 *  - Iluminación HDRI procedural de estudio (softboxes vía PMREMGenerator) +
 *    ACESFilmicToneMapping para reflejos metálicos y de cristal realistas.
 *  - Materiales PBR físicos (`MeshPhysicalMaterial`): aluminio anodizado,
 *    acero cepillado, cobre estampado con mapa de relieve (bumpMap) de
 *    micro-malla capilar, lentes ópticas de zafiro con clearcoat/reflejos AR,
 *    PCB multicapa con pistas vectoriales, contactos FPC dorados y vidrio
 *    esmerilado.
 *  - Geometrías biseladas reales (`ExtrudeGeometry` con chaflanes suaves),
 *    barriles ópticos cilíndricos multicapa, 18 imanes radiales Qi2, 14
 *    tornillos Torx Plus 3IP, PCB en L apilada con micro-esferas BGA y
 *    herramientas cilíndricas 3D con mango moleteado.
 * ============================================================================
 */
(function (global) {
  const PCSim = (global.PCSim = global.PCSim || {});

  /* ================= TEXTURAS PROCEDURALES CANVAS HD ================= */

  function makeCanvasTex(w, h, drawFn, repeatX = 1, repeatY = 1) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    drawFn(ctx, w, h);
    const tex = new THREE.CanvasTexture(c);
    tex.anisotropy = 8;
    if (repeatX !== 1 || repeatY !== 1) {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(repeatX, repeatY);
    }
    tex.needsUpdate = true;
    return tex;
  }

  let TEX = null;
  function getTextures() {
    if (TEX) return TEX;
    TEX = {
      brushedMetalBump: makeCanvasTex(256, 256, (ctx, w, h) => {
        ctx.fillStyle = '#808080';
        ctx.fillRect(0, 0, w, h);
        for (let y = 0; y < h; y++) {
          const v = 112 + Math.floor(Math.random() * 34);
          ctx.fillStyle = `rgb(${v},${v},${v})`;
          ctx.fillRect(0, y, w, 1);
        }
      }, 2, 2),

      copperLatticeBump: makeCanvasTex(512, 512, (ctx, w, h) => {
        ctx.fillStyle = '#555555';
        ctx.fillRect(0, 0, w, h);
        const step = 32;
        for (let y = 0; y < h; y += step) {
          for (let x = 0; x < w; x += step) {
            const g = ctx.createRadialGradient(x + step / 2, y + step / 2, 2, x + step / 2, y + step / 2, step * 0.52);
            g.addColorStop(0, '#f0f0f0');
            g.addColorStop(0.65, '#9a9a9a');
            g.addColorStop(1, '#303030');
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.moveTo(x + step / 2, y + 3);
            ctx.lineTo(x + step - 3, y + step / 2);
            ctx.lineTo(x + step / 2, y + step - 3);
            ctx.lineTo(x + 3, y + step / 2);
            ctx.closePath();
            ctx.fill();
          }
        }
      }, 2, 4),

      pcbColor: makeCanvasTex(512, 512, (ctx, w, h) => {
        ctx.fillStyle = '#141922';
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = '#232e40';
        ctx.lineWidth = 3;
        for (let i = 16; i < w; i += 24) {
          ctx.beginPath();
          ctx.moveTo(i, 0);
          ctx.lineTo(i, h);
          ctx.stroke();
        }
        ctx.strokeStyle = '#2d3c54';
        ctx.lineWidth = 2;
        for (let i = 24; i < h; i += 32) {
          ctx.beginPath();
          ctx.moveTo(0, i);
          ctx.lineTo(w * 0.65, i);
          ctx.lineTo(w * 0.72, i + 14);
          ctx.lineTo(w, i + 14);
          ctx.stroke();
        }
        for (let i = 0; i < 65; i++) {
          const vx = 20 + ((i * 73) % (w - 40));
          const vy = 20 + ((i * 97) % (h - 40));
          ctx.fillStyle = '#d4a12a';
          ctx.beginPath();
          ctx.arc(vx, vy, 3.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#090d14';
          ctx.beginPath();
          ctx.arc(vx, vy, 1.4, 0, Math.PI * 2);
          ctx.fill();
        }
      }),

      qi2CoilColor: makeCanvasTex(512, 512, (ctx, w, h) => {
        ctx.fillStyle = '#151b24';
        ctx.fillRect(0, 0, w, h);
        const cx = w / 2;
        const cy = h / 2;
        for (let r = 82; r <= 232; r += 7.5) {
          ctx.strokeStyle = r % 15 < 7.5 ? '#e69148' : '#b86224';
          ctx.lineWidth = 5.4;
          ctx.beginPath();
          ctx.arc(cx, cy, r, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.fillStyle = '#11161f';
        ctx.beginPath();
        ctx.arc(cx, cy, 74, 0, Math.PI * 2);
        ctx.fill();
      }),

      knurlBump: makeCanvasTex(256, 256, (ctx, w, h) => {
        ctx.fillStyle = '#606060';
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 4;
        for (let i = -h; i < w + h; i += 16) {
          ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + h, h); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(i + h, 0); ctx.lineTo(i, h); ctx.stroke();
        }
      }, 3, 2)
    };
    return TEX;
  }

  function makeLabelTex(bgColor, title, sub, accent = '#38bdf8') {
    return makeCanvasTex(512, 256, (ctx, w, h) => {
      ctx.fillStyle = bgColor;
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(255,255,255,0.14)';
      ctx.lineWidth = 6;
      ctx.strokeRect(10, 10, w - 20, h - 20);
      ctx.fillStyle = '#f8fafc';
      ctx.font = '700 42px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(title, w / 2, h * 0.42);
      if (sub) {
        ctx.fillStyle = accent;
        ctx.font = '600 24px ui-monospace, Menlo, monospace';
        ctx.fillText(sub, w / 2, h * 0.68);
      }
    });
  }

  /* ================= BIBLIOTECA DE MATERIALES PBR ================= */

  function createMaterials() {
    const t = getTextures();
    return {
      aluAnodized: new THREE.MeshPhysicalMaterial({
        color: 0xb7c2d0, metalness: 0.90, roughness: 0.22, clearcoat: 0.28,
        bumpMap: t.brushedMetalBump, bumpScale: 0.005
      }),
      aluDark: new THREE.MeshPhysicalMaterial({
        color: 0x1a202c, metalness: 0.86, roughness: 0.26, clearcoat: 0.25,
        bumpMap: t.brushedMetalBump, bumpScale: 0.005
      }),
      titaniumRing: new THREE.MeshPhysicalMaterial({
        color: 0x7e8a9c, metalness: 0.95, roughness: 0.14, clearcoat: 0.45
      }),
      steelBrushed: new THREE.MeshPhysicalMaterial({
        color: 0xb0bac8, metalness: 0.93, roughness: 0.20,
        bumpMap: t.brushedMetalBump, bumpScale: 0.008
      }),
      emiShield: new THREE.MeshPhysicalMaterial({
        color: 0xb9c3d0, metalness: 0.94, roughness: 0.22,
        bumpMap: t.brushedMetalBump, bumpScale: 0.006
      }),
      copperChamber: new THREE.MeshPhysicalMaterial({
        color: 0xc96b34, metalness: 0.92, roughness: 0.23, clearcoat: 0.2,
        bumpMap: t.copperLatticeBump, bumpScale: 0.042
      }),
      copperSmooth: new THREE.MeshPhysicalMaterial({
        color: 0xc56730, metalness: 0.94, roughness: 0.20
      }),
      goldContact: new THREE.MeshPhysicalMaterial({
        color: 0xeab928, metalness: 0.96, roughness: 0.14, clearcoat: 0.35
      }),
      oledGlass: new THREE.MeshPhysicalMaterial({
        color: 0x050810, metalness: 0.10, roughness: 0.04, clearcoat: 1.0, clearcoatRoughness: 0.03
      }),
      frostedGlass: new THREE.MeshPhysicalMaterial({
        color: 0xc8d2de, metalness: 0.14, roughness: 0.32, clearcoat: 0.85, clearcoatRoughness: 0.12
      }),
      matteBlack: new THREE.MeshPhysicalMaterial({
        color: 0x161c26, metalness: 0.18, roughness: 0.56
      }),
      graphitePad: new THREE.MeshPhysicalMaterial({
        color: 0x262d38, metalness: 0.42, roughness: 0.44,
        bumpMap: t.brushedMetalBump, bumpScale: 0.005
      }),
      flexRibbon: new THREE.MeshPhysicalMaterial({
        color: 0x11151d, metalness: 0.22, roughness: 0.36, clearcoat: 0.25
      }),
      pcb: new THREE.MeshPhysicalMaterial({
        map: t.pcbColor, metalness: 0.26, roughness: 0.46, clearcoat: 0.18
      }),
      batteryPouch: new THREE.MeshPhysicalMaterial({
        color: 0x1f2733, metalness: 0.48, roughness: 0.36, clearcoat: 0.2
      }),
      neodymium: new THREE.MeshPhysicalMaterial({
        color: 0x3a4556, metalness: 0.85, roughness: 0.28
      }),
      suctionGlass: new THREE.MeshPhysicalMaterial({
        color: 0x38bdf8, metalness: 0.05, roughness: 0.08, clearcoat: 1.0,
        transparent: true, opacity: 0.72
      }),
      knurledAlu: new THREE.MeshPhysicalMaterial({
        color: 0xd0d8e4, metalness: 0.92, roughness: 0.26,
        bumpMap: t.knurlBump, bumpScale: 0.025
      })
    };
  }

  /* ================= HELPER GEOMÉTRICO BEVELED CAD ================= */

  function roundedRectShape(w, h, r) {
    const s = new THREE.Shape();
    const x = -w / 2;
    const y = -h / 2;
    const rad = Math.min(r, w / 2, h / 2);
    s.moveTo(x + rad, y);
    s.lineTo(x + w - rad, y);
    s.quadraticCurveTo(x + w, y, x + w, y + rad);
    s.lineTo(x + w, y + h - rad);
    s.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    s.lineTo(x + rad, y + h);
    s.quadraticCurveTo(x, y + h, x, y + h - rad);
    s.lineTo(x, y + rad);
    s.quadraticCurveTo(x, y, x + rad, y);
    return s;
  }

  function makeBeveledPlate(w, h, depth, radius, bevel, mat) {
    const shape = roundedRectShape(w, h, radius);
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: Math.max(0.01, depth - bevel * 2),
      bevelEnabled: bevel > 0,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 4,
      curveSegments: 16
    });
    geo.center();
    const mesh = new THREE.Mesh(geo, mat);
    return mesh;
  }

  function makeSapphireLensAssembly(rOuter, height, tintHex, M) {
    const g = new THREE.Group();
    // Barril exterior CNC de titanio
    const barrel = new THREE.Mesh(
      new THREE.CylinderGeometry(rOuter, rOuter * 1.03, height, 36),
      M.titaniumRing
    );
    barrel.rotation.x = Math.PI / 2;
    barrel.position.z = height / 2;
    g.add(barrel);

    // Aro biselado superior pulido
    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(rOuter * 0.94, rOuter * 0.075, 16, 36),
      M.steelBrushed
    );
    rim.position.z = height;
    g.add(rim);

    // Baffle negro interior profundo
    const inner = new THREE.Mesh(
      new THREE.CylinderGeometry(rOuter * 0.84, rOuter * 0.72, height * 0.85, 32),
      M.matteBlack
    );
    inner.rotation.x = Math.PI / 2;
    inner.position.z = height * 0.56;
    g.add(inner);

    // Anillo óptico oscuro con recubrimiento antirreflejo AR (azul/índigo profundo)
    const coatingMat = new THREE.MeshPhysicalMaterial({
      color: 0x040712, metalness: 0.55, roughness: 0.06, clearcoat: 1.0,
      emissive: tintHex, emissiveIntensity: 0.34
    });
    const arRing = new THREE.Mesh(
      new THREE.CylinderGeometry(rOuter * 0.62, rOuter * 0.62, 0.03, 32),
      coatingMat
    );
    arRing.rotation.x = Math.PI / 2;
    arRing.position.z = height * 0.88;
    g.add(arRing);

    // Pupila central obsidiana profunda
    const pupil = new THREE.Mesh(
      new THREE.CylinderGeometry(rOuter * 0.34, rOuter * 0.34, 0.048, 24),
      new THREE.MeshPhysicalMaterial({ color: 0x010205, metalness: 0.1, roughness: 0.04, clearcoat: 0.8 })
    );
    pupil.rotation.x = Math.PI / 2;
    pupil.position.z = height * 0.92;
    g.add(pupil);

    // Cúpula esférica de cristal de zafiro ultratransparente (sin velar la óptica oscura)
    const domeMat = new THREE.MeshPhysicalMaterial({
      color: 0x030712, metalness: 0.04, roughness: 0.02, clearcoat: 1.0,
      transparent: true, opacity: 0.09
    });
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(rOuter * 0.86, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.28),
      domeMat
    );
    dome.rotation.x = Math.PI / 2;
    dome.position.z = height * 0.22;
    g.add(dome);

    return g;
  }

  function makeFpcConnector(w, h, M, pinCount = 8) {
    const g = new THREE.Group();
    const housing = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.065), M.matteBlack);
    g.add(housing);
    const step = (w - 0.08) / pinCount;
    for (let i = 0; i < pinCount; i++) {
      const px = -w / 2 + 0.04 + (i + 0.5) * step;
      const pinTop = new THREE.Mesh(new THREE.BoxGeometry(step * 0.55, h * 0.24, 0.075), M.goldContact);
      pinTop.position.set(px, h * 0.28, 0.008);
      const pinBot = pinTop.clone();
      pinBot.position.y = -h * 0.28;
      g.add(pinTop, pinBot);
    }
    return g;
  }

  function makeMicroScrew(r, bitHex, M) {
    const g = new THREE.Group();
    const head = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.9, 0.045, 16), M.steelBrushed);
    head.rotation.x = Math.PI / 2;
    const drive = new THREE.Mesh(
      new THREE.CylinderGeometry(r * 0.45, r * 0.45, 0.052, 6),
      new THREE.MeshStandardMaterial({ color: bitHex, metalness: 0.6, roughness: 0.3 })
    );
    drive.rotation.x = Math.PI / 2;
    g.add(head, drive);
    return g;
  }

  /* ================= 11 MAQUETAS PBR WEBGL ================= */

  // 1. CHASIS UNIBODY Smartphone Moderno
  function buildChassis(M) {
    const g = new THREE.Group();
    // Cuerpo unibody aluminio forjado con biseles suaves
    const body = makeBeveledPlate(1.78, 3.64, 0.22, 0.28, 0.035, M.aluAnodized);
    g.add(body);

    // Cristal frontal OLED LTPO con isla superior
    const screen = makeBeveledPlate(1.66, 3.52, 0.03, 0.23, 0.008, M.oledGlass);
    screen.position.z = 0.105;
    g.add(screen);

    const island = makeBeveledPlate(0.54, 0.14, 0.015, 0.068, 0.003, M.matteBlack);
    island.position.set(0, 1.54, 0.122);
    g.add(island);
    const selfieDot = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.02, 20), new THREE.MeshPhysicalMaterial({ color: 0x1d4ed8, roughness: 0.08, clearcoat: 1.0 }));
    selfieDot.rotation.x = Math.PI / 2;
    selfieDot.position.set(0.16, 1.54, 0.124);
    g.add(selfieDot);

    // Cara trasera: Plateau horizontal de ancho completo + Ventana trasera de vidrio templado limpia
    const plateau = makeBeveledPlate(1.56, 0.92, 0.11, 0.18, 0.024, M.aluAnodized);
    plateau.position.set(0, 1.18, -0.14);
    g.add(plateau);

    const rearGlass = makeBeveledPlate(1.52, 2.26, 0.03, 0.20, 0.01, M.frostedGlass);
    rearGlass.position.set(0, -0.52, -0.106);
    g.add(rearGlass);

    // 3 lentes ópticas cilíndricas de zafiro en la cara trasera (-Z)
    [[-0.44, 1.38, 0x4f46e5], [-0.44, 0.98, 0x0ea5e9], [-0.04, 1.18, 0x7c3aed]].forEach(([lx, ly, tint]) => {
      const lens = makeSapphireLensAssembly(0.18, 0.10, tint, M);
      lens.rotation.y = Math.PI;
      lens.position.set(lx, ly, -0.18);
      g.add(lens);
    });

    // Flash adaptativo + Escáner LiDAR (derecha del plateau)
    const flash = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.03, 24), new THREE.MeshPhysicalMaterial({ color: 0xfef3c7, roughness: 0.15, clearcoat: 1.0 }));
    flash.rotation.x = Math.PI / 2;
    flash.position.set(0.52, 1.38, -0.195);
    const lidar = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.03, 24), new THREE.MeshPhysicalMaterial({ color: 0x0b0f1e, roughness: 0.08, clearcoat: 1.0 }));
    lidar.rotation.x = Math.PI / 2;
    lidar.position.set(0.52, 0.98, -0.195);
    g.add(flash, lidar);

    // Botones laterales mecanizados
    const btnPwr = makeBeveledPlate(0.05, 0.42, 0.06, 0.02, 0.008, M.titaniumRing);
    btnPwr.position.set(0.90, 0.46, 0);
    const btnCam = makeBeveledPlate(0.04, 0.30, 0.06, 0.015, 0.006, M.aluDark);
    btnCam.position.set(0.895, -0.56, 0);
    const btnAct = makeBeveledPlate(0.05, 0.18, 0.06, 0.02, 0.008, M.titaniumRing);
    btnAct.position.set(-0.90, 0.82, 0);
    const btnVolU = makeBeveledPlate(0.05, 0.32, 0.06, 0.02, 0.008, M.titaniumRing);
    btnVolU.position.set(-0.90, 0.42, 0);
    const btnVolD = btnVolU.clone();
    btnVolD.position.y = 0.02;
    g.add(btnPwr, btnCam, btnAct, btnVolU, btnVolD);

    // Borde inferior: cavidad USB-C + lengüeta dorada + 2 tornillos Pentalobe P2
    const usbcHole = makeBeveledPlate(0.32, 0.09, 0.04, 0.04, 0.005, M.matteBlack);
    usbcHole.rotation.x = Math.PI / 2;
    usbcHole.position.set(0, -1.82, 0);
    const usbcTongue = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.03, 0.025), M.goldContact);
    usbcTongue.position.set(0, -1.81, 0);
    g.add(usbcHole, usbcTongue);

    [-0.28, 0.28].forEach((sx) => {
      const p2 = makeMicroScrew(0.036, 0x0284c7, M);
      p2.rotation.x = Math.PI / 2;
      p2.position.set(sx, -1.815, 0);
      g.add(p2);
    });
    return g;
  }

  // 2. PANTALLA OLED LTPO 6,3" 120 HZ
  function buildDisplay(M) {
    const g = new THREE.Group();
    const frame = makeBeveledPlate(1.74, 3.54, 0.08, 0.24, 0.015, M.aluDark);
    const glass = makeBeveledPlate(1.66, 3.46, 0.03, 0.21, 0.008, M.oledGlass);
    glass.position.z = 0.036;
    g.add(frame, glass);

    // Lámina trasera térmica de grafito y escudo de cobre
    const backShield = makeBeveledPlate(1.52, 3.02, 0.025, 0.12, 0.005, M.graphitePad);
    backShield.position.set(0, 0.04, -0.048);
    g.add(backShield);

    const copperFoil = makeBeveledPlate(1.36, 2.42, 0.018, 0.08, 0.004, M.copperSmooth);
    copperFoil.position.set(0, 0.06, -0.058);
    g.add(copperFoil);

    // Driver IC OLED dorado inferior + sensor ambiental superior
    const driverIc = makeBeveledPlate(1.04, 0.24, 0.05, 0.03, 0.008, M.goldContact);
    driverIc.position.set(0, -1.48, -0.065);
    const topSensor = makeBeveledPlate(0.66, 0.18, 0.05, 0.03, 0.008, M.matteBlack);
    topSensor.position.set(0, 1.48, -0.065);
    g.add(driverIc, topSensor);

    // 2 cables flex FPC saliendo por el canto derecho
    [[0.62, 0.42, 0.18], [-0.28, 0.48, 0.24]].forEach(([fy, fw, fh]) => {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(fw, fh, 0.018), M.flexRibbon);
      rib.position.set(0.86 + fw / 2, fy, -0.035);
      const plug = makeFpcConnector(0.14, fh * 1.15, M, 7);
      plug.position.set(0.86 + fw + 0.04, fy, -0.028);
      g.add(rib, plug);
    });
    return g;
  }

  // 3. PANEL TRASERO VIDRIO TEMPLADO + BOBINA QI2 (18 IMANES + ESPIRAL COBRE)
  function buildRearGlass(M) {
    const g = new THREE.Group();
    const plate = makeBeveledPlate(1.92, 2.94, 0.08, 0.24, 0.016, M.frostedGlass);
    g.add(plate);

    const innerRim = makeBeveledPlate(1.76, 2.78, 0.04, 0.18, 0.01, M.aluDark);
    innerRim.position.z = 0.038;
    g.add(innerRim);

    // Espiral inductiva de cobre Qi2 en relieve 3D
    const coilDisc = new THREE.Mesh(
      new THREE.CylinderGeometry(0.58, 0.58, 0.045, 48),
      new THREE.MeshPhysicalMaterial({ map: getTextures().qi2CoilColor, metalness: 0.85, roughness: 0.24, clearcoat: 0.3 })
    );
    coilDisc.rotation.x = Math.PI / 2;
    coilDisc.position.set(0, 0.16, 0.075);
    g.add(coilDisc);

    // 18 bloques magnéticos de neodimio dispuestos radialmente en 3D
    for (let i = 0; i < 18; i++) {
      const ang = (i / 18) * Math.PI * 2;
      const mag = makeBeveledPlate(0.14, 0.09, 0.055, 0.015, 0.008, M.neodymium);
      mag.position.set(Math.cos(ang) * 0.70, 0.16 + Math.sin(ang) * 0.70, 0.085);
      mag.rotation.z = ang + Math.PI / 2;
      g.add(mag);
    }

    // Barra magnética de alineación inferior
    const alignBar = makeBeveledPlate(0.14, 0.50, 0.055, 0.025, 0.008, M.neodymium);
    alignBar.position.set(0, -0.92, 0.085);
    g.add(alignBar);

    // Flex lateral de cobre + conector FPC
    const flex = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.13, 0.02), M.copperSmooth);
    flex.position.set(0.72, -0.42, 0.075);
    const plug = makeFpcConnector(0.16, 0.24, M, 6);
    plug.position.set(1.10, -0.42, 0.088);
    g.add(flex, plug);

    return g;
  }

  // 4. BATERÍA LI-ION EN BANDEJA ATORNILLADA 14× TORX PLUS 3IP
  function buildBattery(M) {
    const g = new THREE.Group();
    // Base estampada de acero inoxidable
    const base = makeBeveledPlate(1.88, 3.04, 0.05, 0.14, 0.01, M.steelBrushed);
    base.position.z = -0.09;
    g.add(base);

    // 4 paredes perimetrales extruidas de la bandeja rígida
    const wallL = makeBeveledPlate(0.11, 2.94, 0.21, 0.03, 0.012, M.steelBrushed);
    wallL.position.set(-0.88, 0, 0.01);
    const wallR = wallL.clone();
    wallR.position.x = 0.88;
    const wallT = makeBeveledPlate(1.84, 0.11, 0.21, 0.03, 0.012, M.steelBrushed);
    wallT.position.set(0, 1.46, 0.01);
    const wallB = wallT.clone();
    wallB.position.y = -1.46;
    g.add(wallL, wallR, wallT, wallB);

    // Celda Li-Ion de alta densidad alojada DENTRO de la bandeja
    const cellTex = makeLabelTex('#1d2532', 'LI-ION 3,88 V', '15,8 Wh · BANDEJA 3IP', '#38bdf8');
    const cellMat = new THREE.MeshPhysicalMaterial({ map: cellTex, metalness: 0.45, roughness: 0.34, clearcoat: 0.2 });
    const cell = makeBeveledPlate(1.62, 2.66, 0.17, 0.08, 0.018, cellMat);
    cell.position.set(0, -0.06, 0.015);
    g.add(cell);

    // Placa BMS protectora superior
    const bms = makeBeveledPlate(1.58, 0.14, 0.11, 0.02, 0.008, M.matteBlack);
    bms.position.set(0, 1.32, 0.02);
    g.add(bms);

    // Pista trasera de adhesivo electro-despegable 12 V
    const backAdhTex = makeLabelTex('#cbd5e1', 'ADHESIVO 12 V CC', 'LIBERACIÓN ELÉCTRICA', '#0284c7');
    const backAdh = new THREE.Mesh(
      new THREE.PlaneGeometry(1.42, 2.38),
      new THREE.MeshStandardMaterial({ map: backAdhTex, roughness: 0.5 })
    );
    backAdh.rotation.y = Math.PI;
    backAdh.position.z = -0.118;
    g.add(backAdh);

    // 14 pestañas perimetrales con micro-tornillos Torx Plus 3IP ámbar
    const tabs = [
      [-1.02, 1.12], [-1.02, 0.56], [-1.02, 0], [-1.02, -0.56], [-1.02, -1.12],
      [1.02, 1.12], [1.02, 0.56], [1.02, 0], [1.02, -0.56], [1.02, -1.12],
      [-0.48, 1.58], [0.48, 1.58], [-0.48, -1.58], [0.48, -1.58]
    ];
    tabs.forEach(([tx, ty]) => {
      const tab = makeBeveledPlate(0.18, 0.18, 0.05, 0.045, 0.008, M.steelBrushed);
      tab.position.set(tx, ty, -0.05);
      const scr = makeMicroScrew(0.052, 0xd97706, M);
      scr.position.set(tx, ty, -0.01);
      g.add(tab, scr);
    });

    // Cable flex de alimentación + conector FPC dorado
    const flex = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.16, 0.022), M.flexRibbon);
    flex.position.set(-0.82, 1.24, 0.115);
    const plug = makeFpcConnector(0.18, 0.28, M, 6);
    plug.position.set(-1.14, 1.24, 0.125);
    g.add(flex, plug);

    return g;
  }

  // 5. CÁMARA DE VAPOR DE COBRE CON MICRO-MALLA (SILUETA ASIMÉTRICA REAL)
  function buildVapor(M) {
    const g = new THREE.Group();
    // Silueta asimétrica en L invertida con recorte para el módulo de cámaras
    const s = new THREE.Shape();
    s.moveTo(-0.88, -1.62);
    s.lineTo(0.88, -1.62);
    s.lineTo(0.88, 1.62);
    s.lineTo(-0.08, 1.62);
    s.lineTo(-0.08, 0.56);
    s.lineTo(-0.88, 0.56);
    s.closePath();

    const geo = new THREE.ExtrudeGeometry(s, {
      depth: 0.07,
      bevelEnabled: true,
      bevelThickness: 0.018,
      bevelSize: 0.018,
      bevelSegments: 4
    });
    geo.center();
    const plate = new THREE.Mesh(geo, M.copperChamber);
    g.add(plate);

    // Meseta central abombada de la cámara capilar
    const dome = makeBeveledPlate(0.92, 2.18, 0.04, 0.10, 0.015, M.copperChamber);
    dome.position.set(0.24, -0.18, 0.045);
    g.add(dome);

    // Parche térmico de grafito sobre zona del SoC
    const pad = makeBeveledPlate(0.42, 0.64, 0.035, 0.03, 0.006, M.graphitePad);
    pad.position.set(-0.46, 0.04, 0.062);
    g.add(pad);

    // 6 arandelas doradas de fijación perimetral
    [[-0.84, 0.48], [-0.84, -1.56], [0.84, 1.56], [0.84, -1.56], [-0.02, 1.56], [0.06, -1.56]].forEach(([ox, oy]) => {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.024, 12, 24), M.goldContact);
      ring.position.set(ox, oy, 0.05);
      g.add(ring);
    });
    return g;
  }

  // 6. PLACA LÓGICA APILADA (DOBLE PCB EN L + INTERPOSER BGA + BLINDAJES EMI)
  function buildLogicBoard(M) {
    const g = new THREE.Group();
    function lShapeGeo(depth, shrink = 0) {
      const s = new THREE.Shape();
      const k = shrink;
      s.moveTo(-1.26 + k, -0.96 + k);
      s.lineTo(1.26 - k, -0.96 + k);
      s.lineTo(1.26 - k, -0.06 - k);
      s.lineTo(-0.04 - k, -0.06 - k);
      s.lineTo(-0.04 - k, 1.06 - k);
      s.lineTo(-1.26 + k, 1.06 - k);
      s.closePath();
      const geo = new THREE.ExtrudeGeometry(s, {
        depth, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 3
      });
      geo.center();
      return geo;
    }

    // PCB Superior (Cómputo) y PCB Inferior (RF / NAND)
    const pcbTop = new THREE.Mesh(lShapeGeo(0.055), M.pcb);
    pcbTop.position.z = 0.085;
    const pcbBot = new THREE.Mesh(lShapeGeo(0.055), M.pcb);
    pcbBot.position.z = -0.085;
    // Marco Interposer dorado entre las dos placas apiladas
    const interposer = new THREE.Mesh(lShapeGeo(0.095, 0.06), M.copperSmooth);
    g.add(pcbTop, interposer, pcbBot);

    // Fila real de micro-esferas doradas BGA visibles en los cantos
    for (let i = 0; i < 16; i++) {
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.024, 10, 10), M.goldContact);
      ball.position.set(-1.12 + i * 0.15, -0.92, 0);
      g.add(ball);
    }

    // 4 Blindajes EMI metálicos en relieve con etiquetas grabadas láser
    const cans = [
      { x: -0.66, y: 0.62, w: 0.78, h: 0.48, d: 0.08, t: 'PMIC', s: 'POWER' },
      { x: -0.66, y: -0.14, w: 0.84, h: 0.76, d: 0.11, t: 'SoC 3 nm', s: 'CPU·GPU·NPU' },
      { x: 0.24, y: -0.52, w: 0.68, h: 0.52, d: 0.08, t: 'LPDDR5X', s: '12 GB' },
      { x: 0.88, y: -0.52, w: 0.54, h: 0.52, d: 0.08, t: 'WI-FI 7', s: '5G RF' }
    ];
    cans.forEach((c) => {
      const can = makeBeveledPlate(c.w, c.h, c.d, 0.04, 0.012, M.emiShield);
      can.position.set(c.x, c.y, 0.12 + c.d / 2);
      const lbl = new THREE.Mesh(
        new THREE.PlaneGeometry(c.w * 0.86, c.h * 0.64),
        new THREE.MeshStandardMaterial({ map: makeLabelTex('#cbd5e1', c.t, c.s, '#0f172a'), metalness: 0.7, roughness: 0.25 })
      );
      lbl.position.set(c.x, c.y, 0.12 + c.d + 0.004);
      g.add(can, lbl);
    });

    // 6 Zócalos FPC dorados reales + Micro-coaxial RF + Condensadores SMD
    [[-0.64, 0.96, 0.46, 0.12], [0.34, -0.16, 0.48, 0.12], [0.92, -0.16, 0.36, 0.12], [-0.64, -0.82, 0.42, 0.12], [0.32, -0.85, 0.42, 0.12]].forEach(([fx, fy, fw, fh]) => {
      const fpc = makeFpcConnector(fw, fh, M, 9);
      fpc.position.set(fx, fy, 0.14);
      g.add(fpc);
    });
    const rfJack = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.07, 18), M.goldContact);
    rfJack.rotation.x = Math.PI / 2;
    rfJack.position.set(1.14, -0.34, 0.15);
    g.add(rfJack);

    // Chip NAND NVMe trasero
    const nand = makeBeveledPlate(0.84, 0.62, 0.07, 0.04, 0.01, M.matteBlack);
    nand.position.set(-0.62, 0.22, -0.15);
    g.add(nand);

    return g;
  }

  // 7. MÓDULO TRIPLE CÁMARA PRO 48 MP + LIDAR
  function buildCamera(M) {
    const g = new THREE.Group();
    // Bloque óptico CNC negro en dos cuerpos unidos
    const leftBlock = makeBeveledPlate(1.12, 2.08, 0.34, 0.16, 0.025, M.aluDark);
    leftBlock.position.set(-0.46, 0.22, 0);
    const rightBlock = makeBeveledPlate(1.04, 1.38, 0.34, 0.16, 0.025, M.aluDark);
    rightBlock.position.set(0.46, 0.22, 0);
    g.add(leftBlock, rightBlock);

    // 3 barriles ópticos telescópicos de zafiro multicapa
    [[-0.46, 0.72, 0.42, 0x4f46e5], [-0.46, -0.28, 0.41, 0x0ea5e9], [0.46, 0.22, 0.43, 0x7c3aed]].forEach(([lx, ly, lr, tint]) => {
      const lens = makeSapphireLensAssembly(lr, 0.32, tint, M);
      lens.position.set(lx, ly, 0.15);
      g.add(lens);
    });

    // Actuadores electromagnéticos OIS traseros de cobre y acero
    const ois1 = makeBeveledPlate(0.76, 0.76, 0.06, 0.06, 0.01, M.copperSmooth);
    ois1.position.set(-0.46, 0.72, -0.19);
    const ois2 = makeBeveledPlate(0.76, 0.76, 0.06, 0.06, 0.01, M.steelBrushed);
    ois2.position.set(-0.46, -0.28, -0.19);
    const tetra = makeBeveledPlate(0.78, 0.96, 0.08, 0.06, 0.01, M.titaniumRing);
    tetra.position.set(0.46, 0.22, -0.20);
    g.add(ois1, ois2, tetra);

    // 3 cables flex MIPI-CSI saliendo por debajo con conectores FPC dorados
    [-0.64, -0.08, 0.48].forEach((fx) => {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.72, 0.022), M.flexRibbon);
      rib.position.set(fx, -1.08, -0.06);
      const plug = makeFpcConnector(0.36, 0.15, M, 9);
      plug.position.set(fx, -1.46, -0.04);
      g.add(rib, plug);
    });
    return g;
  }

  // 8. MÓDULO BIOMÉTRICO FRONTAL 3D
  function buildBiometric(M) {
    const g = new THREE.Group();
    const housing = makeBeveledPlate(2.58, 0.92, 0.24, 0.12, 0.022, M.aluDark);
    housing.position.y = 0.22;
    g.add(housing);

    // Cámara IR izquierda + Proyector VCSEL centro + Cámara Selfie derecha
    const irLens = makeSapphireLensAssembly(0.28, 0.18, 0xdb2777, M);
    irLens.position.set(-0.82, 0.22, 0.11);
    const selfieLens = makeSapphireLensAssembly(0.30, 0.20, 0x0ea5e9, M);
    selfieLens.position.set(0.82, 0.22, 0.11);

    const dotHousing = makeBeveledPlate(0.48, 0.48, 0.14, 0.06, 0.015, M.titaniumRing);
    dotHousing.position.set(0, 0.22, 0.15);
    const dotCrystal = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.32, 0.06),
      new THREE.MeshPhysicalMaterial({ color: 0x312e81, emissive: 0x6d28d9, emissiveIntensity: 0.35, roughness: 0.05, clearcoat: 1.0 })
    );
    dotCrystal.position.set(0, 0.22, 0.22);
    g.add(irLens, dotHousing, dotCrystal, selfieLens);

    // Orejetas laterales de anclaje + doble flex cifrado inferior
    [-1.40, 1.40].forEach((ox) => {
      const ear = makeBeveledPlate(0.24, 0.32, 0.06, 0.05, 0.008, M.steelBrushed);
      ear.position.set(ox, 0.22, -0.06);
      g.add(ear);
    });
    const rib1 = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.72, 0.02), M.flexRibbon);
    rib1.position.set(-0.28, -0.56, -0.04);
    const plug1 = makeFpcConnector(0.42, 0.15, M, 10);
    plug1.position.set(-0.28, -0.94, -0.02);
    const rib2 = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.64, 0.02), M.flexRibbon);
    rib2.position.set(0.38, -0.52, -0.04);
    const plug2 = makeFpcConnector(0.34, 0.15, M, 8);
    plug2.position.set(0.38, -0.86, -0.02);
    g.add(rib1, plug1, rib2, plug2);
    return g;
  }

  // 9. MOTOR HÁPTICO LINEAL (ACTUADOR RESONANTE LRA)
  function buildHaptic(M) {
    const g = new THREE.Group();
    const block = makeBeveledPlate(2.42, 1.08, 0.38, 0.11, 0.024, M.aluDark);
    g.add(block);

    const topPlate = makeBeveledPlate(1.76, 0.88, 0.05, 0.06, 0.01, M.titaniumRing);
    topPlate.position.set(-0.24, 0, 0.19);
    g.add(topPlate);

    // Vista trasera técnica: bobina de cobre + masa de tungsteno + resortes
    const coil = makeBeveledPlate(0.92, 0.56, 0.08, 0.05, 0.01, M.copperSmooth);
    coil.position.set(0, 0, -0.18);
    const massL = makeBeveledPlate(0.42, 0.72, 0.08, 0.04, 0.01, M.steelBrushed);
    massL.position.set(-0.74, 0, -0.18);
    const massR = massL.clone();
    massR.position.x = 0.74;
    g.add(coil, massL, massR);

    // Orejetas CNC laterales con tornillos Phillips #000
    [-1.36, 1.36].forEach((ox) => {
      const ear = makeBeveledPlate(0.34, 0.38, 0.07, 0.08, 0.01, M.steelBrushed);
      ear.position.set(ox, 0, -0.10);
      const scr = makeMicroScrew(0.075, 0x059669, M);
      scr.position.set(ox, 0, -0.05);
      g.add(ear, scr);
    });

    // Flex superior
    const flex = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.48, 0.022), M.flexRibbon);
    flex.position.set(0.68, 0.74, -0.05);
    const plug = makeFpcConnector(0.34, 0.15, M, 6);
    plug.position.set(0.68, 1.00, -0.03);
    g.add(flex, plug);
    return g;
  }

  // 10. PUERTO MODULAR USB-C (10 GBPS) + ALTAVOZ ACÚSTICO IP68
  function buildUsbcSpeaker(M) {
    const g = new THREE.Group();
    // Izquierda: Circuito rígido-flexible USB-C + receptáculo metálico HUECO real
    const pcbStrip = makeBeveledPlate(1.48, 0.96, 0.05, 0.10, 0.01, M.pcb);
    pcbStrip.position.set(-0.78, -0.08, -0.06);
    g.add(pcbStrip);

    // Carcasa metálica USB-C hueca (4 paredes + lengüeta dorada interior)
    const usbcTop = makeBeveledPlate(0.72, 0.46, 0.04, 0.04, 0.008, M.steelBrushed);
    usbcTop.position.set(-0.78, -0.64, 0.14);
    const usbcBot = usbcTop.clone();
    usbcBot.position.z = -0.10;
    const usbcL = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.46, 0.24), M.steelBrushed);
    usbcL.position.set(-1.12, -0.64, 0.02);
    const usbcR = usbcL.clone();
    usbcR.position.x = -0.44;
    const tongue = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.36, 0.035), M.goldContact);
    tongue.position.set(-0.78, -0.66, 0.02);
    g.add(usbcTop, usbcBot, usbcL, usbcR, tongue);

    // Micrófono inferior dorado + flex superior hacia placa lógica
    const mic = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.07, 24), M.goldContact);
    mic.rotation.x = Math.PI / 2;
    mic.position.set(-1.32, -0.42, 0.01);
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.68, 0.022), M.flexRibbon);
    rib.position.set(-0.78, 0.66, -0.04);
    const plug = makeFpcConnector(0.40, 0.15, M, 10);
    plug.position.set(-0.78, 1.02, -0.02);
    g.add(mic, rib, plug);

    // Derecha: Caja acústica sellada del altavoz inferior
    const spkBox = makeBeveledPlate(1.24, 1.68, 0.34, 0.14, 0.026, M.aluDark);
    spkBox.position.set(0.92, -0.04, 0.04);
    const driver = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.48, 0.09, 36), M.titaniumRing);
    driver.rotation.x = Math.PI / 2;
    driver.position.set(0.92, 0.12, 0.22);
    const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.36, 0.08, 32), M.matteBlack);
    cone.rotation.x = Math.PI / 2;
    cone.position.set(0.92, 0.12, 0.24);
    const spring1 = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.16, 0.08), M.goldContact);
    spring1.position.set(0.76, 0.88, 0.10);
    const spring2 = spring1.clone();
    spring2.position.x = 1.08;
    g.add(spkBox, driver, cone, spring1, spring2);

    return g;
  }

  // 11. KIT DE PRECISIÓN DE TALLER 3D (DESTORNILLADOR MOLETEADO + 4 PUNTAS + VENTOSA)
  function buildTools(M) {
    const g = new THREE.Group();
    // 1) Destornillador cilíndrico de aluminio anodizado con zona moleteada
    const handleTop = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.85, 28), M.aluAnodized);
    handleTop.position.set(-1.12, 0.62, 0);
    const handleKnurl = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.165, 0.96, 28), M.knurledAlu);
    handleKnurl.position.set(-1.12, -0.26, 0);
    const capSpin = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.17, 0.22, 28), new THREE.MeshPhysicalMaterial({ color: 0x0284c7, metalness: 0.72, roughness: 0.22, clearcoat: 0.5 }));
    capSpin.position.set(-1.12, 1.16, 0);
    const coneTip = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.07, 0.34, 24), M.steelBrushed);
    coneTip.position.set(-1.12, -0.90, 0);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.72, 16), M.steelBrushed);
    shaft.position.set(-1.12, -1.40, 0);
    g.add(handleTop, handleKnurl, capSpin, coneTip, shaft);

    // 2) Las 4 puntas intercambiables en soporte codificado (P2, Y000, 3IP, #000)
    [
      { y: 0.88, col: 0x0284c7, t: 'P2', s: '0,8 mm' },
      { y: 0.30, col: 0x7c3aed, t: 'Y000', s: '0,6 mm' },
      { y: -0.28, col: 0xd97706, t: '3IP', s: '14× BAT' },
      { y: -0.86, col: 0x059669, t: '#000', s: 'PLACA' }
    ].forEach((b) => {
      const bitShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.04, 0.56, 6), M.steelBrushed);
      bitShaft.rotation.z = Math.PI / 2;
      bitShaft.position.set(-0.46, b.y, 0);
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.14, 16), new THREE.MeshStandardMaterial({ color: b.col, metalness: 0.5, roughness: 0.3 }));
      collar.rotation.z = Math.PI / 2;
      collar.position.set(-0.34, b.y, 0);
      const tag = makeBeveledPlate(0.86, 0.34, 0.10, 0.08, 0.015, new THREE.MeshPhysicalMaterial({
        map: makeLabelTex('#0f172a', b.t, b.s, '#' + b.col.toString(16).padStart(6, '0')),
        metalness: 0.3, roughness: 0.35
      }));
      tag.position.set(0.24, b.y, 0);
      g.add(bitShaft, collar, tag);
    });

    // 3) Ventosa azul translúcida de precisión 3D (campana + anilla)
    const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.52, 0.24, 36), M.suctionGlass);
    bell.rotation.x = Math.PI / 2;
    bell.position.set(1.24, 0.58, 0.04);
    const pullRing = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.052, 16, 32), M.suctionGlass);
    pullRing.position.set(1.24, 0.58, 0.34);
    g.add(bell, pullRing);

    // 4) Espátula ESD negra + púa triangular azul
    const spudger = makeBeveledPlate(0.14, 1.48, 0.08, 0.05, 0.015, M.matteBlack);
    spudger.position.set(1.36, -0.56, 0);
    spudger.rotation.z = -0.18;
    const pick = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.04, 3), M.suctionGlass);
    pick.rotation.x = Math.PI / 2;
    pick.position.set(0.94, -0.82, 0.14);
    g.add(spudger, pick);

    return g;
  }

  /* ================= CATÁLOGO DE MODELOS ================= */
  const MODELS = {
    chassis: {
      id: 'chassis',
      title: 'Smartphone Moderno — Chasis Unibody de Aluminio (WebGL PBR)',
      subtitle: 'Rota 360° el chasis de aluminio anodizado con iluminación de estudio, plateau de 3 lentes de zafiro, ventana trasera de vidrio y borde inferior USB-C + Pentalobe P2.',
      defaultRot: { x: 0.28, y: 0.55 },
      edgeRot: { x: 0.18, y: 1.54 },
      camDist: 5.5,
      sideLabels: {
        front: 'Cara frontal: Pantalla OLED LTPO 6,3" con reflejo especular e isla de sensores (entrada única al interior)',
        back: 'Cara trasera: Aluminio unibody, plateau horizontal de 3 lentes de zafiro + LiDAR y ventana de vidrio Qi2',
        edge: 'Cantos: Botones mecanizados y borde inferior con cavidad USB-C + 2× tornillos Pentalobe P2'
      },
      build: buildChassis
    },
    display: {
      id: 'display',
      title: 'Pantalla OLED LTPO 6,3" 120 Hz — Estudio 3D PBR',
      subtitle: 'Inspecciona el cristal frontal, la lámina térmica trasera de grafito y cobre, el Driver IC dorado inferior y los 2 flex FPC laterales.',
      defaultRot: { x: 0.26, y: 0.45 },
      edgeRot: { x: 0.12, y: 1.44 },
      camDist: 5.3,
      sideLabels: {
        front: 'Cara frontal: Vidrio reforzado con marcos simétricos ultrafinos',
        back: 'Cara trasera: Escudo térmico de grafito/cobre, sensores superiores y Driver IC dorado',
        edge: 'Canto derecho: Salida de los 2 flex FPC con conectores de pines dorados'
      },
      build: buildDisplay
    },
    rear_glass: {
      id: 'rear_glass',
      title: 'Panel Trasero Vidrio + Bobina Qi2 — Estudio 3D PBR',
      subtitle: 'Observa el relieve real de la bobina de cobre Qi2, los 18 imanes radiales de neodimio, la barra de alineación y el vidrio esmerilado exterior.',
      defaultRot: { x: 0.30, y: 0.42 },
      edgeRot: { x: 0.16, y: 1.45 },
      camDist: 4.8,
      sideLabels: {
        front: 'Cara interna: Espiral de cobre Qi2 (25 W), 18 imanes de neodimio radiales y flex lateral',
        back: 'Cara externa: Vidrio templado mate limpio sin logotipos comerciales',
        edge: 'Perfil: Espesor compacto del vidrio con relieve del conjunto magnético Qi2'
      },
      build: buildRearGlass
    },
    battery: {
      id: 'battery',
      title: 'Batería Li-Ion en Bandeja 14× 3IP — Estudio 3D PBR',
      subtitle: 'Bastidor metálico de acero cepillado con 4 paredes extruidas, celda Li-Ion interna, 14 pestañas con tornillos Torx Plus 3IP y base de adhesivo 12 V.',
      defaultRot: { x: 0.32, y: 0.46 },
      edgeRot: { x: 0.20, y: 1.48 },
      camDist: 5.0,
      sideLabels: {
        front: 'Cara superior: Celda Li-Ion protegida en bandeja metálica + BMS + 14× pestañas Torx 3IP',
        back: 'Cara inferior: Pistas de adhesivo electro-despegable de liberación segura a 12 V CC',
        edge: 'Perímetro: Paredes rígidas de acero cepillado, tornillería 3IP y flex de potencia 3,88 V'
      },
      build: buildBattery
    },
    vapor: {
      id: 'vapor',
      title: 'Cámara de Vapor de Cobre — Estudio 3D PBR',
      subtitle: 'Cobre estampado con mapa de relieve real de micro-malla capilar, parche térmico de grafito sobre zona SoC y ojales dorados de fijación.',
      defaultRot: { x: 0.34, y: 0.48 },
      edgeRot: { x: 0.16, y: 1.48 },
      camDist: 4.9,
      sideLabels: {
        front: 'Cara superior: Micro-malla capilar en relieve metálico y pad de grafito sobre zona SoC',
        back: 'Cara inferior: Placa sellada al vacío que reparte el calor hacia el chasis de aluminio',
        edge: 'Perfil: Espesor ultrafino con 6 arandelas de fijación de latón'
      },
      build: buildVapor
    },
    logic_board: {
      id: 'logic_board',
      title: 'Placa Lógica Apilada (SoC 3 nm) — Estudio 3D PBR',
      subtitle: 'Arquitectura en L de doble PCB con micro-esferas doradas BGA en el canto, 4 blindajes EMI de níquel cepillado y 5 zócalos FPC dorados.',
      defaultRot: { x: 0.38, y: 0.44 },
      edgeRot: { x: 0.22, y: 1.46 },
      camDist: 4.5,
      sideLabels: {
        front: 'Cara superior (Cómputo): Blindajes EMI (SoC 3 nm, LPDDR5X, PMIC, Wi-Fi 7), zócalos FPC y RF',
        back: 'Cara inferior (Almacenamiento/RF): Memoria NAND NVMe y circuito de radiofrecuencia 5G',
        edge: 'Canto: Doble PCB apilada separada por marco interposer y micro-esferas doradas BGA'
      },
      build: buildLogicBoard
    },
    camera: {
      id: 'camera',
      title: 'Módulo Triple Cámara Pro 48 MP + LiDAR — Estudio 3D PBR',
      subtitle: '3 barriles ópticos cilíndricos con cristal de zafiro y reflejos AR, actuadores traseros OIS/Tetraprisma y 3 flex MIPI-CSI.',
      defaultRot: { x: 0.30, y: 0.48 },
      edgeRot: { x: 0.22, y: 1.44 },
      camDist: 4.6,
      sideLabels: {
        front: 'Cara óptica: 3 objetivos de 48 MP con cúpulas de zafiro y anillos de titanio pulido',
        back: 'Cara trasera: Actuadores OIS de cobre/acero y bloque óptico Tetraprisma',
        edge: 'Perfil y base: Profundidad real de los barriles ópticos y salida de los 3 cables MIPI-CSI'
      },
      build: buildCamera
    },
    biometric: {
      id: 'biometric',
      title: 'Módulo Biométrico Frontal 3D — Estudio 3D PBR',
      subtitle: 'Cámara infrarroja IR, proyector láser VCSEL de puntos 3D y cámara frontal RGB integrados en un bastidor mecanizado con doble flex.',
      defaultRot: { x: 0.28, y: 0.38 },
      edgeRot: { x: 0.18, y: 1.44 },
      camDist: 4.4,
      sideLabels: {
        front: 'Ópticas: Cámara IR (izq.), proyector VCSEL de puntos 3D (centro) y cámara frontal RGB (der.)',
        back: 'Cara posterior: Bastidor blindado calibrado de fábrica con doble bus cifrado',
        edge: 'Perfil: Relieve óptico delicado (no tocar las lentes durante la reparación)'
      },
      build: buildBiometric
    },
    haptic: {
      id: 'haptic',
      title: 'Motor Háptico Lineal (LRA) — Estudio 3D PBR',
      subtitle: 'Carcasa CNC de precisión con orejetas Phillips #000 y vista trasera seccionada que muestra la bobina de cobre y la masa de tungsteno.',
      defaultRot: { x: 0.32, y: 0.44 },
      edgeRot: { x: 0.20, y: 1.46 },
      camDist: 4.4,
      sideLabels: {
        front: 'Cara superior: Bloque rígido sellado con respuesta táctil instantánea (<10 ms)',
        back: 'Vista trasera técnica: Bobina electromagnética de cobre y masa lineal de tungsteno',
        edge: 'Laterales: Dos orejetas de acero cepillado con micro-tornillos #000'
      },
      build: buildHaptic
    },
    usbc_speaker: {
      id: 'usbc_speaker',
      title: 'Puerto USB-C Modular (10 Gbps) + Altavoz — Estudio 3D PBR',
      subtitle: 'Cavidad metálica hueca USB-C con lengüeta dorada y micrófono junto a la caja acústica estanca IP68 del altavoz inferior.',
      defaultRot: { x: 0.34, y: 0.40 },
      edgeRot: { x: 0.78, y: 0.22 },
      camDist: 4.6,
      sideLabels: {
        front: 'Vista superior: Conjunto rígido-flexible USB-C + micrófono (izq.) y caja acústica IP68 (der.)',
        back: 'Cara inferior: Puntos de contacto de masa y recinto sellado del altavoz',
        edge: 'Borde inferior: Receptáculo metálico USB-C hueco real con lengüeta central dorada'
      },
      build: buildUsbcSpeaker
    },
    tools: {
      id: 'tools',
      title: 'Kit de Precisión de Taller (P2 · Y000 · 3IP · #000) — 3D PBR',
      subtitle: 'Destornillador de aluminio moleteado con capuchón giratorio, 4 puntas codificadas, ventosa azul translúcida de precisión, espátula ESD y púa.',
      defaultRot: { x: 0.24, y: 0.36 },
      edgeRot: { x: 0.16, y: 1.44 },
      camDist: 4.8,
      sideLabels: {
        front: 'Estación ESD: Destornillador moleteado (izq.), 4 puntas P2/Y000/3IP/#000 (centro) y ventosa + ESD (der.)',
        back: 'Vista posterior: Geometría cilíndrica completa y refracción translúcida de la ventosa',
        edge: 'Perfil: Espesor real de la púa plástica de apertura (<3 mm de inserción segura)'
      },
      build: buildTools
    }
  };

    /* ================= MAPEO PREFIJADO phone_* PARA PCSim.Viewer3D ================= */
  const PREFIXED_MODELS = {};
  Object.keys(MODELS).forEach((key) => {
    const m = Object.assign({}, MODELS[key], { id: `phone_${key}` });
    PREFIXED_MODELS[`phone_${key}`] = m;
  });

  /* ================= MOTOR DE RENDER WEBGL STUDIO ================= */
  let renderer = null;
  let scene = null;
  let camera = null;
  let envRT = null;
  let materials = null;
  let rootGroup = null;
  let turntable = null;
  let currentModel = null;

  let targetRotX = 0.3;
  let targetRotY = 0.5;
  let curRotX = 0.3;
  let curRotY = 0.5;
  let targetZoom = 1;
  let curZoom = 1;
  let baseCamDist = 5;
  let autoSpin = false;
  let rafId = null;
  let isOpen = false;

  function buildStudioEnvironment(ren) {
    const pmrem = new THREE.PMREMGenerator(ren);
    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color(0x050912);

    const panels = [
      { pos: [0, 9, 4], rot: [Math.PI / 2.2, 0, 0], size: [10, 3.5], color: 0xffffff, intensity: 1.65 },
      { pos: [-10, 3, 5], rot: [0, Math.PI / 2.4, 0], size: [3.2, 10], color: 0xbae6fd, intensity: 1.45 },
      { pos: [10, 2, 4], rot: [0, -Math.PI / 2.4, 0], size: [3.0, 9], color: 0xe2e8f0, intensity: 1.25 },
      { pos: [0, 3, -10], rot: [0, 0, 0], size: [8, 2.8], color: 0xfde68a, intensity: 1.05 },
      { pos: [0, -9, 0], rot: [-Math.PI / 2, 0, 0], size: [12, 12], color: 0x0f172a, intensity: 0.6 }
    ];
    panels.forEach((p) => {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(p.size[0], p.size[1]),
        new THREE.MeshBasicMaterial({ color: p.color, side: THREE.DoubleSide })
      );
      m.material.color.multiplyScalar(p.intensity);
      m.position.set(p.pos[0], p.pos[1], p.pos[2]);
      m.rotation.set(p.rot[0], p.rot[1], p.rot[2]);
      envScene.add(m);
    });

    const rt = pmrem.fromScene(envScene, 0.035);
    pmrem.dispose();
    return rt;
  }

  function ensureRenderer() {
    const arena = document.getElementById('viewer3d-arena');
    if (!arena || !global.THREE) return false;
    if (renderer) return true;

    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.92;
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.domElement.className = 'viewer3d-webgl-canvas';
    renderer.domElement.id = 'viewer3d-webgl-canvas';
    arena.insertBefore(renderer.domElement, arena.firstChild);

    scene = new THREE.Scene();
    envRT = buildStudioEnvironment(renderer);
    scene.environment = envRT.texture;

    camera = new THREE.PerspectiveCamera(35, 16 / 9, 0.1, 100);
    camera.position.set(0, 0, 6.2);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.05);
    keyLight.position.set(4.5, 6.5, 7);
    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.85);
    rimLight.position.set(-6, 3, -5);
    const fillLight = new THREE.DirectionalLight(0xcbd5e1, 0.40);
    fillLight.position.set(5, -4, 4);
    scene.add(keyLight, rimLight, fillLight, new THREE.AmbientLight(0x94a3b8, 0.18));

    turntable = new THREE.Mesh(
      new THREE.RingGeometry(1.38, 1.42, 64),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.22, side: THREE.DoubleSide })
    );
    turntable.rotation.x = -Math.PI / 2;
    turntable.position.y = -2.18;
    scene.add(turntable);

    materials = createMaterials();
    resizeRenderer();
    window.addEventListener('resize', resizeRenderer);
    return true;
  }

  function resizeRenderer() {
    if (!renderer || !camera) return;
    const arena = document.getElementById('viewer3d-arena');
    if (!arena) return;
    const w = Math.max(300, arena.clientWidth);
    const h = Math.max(260, arena.clientHeight);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  function updateHudLabels() {
    if (!currentModel) return;
    const degX = Math.round((-curRotX * 180) / Math.PI);
    const degY = ((Math.round((curRotY * 180) / Math.PI) % 360) + 360) % 360;
    const degEl = document.getElementById('viewer3d-deg');
    if (degEl) degEl.textContent = `X: ${degX}° · Y: ${degY}° · Zoom: ${Math.round(curZoom * 100)}%`;

    const isEdgeX = Math.abs(degX) > 48;
    const isEdgeY = (degY > 56 && degY < 124) || (degY > 236 && degY < 304);
    const isBack = degY >= 124 && degY <= 236;
    const noteEl = document.getElementById('viewer3d-angle-note');
    if (noteEl) {
      if (isEdgeX || isEdgeY) noteEl.textContent = currentModel.sideLabels.edge;
      else if (isBack) noteEl.textContent = currentModel.sideLabels.back;
      else noteEl.textContent = currentModel.sideLabels.front;
    }
  }

  function renderLoop() {
    if (!isOpen) return;
    rafId = requestAnimationFrame(renderLoop);
    if (autoSpin) targetRotY += 0.011;

    curRotX += (targetRotX - curRotX) * 0.14;
    curRotY += (targetRotY - curRotY) * 0.14;
    curZoom += (targetZoom - curZoom) * 0.14;

    if (rootGroup) {
      rootGroup.rotation.x = curRotX;
      rootGroup.rotation.y = curRotY;
    }
    if (camera) {
      camera.position.z = baseCamDist / curZoom;
    }
    updateHudLabels();
    renderer.render(scene, camera);
  }

  function stopSpin() {
    autoSpin = false;
    const btn = document.getElementById('v3d-btn-spin');
    if (btn) btn.classList.remove('active');
  }

  PCSim.PhoneViewer3D = {
    MODELS: PREFIXED_MODELS,

    hasModel(modelId) {
      return !!PREFIXED_MODELS[modelId];
    },

    open(modelId, extraMeta) {
      const model = PREFIXED_MODELS[modelId];
      if (!model || !global.THREE) return false;

      const modal = document.getElementById('viewer3d-modal');
      if (modal) modal.classList.add('active');
      if (!ensureRenderer()) return false;

      const cssScene = document.querySelector('#viewer3d-arena .viewer3d-scene');
      if (cssScene) cssScene.classList.add('hidden');
      if (renderer && renderer.domElement) renderer.domElement.classList.remove('hidden');

      stopSpin();
      resizeRenderer();

      currentModel = model;
      baseCamDist = (model.camDist || 5.0) * 1.28;
      targetRotX = curRotX = model.defaultRot.x;
      targetRotY = curRotY = model.defaultRot.y;
      targetZoom = curZoom = 1;

      document.getElementById('viewer3d-title').textContent = model.title;
      document.getElementById('viewer3d-subtitle').textContent = model.subtitle;

      const exBox = document.getElementById('viewer3d-examples');
      if (exBox) {
        if (extraMeta && extraMeta.examples && extraMeta.examples.length) {
          exBox.innerHTML = `<strong>Detalles destacados:</strong> ${extraMeta.examples.map((ex) => `<span class="v3d-ex-chip">${ex}</span>`).join('')}`;
          exBox.classList.remove('hidden');
        } else {
          exBox.classList.add('hidden');
        }
      }

      if (rootGroup) {
        scene.remove(rootGroup);
        rootGroup.traverse((obj) => {
          if (obj.geometry) obj.geometry.dispose();
        });
      }
      rootGroup = model.build(materials);
      scene.add(rootGroup);

      isOpen = true;
      if (rafId) cancelAnimationFrame(rafId);
      renderLoop();
      if (PCSim.Audio) PCSim.Audio.rotate();
      return true;
    },

    close() {
      isOpen = false;
      stopSpin();
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      if (renderer && renderer.domElement) renderer.domElement.classList.add('hidden');
      const cssScene = document.querySelector('#viewer3d-arena .viewer3d-scene');
      if (cssScene) cssScene.classList.remove('hidden');
    },

    isActive() {
      return isOpen;
    },

    dragDelta(dx, dy) {
      stopSpin();
      targetRotY += dx * 0.011;
      targetRotX = Math.max(-1.48, Math.min(1.48, targetRotX + dy * 0.010));
    },

    wheelZoom(deltaY) {
      targetZoom = Math.max(0.65, Math.min(1.85, targetZoom + (deltaY < 0 ? 0.12 : -0.12)));
    },

    zoomBy(step) {
      targetZoom = Math.max(0.65, Math.min(1.85, targetZoom + step));
    },

    setPreset(preset) {
      if (!currentModel) return;
      stopSpin();
      if (preset === 'front') {
        targetRotX = 0.08; targetRotY = 0; targetZoom = 1;
      } else if (preset === 'back') {
        targetRotX = 0.08; targetRotY = Math.PI; targetZoom = 1;
      } else if (preset === 'edge') {
        targetRotX = currentModel.edgeRot.x; targetRotY = currentModel.edgeRot.y; targetZoom = 1.15;
      } else {
        targetRotX = currentModel.defaultRot.x; targetRotY = currentModel.defaultRot.y; targetZoom = 1;
      }
      if (PCSim.Audio) PCSim.Audio.rotate();
    },

    toggleSpin() {
      autoSpin = !autoSpin;
      const btn = document.getElementById('v3d-btn-spin');
      if (btn) btn.classList.toggle('active', autoSpin);
    }
  };
})(window);
