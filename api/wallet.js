// Read-only UNI-CO token wallet. No endpoint here can mint or spend tokens.
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed' });
  }
  const base = (process.env.SUPABASE_URL || '').replace(/\/$/, '');
  const key = process.env.SUPABASE_ANON_KEY;
  const token = (req.headers.authorization || '').replace(/^Bearer\s+/i, '').trim();
  if (!base || !key) return res.status(503).json({ error: 'Wallet service is not configured.' });
  if (!token || token === key) return res.status(401).json({ error: 'Sign in to view your wallet.' });
  const headers = { apikey: key, Authorization: 'Bearer ' + token, Accept: 'application/json' };
  try {
    const identity = await fetch(base + '/auth/v1/user', { headers: { apikey: key, Authorization: 'Bearer ' + token } });
    if (!identity.ok) return res.status(401).json({ error: 'Your sign-in session has expired.' });
    const user = await identity.json();
    const walletUrl = new URL(base + '/rest/v1/wallets');
    walletUrl.search = new URLSearchParams({ select: 'token_balance,updated_at', user_id: 'eq.' + user.id, limit: '1' }).toString();
    const walletResponse = await fetch(walletUrl, { headers });
    if (!walletResponse.ok) throw new Error('Wallet query failed');
    const wallets = await walletResponse.json();
    const ledgerUrl = new URL(base + '/rest/v1/wallet_ledger');
    ledgerUrl.search = new URLSearchParams({
      select: 'id,entry_type,amount,balance_after,status,description,created_at',
      user_id: 'eq.' + user.id,
      order: 'created_at.desc',
      limit: '10'
    }).toString();
    const ledgerResponse = await fetch(ledgerUrl, { headers });
    if (!ledgerResponse.ok) throw new Error('Wallet history query failed');
    const ledger = await ledgerResponse.json();
    return res.status(200).json({
      wallet: wallets[0] || { token_balance: '0' },
      history: ledger,
      token_value_usd: 10,
      purchases_enabled: false,
      spending_enabled: false
    });
  } catch (error) {
    console.error('Wallet API:', error?.message || 'request failed');
    return res.status(502).json({ error: 'Your wallet could not be loaded. Please try again.' });
  }
}
