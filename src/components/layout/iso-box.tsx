const HALF_WIDTH = 27;
const HALF_DEPTH = 15.6;

type Props = {
  x: number;
  y: number;
  height?: number;
  tone?: "stock" | "inverse" | "empty";
};

const tones = {
  stock: {
    top: "fill-chart-1",
    left: "fill-chart-4",
    right: "fill-chart-2",
  },
  inverse: {
    top: "fill-primary-foreground",
    left: "fill-[color-mix(in_oklab,var(--primary-foreground)_35%,var(--primary))]",
    right: "fill-[color-mix(in_oklab,var(--primary-foreground)_62%,var(--primary))]",
  },
  empty: {
    top: "fill-none stroke-muted-foreground/60",
    left: "fill-none stroke-muted-foreground/60",
    right: "fill-none stroke-muted-foreground/60",
  },
};

/** El cubo del logotipo. `x` e `y` son el centro de su base. */
export function IsoBox({ x, y, height = 26, tone = "stock" }: Props) {
  const top = y - height;
  const { top: topTone, left: leftTone, right: rightTone } = tones[tone];

  return (
    <g strokeWidth={1} strokeLinejoin="round">
      <path
        className={leftTone}
        d={`M${x - HALF_WIDTH} ${top}L${x} ${top + HALF_DEPTH}V${y + HALF_DEPTH}L${x - HALF_WIDTH} ${y}Z`}
      />
      <path
        className={rightTone}
        d={`M${x + HALF_WIDTH} ${top}L${x} ${top + HALF_DEPTH}V${y + HALF_DEPTH}L${x + HALF_WIDTH} ${y}Z`}
      />
      <path
        className={topTone}
        d={`M${x} ${top - HALF_DEPTH}L${x + HALF_WIDTH} ${top}L${x} ${top + HALF_DEPTH}L${x - HALF_WIDTH} ${top}Z`}
      />
    </g>
  );
}
