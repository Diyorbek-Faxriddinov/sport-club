const express = require('express'), mysql = require('mysql2/promise'), bcrypt = require('bcryptjs'), jwt = require('jsonwebtoken'), path = require('path');
const SECRET = process.env.JWT_SECRET || 'dev-secret-change-me';
const db = mysql.createPool({ host: process.env.DB_HOST || 'localhost', user: process.env.DB_USER || 'root', password: process.env.DB_PASS || '', database: process.env.DB_NAME || 'sportklub', dateStrings: true });
const app = express(); app.use(express.json()); app.use(express.static(path.join(__dirname, 'public')));
const A = f => (q, s) => f(q, s).catch(x => { console.error(x); s.status(500).json({ error: 'Server xatosi' }) });
const bad = (s, m, c = 400) => s.status(c).json({ error: m });
const audit = (u, a, e, id) => db.query('INSERT INTO audit(user_id,action,entity,entity_id) VALUES(?,?,?,?)', [u, a, e, id]);
const auth = (...roles) => (q, s, n) => {
    try { q.user = jwt.verify((q.headers.authorization || '').slice(7), SECRET) } catch { return bad(s, 'Kirish talab etiladi', 401) }
    if (roles.length && !roles.includes(q.user.role)) return bad(s, "Bu amal uchun ruxsat yo'q", 403); n()
};
const ST = "CASE WHEN CURDATE()<start_date THEN 'Boshlanmagan' WHEN CURDATE()>end_date THEN 'Tugagan' ELSE 'Faol' END";

const fails = {};
app.post('/api/login', A(async (q, s) => {
    const { username = '', password = '' } = q.body, f = fails[username];
    if (f && f.n >= 5 && Date.now() < f.until) return bad(s, 'Hisob 15 daqiqaga bloklandi', 429);
    const [[u]] = await db.query('SELECT * FROM users WHERE username=?', [username]);
    if (!u || !await bcrypt.compare(password, u.password_hash)) { const x = fails[username] = f && Date.now() < f.until ? f : { n: 0 }; x.n++; x.until = Date.now() + 9e5; return bad(s, "Login yoki parol noto'g'ri", 401) }
    delete fails[username];
    s.json({ token: jwt.sign({ id: u.id, role: u.role, name: u.full_name, client_id: u.client_id }, SECRET, { expiresIn: '8h' }), role: u.role, name: u.full_name })
}));

app.post('/api/users', auth('admin'), A(async (q, s) => {
    const { username, password, full_name, role, client_id } = q.body;
    if (!username || !password || password.length < 6 || !full_name || !['admin', 'coach', 'owner', 'accountant', 'client'].includes(role)) return bad(s, "Ma'lumotlar to'liq emas (parol kamida 6 belgi)");
    const [r] = await db.query('INSERT INTO users(username,password_hash,full_name,role,client_id) VALUES(?,?,?,?,?)', [username, bcrypt.hashSync(password, 10), full_name, role, client_id || null]);
    await audit(q.user.id, 'create', 'user', r.insertId); s.json({ id: r.insertId })
}));
app.get('/api/coaches', auth('admin'), A(async (q, s) => { const [r] = await db.query("SELECT id,full_name FROM users WHERE role='coach'"); s.json(r) }));

app.get('/api/clients', auth('admin', 'owner'), A(async (q, s) => {
    const l = `%${q.query.q || ''}%`;
    const [r] = await db.query('SELECT * FROM clients WHERE full_name LIKE ? OR phone LIKE ? ORDER BY full_name LIMIT 200', [l, l]); s.json(r)
}));
app.post('/api/clients', auth('admin'), A(async (q, s) => {
    const { full_name, phone, group_name } = q.body;
    if (!full_name?.trim() || !phone?.trim()) return bad(s, 'Ism va telefon majburiy');
    const [r] = await db.query('INSERT INTO clients(full_name,phone,group_name) VALUES(?,?,?)', [full_name.trim(), phone.trim(), group_name?.trim() || null]);
    await audit(q.user.id, 'create', 'client', r.insertId); s.json({ id: r.insertId })
}));
app.put('/api/clients/:id', auth('admin'), A(async (q, s) => {
    const { full_name, phone, group_name } = q.body;
    if (!full_name?.trim() || !phone?.trim()) return bad(s, 'Ism va telefon majburiy');
    await db.query('UPDATE clients SET full_name=?,phone=?,group_name=? WHERE id=?', [full_name.trim(), phone.trim(), group_name?.trim() || null, q.params.id]);
    await audit(q.user.id, 'update', 'client', q.params.id); s.json({ ok: true })
}));

app.get('/api/clients/:id/history', auth('admin', 'accountant'), A(async (q, s) => {
    const [m] = await db.query(`SELECT *,${ST} AS status FROM memberships WHERE client_id=? ORDER BY start_date DESC`, [q.params.id]);
    const [p] = await db.query('SELECT * FROM payments WHERE client_id=? ORDER BY paid_on DESC', [q.params.id]); s.json({ memberships: m, payments: p })
}));
app.post('/api/clients/:id/memberships', auth('admin'), A(async (q, s) => {
    const { type, start_date, end_date } = q.body;
    if (!type || !start_date || !end_date) return bad(s, 'Tur va sanalar majburiy');
    if (start_date > end_date) return bad(s, "Boshlanish sanasi tugash sanasidan keyin bo'lishi mumkin emas");
    const [r] = await db.query('INSERT INTO memberships(client_id,type,start_date,end_date) VALUES(?,?,?,?)', [q.params.id, type, start_date, end_date]);
    await audit(q.user.id, 'create', 'membership', r.insertId); s.json({ id: r.insertId })
}));

app.post('/api/payments', auth('admin'), A(async (q, s) => {
    const { client_id, membership_id, paid_on, amount, status = 'paid' } = q.body;
    if (!client_id || !paid_on || !(+amount > 0) || !['paid', 'pending'].includes(status)) return bad(s, "To'lov ma'lumotlari noto'g'ri");
    const [r] = await db.query('INSERT INTO payments(client_id,membership_id,paid_on,amount,status) VALUES(?,?,?,?,?)', [client_id, membership_id || null, paid_on, amount, status]);
    await audit(q.user.id, 'create', 'payment', r.insertId); s.json({ id: r.insertId })
}));
app.get('/api/payments', auth('admin', 'accountant'), A(async (q, s) => {
    const { from = '1900-01-01', to = '2999-12-31' } = q.query;
    const [r] = await db.query('SELECT p.*,c.full_name FROM payments p JOIN clients c ON c.id=p.client_id WHERE paid_on BETWEEN ? AND ? ORDER BY paid_on DESC', [from, to]); s.json(r)
}));

app.get('/api/classes', auth(), A(async (q, s) => {
    const { from, to } = q.query; let w = '1=1'; const p = [];
    if (q.user.role === 'coach') { w += ' AND c.coach_id=?'; p.push(q.user.id) }
    if (from) { w += ' AND class_date>=?'; p.push(from) } if (to) { w += ' AND class_date<=?'; p.push(to) }
    const [r] = await db.query(`SELECT c.*,u.full_name coach FROM classes c JOIN users u ON u.id=c.coach_id WHERE ${w} ORDER BY class_date,start_time`, p); s.json(r)
}));
app.post('/api/classes', auth('admin'), A(async (q, s) => {
    const { title, class_date, start_time, end_time, group_name, coach_id, force } = q.body;
    if (!title || !class_date || !start_time || !end_time || !coach_id) return bad(s, 'Barcha maydonlar majburiy');
    if (end_time <= start_time) return bad(s, "Tugash vaqti boshlanishdan keyin bo'lishi kerak");
    const [c] = await db.query('SELECT title FROM classes WHERE coach_id=? AND class_date=? AND start_time<? AND end_time>?', [coach_id, class_date, end_time, start_time]);
    if (c.length && !force) return s.status(409).json({ error: `Murabbiyda vaqt to'qnashuvi: ${c[0].title}`, conflict: true });
    const [r] = await db.query('INSERT INTO classes(title,class_date,start_time,end_time,group_name,coach_id) VALUES(?,?,?,?,?,?)', [title, class_date, start_time, end_time, group_name || null, coach_id]);
    await audit(q.user.id, 'create', 'class', r.insertId); s.json({ id: r.insertId })
}));

const own = async (q, id) => { const [[c]] = await db.query('SELECT * FROM classes WHERE id=?', [id]); return c && (q.user.role === 'admin' || c.coach_id === q.user.id) ? c : null };
app.get('/api/classes/:id/roster', auth('coach', 'admin'), A(async (q, s) => {
    const c = await own(q, q.params.id); if (!c) return bad(s, "Bu mashg'ulot sizga biriktirilmagan", 403);
    const [r] = await db.query('SELECT cl.id,cl.full_name,a.status FROM clients cl LEFT JOIN attendance a ON a.client_id=cl.id AND a.class_id=? WHERE cl.group_name=? ORDER BY cl.full_name', [c.id, c.group_name]); s.json(r)
}));
app.post('/api/classes/:id/attendance', auth('coach', 'admin'), A(async (q, s) => {
    const c = await own(q, q.params.id); if (!c) return bad(s, "Bu mashg'ulot sizga biriktirilmagan", 403);
    const [ids] = await db.query('SELECT id FROM clients WHERE group_name=?', [c.group_name]), ok = new Set(ids.map(x => x.id));
    for (const r of q.body.records || []) {
        if (!['present', 'absent', 'late'].includes(r.status) || !ok.has(+r.client_id)) continue;
        await db.query('INSERT INTO attendance(class_id,client_id,status,marked_by) VALUES(?,?,?,?) ON DUPLICATE KEY UPDATE status=VALUES(status),marked_by=VALUES(marked_by)', [c.id, r.client_id, r.status, q.user.id])
    }
    await audit(q.user.id, 'attendance', 'class', c.id); s.json({ ok: true })
}));

app.get('/api/reports/memberships', auth('owner', 'admin'), A(async (q, s) => {
    const [r] = await db.query(`SELECT ${ST} AS status,COUNT(*) n FROM memberships GROUP BY status`); s.json(r)
}));
app.get('/api/reports/attendance', auth('owner', 'admin'), A(async (q, s) => {
    const { from = '1900-01-01', to = '2999-12-31' } = q.query;
    const [r] = await db.query('SELECT c.class_date,c.title,cl.full_name,a.status FROM attendance a JOIN classes c ON c.id=a.class_id JOIN clients cl ON cl.id=a.client_id WHERE c.class_date BETWEEN ? AND ? ORDER BY c.class_date DESC,c.title,cl.full_name', [from, to]); s.json(r)
}));
app.get('/api/me/membership', auth('client'), A(async (q, s) => {
    const [r] = await db.query(`SELECT type,start_date,end_date,${ST} AS status FROM memberships WHERE client_id=? ORDER BY end_date DESC`, [q.user.client_id]); s.json(r)
}));

async function seed() {
    const [[{ n }]] = await db.query('SELECT COUNT(*) n FROM users'); if (n) return;
    const h = p => bcrypt.hashSync(p, 10);
    const [c] = await db.query("INSERT INTO clients(full_name,phone,group_name) VALUES('Faxriddinov Diyorbek','+998901112233','Fitnes-A'),('Nurbek Nuritdinov','+998909998877','Fitnes-A')");
    await db.query('INSERT INTO users(username,password_hash,full_name,role,client_id) VALUES ?', [[['admin', h('admin123'), 'Administrator', 'admin', null], ['murabbiy', h('murabbiy123'), 'Murabbiy Azizbek', 'coach', null], ['egasi', h('egasi123'), 'Klub egasi', 'owner', null], ['buxgalter', h('buxgalter123'), 'Buxgalter', 'accountant', null], ['mijoz', h('mijoz123'), 'Aziz Karimov', 'client', c.insertId]]]);
    await db.query('INSERT INTO memberships(client_id,type,start_date,end_date) VALUES(?,?,CURDATE(),DATE_ADD(CURDATE(),INTERVAL 30 DAY)),(?,?,DATE_SUB(CURDATE(),INTERVAL 60 DAY),DATE_SUB(CURDATE(),INTERVAL 30 DAY))', [c.insertId, 'Oylik', c.insertId + 1, 'Oylik']);
    const [[co]] = await db.query("SELECT id FROM users WHERE username='murabbiy'");
    await db.query("INSERT INTO classes(title,class_date,start_time,end_time,group_name,coach_id) VALUES('Kechki fitnes',CURDATE(),'18:00','19:00','Fitnes-A',?)", [co.id]);
    console.log('Demo ma\'lumotlar yaratildi (admin/admin123 va boshqalar)')
}
seed().then(() => app.listen(process.env.PORT || 3000, () => console.log('http://localhost:' + (process.env.PORT || 3000)))).catch(x => { console.error('Bazaga ulanib bo\'lmadi:', x.message); process.exit(1) });
