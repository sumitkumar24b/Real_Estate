require('dotenv').config();
const express = require('express');
const mysql = require('mysql2/promise');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const path = require('path');

const app = express();
const { router: authRoutes, auth } = require('./routes/authRoutes');
const { chat: agentChat, refreshRag } = require('./controllers/agentController');

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '../frontend')));
app.use('/api', authRoutes);

// ─── HYBRID AI AGENT ─────────────────────────────────────────────────────────
app.post('/api/agent/chat', agentChat);
app.post('/api/agent/refresh-rag', refreshRag);

const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) {
  console.error("FATAL ERROR: JWT_SECRET is not defined in .env");
  process.exit(1);
}

const pool = require('./db/connection');



// Agent profile (public)
app.get('/api/agents/:id', async (req, res) => {
  try {
    const [[user]] = await pool.query(
      'SELECT user_id, name, email, phone FROM USER WHERE user_id=?', [req.params.id]);
    const [[agent]] = await pool.query(
      'SELECT commission_rate, joining_date FROM AGENT WHERE agent_id=?', [req.params.id]);
    if (!user || !agent) return res.status(404).json({ error: 'Agent not found' });
    const [listings] = await pool.query(
      'SELECT COUNT(*) AS total FROM LISTING WHERE agent_id=?', [req.params.id]);
    const [txns] = await pool.query(
      `SELECT COUNT(*) AS deals FROM TRANSACTION WHERE agent_id=? AND transaction_status='completed'`, [req.params.id]);
    res.json({
      ...user, ...agent,
      total_listings: listings[0].total,
      deals_closed:   txns[0].deals
    });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// User profile (authenticated)
app.get('/api/users/:id/profile', auth, async (req, res) => {
  try {
    const [[user]] = await pool.query(
      'SELECT user_id, name, email, phone FROM USER WHERE user_id=?', [req.params.id]);
    if (!user) return res.status(404).json({ error: 'User not found' });
    const [roles] = await pool.query('SELECT role FROM USER_ROLE WHERE user_id=?', [req.params.id]);
    res.json({ ...user, roles: roles.map(r => r.role) });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.patch('/api/users/:id', auth, async (req, res) => {
  try {
    const { name, phone, password } = req.body;
    const updates = [];
    const vals = [];
    if (name)     { updates.push('name=?');     vals.push(name); }
    if (phone !== undefined) { updates.push('phone=?'); vals.push(phone); }
    if (password) { updates.push('password=?'); vals.push(password); }
    if (!updates.length) return res.status(400).json({ error: 'Nothing to update' });
    vals.push(req.params.id);
    await pool.query(`UPDATE USER SET ${updates.join(',')} WHERE user_id=?`, vals);
    res.json({ success: true });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// ─── CITIES & LOCALITIES ───────────────────────────────────────────────────────

app.get('/api/cities', async (req, res) => {
  const [rows] = await pool.query('SELECT * FROM CITY ORDER BY name');
  res.json(rows);
});

app.post('/api/cities', auth, async (req, res) => {
  try {
    const { name, state } = req.body;
    const [r] = await pool.query('INSERT INTO CITY (name, state) VALUES (?,?)', [name, state]);
    res.json({ city_id: r.insertId });
  } catch (e) { res.status(400).json({ error: e.message }); }
});

app.get('/api/localities', async (req, res) => {
  const { city_id } = req.query;
  const q = city_id
    ? 'SELECT * FROM LOCALITY WHERE city_id=? ORDER BY name'
    : 'SELECT * FROM LOCALITY ORDER BY name';
  const args = city_id ? [city_id] : [];
  const [rows] = await pool.query(q, args);
  res.json(rows);
});

app.post('/api/localities', auth, async (req, res) => {
  try {
    const { name, pincode, city_id } = req.body;
    const [r] = await pool.query('INSERT INTO LOCALITY (name, pincode, city_id) VALUES (?,?,?)', [name, pincode, city_id]);
    res.json({ area_id: r.insertId });
  } catch (e) { res.status(400).json({ error: e.message }); }
});

// ─── PROPERTIES ────────────────────────────────────────────────────────────────

app.get('/api/properties', async (req, res) => {
  const { area_id, city_id, type, owner_id } = req.query;
  let q = `SELECT p.*, l.name AS locality, l.pincode, c.name AS city, c.city_id
           FROM PROPERTY p
           JOIN LOCALITY l ON p.area_id = l.area_id
           JOIN CITY c ON l.city_id = c.city_id WHERE 1=1`;
  const args = [];
  if (area_id) { q += ' AND p.area_id=?'; args.push(area_id); }
  if (city_id) { q += ' AND c.city_id=?'; args.push(city_id); }
  if (type)    { q += ' AND p.property_type=?'; args.push(type); }
  if (owner_id) {
    q += ` AND p.property_id IN (
      SELECT property_id FROM OWNERSHIP WHERE owner_id=? AND end_date IS NULL)`;
    args.push(owner_id);
  }
  const [rows] = await pool.query(q, args);
  res.json(rows);
});

app.post('/api/properties', auth, async (req, res) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const { address, property_type, size_sqft, built_year, bedrooms, area_id,
            owner_id, start_date, amenity } = req.body;
    const [pr] = await conn.query(
      'INSERT INTO PROPERTY (address, property_type, size_sqft, built_year, bedrooms, area_id) VALUES (?,?,?,?,?,?)',
      [address, property_type, size_sqft || null, built_year || null, bedrooms || null, area_id]
    );
    const pid = pr.insertId;

    if (owner_id) {
      await conn.query(
        'INSERT INTO OWNERSHIP (owner_id, property_id, start_date) VALUES (?,?,?)',
        [owner_id, pid, start_date || new Date().toISOString().slice(0,10)]
      );
    }

    if (amenity && property_type === 'land') {
      await conn.query(
        `INSERT INTO AMENITY_LAND (property_id, plot_length, plot_width, boundary_wall,
         num_open_sides, land_use_type, is_labled, is_gated_colony) VALUES (?,?,?,?,?,?,?,?)`,
        [pid, amenity.plot_length||null, amenity.plot_width||null, amenity.boundary_wall||null,
         amenity.num_open_sides||null, amenity.land_use_type||null,
         amenity.is_labled||false, amenity.is_gated_colony||false]
      );
    } else if (amenity && property_type === 'house') {
      await conn.query(
        `INSERT INTO AMENITY_HOUSE (property_id, num_floors, private_garden, terrace_area,
         servant_room_count, pooja_room_count, parking_type, construction_type) VALUES (?,?,?,?,?,?,?,?)`,
        [pid, amenity.num_floors||null, amenity.private_garden||false, amenity.terrace_area||null,
         amenity.servant_room_count||0, amenity.pooja_room_count||0,
         amenity.parking_type||null, amenity.construction_type||null]
      );
    } else if (amenity && property_type === 'flat') {
      await conn.query(
        `INSERT INTO AMENITY_FLAT (property_id, apartment_type, floor_number, total_floors,
         balcony_count, maintenance_charge, has_lift, parking_spaces) VALUES (?,?,?,?,?,?,?,?)`,
        [pid, amenity.apartment_type||null, amenity.floor_number||null, amenity.total_floors||null,
         amenity.balcony_count||0, amenity.maintenance_charge||null,
         amenity.has_lift||false, amenity.parking_spaces||0]
      );
    }

    await conn.commit();
    res.json({ property_id: pid });
  } catch (e) {
    await conn.rollback();
    res.status(400).json({ error: e.sqlMessage || e.message });
  } finally { conn.release(); }
});

app.get('/api/properties/:id/amenity', async (req, res) => {
  const { id } = req.params;
  const [[prop]] = await pool.query('SELECT property_type FROM PROPERTY WHERE property_id=?', [id]);
  if (!prop) return res.status(404).json({ error: 'Not found' });
  let rows = [];
  if (prop.property_type === 'land') {
    [[rows]] = await pool.query('SELECT * FROM AMENITY_LAND WHERE property_id=?', [id]);
  } else if (prop.property_type === 'house') {
    [[rows]] = await pool.query('SELECT * FROM AMENITY_HOUSE WHERE property_id=?', [id]);
  } else if (prop.property_type === 'flat') {
    [[rows]] = await pool.query('SELECT * FROM AMENITY_FLAT WHERE property_id=?', [id]);
  }
  res.json(rows || {});
});

// ─── OWNERSHIP ────────────────────────────────────────────────────────────────

app.get('/api/ownership', auth, async (req, res) => {
  const { owner_id, property_id } = req.query;
  let q = `SELECT o.*, p.address, p.property_type, lo.name AS locality, c.name AS city
           FROM OWNERSHIP o
           JOIN PROPERTY p ON o.property_id = p.property_id
           JOIN LOCALITY lo ON p.area_id = lo.area_id
           JOIN CITY c ON lo.city_id = c.city_id WHERE 1=1`;
  const args = [];
  if (owner_id) { q += ' AND o.owner_id=?'; args.push(owner_id); }
  if (property_id) { q += ' AND o.property_id=?'; args.push(property_id); }
  const [rows] = await pool.query(q, args);
  res.json(rows);
});

// ─── LISTINGS ─────────────────────────────────────────────────────────────────

app.get('/api/listings', async (req, res) => {
  const { status, agent_id, property_id, city_id, area_id, listing_type, min_price, max_price } = req.query;
  let q = `SELECT l.*, p.address, p.property_type, p.size_sqft, p.bedrooms, p.built_year,
                  lo.name AS locality, lo.area_id, c.name AS city, c.city_id,
                  u.name AS agent_name, u.email AS agent_email, u.phone AS agent_phone,
                  ag.commission_rate
           FROM LISTING l
           JOIN PROPERTY p ON l.property_id = p.property_id
           JOIN LOCALITY lo ON p.area_id = lo.area_id
           JOIN CITY c ON lo.city_id = c.city_id
           JOIN AGENT ag ON l.agent_id = ag.agent_id
           JOIN USER u ON ag.agent_id = u.user_id
           WHERE 1=1`;
  const args = [];
  if (status)   { q += ' AND l.status=?'; args.push(status); }
  if (agent_id) { q += ' AND l.agent_id=?'; args.push(agent_id); }
  if (property_id) { q += ' AND l.property_id=?'; args.push(property_id); }
  if (city_id)  { q += ' AND c.city_id=?'; args.push(city_id); }
  if (area_id)  { q += ' AND lo.area_id=?'; args.push(area_id); }
  if (listing_type) { q += ' AND l.listing_type=?'; args.push(listing_type); }
  if (min_price) { q += ' AND l.expected_price >= ?'; args.push(min_price); }
  if (max_price) { q += ' AND l.expected_price <= ?'; args.push(max_price); }
  q += ' ORDER BY l.listing_date DESC';
  const [rows] = await pool.query(q, args);
  // Dates are already YYYY-MM-DD strings (dateStrings:true in pool config)
  // Just ensure listing_date is always a clean 10-char string
  const result = rows.map(r => ({
    ...r,
    listing_date:   r.listing_date   ? String(r.listing_date).slice(0,10)   : null,
    available_from: r.available_from ? String(r.available_from).slice(0,10) : null,
    available_to:   r.available_to   ? String(r.available_to).slice(0,10)   : null,
  }));
  res.json(result);
});

app.post('/api/listings', auth, async (req, res) => {
  const { property_id, listing_type, expected_price, status, agent_id,
          available_from, available_to } = req.body;
  try {
    const listing_date = new Date().toISOString().slice(0,10);
    await pool.query(
      `INSERT INTO LISTING (property_id, listing_date, listing_no, listing_type,
       expected_price, status, agent_id, available_from, available_to)
       VALUES (?,?,0,?,?,?,?,?,?)`,
      [property_id, listing_date, listing_type, expected_price,
       status || 'active', agent_id, available_from || listing_date, available_to || null]
    );
    res.json({ success: true });
  } catch (e) {
    res.status(400).json({ error: e.sqlMessage || e.message });
  }
});

app.patch('/api/listings/:pid/:date/:no', auth, async (req, res) => {
  const { pid, date, no } = req.params;
  try {
    const roles = req.user.roles || [];
    if (!roles.includes('admin')) {
      const [[listing]] = await pool.query('SELECT agent_id FROM LISTING WHERE property_id=? AND listing_date=? AND listing_no=?', [pid, date, no]);
      if (!listing || listing.agent_id !== req.user.user_id) {
        return res.status(403).json({ error: 'Not authorized to modify this listing' });
      }
    }
    const fields = req.body;
    const sets = Object.keys(fields).map(k => `${k}=?`).join(',');
    await pool.query(
      `UPDATE LISTING SET ${sets} WHERE property_id=? AND listing_date=? AND listing_no=?`,
      [...Object.values(fields), pid, date, no]
    );
    res.json({ success: true });
  } catch (e) { res.status(400).json({ error: e.sqlMessage || e.message }); }
});

// ─── VISITS ───────────────────────────────────────────────────────────────────

app.get('/api/visits', auth, async (req, res) => {
  const { client_id, agent_id, status } = req.query;
  let q = `SELECT v.*, u.name AS client_name, p.address, p.property_type,
                  lo.name AS locality, c.name AS city, au.name AS agent_name
           FROM VISIT v
           JOIN CLIENT cl ON v.client_id = cl.client_id
           JOIN USER u ON cl.client_id = u.user_id
           JOIN PROPERTY p ON v.property_id = p.property_id
           JOIN LOCALITY lo ON p.area_id = lo.area_id
           JOIN CITY c ON lo.city_id = c.city_id
           LEFT JOIN AGENT ag ON v.agent_id = ag.agent_id
           LEFT JOIN USER au ON ag.agent_id = au.user_id
           WHERE 1=1`;
  const args = [];
  if (client_id) { q += ' AND v.client_id=?'; args.push(client_id); }
  if (agent_id)  { q += ' AND v.agent_id=?'; args.push(agent_id); }
  if (status)    { q += ' AND v.visit_status=?'; args.push(status); }
  q += ' ORDER BY v.visit_date DESC';
  const [rows] = await pool.query(q, args);
  res.json(rows);
});

app.post('/api/visits', auth, async (req, res) => {
  const { property_id, client_id, visit_date, visit_time } = req.body;
  try {
    const normVisitDate = visit_date ? visit_date.toString().split('T')[0] : null;
    if (!normVisitDate) return res.status(400).json({ error: 'visit_date is required' });

    // Always look up the active listing directly from DB — never trust frontend-passed dates
    const [[listing]] = await pool.query(
      `SELECT listing_date, listing_no, agent_id FROM LISTING
       WHERE property_id=? AND status='active'
       ORDER BY listing_date DESC LIMIT 1`,
      [property_id]
    );
    if (!listing) return res.status(400).json({ error: 'No active listing for this property' });

    await pool.query(
      `INSERT INTO VISIT (property_id, client_id, visit_date, listing_date, listing_no,
       visit_time, visit_status, agent_id) VALUES (?,?,?,?,?,?,'requested',?)`,
      [property_id, client_id, normVisitDate,
       listing.listing_date, listing.listing_no,
       visit_time || null, listing.agent_id || null]
    );
    res.json({ success: true });
  } catch (e) { res.status(400).json({ error: e.sqlMessage || e.message }); }
});

app.patch('/api/visits/:pid/:cid/:date', auth, async (req, res) => {
  const { pid, cid, date } = req.params;
  try {
    const fields = req.body;
    const sets = Object.keys(fields).map(k => `${k}=?`).join(',');
    const normDate = date.toString().split('T')[0].split(' ')[0];
    await pool.query(
      `UPDATE VISIT SET ${sets} WHERE property_id=? AND client_id=? AND visit_date=?`,
      [...Object.values(fields), pid, cid, normDate]
    );
    res.json({ success: true });
  } catch (e) { res.status(400).json({ error: e.sqlMessage || e.message }); }
});

// ─── TRANSACTIONS ─────────────────────────────────────────────────────────────

app.get('/api/transactions', auth, async (req, res) => {
  const { agent_id, client_id, status } = req.query;
  let q = `SELECT t.*, p.address, p.property_type, lo.name AS locality, c.name AS city,
                  u.name AS client_name, au.name AS agent_name,
                  (t.final_price * t.commission_rate_used / 100) AS commission_amount
           FROM TRANSACTION t
           JOIN PROPERTY p ON t.property_id = p.property_id
           JOIN LOCALITY lo ON p.area_id = lo.area_id
           JOIN CITY c ON lo.city_id = c.city_id
           JOIN CLIENT cl ON t.client_id = cl.client_id
           JOIN USER u ON cl.client_id = u.user_id
           JOIN AGENT ag ON t.agent_id = ag.agent_id
           JOIN USER au ON ag.agent_id = au.user_id
           WHERE 1=1`;
  const args = [];
  if (agent_id) { q += ' AND t.agent_id=?'; args.push(agent_id); }
  if (client_id){ q += ' AND t.client_id=?'; args.push(client_id); }
  if (status)   { q += ' AND t.transaction_status=?'; args.push(status); }
  q += ' ORDER BY t.transaction_date DESC';
  const [rows] = await pool.query(q, args);
  res.json(rows);
});

app.post('/api/transactions', auth, async (req, res) => {
  const { property_id, listing_date, listing_no, agent_id, client_id,
          transaction_status, transaction_type, transaction_date, final_price,
          commission_rate_used, payment_mode, start_date, end_date } = req.body;
  try {
    const [r] = await pool.query(
      `INSERT INTO TRANSACTION (property_id, listing_date, listing_no, agent_id, client_id,
       transaction_status, transaction_type, transaction_date, final_price,
       commission_rate_used, payment_mode, start_date, end_date)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      [property_id, listing_date, listing_no, agent_id, client_id,
       transaction_status || 'pending', transaction_type, transaction_date,
       final_price, commission_rate_used, payment_mode || null,
       start_date || null, end_date || null]
    );
    res.json({ transaction_id: r.insertId });
  } catch (e) { res.status(400).json({ error: e.sqlMessage || e.message }); }
});

app.patch('/api/transactions/:id', auth, async (req, res) => {
  const { id } = req.params;
  try {
    const fields = req.body;
    const sets = Object.keys(fields).map(k => `${k}=?`).join(',');
    await pool.query(
      `UPDATE TRANSACTION SET ${sets} WHERE transaction_id=?`,
      [...Object.values(fields), id]
    );
    res.json({ success: true });
  } catch (e) { res.status(400).json({ error: e.sqlMessage || e.message }); }
});

// ─── USERS (ADMIN) ────────────────────────────────────────────────────────────

app.get('/api/users', auth, async (req, res) => {
  const [rows] = await pool.query(
    `SELECT u.*, GROUP_CONCAT(ur.role ORDER BY ur.role) AS roles
     FROM USER u
     LEFT JOIN USER_ROLE ur ON u.user_id = ur.user_id
     GROUP BY u.user_id ORDER BY u.user_id`
  );
  res.json(rows);
});

// DELETE user (admin only) — removes user, roles, and role-specific records
app.delete('/api/users/:id', auth, async (req, res) => {
  const { id } = req.params;
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    // Remove role-specific tables first
    await conn.query('DELETE FROM CLIENT WHERE client_id=?', [id]);
    await conn.query('DELETE FROM AGENT WHERE agent_id=?', [id]);
    await conn.query('DELETE FROM OWNER WHERE owner_id=?', [id]);
    await conn.query('DELETE FROM USER_ROLE WHERE user_id=?', [id]);
    await conn.query('DELETE FROM USER WHERE user_id=?', [id]);
    await conn.commit();
    res.json({ success: true });
  } catch (e) {
    await conn.rollback();
    res.status(400).json({ error: e.sqlMessage || e.message });
  } finally { conn.release(); }
});

app.get('/api/agents', async (req, res) => {
  const [rows] = await pool.query(
    `SELECT a.*, u.name, u.email, u.phone FROM AGENT a JOIN USER u ON a.agent_id = u.user_id`
  );
  res.json(rows);
});

app.get('/api/owners', auth, async (req, res) => {
  const [rows] = await pool.query(
    `SELECT o.*, u.name, u.email FROM OWNER o JOIN USER u ON o.owner_id = u.user_id`
  );
  res.json(rows);
});

app.get('/api/clients', auth, async (req, res) => {
  const [rows] = await pool.query(
    `SELECT c.*, u.name, u.email, u.phone FROM CLIENT c JOIN USER u ON c.client_id = u.user_id`
  );
  res.json(rows);
});

// DELETE property (admin or owner)
app.delete('/api/properties/:id', auth, async (req, res) => {
  const { id } = req.params;
  const conn = await pool.getConnection();
  try {
    const roles = req.user.roles || [];
    const isAdmin = roles.includes('admin');
    
    if (!isAdmin) {
      const [[ownership]] = await conn.query('SELECT * FROM OWNERSHIP WHERE property_id=? AND owner_id=?', [id, req.user.user_id]);
      if (!ownership) {
        return res.status(403).json({ error: 'Not authorized to delete this property' });
      }
    }

    await conn.beginTransaction();
    await conn.query('DELETE FROM AMENITY_FLAT WHERE property_id=?', [id]);
    await conn.query('DELETE FROM AMENITY_HOUSE WHERE property_id=?', [id]);
    await conn.query('DELETE FROM AMENITY_LAND WHERE property_id=?', [id]);
    await conn.query('DELETE FROM VISIT WHERE property_id=?', [id]);
    await conn.query('DELETE FROM TRANSACTION WHERE property_id=?', [id]);
    await conn.query('DELETE FROM LISTING WHERE property_id=?', [id]);
    await conn.query('DELETE FROM OWNERSHIP WHERE property_id=?', [id]);
    await conn.query('DELETE FROM PROPERTY WHERE property_id=?', [id]);
    await conn.commit();
    res.json({ success: true });
  } catch (e) {
    await conn.rollback();
    res.status(400).json({ error: e.sqlMessage || e.message });
  } finally { conn.release(); }
});

// ─── STATS (Admin dashboard) ──────────────────────────────────────────────────

app.get('/api/stats', auth, async (req, res) => {
  try {
    const [[props]]     = await pool.query('SELECT COUNT(*) AS cnt FROM PROPERTY');
    const [[allListings]] = await pool.query('SELECT COUNT(*) AS cnt FROM LISTING');
    const [[activeListings]] = await pool.query("SELECT COUNT(*) AS cnt FROM LISTING WHERE status='active'");
    const [[txnAll]]    = await pool.query("SELECT COUNT(*) AS cnt, COALESCE(SUM(final_price),0) AS vol FROM TRANSACTION WHERE transaction_status='completed'");
    const [[txnSale]]   = await pool.query("SELECT COALESCE(SUM(final_price),0) AS vol FROM TRANSACTION WHERE transaction_status='completed' AND transaction_type='sale'");
    const [[txnRent]]   = await pool.query("SELECT COALESCE(SUM(final_price),0) AS vol FROM TRANSACTION WHERE transaction_status='completed' AND transaction_type='rent'");
    const [[users]]     = await pool.query('SELECT COUNT(*) AS cnt FROM USER');
    const [[agents]]    = await pool.query('SELECT COUNT(*) AS cnt FROM AGENT');
    const [[visits]]    = await pool.query('SELECT COUNT(*) AS cnt FROM VISIT');
    const [[pendingVisits]] = await pool.query("SELECT COUNT(*) AS cnt FROM VISIT WHERE visit_status IN ('requested','confirmed')");
    const [[totalCommission]] = await pool.query("SELECT COALESCE(SUM(final_price * commission_rate_used / 100),0) AS total FROM TRANSACTION WHERE transaction_status='completed'");

    // Agent performance table
    const [agentPerf] = await pool.query(`
      SELECT u.user_id, u.name AS agent_name, a.commission_rate,
             COUNT(t.transaction_id) AS deals_closed,
             COALESCE(SUM(t.final_price),0) AS total_deal_value,
             COALESCE(SUM(t.final_price * t.commission_rate_used / 100),0) AS commission_earned
      FROM AGENT a
      JOIN USER u ON a.agent_id = u.user_id
      LEFT JOIN TRANSACTION t ON t.agent_id = a.agent_id AND t.transaction_status='completed'
      GROUP BY u.user_id, u.name, a.commission_rate
      ORDER BY commission_earned DESC
    `);

    res.json({
      total_properties: props.cnt,
      total_listings: allListings.cnt,
      active_listings: activeListings.cnt,
      completed_transactions: txnAll.cnt,
      transaction_volume: txnAll.vol,
      revenue_sale: txnSale.vol,
      revenue_rent: txnRent.vol,
      total_users: users.cnt,
      total_agents: agents.cnt,
      total_visits: visits.cnt,
      pending_visits: pendingVisits.cnt,
      total_commission: totalCommission.total,
      agent_performance: agentPerf
    });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// Agent transaction detail for admin
app.get('/api/admin/agent-transactions', auth, async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT t.transaction_id, t.transaction_type, t.transaction_date,
             t.final_price, t.commission_rate_used,
             (t.final_price * t.commission_rate_used / 100) AS commission_amount,
             t.transaction_status, t.payment_mode,
             p.address, p.property_type,
             lo.name AS locality, c.name AS city,
             ua.name AS agent_name, uc.name AS client_name
      FROM TRANSACTION t
      JOIN PROPERTY p ON t.property_id = p.property_id
      JOIN LOCALITY lo ON p.area_id = lo.area_id
      JOIN CITY c ON lo.city_id = c.city_id
      JOIN AGENT ag ON t.agent_id = ag.agent_id
      JOIN USER ua ON ag.agent_id = ua.user_id
      JOIN CLIENT cl ON t.client_id = cl.client_id
      JOIN USER uc ON cl.client_id = uc.user_id
      WHERE t.transaction_status = 'completed'
      ORDER BY t.transaction_date DESC
    `);
    res.json(rows);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// Global JSON error handler
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: err.message || 'Internal Server Error' });
});

// Serve frontend
app.use((req, res) => {
  res.sendFile(path.join(__dirname, '../frontend', 'index.html'));
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
