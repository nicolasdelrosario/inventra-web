import {
  floorSlots,
  type Slot,
  stackedSlots,
  UNITS_PER_BOX,
  warehouseSize,
} from "@/components/layout/inventory-sample";
import { IsoBox } from "@/components/layout/iso-box";
import { cn } from "@/lib/utils";

const PITCH_X = 31;
const PITCH_Y = 17.9;
const LEVEL_HEIGHT = 26;
const WALL_HEIGHT = 72;

const { columns, rows } = warehouseSize;
const ORIGIN_X = rows * PITCH_X + 4;
const ORIGIN_Y = WALL_HEIGHT + 4;
const WIDTH = (columns + rows) * PITCH_X + 8;
const HEIGHT = WALL_HEIGHT + (columns + rows) * PITCH_Y + 12;

/** Esquina del suelo en la proyección isométrica. */
function corner(column: number, row: number, height = 0) {
  return `${ORIGIN_X + (column - row) * PITCH_X} ${
    ORIGIN_Y + (column + row) * PITCH_Y - height
  }`;
}

function center({ column, row, level }: Slot) {
  return {
    x: ORIGIN_X + (column - row) * PITCH_X,
    y: ORIGIN_Y + (column + row + 1) * PITCH_Y - level * LEVEL_HEIGHT,
  };
}

const shelfHeights = [WALL_HEIGHT / 3, (WALL_HEIGHT / 3) * 2, WALL_HEIGHT];

export function InventoryStage({
  balance,
  className,
}: {
  balance: number;
  className?: string;
}) {
  const boxes = balance / UNITS_PER_BOX;

  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      aria-hidden="true"
      className={cn("overflow-visible", className)}
    >
      <g className="fill-none stroke-rule" strokeWidth={1}>
        {shelfHeights.map((height) => (
          <path
            key={height}
            d={`M${corner(0, rows, height)}L${corner(0, 0, height)}L${corner(columns, 0, height)}`}
          />
        ))}
        {Array.from({ length: rows + 1 }, (_, row) => (
          <path
            key={`row-${row}`}
            d={`M${corner(0, row)}L${corner(0, row, WALL_HEIGHT)}`}
          />
        ))}
        {Array.from({ length: columns }, (_, column) => (
          <path
            key={`column-${column}`}
            d={`M${corner(column + 1, 0)}L${corner(column + 1, 0, WALL_HEIGHT)}`}
          />
        ))}
      </g>
      <path
        className="fill-muted stroke-rule"
        strokeWidth={1}
        d={`M${corner(0, 0)}L${corner(columns, 0)}L${corner(columns, rows)}L${corner(0, rows)}Z`}
      />
      {floorSlots.map((slot) => {
        const { x, y } = center(slot);
        return (
          <path
            key={`${slot.column}-${slot.row}`}
            className="fill-background stroke-rule"
            strokeWidth={1}
            d={`M${x} ${y - 13.6}L${x + 23.5} ${y}L${x} ${y + 13.6}L${x - 23.5} ${y}Z`}
          />
        );
      })}
      {stackedSlots.map((slot) => {
        const stored = slot.order < boxes;
        return (
          <g
            key={slot.order}
            style={{ transitionDelay: `${(slot.order % 6) * 45}ms` }}
            className={cn(
              "transition-[opacity,translate] duration-500 ease-out motion-reduce:transition-none",
              stored
                ? "translate-y-0 opacity-100 starting:-translate-y-8 starting:opacity-0"
                : "-translate-y-8 opacity-0"
            )}
          >
            <IsoBox {...center(slot)} />
          </g>
        );
      })}
    </svg>
  );
}
