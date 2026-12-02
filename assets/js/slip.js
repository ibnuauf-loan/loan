/* สร้างภาพสลิปสรุปข้อมูล (Canvas) — โลโก้อยู่บนตรงกลาง วันที่/เวลา และข้อมูลที่กรอก */
(function () {
  const TH_MONTHS = ['มกราคม','กุมภาพันธ์','มีนาคม','เมษายน','พฤษภาคม','มิถุนายน','กรกฎาคม','สิงหาคม','กันยายน','ตุลาคม','พฤศจิกายน','ธันวาคม'];
  function thaiDate(d) { return `${d.getDate()} ${TH_MONTHS[d.getMonth()]} ${d.getFullYear() + 543}`; }
  function thaiTime(d) { return `${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')} น.`; }

  let logoPromise = null;
  function loadLogo() {
    if (!logoPromise) logoPromise = new Promise((res) => {
      const img = new Image();
      img.onload = () => res(img);
      img.onerror = () => res(null);
      img.src = 'assets/logo.png';
    });
    return logoPromise;
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }

  // ตัดบรรทัดภาษาไทย (ใช้ Intl.Segmenter ถ้ามี)
  function wrap(ctx, text, maxW) {
    text = String(text || '-');
    let words;
    if (window.Intl && Intl.Segmenter) words = Array.from(new Intl.Segmenter('th', { granularity: 'word' }).segment(text), s => s.segment);
    else words = text.split(/(\s+)/);
    const lines = []; let line = '';
    for (const w of words) {
      const t = line + w;
      if (ctx.measureText(t).width > maxW && line) { lines.push(line.trim()); line = w.trimStart(); }
      else line = t;
    }
    if (line.trim()) lines.push(line.trim());
    return lines.length ? lines : ['-'];
  }

  async function makeSlip(data) {
    const W = 1080, PAD = 72, FONT = "'Prompt', sans-serif";
    try { await Promise.all([document.fonts.load(`600 40px Prompt`), document.fonts.load(`400 30px Prompt`), document.fonts.load(`700 50px Prompt`)]); } catch (e) {}
    const logo = await loadLogo();
    const when = new Date(data.submittedAt || Date.now());

    const rows = [
      ['สถานะสมาชิก', data.member + (data.memberNo ? ` (เลขที่ ${data.memberNo})` : '')],
      ['ชื่อ-สกุล', data.fullName],
      ['เบอร์โทรศัพท์', data.phone],
      ['ตำบล', data.subdistrict],
      ['อำเภอ', data.district],
      ['จังหวัด', data.province],
      ['สินเชื่อที่สนใจ', data.loanTypeName],
      ['วงเงินที่ต้องการ', Number(data.amount).toLocaleString('th-TH') + ' บาท'],
      ['อาชีพ', data.occupation],
      ['รายได้ต่อเดือน', Number(data.income || 0).toLocaleString('th-TH') + ' บาท']
    ];
    if (data.branch) rows.push(['สาขาที่สะดวก', data.branch]);
    if (data.contactTime) rows.push(['เวลาที่สะดวก', data.contactTime]);
    if (data.lineId) rows.push(['LINE ID', data.lineId]);
    if (data.purpose) rows.push(['ข้อความ', data.purpose]);

    // วัดความสูง
    const meas = document.createElement('canvas').getContext('2d');
    meas.font = `500 32px ${FONT}`;
    const valX = PAD + 300, valW = W - PAD - valX - 24;
    const laid = rows.map(([k, v]) => ({ k, lines: wrap(meas, v, valW) }));
    const rowsH = laid.reduce((s, r) => s + Math.max(1, r.lines.length) * 44 + 30, 0);
    const H = 596 + rowsH + 280;

    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const ctx = c.getContext('2d');

    // พื้นหลัง
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#0a2f63'); bg.addColorStop(1, '#1366c2');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

    // การ์ดขาว
    const cx = 36, cy = 36, cw = W - 72, ch = H - 72;
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.25)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 8;
    roundRect(ctx, cx, cy, cw, ch, 36); ctx.fillStyle = '#fff'; ctx.fill(); ctx.restore();

    // แถบทองด้านบน
    ctx.save(); roundRect(ctx, cx, cy, cw, ch, 36); ctx.clip();
    ctx.fillStyle = '#fdb813'; ctx.fillRect(cx, cy, cw, 12); ctx.restore();

    // โลโก้ตรงกลาง
    let y = 96;
    if (logo) {
      const lw = 520, lh = lw * logo.height / logo.width;
      ctx.drawImage(logo, (W - lw) / 2, y, lw, lh); y += lh + 80;
    } else { y += 160; }

    ctx.textAlign = 'center'; ctx.fillStyle = '#0a2f63';
    ctx.font = `700 46px ${FONT}`; ctx.fillText('ใบแจ้งความประสงค์ขอสินเชื่อ', W / 2, y); y += 54;
    ctx.font = `400 30px ${FONT}`; ctx.fillStyle = '#64708a';
    ctx.fillText(`วันที่ ${thaiDate(when)}  เวลา ${thaiTime(when)}`, W / 2, y); y += 50;

    // ref pill
    ctx.font = `600 28px ${FONT}`;
    const refText = `เลขที่อ้างอิง ${data.ref}`;
    const rw = ctx.measureText(refText).width + 56;
    roundRect(ctx, (W - rw) / 2, y - 6, rw, 52, 26); ctx.fillStyle = '#e7f0fb'; ctx.fill();
    ctx.fillStyle = '#0f56a8'; ctx.fillText(refText, W / 2, y + 30); y += 86;

    // เส้นปะ
    ctx.strokeStyle = '#d7deea'; ctx.lineWidth = 3; ctx.setLineDash([12, 10]);
    ctx.beginPath(); ctx.moveTo(PAD + 10, y); ctx.lineTo(W - PAD - 10, y); ctx.stroke(); ctx.setLineDash([]);
    y += 54;

    // แถวข้อมูล
    ctx.textAlign = 'left';
    laid.forEach((r, i) => {
      ctx.font = `400 30px ${FONT}`; ctx.fillStyle = '#64708a';
      ctx.fillText(r.k, PAD + 24, y);
      const isKey = r.k === 'ชื่อ-สกุล' || r.k === 'สินเชื่อที่สนใจ' || r.k === 'วงเงินที่ต้องการ';
      ctx.font = `${isKey ? 600 : 500} 32px ${FONT}`; ctx.fillStyle = r.k === 'วงเงินที่ต้องการ' ? '#0f56a8' : '#0f1c33';
      r.lines.forEach((ln, j) => ctx.fillText(ln, valX, y + j * 44));
      y += Math.max(1, r.lines.length) * 44 + 30;
      if (i < laid.length - 1) { ctx.strokeStyle = '#eef1f6'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(PAD + 24, y - 38); ctx.lineTo(W - PAD - 24, y - 38); ctx.stroke(); }
    });

    // ส่วนท้าย
    y += 10;
    roundRect(ctx, PAD, y, W - PAD * 2, 120, 22); ctx.fillStyle = '#fff4d6'; ctx.fill();
    ctx.textAlign = 'center'; ctx.fillStyle = '#7a5200'; ctx.font = `500 28px ${FONT}`;
    ctx.fillText('เจ้าหน้าที่จะติดต่อกลับโดยเร็วที่สุด', W / 2, y + 50);
    ctx.font = `400 26px ${FONT}`; ctx.fillText(`สอบถามโทร ${(window.APP_CONFIG || {}).HOTLINE || '074-799003'}`, W / 2, y + 90);
    y += 170;
    ctx.fillStyle = '#0f56a8'; ctx.font = `italic 400 28px ${FONT}`;
    ctx.fillText('Halal loans · Halal life', W / 2, y);

    return c.toDataURL('image/jpeg', 0.9);
  }

  window.SLIP = { makeSlip, thaiDate, thaiTime };
})();
