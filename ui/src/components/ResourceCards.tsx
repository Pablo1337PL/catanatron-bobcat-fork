import { type Card, type PlayerState } from "../utils/api.types";

import woodCard from "../assets/cards/card_wood.svg";
import brickCard from "../assets/cards/card_brick.svg";
import sheepCard from "../assets/cards/card_sheep.svg";
import wheatCard from "../assets/cards/card_wheat.svg";
import oreCard from "../assets/cards/card_ore.svg";
import knightCard from "../assets/cards/card_knight.svg";
import monopolyCard from "../assets/cards/card_monopoly.svg";
import plentyCard from "../assets/cards/card_year_of_plenty.svg";
import roadBuildingCard from "../assets/cards/card_road_building.svg";
import vpCard from "../assets/cards/card_victory_point.svg";
import hiddenResCard from "../assets/cards/card_back_resource.svg";
import hiddenDevCard from "../assets/cards/card_back_dev.svg";

import "./PlayerStateBox.scss";

function CardBadge({
  img,
  count,
  label,
  title,
  className,
  onClick,
  playable,
}: {
  img: string;
  count: number;
  label: string;
  title?: string;
  className: string;
  onClick?: () => void;
  playable?: boolean;
}) {
  return (
    <div
      className={`game-card ${className}`}
      title={title ?? `${count} ${label}`}
      aria-label={`${count} ${label}`}
      onClick={
        playable
          ? (e) => {
              e.stopPropagation();
              onClick?.();
            }
          : undefined
      }
      role={playable ? "button" : undefined}
      tabIndex={playable ? 0 : undefined}
      style={
        playable
          ? {
              cursor: "pointer",
              outline: "2px solid #ffd54f",
              boxShadow: "0 0 8px rgba(255, 213, 79, 0.75)",
              borderRadius: "6px",
            }
          : undefined
      }
    >
      <img src={img} alt={label} className="game-card__art" />
      <span className="game-card__count">{count}</span>
    </div>
  );
}

type PlayableDevCard = "KNIGHT" | "MONOPOLY" | "YEAR_OF_PLENTY" | "ROAD_BUILDING";

export default function ResourceCards({
  playerState,
  playerKey,
  playableDevCards,
  onDevCardClick,
}: {
  playerState: PlayerState;
  playerKey: string;
  playableDevCards?: Set<string>;
  onDevCardClick?: (card: PlayableDevCard) => void;
}) {
  const amount = (card: Card) => playerState[`${playerKey}_${card}_IN_HAND`];
  const developments =
    playerState[`${playerKey}_NUM_DEVELOPMENT_CARDS_IN_HAND`] ?? 0;

  if (amount("WOOD") === undefined) {
    return (
      <FaceDownCards
        resources={playerState[`${playerKey}_NUM_RESOURCES_IN_HAND`] ?? 0}
        developments={developments}
      />
    );
  }
  const developmentsHidden = amount("KNIGHT") === undefined;

  return (
    <div className="resource-cards" title="Resource Cards">
      {amount("WOOD") !== 0 && (
        <CardBadge
          img={woodCard}
          count={amount("WOOD")}
          label="Wood"
          className="wood-cards"
        />
      )}
      {amount("BRICK") !== 0 && (
        <CardBadge
          img={brickCard}
          count={amount("BRICK")}
          label="Brick"
          className="brick-cards"
        />
      )}
      {amount("SHEEP") !== 0 && (
        <CardBadge
          img={sheepCard}
          count={amount("SHEEP")}
          label="Sheep"
          className="sheep-cards"
        />
      )}
      {amount("WHEAT") !== 0 && (
        <CardBadge
          img={wheatCard}
          count={amount("WHEAT")}
          label="Wheat"
          className="wheat-cards"
        />
      )}
      {amount("ORE") !== 0 && (
        <CardBadge
          img={oreCard}
          count={amount("ORE")}
          label="Ore"
          className="ore-cards"
        />
      )}
      <div className="separator" />
      {developmentsHidden && <FaceDownDevelopmentCards count={developments} />}
      {!developmentsHidden && amount("VICTORY_POINT") !== 0 && (
        <CardBadge
          img={vpCard}
          count={amount("VICTORY_POINT")}
          label="VP"
          title={
            amount("VICTORY_POINT") +
            " Victory Point(s) — +1 hidden VP toward winning"
          }
          className="dev-cards"
        />
      )}
      {!developmentsHidden && amount("KNIGHT") !== 0 && (
        <CardBadge
          img={knightCard}
          count={amount("KNIGHT")}
          label="KN"
          title={
            amount("KNIGHT") +
            " Knight — Move the robber and steal 1 card (counts toward Largest Army)" +
            (onDevCardClick && playableDevCards?.has("KNIGHT")
              ? " [Click to play]"
              : "")
          }
          className="dev-cards"
          playable={Boolean(onDevCardClick && playableDevCards?.has("KNIGHT"))}
          onClick={() => onDevCardClick?.("KNIGHT")}
        />
      )}
      {!developmentsHidden && amount("MONOPOLY") !== 0 && (
        <CardBadge
          img={monopolyCard}
          count={amount("MONOPOLY")}
          label="MO"
          title={
            amount("MONOPOLY") +
            " Monopoly — Name 1 resource; take all of it from opponents" +
            (onDevCardClick && playableDevCards?.has("MONOPOLY")
              ? " [Click to play]"
              : "")
          }
          className="dev-cards"
          playable={Boolean(onDevCardClick && playableDevCards?.has("MONOPOLY"))}
          onClick={() => onDevCardClick?.("MONOPOLY")}
        />
      )}
      {!developmentsHidden && amount("YEAR_OF_PLENTY") !== 0 && (
        <CardBadge
          img={plentyCard}
          count={amount("YEAR_OF_PLENTY")}
          label="YP"
          title={
            amount("YEAR_OF_PLENTY") +
            " Year of Plenty — Take any 2 resources from the bank" +
            (onDevCardClick && playableDevCards?.has("YEAR_OF_PLENTY")
              ? " [Click to play]"
              : "")
          }
          className="dev-cards"
          playable={Boolean(
            onDevCardClick && playableDevCards?.has("YEAR_OF_PLENTY")
          )}
          onClick={() => onDevCardClick?.("YEAR_OF_PLENTY")}
        />
      )}
      {!developmentsHidden && amount("ROAD_BUILDING") !== 0 && (
        <CardBadge
          img={roadBuildingCard}
          count={amount("ROAD_BUILDING")}
          label="RB"
          title={
            amount("ROAD_BUILDING") +
            " Road Building — Build 2 roads for free" +
            (onDevCardClick && playableDevCards?.has("ROAD_BUILDING")
              ? " [Click to play]"
              : "")
          }
          className="dev-cards"
          playable={Boolean(
            onDevCardClick && playableDevCards?.has("ROAD_BUILDING")
          )}
          onClick={() => onDevCardClick?.("ROAD_BUILDING")}
        />
      )}
    </div>
  );
}

function FaceDownCards({
  resources,
  developments,
}: {
  resources: number;
  developments: number;
}) {
  return (
    <div className="resource-cards" title="Resource Cards">
      {resources !== 0 && (
        <CardBadge
          img={hiddenResCard}
          count={resources}
          label="Hidden Resource"
          title={resources + " Resource Card(s), face down"}
          className="hidden-cards"
        />
      )}
      <FaceDownDevelopmentCards count={developments} />
    </div>
  );
}

function FaceDownDevelopmentCards({ count }: { count: number }) {
  if (count === 0) {
    return null;
  }
  return (
    <CardBadge
      img={hiddenDevCard}
      count={count}
      label="DEV"
      title={count + " Development Card(s), face down"}
      className="dev-cards"
    />
  );
}
