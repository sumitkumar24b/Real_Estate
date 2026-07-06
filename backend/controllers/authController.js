
const pool = require('../db/connection');
const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET;

exports.register = async (req, res) => {
  const { name, email, password, phone, role, commission_rate, joining_date,
          client_type, preferred_area, budget } = req.body;

  if (!name || !email || !password || !phone || !role) {
    return res.status(400).json({ error: 'Missing required fields' });
  }
  const emailRegex = /.+@.+..+/i;
  if (!emailRegex.test(email)) {
    return res.status(400).json({ error: 'Invalid email format' });
  }
  
  const conn = await pool.getConnection();

  try {
    await conn.beginTransaction();

    const [ur] = await conn.query(
      'INSERT INTO USER (name, email, password, phone) VALUES (?,?,?,?)',
      [name, email, password, phone]
    );

    const uid = ur.insertId;

    await conn.query(
      'INSERT INTO USER_ROLE (user_id, role) VALUES (?, ?)',
      [uid, role]
    );

    if (role === 'agent') {
      await conn.query(
        'INSERT INTO AGENT (agent_id, commission_rate, joining_date) VALUES (?,?,?)',
        [uid, commission_rate || 5.00, joining_date || new Date().toISOString().slice(0,10)]
      );
    } 
    else if (role === 'owner') {
      await conn.query(
        'INSERT INTO OWNER (owner_id) VALUES (?)',
        [uid]
      );
    } 
    else if (role === 'client') {
      await conn.query(
        'INSERT INTO CLIENT (client_id, client_type, preferred_area, budget) VALUES (?,?,?,?)',
        [uid, client_type || null, preferred_area || null, budget || null]
      );
    }

    await conn.commit();
    res.json({ success: true, user_id: uid });

  } catch (e) {
    await conn.rollback();
    res.status(400).json({ error: e.message });
  } finally {
    conn.release();
  }
};

exports.login = async (req, res) => {
  const { email, password, requested_role } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Missing email or password' });
  }

  try {
    const [[user]] = await pool.query(
      'SELECT * FROM USER WHERE email=?',
      [email]
    );

    if (!user) {
      return res.status(401).json({ error: 'User not found' });
    }

    const ok = (password === user.password);

    if (!ok) {
      return res.status(401).json({ error: 'Wrong password' });
    }

    const [roles] = await pool.query(
      'SELECT role FROM USER_ROLE WHERE user_id=?',
      [user.user_id]
    );

    const roleList = roles.map(r => r.role);

    if (requested_role && !roleList.includes(requested_role)) {
      return res.status(403).json({ error: `You do not have the '${requested_role}' role.` });
    }

    const token = jwt.sign(
      {
        user_id: user.user_id,
        email: user.email,
        name: user.name,
        roles: roleList
      },
      JWT_SECRET,
      { expiresIn: '8h' }
    );

    res.json({
      token,
      user: {
        user_id: user.user_id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        roles: roleList
      },
      active_role: requested_role || roleList[0]
    });

  } catch (e) {
    res.status(500).json({ error: e.message });
  }
};

exports.me = async (req, res) => {
  try {
    const [[user]] = await pool.query('SELECT user_id, name, email, phone FROM USER WHERE user_id=?', [req.user.user_id]);
    const [roles] = await pool.query('SELECT role FROM USER_ROLE WHERE user_id=?', [req.user.user_id]);
    res.json({ ...user, roles: roles.map(r => r.role) });
  } catch (e) { res.status(500).json({ error: e.message }); }
};
