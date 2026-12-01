import cn from "classnames";

import { tilePixelVector, getNodeDelta, SQRT3, type CubeCoordinate } from "../utils/coordinates";
import type { Building, Color, Direction } from "../utils/api.types";

const PIECE_COLORS: Record<Color, { fill: string; stroke: string }> = {
  RED: { fill: "#e53935", stroke: "#1c0505" },
  BLUE: { fill: "#1e88e5", stroke: "#041527" },
  ORANGE: { fill: "#fb8c00", stroke: "#261200" },
  WHITE: { fill: "#f5f5f5", stroke: "#1a1a1a" },
};

function CitySvg({ fill, stroke }: { fill: string; stroke: string }) {
  return (
    <svg viewBox="0 0 40 38" className="piece-svg" aria-hidden="true">
      <polygon
        points="4,13 13,4 22,13 22,19 36,19 36,34 4,34"
        fill={fill}
        stroke={stroke}
        strokeWidth="3"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function SettlementSvg({ fill, stroke }: { fill: string; stroke: string }) {
  return (
    <svg viewBox="0 0 34 34" className="piece-svg" aria-hidden="true">
      <polygon
        points="5,15 17,4 29,15 29,30 5,30"
        fill={fill}
        stroke={stroke}
        strokeWidth="3"
        strokeLinejoin="round"
      />
    </svg>
  );
}

type BuildingProps<T = Color | null> = {
  color: T;
  building: T extends Color ? Building : null;
  upgrading?: boolean;
};

function Building({ building, color, upgrading }: BuildingProps) {
  const isCity = building === "CITY";
  const type = isCity ? "city" : "settlement";
  const palette = color ? PIECE_COLORS[color] : PIECE_COLORS.WHITE;

  if (upgrading && !isCity) {
    return (
      <div className={cn("piece-wrap", color, type, "is-upgrading")} title={`Upgrade to ${color} city`}>
        <div className="upgrade-base">
          <SettlementSvg fill={palette.fill} stroke={palette.stroke} />
        </div>
        <div className="upgrade-ghost-city">
          <CitySvg fill={palette.fill} stroke="#ffe066" />
        </div>
      </div>
    );
  }

  return (
    <div className={cn("piece-wrap", color, type)} title={`${color} ${type}`}>
      {isCity ? (
        <CitySvg fill={palette.fill} stroke={palette.stroke} />
      ) : (
        <SettlementSvg fill={palette.fill} stroke={palette.stroke} />
      )}
    </div>
  );
}

type NodeProps = {
  center: [number, number];
  size: number;
  coordinate: CubeCoordinate;
  direction: Direction;
  building: Building | null;
  color: Color | null;
  flashing: boolean;
  highlighted?: boolean;
  onClick: React.MouseEventHandler<HTMLDivElement>;
};

export default function Node({
  center,
  size,
  coordinate,
  direction,
  building,
  color,
  flashing,
  highlighted,
  onClick,
}: NodeProps) {
  const [centerX, centerY] = center;
  const w = SQRT3 * size;
  const h = 2 * size;
  const [tileX, tileY] = tilePixelVector(coordinate, size, centerX, centerY);
  const [deltaX, deltaY] = getNodeDelta(direction, w, h);
  const x = tileX + deltaX;
  const y = tileY + deltaY;
  const isCityUpgrade = flashing && color !== null && building === "SETTLEMENT";

  return (
    <div
      className={cn("node", { "can-build": flashing })}
      style={{
        width: size * 0.56,
        height: size * 0.56,
        left: x,
        top: y,
        transform: `translateY(-50%) translateX(-50%)`,
      }}
      onClick={onClick}
    >
      {color && (
        <Building
          building={building}
          color={color}
          upgrading={isCityUpgrade}
        />
      )}
      {flashing && !isCityUpgrade && <div className="pulse"></div>}
      {highlighted && <div className="highlight"></div>}
    </div>
  );
}
