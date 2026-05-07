const TOKEN   = process.env.AIRTABLE_TOKEN;
const BASE_ID = process.env.AIRTABLE_BASE_ID;
const TABLE   = process.env.AIRTABLE_TABLE_ID;
const AT      = `https://api.airtable.com/v0/${BASE_ID}/${TABLE}`;
const authHeaders = { Authorization: `Bearer ${TOKEN}` };

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, PATCH, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(200).end();

  if (req.method === 'GET') {
    const r = await fetch(AT, { headers: authHeaders });
    const data = await r.json();
    if (!r.ok) return res.status(r.status).json(data);

    const records = (data.records || []).map(rec => ({
      id:          rec.id,
      name:        rec.fields.Name        || '',
      status:      rec.fields.Status      || 'To Build',
      priority:    (rec.fields.Priority   || 'Medium').toLowerCase(),
      description: rec.fields.Description || ''
    }));

    return res.status(200).json({ records });
  }

  if (req.method === 'PATCH') {
    const { id, status } = req.body;
    if (!id || !status) return res.status(400).json({ error: 'id and status are required' });

    const r = await fetch(`${AT}/${id}`, {
      method: 'PATCH',
      headers: { ...authHeaders, 'Content-Type': 'application/json' },
      body: JSON.stringify({ fields: { Status: status } })
    });
    const data = await r.json();
    return res.status(r.ok ? 200 : r.status).json(data);
  }

  return res.status(405).json({ error: 'Method not allowed' });
};
