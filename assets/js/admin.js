(function () {
  const CFG = window.APP_CONFIG, { PRODUCTS } = window.LOAN;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = n => Number(n || 0).toLocaleString('th-TH');
  const isDemo = !CFG.API_URL;
  const MONTHS = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
  const MONTHS_FULL = ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'];
  let STATUSES = ['ใหม่ (ยังไม่ติดต่อ)', 'ติดต่อไม่ได้', 'ติดต่อแล้ว - ให้คำปรึกษา', 'นัดหมาย/รอเอกสาร', 'ยื่นขอสินเชื่อแล้ว', 'อนุมัติแล้ว', 'ไม่ผ่าน/ไม่ประสงค์ต่อ'];
  let CONTACTED = STATUSES.slice(2);
  const C = { member: '#1F6FD1', non: '#E8A200', blue: '#1F6FD1', ok: '#14945f', grid: '#eef1f6', ink: '#64708a' };
  const SRC_NAME = { facebook: 'Facebook', line: 'LINE', tiktok: 'TikTok', google: 'Google', direct: 'เข้าตรง/แชร์ลิงก์', qr: 'QR Code', test: 'ทดสอบ' };
  const pname = id => (PRODUCTS.find(p => p.id === id) || {}).name || id;
  const sIdx = s => Math.max(0, STATUSES.indexOf(s));
  const ss = { get: k => { try { return sessionStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { sessionStorage.setItem(k, v); } catch (e) {} }, del: k => { try { sessionStorage.removeItem(k); } catch (e) {} } };
  function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('show'); clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove('show'), 3000); }
  const thDT = iso => { if (!iso) return '-'; const d = new Date(iso); return `${d.getDate()} ${MONTHS[d.getMonth()]} ${String((d.getFullYear() + 543) % 100).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
  const ago = iso => { const m = (Date.now() - new Date(iso)) / 6e4; if (m < 1) return 'เมื่อสักครู่'; if (m < 60) return Math.floor(m) + ' นาทีที่แล้ว'; if (m < 1440) return Math.floor(m / 60) + ' ชม.ที่แล้ว'; return Math.floor(m / 1440) + ' วันที่แล้ว'; };

  // ---------------- API ----------------
  let TOKEN = ss.get('tk'), USER = JSON.parse(ss.get('user') || 'null'), ROWS = [];
  async function api(action, payload = {}) {
    if (isDemo) return demoApi(action, payload);
    const r = await fetch(CFG.API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action, token: TOKEN, ...payload }) });
    const j = await r.json();
    if (!j.ok && /เข้าสู่ระบบ/.test(j.error || '')) { logout(); throw new Error(j.error); }
    return j;
  }

  // ---------------- login ----------------
  if (isDemo) $('#demoBanner').hidden = false;
  $('#loginForm').addEventListener('submit', async e => {
    e.preventDefault();
    const f = e.target; $('#loginBtn').disabled = true; $('#loginErr').textContent = '';
    try {
      const r = await api('login', { username: f.username.value, password: f.password.value });
      if (!r.ok) throw new Error(r.error);
      TOKEN = r.token; USER = r.user; ss.set('tk', TOKEN); ss.set('user', JSON.stringify(USER));
      f.password.value = ''; start();
    } catch (err) { $('#loginErr').textContent = err.message || 'เข้าสู่ระบบไม่สำเร็จ'; }
    finally { $('#loginBtn').disabled = false; }
  });
  function logout() { if (TOKEN && !isDemo) api('logout').catch(() => {}); TOKEN = null; ss.del('tk'); ss.del('user'); $('#appView').hidden = true; $('#loginView').hidden = false; }
  $('#logoutBtn').addEventListener('click', logout);

  async function start() {
    $('#loginView').hidden = true; $('#appView').hidden = false;
    $('#whoName').textContent = USER.name;
    await load();
    setInterval(() => { if (document.visibilityState === 'visible') load(true); }, 60000);
  }
  async function load(silent) {
    try {
      const r = await api('list');
      if (!r.ok) throw new Error(r.error);
      if (r.statuses) { STATUSES = r.statuses; CONTACTED = r.contactedStatuses; }
      const before = new Set(ROWS.map(x => x.ref));
      ROWS = r.rows.sort((a, b) => new Date(b.submittedAt) - new Date(a.submittedAt));
      if (silent && before.size) { const n = ROWS.filter(x => !before.has(x.ref)).length; if (n) toast(`มีผู้สนใจใหม่ ${n} รายการ`); }
      buildFilters(); renderLeads(); renderDash();
    } catch (err) { if (!silent) toast(err.message || 'โหลดข้อมูลไม่สำเร็จ'); }
  }

  // ---------------- tabs ----------------
  $$('.tabs button').forEach(b => b.addEventListener('click', () => {
    $$('.tabs button').forEach(x => x.classList.toggle('on', x === b));
    $$('.pane').forEach(p => p.classList.toggle('on', p.id === 'pane' + b.dataset.tab));
    if (b.dataset.tab === 'Dash') renderDash();
  }));

  // ---------------- leads ----------------
  let QF = 'todo';
  function buildFilters() {
    if (!$('#fProduct').dataset.done) {
      $('#fProduct').innerHTML += PRODUCTS.map(p => `<option value="${p.id}">${esc(p.name)}</option>`).join('');
      $('#fProduct').dataset.done = 1;
    }
    const months = [...new Set(ROWS.map(r => r.submittedAt.slice(0, 7)))].sort().reverse();
    const cur = $('#fMonth').value;
    $('#fMonth').innerHTML = '<option value="">ทุกเดือน</option>' + months.map(m => { const [y, mo] = m.split('-'); return `<option value="${m}">${MONTHS_FULL[mo - 1]} ${+y + 543}</option>`; }).join('');
    $('#fMonth').value = cur;
    const years = [...new Set(ROWS.map(r => new Date(r.submittedAt).getFullYear()))].sort().reverse();
    if (!years.length) years.push(new Date().getFullYear());
    const yv = $('#dYear').value;
    $('#dYear').innerHTML = years.map(y => `<option value="${y}">ปี ${y + 543}</option>`).join('') + '<option value="all">ทุกปี</option>';
    $('#dYear').value = yv || years[0];
    if ($('#dMonth').options.length < 2) $('#dMonth').innerHTML += MONTHS_FULL.map((m, i) => `<option value="${i}">${m}</option>`).join('');
  }
  ['#fSearch', '#fProduct', '#fMember', '#fMonth'].forEach(s => $(s).addEventListener('input', renderLeads));
  $('#refreshBtn').addEventListener('click', () => load());

  function filtered() {
    const q = $('#fSearch').value.trim().toLowerCase(), pd = $('#fProduct').value, mb = $('#fMember').value, mo = $('#fMonth').value;
    return ROWS.filter(r => {
      if (pd && r.loanType !== pd) return false;
      if (mb && r.member !== mb) return false;
      if (mo && !r.submittedAt.startsWith(mo)) return false;
      if (q && ![r.fullName, r.phone, String(r.phone).replace(/\D/g, ''), r.ref, r.subdistrict, r.district, r.lineId].join(' ').toLowerCase().includes(q)) return false;
      return true;
    });
  }
  function renderLeads() {
    const base = filtered();
    const groups = {
      todo: { label: 'ยังไม่ติดต่อ', test: r => !r.contacted, dot: '#E8A200' },
      done: { label: 'ติดต่อแล้ว', test: r => r.contacted, dot: '#14945f' },
      pipe: { label: 'กำลังดำเนินการ', test: r => ['นัดหมาย/รอเอกสาร', 'ยื่นขอสินเชื่อแล้ว'].includes(r.status), dot: '#5b3fb3' },
      won: { label: 'อนุมัติแล้ว', test: r => r.status === 'อนุมัติแล้ว', dot: '#0f7a4c' },
      all: { label: 'ทั้งหมด', test: () => true, dot: '#0a2f63' }
    };
    $('#quickFilter').innerHTML = Object.entries(groups).map(([k, g]) => `<button data-k="${k}" class="${QF === k ? 'on' : ''}"><span class="dot" style="background:${g.dot}"></span>${g.label} <b>${base.filter(g.test).length}</b></button>`).join('');
    $$('#quickFilter button').forEach(b => b.onclick = () => { QF = b.dataset.k; renderLeads(); });
    const list = base.filter(groups[QF].test);
    $('#cntNew').textContent = ROWS.filter(r => !r.contacted).length;
    $('#resultCount').textContent = `${fmt(list.length)} รายการ`;
    $('#leadList').innerHTML = list.length ? list.slice(0, 400).map(r => {
      const late = !r.contacted && (Date.now() - new Date(r.submittedAt)) > 864e5;
      return `<article class="lead ${!r.contacted ? 'new' : ''}" data-id="${esc(r.ref)}" tabindex="0">
        <div class="r1"><div><div class="nm">${esc(r.fullName)}</div><div class="mb">${esc(r.member)}${r.memberNo ? ' · ' + esc(r.memberNo) : ''}</div></div>
          <span class="st pill s${sIdx(r.status)}">${esc(r.status)}</span></div>
        <div class="r2"><span>${esc(pname(r.loanType))}</span><b>${fmt(r.amount)} ฿</b><span>ต.${esc(r.subdistrict)} อ.${esc(r.district)}</span>${r.occupation ? `<span>${esc(r.occupation)}${r.income ? ' · รายได้ ' + fmt(r.income) + '/ด.' : ''}</span>` : ''}</div>
        <div class="r3"><span title="${esc(thDT(r.submittedAt))}">${ago(r.submittedAt)}</span>${late ? '<span class="flag">เกิน 24 ชม.</span>' : ''}${r.duplicate ? '<span class="flag dup">ข้อมูลซ้ำ</span>' : ''}
          <a class="call" href="tel:${String(r.phone).replace(/\D/g, '')}" onclick="event.stopPropagation()"><svg class="ico" viewBox="0 0 24 24"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/></svg>${esc(r.phone)}</a></div>
      </article>`;
    }).join('') : '<div class="empty">ไม่มีรายการ</div>';
  }
  $('#leadList').addEventListener('click', e => { const a = e.target.closest('.lead'); if (a) openDrawer(a.dataset.id); });
  $('#leadList').addEventListener('keydown', e => { const a = e.target.closest('.lead'); if (a && e.key === 'Enter') openDrawer(a.dataset.id); });

  // ---------------- drawer ----------------
  let CUR = null;
  async function openDrawer(id) {
    CUR = ROWS.find(r => r.ref === id); if (!CUR) return;
    const r = CUR, tel = String(r.phone).replace(/\D/g, '');
    $('#drName').textContent = r.fullName;
    $('#drSub').textContent = `${r.ref} · ส่งเมื่อ ${thDT(r.submittedAt)}`;
    const kv = [['สถานะสมาชิก', r.member + (r.memberNo ? ` (${r.memberNo})` : '')], ['เบอร์โทร', r.phone], ['ที่อยู่', `ต.${r.subdistrict} อ.${r.district} จ.${r.province}`], ['สินเชื่อที่สนใจ', pname(r.loanType)], ['วงเงิน', fmt(r.amount) + ' บาท'],
      ['อาชีพ', r.occupation], ['รายได้ต่อเดือน', r.income ? fmt(r.income) + ' บาท' : ''], ['สาขาที่สะดวก', r.branch], ['เวลาที่สะดวก', r.contactTime], ['LINE ID', r.lineId], ['ข้อความ', r.purpose], ['ช่องทาง', SRC_NAME[r.source] || r.source], ['ผู้แนะนำ', r.refCode],
      ['ติดต่อครั้งแรก', r.contactedAt ? `${thDT(r.contactedAt)} โดย ${r.contactedBy || '-'}` : ''], ['ข้อมูลซ้ำ', r.duplicate]].filter(x => x[1]);
    $('#drBody').innerHTML = `
      <div class="act">
        <a class="btn btn-blue" href="tel:${tel}">โทร ${esc(r.phone)}</a>
        ${r.lineId ? `<a class="btn btn-soft" href="https://line.me/R/ti/p/~${encodeURIComponent(r.lineId)}" target="_blank" rel="noopener">เพิ่มเพื่อน LINE</a>` : `<button class="btn btn-soft" id="copyTel">คัดลอกเบอร์</button>`}
        ${r.slipUrl ? `<a class="btn btn-soft" href="${esc(r.slipUrl)}" target="_blank" rel="noopener" style="grid-column:1/-1">ดูสลิป</a>` : ''}
      </div>
      <dl class="kv">${kv.map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}</dl>
      <div class="flabel">สถานะ</div>
      <div class="stgrid">${STATUSES.map((s, i) => `<input type="radio" name="dst" id="dst${i}" value="${esc(s)}" ${s === r.status ? 'checked' : ''}><label for="dst${i}">${esc(s)}</label>`).join('')}</div>
      <div id="apprWrap" ${r.status === 'อนุมัติแล้ว' ? '' : 'hidden'}><label class="flabel" for="dAppr">วงเงินที่อนุมัติ (บาท)</label><input class="field" id="dAppr" inputmode="numeric" value="${r.approvedAmount ? fmt(r.approvedAmount) : ''}" style="margin-bottom:12px"></div>
      <label class="flabel" for="dNote">บันทึกสรุปผลการติดต่อ</label>
      <textarea class="field" id="dNote" placeholder="เช่น โทรแล้ว สนใจรถกระบะมือสอง 3 แสน นัดยื่นเอกสารสาขาละงู วันพุธ">${''}</textarea>
      ${r.note ? `<div class="note"><b>บันทึกล่าสุด:</b> ${esc(r.note)}</div>` : ''}
      <div class="flabel" style="margin-top:16px">ประวัติการดำเนินการ</div>
      <ul class="hist" id="hist"><li>กำลังโหลด…</li></ul>`;
    $$('[name=dst]').forEach(x => x.addEventListener('change', () => { $('#apprWrap').hidden = x.value !== 'อนุมัติแล้ว' || !x.checked; }));
    const ap = $('#dAppr'); if (ap) ap.addEventListener('input', () => { const v = ap.value.replace(/\D/g, ''); ap.value = v ? fmt(v) : ''; });
    const ct = $('#copyTel'); if (ct) ct.onclick = () => { navigator.clipboard && navigator.clipboard.writeText(r.phone); toast('คัดลอกแล้ว'); };
    $('#drawer').classList.add('show'); $('#drBg').classList.add('show');
    try {
      const h = await api('logs', { id: r.ref });
      $('#hist').innerHTML = (h.logs || []).reverse().map(l => `<li><time>${thDT(l.time)} · ${esc(l.user)}</time><div>${esc(l.status)}${l.note ? ' — ' + esc(l.note) : ''}</div></li>`).join('') || '<li>ยังไม่มีประวัติ</li>';
    } catch (e) { $('#hist').innerHTML = '<li>โหลดประวัติไม่สำเร็จ</li>'; }
  }
  function closeDrawer() { $('#drawer').classList.remove('show'); $('#drBg').classList.remove('show'); }
  $('#drClose').addEventListener('click', closeDrawer); $('#drBg').addEventListener('click', closeDrawer);
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeDrawer(); });
  $('#drSave').addEventListener('click', async () => {
    if (!CUR) return;
    const status = ($('[name=dst]:checked') || {}).value, note = $('#dNote').value.trim();
    const appr = $('#dAppr') ? $('#dAppr').value.replace(/\D/g, '') : '';
    if (status === CUR.status && !note && !appr) { toast('ยังไม่มีการเปลี่ยนแปลง'); return; }
    $('#drSave').disabled = true;
    try {
      const r = await api('update', { id: CUR.ref, status, note, approvedAmount: appr });
      if (!r.ok) throw new Error(r.error);
      Object.assign(CUR, r.row, { contacted: r.row.contacted === true || String(r.row.contacted).toUpperCase() === 'TRUE' });
      toast('บันทึกแล้ว'); closeDrawer(); renderLeads(); renderDash();
    } catch (e) { toast(e.message || 'บันทึกไม่สำเร็จ'); }
    finally { $('#drSave').disabled = false; }
  });

  // ---------------- CSV ----------------
  $('#csvBtn').addEventListener('click', () => {
    const cols = [['ref', 'เลขที่อ้างอิง'], ['submittedAt', 'วันเวลาที่ส่ง'], ['member', 'สถานะสมาชิก'], ['memberNo', 'เลขสมาชิก'], ['fullName', 'ชื่อ-สกุล'], ['phone', 'เบอร์โทร'], ['subdistrict', 'ตำบล'], ['district', 'อำเภอ'], ['province', 'จังหวัด'], ['loanTypeName', 'สินเชื่อ'], ['amount', 'วงเงิน'], ['occupation', 'อาชีพ'], ['income', 'รายได้ต่อเดือน'], ['branch', 'สาขา'], ['contactTime', 'เวลาสะดวก'], ['lineId', 'LINE'], ['purpose', 'ข้อความ'], ['status', 'สถานะ'], ['contactedAt', 'ติดต่อเมื่อ'], ['contactedBy', 'ผู้ติดต่อ'], ['note', 'บันทึก'], ['approvedAmount', 'วงเงินอนุมัติ'], ['source', 'ช่องทาง']];
    const q = v => { v = v == null ? '' : String(v); if (/^[=+\-@]/.test(v)) v = "'" + v; return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    const rows = filtered().map(r => cols.map(([k]) => k.endsWith('At') && r[k] ? thDT(r[k]) : k === 'loanTypeName' ? pname(r.loanType) : r[k]).map(q).join(','));
    const csv = '﻿' + cols.map(c => c[1]).join(',') + '\n' + rows.join('\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    a.download = `ผู้สนใจสินเชื่อ-${new Date().toISOString().slice(0, 10)}.csv`; a.click(); URL.revokeObjectURL(a.href);
  });

  // ---------------- dashboard ----------------
  const charts = {};
  if (window.Chart) {
    Chart.defaults.font.family = "'Prompt', sans-serif"; Chart.defaults.font.size = 12; Chart.defaults.color = C.ink;
    Chart.defaults.plugins.legend.display = false;
    Chart.defaults.plugins.tooltip.backgroundColor = '#0f1c33'; Chart.defaults.plugins.tooltip.padding = 10; Chart.defaults.plugins.tooltip.cornerRadius = 8;
    Chart.defaults.maintainAspectRatio = false;
  }
  function chart(id, cfg) { if (!window.Chart) return; if (charts[id]) charts[id].destroy(); charts[id] = new Chart($('#' + id), cfg); }
  const axis = (stacked, horizontal) => ({
    x: { stacked, grid: { display: horizontal, color: C.grid, drawTicks: false }, border: { display: false }, ticks: horizontal ? { precision: 0 } : {} },
    y: { stacked, grid: { display: !horizontal, color: C.grid, drawTicks: false }, border: { display: false }, ticks: horizontal ? {} : { precision: 0 }, beginAtZero: true }
  });
  const bar = (label, data, color, extra = {}) => ({ label, data, backgroundColor: color, borderRadius: 4, borderSkipped: 'start', maxBarThickness: 34, borderColor: '#fff', borderWidth: { top: 0, right: 0, bottom: 0, left: 0 }, ...extra });
  ['#dYear', '#dMonth'].forEach(s => $(s).addEventListener('change', renderDash));
  $('#printBtn').addEventListener('click', () => window.print());

  function renderDash() {
    if (!$('#paneDash').classList.contains('on') && Object.keys(charts).length) return;
    const yv = $('#dYear').value, mv = $('#dMonth').value;
    $('#dMonth').disabled = yv === 'all';
    const inP = r => { const d = new Date(r.submittedAt); return (yv === 'all' || d.getFullYear() === +yv) && (yv === 'all' || mv === '' || d.getMonth() === +mv); };
    const D = ROWS.filter(inP);
    const periodTxt = yv === 'all' ? 'ทุกปี' : (mv === '' ? `ปี ${+yv + 543}` : `${MONTHS_FULL[mv]} ${+yv + 543}`);
    $('#printTitle').textContent = `สรุปผู้สนใจสินเชื่อ ${periodTxt}`;
    const isM = r => r.member === 'เป็นสมาชิกแล้ว';
    const total = D.length, mem = D.filter(isM).length, non = total - mem, cont = D.filter(r => r.contacted).length;
    const amt = D.reduce((s, r) => s + (+r.amount || 0), 0), appr = D.filter(r => r.status === 'อนุมัติแล้ว'), apprAmt = appr.reduce((s, r) => s + (+r.approvedAmount || 0), 0);
    const rt = D.filter(r => r.contactedAt).map(r => (new Date(r.contactedAt) - new Date(r.submittedAt)) / 36e5).filter(h => h >= 0);
    const avgRt = rt.length ? rt.reduce((a, b) => a + b, 0) / rt.length : null;
    const pct = (a, b) => b ? Math.round(a / b * 100) : 0;
    $('#kpis').innerHTML = `
      <div class="kpi hero"><small>ผู้สนใจทั้งหมด · ${periodTxt}</small><b>${fmt(total)}</b><span>ราย</span></div>
      <div class="kpi"><small>ติดต่อกลับแล้ว</small><b>${fmt(cont)}</b><span>${pct(cont, total)}% · ยังไม่ติดต่อ ${fmt(total - cont)} ราย</span><div class="bar"><i style="width:${pct(cont, total)}%"></i></div></div>
      <div class="kpi"><small>เป็นสมาชิกแล้ว</small><b>${fmt(mem)}</b><span>${pct(mem, total)}% ของทั้งหมด</span></div>
      <div class="kpi"><small>ยังไม่เป็นสมาชิก</small><b>${fmt(non)}</b><span>${pct(non, total)}% · โอกาสได้สมาชิกใหม่</span></div>
      <div class="kpi"><small>วงเงินที่สนใจรวม</small><b>${amt >= 1e6 ? (amt / 1e6).toLocaleString('th-TH', { maximumFractionDigits: 1 }) + ' ล.' : fmt(amt)}</b><span>บาท · เฉลี่ย ${fmt(Math.round(total ? amt / total : 0))} บาท/ราย</span></div>
      <div class="kpi"><small>อนุมัติแล้ว</small><b>${fmt(appr.length)}</b><span>ราย · ${apprAmt >= 1e6 ? (apprAmt / 1e6).toLocaleString('th-TH', { maximumFractionDigits: 1 }) + ' ล้าน' : fmt(apprAmt)} บาท</span></div>
      <div class="kpi"><small>อัตราแปลงเป็นสินเชื่อ</small><b>${pct(appr.length, total)}%</b><span>อนุมัติ ÷ ผู้สนใจทั้งหมด</span></div>
      <div class="kpi"><small>เวลาตอบกลับเฉลี่ย</small><b>${avgRt == null ? '-' : avgRt < 24 ? avgRt.toFixed(1) : (avgRt / 24).toFixed(1)}</b><span>${avgRt == null ? 'ยังไม่มีข้อมูล' : avgRt < 24 ? 'ชั่วโมง' : 'วัน'} นับจากส่งข้อมูลถึงติดต่อครั้งแรก</span></div>`;

    // trend
    let labels, keyOf;
    if (yv === 'all') { const ys = [...new Set(ROWS.map(r => new Date(r.submittedAt).getFullYear()))].sort(); labels = ys.map(y => String(y + 543)); keyOf = r => ys.indexOf(new Date(r.submittedAt).getFullYear()); $('#trendTitle').textContent = 'แนวโน้มผู้สนใจรายปี'; }
    else if (mv === '') { labels = MONTHS; keyOf = r => new Date(r.submittedAt).getMonth(); $('#trendTitle').textContent = `แนวโน้มผู้สนใจรายเดือน ปี ${+yv + 543}`; }
    else { const nd = new Date(+yv, +mv + 1, 0).getDate(); labels = Array.from({ length: nd }, (_, i) => String(i + 1)); keyOf = r => new Date(r.submittedAt).getDate() - 1; $('#trendTitle').textContent = `ผู้สนใจรายวัน ${MONTHS_FULL[mv]} ${+yv + 543}`; }
    const tm = labels.map(() => 0), tn = labels.map(() => 0);
    D.forEach(r => { const k = keyOf(r); if (k >= 0) (isM(r) ? tm : tn)[k]++; });
    chart('cTrend', { type: 'bar', data: { labels, datasets: [bar('เป็นสมาชิกแล้ว', tm, C.member, { borderWidth: { top: 2 } }), bar('ยังไม่เป็นสมาชิก', tn, C.non)] }, options: { scales: axis(true, false), interaction: { mode: 'index', intersect: false } } });

    chart('cMember', { type: 'doughnut', data: { labels: ['เป็นสมาชิกแล้ว', 'ยังไม่เป็นสมาชิก'], datasets: [{ data: [mem, non], backgroundColor: [C.member, C.non], borderColor: '#fff', borderWidth: 2, borderRadius: 4 }] },
      options: { cutout: '62%', plugins: { legend: { display: true, position: 'bottom', labels: { usePointStyle: true, pointStyle: 'rectRounded', generateLabels: ch => ch.data.labels.map((l, i) => ({ text: `${l}  ${fmt(ch.data.datasets[0].data[i])} (${pct(ch.data.datasets[0].data[i], total)}%)`, fillStyle: ch.data.datasets[0].backgroundColor[i], strokeStyle: '#fff', index: i })) } } } } });

    const sc = STATUSES.map(s => D.filter(r => r.status === s).length);
    chart('cStatus', { type: 'bar', data: { labels: STATUSES.map(s => s.replace(' (ยังไม่ติดต่อ)', ' / ยังไม่ติดต่อ')), datasets: [bar('จำนวน', sc, C.blue)] }, options: { indexAxis: 'y', scales: axis(false, true) } });

    const pm = PRODUCTS.map(p => D.filter(r => r.loanType === p.id && isM(r)).length), pn = PRODUCTS.map(p => D.filter(r => r.loanType === p.id && !isM(r)).length);
    chart('cProduct', { type: 'bar', data: { labels: PRODUCTS.map(p => p.short), datasets: [bar('เป็นสมาชิกแล้ว', pm, C.member, { borderWidth: { right: 2 } }), bar('ยังไม่เป็นสมาชิก', pn, C.non)] }, options: { indexAxis: 'y', scales: axis(true, true), interaction: { mode: 'index', intersect: false } } });

    const byArea = {}; D.forEach(r => { const k = r.district || '-'; byArea[k] = (byArea[k] || 0) + 1; });
    const areas = Object.entries(byArea).sort((a, b) => b[1] - a[1]).slice(0, 10);
    chart('cArea', { type: 'bar', data: { labels: areas.map(a => a[0]), datasets: [bar('ราย', areas.map(a => a[1]), C.blue)] }, options: { indexAxis: 'y', scales: axis(false, true) } });

    const bySrc = {}; D.forEach(r => { const k = SRC_NAME[r.source] || r.source || 'ไม่ทราบ'; bySrc[k] = (bySrc[k] || 0) + 1; });
    const srcs = Object.entries(bySrc).sort((a, b) => b[1] - a[1]);
    chart('cSource', { type: 'bar', data: { labels: srcs.map(a => a[0]), datasets: [bar('ราย', srcs.map(a => a[1]), C.blue)] }, options: { indexAxis: 'y', scales: axis(false, true) } });

    const byOcc = {}; D.forEach(r => { const k = String(r.occupation || 'ไม่ระบุ').replace(/^อื่นๆ:.*/, 'อื่นๆ'); byOcc[k] = (byOcc[k] || 0) + 1; });
    const occs = Object.entries(byOcc).sort((a, b) => b[1] - a[1]);
    chart('cOcc', { type: 'bar', data: { labels: occs.map(a => a[0]), datasets: [bar('ราย', occs.map(a => a[1]), C.blue)] }, options: { indexAxis: 'y', scales: axis(false, true) } });

    const BANDS = [[0, 10000, 'ต่ำกว่า 10,000'], [10000, 20000, '10,000–19,999'], [20000, 30000, '20,000–29,999'], [30000, 50000, '30,000–49,999'], [50000, 100000, '50,000–99,999'], [100000, Infinity, '100,000 ขึ้นไป']];
    const withInc = D.filter(r => +r.income > 0);
    const bandCnt = BANDS.map(([lo, hi]) => withInc.filter(r => +r.income >= lo && +r.income < hi).length);
    chart('cIncome', { type: 'bar', data: { labels: BANDS.map(b => b[2]), datasets: [bar('ราย', bandCnt, C.blue)] }, options: { indexAxis: 'y', scales: axis(false, true) } });
    const med = (() => { const a = withInc.map(r => +r.income).sort((x, y) => x - y); return a.length ? (a.length % 2 ? a[(a.length - 1) / 2] : (a[a.length / 2 - 1] + a[a.length / 2]) / 2) : 0; })();
    $('#incomeSub').textContent = withInc.length ? `ค่ากลาง (มัธยฐาน) ${fmt(Math.round(med))} บาท/เดือน · จาก ${fmt(withInc.length)} ราย` : 'ยังไม่มีข้อมูลรายได้';

    // product table
    $('#prodTblSub').textContent = periodTxt;
    const prodRows = PRODUCTS.map(p => { const x = D.filter(r => r.loanType === p.id); return [p.name, x.length, x.filter(isM).length, x.filter(r => !isM(r)).length, x.filter(r => r.contacted).length, x.reduce((s, r) => s + (+r.amount || 0), 0), x.filter(r => r.status === 'อนุมัติแล้ว').length, x.reduce((s, r) => s + (+r.approvedAmount || 0), 0)]; });
    const tot = prodRows.reduce((a, r) => a.map((v, i) => i ? v + r[i] : v), ['รวม', 0, 0, 0, 0, 0, 0, 0]);
    const tr = r => `<td>${esc(r[0])}</td>` + r.slice(1).map(v => `<td>${fmt(v)}</td>`).join('');
    $('#tProduct').innerHTML = `<thead><tr><th>ประเภทสินเชื่อ</th><th>ผู้สนใจ</th><th>สมาชิก</th><th>ไม่ใช่สมาชิก</th><th>ติดต่อแล้ว</th><th>วงเงินที่สนใจ (บาท)</th><th>อนุมัติ (ราย)</th><th>วงเงินอนุมัติ (บาท)</th></tr></thead><tbody>${prodRows.map(r => `<tr>${tr(r)}</tr>`).join('')}</tbody><tfoot><tr>${tr(tot)}</tr></tfoot>`;

    // month table
    const ty = yv === 'all' ? new Date().getFullYear() : +yv;
    $('#monthTblTitle').textContent = `ตารางสรุปรายเดือน ปี ${ty + 543}`;
    const Y = ROWS.filter(r => new Date(r.submittedAt).getFullYear() === ty);
    const mRows = MONTHS_FULL.map((m, i) => { const x = Y.filter(r => new Date(r.submittedAt).getMonth() === i); return [m, x.length, x.filter(isM).length, x.filter(r => !isM(r)).length, x.filter(r => r.contacted).length, x.filter(r => !r.contacted).length, x.reduce((s, r) => s + (+r.amount || 0), 0), x.filter(r => r.status === 'อนุมัติแล้ว').length]; });
    const mt = mRows.reduce((a, r) => a.map((v, i) => i ? v + r[i] : v), ['รวมทั้งปี', 0, 0, 0, 0, 0, 0, 0]);
    $('#tMonth').innerHTML = `<thead><tr><th>เดือน</th><th>ผู้สนใจ</th><th>สมาชิก</th><th>ไม่ใช่สมาชิก</th><th>ติดต่อแล้ว</th><th>ยังไม่ติดต่อ</th><th>วงเงินที่สนใจ (บาท)</th><th>อนุมัติ</th></tr></thead><tbody>${mRows.map(r => `<tr>${tr(r)}</tr>`).join('')}</tbody><tfoot><tr>${tr(mt)}</tr></tfoot>`;
  }

  // ---------------- demo data ----------------
  let DEMO = null, DEMO_LOGS = {};
  function demoData() {
    if (DEMO) return DEMO;
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const pick = a => a[Math.floor(rnd() * a.length)];
    const fn = ['อับดุลเลาะ', 'ฟาตีมะห์', 'มูฮัมหมัด', 'ซูไฮลา', 'อิสมาแอ', 'นูรีซัน', 'ยูโซ๊ะ', 'ฮาลีมะห์', 'สมชาย', 'กามีละห์', 'อาริฟ', 'รอฮานี', 'สุไลมาน', 'มารียัม', 'ซอและ'];
    const ln = ['หลงสมัน', 'เจ๊ะหมัด', 'ละใบซา', 'หมัดสะอิ', 'บินสัน', 'ทองคำ', 'โต๊ะหลัง', 'มรรคา', 'สาเม๊าะ', 'ใจดี'];
    const area = { 'เมืองสตูล': ['พิมาน', 'คลองขุด', 'ฉลุง', 'เกตรี', 'บ้านควน'], 'ละงู': ['กำแพง', 'ละงู', 'ปากน้ำ'], 'ควนกาหลง': ['ทุ่งนุ้ย', 'ควนกาหลง'], 'ท่าแพ': ['ท่าแพ', 'แป-ระ'], 'ทุ่งหว้า': ['ทุ่งหว้า', 'นาทอน'], 'มะนัง': ['ปาล์มพัฒนา'], 'ควนโดน': ['ควนโดน', 'ย่านซื่อ'] };
    const amts = { business: [50000, 100000, 300000, 500000], home: [500000, 1000000, 1500000, 2500000], micro: [20000, 30000, 50000], edu: [100000, 200000, 400000], land: [300000, 800000, 1500000], car: [60000, 300000, 600000, 900000], hajj: [80000, 150000, 250000] };
    const wts = ['micro', 'micro', 'micro', 'car', 'car', 'car', 'business', 'business', 'home', 'home', 'land', 'edu', 'hajj', 'hajj'];
    const rows = [], now = Date.now();
    for (let i = 0; i < 230; i++) {
      const t = new Date(now - Math.pow(rnd(), 1.4) * 540 * 864e5);
      t.setHours(8 + Math.floor(rnd() * 13), Math.floor(rnd() * 60));
      const lt = pick(wts), d = pick(Object.keys(area)), age = (now - t) / 864e5;
      let st = age < 1.5 ? (rnd() < .7 ? 0 : 2) : pick([1, 2, 2, 3, 3, 4, 5, 5, 5, 6, 6, 0]);
      const contacted = st >= 2;
      const ca = contacted ? new Date(+t + (2 + rnd() * 40) * 36e5).toISOString() : '';
      rows.push({ ref: 'IA' + String((t.getFullYear() + 543) % 100) + String(t.getMonth() + 1).padStart(2, '0') + String(t.getDate()).padStart(2, '0') + '-' + Math.floor(rnd() * 1e6).toString(36).toUpperCase().padStart(4, 'X').slice(0, 4),
        submittedAt: t.toISOString(), member: rnd() < .58 ? 'เป็นสมาชิกแล้ว' : 'ยังไม่เป็นสมาชิก', memberNo: '', fullName: pick(fn) + ' ' + pick(ln), phone: '08' + Math.floor(rnd() * 10) + '-' + String(Math.floor(rnd() * 1000)).padStart(3, '0') + '-' + String(Math.floor(rnd() * 10000)).padStart(4, '0'),
        subdistrict: pick(area[d]), district: d, province: 'สตูล', loanType: lt, loanTypeName: pname(lt), amount: pick(amts[lt]), occupation: pick(['ธุรกิจส่วนตัว/ค้าขาย', 'ธุรกิจส่วนตัว/ค้าขาย', 'เกษตรกร', 'เกษตรกร', 'ข้าราชการ/พนักงานราชการ', 'พนักงานบริษัท', 'รับจ้างทั่วไป']), income: pick([8000, 12000, 15000, 18000, 25000, 30000, 45000, 60000, 120000]),
        branch: rnd() < .5 ? pick(['เมืองสตูล', 'ละงู', 'ฉลุง', 'ท่าแพ']) : '', contactTime: pick(['', 'ได้ทุกเวลา', 'เช้า (08:30–12:00)']), lineId: '', purpose: '', status: STATUSES[st], contacted, contactedAt: ca, contactedBy: contacted ? pick(['ฟาตีมะห์', 'อาริฟ']) : '',
        note: contacted ? pick(['สนใจ นัดยื่นเอกสารที่สาขา', 'ให้คำปรึกษาแล้ว รอเตรียมหุ้น', 'ขอคิดดูก่อน']) : '', approvedAmount: st === 5 ? Math.round(pick(amts[lt]) * .9) : '', source: pick(['facebook', 'facebook', 'facebook', 'line', 'line', 'direct', 'tiktok', 'qr']), duplicate: '' });
    }
    return (DEMO = rows);
  }
  async function demoApi(action, p) {
    await new Promise(r => setTimeout(r, 250));
    if (action === 'login') return { ok: true, token: 'demo', user: { username: 'demo', name: p.username || 'เจ้าหน้าที่ทดลอง', role: 'admin' } };
    if (action === 'list') return { ok: true, rows: demoData().map(r => ({ ...r })) };
    if (action === 'logs') return { ok: true, logs: [{ time: (ROWS.find(r => r.ref === p.id) || {}).submittedAt, user: 'ระบบ', status: STATUSES[0], note: '' }, ...(DEMO_LOGS[p.id] || [])] };
    if (action === 'update') {
      const r = demoData().find(x => x.ref === p.id); if (!r) return { ok: false, error: 'not found' };
      if (p.status) r.status = p.status; r.contacted = CONTACTED.includes(r.status);
      if (r.contacted && !r.contactedAt) { r.contactedAt = new Date().toISOString(); r.contactedBy = USER.name; }
      if (p.note) r.note = p.note; if (p.approvedAmount) r.approvedAmount = +p.approvedAmount;
      (DEMO_LOGS[p.id] = DEMO_LOGS[p.id] || []).push({ time: new Date().toISOString(), user: USER.name, status: r.status, note: p.note });
      return { ok: true, row: { ...r } };
    }
    return { ok: true };
  }

  if (TOKEN && USER) start();
})();
