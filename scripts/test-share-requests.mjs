import fs from 'node:fs';
import assert from 'node:assert/strict';

const endpoint = fs.readFileSync('api/share-requests.js', 'utf8');

assert.ok(endpoint.includes('auth/v1/user'), 'request endpoint must validate the access token');
assert.ok(endpoint.includes('rest/v1/store_members'), 'request endpoint must load the signed-in user\'s store memberships');
assert.ok(endpoint.includes("role:'in.(owner,manager,catalog_manager)'"), 'only destination-capable store roles should be considered');
assert.ok(endpoint.includes("destination_store_id:'in.('+destinationIds.join(',')+')'"), 'requests must be filtered to stores the user manages');
assert.ok(endpoint.includes("if(!destinationIds.length)return res.status(200).json({requests:[]})"), 'users with no managed stores should receive an empty list');
assert.ok(endpoint.includes("status:'eq.pending'"), 'only pending requests should be returned');
assert.ok(endpoint.indexOf('rest/v1/store_members') < endpoint.indexOf('rest/v1/product_share_requests'), 'memberships must be resolved before fetching requests');

console.log('Store request checks passed: only pending requests for stores the signed-in user manages are returned.');
