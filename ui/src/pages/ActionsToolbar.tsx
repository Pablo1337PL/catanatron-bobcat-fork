import React, {
  useState,
  useRef,
  useEffect,
  useContext,
  useCallback,
} from "react";
import memoize from "fast-memoize";
import { Button } from "@mui/material";
import ChevronLeftIcon from "@mui/icons-material/ChevronLeft";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import AccountBalanceIcon from "@mui/icons-material/AccountBalance";
import BuildIcon from "@mui/icons-material/Build";
import NavigateNextIcon from "@mui/icons-material/NavigateNext";
import MenuItem from "@mui/material/MenuItem";
import ClickAwayListener from "@mui/material/ClickAwayListener";
import Grow from "@mui/material/Grow";
import Paper from "@mui/material/Paper";
import Popper from "@mui/material/Popper";
import MenuList from "@mui/material/MenuList";
import SimCardIcon from "@mui/icons-material/SimCard";
import { useParams } from "react-router-dom";

import Hidden from "../components/Hidden";
import Prompt from "../components/Prompt";
import ResourceCards from "../components/ResourceCards";
import ResourceSelector from "../components/ResourceSelector";
import DiscardPlannerDialog from "../components/DiscardPlannerDialog";
import { displayedGameState, store } from "../store";
import ACTIONS from "../actions";
import type { GameAction, ResourceCard } from "../utils/api.types"; // Add GameState to the import, adjust path if needed
import { getHumanColor, playerKey } from "../utils/stateUtils";
import { postAction } from "../utils/apiClient";
import { humanizeTradeAction } from "../utils/promptUtils";
import { useDiscardBatchSubmission } from "../hooks/useDiscardBatchSubmission";

import "./ActionsToolbar.scss";
import { useSnackbar } from "notistack";
import { dispatchSnackbar } from "../components/Snackbar";

const RESOURCE_ORDER: ResourceCard[] = [
  "WOOD",
  "BRICK",
  "SHEEP",
  "WHEAT",
  "ORE",
];

const RESOURCE_COLORS: Record<string, string> = {
  WOOD: "#43c65e",
  BRICK: "#ff6b6b",
  SHEEP: "#8be28b",
  WHEAT: "#f0c441",
  ORE: "#b8c7d9",
};

function colorizeTradeLabel(label: string) {
  const parts = label.split(/\s*(?:=>|->)\s*/);
  if (parts.length !== 2) return label;
  const colorPart = (part: string) => {
    const tokens = part.split(" ");
    return tokens.map((tok, idx) => {
      const color = RESOURCE_COLORS[tok];
      return color ? (
        <span key={idx} style={{ color, fontWeight: 700 }}>
          {tok}{idx < tokens.length - 1 ? " " : ""}
        </span>
      ) : (
        <span key={idx}>{tok}{idx < tokens.length - 1 ? " " : ""}</span>
      );
    });
  };
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
      <span>{colorPart(parts[0])}</span>
      <span style={{ color: "#8b949e" }}>→</span>
      <span>{colorPart(parts[1])}</span>
    </span>
  );
}

function PlayButtons() {
  const { gameId } = useParams();
  if (!gameId) {
    console.error("Game ID is not found in URL parameters.");
    return null;
  }
  const { state, dispatch } = useContext(store);
  const { enqueueSnackbar, closeSnackbar } = useSnackbar();
  const [resourceSelectorOpen, setResourceSelectorOpen] = useState(false);
  const [discardPlannerOpen, setDiscardPlannerOpen] = useState(false);
  const { isSubmitting, submitDiscardBatch } = useDiscardBatchSubmission();

  const carryOutAction = useCallback(
    memoize((action?: GameAction) => async () => {
      const gameState = await postAction(gameId, action);
      dispatch({ type: ACTIONS.SET_VIEWED_STATE, data: null });
      dispatch({ type: ACTIONS.SET_GAME_STATE, data: gameState });
      dispatchSnackbar(enqueueSnackbar, closeSnackbar, gameState);
    }),
    [enqueueSnackbar, closeSnackbar],
  );

  const gameState = displayedGameState(state);
  const {
    isPlayingMonopoly,
    isPlayingYearOfPlenty,
    isRoadBuilding,
  } = state;
  if (gameState === null) {
    return null;
  }
  const key = playerKey(gameState, gameState.current_color);
  const isRoll =
    gameState.current_prompt === "PLAY_TURN" &&
    !gameState.player_state[`${key}_HAS_ROLLED`];
  const isDiscard = gameState.current_prompt === "DISCARD";
  const isMoveRobber = gameState.current_prompt === "MOVE_ROBBER";
  const isPlayingDevCard =
    isPlayingMonopoly || isPlayingYearOfPlenty || isRoadBuilding;
  const playableDevCardTypes = new Set(
    gameState.current_playable_actions
      .filter((action) => action[1].startsWith("PLAY"))
      .map((action) => action[1]),
  );
  const humanColor = getHumanColor(gameState);
  const discardActionType =
    gameState.current_playable_actions.find(
      (action) => action[1] === "DISCARD_RESOURCE",
    )?.[1] ?? "DISCARD_RESOURCE";
  const setIsPlayingMonopoly = useCallback(() => {
    dispatch({ type: ACTIONS.SET_IS_PLAYING_MONOPOLY });
  }, [dispatch]);
  const getDiscardResourceCounts = useCallback(() => {
    return RESOURCE_ORDER.reduce(
      (counts, resource) => {
        const inHand = gameState.player_state[`${key}_${resource}_IN_HAND`];
        if (inHand > 0) {
          counts[resource] = inHand;
        }
        return counts;
      },
      {} as Partial<Record<ResourceCard, number>>,
    );
  }, [gameState.player_state, key]);
  const getValidYearOfPlentyOptions = useCallback(() => {
    return gameState.current_playable_actions
      .filter((action) => action[1] === "PLAY_YEAR_OF_PLENTY")
      .map((action) => action[2]);
  }, [gameState.current_playable_actions]);
  const handleResourceSelection = useCallback(
    async (selectedResources: ResourceCard | ResourceCard[]) => {
      setResourceSelectorOpen(false);
      let nextGameState;
      let action: GameAction;
      if (isPlayingMonopoly) {
        action = [
          humanColor,
          "PLAY_MONOPOLY",
          selectedResources as ResourceCard,
        ];
        nextGameState = await postAction(gameId, action);
      } else if (isPlayingYearOfPlenty) {
        action = [
          humanColor,
          "PLAY_YEAR_OF_PLENTY",
          selectedResources as [ResourceCard] | [ResourceCard, ResourceCard],
        ];
        nextGameState = await postAction(gameId, action);
      } else {
        console.error("Invalid resource selector mode");
        return;
      }
      dispatch({ type: ACTIONS.SET_VIEWED_STATE, data: null });
      dispatch({ type: ACTIONS.SET_GAME_STATE, data: nextGameState });
      dispatchSnackbar(enqueueSnackbar, closeSnackbar, nextGameState);
    },
    [
      gameId,
      humanColor,
      dispatch,
      enqueueSnackbar,
      closeSnackbar,
      isPlayingMonopoly,
      isPlayingYearOfPlenty,
    ],
  );
  const handleOpenResourceSelector = useCallback(() => {
    setResourceSelectorOpen(true);
  }, []);
  const handleOpenDiscardPlanner = useCallback(() => {
    setDiscardPlannerOpen(true);
  }, []);
  const handleDiscardSelection = useCallback(
    async (resources: ResourceCard[]) => {
      setDiscardPlannerOpen(false);
      const nextGameState = await submitDiscardBatch({
        discardActionType,
        gameId,
        humanColor,
        resources,
      });
      dispatch({ type: ACTIONS.SET_VIEWED_STATE, data: null });
      dispatch({ type: ACTIONS.SET_GAME_STATE, data: nextGameState });
      dispatchSnackbar(enqueueSnackbar, closeSnackbar, nextGameState);
    },
    [
      discardActionType,
      gameId,
      humanColor,
      submitDiscardBatch,
      dispatch,
      enqueueSnackbar,
      closeSnackbar,
    ],
  );
  const setIsPlayingYearOfPlenty = useCallback(() => {
    dispatch({ type: ACTIONS.SET_IS_PLAYING_YEAR_OF_PLENTY });
  }, [dispatch]);
  const playRoadBuilding = useCallback(async () => {
    const action: GameAction = [humanColor, "PLAY_ROAD_BUILDING", null];
    const gameState = await postAction(gameId, action);
    dispatch({ type: ACTIONS.PLAY_ROAD_BUILDING });
    dispatch({ type: ACTIONS.SET_GAME_STATE, data: gameState });
    dispatchSnackbar(enqueueSnackbar, closeSnackbar, gameState);
  }, [gameId, dispatch, enqueueSnackbar, closeSnackbar, humanColor]);
  const playKnightCard = useCallback(async () => {
    const action: GameAction = [humanColor, "PLAY_KNIGHT_CARD", null];
    const gameState = await postAction(gameId, action);
    dispatch({ type: ACTIONS.SET_GAME_STATE, data: gameState });
    dispatchSnackbar(enqueueSnackbar, closeSnackbar, gameState);
  }, [gameId, dispatch, enqueueSnackbar, closeSnackbar, humanColor]);
  const useItems = [
    {
      label: "Monopoly",
      disabled: !playableDevCardTypes.has("PLAY_MONOPOLY"),
      onClick: setIsPlayingMonopoly,
    },
    {
      label: "Year of Plenty",
      disabled: !playableDevCardTypes.has("PLAY_YEAR_OF_PLENTY"),
      onClick: setIsPlayingYearOfPlenty,
    },
    {
      label: "Road Building",
      disabled: !playableDevCardTypes.has("PLAY_ROAD_BUILDING"),
      onClick: playRoadBuilding,
    },
    {
      label: "Knight",
      disabled: !playableDevCardTypes.has("PLAY_KNIGHT_CARD"),
      onClick: playKnightCard,
    },
  ];

  const buildActionTypes = new Set(
    gameState.is_initial_build_phase
      ? []
      : gameState.current_playable_actions
          .filter(
            (action) =>
              action[1].startsWith("BUY") || action[1].startsWith("BUILD"),
          )
          .map((a) => a[1]),
  );
  const buyDevCard = useCallback(async () => {
    const action: GameAction = [humanColor, "BUY_DEVELOPMENT_CARD", null];
    const gameState = await postAction(gameId, action);
    dispatch({ type: ACTIONS.SET_GAME_STATE, data: gameState });
    dispatchSnackbar(enqueueSnackbar, closeSnackbar, gameState);
  }, [gameId, dispatch, enqueueSnackbar, closeSnackbar, humanColor]);
  const setIsBuildingSettlement = useCallback(() => {
    dispatch({ type: ACTIONS.SET_IS_BUILDING_SETTLEMENT });
  }, [dispatch]);
  const setIsBuildingCity = useCallback(() => {
    dispatch({ type: ACTIONS.SET_IS_BUILDING_CITY });
  }, [dispatch]);
  const toggleBuildingRoad = useCallback(() => {
    dispatch({ type: ACTIONS.TOGGLE_BUILDING_ROAD });
  }, [dispatch]);
  const buildItems = [
    {
      label: "Development Card",
      disabled: !buildActionTypes.has("BUY_DEVELOPMENT_CARD"),
      onClick: buyDevCard,
    },
    {
      label: "City",
      disabled: !buildActionTypes.has("BUILD_CITY"),
      onClick: setIsBuildingCity,
    },
    {
      label: "Settlement",
      disabled: !buildActionTypes.has("BUILD_SETTLEMENT"),
      onClick: setIsBuildingSettlement,
    },
    {
      label: "Road",
      disabled: !buildActionTypes.has("BUILD_ROAD"),
      onClick: toggleBuildingRoad,
    },
  ];

  const tradeActions = gameState.current_playable_actions.filter(
    (action) => action[1] === "MARITIME_TRADE",
  );
  const tradeItems = React.useMemo(() => {
    const items = tradeActions.map((action) => {
      const label = humanizeTradeAction(action);
      return {
        label: label,
        disabled: false,
        onClick: carryOutAction(action),
      };
    });

    return items.sort((a, b) => a.label.localeCompare(b.label));
  }, [tradeActions, carryOutAction]);

  const setIsMovingRobber = useCallback(() => {
    dispatch({ type: ACTIONS.SET_IS_MOVING_ROBBER });
  }, [dispatch]);

  useEffect(() => {
    if (isMoveRobber) {
      dispatch({ type: ACTIONS.SET_IS_MOVING_ROBBER });
    }
  }, [isMoveRobber, dispatch]);


  const rollAction = carryOutAction([humanColor, "ROLL", null]);
  const endTurnAction = carryOutAction([humanColor, "END_TURN", null]);
  return (
    <>
      <OptionsButton
        disabled={playableDevCardTypes.size === 0 || isPlayingDevCard}
        menuListId="use-menu-list"
        icon={<SimCardIcon />}
        items={useItems}
      >
        Use
      </OptionsButton>
      <OptionsButton
        disabled={buildActionTypes.size === 0 || isPlayingDevCard}
        menuListId="build-menu-list"
        icon={<BuildIcon />}
        items={buildItems}
      >
        Buy
      </OptionsButton>
      <OptionsButton
        disabled={tradeItems.length === 0 || isPlayingDevCard}
        menuListId="trade-menu-list"
        icon={<AccountBalanceIcon />}
        items={tradeItems}
      >
        Trade
      </OptionsButton>
      <Button
        disabled={
          gameState.is_initial_build_phase ||
          isRoadBuilding ||
          isSubmitting
        }
        variant="contained"
        color="primary"
        startIcon={<NavigateNextIcon />}
        onClick={
          isDiscard
            ? handleOpenDiscardPlanner
            : isMoveRobber
              ? setIsMovingRobber
              : isPlayingYearOfPlenty || isPlayingMonopoly
                ? handleOpenResourceSelector
                : isRoll
                  ? rollAction
                  : endTurnAction
        }
      >
        {isDiscard
          ? "DISCARD"
          : isMoveRobber
            ? "ROB"
            : isPlayingYearOfPlenty || isPlayingMonopoly
              ? "SELECT"
              : isRoll
                ? "ROLL"
                : "END"}
      </Button>
      <ResourceSelector
        open={resourceSelectorOpen}
        onClose={() => {
          setResourceSelectorOpen(false);
          dispatch({ type: ACTIONS.CANCEL_MONOPOLY });
          dispatch({ type: ACTIONS.CANCEL_YEAR_OF_PLENTY });
        }}
        options={getValidYearOfPlentyOptions()}
        onSelect={handleResourceSelection}
        mode={isPlayingMonopoly ? "monopoly" : "yearOfPlenty"}
      />
      <DiscardPlannerDialog
        open={discardPlannerOpen}
        onClose={() => setDiscardPlannerOpen(false)}
        onConfirm={handleDiscardSelection}
        remainingDiscardCount={gameState.current_discard_count}
        discardResourceCounts={getDiscardResourceCounts()}
        submitting={isSubmitting}
      />
    </>
  );
}

export default function ActionsToolbar({
  isBotThinking,
  replayMode,
}: {
  isBotThinking: boolean;
  replayMode: boolean;
}) {
  const { gameId } = useParams();
  const { state, dispatch } = useContext(store);
  const gameState = displayedGameState(state);
  if (gameState === null) {
    console.error("No gameState found...");
    return null;
  }
  const openLeftDrawer = useCallback(() => {
    dispatch({
      type: ACTIONS.SET_LEFT_DRAWER_OPENED,
      data: true,
    });
  }, [dispatch]);

  const openRightDrawer = useCallback(() => {
    dispatch({
      type: ACTIONS.SET_RIGHT_DRAWER_OPENED,
      data: true,
    });
  }, [dispatch]);

  let latestRoll: { color: string; dice: [number, number]; sum: number } | null = null;
  for (let i = gameState.action_records.length - 1; i >= 0; i--) {
    const rec = gameState.action_records[i];
    if (rec[0][1] === "ROLL") {
      const dice = rec[1] as [number, number];
      latestRoll = { color: rec[0][0], dice, sum: dice[0] + dice[1] };
      break;
    }
  }
  const rollerName =
    latestRoll &&
    (gameState.player_names?.[latestRoll.color as "RED" | "BLUE"] ??
      latestRoll.color);

  const [showCosts, setShowCosts] = React.useState(true);
  const botsTurn = state.viewedState === null && gameState.bot_colors.includes(gameState.current_color);
  const humanColor = getHumanColor(gameState);
  return (
    <>
      <div className="state-summary">
        <Hidden breakpoint={{ size: "md", direction: "up" }}>
          <Button className="open-drawer-btn" onClick={openLeftDrawer}>
            <ChevronLeftIcon />
          </Button>
        </Hidden>
        {humanColor && (() => {
          const hk = playerKey(gameState, humanColor);
          const total =
            (Number(gameState.player_state[`${hk}_WOOD_IN_HAND`]) || 0) +
            (Number(gameState.player_state[`${hk}_BRICK_IN_HAND`]) || 0) +
            (Number(gameState.player_state[`${hk}_SHEEP_IN_HAND`]) || 0) +
            (Number(gameState.player_state[`${hk}_WHEAT_IN_HAND`]) || 0) +
            (Number(gameState.player_state[`${hk}_ORE_IN_HAND`]) || 0);
          const over = total > 9;
          return (
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <ResourceCards
                playerState={gameState.player_state}
                playerKey={hk}
                playableDevCards={
                  new Set(
                    !botsTurn && !gameState.winning_color && !replayMode
                      ? gameState.current_playable_actions
                          .map((a) => a[1])
                          .filter((t) => t.startsWith("PLAY_"))
                          .map((t) =>
                            t
                              .replace("PLAY_", "")
                              .replace("_CARD", "")
                          )
                      : []
                  )
                }
                onDevCardClick={(card) => {
                  if (!gameId || botsTurn || gameState.winning_color || replayMode) return;
                  if (card === "KNIGHT") {
                    const action: GameAction = [humanColor, "PLAY_KNIGHT_CARD", null];
                    postAction(gameId, action).then((nextState) => {
                      dispatch({ type: ACTIONS.SET_GAME_STATE, data: nextState });
                    });
                  } else if (card === "ROAD_BUILDING") {
                    const action: GameAction = [humanColor, "PLAY_ROAD_BUILDING", null];
                    postAction(gameId, action).then((nextState) => {
                      dispatch({ type: ACTIONS.PLAY_ROAD_BUILDING });
                      dispatch({ type: ACTIONS.SET_GAME_STATE, data: nextState });
                    });
                  } else if (card === "YEAR_OF_PLENTY") {
                    dispatch({ type: ACTIONS.SET_IS_PLAYING_YEAR_OF_PLENTY });
                  } else if (card === "MONOPOLY") {
                    dispatch({ type: ACTIONS.SET_IS_PLAYING_MONOPOLY });
                  }
                }}
              />
              <span
                title={
                  over
                    ? "Over 9-card discard limit! (1v1)"
                    : "Total resource cards in hand"
                }
                style={{
                  padding: "3px 8px",
                  borderRadius: "6px",
                  fontSize: "0.8rem",
                  fontWeight: 700,
                  whiteSpace: "nowrap",
                  background: over
                    ? "rgba(211, 47, 47, 0.9)"
                    : "rgba(255, 255, 255, 0.12)",
                  color: over ? "#ffffff" : "#e0e0e0",
                  border: over
                    ? "1px solid #ff8a80"
                    : "1px solid rgba(255, 255, 255, 0.2)",
                }}
              >
                {total} cards{over ? " !" : ""}
              </span>
            </div>
          );
        })()}
        <Hidden breakpoint={{ size: "lg", direction: "up" }}>
          <Button
            className="open-drawer-btn"
            onClick={openRightDrawer}
            style={{ marginLeft: "auto" }}
          >
            <ChevronRightIcon />
          </Button>
        </Hidden>
      </div>
      <div className="actions-toolbar">
        {!replayMode && !gameState.winning_color && state.viewedState === null && (
          <div
            style={{
              position: "fixed",
              right: "16px",
              bottom: "76px",
              zIndex: 1300,
              display: "flex",
              flexDirection: "column",
              alignItems: "flex-end",
              gap: "4px",
            }}
          >
            {showCosts ? (
              <div
                style={{
                  width: "215px",
                  padding: "8px 10px",
                  borderRadius: "8px",
                  background: "#f4ecda",
                  border: "5px solid #e0a84b",
                  boxShadow: "0 4px 14px rgba(0, 0, 0, 0.45)",
                  color: "#1f3240",
                  fontFamily: "Georgia, 'Times New Roman', serif",
                  fontSize: "0.74rem",
                  lineHeight: 1.25,
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    borderBottom: "2px solid #c5b48e",
                    paddingBottom: "3px",
                    marginBottom: "5px",
                  }}
                >
                  <span
                    style={{
                      fontWeight: 800,
                      fontSize: "0.82rem",
                      letterSpacing: "0.4px",
                      color: "#1b3a4b",
                      whiteSpace: "nowrap",
                    }}
                  >
                    BUILDING COSTS
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowCosts(false)}
                    title="Zwiń cennik"
                    style={{
                      background: "transparent",
                      border: "none",
                      boxShadow: "none",
                      color: "#5d4037",
                      fontWeight: 900,
                      fontSize: "1.1rem",
                      lineHeight: 1,
                      cursor: "pointer",
                      padding: "0 4px",
                      margin: 0,
                      minWidth: 0,
                      width: "auto",
                      height: "auto",
                      minHeight: 0,
                      flexShrink: 0,
                    }}
                  >
                    ×
                  </button>
                </div>
                {[
                  {
                    name: "Road",
                    vp: "= 0 VPs",
                    cost: [
                      { bg: "#2e7d32", label: "W" },
                      { bg: "#c62828", label: "B" },
                    ],
                  },
                  {
                    name: "Settlement",
                    vp: "= 1 VP",
                    cost: [
                      { bg: "#2e7d32", label: "W" },
                      { bg: "#c62828", label: "B" },
                      { bg: "#f9a825", label: "Wh" },
                      { bg: "#7cb342", label: "S" },
                    ],
                  },
                  {
                    name: "City",
                    vp: "= 2 VPs",
                    cost: [
                      { bg: "#f9a825", label: "Wh" },
                      { bg: "#f9a825", label: "Wh" },
                      { bg: "#607d8b", label: "O" },
                      { bg: "#607d8b", label: "O" },
                      { bg: "#607d8b", label: "O" },
                    ],
                  },
                  {
                    name: "Dev Card",
                    vp: "= ? VPs",
                    cost: [
                      { bg: "#f9a825", label: "Wh" },
                      { bg: "#7cb342", label: "S" },
                      { bg: "#607d8b", label: "O" },
                    ],
                  },
                ].map((row, idx) => (
                  <div
                    key={row.name}
                    style={{
                      borderBottom: idx < 3 ? "1px solid #d5c7a8" : "none",
                      padding: "3px 0",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "baseline",
                      }}
                    >
                      <span style={{ fontWeight: 700, fontSize: "0.78rem" }}>
                        {row.name}
                      </span>
                      <span
                        style={{
                          fontSize: "0.66rem",
                          fontWeight: 700,
                          color: "#344955",
                        }}
                      >
                        {row.vp}
                      </span>
                    </div>
                    <div style={{ display: "flex", gap: "3px", marginTop: "2px" }}>
                      {row.cost.map((c, i) => (
                        <span
                          key={i}
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            justifyContent: "center",
                            width: "20px",
                            height: "15px",
                            borderRadius: "3px",
                            background: c.bg,
                            color: "#ffffff",
                            fontFamily: "Arial, sans-serif",
                            fontSize: "0.58rem",
                            fontWeight: 800,
                            border: "1px solid rgba(0,0,0,0.25)",
                          }}
                        >
                          {c.label}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setShowCosts(true)}
                style={{
                  padding: "5px 10px",
                  borderRadius: "6px",
                  background: "#f4ecda",
                  border: "2px solid #e0a84b",
                  color: "#1b3a4b",
                  fontFamily: "Georgia, 'Times New Roman', serif",
                  fontWeight: 800,
                  fontSize: "0.75rem",
                  cursor: "pointer",
                  boxShadow: "0 2px 8px rgba(0,0,0,0.35)",
                }}
              >
                Costs ▲
              </button>
            )}
          </div>
        )}
      {!(botsTurn || gameState.winning_color) && !replayMode && (
          <PlayButtons />
        )}
        {(botsTurn || gameState.winning_color) && (
          <Prompt gameState={gameState} isBotThinking={isBotThinking} />
        )}
        {latestRoll && (
          <div
            className={`toolbar-dice ${latestRoll.sum === 7 ? "is-seven" : ""} ${
              latestRoll.sum === 6 || latestRoll.sum === 8 ? "is-hot" : ""
            }`}
            title={`Last roll: ${rollerName} rolled ${latestRoll.sum}`}
          >
            <span className={`dice-roller ${latestRoll.color.toLowerCase()}`}>
              {rollerName}
            </span>
            <span className="die-face">{latestRoll.dice[0]}</span>
            <span className="die-face">{latestRoll.dice[1]}</span>
            <span className="dice-sum">= {latestRoll.sum}</span>
          </div>
        )}
        {/* <Button
          disabled={disabled}
          className="confirm-btn"
          variant="contained"
          color="primary"
          onClick={onTick}
        >
          Ok
        </Button> */}

        {/* <Button onClick={zoomIn}>Zoom In</Button>
      <Button onClick={zoomOut}>Zoom Out</Button> */}
      </div>
    </>
  );
}

type OptionItem = {
  label: string;
  disabled: boolean;
  onClick: (event: MouseEvent | TouchEvent) => void;
};

type OptionsButtonProps = {
  menuListId: string;
  icon: any;
  children: React.ReactNode;
  items: OptionItem[];
  disabled: boolean;
};

function OptionsButton({
  menuListId,
  icon,
  children,
  items,
  disabled,
}: OptionsButtonProps) {
  const [open, setOpen] = useState(false);
  const anchorRef = useRef<HTMLAnchorElement>(null);

  const handleToggle = () => {
    setOpen((prevOpen) => !prevOpen);
  };
  const handleClose =
    (onClick?: (event: MouseEvent | TouchEvent) => void) =>
    (event: MouseEvent | TouchEvent) => {
      if (
        anchorRef.current &&
        anchorRef.current.contains(event.target as Node)
      ) {
        return;
      }

      onClick && onClick(event);
      setOpen(false);
    };
  function handleListKeyDown(event: React.KeyboardEvent) {
    if (event.key === "Tab") {
      event.preventDefault();
      setOpen(false);
    }
  }
  // return focus to the button when we transitioned from !open -> open
  const prevOpen = useRef(open);
  useEffect(() => {
    if (prevOpen.current === true && open === false) {
      anchorRef.current && anchorRef.current.focus();
    }

    prevOpen.current = open;
  }, [open]);

  return (
    <React.Fragment>
      <Button
        disabled={disabled}
        ref={anchorRef}
        href="#"
        aria-controls={open ? menuListId : undefined}
        aria-haspopup="true"
        variant="contained"
        color="secondary"
        startIcon={icon}
        onClick={handleToggle}
      >
        {children}
      </Button>
      <Popper
        className="action-popover"
        open={open}
        anchorEl={anchorRef.current}
        placement="top"
        modifiers={[{ name: "flip", enabled: false }]}
        role={undefined}
        transition
        disablePortal
      >
        {({ TransitionProps, placement }) => (
          <Grow
            {...TransitionProps}
            style={{
              transformOrigin:
                placement === "bottom" ? "center top" : "center bottom",
            }}
          >
            <Paper>
              <ClickAwayListener onClickAway={handleClose()}>
                <MenuList
                  autoFocusItem={open}
                  id={menuListId}
                  onKeyDown={handleListKeyDown}
                >
                  {items.map((item) => (
                    <MenuItem
                      key={item.label}
                      onClick={
                        handleClose(
                          item.onClick,
                        ) as unknown as React.MouseEventHandler
                      }
                      disabled={item.disabled}
                    >
                      {colorizeTradeLabel(item.label)}
                    </MenuItem>
                  ))}
                </MenuList>
              </ClickAwayListener>
            </Paper>
          </Grow>
        )}
      </Popper>
    </React.Fragment>
  );
}
