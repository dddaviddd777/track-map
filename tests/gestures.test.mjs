import test from 'node:test';
import assert from 'node:assert/strict';
import { beginGesture } from '../js/gestures.js';

function fingers(span, angle, x = 200) {
  const rad = angle * Math.PI / 180;
  return [-1, 1].map((side, identifier) => ({
    identifier,
    clientX: x + side * span * Math.cos(rad) / 2,
    clientY: 300 + side * span * Math.sin(rad) / 2,
  }));
}

test('ampliar i reduir amb desviacions angulars en tots dos sentits', () => {
  for (const factor of [2, 0.5]) {
    for (const sign of [-1, 1]) {
      const move = beginGesture(fingers(160, 173));
      for (let i = 1; i <= 10; i++) {
        const result = move(fingers(160 * factor ** (i / 10), 173 + sign * i * 1.99));
        assert.deepEqual(result, { zoom: true, rotation: null });
      }
    }
  }
});

test('un gir amb petites variacions de distància no activa el zoom', () => {
  const move = beginGesture(fingers(160, 0));
  assert.deepEqual(move(fingers(163, 11.9)), { zoom: false, rotation: null });
  const onset = move(fingers(165, 12.1));
  assert.ok(onset.rotation > 0 && onset.rotation < 0.2);
  assert.equal(onset.zoom, false);
  assert.deepEqual(move(fingers(145, 90)), { zoom: false, rotation: 90 });
  assert.deepEqual(move(fingers(80, 90)), { zoom: true, rotation: 90 });
});

test('el gir durant el zoom comença progressivament i permet rectificar', () => {
  const move = beginGesture(fingers(110, 0));
  assert.deepEqual(move(fingers(150, -8)), { zoom: true, rotation: null });
  assert.deepEqual(move(fingers(198, -19.9)), { zoom: true, rotation: null });
  const onset = move(fingers(205, -20.1));
  assert.ok(onset.rotation < 0 && onset.rotation > -0.2);
  for (const [span, degrees] of [[220, -90], [210, -5]]) {
    const result = move(fingers(span, degrees));
    assert.equal(result.zoom, true);
    assert.ok(Math.abs(result.rotation - degrees) < 1e-6);
  }
});

test('el desplaçament previ dels dos dits no treu la prioritat al zoom', () => {
  const move = beginGesture(fingers(160, 0));
  assert.equal(move(fingers(160, 1, 215)).zoom, true);
  move(fingers(185, 2, 216));
  assert.deepEqual(move(fingers(310, 18, 220)), { zoom: true, rotation: null });
});

test('acostar molt els dits i tornar a separar-los no genera un gir fals', () => {
  const move = beginGesture(fingers(130, 0));
  for (const [span, angle] of [[85, 6], [25, 45], [5, -110], [32, -40], [80, -39]]) {
    assert.deepEqual(move(fingers(span, angle)), { zoom: true, rotation: null });
  }
});

test('travessar els 180°, invertir l’ordre dels dits i completar una volta', () => {
  const move = beginGesture(fingers(150, 175));
  assert.equal(move(fingers(150, -177).reverse()).rotation, null);
  for (const degrees of [90, 180, 270, 360]) {
    const result = move(fingers(150, 175 + degrees).reverse());
    assert.ok(Math.abs(result.rotation - degrees) < 1e-6);
    assert.equal(result.zoom, false);
  }
});
