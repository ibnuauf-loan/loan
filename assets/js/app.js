(function () {
  const CFG = window.APP_CONFIG, { PRODUCTS, COMMON, byId } = window.LOAN;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = n => Number(n || 0).toLocaleString('th-TH');
  const svg = (paths, cls = 'ico') => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${paths}</svg>`;
  const IC = {
    check: '<path d="M20 6 9 17l-5-5"/>', chev: '<path d="m6 9 6 6 6-6"/>', right: '<path d="m9 18 6-6-6-6"/>',
    phone: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/>',
    doc: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h5"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>', shield: '<path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"/><path d="m9 12 2 2 4-4"/>',
    coins: '<ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v6c0 1.7 3.1 3 7 3s7-1.3 7-3V6"/><path d="M5 12v6c0 1.7 3.1 3 7 3s7-1.3 7-3v-6"/>',
    calc: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 12h2M14 12h2M8 16h2M14 16h2"/>', star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>'
  };
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  };
  const isDemo = !CFG.API_URL;
  if (isDemo) $('#demoBanner').hidden = false;

  // ---------- traffic source (ช่องทางที่มา) ----------
  const qs = new URLSearchParams(location.search);
  let source = qs.get('src') || qs.get('utm_source') || (qs.get('fbclid') ? 'facebook' : '') || '';
  if (!source && document.referrer) {
    const r = document.referrer;
    source = /facebook|fb\./i.test(r) ? 'facebook' : /line\./i.test(r) ? 'line' : /google\./i.test(r) ? 'google' : /tiktok/i.test(r) ? 'tiktok' : '';
  }
  if (source) store.set('src', source.toLowerCase()); else source = store.get('src') || 'direct';
  const refCode = qs.get('ref') || store.get('ref') || '';
  if (qs.get('ref')) store.set('ref', qs.get('ref'));

  // ---------- static content ----------
  $('#yr').textContent = new Date().getFullYear() + 543;
  const tel = CFG.HOTLINE.replace(/\D/g, '');
  $('#callTop').href = 'tel:' + tel;
  $('#hoursText').textContent = 'เปิดทำการ ' + CFG.OFFICE_HOURS + ' · แตะเพื่อโทร';
  $('#footHours').textContent = `เปิดทำการ ${CFG.OFFICE_HOURS} · โทร ${CFG.HOTLINE}`;
  $$('.hotline').forEach(e => e.textContent = `โทร ${CFG.HOTLINE}`);
  $('#footLinks').innerHTML = [
    `<a href="tel:${tel}">โทร ${esc(CFG.HOTLINE)}</a>`,
    CFG.WEBSITE ? `<a href="${esc(CFG.WEBSITE)}" target="_blank" rel="noopener">${esc(CFG.WEBSITE.replace(/^https?:\/\//, ''))}</a>` : '',
    CFG.FACEBOOK ? `<a href="${esc(CFG.FACEBOOK)}" target="_blank" rel="noopener">Facebook สินเชื่อฮาลาล ibnuauf</a>` : ''
  ].join('');

  $('#productGrid').innerHTML = PRODUCTS.map(p => `
    <a class="pcard" href="#/p/${p.id}">
      <div class="ph"><img src="${p.img}" alt="${esc(p.name)}" loading="lazy" width="900" height="560"><div class="pi">${svg(p.icon)}</div></div>
      <div class="pb">
        <h3>${esc(p.name)}</h3>
        <div class="tl">${esc(p.tagline)}</div>
        <span class="badge"><span class="tag ${p.rate ? 'amber' : ''}">${esc(cardBadge(p))}</span></span>
      </div>
    </a>`).join('') + `
    <a class="pcard pcard-help" href="#/apply"><div class="pb">
      <div class="pi">${svg(IC.star)}</div>
      <h3>ไม่แน่ใจว่าเหมาะกับสินเชื่อไหน?</h3>
      <div class="tl">กรอกข้อมูลสั้นๆ ให้เจ้าหน้าที่ช่วยแนะนำสินเชื่อที่เหมาะกับคุณ</div>
      <span class="more">ปรึกษาเจ้าหน้าที่ ${svg(IC.right)}</span></div></a>`;
  function cardBadge(p) {
    if (p.rate) return `กำไรคงที่ ${p.rate}%/ปี`;
    if (p.maxAmount) return `วงเงินสูงสุด ${fmt(p.maxAmount)}`;
    if (p.termText && p.termText.startsWith('สูงสุด')) return `ผ่อน${p.termText}`;
    return COMMON.principles[p.principle].name;
  }
  $('#principleBox').innerHTML = Object.values(COMMON.principles).map(x =>
    `<div class="pcard2"><h4>${esc(x.name)}</h4><p>${esc(x.desc)}</p></div>`).join('');
  $('#branchList').innerHTML = CFG.BRANCHES.map(b =>
    `<a class="branch" href="tel:${b.phone.replace(/\D/g, '')}"><b>สาขา${esc(b.name)}</b><span>${svg(IC.phone)}${esc(b.phone)}</span></a>`).join('');

  // ---------- detail view ----------
  function renderDetail(p) {
    const pr = COMMON.principles[p.principle];
    const facts = [
      ['อัตรากำไร', p.rate ? `${p.rate}% ต่อปี` : 'ตามที่สหกรณ์กำหนด', !!p.rate],
      ['วงเงินสูงสุด', p.maxAmount ? `${fmt(p.maxAmount)} บาท` : 'ตามเงื่อนไข', !!p.maxAmount],
      ['ระยะผ่อน', p.termText, p.termText.startsWith('สูงสุด')]
    ];
    const list = (arr, cls = 'dots') => `<ul class="${cls}">${arr.map(x => `<li>${cls === 'checks' ? svg(IC.check) : ''}<span>${esc(x)}</span></li>`).join('')}</ul>`;
    const acc = (title, icon, body, open) => `<details class="acc"${open ? ' open' : ''}><summary>${svg(icon)}${esc(title)}${svg(IC.chev, 'ico chev')}</summary><div class="acc-body">${body}</div></details>`;
    const tiers = `<div class="tiers">${COMMON.depositTiers.map(t => `<div class="tier">หุ้น ${fmt(t.share)} · ${t.acct} ${fmt(t.acctAmt)}<br>รวมเงินฝาก ${fmt(t.total)} บาท<b>ขอได้ ${t.limit} บาท</b></div>`).join('')}</div>`;
    const collat = `${list(COMMON.collateralDocs)}<div class="note">ต้องลงลายมือชื่อเซ็นกำกับสำเนาถูกต้องทุกฉบับ</div>
      <div class="sub">กรณีค้ำประกันด้วยเงินฝาก</div><p style="margin:0;font-size:14px;color:var(--ink-700)">${esc(COMMON.depositCollateral)}</p>
      ${p.goldCollateral ? `<div class="sub">กรณีค้ำประกันด้วยทองคำ</div><p style="margin:0;font-size:14px;color:var(--ink-700)">${esc(p.goldCollateral)}</p>` : ''}
      ${p.showGuarantor ? `<div class="sub">คุณสมบัติผู้ค้ำประกัน (กรณีค้ำด้วยบุคคล)</div>${list(COMMON.guarantorQualifications)}` : ''}`;

    $('#view-detail').innerHTML = `
      <div class="d-hero"><img src="${p.img}" alt=""><div class="container">
        <span class="tag amber">${esc(pr.name)}${p.principleNote ? ' · ' + esc(p.principleNote) : ''}</span>
        <h1>${esc(p.name)}</h1><p>${esc(p.tagline)}</p></div></div>
      <div class="container">
        <div class="facts">${facts.map(f => `<div class="fact"><small>${f[0]}</small><b class="${f[2] ? 'big' : ''}">${esc(f[1])}</b></div>`).join('')}</div>
        <div class="d-body">
          <div class="panel"><h3><span class="bar"></span>จุดเด่น</h3>${list(p.highlights, 'checks')}</div>
          ${p.rate ? calcHTML(p) : ''}
          <div class="panel"><h3><span class="bar"></span>เอกสารรายละเอียดสินค้า</h3>${list(p.productDocs)}${p.productNote ? `<div class="note"><b>หมายเหตุ:</b> ${esc(p.productNote)}</div>` : ''}</div>
          ${acc('คุณสมบัติผู้ขอสินเชื่อ', IC.user, list(COMMON.qualifications, 'checks'), true)}
          ${acc('เอกสารประกอบการยื่นขอสินเชื่อ', IC.doc, `${list(COMMON.applicationDocs)}
            <div class="sub">เอกสารยืนยันที่มาของรายได้</div><ul class="dots">${COMMON.incomeDocs.map(x => `<li><b>${esc(x.who)}:</b> ${esc(x.what)}</li>`).join('')}</ul>
            <div class="sub">เอกสารเพิ่มเติมข้าราชการ/พนักงานราชการ</div>${list(COMMON.civilServantDocs)}
            <div class="note"><b>หมายเหตุ:</b> ต้องลงลายมือชื่อรับรองสำเนาถูกต้องในเอกสารทุกฉบับ</div>`)}
          ${acc(`หลักประกัน (วงเงิน${p.collateralLabel || 'มากกว่า 50,000 บาท'})`, IC.shield, collat)}
          ${acc('เงื่อนไขเงินฝากสำหรับสมาชิกรายใหม่', IC.coins, `<p style="margin:0 0 10px;font-size:13.5px;color:var(--ink-500)">กรณีค้ำประกันด้วยบุคคล</p>${tiers}`)}
          <div class="panel"><h3><span class="bar"></span>สิ่งที่สมาชิกต้องปฏิบัติอย่างเคร่งครัด</h3><p style="margin:0;font-size:14.5px;color:var(--ink-700)">${esc(COMMON.duty)}</p></div>
          <p style="font-size:12.5px;color:var(--ink-500);text-align:center;margin:0">เงื่อนไขเป็นไปตามที่สหกรณ์กำหนด</p>
        </div>
      </div>`;
    if (p.rate) bindCalc(p);
  }

  function calcHTML(p) {
    const maxAmt = p.maxAmount || 3000000, maxM = p.maxMonths || 180;
    const defAmt = Math.min(maxAmt, p.maxAmount ? maxAmt : 500000), defM = Math.min(maxM, p.maxAmount ? maxM : 120);
    return `<div class="panel calc"><h3>${svg(IC.calc)}คำนวณค่างวดเบื้องต้น</h3>
      <label for="cAmt">วงเงิน</label><div class="val"><span></span><b id="cAmtV"></b></div>
      <input type="range" id="cAmt" min="${p.maxAmount ? 5000 : 50000}" max="${maxAmt}" step="${p.maxAmount ? 1000 : 10000}" value="${defAmt}">
      <label for="cMon">จำนวนงวด (เดือน)</label><div class="val"><span></span><b id="cMonV"></b></div>
      <input type="range" id="cMon" min="6" max="${maxM}" step="6" value="${defM}">
      <div class="out"><div class="main"><small>ผ่อนต่อเดือนประมาณ</small><b id="cPer"></b></div><div><small>กำไรรวมตลอดสัญญา</small><b id="cProfit"></b></div></div>
      <div class="disc">* คำนวณแบบกำไรคงที่ ${p.rate}% ต่อปี (ราคาขาย = ต้นทุน + กำไร แบ่งชำระเท่ากันทุกงวด) เป็นตัวเลขประมาณการเท่านั้น ยอดจริงเป็นไปตามสัญญาของสหกรณ์</div></div>`;
  }
  function bindCalc(p) {
    const a = $('#cAmt'), m = $('#cMon');
    const upd = () => {
      const P = +a.value, n = +m.value, profit = P * p.rate / 100 * n / 12;
      $('#cAmtV').textContent = fmt(P) + ' บาท';
      $('#cMonV').textContent = `${n} งวด (${(n / 12).toFixed(n % 12 ? 1 : 0)} ปี)`;
      $('#cPer').textContent = fmt(Math.ceil((P + profit) / n)) + ' ฿';
      $('#cProfit').textContent = fmt(Math.round(profit)) + ' ฿';
    };
    a.addEventListener('input', upd); m.addEventListener('input', upd); upd();
  }

  // ---------- router ----------
  let currentProduct = null;
  function route() {
    const h = location.hash || '#/';
    let view = 'home';
    const mP = h.match(/^#\/p\/(\w+)/), mA = h.match(/^#\/apply(?:\/(\w+))?/);
    if (mP && byId(mP[1])) { view = 'detail'; currentProduct = byId(mP[1]); renderDetail(currentProduct); }
    else if (mA) { view = 'apply'; if (mA[1] && byId(mA[1])) selectLoan(mA[1]); }
    else if (h === '#/thanks' && lastResult) view = 'thanks';
    else if (h === '#products' || h === '#/' || h === '') view = 'home';
    $$('.view').forEach(v => v.classList.toggle('active', v.id === 'view-' + view));
    document.body.className = 'view-' + view;
    $('#siteFooter').hidden = view === 'apply';
    const sb = $('#stickyBtn');
    if (view === 'detail') { sb.href = '#/apply/' + currentProduct.id; sb.textContent = 'สนใจ' + currentProduct.name; }
    else { sb.href = '#/apply'; sb.textContent = 'สนใจสินเชื่อ'; }
    if (h === '#products') { setTimeout(() => $('#products').scrollIntoView(), 0); return; }
    window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', route);
  $$('[data-scroll]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); $('#products').scrollIntoView({ behavior: 'smooth' }); }));

  // sticky CTA: ซ่อนตอนเห็นปุ่มใน hero
  const heroCta = $('.hero-ctas');
  if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => {
    if (document.body.classList.contains('view-home')) $('#stickyCta').classList.toggle('hide', e.isIntersecting);
  }).observe(heroCta);
  window.addEventListener('hashchange', () => { if (!document.body.classList.contains('view-home')) $('#stickyCta').classList.remove('hide'); });

  // ---------- form ----------
  const form = $('#applyForm');
  $('#loanPick').innerHTML = PRODUCTS.map(p => `<input type="radio" name="loanType" id="lt-${p.id}" value="${p.id}"><label for="lt-${p.id}"><span class="li">${svg(p.icon)}</span>${esc(p.short)}</label>`).join('');
  const OCC = ['ธุรกิจส่วนตัว/ค้าขาย', 'ข้าราชการ/พนักงานราชการ', 'พนักงานบริษัท', 'เกษตรกร', 'รับจ้างทั่วไป', 'อื่นๆ'];
  $('#occList').innerHTML = OCC.map((o, i) => `<input type="radio" name="occupation" id="oc${i}" value="${o}"><label for="oc${i}">${o}</label>`).join('');
  $('#occList').addEventListener('change', () => { const o = form.occupation.value === 'อื่นๆ'; $('#occOther').hidden = !o; if (o) $('#occOther').focus(); clearErr('occupation'); });
  $('#occOther').addEventListener('input', () => clearErr('occupation'));
  const inc = $('#income');
  inc.addEventListener('input', () => { const raw = inc.value.replace(/\D/g, '').replace(/^0+/, '').slice(0, 8); inc.value = raw ? fmt(raw) : ''; clearErr('income'); });
  const TIMES = ['ได้ทุกเวลา', 'เช้า (08:30–12:00)', 'บ่าย (13:00–16:00)', 'เย็น (16:00–18:00)'];
  $('#timeList').innerHTML = TIMES.map((o, i) => `<input type="radio" name="contactTime" id="tm${i}" value="${o}"><label for="tm${i}">${o}</label>`).join('');
  $('#branch').innerHTML += CFG.BRANCHES.map(b => `<option>${esc(b.name)}</option>`).join('');

  function selectLoan(id) { const r = $('#lt-' + id); if (r) { r.checked = true; onLoanChange(); } }
  function onLoanChange() {
    const p = byId(form.loanType.value);
    $('#quickAmt').innerHTML = (p ? p.suggest : [10000, 50000, 100000, 500000, 1000000]).map(v => `<button type="button" data-v="${v}">${v >= 1e6 ? (v / 1e6) + ' ล้าน' : fmt(v)}</button>`).join('');
    checkAmt();
  }
  $('#loanPick').addEventListener('change', () => { onLoanChange(); clearErr('loanType'); });
  $('#quickAmt').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; $('#amount').value = fmt(b.dataset.v); checkAmt(); clearErr('amount'); });
  const amt = $('#amount');
  onLoanChange();
  amt.addEventListener('input', () => {
    const raw = amt.value.replace(/\D/g, '').replace(/^0+/, '').slice(0, 9);
    amt.value = raw ? fmt(raw) : ''; checkAmt(); clearErr('amount');
  });
  function amountVal() { return Number(amt.value.replace(/\D/g, '')) || 0; }
  function checkAmt() {
    const p = byId(form.loanType.value), v = amountVal(), w = $('#amtWarn');
    if (p && p.maxAmount && v > p.maxAmount) { w.textContent = `${p.name} มีวงเงินสูงสุด ${fmt(p.maxAmount)} บาท เจ้าหน้าที่จะแนะนำสินเชื่อที่เหมาะสมให้ครับ`; w.classList.add('show'); }
    else if (v > 10000000) { w.textContent = 'วงเงินสูงสุดของสหกรณ์คือ 10,000,000 บาท'; w.classList.add('show'); }
    else w.classList.remove('show');
  }

  const phone = $('#phone');
  phone.addEventListener('input', () => {
    let d = phone.value.replace(/\D/g, '').slice(0, 10);
    if (d.length > 6 && /^0[689]/.test(d)) d = d.replace(/^(\d{3})(\d{3})(\d+)/, '$1-$2-$3');
    else if (d.length > 5 && /^0[2-7]/.test(d)) d = d.replace(/^(\d{2,3})(\d{3})(\d+)/, (m, a, b, c) => d.length === 9 ? `${d.slice(0, 3)}-${d.slice(3, 6)}-${d.slice(6)}` : `${a}-${b}-${c}`);
    else if (d.length > 3) d = d.replace(/^(\d{3})(\d+)/, '$1-$2');
    phone.value = d; clearErr('phone');
  });
  const phoneDigits = () => phone.value.replace(/\D/g, '');
  const phoneOk = () => /^0[689]\d{8}$/.test(phoneDigits()) || /^0[2-7]\d{7}$/.test(phoneDigits());

  $$('[name=member]').forEach(r => r.addEventListener('change', () => {
    const isM = form.member.value === 'เป็นสมาชิกแล้ว';
    $('#memberNoWrap').hidden = !isM; $('#nonMemberNote').hidden = isM; clearErr('member');
  }));
  $('#fullName').addEventListener('input', () => clearErr('fullName'));
  $('#consent').addEventListener('change', () => clearErr('consent'));

  // ---------- address (จังหวัด/อำเภอ/ตำบล) ----------
  let ADDR = null;
  const pv = $('#province'), dt = $('#district'), sd = $('#subdistrict');
  const opt = (arr, ph) => `<option value="">${ph}</option>` + arr.map(x => `<option>${esc(x)}</option>`).join('');
  fetch('assets/data/thai-address.json').then(r => r.json()).then(d => {
    ADDR = d;
    pv.innerHTML = opt(Object.keys(d), 'จังหวัด');
    if (CFG.DEFAULT_PROVINCE && d[CFG.DEFAULT_PROVINCE]) {
      // ดันจังหวัดหลักขึ้นบนสุด
      pv.innerHTML = `<option value="">จังหวัด</option><option>${CFG.DEFAULT_PROVINCE}</option><option disabled>──────────</option>` + Object.keys(d).filter(x => x !== CFG.DEFAULT_PROVINCE).map(x => `<option>${esc(x)}</option>`).join('');
      pv.value = CFG.DEFAULT_PROVINCE; onProv();
    }
  }).catch(() => {
    // fallback: พิมพ์เอง
    ['province', 'district', 'subdistrict'].forEach((n, i) => {
      const el = $('#' + n), inp = document.createElement('input');
      inp.className = 'field'; inp.id = n; inp.name = n; inp.placeholder = ['จังหวัด', 'อำเภอ', 'ตำบล'][i];
      if (n === 'province') inp.value = CFG.DEFAULT_PROVINCE || '';
      el.replaceWith(inp);
    });
  });
  function onProv() { const a = ADDR[pv.value]; dt.innerHTML = opt(a ? Object.keys(a) : [], 'อำเภอ'); dt.disabled = !a; sd.innerHTML = opt([], 'ตำบล'); sd.disabled = true; }
  function onDist() { const a = ADDR[pv.value] && ADDR[pv.value][dt.value]; sd.innerHTML = opt(a || [], 'ตำบล'); sd.disabled = !a; }
  pv.addEventListener('change', () => { onProv(); clearErr('address'); });
  dt.addEventListener('change', () => { onDist(); clearErr('address'); });
  sd.addEventListener('change', () => clearErr('address'));

  // ---------- PDPA ----------
  $('#pdpaLink').addEventListener('click', e => { e.preventDefault(); $('#pdpaModal').classList.add('show'); });
  $('#pdpaClose').addEventListener('click', () => $('#pdpaModal').classList.remove('show'));
  $('#pdpaModal').addEventListener('click', e => { if (e.target.id === 'pdpaModal') e.currentTarget.classList.remove('show'); });

  // ---------- validation / submit ----------
  function setErr(f) { $(`[data-f="${f}"]`).classList.add('invalid'); }
  function clearErr(f) { const el = $(`[data-f="${f}"]`); if (el) el.classList.remove('invalid'); }
  function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove('show'), 3200); }

  function collect() {
    const g = n => (form[n] && form[n].value || '').trim();
    const p = byId(g('loanType'));
    return {
      member: g('member'), memberNo: g('memberNo'), fullName: g('fullName').replace(/\s+/g, ' '),
      phone: phoneDigits().replace(/^(\d{3})(\d{3})(\d+)$/, '$1-$2-$3'),
      province: $('#province').value.trim(), district: $('#district').value.trim(), subdistrict: $('#subdistrict').value.trim(),
      loanType: g('loanType'), loanTypeName: p ? p.name : '', amount: amountVal(),
      occupation: g('occupation') === 'อื่นๆ' ? (g('occOther') ? 'อื่นๆ: ' + g('occOther') : '') : g('occupation'), income: Number($('#income').value.replace(/\D/g, '')) || 0, branch: g('branch'), contactTime: g('contactTime'), lineId: g('lineId'), purpose: g('purpose'),
      consent: $('#consent').checked, source, refCode, website: g('website'), userAgent: navigator.userAgent.slice(0, 180)
    };
  }
  function validate(d) {
    const bad = [];
    if (!d.member) bad.push('member');
    if (d.fullName.length < 4 || !/\s/.test(d.fullName)) bad.push('fullName');
    if (!phoneOk()) bad.push('phone');
    if (!d.province || !d.district || !d.subdistrict) bad.push('address');
    if (!d.loanType) bad.push('loanType');
    if (d.amount < 1000) bad.push('amount');
    if (!d.occupation) bad.push('occupation');
    if (d.income < 1) bad.push('income');
    if (!d.consent) bad.push('consent');
    bad.forEach(setErr);
    return bad;
  }
  function makeRef() {
    const n = new Date(), y = String((n.getFullYear() + 543) % 100), m = String(n.getMonth() + 1).padStart(2, '0'), dd = String(n.getDate()).padStart(2, '0');
    const r = Array.from(crypto.getRandomValues(new Uint8Array(4)), b => 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[b % 31]).join('');
    return `IA${y}${m}${dd}-${r}`;
  }

  let lastResult = null, busy = false;
  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (busy) return;
    const d = collect();
    const bad = validate(d);
    if (bad.length) {
      const first = $(`[data-f="${bad[0]}"]`); first.scrollIntoView({ behavior: 'smooth', block: 'center' });
      toast('กรุณากรอกข้อมูลที่จำเป็นให้ครบ'); return;
    }
    const last = Number(store.get('lastSubmit') || 0);
    if (Date.now() - last < 60000 && store.get('lastPhone') === d.phone) { toast('ท่านเพิ่งส่งข้อมูลไปแล้ว เจ้าหน้าที่จะติดต่อกลับโดยเร็วครับ'); return; }

    busy = true; $('#submitBtn').disabled = true; $('#loading').classList.add('show');
    d.ref = makeRef(); d.submittedAt = new Date().toISOString();
    try {
      const slip = await window.SLIP.makeSlip(d);
      let res;
      if (isDemo) { await new Promise(r => setTimeout(r, 900)); res = { ok: true, ref: d.ref }; }
      else {
        const r = await fetch(CFG.API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: 'submit', data: d, slip }) });
        res = await r.json();
      }
      if (!res.ok) throw new Error(res.error || 'ส่งข้อมูลไม่สำเร็จ');
      d.ref = res.ref || d.ref;
      store.set('lastSubmit', String(Date.now())); store.set('lastPhone', d.phone);
      lastResult = { d, slip: d.ref === res.ref ? slip : await window.SLIP.makeSlip(d) };
      showThanks();
    } catch (err) {
      console.error(err);
      toast('ขออภัย ส่งข้อมูลไม่สำเร็จ กรุณาลองใหม่ หรือโทร ' + CFG.HOTLINE);
    } finally {
      busy = false; $('#submitBtn').disabled = false; $('#loading').classList.remove('show');
    }
  });

  function showThanks() {
    const { d, slip } = lastResult;
    $('#thanksName').textContent = 'คุณ' + d.fullName;
    $('#thanksRef').textContent = 'เลขที่อ้างอิง ' + d.ref;
    $('#slipImg').src = slip;
    $('#docsLink').href = '#/p/' + d.loanType;
    form.reset(); $('#occOther').hidden = true; $('#memberNoWrap').hidden = true; $('#nonMemberNote').hidden = true;
    if (ADDR && CFG.DEFAULT_PROVINCE) { pv.value = CFG.DEFAULT_PROVINCE; onProv(); }
    onLoanChange();
    location.hash = '#/thanks';
  }
  $('#saveSlip').addEventListener('click', async () => {
    if (!lastResult) return;
    const { d, slip } = lastResult, name = `สลิปสินเชื่อ-${d.ref}.jpg`;
    try {
      const blob = await (await fetch(slip)).blob();
      const file = new File([blob], name, { type: 'image/jpeg' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: 'สลิปแจ้งความประสงค์ขอสินเชื่อ' }); return; }
    } catch (e) { if (e && e.name === 'AbortError') return; }
    const a = document.createElement('a'); a.href = slip; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    toast('บันทึกสลิปแล้ว (ถ้าไม่ขึ้น ให้กดค้างที่รูปแล้วเลือก “บันทึกรูปภาพ”)');
  });

  route();
})();
