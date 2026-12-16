import assert from 'node:assert/strict';
import fs from 'node:fs';

const create = fs.readFileSync(new URL('../api/create-payment.js', import.meta.url), 'utf8');
const webhook = fs.readFileSync(new URL('../api/webhook.js', import.meta.url), 'utf8');
const legacy = fs.readFileSync(new URL('../api/legacy.js', import.meta.url), 'utf8');
const firebase = fs.readFileSync(new URL('../lib/firebase-rest.js', import.meta.url), 'utf8');

assert.match(create, /PLAN_PRICES/);
assert.match(create, /suppliedAmount !== expectedAmount/);
assert.match(create, /if \(!hasFirebaseSecret\(\)\)/);
assert.match(create, /if \(!stored\.ok\)/);
assert.doesNotMatch(create, /driverPhone/);
assert.match(webhook, /verifyPaymentWebhookData/);
assert.match(webhook, /payment_pending/);
assert.match(webhook, /paidAmount !== expectedAmount/);
assert.doesNotMatch(webhook, /AMOUNT_TO_PLAN/);
assert.match(legacy, /status\(501\)/);
assert.doesNotMatch(legacy, /PROMAX-DRV-88|estimated_eta: '4 phút'|active_rides: 142/);
assert.match(firebase, /if \\(!response\\.ok\\)/);
console.log('payment contract tests: OK');
