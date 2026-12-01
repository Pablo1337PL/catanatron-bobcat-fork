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
}: {
  img: string;
  count: number;
  label: string;
  title?: string;
  className: string;
}) {
  return (
    <div
      className={`game-card ${className}`}
      title={title ?? `${count} ${label}`}
      aria-label={`${count} ${label}`}
    >
      <img src={img} alt={label} className="game-card__art" />
      <span className="game-card__count">{count}</span>
    </div>
  );
}

export default function ResourceCards({
  playerState,
  playerKey,
}: {
  playerState: PlayerState;
  playerKey: string;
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
          title={amount("VICTORY_POINT") + " Victory Point Card(s)"}
          className="dev-cards"
        />
      )}
      {!developmentsHidden && amount("KNIGHT") !== 0 && (
        <CardBadge
          img={knightCard}
          count={amount("KNIGHT")}
          label="KN"
          title={amount("KNIGHT") + " Knight Card(s)"}
          className="dev-cards"
        />
      )}
      {!developmentsHidden && amount("MONOPOLY") !== 0 && (
        <CardBadge
          img={monopolyCard}
          count={amount("MONOPOLY")}
          label="MO"
          title={amount("MONOPOLY") + " Monopoly Card(s)"}
          className="dev-cards"
        />
      )}
      {!developmentsHidden && amount("YEAR_OF_PLENTY") !== 0 && (
        <CardBadge
          img={plentyCard}
          count={amount("YEAR_OF_PLENTY")}
          label="YP"
          title={amount("YEAR_OF_PLENTY") + " Year of Plenty Card(s)"}
          className="dev-cards"
        />
      )}
      {!developmentsHidden && amount("ROAD_BUILDING") !== 0 && (
        <CardBadge
          img={roadBuildingCard}
          count={amount("ROAD_BUILDING")}
          label="RB"
          title={amount("ROAD_BUILDING") + " Road Building Card(s)"}
          className="dev-cards"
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
