import { isPlayersTurn } from "../utils/stateUtils";
import { type GameState } from "../utils/api.types";

import "./Prompt.scss";

function humanizePrompt(currentPrompt: string): string {
  switch (currentPrompt) {
    case "ROLL":
      return `YOUR TURN`;
    case "PLAY_TURN":
      return `YOUR TURN`;
    case "BUILD_INITIAL_SETTLEMENT":
    case "BUILD_INITIAL_ROAD":
    default: {
      const prompt = currentPrompt.replaceAll("_", " ");
      return `PLEASE ${prompt}`;
    }
  }
}

export default function Prompt({
  gameState,
  isBotThinking,
}: {
  gameState: GameState;
  isBotThinking: boolean;
}) {
  let prompt = "";
  if (isBotThinking) {
    // Do nothing, but still render.
  } else if (gameState.winning_color) {
    const winnerColor = gameState.winning_color;
    const winnerName =
      (gameState.player_names && winnerColor && gameState.player_names[winnerColor]) ||
      winnerColor;
    const winnerHex = winnerColor === "RED" ? "#ff5c5c" : "#4da6ff";
    const scores = (gameState.colors || []).map((c: string, i: number) => {
      const ps = gameState.player_state || {};
      const vp =
        ps[`P${i}_ACTUAL_VICTORY_POINTS`] ??
        ps[`P${i}_VICTORY_POINTS`] ??
        "?";
      return `${c}: ${vp}`;
    });
    return (
      <div
        className="prompt"
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
          padding: "8px 14px",
          borderRadius: 10,
          background: "#161b22",
          border: `1px solid ${winnerHex}`,
          boxShadow: `0 0 18px ${winnerHex}33`,
          color: "#f0f6fc",
          fontWeight: 700,
          fontSize: "0.95rem",
          width: "100%",
        }}
      >
        <span>
          🏆 Wygrywa{" "}
          <span style={{ color: winnerHex }}>{winnerName}</span>
          {scores.length > 0 && (
            <span style={{ color: "#8b949e", fontWeight: 500, marginLeft: 8, fontSize: "0.85rem" }}>
              ({scores.join(" · ")})
            </span>
          )}
        </span>
        <a
          href="/"
          style={{
            background: winnerHex,
            color: "#0d1117",
            padding: "4px 12px",
            borderRadius: 6,
            textDecoration: "none",
            fontWeight: 700,
            fontSize: "0.82rem",
            whiteSpace: "nowrap",
          }}
        >
          Nowa gra
        </a>
      </div>
    );
  } else if (isPlayersTurn(gameState)) {
    prompt = humanizePrompt(gameState.current_prompt);
  } else {
    // prompt = humanizeAction(gameState.actions[gameState.actions.length - 1], gameState.bot_colors);
  }
  return <div className="prompt">{prompt}</div>;
}
