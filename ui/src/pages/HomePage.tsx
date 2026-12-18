import { Fragment, useContext, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { store } from "../store";
import ACTIONS from "../actions";
import {
  Alert,
  Button,
  Checkbox,
  IconButton,
  MenuItem,
  Select,
  Slider,
  TextField,
  Tooltip,
} from "@mui/material";
import HelpOutlineRoundedIcon from "@mui/icons-material/HelpOutlineRounded";
import SwapVertRoundedIcon from "@mui/icons-material/SwapVertRounded";
import ExpandMoreRoundedIcon from "@mui/icons-material/ExpandMoreRounded";
import { GridLoader } from "react-spinners";
import PageTabs from "../components/PageTabs";
import BobcatLogo from "../components/BobcatLogo";
import {
  createGame,
  getPlayers,
  type PlayerEntry,
  type PlayerKey,
} from "../utils/apiClient";

import "./HomePage.scss";

/** Games are 1v1: two seats, in this order unless the seats are random. */
const PLAYER_COLORS = ["RED", "BLUE"] as const;
/** Default opponent of the Human: the first of these the server offers. */
const PREFERRED_OPPONENTS: PlayerKey[] = ["BOBCAT", "BOBCAT_FAST", "CATANATRON"];
const DEFAULT_PLAYERS: PlayerKey[] = ["HUMAN", "CATANATRON"];
const SEED_FIELDS = [
  ["boardSeed", "Board"],
  ["diceSeed", "Dice"],
  ["seed", "Game"],
] as const;
type SeedField = (typeof SEED_FIELDS)[number][0];

function parseSeed(text: string): number | null | undefined {
  const trimmed = text.trim();
  if (trimmed === "") return null;
  if (!/^\d+$/.test(trimmed)) return undefined;
  const seed = Number(trimmed);
  return Number.isSafeInteger(seed) ? seed : undefined;
}

export default function HomePage() {
  const [loading, setLoading] = useState(false);
  const [vpsToWin, setVpsToWin] = useState(15);
  const [discardLimit, setDiscardLimit] = useState(9);
  const [friendlyRobber, setFriendlyRobber] = useState(true);
  const [balancedDice, setBalancedDice] = useState(true);
  const [players, setPlayers] = useState<PlayerKey[]>(DEFAULT_PLAYERS);
  const [randomSeats, setRandomSeats] = useState(false);
  const [showSeeds, setShowSeeds] = useState(false);
  const [seedTexts, setSeedTexts] = useState<Record<SeedField, string>>({
    seed: "",
    boardSeed: "",
    diceSeed: "",
  });
  const [available, setAvailable] = useState<PlayerEntry[]>([]);
  const { dispatch } = useContext(store);
  const [humanName, setHumanName] = useState(
    () => localStorage.getItem("catanatron.humanName") || ""
  );
  const navigate = useNavigate();

  useEffect(() => {
    getPlayers()
      .then((entries) => {
        setAvailable(entries);
        const keys = new Set(entries.map((entry) => entry.key));
        const opponent = PREFERRED_OPPONENTS.find((key) => keys.has(key));
        if (opponent) {
          setPlayers((current) =>
            current.join() === DEFAULT_PLAYERS.join()
              ? ["HUMAN", opponent]
              : current
          );
        }
      })
      .catch(() => setAvailable([]));
  }, []);

  const seeds = Object.fromEntries(
    SEED_FIELDS.map(([field]) => [field, parseSeed(seedTexts[field])])
  ) as Record<SeedField, number | null | undefined>;
  const hasInvalidSeed = Object.values(seeds).some(
    (value) => value === undefined
  );

  const playerMap = useMemo(
    () => new Map(available.map((entry) => [entry.key, entry])),
    [available]
  );

  const humanKeys = useMemo(
    () => new Set(available.filter((entry) => !entry.is_bot).map((e) => e.key)),
    [available]
  );
  const isHuman = (key: PlayerKey) => humanKeys.has(key);
  const humanCount = players.filter(isHuman).length;
  const hasTooManyHumans = humanCount > 1;

  const handlePlayerChange = (index: number, value: PlayerKey) => {
    if (isHuman(value) && !isHuman(players[index]) && humanCount >= 1) {
      return;
    }

    setPlayers((current) =>
      current.map((player, playerIndex) =>
        playerIndex === index ? value : player
      )
    );
  };

  const handleSwapPlayers = () => {
    setPlayers((current) => [...current].reverse());
  };

  const handleCreateGame = async () => {
    if (hasTooManyHumans || hasInvalidSeed) {
      return;
    }

    setLoading(true);
    const gameId = await createGame({
      players,
      mapTemplate: "BASE",
      vpsToWin,
      discardLimit,
      friendlyRobber,
      balancedDice,
      randomSeats,
      seeds,
      humanName,
    });
    const humanIndex = players.findIndex(isHuman);
    const initialPerspective =
      !randomSeats && humanIndex >= 0 ? PLAYER_COLORS[humanIndex] : null;
    dispatch({ type: ACTIONS.SET_PERSPECTIVE, data: initialPerspective });
    setLoading(false);
    if (randomSeats && humanIndex >= 0) {
      navigate("/games/" + gameId, { state: { autoSeatHuman: true } });
    } else {
      navigate("/games/" + gameId);
    }
  };

  const hasCustomSeed = Object.values(seedTexts).some((t) => t.trim() !== "");

  return (
    <div className="home-page">
      <div className="home-page__inner">
        <header className="brand-header">
          <h1 className="logo">
            <span>Catanatron</span>
            <span className="brand-x" aria-hidden="true">×</span>
            <span className="brand-bobcat">Bobcat</span>
          </h1>
          <BobcatLogo size={92} />
        </header>

        <PageTabs />

        {!loading ? (
          <div className="setup-card">
            <div className="control-row control-row--two">
              <div className="control-group compact-control">
                <div className="control-header">
                  <span>Points to Win</span>
                  <strong>{vpsToWin}</strong>
                </div>
                <Slider
                  value={vpsToWin}
                  min={3}
                  max={20}
                  step={1}
                  marks
                  valueLabelDisplay="auto"
                  onChange={(_, value) => setVpsToWin(value as number)}
                />
              </div>

              <div className="control-group compact-control">
                <div className="control-header">
                  <span>Card Discard Limit</span>
                  <strong>{discardLimit}</strong>
                </div>
                <Slider
                  value={discardLimit}
                  min={5}
                  max={20}
                  step={1}
                  marks
                  valueLabelDisplay="auto"
                  onChange={(_, value) => setDiscardLimit(value as number)}
                />
              </div>

              <div className="control-group compact-control switch-control">
                <div className="control-header">
                  <span className="inline-title">
                    Friendly Robber
                    <Tooltip
                      title="The robber may not be placed on tiles touching a player (opponent or yourself) with at most 2 visible victory points (victory point cards do not count)."
                      arrow
                      enterTouchDelay={0}
                      leaveTouchDelay={3000}
                    >
                      <IconButton
                        size="small"
                        className="help-button"
                        aria-label="Friendly Robber help"
                      >
                        <HelpOutlineRoundedIcon fontSize="inherit" />
                      </IconButton>
                    </Tooltip>
                  </span>
                  <strong>{friendlyRobber ? "On" : "Off"}</strong>
                </div>
                <Checkbox
                  className="inline-switch"
                  checked={friendlyRobber}
                  onChange={(event) =>
                    setFriendlyRobber(event.target.checked)
                  }
                />
              </div>

              <div className="control-group compact-control switch-control">
                <div className="control-header">
                  <span className="inline-title">
                    Balanced Dice
                    <Tooltip
                      title="Colonist.io's balanced dice: the 36 combinations of two dice are a deck reshuffled when fewer than 13 are left, totals rolled recently come up less often, and 7s are spread evenly between the players."
                      arrow
                      enterTouchDelay={0}
                      leaveTouchDelay={3000}
                    >
                      <IconButton
                        size="small"
                        className="help-button"
                        aria-label="Balanced Dice help"
                      >
                        <HelpOutlineRoundedIcon fontSize="inherit" />
                      </IconButton>
                    </Tooltip>
                  </span>
                  <strong>{balancedDice ? "On" : "Off"}</strong>
                </div>
                <Checkbox
                  className="inline-switch"
                  checked={balancedDice}
                  inputProps={{ "aria-label": "Balanced Dice" }}
                  onChange={(event) => setBalancedDice(event.target.checked)}
                />
              </div>
            </div>

            <div className="control-group" style={{ marginTop: 14 }}>
              <div className="control-header">
                <span>Players</span>
                <strong>1v1</strong>
              </div>
              <label className="seat-option">
                <Checkbox
                  className="inline-switch"
                  checked={randomSeats}
                  onChange={(event) => setRandomSeats(event.target.checked)}
                />
                <span>Random seat order</span>
                <Tooltip
                  title="Off: Player 1 places first (1-2-2-1) and starts. On: the server draws the order."
                  arrow
                  enterTouchDelay={0}
                  leaveTouchDelay={3000}
                >
                  <IconButton
                    size="small"
                    className="help-button"
                    aria-label="Seat order help"
                  >
                    <HelpOutlineRoundedIcon fontSize="inherit" />
                  </IconButton>
                </Tooltip>
              </label>
              {hasTooManyHumans && (
                <Alert severity="error" className="players-alert">
                  Only one Human player is allowed.
                </Alert>
              )}
              <div className="players-list">
                {players.map((player, index) => {
                  const meta = playerMap.get(player);
                  return (
                    <Fragment key={`${player}-${index}`}>
                      <div className="player-row">
                        <div className="player-meta">
                          <span className="player-label">
                            Player {index + 1}
                            {!randomSeats && index === 0 ? " · starts" : ""}
                          </span>
                          <span
                            className={`player-color-chip ${PLAYER_COLORS[index].toLowerCase()}`}
                          >
                            {PLAYER_COLORS[index]}
                          </span>
                        </div>
                        <div className="player-select-col">
                          <Select
                            size="small"
                            fullWidth
                            value={player}
                            renderValue={(selected) =>
                              playerMap.get(selected as PlayerKey)?.name ?? selected
                            }
                            MenuProps={{
                              PaperProps: {
                                className: "dark-player-menu",
                              },
                            }}
                            onChange={(event) =>
                              handlePlayerChange(
                                index,
                                event.target.value as PlayerKey
                              )
                            }
                          >
                            {available.map((option) => (
                              <MenuItem
                                key={option.key}
                                value={option.key}
                                disabled={
                                  isHuman(option.key) &&
                                  humanCount >= 1 &&
                                  !isHuman(player)
                                }
                              >
                                <div className="player-menu-item">
                                  <span className="player-menu-name">
                                    {option.name}
                                  </span>
                                  {option.description && (
                                    <span className="player-menu-desc">
                                      {option.description.split('.')[0]}
                                    </span>
                                  )}
                                </div>
                              </MenuItem>
                            ))}
                          </Select>
                          {isHuman(player) && (
                            <TextField
                              size="small"
                              fullWidth
                              placeholder="Your name (optional)"
                              value={humanName}
                              onChange={(e) => {
                                setHumanName(e.target.value);
                                localStorage.setItem(
                                  "catanatron.humanName",
                                  e.target.value
                                );
                              }}
                              inputProps={{ maxLength: 32 }}
                              style={{ marginTop: 8 }}
                            />
                          )}
                          {meta?.description && (
                            <span className="selected-player-desc">
                              {meta.description.split('.')[0]}
                            </span>
                          )}
                        </div>
                      </div>
                      {index === 0 && (
                        <div className="swap-row">
                          <Tooltip title="Swap seats 1 and 2">
                            <span>
                              <IconButton
                                size="small"
                                className="swap-button"
                                aria-label="Swap seats 1 and 2"
                                disabled={randomSeats}
                                onClick={handleSwapPlayers}
                              >
                                <SwapVertRoundedIcon fontSize="small" />
                              </IconButton>
                            </span>
                          </Tooltip>
                        </div>
                      )}
                    </Fragment>
                  );
                })}
              </div>
            </div>

            <div className="control-group">
              <button
                type="button"
                className="seeds-toggle"
                onClick={() => setShowSeeds((prev) => !prev)}
                aria-expanded={showSeeds}
              >
                <span className="inline-title">
                  Seeds
                  <Tooltip
                    title="Empty = random. The same seeds give the same board, the same dice and the same deck, so a game can be replayed."
                    arrow
                    enterTouchDelay={0}
                    leaveTouchDelay={3000}
                  >
                    <IconButton
                      size="small"
                      className="help-button"
                      aria-label="Seeds help"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <HelpOutlineRoundedIcon fontSize="inherit" />
                    </IconButton>
                  </Tooltip>
                </span>
                <span className="seeds-toggle__right">
                  <strong>{hasCustomSeed ? "custom" : "random"}</strong>
                  <ExpandMoreRoundedIcon
                    fontSize="small"
                    className={`seeds-chevron ${showSeeds ? "open" : ""}`}
                  />
                </span>
              </button>

              {(showSeeds || hasCustomSeed || hasInvalidSeed) && (
                <div className="seed-fields" style={{ marginTop: 10 }}>
                  {SEED_FIELDS.map(([field, label]) => (
                    <TextField
                      key={field}
                      size="small"
                      label={label}
                      placeholder="random"
                      value={seedTexts[field]}
                      error={seeds[field] === undefined}
                      helperText={
                        seeds[field] === undefined
                          ? "Non-negative integer"
                          : " "
                      }
                      slotProps={{ htmlInput: { inputMode: "numeric" } }}
                      onChange={(event) =>
                        setSeedTexts((current) => ({
                          ...current,
                          [field]: event.target.value,
                        }))
                      }
                    />
                  ))}
                </div>
              )}
            </div>

            <Button
              variant="contained"
              color="primary"
              className="start-btn"
              disabled={hasTooManyHumans || hasInvalidSeed}
              onClick={handleCreateGame}
            >
              Start
            </Button>
          </div>
        ) : (
          <GridLoader className="loader" color="#ffffff" size={60} />
        )}
        <div className="page-end-spacer" aria-hidden="true" />
      </div>
    </div>
  );
}
