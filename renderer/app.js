'use strict';
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const ORDER = [1, 2, 3, 4, 5, 6, 0];
const ENR = { 'CIT A': 50, 'CIT B': 53, 'CIT C': 56, 'DCC': 50, 'EOAI Male': 50, 'EOAI Female': 37 };
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Math.random().toString(36).slice(2, 10);
const iso = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const pd = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const mins = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
function t12(t) { if (!t) return '-'; let [h, m] = t.split(':').map(Number); const a = h >= 12 ? 'PM' : 'AM'; h = h % 12 || 12; return h + ':' + String(m).padStart(2, '0') + ' ' + a; }
const fmtDur = (m) => Math.floor(m / 60) + ' h ' + (m % 60) + ' m';
const sha = async (p, salt) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(salt + p)))].map((x) => x.toString(16).padStart(2, '0')).join('');
async function mkUser(name, username, pin, role) { const salt = uid(); return { id: uid(), name, username: username.trim().toLowerCase(), salt, pin: await sha(pin, salt), role }; }
const toast = (m) => { const t = $('toast'); t.textContent = m; t.classList.add('s'); setTimeout(() => t.classList.remove('s'), 2200); };
const fixLogos = () => document.querySelectorAll('img[data-logo]').forEach((i) => { i.onerror = () => { i.style.display = 'none'; }; });
const sure = (b, txt) => { if (b.dataset.ok) return true; b.dataset.ok = 1; b.textContent = txt || 'Confirm?'; return false; };

let D, me = null, tab = 'tt', atDate = iso(new Date()), rType = 'week', rDate = iso(new Date()), rFilter = 'verified', vFilter = 'pending', editId = null;
let APPV = '';
const save = () => window.api.save(D);
const tname = (s) => (D.users.find((u) => u.id === s.teacherId) || {}).name || s.teacher || 'Not assigned';

function seedSlots() {
  const s = []; let n = 1;
  const add = (day, start, end, course, teacher, active = true) => s.push({ id: 's' + n++, day, start, end, course, teacher, active, total: ENR[course] });
  add(0, '09:00', '11:00', 'EOAI Female', 'Prof Hammad Sherazi');
  add(0, '11:10', '13:10', 'EOAI Male', 'Prof Hammad Sherazi');
  [2, 3].forEach((d) => { add(d, '13:30', '15:30', 'CIT A', 'Usama Ali'); add(d, '15:40', '17:40', 'CIT C', 'Shams Ul Akbar'); });
  [4, 5].forEach((d) => { add(d, '13:30', '15:30', 'DCC', 'TBA', false); add(d, '15:40', '17:40', 'CIT B', 'Essa Khan'); });
  add(6, '13:30', '15:30', 'EOAI Female', 'Prof Hammad Sherazi');
  add(6, '15:40', '17:40', 'EOAI Male', 'Prof Hammad Sherazi');
  return s;
}
async function firstRun(name, u, p) {
  const slots = seedSlots(), users = [await mkUser(name, u, p, 'admin')];
  for (const [n, un] of [['Usama Ali', 'usama'], ['Shams Ul Akbar', 'shams'], ['Essa Khan', 'essa'], ['Prof Hammad Sherazi', 'hammad']]) {
    const t = await mkUser(n, un, '1234', 'teacher'); users.push(t);
    slots.forEach((s) => { if (s.teacher === n) s.teacherId = t.id; });
  }
  D = { users, slots, recs: {}, n: 100 }; await save();
}

function loginView(first) {
  $('app').innerHTML = `<div class="lock"><div class="card login"><img class="biglogo" data-logo src="../assets/logo.png" alt="">
  <h2>${first ? 'First-time setup: create the Administrator' : 'Log in'}</h2>
  ${first ? '<label>Full name<input id="l_name"></label>' : ''}<label>Username<input id="l_user" autocomplete="off"></label>
  <label>PIN<input id="l_pin" type="password" inputmode="numeric"></label><p class="err" id="l_err"></p>
  <button class="b" id="l_go" style="width:100%">${first ? 'Create and continue' : 'Log in'}</button></div></div>`;
  fixLogos();
  const go = async () => {
    const u = $('l_user').value.trim().toLowerCase(), p = $('l_pin').value;
    if (first) {
      const n = $('l_name').value.trim();
      if (!n || !u || p.length < 4) { $('l_err').textContent = 'Enter name, username and a PIN of at least 4 digits'; return; }
      await firstRun(n, u, p); me = D.users[0];
    } else {
      const x = D.users.find((z) => z.username === u);
      if (!x || (await sha(p, x.salt)) !== x.pin) { $('l_err').textContent = 'Wrong username or PIN'; return; }
      me = x;
    }
    tab = me.role === 'admin' ? 'vf' : 'at'; render();
  };
  $('l_go').onclick = go;
  $('app').onkeydown = (e) => { if ($('l_go') && e.key === 'Enter' && e.target.tagName === 'INPUT') go(); };
}

function render() {
  const adm = me.role === 'admin', pend = Object.values(D.recs).filter((r) => r.status === 'pending').length;
  const tabs = adm ? [['vf', 'Verify'], ['at', 'Attendance'], ['tt', 'Timetable'], ['rp', 'Reports'], ['us', 'Teachers'], ['ac', 'Account'], ['ab', 'About']]
    : [['at', 'Attendance'], ['my', 'My records'], ['tt', 'Timetable'], ['ac', 'Account'], ['ab', 'About']];
  $('app').innerHTML = `<header><img class="logo" data-logo src="../assets/logo.png" alt=""><div><h1>Bano Qabil – Teacher Attendance</h1><p>BQ Campus Battagram</p></div>
  <div class="who">${esc(me.name)} <span class="tag ok">${adm ? 'Administrator' : 'Teacher'}</span><button class="b o" data-a="logout">Log out</button></div></header>
  <nav>${tabs.map(([k, l]) => `<button data-a="tab" data-v="${k}" class="${k === tab ? 'on' : ''}">${l}${k === 'vf' && pend ? ' (' + pend + ')' : ''}</button>`).join('')}</nav>
  <main>${({ vf: vVf, at: vAt, tt: vTt, rp: vRp, us: vUs, ac: vAc, my: vMy, ab: vAb })[tab]()}</main>`;
  fixLogos();
}

const late = (r) => { if (r.att !== 'present') return ''; const m = mins(r.in) - mins(r.start); return m > 5 ? m + ' min late' : 'On time'; };
const dur = (r) => (r.att === 'present' ? Math.max(0, mins(r.out) - mins(r.in)) : 0);
const stTag = (r) => `<span class="tag ${r.status === 'verified' ? 'ok' : r.status === 'rejected' ? 'bad' : 'wait'}">${r.status === 'verified' ? 'Verified' : r.status === 'rejected' ? 'Rejected' : 'Pending'}</span>${r.remark ? `<div class="sub">${esc(r.remark)}</div>` : ''}`;
const sorted = (a, desc) => a.sort((x, y) => (desc ? -1 : 1) * (x.date.localeCompare(y.date) || mins(x.start) - mins(y.start)));

function recTable(recs, mode) {
  return `<div class="tw"><table><tr><th>Date</th><th>Scheduled</th><th>Course</th><th>Teacher</th><th>In</th><th>Out</th><th>Students</th><th>Note</th><th>Status</th>${mode === 'vf' ? '<th class="noprint">Action</th>' : ''}</tr>
  ${recs.map((r) => `<tr><td>${r.date}<div class="sub">${DAYS[r.day]}</div></td><td>${t12(r.start)}-${t12(r.end)}</td><td>${esc(r.course)}</td><td>${esc(r.teacher)}</td>
  ${r.att === 'present' ? `<td>${t12(r.in)}<div class="sub">${late(r)}</div></td><td>${t12(r.out)}</td><td>${r.students}${r.total ? ' / ' + r.total + ` <span class="sub">(${Math.round(r.students / r.total * 100)}%)</span>` : ''}</td>` : '<td colspan="3"><span class="tag bad">Teacher absent</span></td>'}
  <td>${esc(r.note)}</td><td>${stTag(r)}</td>${mode === 'vf' ? `<td class="noprint"><input class="rm" placeholder="Remark" style="margin-bottom:4px"><button class="b" data-a="approve" data-k="${esc(r.date + '|' + r.slot)}">Approve</button> <button class="b d" data-a="reject" data-k="${esc(r.date + '|' + r.slot)}">Reject</button> <button class="b o" data-a="delrec" data-k="${esc(r.date + '|' + r.slot)}">Delete</button></td>` : ''}</tr>`).join('') || '<tr><td colspan="10">No records.</td></tr>'}</table></div>`;
}

function vVf() {
  const recs = sorted(Object.values(D.recs).filter((r) => vFilter === 'all' || r.status === vFilter), true);
  return `<div class="card"><div class="row"><label>Show<select data-c="vFilter">${[['pending', 'Waiting for verification'], ['rejected', 'Rejected'], ['verified', 'Verified'], ['all', 'All']].map(([k, l]) => `<option value="${k}" ${k === vFilter ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
  <div class="sub" style="flex:3">Check each entry the teachers submit, then approve it or reject it with a remark. Only verified entries count in reports.</div></div></div><div class="card">${recTable(recs, 'vf')}</div>`;
}
function vMy() { return `<div class="card"><h2>My attendance records</h2>${recTable(sorted(Object.values(D.recs).filter((r) => r.teacherId === me.id), true), 'my')}<p class="sub">Rejected entries can be corrected and submitted again from the Attendance tab.</p></div>`; }

function vAt() {
  const d = pd(atDate), adm = me.role === 'admin';
  let slots = D.slots.filter((s) => s.active && s.day === d.getDay());
  if (!adm) slots = slots.filter((s) => s.teacherId === me.id);
  slots.sort((a, b) => mins(a.start) - mins(b.start));
  return `<div class="card"><div class="row"><label>Date<input type="date" value="${atDate}" data-c="atDate"></label><div style="flex:2"><b>${DAYS[d.getDay()]}</b><div class="sub">${slots.length} classes ${adm ? 'scheduled' : 'assigned to you'}</div></div></div></div>` +
    (slots.map((s) => {
      const r = D.recs[atDate + '|' + s.id] || {}, lock = !adm && r.status === 'verified', dis = lock ? 'disabled' : '';
      return `<div class="card" data-id="${s.id}"><h2>${esc(s.course)} – ${esc(tname(s))}</h2>
      <div class="sub" style="margin-bottom:8px">Scheduled: ${t12(s.start)} - ${t12(s.end)} ${r.status ? stTag(r) : ''}</div>
      <div class="row"><label>Status<select class="st" ${dis}><option value="present" ${r.att !== 'absent' ? 'selected' : ''}>Teacher present</option><option value="absent" ${r.att === 'absent' ? 'selected' : ''}>Teacher absent</option></select></label>
      <label>Arrival<input type="time" class="in" value="${r.in || s.start}" ${dis}></label><label>Departure<input type="time" class="out" value="${r.out || s.end}" ${dis}></label>
      <label>Students present<input type="number" min="0" class="stu" value="${r.students ?? ''}" ${dis}></label><label>Enrolled<input type="number" min="0" class="tot" value="${r.total ?? s.total ?? ''}" ${dis}></label></div>
      <label style="margin-top:8px">Note<input class="note" value="${esc(r.note || '')}" ${dis}></label>
      ${lock ? '<p class="sub">Verified by the administrator. Locked.</p>' : `<div class="row" style="margin-top:10px"><button class="b" data-a="saveAt">${adm ? 'Save (verified)' : 'Submit for verification'}</button></div>`}</div>`;
    }).join('') || '<div class="card">No classes for you on this day.</div>');
}

function vTt() {
  const adm = me.role === 'admin';
  const e = D.slots.find((x) => x.id === editId) || { day: 1, start: '09:00', end: '11:00', course: '', teacherId: '', active: true, total: '' };
  const rows = [...D.slots].sort((a, b) => ORDER.indexOf(a.day) - ORDER.indexOf(b.day) || mins(a.start) - mins(b.start));
  return (adm ? `<div class="card"><h2>${editId ? 'Edit class' : 'Add a class'}</h2><div class="row">
  <label>Day<select id="f_day">${ORDER.map((d) => `<option value="${d}" ${d === e.day ? 'selected' : ''}>${DAYS[d]}</option>`).join('')}</select></label>
  <label>Start<input type="time" id="f_start" value="${e.start}"></label><label>End<input type="time" id="f_end" value="${e.end}"></label>
  <label>Course / batch<input id="f_course" value="${esc(e.course)}"></label>
  <label>Teacher<select id="f_teacher"><option value="">Not assigned</option>${D.users.filter((u) => u.role === 'teacher').map((u) => `<option value="${u.id}" ${u.id === e.teacherId ? 'selected' : ''}>${esc(u.name)}</option>`).join('')}</select></label>
  <label>Enrolled<input type="number" min="0" id="f_total" value="${e.total ?? ''}"></label>
  <label style="flex:0 0 auto;flex-direction:row;align-items:center;gap:6px"><input type="checkbox" id="f_active" style="width:auto" ${e.active ? 'checked' : ''}>Active</label></div>
  <div class="row" style="margin-top:10px"><button class="b" data-a="saveSlot">${editId ? 'Save changes' : 'Add class'}</button>${editId ? '<button class="b o" data-a="cancelSlot">Cancel</button>' : ''}</div></div>` : '') +
    `<div class="card"><h2>Weekly timetable</h2><div class="tw"><table><tr><th>Day</th><th>Time</th><th>Course</th><th>Teacher</th><th>Enrolled</th><th>Status</th>${adm ? '<th class="noprint"></th>' : ''}</tr>
  ${rows.map((s) => `<tr><td>${DAYS[s.day]}</td><td>${t12(s.start)} - ${t12(s.end)}</td><td>${esc(s.course)}</td><td>${esc(tname(s))}</td><td>${s.total ?? '-'}</td><td><span class="tag ${s.active ? 'ok' : 'bad'}">${s.active ? 'Active' : 'Off'}</span></td>${adm ? `<td class="noprint" style="white-space:nowrap"><button class="b o" data-a="editSlot" data-id="${s.id}">Edit</button> <button class="b d" data-a="delSlot" data-id="${s.id}">Delete</button></td>` : ''}</tr>`).join('')}</table></div>
  <p class="sub">A class that is Off (like DCC) does not appear in Attendance.</p></div>`;
}

function range() {
  const d = pd(rDate);
  if (rType === 'month') return [new Date(d.getFullYear(), d.getMonth(), 1), new Date(d.getFullYear(), d.getMonth() + 1, 0)];
  const off = (d.getDay() + 6) % 7, a = new Date(d.getFullYear(), d.getMonth(), d.getDate() - off);
  return [a, new Date(a.getFullYear(), a.getMonth(), a.getDate() + 6)];
}
function repRecs() { const [a, b] = range(), A = iso(a), B = iso(b); return sorted(Object.values(D.recs).filter((r) => r.date >= A && r.date <= B && (rFilter === 'all' || r.status === 'verified'))); }
function vRp() {
  const [a, b] = range(), recs = repRecs(), pres = recs.filter((r) => r.att === 'present'), abs = recs.length - pres.length;
  const stu = pres.reduce((s, r) => s + r.students, 0), tm = pres.reduce((s, r) => s + dur(r), 0), en = pres.reduce((s, r) => s + (r.total || 0), 0);
  const by = {};
  recs.forEach((r) => { const o = (by[r.teacher] = by[r.teacher] || { c: 0, a: 0, s: 0, m: 0, l: 0 }); if (r.att === 'present') { o.c++; o.s += r.students; o.m += dur(r); if (mins(r.in) - mins(r.start) > 5) o.l++; } else o.a++; });
  return `<div class="card noprint"><div class="row"><label>Report<select data-c="rType"><option value="week" ${rType === 'week' ? 'selected' : ''}>Weekly</option><option value="month" ${rType === 'month' ? 'selected' : ''}>Monthly</option></select></label>
  <label>Any date in the ${rType}<input type="date" value="${rDate}" data-c="rDate"></label>
  <label>Include<select data-c="rFilter"><option value="verified" ${rFilter === 'verified' ? 'selected' : ''}>Verified only</option><option value="all" ${rFilter === 'all' ? 'selected' : ''}>All entries</option></select></label>
  <button class="b" data-a="csv">Export CSV</button><button class="b o" data-a="print">Print / PDF</button></div></div>
  <div class="card"><h2>Bano Qabil – ${rType === 'week' ? 'Weekly' : 'Monthly'} Report (BQ Campus Battagram)</h2><div class="sub">${a.toLocaleDateString('en-GB')} to ${b.toLocaleDateString('en-GB')} · ${rFilter === 'verified' ? 'Verified entries only' : 'All entries'}</div></div>
  <div class="stats"><div><b>${pres.length}</b>Classes held</div><div><b>${abs}</b>Teacher absent</div><div><b>${stu}</b>Total attendance</div><div><b>${pres.length ? (stu / pres.length).toFixed(1) : 0}</b>Avg students</div><div><b>${en ? Math.round(stu / en * 100) + '%' : '-'}</b>Attendance rate</div><div><b style="font-size:1.1rem">${fmtDur(tm)}</b>Teaching time</div></div>
  <div class="card"><h2>By teacher</h2><div class="tw"><table><tr><th>Teacher</th><th>Classes</th><th>Absent</th><th>Late</th><th>Total time</th><th>Avg students</th></tr>
  ${Object.entries(by).map(([k, o]) => `<tr><td>${esc(k)}</td><td>${o.c}</td><td>${o.a}</td><td>${o.l}</td><td>${fmtDur(o.m)}</td><td>${o.c ? (o.s / o.c).toFixed(1) : 0}</td></tr>`).join('') || '<tr><td colspan="6">No records in this period.</td></tr>'}</table></div></div>
  <div class="card"><h2>Full details</h2>${recTable(recs, 'rp')}</div>
  <div class="card noprint"><h2>Backup</h2><p class="sub">Save a backup file of all data, or restore from one (this replaces all current data).</p><div class="row"><button class="b" data-a="bkexp">Export backup</button><button class="b o" data-a="bkimp">Import backup</button></div></div>`;
}

function vUs() {
  const ts = D.users.filter((u) => u.role === 'teacher');
  return `<div class="card"><h2>Add a teacher login</h2><div class="row"><label>Full name<input id="u_name"></label><label>Username<input id="u_user"></label><label>PIN<input id="u_pin" value="1234"></label><button class="b" data-a="addUser">Add teacher</button></div>
  <p class="sub">Give each teacher their username and PIN. They can change the PIN in the Account tab. After adding, assign classes in the Timetable tab.</p></div>
  <div class="card"><h2>Teachers</h2><div class="tw"><table><tr><th>Name</th><th>Username</th><th>Classes</th><th></th></tr>
  ${ts.map((u) => `<tr><td>${esc(u.name)}</td><td>${esc(u.username)}</td><td>${D.slots.filter((s) => s.teacherId === u.id).length}</td><td style="white-space:nowrap"><button class="b o" data-a="resetPin" data-id="${u.id}">Reset PIN to 1234</button> <button class="b d" data-a="delUser" data-id="${u.id}">Delete</button></td></tr>`).join('') || '<tr><td colspan="4">No teachers yet.</td></tr>'}</table></div></div>`;
}
const vAc = () => `<div class="card" style="max-width:420px"><h2>Change my PIN</h2><label>Current PIN<input type="password" id="p_old"></label><label style="margin-top:8px">New PIN (4+ digits)<input type="password" id="p_new"></label><label style="margin:8px 0">Repeat new PIN<input type="password" id="p_new2"></label><button class="b" data-a="chPin">Change PIN</button></div>`;

const vAb = () => `<div class="card" style="max-width:860px"><div style="display:flex;gap:16px;align-items:center;margin-bottom:12px"><img class="biglogo" data-logo src="../assets/logo.png" alt="" style="margin:0;height:90px"><div><h2 style="font-size:1.3rem;margin:0">About Bano Qabil Attendance</h2><div class="sub">Version ${esc(APPV || '1.0')} • Windows Desktop Application</div></div></div>
<p>Bano Qabil Attendance is a Windows desktop application developed for Bano Qabil Battagram to simplify teacher attendance management, verification and reporting.</p>
<p>The application enables instructors to record their attendance for scheduled classes, while the campus coordinator can review submissions, verify records and generate weekly and monthly reports. It supports administrative accountability, accurate record-keeping and efficient campus management.</p>
<h2>Key Features</h2><ul><li>Individual teacher accounts with PIN-based login</li><li>Class-wise attendance recording</li><li>Administrative review and verification</li><li>Weekly and monthly printable reports</li><li>Teacher account management</li><li>Local data storage and backup</li></ul>
<h2>Developer Information</h2><div style="display:flex;gap:14px;align-items:center"><img class="logo2" data-logo src="../assets/algorix-logo.png" alt=""><div>Designed &amp; Developed by<br><b>Syed Shah Afzal Sherazi</b><br>Director, Bano Qabil Battagram<br>Algorix Lab | Technology &amp; Innovation</div></div></div>`;

const A = {
  logout() { me = null; loginView(false); },
  tab(b) { tab = b.dataset.v; editId = null; render(); },
  atDate(b) { if (b.value) { atDate = b.value; render(); } },
  vFilter(b) { vFilter = b.value; render(); },
  rType(b) { rType = b.value; render(); },
  rDate(b) { if (b.value) { rDate = b.value; render(); } },
  rFilter(b) { rFilter = b.value; render(); },
  saveAt(b) {
    const c = b.closest('.card'), s = D.slots.find((x) => x.id === c.dataset.id), adm = me.role === 'admin';
    if (!adm && atDate > iso(new Date())) { toast('You cannot mark attendance for a future date'); return; }
    const q = (k) => c.querySelector(k).value, att = q('.st'), stu = q('.stu'), tin = q('.in'), tout = q('.out'), tot = q('.tot');
    if (att === 'present') {
      if (stu === '') { toast('Enter the number of students present'); return; }
      if (!tin || !tout || mins(tout) <= mins(tin)) { toast('Check arrival and departure times'); return; }
    }
    D.recs[atDate + '|' + s.id] = { date: atDate, slot: s.id, day: s.day, course: s.course, teacherId: s.teacherId || null, teacher: tname(s), start: s.start, end: s.end, att,
      in: att === 'present' ? tin : '', out: att === 'present' ? tout : '', students: att === 'present' ? +stu : 0, total: tot === '' ? null : +tot, note: q('.note').trim(),
      status: adm ? 'verified' : 'pending', by: me.name, verifiedBy: adm ? me.name : '', remark: '', at: new Date().toISOString() };
    save(); render(); toast(adm ? 'Saved' : 'Submitted for verification');
  },
  approve(b) { const r = D.recs[b.dataset.k]; r.status = 'verified'; r.verifiedBy = me.name; r.remark = b.closest('td').querySelector('.rm').value.trim(); save(); render(); toast('Approved'); },
  reject(b) { const r = D.recs[b.dataset.k]; r.status = 'rejected'; r.verifiedBy = me.name; r.remark = b.closest('td').querySelector('.rm').value.trim() || 'Please correct and resubmit'; save(); render(); toast('Rejected'); },
  delrec(b) { if (!sure(b)) return; delete D.recs[b.dataset.k]; save(); render(); },
  saveSlot() {
    const tid = $('f_teacher').value || null, t = D.users.find((u) => u.id === tid);
    const o = { day: +$('f_day').value, start: $('f_start').value, end: $('f_end').value, course: $('f_course').value.trim(), teacherId: tid, teacher: t ? t.name : 'TBA', active: $('f_active').checked, total: $('f_total').value === '' ? null : +$('f_total').value };
    if (!o.course || !o.start || !o.end || mins(o.end) <= mins(o.start)) { toast('Enter a course and a valid time'); return; }
    if (editId) Object.assign(D.slots.find((x) => x.id === editId), o); else D.slots.push({ id: 's' + D.n++, ...o });
    editId = null; save(); render(); toast('Saved');
  },
  editSlot(b) { editId = b.dataset.id; render(); scrollTo(0, 0); },
  cancelSlot() { editId = null; render(); },
  delSlot(b) { if (!sure(b)) return; D.slots = D.slots.filter((x) => x.id !== b.dataset.id); save(); render(); },
  async addUser() {
    const n = $('u_name').value.trim(), u = $('u_user').value.trim().toLowerCase(), p = $('u_pin').value;
    if (!n || !u || p.length < 4) { toast('Enter name, username and a PIN of 4+ digits'); return; }
    if (D.users.some((x) => x.username === u)) { toast('That username is already used'); return; }
    const t = await mkUser(n, u, p, 'teacher'); D.users.push(t);
    D.slots.forEach((s) => { if (!s.teacherId && s.teacher.toLowerCase() === n.toLowerCase()) s.teacherId = t.id; });
    save(); render(); toast('Teacher added');
  },
  async resetPin(b) { const u = D.users.find((x) => x.id === b.dataset.id); u.salt = uid(); u.pin = await sha('1234', u.salt); save(); toast('PIN reset to 1234'); },
  delUser(b) { if (!sure(b)) return; D.slots.forEach((s) => { if (s.teacherId === b.dataset.id) s.teacherId = null; }); D.users = D.users.filter((u) => u.id !== b.dataset.id); save(); render(); },
  async chPin() {
    const o = $('p_old').value, n = $('p_new').value;
    if ((await sha(o, me.salt)) !== me.pin) { toast('Current PIN is wrong'); return; }
    if (n.length < 4 || n !== $('p_new2').value) { toast('New PINs must match and be 4+ digits'); return; }
    me.salt = uid(); me.pin = await sha(n, me.salt); save(); render(); toast('PIN changed');
  },
  async csv() {
    const q = (v) => '"' + String(v ?? '').replace(/"/g, '""') + '"', rows = [['Date', 'Day', 'Scheduled', 'Course', 'Teacher', 'Teacher status', 'In', 'Out', 'Students', 'Enrolled', 'Entry status', 'Verified by', 'Remark', 'Note']];
    repRecs().forEach((r) => rows.push([r.date, DAYS[r.day], r.start + '-' + r.end, r.course, r.teacher, r.att, r.in, r.out, r.students, r.total ?? '', r.status, r.verifiedBy, r.remark, r.note]));
    if (await window.api.exportFile('bano-qabil-' + rType + '-report.csv', rows.map((r) => r.map(q).join(',')).join('\n'))) toast('CSV saved');
  },
  print() { window.print(); },
  async bkexp() { if (await window.api.exportFile('bano-qabil-backup.json', JSON.stringify(D))) toast('Backup saved'); },
  async bkimp() {
    const t = await window.api.importFile(); if (!t) return;
    try { const d = JSON.parse(t); if (!Array.isArray(d.users) || !Array.isArray(d.slots) || typeof d.recs !== 'object') throw 0; D = d; await save(); me = null; loginView(false); }
    catch (e) { toast('That is not a valid backup file'); }
  }
};
document.addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (b && A[b.dataset.a]) A[b.dataset.a](b, e); });
document.addEventListener('change', (e) => { const b = e.target.closest('[data-c]'); if (b && A[b.dataset.c]) A[b.dataset.c](b, e); });

(async () => { APPV = await window.api.version(); D = await window.api.load(); loginView(!D || !D.users || !D.users.length); })();
