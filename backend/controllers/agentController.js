/**
 * Hybrid AI Agent Controller — GharKhoj 2.0
 *
 * Pipeline:
 *   Property Search Questions  →  SQL Agent  →  Groq LLM
 *   Property Info Questions    →  RAG Agent  →  Groq LLM
 */

const pool = require('../db/connection');

const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions';
const GROQ_MODELS  = ['llama-3.3-70b-versatile', 'llama3-70b-8192', 'mixtral-8x7b-32768'];

/**
 * Call Groq LLM with automatic model fallback on rate-limit (429).
 */
async function groqGenerate(prompt) {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) throw new Error('GROQ_API_KEY is not set in backend/.env');

  for (const model of GROQ_MODELS) {
    try {
      const res = await fetch(GROQ_API_URL, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model,
          messages: [{ role: 'user', content: prompt }],
          max_tokens: 1024,
          temperature: 0.3,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        const msg = data?.error?.message || JSON.stringify(data);
        if (res.status === 429) { console.warn(`[Agent] 429 on ${model}, trying next...`); continue; }
        throw new Error(msg);
      }
      return data.choices[0].message.content.trim();
    } catch (err) {
      if (err.message && err.message.includes('429')) continue;
      throw err;
    }
  }
  throw new Error('All Groq models are rate-limited. Please wait a minute and try again.');
}

// ─── ALLOWED TABLES (SQL safety whitelist) ────────────────────────────────────
const ALLOWED_TABLES = [
  'PROPERTY', 'LISTING', 'CITY', 'LOCALITY', 'AGENT', 'USER',
  'OWNER', 'OWNERSHIP', 'CLIENT', 'VISIT', 'TRANSACTION',
  'AMENITY_FLAT', 'AMENITY_HOUSE', 'AMENITY_LAND', 'USER_ROLE'
];

// ─── DB SCHEMA SUMMARY (for SQL generation prompt) ───────────────────────────
const SCHEMA_SUMMARY = `
You are a MySQL expert for a real estate database called "real_estate".

Tables and key columns:
- USER(user_id, name, email, phone)
- AGENT(agent_id→USER, commission_rate, joining_date)
- OWNER(owner_id→USER)
- CLIENT(client_id→USER, client_type['individual'/'corporate'], budget)
- CITY(city_id, name, state)
- LOCALITY(area_id, name, pincode, city_id→CITY)
- PROPERTY(property_id, address, property_type['flat'/'house'/'land'], size_sqft, bedrooms, built_year, area_id→LOCALITY)
- OWNERSHIP(owner_id→USER, property_id→PROPERTY, start_date, end_date)
- LISTING(property_id→PROPERTY, listing_date, listing_no, listing_type['sale'/'rent'], expected_price, status['active'/'sold'/'rented'], agent_id→AGENT, available_from, available_to)
- VISIT(property_id, client_id, visit_date, listing_date, listing_no, visit_time, visit_status['requested'/'confirmed'/'completed'/'cancelled'], agent_id)
- TRANSACTION(transaction_id, property_id, listing_date, listing_no, agent_id, client_id, transaction_status['pending'/'completed'/'cancelled'], transaction_type['sale'/'rent'], transaction_date, final_price, commission_rate_used, payment_mode, start_date, end_date)
- AMENITY_FLAT(property_id, apartment_type, floor_number, total_floors, balcony_count, maintenance_charge, has_lift, parking_spaces)
- AMENITY_HOUSE(property_id, num_floors, private_garden, terrace_area, servant_room_count, pooja_room_count, parking_type, construction_type)
- AMENITY_LAND(property_id, plot_length, plot_width, boundary_wall, num_open_sides, land_use_type, is_labled, is_gated_colony)
`;

// ─── IN-MEMORY RAG STORE ──────────────────────────────────────────────────────
let ragDocuments = [];
let ragLastFetched = 0;
const RAG_CACHE_MS = 5 * 60 * 1000; // refresh every 5 minutes

async function buildRagStore() {
  const now = Date.now();
  if (ragDocuments.length > 0 && (now - ragLastFetched) < RAG_CACHE_MS) return;

  try {
    const [listings] = await pool.query(`
      SELECT l.property_id, l.listing_type, l.expected_price, l.status,
             l.available_from, l.available_to,
             p.address, p.property_type, p.size_sqft, p.bedrooms, p.built_year,
             lo.name AS locality, lo.pincode,
             c.name AS city, c.state,
             u.name AS agent_name, u.phone AS agent_phone,
             ag.commission_rate
      FROM LISTING l
      JOIN PROPERTY p ON l.property_id = p.property_id
      JOIN LOCALITY lo ON p.area_id = lo.area_id
      JOIN CITY c ON lo.city_id = c.city_id
      JOIN AGENT ag ON l.agent_id = ag.agent_id
      JOIN USER u ON ag.agent_id = u.user_id
    `);

    ragDocuments = listings.map(r => {
      const text = [
        `Property ID: ${r.property_id}`,
        `Type: ${r.property_type}`,
        `Address: ${r.address}`,
        `Locality: ${r.locality}, ${r.city}, ${r.state} - ${r.pincode}`,
        `Size: ${r.size_sqft ? r.size_sqft + ' sqft' : 'N/A'}`,
        `Bedrooms: ${r.bedrooms || 'N/A'}`,
        `Built Year: ${r.built_year || 'N/A'}`,
        `Listing Type: ${r.listing_type}`,
        `Price: ₹${r.expected_price}`,
        `Status: ${r.status}`,
        `Agent: ${r.agent_name} (${r.agent_phone})`,
        `Commission Rate: ${r.commission_rate}%`,
        r.available_from ? `Available From: ${r.available_from}` : '',
        r.available_to   ? `Available To: ${r.available_to}`     : '',
      ].filter(Boolean).join('\n');

      return { id: r.property_id, text, raw: r };
    });

    ragLastFetched = now;
  } catch (e) {
    console.error('[RAG] Failed to build store:', e.message);
  }
}

// ─── TF-IDF RETRIEVAL ─────────────────────────────────────────────────────────
function tokenize(text) {
  return text.toLowerCase().replace(/[^a-z0-9₹]/g, ' ').split(/\s+/).filter(Boolean);
}

function tfidfScore(queryTokens, docText) {
  const docTokens = tokenize(docText);
  const docSet = new Set(docTokens);
  let score = 0;
  for (const qt of queryTokens) {
    if (docSet.has(qt)) score += 1;
    for (const dt of docSet) {
      if (dt.includes(qt) && dt !== qt) score += 0.3;
    }
  }
  return score / Math.max(docTokens.length, 1) * 100 + score;
}

function retrieveTopK(query, k = 4) {
  const tokens = tokenize(query);
  return ragDocuments
    .map(doc => ({ ...doc, score: tfidfScore(tokens, doc.text) }))
    .filter(d => d.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, k);
}

// ─── INTENT CLASSIFICATION ────────────────────────────────────────────────────
async function classifyIntent(message) {
  const prompt = `You are a router for a real estate assistant. Classify the user's message as either:
- "SQL" if the user wants to SEARCH, FILTER, LIST, or FIND properties (e.g. "show me flats under 50 lakhs", "list active rentals", "how many properties in Mumbai")
- "RAG" if the user wants INFORMATION, DETAILS, ADVICE, or EXPLANATION about real estate topics, specific properties, documents, processes, amenities, or general knowledge

Respond with ONLY the word "SQL" or "RAG". No explanation.

User message: "${message}"`;

  const text = await groqGenerate(prompt);
  return text.toUpperCase().startsWith('SQL') ? 'SQL' : 'RAG';
}

// ─── SQL AGENT ────────────────────────────────────────────────────────────────
function isSafeSQL(sql) {
  const upper = sql.toUpperCase().trim();
  if (!upper.startsWith('SELECT')) return false;
  const dangerous = ['INSERT', 'UPDATE', 'DELETE', 'DROP', 'ALTER', 'CREATE',
                     'TRUNCATE', 'REPLACE', 'EXEC', 'EXECUTE', '--', '/*'];
  if (dangerous.some(kw => upper.includes(kw))) return false;
  return true;
}

async function sqlAgent(message, history) {
  const historyText = history.slice(-4).map(h => `${h.role}: ${h.text}`).join('\n');
  const sqlPrompt = `${SCHEMA_SUMMARY}

Conversation history:
${historyText}

User question: "${message}"

Generate a single MySQL SELECT query to answer the question.
Rules:
- Only SELECT queries allowed
- Always join PROPERTY with LOCALITY and CITY for location info
- For listings, join LISTING with PROPERTY, LOCALITY, CITY
- Limit results to 10 unless asked otherwise
- Return ONLY the SQL query, no explanation, no markdown, no backticks`;

  let sql = (await groqGenerate(sqlPrompt))
    .replace(/```sql/gi, '').replace(/```/g, '').trim();

  if (!isSafeSQL(sql)) {
    return {
      answer: "I can only run read-only queries on the database. Please ask a property search question.",
      mode: 'SQL',
      results: [],
      sql: null
    };
  }

  let rows = [];
  let sqlError = null;
  try {
    console.log('[Agent] Executing SQL:', sql);
    const [result] = await pool.query(sql);
    rows = result;
    console.log(`[Agent] SQL returned ${rows.length} rows`);
  } catch (e) {
    console.error('[Agent] SQL Execution Error:', e.message);
    sqlError = e.message;
  }

  const narrationPrompt = `You are a friendly real estate assistant for GharKhoj 2.0 (India).
The user asked: "${message}"

${sqlError
  ? `The database query failed: ${sqlError}. Apologize and suggest rephrasing.`
  : rows.length === 0
    ? `The query returned no results. Tell the user no matching properties were found and suggest broadening their search.`
    : `The database returned ${rows.length} result(s):
${JSON.stringify(rows.slice(0, 10), null, 2)}

Summarize the results naturally. Mention key details like price, location, type, size. Use ₹ for prices. Keep it concise and helpful. If prices are large, convert to Lakhs (L) or Crores (Cr).`
}`;

  const answer = await groqGenerate(narrationPrompt);
  return { answer, mode: 'SQL', results: rows, sql };
}

// ─── RAG AGENT ────────────────────────────────────────────────────────────────
async function ragAgent(message, history) {
  await buildRagStore();

  const topDocs = retrieveTopK(message, 4);
  const historyText = history.slice(-4).map(h => `${h.role}: ${h.text}`).join('\n');

  const context = topDocs.length > 0
    ? topDocs.map(d => d.text).join('\n\n---\n\n')
    : 'No specific property records found in the database.';

  const prompt = `You are a knowledgeable and friendly real estate assistant for GharKhoj 2.0, an Indian real estate platform.

Conversation history:
${historyText}

Relevant property information from the database:
---
${context}
---

User question: "${message}"

Answer the question helpfully using the provided context. If the context doesn't contain enough information, use your general knowledge about Indian real estate. Be concise, friendly, and use ₹ for prices. Format any lists with bullet points.`;

  const answer = await groqGenerate(prompt);
  return {
    answer,
    mode: 'RAG',
    context_docs: topDocs.map(d => ({ id: d.id, score: d.score.toFixed(2) }))
  };
}

// ─── MAIN CHAT HANDLER ────────────────────────────────────────────────────────
async function chat(req, res) {
  const { message, history = [] } = req.body;

  if (!message || !message.trim()) {
    return res.status(400).json({ error: 'Message is required' });
  }

  if (!process.env.GROQ_API_KEY) {
    return res.status(500).json({
      error: 'GROQ_API_KEY is not configured. Please add it to backend/.env'
    });
  }

  try {
    const intent = await classifyIntent(message);
    let response;
    if (intent === 'SQL') {
      response = await sqlAgent(message, history);
    } else {
      response = await ragAgent(message, history);
    }
    res.json(response);
  } catch (e) {
    console.error('[Agent] Error:', e.message);
    const isQuota = e.message && e.message.includes('429');
    res.status(isQuota ? 429 : 500).json({
      error: isQuota
        ? '⏳ Rate limit hit. Please wait a moment and try again.'
        : 'Agent encountered an error: ' + e.message,
      mode: 'ERROR'
    });
  }
}

// ─── RAG REFRESH ENDPOINT ─────────────────────────────────────────────────────
async function refreshRag(req, res) {
  ragDocuments = [];
  ragLastFetched = 0;
  await buildRagStore();
  res.json({ success: true, documents: ragDocuments.length });
}

module.exports = { chat, refreshRag };
