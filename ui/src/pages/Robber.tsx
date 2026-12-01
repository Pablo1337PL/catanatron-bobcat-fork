import {
  SQRT3,
  tilePixelVector,
  type CubeCoordinate,
} from "../utils/coordinates";

type RobberProps = {
  center: [number, number];
  size: number;
  coordinate: CubeCoordinate;
};

export default function Robber({ center, size, coordinate }: RobberProps) {
  const [centerX, centerY] = center;
  const w = SQRT3 * size;
  const [tileX, tileY] = tilePixelVector(coordinate, size, centerX, centerY);
  const x = tileX - w * 0.27;
  const y = tileY;
  const pawnSize = Math.max(24, size * 0.54);

  return (
    <div
      className="robber-pawn"
      title="Robber"
      style={{
        left: x,
        top: y,
        width: pawnSize,
        height: pawnSize * 1.25,
      }}
    >
      <svg viewBox="0 0 36 46" aria-hidden="true">
        <defs>
          <linearGradient id="robberGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#9aa5b1" />
            <stop offset="55%" stopColor="#616e7c" />
            <stop offset="100%" stopColor="#323f4b" />
          </linearGradient>
        </defs>
        {/* Podstawa pionka */}
        <ellipse cx="18" cy="40" rx="12" ry="4" fill="#1f2933" stroke="#0b0f14" strokeWidth="2.2" />
        {/* Tułów pionka */}
        <path
          d="M8,39 C8,27 11,21 18,21 C25,21 28,27 28,39 Z"
          fill="url(#robberGrad)"
          stroke="#0b0f14"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        {/* Kołnierz */}
        <ellipse cx="18" cy="21" rx="7.5" ry="2.6" fill="#7b8794" stroke="#0b0f14" strokeWidth="2" />
        {/* Głowa pionka */}
        <circle cx="18" cy="12" r="7.5" fill="url(#robberGrad)" stroke="#0b0f14" strokeWidth="2.4" />
      </svg>
    </div>
  );
}
