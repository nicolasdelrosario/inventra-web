// Datos y reglas de la muestra ilustrativa de la portada. No consulta ni guarda nada.
export const UNITS_PER_BOX = 6;
export const MIN_STOCK = 48;

const COLUMNS = 6;
const ROWS = 4;
const LEVELS = 2;
const MAX_STOCK = COLUMNS * ROWS * LEVELS * UNITS_PER_BOX;

export type SampleMovement = {
  id: number;
  type: "Entrada" | "Salida";
  reason: string;
  quantity: number;
  balance: number;
};

export const sampleActions = {
  entry: { type: "Entrada", reason: "Compra", quantity: 24 },
  exit: { type: "Salida", reason: "Venta", quantity: -30 },
} as const;

export type SampleAction = keyof typeof sampleActions;

// Del más reciente al más antiguo, como el kardex de la aplicación.
export const initialMovements: SampleMovement[] = [
  { id: 3, type: "Salida", reason: "Daño", quantity: -6, balance: 96 },
  { id: 2, type: "Salida", reason: "Venta", quantity: -18, balance: 102 },
  { id: 1, type: "Entrada", reason: "Compra", quantity: 120, balance: 120 },
];

export function currentBalance(movements: SampleMovement[]) {
  return movements[0]?.balance ?? 0;
}

export function canRegister(balance: number, action: SampleAction) {
  const next = balance + sampleActions[action].quantity;
  return next >= 0 && next <= MAX_STOCK;
}

export function registerMovement(
  movements: SampleMovement[],
  action: SampleAction
): SampleMovement[] {
  const balance = currentBalance(movements);
  if (!canRegister(balance, action)) return movements;

  const movement = sampleActions[action];
  return [
    {
      ...movement,
      id: (movements[0]?.id ?? 0) + 1,
      balance: balance + movement.quantity,
    },
    ...movements,
  ];
}

export type Slot = { column: number; row: number; level: number };

const slots: Slot[] = Array.from(
  { length: COLUMNS * ROWS * LEVELS },
  (_, index) => ({
    column: index % COLUMNS,
    row: Math.floor(index / COLUMNS) % ROWS,
    level: Math.floor(index / (COLUMNS * ROWS)),
  })
);

const depth = ({ column, row }: Slot) => column + row;

export const floorSlots = slots.filter(({ level }) => level === 0);

// El almacén se llena desde el fondo: `order` es el lugar de cada caja en ese
// llenado. El arreglo sigue el orden de dibujo, del fondo hacia el frente.
export const stackedSlots = [...slots]
  .sort(
    (a, b) =>
      depth(a) + a.level * 2.5 - (depth(b) + b.level * 2.5) ||
      a.level - b.level ||
      a.column - b.column
  )
  .map((slot, order) => ({ ...slot, order }))
  .sort((a, b) => depth(a) + a.level - (depth(b) + b.level));

export const warehouseSize = { columns: COLUMNS, rows: ROWS, levels: LEVELS };
