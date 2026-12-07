import assert from 'node:assert/strict';
import { fillDays, toCsv, imageUrl, parseNumber, problems, toForm, toPayload, trafficLevel } from './lib.ts';

assert.equal(parseNumber('۲۵٫۵'), 25.5);
assert.equal(parseNumber('  '), null);
assert.ok(Number.isNaN(parseNumber('abc')));

const form = toForm({ product_name: 'x', per: 30, sugar: 8, calorie: 130 });
assert.deepEqual(problems(form), {});
assert.ok(problems({ ...form, fat: '5000' }).fat);
assert.ok(problems({ ...form, sugar: 'abc' }).sugar);

const payload = toPayload({ ...form, sugar: '۸', brand: ' ' });
assert.equal(payload.sugar, 8);
assert.equal(payload.brand, null);
assert.ok(!('main_data_status' in payload));

assert.equal(trafficLevel('sugar', 18, 100, false), 'amber');
assert.equal(trafficLevel('sugar', 30, 100, false), 'red');
assert.equal(trafficLevel('sugar', 1, '', false), null);

assert.equal(imageUrl('www.a.ir/x.jpg', 'picture_old', '/api'), 'https://www.a.ir/x.jpg');
assert.equal(imageUrl('1.jpg', 'picture_new', '/api'), '/api/product/image/mainpic/1.jpg');
const days = fillDays([{ date: '2026-03-01', count: 2 }], '2026-03-02', 3);
assert.deepEqual(days.map((d) => [d.date, d.count]), [['2026-02-28', 0], ['2026-03-01', 2], ['2026-03-02', 0]]);
assert.equal(toCsv([['=1+1', 5, 'a"b']]), '\uFEFF"\'=1+1","5","a""b"');
console.log('lib ok');
