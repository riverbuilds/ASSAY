function niceMax(n: number): number {
  const magnitude = Math.pow(10, Math.floor(Math.log10(n)));
  const normalized = n / magnitude;
  let niceNormalized: number;
  if (normalized <= 1) niceNormalized = 1;
  else if (normalized <= 2) niceNormalized = 2;
  else if (normalized <= 5) niceNormalized = 5;
  else niceNormalized = 10;
  return niceNormalized * magnitude;
}

function formatBytesShort(bytes: number): string {
  if (bytes >= 1_000_000) {
    const mb = bytes / 1_000_000;
    return `${mb % 1 === 0 ? mb.toFixed(0) : mb.toFixed(1)} MB`;
  }
  return `${Math.round(bytes / 1000)} KB`;
}

interface GaugeProps {
  valueBytes: number;
  benchmarkBytes: number;
}

const WIDTH = 640;
const HEIGHT = 92;
const TRACK_Y = 40;
const TRACK_H = 10;
const MARGIN = 4;
const TRACK_W = WIDTH - MARGIN * 2;

export default function Gauge({ valueBytes, benchmarkBytes }: GaugeProps) {
  const scaleMax = niceMax(Math.max(valueBytes, benchmarkBytes) * 1.15);
  const isOverBenchmark = valueBytes > benchmarkBytes;
  const fillColor = isOverBenchmark ? "var(--color-flag)" : "var(--color-good)";

  const toX = (bytes: number) => MARGIN + (bytes / scaleMax) * TRACK_W;

  const valueX = toX(valueBytes);
  const benchmarkX = toX(benchmarkBytes);
  const labelsCollide = Math.abs(valueX - benchmarkX) < 46;

  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => ({
    x: MARGIN + f * TRACK_W,
    bytes: f * scaleMax,
  }));

  return (
    <div className="w-full">
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        role="img"
        aria-label={`Page weight ${formatBytesShort(
          valueBytes
        )}, compared to the ${formatBytesShort(benchmarkBytes)} benchmark average, on a scale to ${formatBytesShort(
          scaleMax
        )}`}
        className="w-full h-auto overflow-visible"
      >
        {/* track */}
        <rect
          x={MARGIN}
          y={TRACK_Y}
          width={TRACK_W}
          height={TRACK_H}
          rx={2}
          style={{ fill: "var(--color-surface-raised)" }}
        />

        {/* tick marks */}
        {ticks.map((t, i) => (
          <g key={i}>
            <line
              x1={t.x}
              y1={TRACK_Y - 4}
              x2={t.x}
              y2={TRACK_Y + TRACK_H + 4}
              strokeWidth={1}
              style={{ stroke: "var(--color-border)" }}
            />
            <text
              x={i === ticks.length - 1 ? t.x : t.x}
              y={TRACK_Y + TRACK_H + 20}
              textAnchor={i === 0 ? "start" : i === ticks.length - 1 ? "end" : "middle"}
              fontSize={11}
              fontFamily="var(--font-mono)"
              style={{ fill: "var(--color-text-muted)" }}
            >
              {formatBytesShort(t.bytes)}
            </text>
          </g>
        ))}

        {/* filled bar to current value */}
        <rect
          x={MARGIN}
          y={TRACK_Y}
          width={Math.max(0, valueX - MARGIN)}
          height={TRACK_H}
          rx={2}
          style={{ fill: fillColor }}
        />

        {/* benchmark reference line */}
        <line
          x1={benchmarkX}
          y1={TRACK_Y - 10}
          x2={benchmarkX}
          y2={TRACK_Y + TRACK_H + 10}
          strokeWidth={1.5}
          strokeDasharray="3,3"
          style={{ stroke: "var(--color-text-muted)" }}
        />
        <text
          x={benchmarkX}
          y={TRACK_Y - 14}
          textAnchor="middle"
          fontSize={10}
          fontFamily="var(--font-mono)"
          letterSpacing="0.05em"
          style={{ fill: "var(--color-text-muted)" }}
        >
          AVG
        </text>

        {/* current value marker */}
        <polygon
          points={`${valueX},${TRACK_Y + TRACK_H + 2} ${valueX - 5},${TRACK_Y + TRACK_H + 10} ${valueX + 5},${TRACK_Y + TRACK_H + 10}`}
          style={{ fill: fillColor }}
        />
        <text
          x={valueX}
          y={labelsCollide ? TRACK_Y - 28 : TRACK_Y - 14}
          textAnchor="middle"
          fontSize={12}
          fontWeight={600}
          fontFamily="var(--font-mono)"
          style={{ fill: "var(--color-text)" }}
        >
          {formatBytesShort(valueBytes)}
        </text>
      </svg>
    </div>
  );
}
