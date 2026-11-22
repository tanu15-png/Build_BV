import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import references from '../src/data/menuImageReferences.json' with { type: 'json' };
import { showMenuImage } from '../src/utils/menuRules.js';
import { menuPhoto } from '../src/services/menuPhotos.js';
import { canteenActiveOrderFirst } from '../src/utils/orderRules.js';

test('paid orders outrank newer incoming requests and payment timers; each group stays newest first', () => {
  const order = (id, day, extra) => ({ id, createdAt: `2026-11-${day}T10:00:00Z`, status: 'ACCEPTED', executionMode: 'RAZORPAY_TEST', paymentStatus: 'AWAITING_PAYMENT', ...extra });
  const rows = [order('timer-new', 15), order('paid-old', 12, { paymentStatus: 'PAID' }), order('incoming', 14, { status: 'RECEIVED' }), order('paid-new', 14, { paymentStatus: 'PAID' }), order('timer-old', 13)];
  assert.deepEqual(rows.sort(canteenActiveOrderFirst).map(x => x.id), ['paid-new', 'paid-old', 'incoming', 'timer-new', 'timer-old']);
});
test('all reviewed menu references have real, bounded WebP files; owner uploads and later URL edits take precedence', () => {
  assert.equal(Object.keys(references).length, 267);
  for (const [name, ref] of Object.entries(references)) {
    const file = new URL('../public' + ref.image, import.meta.url);
    assert(statSync(file).size < 250000, name);
    assert.equal(readFileSync(file).toString('ascii', 0, 4), 'RIFF', name);
    assert.equal(menuPhoto({ name, imageRef: ref.replacesImageRef }).image, ref.image);
    assert.equal(menuPhoto({ name, imageRef: '/banners/images/new-photo' }).image, '/api/v1/student/banners/images/new-photo');
  }
  assert.equal(menuPhoto({ name: 'Aloo Patties', imageRef: 'https://owner.example/new-photo.jpg' }).image, 'https://owner.example/new-photo.jpg');
  assert.equal(menuPhoto({ name: 'New dish' }).image, '/food-placeholder.svg');
});

test('combos display complete generated illustrations while owner uploads take precedence', () => {
  for (const [name, mainDish] of [['Farm Fresh Pizza Combo', 'farm fresh pizza'], ['Cheese Veggie Burger Combo', 'cheese veggie burger'], ['Veg Cheese Grilled Sandwich Combo', 'veg cheese grilled sandwich'], ['Roll and Coke Combo', 'mix veg roll'], ['South Indian Platter', 'masala dosa'], ['Mix Chocolate Waffle Combo', 'mix chocolate waffle'], ['Belgian Dark Chocolate Waffle Combo', 'belgian dark chocolate waffle'], ['Oreo KitKat Waffle Combo', 'oreo kitkat waffle'], ['Triple Chocolate Waffle Combo', 'triple chocolate waffle']]) {
    const item = {name, category: 'Combos'};
    const photo = menuPhoto(item);
    assert.match(photo.image, /^\/menu-images\/generated-combo-/);
    assert.notEqual(photo.image, references[mainDish].image);
    assert.equal(references[name.toLowerCase()].kind, 'AI-generated complete combo illustration');
    assert.equal(photo.illustrative, true);
    assert.equal(showMenuImage({...item, ...photo}), true);
    assert.equal(menuPhoto({...item, imageRef: 'https://owner.example/combo.jpg'}).image, 'https://owner.example/combo.jpg');
  }
  assert.equal(showMenuImage({category: 'Combos', ...menuPhoto({name: 'Unknown combo'})}), false);
});
