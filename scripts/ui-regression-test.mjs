import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const html = read('index.html');
const sw = read('sw.js');
const map = read('js/map.js');
const tracking = read('js/modules/vehicle-tracking-controller.js');
const premium = read('js/driver/03-premium-ui.js');
const core = read('js/driver/00-core-runtime.js');
const cockpit = read('js/modules/cockpit.js');
const cockpitInline = read('js/driver/22-cockpit-inline.js');
const gpsBoost = read('js/modules/gps-boost.js');
const gpsBoostInline = read('js/driver/15-gps-boost-inline.js');
const dashboard = read('js/modules/driver-dashboard.js');
const dashboardCss = read('css/driver-dashboard.css');
const cleanFix = read('js/driver/01-clean-fix.js');
const overrides = read('css/driver-overrides.css');
const history = read('js/driver/26-history-pro.js');
const unify = read('js/driver/17-unify.js');
const antiFraud = read('js/driver/18-anti-fraud.js');
const gpsGuide = read('js/driver/28-gps-guide.js');
const opsStability = read('js/modules/ops-stability.js');
const gpsDual = read('js/driver/25-gps-dual.js');
const locationCore = read('js/location-core.js');
const ev = read('js/driver/06-ev.js');
const careAI = read('js/modules/promax-care-ai.js');
const careApi = read('api/ai-care.js');
const aiRegistry = read('js/modules/ai-registry.js');
const aiCopilot = read('js/modules/ai-copilot-v4.js');

assert.match(html, /<script src="js\/map\.js(?:\?v=[^\"]+)?"><\/script>/);
assert.match(html, /vehicle-tracking-controller\.js(?:\?v=[^\"]+)?/);
assert.match(html, /01-clean-fix\.js(?:\?v=[^\"]+)?/);
assert.match(html, /driver-overrides\.css(?:\?v=[^\"]+)?/);
assert.match(html, /<script src="js\/driver\/03-premium-ui\.js(?:\?v=[^\"]+)?"><\/script>/);
assert.match(html, /<script src="js\/driver\/00-core-runtime\.js(?:\?v=[^\"]+)?"><\/script>/);
assert.match(html, /driver-dashboard\.css(?:\?v=[^\"]+)?/);
assert.match(html, /driver-dashboard\.js(?:\?v=[^\"]+)?/);
assert.match(html, /17-unify\.js(?:\?v=[^\"]+)?/);
assert.match(html, /18-anti-fraud\.js(?:\?v=[^\"]+)?/);
assert.match(html, /26-history-pro\.js(?:\?v=[^\"]+)?/);
assert.match(html, /28-gps-guide\.js(?:\?v=[^\"]+)?/);
assert.match(html, /ops-stability\.js(?:\?v=[^\"]+)?/);
assert.doesNotMatch(map, /basemaps\.cartocdn\.com|cartodb/i);
assert.doesNotMatch(cockpit, /basemaps\.cartocdn\.com|cartodb/i);
assert.doesNotMatch(cockpitInline, /basemaps\.cartocdn\.com|cartodb/i);
assert.match(map, /tile\.openstreetmap\.org/);
assert.match(map, /OpenStreetMap contributors/);
assert.equal((map.match(/L\.map\(/g) || []).length, 1, 'map.js must have one Leaflet map owner');
assert.match(map, /setVehicleMarker/);
assert.match(map, /vehicleMarker\.setLatLng/);
assert.match(map, /Không tạo marker mới/);
assert.match(tracking, /toggleFollow/);
assert.match(tracking, /updateMapCamera/);
assert.match(tracking, /onCoreAcceptedPosition/);
assert.match(tracking, /state\.isFollowing/);
assert.match(tracking, /speed > 2/);
assert.match(tracking, /updateMarker/);
assert.match(tracking, /THEO XE/i);
assert.match(overrides, /\.vehicle-follow-button/);
assert.match(overrides, /\.gps-debug-panel/);

// Premium nav phải hỗ trợ cả nhãn tiếng Việt và tiếng Anh.
assert.match(premium, /<svg viewBox=/);
assert.match(premium, /trang chu/);
assert.match(premium, /history/);
assert.match(premium, /nav-ico svg/);
assert.doesNotMatch(premium, /return key \? ICONS\[key\] : .*fa-circle/);

// Chỉ GPS core được phép chạy watcher chính.
assert.doesNotMatch(gpsBoost, /watchPosition\s*\(/);
assert.doesNotMatch(gpsBoostInline, /watchPosition\s*\(/);
assert.doesNotMatch(cleanFix, /watchPosition\s*\(/);
assert.doesNotMatch(cleanFix, /L\.marker\s*\(/);
assert.match(overrides, /\.sm-pulse-ring\{/);
assert.match(overrides, /animation:\s*smPulseRingAnim/);
assert.doesNotMatch(cockpit, /if\s*\(navigator\.geolocation\)\s*\{\s*navigator\.geolocation\.watchPosition/);
assert.doesNotMatch(cockpitInline, /if\s*\(navigator\.geolocation\)\s*\{\s*navigator\.geolocation\.watchPosition/);
assert.doesNotMatch(antiFraud, /navigator\.geolocation\.(getCurrentPosition|watchPosition)\s*\(/);
assert.doesNotMatch(gpsGuide, /navigator\.geolocation\.(getCurrentPosition|watchPosition)\s*\(/);
assert.doesNotMatch(gpsDual, /navigator\.geolocation\.(getCurrentPosition|watchPosition)\s*\(/);
assert.doesNotMatch(locationCore, /navigator\.geolocation\.watchPosition\s*\(/);
assert.doesNotMatch(ev, /navigator\.geolocation\.watchPosition\s*\(/);
assert.match(core, /enableHighAccuracy:\s*true/);
assert.match(core, /maximumAge:\s*0/);
assert.match(core, /ACCURACY_MAX = 300/);
assert.match(core, /Gần đúng/);
assert.match(core, /VehicleTrackingController && typeof window\.VehicleTrackingController\.updateVehiclePosition/);
assert.match(core, /VehicleTrackingController\.updateVehiclePosition\(latitude, longitude, \{/);

// Service worker phải xóa cache cũ và không precache Carto/API key cũ.
assert.match(sw, /taxi-promax-v10-20261216-core-security/);

// Bố cục compact: GPS/Online giữ ở vị trí gốc, thuê bao và chẩn đoán nằm trong menu.
assert.match(dashboard, /removeOldHomeCards/);
assert.doesNotMatch(dashboard, /className\s*=\s*['"]pmx-home-dashboard/);
assert.doesNotMatch(dashboard, /className\s*=\s*['"]pmx-subscription-card/);
assert.match(dashboard, /pmxDiagnosticsMenuItem/);
assert.match(dashboard, /Gói thuê bao tháng/);
assert.match(dashboardCss, /pmx-diagnostic-sheet/);
assert.doesNotMatch(sw, /basemaps\.cartocdn\.com|CARTODB TILES/i);

// Các lỗi vận hành trong video phải có guard rõ ràng.
assert.match(history, /Local-first/);
assert.match(history, /mergeRows/);
assert.match(unify, /tripBusy/);
assert.doesNotMatch(unify, /Đã chuyển khoản\? Hệ thống kích hoạt trong ~1 phút/);
assert.match(opsStability, /subscriptionActive/);
assert.match(opsStability, /hideFinishedTripUi/);
assert.match(opsStability, /trip:completed/);
assert.match(html, /js\/driver\/25-gps-dual\.js(?:\?v=[^\"]+)?/);
assert.match(html, /js\/modules\/gps-boost\.js/);
assert.match(html, /js\/modules\/driver-dashboard\.js(?:\?v=[^\"]+)?/);
assert.match(html, /js\/modules\/ops-stability\.js(?:\?v=[^\"]+)?/);
assert.match(html, /js\/modules\/ai-registry\.js(?:\?v=[^\"]+)?/);
assert.match(html, /js\/modules\/promax-care-ai\.js(?:\?v=[^\"]+)?/);
assert.match(aiRegistry, /claim/);
assert.match(aiRegistry, /PromaxAIRegistry/);
assert.match(aiCopilot, /single owner/);
assert.doesNotMatch(aiCopilot, /navigator\.geolocation\.watchPosition\s*\(/);
assert.match(careAI, /\/api\/ai-care/);
assert.match(careAI, /Care AI hỗ trợ/);
assert.match(careApi, /module\.exports|export default|handler/);
assert.match(html, /Gói thuê bao tháng|driver-dashboard/);
assert.doesNotMatch(html, /js\/\\u200bops-stability\.js/);

console.log('ui regression tests: OK');
