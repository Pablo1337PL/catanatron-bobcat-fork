import cn from "classnames";
import Paper from "@mui/material/Paper";

import "./Tile.scss";
import brickTile from "../assets/tile_brick.svg";
import desertTile from "../assets/tile_desert.svg";
import grainTile from "../assets/tile_wheat.svg";
import lumberTile from "../assets/tile_wood.svg";
import oreTile from "../assets/tile_ore.svg";
import woolTile from "../assets/tile_sheep.svg";
import port3to1 from "../assets/ports/port_3to1.svg";
import portWood from "../assets/ports/port_wood.svg";
import portBrick from "../assets/ports/port_brick.svg";
import portSheep from "../assets/ports/port_sheep.svg";
import portWheat from "../assets/ports/port_wheat.svg";
import portOre from "../assets/ports/port_ore.svg";
import { SQRT3, tilePixelVector } from "../utils/coordinates";
import {
  type Direction,
  type ResourceCard,
  type Tile,
} from "../utils/api.types";

type NumberTokenProps = {
  number: number;
  className?: string;
  style?: Partial<React.CSSProperties>;
  flashing?: boolean;
};

export function NumberToken({
  number,
  className,
  style,
  flashing,
}: NumberTokenProps) {
  return (
    <Paper
      elevation={4}
      className={cn("number-token", className, {
        flashing: flashing,
        "number-token-red": number === 6 || number === 8,
      })}
      style={style}
    >
      <div className="token-num">{number}</div>
      <div className="pips">{numberToPips(number)}</div>
    </Paper>
  );
}

const numberToPips = (number: number) => {
  switch (number) {
    case 2:
    case 12:
      return "•";
    case 3:
    case 11:
      return "••";
    case 4:
    case 10:
      return "•••";
    case 5:
    case 9:
      return "••••";
    case 6:
    case 8:
      return "•••••";
    default:
      return "";
  }
};

const RESOURCES: { [K in ResourceCard]: string } = {
  BRICK: brickTile,
  SHEEP: woolTile,
  ORE: oreTile,
  WOOD: lumberTile,
  WHEAT: grainTile,
} as const;

const PORT_ICONS: { [K in ResourceCard]: string } = {
  BRICK: portBrick,
  SHEEP: portSheep,
  ORE: portOre,
  WOOD: portWood,
  WHEAT: portWheat,
} as const;

type PierSpec = { angle: number; length: number };

const EDGE_ANGLES_DEG: Record<Direction, number> = {
  EAST: 0,
  SOUTHEAST: 60,
  SOUTHWEST: 120,
  WEST: 180,
  NORTHWEST: -120,
  NORTHEAST: -60,
  NORTH: -90,
  SOUTH: 90,
};

const calculatePortGeometry = (
  direction: Direction,
  size: number
): { x: number; y: number; piers: [PierSpec, PierSpec] } => {
  const deg = EDGE_ANGLES_DEG[direction] ?? 0;
  const rad = (deg * Math.PI) / 180;

  // Środek żetonu portu cofnięty lekko na wodę od krawędzi lądu
  const badgeDist = size * 0.44;
  const bx = Math.cos(rad) * badgeDist;
  const by = Math.sin(rad) * badgeDist;

  // Dwa wierzchołki krawędzi heksa wodnego od strony lądu (kąty ±30° od normalnej krawędzi, promień = size)
  const v1Rad = ((deg - 30) * Math.PI) / 180;
  const v2Rad = ((deg + 30) * Math.PI) / 180;
  const v1x = Math.cos(v1Rad) * size;
  const v1y = Math.sin(v1Rad) * size;
  const v2x = Math.cos(v2Rad) * size;
  const v2y = Math.sin(v2Rad) * size;

  const pierTo = (vx: number, vy: number): PierSpec => {
    const dx = vx - bx;
    const dy = vy - by;
    return {
      angle: (Math.atan2(dy, dx) * 180) / Math.PI,
      length: Math.hypot(dx, dy),
    };
  };

  return {
    x: bx,
    y: by,
    piers: [pierTo(v1x, v1y), pierTo(v2x, v2y)],
  };
};

const Port = ({
  resource,
  style,
  piers,
}: {
  resource: ResourceCard | null;
  style: Partial<React.CSSProperties>;
  piers: [PierSpec, PierSpec];
}) => {
  const isTwoToOne = resource !== null && resource in PORT_ICONS;
  const label = isTwoToOne ? `2:1 ${resource}` : "3:1";
  const icon = isTwoToOne ? PORT_ICONS[resource] : port3to1;

  return (
    <div className="port-wrapper" style={style} title={`Port ${label}`}>
      {piers.map((pier, idx) => (
        <div
          key={idx}
          className="port-pier"
          style={{
            width: pier.length,
            transform: `translateY(-50%) rotate(${pier.angle}deg)`,
          }}
        />
      ))}
      <img src={icon} alt={label} className="port-badge" />
    </div>
  );
};

type TileProps = {
  center: any;
  coordinate: any;
  tile: Tile;
  size: any;
  onClick?: React.MouseEventHandler<HTMLDivElement>;
  flashing: boolean;
  highlighted?: boolean;
  producing?: boolean;
  hasRobber?: boolean;
  /** The tile's board letter, A-S, drawn in its upper-left corner. */
  label?: string;
};

export default function Tile({
  center,
  coordinate,
  tile,
  size,
  onClick,
  flashing,
  highlighted,
  producing,
  hasRobber,
  label,
}: TileProps) {
  const w = SQRT3 * size;
  const h = 2 * size;
  const [centerX, centerY] = center;
  const [x, y] = tilePixelVector(coordinate, size, centerX, centerY);

  let contents;
  let resourceTile;
  if (tile.type === "RESOURCE_TILE") {
    contents = <NumberToken number={tile.number} flashing={flashing} />;
    resourceTile = RESOURCES[tile.resource];
  } else if (tile.type === "DESERT") {
    resourceTile = desertTile;
  } else if (tile.type === "PORT") {
    const { x, y, piers } = calculatePortGeometry(tile.direction, size);
    contents = (
      <Port
        resource={tile.resource}
        style={{ left: x, top: y }}
        piers={piers}
      />
    );
  }

  return (
    <div
      key={coordinate}
      className={cn("tile", { highlighted, producing, "has-robber": hasRobber, "robber-target": flashing })}
      style={{
        left: x - w / 2,
        top: y - h / 2,
        width: w,
        height: h,
        backgroundImage: resourceTile ? `url("${resourceTile}")` : undefined,
        backgroundSize: "contain",
        backgroundRepeat: "no-repeat",
      }}
      onClick={onClick}
    >
      {contents}
      {label && (
        <div
          className="tile-label"
          style={{ left: 0.27 * w, top: 0.3 * h, fontSize: 0.28 * size }}
        >
          {label}
        </div>
      )}
    </div>
  );
}
