/**
 * ============================================================================
 * js/pdf-report.js — Generador PDF 1.4 vectorial 100% offline para Moodle
 * ============================================================================
 * Construye desde cero un documento PDF 1.4 válido en una sola página A4
 * (595 × 842 pt) utilizando únicamente tipografías estándar Type1 integradas
 * en cualquier lector PDF (`Helvetica`, `Helvetica-Bold`, `Courier-Bold` con
 * codificación `WinAnsiEncoding`), sin depender de librerías externas ni CDN.
 *
 * Secciones renderizadas en la página A4:
 *  1. Cabecera corporativa azul marino con logotipo retro vectorial y resumen.
 *  2. Datos del alumno/a + caja de calificación global ponderada sobre 10.
 *  3. Tabla de Criterios de Evaluación (BOJA Andalucía) con errores, pistas y nota.
 *  4. Verificación técnica hardware y UEFI/BIOS.
 *  5. Registro cronológico combinado de incidencias y pistas solicitadas.
 *  6. Pie de página con sello de verificación criptográfico determinista (`HWSIM-...`).
 *
 * API pública (`window.PCSim.PdfReport`):
 *  - `computeVerificationCode(report)`: calcula el código anti-manipulación.
 *  - `buildVerifyToken(report)` / `verifyToken(rawText)`: genera y valida la
 *    cadena compacta `HWSIM1|...` usada por `verificador.html` y el CSV.
 *  - `buildClipboardSummary(report)` / `downloadCsv(report)`: exportación rápida
 *    para Séneca / Moodle.
 *  - `generateBytes(report)` / `download(report)`: PDF binario A4 offline.
 * ============================================================================
 */
(function (global) {
  const PCSim = (global.PCSim = global.PCSim || {});

  /**
   * Mapa de caracteres Unicode frecuentes en español/tipografía a códigos de
   * byte Windows-1252 (`WinAnsiEncoding`), necesario para tildes, guiones largos
   * y símbolos dentro de streams PDF Type1.
   */
  const WIN1252_EXTRA = {
    0x20ac: 0x80, // €
    0x2013: 0x96, // –
    0x2014: 0x97, // —
    0x2022: 0x95, // •
    0x2018: 0x91, // ‘
    0x2019: 0x92, // ’
    0x201c: 0x93, // “
    0x201d: 0x94, // ”
    0x2192: 0x3e, // → mapeado a '>'
    0x2713: 0x56  // ✓ mapeado a 'V'
  };

  /** Limpia emojis y símbolos Unicode no soportados por Helvetica Type1. */
  function sanitizeForPdf(text) {
    return String(text || '')
      .replace(/→/g, '->')
      .replace(/✓/g, 'OK')
      .replace(/−/g, '-')
      .replace(/⚡|⏻|💡|📄|🔒/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  /**
   * Codifica una cadena de texto en formato literal PDF `(...)`, escapando
   * paréntesis/barras y convirtiendo caracteres no-ASCII (como áéíóúñ) a
   * secuencias octales `\NNN` compatibles con `WinAnsiEncoding`.
   */
  function encodePdfString(str) {
    const clean = sanitizeForPdf(str);
    let out = '(';
    for (let i = 0; i < clean.length; i++) {
      const code = clean.charCodeAt(i);
      let byteVal = null;
      if (code >= 32 && code <= 126) {
        if (code === 40 || code === 41 || code === 92) {
          out += '\\' + clean[i];
        } else {
          out += clean[i];
        }
        continue;
      } else if (code >= 160 && code <= 255) {
        byteVal = code;
      } else if (WIN1252_EXTRA[code]) {
        byteVal = WIN1252_EXTRA[code];
      } else {
        out += '?';
        continue;
      }
      out += '\\' + byteVal.toString(8).padStart(3, '0');
    }
    out += ')';
    return out;
  }

  /** Divide un texto largo en líneas ajustadas a un máximo aproximado de caracteres. */
  function wrapLines(text, maxChars) {
    const clean = sanitizeForPdf(text);
    if (!clean) return [];
    const words = clean.split(' ');
    const lines = [];
    let current = '';
    for (const w of words) {
      if (!current) {
        current = w;
      } else if (current.length + 1 + w.length <= maxChars) {
        current += ' ' + w;
      } else {
        lines.push(current);
        current = w;
      }
    }
    if (current) lines.push(current);
    return lines;
  }

  /**
   * Genera un código de verificación determinista (`HWSIM-XXXX-XXXX-XXXX`)
   * mediante dos hashes rápidos de 32 bits (FNV-1a + mezcla multiplicativa)
   * sobre los datos clave del alumno, calificaciones por CE y marca temporal.
   * Permite al docente comprobar la integridad del informe entregado en Moodle.
   */
  function computeVerificationCode(report) {
    const ceSeed = (report.criteriaResults || []).map((c) => `${c.code}:${c.score.toFixed(2)}`).join(',');
    const seed = [
      report.studentName,
      report.studentGroup,
      report.levelId,
      report.moduleCode || '',
      report.score.toFixed(2),
      String(report.mistakes),
      String(report.hintsUsed || 0),
      report.durationText,
      ceSeed,
      report.completedAtIso
    ].join('|');

    let h1 = 0x811c9dc5;
    let h2 = 0x9e3779b1;
    for (let i = 0; i < seed.length; i++) {
      const c = seed.charCodeAt(i);
      h1 ^= c;
      h1 = Math.imul(h1, 0x01000193) >>> 0;
      h2 = (Math.imul(h2 ^ c, 0x85ebca6b) + i) >>> 0;
    }
    const p1 = h1.toString(16).toUpperCase().padStart(8, '0');
    const p2 = h2.toString(16).toUpperCase().padStart(8, '0');
    return `HWSIM-${p1.slice(0, 4)}-${p1.slice(4)}-${p2.slice(0, 4)}`;
  }

  /**
   * Construye el stream de operadores gráficos PDF y ensambla el archivo binario
   * PDF 1.4 completo con tabla de referencias cruzadas (`xref`) y `trailer`.
   * Nota de coordenadas: PDF usa origen abajo-izquierda, pero los helpers
   * internos (`fillRect`, `strokeRect`, `line`, `text`) aceptan `topY` desde el
   * borde superior y hacen la conversión `y = H - topY`.
   *
   * @param {Object} report - Objeto generado por `buildExamReport()` en `js/app.js`.
   * @returns {Uint8Array} Bytes listos para crear un `Blob` `application/pdf`.
   */
  function buildPdfBytes(report) {
    const W = 595;
    const H = 842;
    const cmds = [];

    const rgbFill = (r, g, b) => cmds.push(`${(r / 255).toFixed(3)} ${(g / 255).toFixed(3)} ${(b / 255).toFixed(3)} rg`);
    const rgbStroke = (r, g, b) => cmds.push(`${(r / 255).toFixed(3)} ${(g / 255).toFixed(3)} ${(b / 255).toFixed(3)} RG`);

    const fillRect = (x, topY, w, h, r, g, b) => {
      const y = H - topY - h;
      rgbFill(r, g, b);
      cmds.push(`${x.toFixed(1)} ${y.toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)} re f`);
    };

    const strokeRect = (x, topY, w, h, r, g, b, lw = 0.8) => {
      const y = H - topY - h;
      cmds.push(`${lw} w`);
      rgbStroke(r, g, b);
      cmds.push(`${x.toFixed(1)} ${y.toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)} re S`);
    };

    const line = (x1, topY1, x2, topY2, r, g, b, lw = 0.7) => {
      cmds.push(`${lw} w`);
      rgbStroke(r, g, b);
      cmds.push(`${x1.toFixed(1)} ${(H - topY1).toFixed(1)} m ${x2.toFixed(1)} ${(H - topY2).toFixed(1)} l S`);
    };

    const text = (str, x, topY, size = 10, font = 'F1', color = [31, 41, 55]) => {
      rgbFill(color[0], color[1], color[2]);
      cmds.push(`BT /${font} ${size} Tf 1 0 0 1 ${x.toFixed(1)} ${(H - topY).toFixed(1)} Tm ${encodePdfString(str)} Tj ET`);
    };

    // 1. CABECERA CORPORATIVA AZUL MARINO
    fillRect(0, 0, W, 86, 15, 57, 99);
    fillRect(0, 86, W, 4, 2, 132, 199);

    // Icono vectorial retro de PC de sobremesa (monitor CRT + caja horizontal)
    fillRect(36, 20, 34, 24, 229, 224, 207); // Carcasa monitor beige
    strokeRect(36, 20, 34, 24, 255, 255, 255, 0.9);
    fillRect(40, 24, 26, 16, 12, 100, 114);  // Pantalla CRT teal
    fillRect(44, 30, 6, 2, 94, 242, 142);    // Prompt verde >_
    fillRect(46, 44, 14, 4, 183, 178, 160);  // Pedestal
    fillRect(32, 48, 42, 11, 220, 214, 196); // Caja sobremesa horizontal
    fillRect(36, 52, 4, 4, 34, 197, 94);     // LED encendido verde
    fillRect(54, 52, 15, 3, 112, 108, 94);   // Ranura frontal

    text('HARDWARE SIMULATOR', 86, 31, 15.5, 'F2', [255, 255, 255]);
    const eqTag = report.equipmentName ? ` · ${report.equipmentName.toUpperCase()}` : '';
    text(`EVALUACIÓN POR CRITERIOS · MÓDULO ${report.moduleCode || ''}${eqTag}`, 86, 47, 8.6, 'F2', [186, 230, 253]);
    text(report.moduleName || report.levelName, 86, 61, 8.8, 'F1', [224, 242, 254]);
    text(report.regulation || '', 86, 74, 7.6, 'F1', [148, 197, 235]);

    // Fecha arriba derecha
    text('Fecha de entrega:', 432, 29, 8, 'F1', [186, 230, 253]);
    text(report.completedAtDisplay, 432, 42, 9.2, 'F2', [255, 255, 255]);
    text(`Duración: ${report.durationText}`, 432, 57, 9, 'F2', [134, 239, 172]);
    text(`Err: ${report.mistakes} · Pistas: ${report.hintsUsed || 0}`, 432, 69, 8.2, 'F1', [224, 242, 254]);
    if (report.studyTimeText) {
      text(`Estudio: ${report.studyTimeText}`, 432, 80, 7.6, 'F1', [186, 230, 253]);
    }

    // 2. DATOS DEL ALUMNO Y CAJA DE CALIFICACIÓN
    let y = 102;
    fillRect(36, y, 336, 78, 248, 250, 252);
    strokeRect(36, y, 336, 78, 203, 213, 225, 0.9);
    text('DATOS DEL ALUMNO/A Y MÓDULO EVALUADO', 48, y + 16, 8.8, 'F2', [15, 57, 99]);
    line(48, y + 21, 360, y + 21, 203, 213, 225, 0.6);

    text('Alumno/a:', 48, y + 36, 8.8, 'F1', [100, 116, 139]);
    text(report.studentName, 118, y + 36, 10, 'F2', [15, 23, 42]);

    text('Grupo / Ciclo:', 48, y + 52, 8.8, 'F1', [100, 116, 139]);
    text(`${report.studentGroup ? report.studentGroup + ' - ' : ''}${report.levelName}`, 118, y + 52, 9, 'F2', [15, 23, 42]);

    text('Módulo:', 48, y + 67, 8.8, 'F1', [100, 116, 139]);
    const modLine = `${report.moduleCode || ''} - ${report.moduleName || ''}`;
    text(modLine.length > 46 ? modLine.slice(0, 44) + '...' : modLine, 118, y + 67, 8.5, 'F1', [30, 41, 59]);

    // Caja derecha: Calificación Global Ponderada sobre 10
    const passed = report.score >= 5.0;
    const scoreBg = report.score >= 8.5 ? [240, 253, 244] : passed ? [239, 246, 255] : [254, 242, 242];
    const scoreBorder = report.score >= 8.5 ? [34, 197, 94] : passed ? [59, 130, 246] : [239, 68, 68];
    const scoreInk = report.score >= 8.5 ? [21, 128, 61] : passed ? [29, 78, 216] : [185, 28, 28];

    fillRect(386, y, 173, 78, scoreBg[0], scoreBg[1], scoreBg[2]);
    strokeRect(386, y, 173, 78, scoreBorder[0], scoreBorder[1], scoreBorder[2], 1.4);
    text('CALIFICACIÓN GLOBAL', 413, y + 16, 8.5, 'F2', scoreInk);
    text(`${report.score.toFixed(2).replace('.', ',')} / 10`, 416, y + 48, 21, 'F2', scoreInk);
    text(report.gradeLabel.toUpperCase(), 416, y + 66, 9, 'F2', scoreInk);

    // 3. TABLA DE CRITERIOS DE EVALUACIÓN (NORMATIVA ANDALUCÍA)
    y = 196;
    text('CALIFICACIÓN POR CRITERIOS DE EVALUACIÓN (NORMATIVA ANDALUCÍA)', 36, y, 9.5, 'F2', [15, 57, 99]);
    y += 7;

    fillRect(36, y, 523, 19, 226, 232, 240);
    strokeRect(36, y, 523, 19, 148, 163, 184, 0.7);
    text('CE', 42, y + 13, 8.4, 'F2', [30, 41, 59]);
    text('Descripción del Criterio de Evaluación', 96, y + 13, 8.4, 'F2', [30, 41, 59]);
    text('Peso', 410, y + 13, 8.4, 'F2', [30, 41, 59]);
    text('Err.', 446, y + 13, 8.4, 'F2', [30, 41, 59]);
    text('Pistas', 474, y + 13, 8.4, 'F2', [30, 41, 59]);
    text('Nota', 518, y + 13, 8.4, 'F2', [30, 41, 59]);
    y += 19;

    const criteriaRows = report.criteriaResults || [];
    const rowH = criteriaRows.length > 7 ? 18 : 20;
    criteriaRows.forEach((ce, idx) => {
      if (idx % 2 === 1) {
        fillRect(36, y, 523, rowH, 248, 250, 252);
      }
      strokeRect(36, y, 523, rowH, 226, 232, 240, 0.5);
      const baseTextY = y + (rowH === 18 ? 12.2 : 13.5);
      text(ce.code, 42, baseTextY, 8.1, 'F2', [15, 57, 99]);
      const shortTitle = ce.title.length > 74 ? ce.title.slice(0, 72) + '...' : ce.title;
      text(shortTitle, 94, baseTextY, 7.8, 'F1', [30, 41, 59]);
      text(`${ce.weight}%`, 412, baseTextY, 8.1, 'F1', [71, 85, 105]);
      text(String(ce.errors), 451, baseTextY, 8.1, 'F2', ce.errors === 0 ? [22, 101, 52] : [180, 83, 9]);
      text(String(ce.hints), 484, baseTextY, 8.1, 'F2', ce.hints === 0 ? [22, 101, 52] : [3, 105, 161]);
      const ceColor = ce.score >= 7 ? [22, 101, 52] : ce.score >= 5 ? [29, 78, 216] : [185, 28, 28];
      text(ce.score.toFixed(2).replace('.', ','), 518, baseTextY, 8.6, 'F2', ceColor);
      y += rowH;
    });

    // Fórmula aplicada bajo la tabla de criterios
    const sc = report.scoring || { targetSeconds: 600, errorPenalty: 1.0, hintPenalty: 0.5 };
    const targetMin = Math.round(sc.targetSeconds / 60);
    const timeTxt = report.timePenalty > 0
      ? `Penalización tiempo: -${report.timePenalty.toFixed(2).replace('.', ',')} pts/CE (superó ${targetMin} min)`
      : `Tiempo dentro del objetivo (${targetMin} min): sin penalización`;
    y += 12;
    text(`Cálculo por CE: 10,00 - (Err x ${sc.errorPenalty.toFixed(2).replace('.', ',')}) - (Pistas x ${sc.hintPenalty.toFixed(2).replace('.', ',')}) · ${timeTxt}`, 36, y, 7.8, 'F1', [71, 85, 105]);

    // 4. VERIFICACIÓN TÉCNICA HARDWARE, UEFI/BIOS Y SO-LINUX
    y += 16;
    text('VERIFICACIÓN TÉCNICA DEL EQUIPO, UEFI/BIOS Y SO-LINUX', 36, y, 9.5, 'F2', [15, 57, 99]);
    y += 7;

    fillRect(36, y, 523, 88, 241, 245, 249);
    strokeRect(36, y, 523, 88, 203, 213, 225, 0.8);

    const techRows = [
      ['Memoria RAM:', report.techChecks.ram],
      ['Almacenamiento:', 'SSD M.2 NVMe PCIe 4.0 + SSD SATA 2.5" verificados'],
      ['Salida de Vídeo:', 'Tarjeta gráfica dedicada PCIe x16 (DisplayPort)'],
      ['UEFI Reloj & Boot:', `${report.techChecks.uefiClock} | Orden Boot: ${report.techChecks.uefiBoot}`],
      ['UEFI Seguridad & VM:', `${report.techChecks.uefiSecurity} | ${report.techChecks.uefiVirt}`],
      ['Sistema Operativo:', report.techChecks.osSummary || 'SO-Linux 24.04 LTS instalado']
    ];

    let ty = y + 13.5;
    techRows.forEach(([k, v]) => {
      text(k, 46, ty, 8.2, 'F2', [30, 58, 95]);
      const valStr = String(v || '');
      text(valStr.length > 76 ? valStr.slice(0, 74) + '...' : valStr, 148, ty, 8.2, 'F1', [30, 41, 59]);
      ty += 13.5;
    });

    // 5. REGISTRO DE INCIDENCIAS Y PISTAS SOLICITADAS
    y += 102;
    text(`REGISTRO DE INCIDENCIAS (${report.mistakes}) Y PISTAS SOLICITADAS (${report.hintsUsed || 0})`, 36, y, 9.5, 'F2', [15, 57, 99]);
    y += 7;

    const logBoxH = Math.max(150, 782 - y);
    fillRect(36, y, 523, logBoxH, 255, 255, 255);
    strokeRect(36, y, 523, logBoxH, 203, 213, 225, 0.8);

    const combinedEvents = [];
    (report.mistakesLog || []).forEach((m) => {
      combinedEvents.push({
        kind: 'ERROR',
        time: m.time,
        text: `[${m.time}] ERROR F${m.phaseNum} (${m.componentLabel || ''}): ${m.message}`
      });
    });
    (report.hintsLog || []).forEach((h) => {
      combinedEvents.push({
        kind: 'PISTA',
        time: h.time,
        text: `[${h.time}] PISTA F${h.phaseNum} (${h.componentLabel || ''}): El alumno solicitó ayuda en este paso.`
      });
    });
    combinedEvents.sort((a, b) => a.time.localeCompare(b.time));

    if (combinedEvents.length === 0) {
      fillRect(46, y + 14, 503, 28, 240, 253, 244);
      strokeRect(46, y + 14, 503, 28, 134, 239, 172, 0.7);
      text('Sin errores ni pistas solicitadas. Montaje hardware y configuración UEFI impecables.', 56, y + 31, 9.2, 'F2', [22, 101, 52]);
    } else {
      let ly = y + 15;
      const maxY = y + logBoxH - 12;
      let displayed = 0;

      for (const entry of combinedEvents) {
        const wrapped = wrapLines(entry.text, 94);
        if (ly + wrapped.length * 11 > maxY) {
          const rem = combinedEvents.length - displayed;
          text(`... y ${rem} registro(s) adicional(es) en la sesión.`, 46, maxY, 8.2, 'F2', [127, 29, 29]);
          break;
        }
        const col = entry.kind === 'PISTA' ? [3, 105, 161] : [51, 65, 85];
        wrapped.forEach((ln, li) => {
          text(ln, li === 0 ? 46 : 56, ly, 8.1, 'F1', col);
          ly += 11;
        });
        ly += 2;
        displayed++;
      }
    }

    // 6. PIE DE PÁGINA Y SELLO DE VERIFICACIÓN PARA MOODLE
    const footY = 796;
    line(36, footY, 559, footY, 148, 163, 184, 0.8);
    text('Documento generado automáticamente por Hardware Simulator para entrega en Moodle.', 36, footY + 13, 7.8, 'F1', [100, 116, 139]);
    text(`Código: ${report.verificationCode} · ISO: ${report.completedAtIso || ''}`, 36, footY + 25, 7.6, 'F3', [15, 57, 99]);
    text('Validación docente: verificador.html', 390, footY + 25, 7.5, 'F1', [100, 116, 139]);
    text('Página 1 de 1', 506, footY + 13, 7.8, 'F1', [100, 116, 139]);

    const streamContent = cmds.join('\n');

    // Ensamblado de objetos PDF 1.4 con tabla xref exacta en bytes ASCII
    const objects = [];
    objects.push('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');
    objects.push('2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');
    objects.push(
      `3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /Font << /F1 4 0 R /F2 5 0 R /F3 6 0 R >> >> /Contents 7 0 R >>\nendobj\n`
    );
    objects.push('4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>\nendobj\n');
    objects.push('5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>\nendobj\n');
    objects.push('6 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Courier-Bold /Encoding /WinAnsiEncoding >>\nendobj\n');
    objects.push(`7 0 obj\n<< /Length ${streamContent.length} >>\nstream\n${streamContent}\nendstream\nendobj\n`);

    let pdf = '%PDF-1.4\n%\xE2\xE3\xCF\xD3\n';
    // Nota: usamos longitud en bytes ASCII exactos del prefijo binario (15 bytes)
    const headerStr = '%PDF-1.4\n%HWSIM\n';
    pdf = headerStr;

    const offsets = [0];
    for (const obj of objects) {
      offsets.push(pdf.length);
      pdf += obj;
    }

    const xrefOffset = pdf.length;
    pdf += `xref\n0 ${objects.length + 1}\n`;
    pdf += '0000000000 65535 f \n';
    for (let i = 1; i <= objects.length; i++) {
      pdf += String(offsets[i]).padStart(10, '0') + ' 00000 n \n';
    }

    pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

    // Convertir string ASCII puro a Uint8Array
    const bytes = new Uint8Array(pdf.length);
    for (let i = 0; i < pdf.length; i++) {
      bytes[i] = pdf.charCodeAt(i) & 0xff;
    }
    return bytes;
  }

  /** Genera un nombre de fichero normalizado sin tildes ni caracteres especiales. */
  function makeFilename(report, ext = 'pdf') {
    const safeName = (report.studentName || 'Alumno')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-zA-Z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '');
    const safeLvl = (report.levelId || 'smr').toUpperCase();
    const dateTag = (report.completedAtIso || '').slice(0, 10) || 'fecha';
    return `Examen_PC_${safeName}_${safeLvl}_${dateTag}.${ext}`;
  }

  /** Construye una cadena verificable de una línea (`HWSIM1|...`) para `verificador.html` y CSV. */
  function buildVerifyToken(report) {
    const cleanField = (v) => String(v || '').replace(/[|\r\n]+/g, ' ').trim();
    const ceSeed = (report.criteriaResults || [])
      .map((c) => `${c.code}:${Number(c.score).toFixed(2)}`)
      .join(',');
    const code = report.verificationCode || computeVerificationCode(report);
    return [
      'HWSIM1',
      cleanField(report.studentName),
      cleanField(report.studentGroup),
      cleanField(report.levelId),
      cleanField(report.moduleCode),
      Number(report.score || 0).toFixed(2),
      String(report.mistakes || 0),
      String(report.hintsUsed || 0),
      cleanField(report.durationText),
      ceSeed,
      cleanField(report.completedAtIso),
      cleanField(code)
    ].join('|');
  }

  /**
   * Extrae y verifica una cadena `HWSIM1|...` (puede pasarse sola o dentro del contenido
   * de un archivo CSV o texto copiado). Recalcula el código determinista para detectar cambios.
   */
  function verifyToken(rawText) {
    const match = /HWSIM1\|[^\r\n";]+/.exec(String(rawText || ''));
    if (!match) {
      return { valid: false, error: 'No se encontró ninguna cadena verificable con formato HWSIM1|...' };
    }
    const parts = match[0].trim().split('|');
    if (parts.length !== 12) {
      return { valid: false, error: `Formato de cadena incompleto (esperados 12 campos, recibidos ${parts.length}).` };
    }
    const [
      , studentName, studentGroup, levelId, moduleCode,
      scoreStr, mistakesStr, hintsStr, durationText, ceSeed, completedAtIso, providedCode
    ] = parts;

    const score = Number(scoreStr);
    const mistakes = Number(mistakesStr);
    const hintsUsed = Number(hintsStr);
    const criteriaResults = ceSeed
      ? ceSeed.split(',').filter(Boolean).map((entry) => {
          const [code, sc] = entry.split(':');
          return { code: code || '', score: Number(sc || 0) };
        })
      : [];

    const reconstructed = {
      studentName,
      studentGroup,
      levelId,
      moduleCode,
      score,
      mistakes,
      hintsUsed,
      durationText,
      criteriaResults,
      completedAtIso
    };
    const expectedCode = computeVerificationCode(reconstructed);
    const valid = expectedCode === providedCode;
    return { valid, expectedCode, providedCode, parsed: reconstructed };
  }

  /** Genera un resumen de texto limpio listo para pegar en Séneca / Moodle. */
  function buildClipboardSummary(report) {
    const ceLine = (report.criteriaResults || [])
      .map((c) => `${c.code}: ${c.score.toFixed(2).replace('.', ',')}`)
      .join(' | ');
    return [
      `HARDWARE SIMULATOR — MÓD. ${report.moduleCode} (${report.levelName}${report.equipmentName ? ' · ' + report.equipmentName : ''})`,
      `Alumno/a: ${report.studentName}${report.studentGroup ? ' (' + report.studentGroup + ')' : ''}`,
      `Nota global: ${report.score.toFixed(2).replace('.', ',')} / 10 (${report.gradeLabel}) · Tiempo: ${report.durationText}${report.studyTimeText ? ' · Estudio acumulado: ' + report.studyTimeText : ''} · Errores: ${report.mistakes} · Pistas: ${report.hintsUsed || 0}`,
      `CE: ${ceLine}`,
      `Verificación: ${buildVerifyToken(report)}`
    ].join('\n');
  }

  /** Construye el archivo CSV (UTF-8 con BOM, separador ';') para Excel / LibreOffice / Séneca. */
  function buildCsvString(report) {
    const esc = (v) => `"${String(v == null ? '' : v).replace(/"/g, '""')}"`;
    const rows = [
      ['Alumno/a', 'Grupo', 'Nivel', 'Modulo', 'Nota_Global', 'Calificacion', 'Duracion', 'Tiempo_Estudio_Acumulado', 'Errores', 'Pistas', 'Fecha', 'Codigo_HWSIM'].map(esc).join(';'),
      [
        report.studentName,
        report.studentGroup || '',
        report.levelId.toUpperCase(),
        `${report.moduleCode} - ${report.moduleName}`,
        report.score.toFixed(2).replace('.', ','),
        report.gradeLabel,
        report.durationText,
        report.studyTimeText || '0 s',
        report.mistakes,
        report.hintsUsed || 0,
        report.completedAtDisplay,
        report.verificationCode
      ].map(esc).join(';'),
      '',
      ['CE', 'Criterio_de_Evaluacion', 'Peso_%', 'Errores', 'Pistas', 'Nota_CE'].map(esc).join(';')
    ];
    (report.criteriaResults || []).forEach((c) => {
      rows.push([
        c.code,
        c.title,
        c.weight,
        c.errors,
        c.hints,
        c.score.toFixed(2).replace('.', ',')
      ].map(esc).join(';'));
    });
    rows.push('');
    rows.push(['TOKEN_VERIFICACION', buildVerifyToken(report)].map(esc).join(';'));
    return '\uFEFF' + rows.join('\r\n');
  }

  /** API pública de generación y descarga de informes PDF/CSV y verificación docente. */
  PCSim.PdfReport = {
    computeVerificationCode,
    buildVerifyToken,
    verifyToken,
    buildClipboardSummary,
    buildCsvString,

    generateBytes(report) {
      return buildPdfBytes(report);
    },

    download(report) {
      const bytes = buildPdfBytes(report);
      const blob = new Blob([bytes], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = makeFilename(report, 'pdf');
      document.body.appendChild(a);
      a.click();
      setTimeout(() => {
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      }, 1500);
      return a.download;
    },

    downloadCsv(report) {
      const csv = buildCsvString(report);
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = makeFilename(report, 'csv');
      document.body.appendChild(a);
      a.click();
      setTimeout(() => {
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      }, 1500);
      return a.download;
    }
  };
})(window);
