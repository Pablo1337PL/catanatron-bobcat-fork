import { useEffect, useRef, useState } from "react";
import classnames from "classnames";

import { SQRT3 } from "../utils/coordinates";
import type { GameAction, GameState, TileCoordinate } from "../utils/api.types";
import { NO_PLACES, edgeKey, type Places } from "../utils/highlight";
import Tile from "./Tile";
import Node from "./Node";
import Edge, { toEdgeId, type EdgeId } from "./Edge";
import Robber from "./Robber";

import "./Board.scss";

/**
 * This uses the formulas: W = SQRT3 * size and H = 2 * size.
 * Math comes from https://www.redblobgames.com/grids/hexagons/.
 */
function computeDefaultSize(divWidth: number, divHeight: number): number {
  const numLevels = 6; // 3 rings + 1/2 a tile for the outer water ring
  // divHeight = numLevels * (3h/4) + (h/4), implies:
  const maxSizeThatRespectsHeight = (4 * divHeight) / (3 * numLevels + 1) / 2;
  const correspondingWidth = SQRT3 * maxSizeThatRespectsHeight;
  let size: number;
  if (numLevels * correspondingWidth < divWidth) {
    // thus complete board would fit if we pick size based on height (height is limiting factor)
    size = maxSizeThatRespectsHeight;
  } else {
    // we'll have to decide size based on width.
    const maxSizeThatRespectsWidth = divWidth / numLevels / SQRT3;
    size = maxSizeThatRespectsWidth;
  }
  return size;
}

type BoardProps = {
  width: number;
  height: number;
  buildOnNodeClick: (id: number, action?: GameAction) => React.MouseEventHandler<HTMLDivElement>;
  buildOnEdgeClick: (id: [number, number], action?: GameAction) => React.MouseEventHandler<HTMLDivElement>;
  handleTileClick: (coordinate: TileCoordinate) => void;
  nodeActions?: Record<number, GameAction>;
  edgeActions?: Record<EdgeId, GameAction>;
  replayMode: boolean;
  gameState: GameState;
  isMobile: boolean;
  show: boolean;
  isMovingRobber: boolean;
  robberCoordinates?: Set<string>;
  /** Draw the tile letters A-S (when the server sends them). */
  showLabels?: boolean;
  /** Places lit up for the move pointed at in the log or the analysis. */
  highlight?: Places;
}

export default function Board({
  width,
  height,
  buildOnNodeClick,
  buildOnEdgeClick,
  handleTileClick,
  nodeActions,
  edgeActions,
  replayMode,
  gameState,
  isMobile,
  show,
  isMovingRobber,
  robberCoordinates,
  showLabels = true,
  highlight = NO_PLACES,
}: BoardProps) {
  // TODO: Keep in sync with CSS
  const containerHeight = Math.max(height - 144 - 38 - 64, 240);
  const containerWidth = Math.max(isMobile ? width - 380 : width - 24, 260);
  const center: [number, number] = [containerWidth / 2, containerHeight / 2];
  const size = computeDefaultSize(containerWidth, containerHeight);
  if (!size) {
    return null;
  }
  // Wykrywanie najnowszego rzutu kośćmi i 1.6s podświetlanie pól produkujących surowce
  const [producingNumber, setProducingNumber] = useState<number | null>(null);
  const lastRollIdxRef = useRef<number | null>(null);

  let latestRollIndex = -1;
  let latestRoll: { color: string; dice: [number, number]; sum: number } | null = null;
  for (let i = gameState.action_records.length - 1; i >= 0; i--) {
    const rec = gameState.action_records[i];
    if (rec[0][1] === "ROLL") {
      const dice = rec[1] as [number, number];
      latestRollIndex = i;
      latestRoll = { color: rec[0][0], dice, sum: dice[0] + dice[1] };
      break;
    }
  }

  useEffect(() => {
    if (latestRollIndex < 0 || !latestRoll) {
      lastRollIdxRef.current = null;
      setProducingNumber(null);
      return;
    }
    if (lastRollIdxRef.current !== null && lastRollIdxRef.current !== latestRollIndex) {
      if (latestRoll.sum !== 7) {
        setProducingNumber(latestRoll.sum);
        const timer = window.setTimeout(() => setProducingNumber(null), 4200);
        lastRollIdxRef.current = latestRollIndex;
        return () => window.clearTimeout(timer);
      }
    }
    lastRollIdxRef.current = latestRollIndex;
  }, [latestRollIndex, latestRoll?.sum]);

  const litNodes = new Set(highlight.nodes);
  const litEdges = new Set(highlight.edges.map(edgeKey));
  const litTiles = new Set(highlight.tiles.map((c) => `${c}`));
  const robberKey = `${gameState.robber_coordinate}`;

  const tiles = gameState.tiles.map(({ coordinate, tile, label }) => {
    const isProducing =
      producingNumber !== null &&
      tile.type === "RESOURCE_TILE" &&
      tile.number === producingNumber &&
      `${coordinate}` !== robberKey;
    return (
      <Tile
        key={`${coordinate}`}
        center={center}
        coordinate={coordinate}
        tile={tile}
        label={showLabels ? label : undefined}
        size={size}
        flashing={!!robberCoordinates?.has(`${coordinate}`)}
        highlighted={litTiles.has(`${coordinate}`)}
        producing={isProducing}
        hasRobber={`${coordinate}` === robberKey}
        onClick={
          !isMovingRobber || robberCoordinates?.has(`${coordinate}`)
            ? () => handleTileClick(coordinate)
            : undefined
        }
      />
    );
  });
  const nodes = Object.values(gameState.nodes).map(
    ({ color, building, direction, tile_coordinate, id }) => (
      <Node
        key={id}
        center={center}
        size={size}
        coordinate={tile_coordinate}
        direction={direction}
        building={building}
        color={color}
        flashing={!replayMode && !!nodeActions && id in nodeActions}
        highlighted={litNodes.has(id)}
        onClick={buildOnNodeClick(
          id,
          nodeActions ? nodeActions[id] : undefined
        )}
      />
    )
  );
  const edges = Object.values(gameState.edges).map(
    ({ color, direction, tile_coordinate, id }) => (
      <Edge
        id={`${id[0]},${id[1]}`}
        key={`${id}`}
        center={center}
        size={size}
        coordinate={tile_coordinate}
        direction={direction}
        color={color}
        flashing={!!edgeActions && toEdgeId(id) in edgeActions}
        highlighted={litEdges.has(edgeKey(id))}
        onClick={buildOnEdgeClick(id, edgeActions ? edgeActions[toEdgeId(id)]: undefined)}
      />
    )
  );
  return (
    <div className={classnames("board", { show })}>
      {tiles}
      {edges}
      {nodes}
      <Robber
        center={center}
        size={size}
        coordinate={gameState.robber_coordinate}
      />
    </div>
  );
}
