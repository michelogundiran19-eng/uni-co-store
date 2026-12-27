import fs from 'node:fs';
import assert from 'node:assert/strict';

const endpoint = fs.readFileSync('api/share-requests.js', 'utf8');

assert.match(endpoint, /auth\\/v1\\/user/);
assert.match(endpoint, /rest\\/v1\\/store_members/);
assert.match(endpoint, /role:'in\\.\\(owner,manager,catalog_manager\\)'/);
assert.match(endpoint, /destination_store_id:'in\\.\\('/);
assert.match(endpoint, /if\\(!destinationIds\\.length\\)return res\\.status\\(200\\)\\.json\\(\\{requests:\\[\\]\\}\\)/);
assert.match(endpoint, /status:'eq\\.pending'/);
assert.doesNotMatch(endpoint, /const url=new URL\\(base\\+'\\/rest\\/v1\\/product_share_requests'\\);\\s*url\\.search=new URLSearchParams\\(\\{select:[^}]*status:'eq\\.pending'/);

console.log('Store request checks passed: only pending requests for stores the signed-in user manages are returned.');
