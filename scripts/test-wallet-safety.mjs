import fs from 'node:fs';
import assert from 'node:assert/strict';

const sellerApi = fs.readFileSync('api/seller-data.js', 'utf8');
const walletMigration = fs.readFileSync('supabase/migrations/20261226090000_create_unico_token_wallet.sql', 'utf8');
const storefront = fs.readFileSync('app.js', 'utf8');
const security = fs.readFileSync('SECURITY.md', 'utf8');

assert.match(sellerApi, /if\s*\(req\.query\?\.wallet\s*===\s*'1'\)/);
assert.match(sellerApi, /purchases_enabled:\s*false/);
assert.match(sellerApi, /spending_enabled:\s*false/);
assert.match(walletMigration, /alter table public\.wallets enable row level security/i);
assert.match(walletMigration, /alter table public\.wallet_ledger enable row level security/i);
assert.match(walletMigration, /grant select on public\.wallets to authenticated/i);
assert.match(walletMigration, /grant select on public\.wallet_ledger to authenticated/i);
assert.match(walletMigration, /prevent_wallet_ledger_mutation/i);
assert.doesNotMatch(walletMigration, /grant\s+(?:insert|update|delete|all)\s+on\s+public\.wallets\s+to\s+(?:anon|authenticated)/i);
assert.doesNotMatch(walletMigration, /grant\s+(?:insert|update|delete|all)\s+on\s+public\.wallet_ledger\s+to\s+(?:anon|authenticated)/i);
assert.match(storefront, /Buy tokens — not active yet/);
assert.match(storefront, /Tokens are not credited or spent until verified payment and order systems are enabled/);
assert.match(security, /Wallet purchases and spending are disabled/);
assert.match(security, /signed webhook verification/);

console.log('Wallet safety checks passed: client access is read-only and token purchases/spending remain disabled until verified payment and order workflows exist.');
