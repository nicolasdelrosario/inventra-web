import assert from "node:assert/strict";
import test from "node:test";

import {
  canRegister,
  currentBalance,
  initialMovements,
  MIN_STOCK,
  registerMovement,
  type SampleMovement,
  stackedSlots,
  UNITS_PER_BOX,
} from "../src/components/layout/inventory-sample";

function assertLedger(movements: SampleMovement[]) {
  let balance = 0;
  for (const movement of [...movements].reverse()) {
    balance += movement.quantity;
    assert.equal(movement.balance, balance);
  }
}

test("el kardex de la portada cuadra antes y después de cada movimiento", () => {
  assertLedger(initialMovements);
  const movements = registerMovement(
    registerMovement(initialMovements, "exit"),
    "entry"
  );
  assertLedger(movements);
  assert.equal(movements.length, initialMovements.length + 2);
  assert.equal(currentBalance(movements), 90);
});

test("la muestra se detiene antes de un saldo negativo y pasa por stock bajo", () => {
  let movements = initialMovements;
  while (canRegister(currentBalance(movements), "exit"))
    movements = registerMovement(movements, "exit");

  assert.ok(currentBalance(movements) >= 0);
  assert.ok(currentBalance(movements) < MIN_STOCK);
  assert.equal(registerMovement(movements, "exit"), movements);
});

test("cada saldo posible se dibuja con cajas completas dentro del almacén", () => {
  let movements = initialMovements;
  while (canRegister(currentBalance(movements), "entry"))
    movements = registerMovement(movements, "entry");

  assertLedger(movements);
  for (const { balance } of movements) {
    assert.equal(balance % UNITS_PER_BOX, 0);
    assert.ok(balance / UNITS_PER_BOX <= stackedSlots.length);
  }
  const orders = stackedSlots.map(({ order }) => order).sort((a, b) => a - b);
  assert.deepEqual(orders, [...stackedSlots.keys()]);
});

test("cada caja descansa sobre el suelo o sobre otra guardada antes", () => {
  for (const slot of stackedSlots.filter(({ level }) => level > 0)) {
    const support = stackedSlots.find(
      ({ column, row, level }) =>
        column === slot.column && row === slot.row && level === slot.level - 1
    );
    assert.ok(support && support.order < slot.order);
  }
});
