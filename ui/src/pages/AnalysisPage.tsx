import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button, Checkbox, TextField } from "@mui/material";
import UploadFileRoundedIcon from "@mui/icons-material/UploadFileRounded";
import { enqueueSnackbar } from "notistack";

import PageTabs from "../components/PageTabs";
import BobcatLogo from "../components/BobcatLogo";
import {
  createGame,
  editGame,
  importGame,
  listGames,
  type StoredGameSummary,
} from "../utils/apiClient";

import "./HomePage.scss";
import "./AnalysisPage.scss";

export default function AnalysisPage() {
  const navigate = useNavigate();
  const [boardSeed, setBoardSeed] = useState("");
  const [startEmptyBoard, setStartEmptyBoard] = useState(false);
  const [recentGames, setRecentGames] = useState<StoredGameSummary[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    listGames()
      .then(setRecentGames)
      .catch(() => setRecentGames([]));
  }, []);

  const handleStartSandbox = async () => {
    setLoading(true);
    try {
      const parsedBoardSeed =
        boardSeed.trim() !== "" && /^\d+$/.test(boardSeed.trim())
          ? Number(boardSeed.trim())
          : null;
      const gameId = await createGame({
        players: ["HUMAN", "HUMAN"],
        mapTemplate: "BASE",
        vpsToWin: 15,
        discardLimit: 9,
        friendlyRobber: true,
        randomSeats: false,
        seeds: { boardSeed: parsedBoardSeed },
      });
      if (startEmptyBoard) {
        await editGame(gameId, { op: "clear_board" });
      }
      navigate(`/games/${gameId}`);
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const doc = JSON.parse(text);
      const newGameId = await importGame(doc, true);
      enqueueSnackbar("Loaded game into Analysis Board", {
        variant: "success",
      });
      navigate(`/games/${newGameId}`);
    } catch (err: any) {
      enqueueSnackbar(err?.message ?? "Invalid game file", {
        variant: "error",
      });
    }
  };

  return (
    <div className="home-page analysis-page">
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

        <div className="setup-card">
          <div className="control-group">
            <div className="control-header">
              <span>Board Seed</span>
              <strong>optional</strong>
            </div>
            <TextField
              size="small"
              fullWidth
              placeholder="Random board seed (or enter integer)"
              value={boardSeed}
              onChange={(e) => setBoardSeed(e.target.value)}
            />
            <label className="clean-board-option">
              <Checkbox
                className="inline-switch"
                checked={startEmptyBoard}
                onChange={(e) => setStartEmptyBoard(e.target.checked)}
              />
              <span>Start with empty board (custom position editor)</span>
            </label>
          </div>

          <Button
            variant="contained"
            color="primary"
            className="start-btn"
            disabled={loading}
            onClick={handleStartSandbox}
          >
            Start Analysis Board (Play Both Sides)
          </Button>

          <div className="control-group" style={{ marginTop: 18 }}>
            <div className="control-header">
              <span>Load Saved Match</span>
              <strong>.json</strong>
            </div>
            <Button
              variant="outlined"
              component="label"
              fullWidth
              startIcon={<UploadFileRoundedIcon />}
              className="upload-json-btn"
            >
              Upload Game JSON File
              <input
                type="file"
                accept=".json"
                hidden
                onChange={handleFileUpload}
              />
            </Button>
          </div>

          {recentGames.length > 0 && (
            <div className="control-group" style={{ marginTop: 18, marginBottom: 0 }}>
              <div className="control-header">
                <span>Recent Games in Database</span>
                <strong>{recentGames.length}</strong>
              </div>
              <div className="recent-games-list">
                {recentGames.map((g) => (
                  <div key={g.game_id} className="recent-game-row">
                    <div className="recent-game-info">
                      <span className="recent-game-matchup">
                        {g.players.join(" vs ")}
                      </span>
                      <div className="recent-game-meta">
                        <span className="recent-game-moves">
                          {g.state_index} moves
                        </span>
                        <span className="player-color-chip red">
                          RED {g.vps?.RED ?? 0}
                        </span>
                        <span className="player-color-chip blue">
                          BLUE {g.vps?.BLUE ?? 0}
                        </span>
                      </div>
                    </div>
                    <Button
                      size="small"
                      variant="contained"
                      className="open-game-btn"
                      onClick={() => navigate(`/games/${g.game_id}`)}
                    >
                      Open
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
        <div className="page-end-spacer" aria-hidden="true" />
      </div>
    </div>
  );
}
