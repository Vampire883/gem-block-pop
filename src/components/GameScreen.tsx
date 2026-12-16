import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Coins,
  Film,
  Flame,
  Hammer,
  Music,
  RefreshCw,
  RotateCcw,
  RotateCw,
  Sparkles,
  Star,
  Trophy,
} from 'lucide-react';
import { APP_CONFIG } from '../config/appConfig';
import { ADVENTURE_LEVELS } from '../data/levels';
import { BOARD_COLUMNS as GRID_SIZE, BOARD_ROWS as GRID_ROWS, createEmptyBoard, findCompletedLines, getBoardLayout } from '../data/board';
import {
  canPlaceAt,
  canPlaceMatrixAnywhere,
  generateTrayPieces,
  rotateMatrixClockwise,
} from '../data/shapes';
import { GAME_THEMES } from '../data/themes';
import { monetization } from '../services/monetization';
import { sound } from '../services/sound';
import {
  BlockColorId,
  BoardGrid,
  GameMode,
  GemTargetType,
  LevelDefinition,
  PieceInstance,
  PlayerProfile,
  PowerUpInventory,
  SavedClassicSession,
} from '../types/game';
import { BlockTile, GemBadge } from './BlockTile';
import { BurstCell, ParticleLayer, ParticleLayerHandle } from './ParticleLayer';

function buildLevelBoard(level?: LevelDefinition): BoardGrid {
  const b = createEmptyBoard();
  if (!level) return b;
  level.presetCells.forEach((cell) => {
    if (cell.r >= 0 && cell.r < GRID_ROWS && cell.c >= 0 && cell.c < GRID_SIZE) {
      b[cell.r][cell.c] = {
        color: cell.color,
        gem: cell.gem,
        ice: cell.ice,
      };
    }
  });
  return b;
}

interface DragState {
  trayIndex: number;
  piece: PieceInstance;
  clientX: number;
  clientY: number;
  offsetY: number;
  hoverCell: { r: number; c: number } | null;
}

interface FloatingBanner {
  id: number;
  text: string;
  subtext?: string;
}

interface GameScreenProps {
  mode: GameMode;
  levelId?: number;
  initialClassicSession?: SavedClassicSession | null;
  profile: PlayerProfile;
  onExit: () => void;
  onUpdateProfile: (updater: (prev: PlayerProfile) => PlayerProfile) => void;
  onSaveClassicSession: (session: SavedClassicSession | null) => void;
  onNextLevel: (nextId: number) => void;
}

export const GameScreen: React.FC<GameScreenProps> = ({
  mode,
  levelId,
  initialClassicSession,
  profile,
  onExit,
  onUpdateProfile,
  onSaveClassicSession,
  onNextLevel,
}) => {
  const theme = GAME_THEMES[profile.activeTheme];
  const levelDef = useMemo(
    () => (mode === 'adventure' ? ADVENTURE_LEVELS.find((l) => l.id === levelId) : undefined),
    [mode, levelId]
  );

  const neededGemTypes = useMemo<GemTargetType[]>(() => {
    if (!levelDef?.goal.gems) return [];
    return Object.keys(levelDef.goal.gems) as GemTargetType[];
  }, [levelDef]);

  const useSaved = mode === 'classic' && initialClassicSession && initialClassicSession.score > 0;

  const [board, setBoard] = useState<BoardGrid>(() =>
    useSaved ? initialClassicSession!.board : buildLevelBoard(levelDef)
  );
  const [score, setScore] = useState(() => (useSaved ? initialClassicSession!.score : 0));
  const [sessionCoins, setSessionCoins] = useState(() =>
    useSaved ? initialClassicSession!.sessionCoins : 0
  );
  const [comboStreak, setComboStreak] = useState(() =>
    useSaved ? initialClassicSession!.comboStreak : 0
  );
  const [graceMoves, setGraceMoves] = useState(() =>
    useSaved ? initialClassicSession!.graceMoves : 0
  );
  const [collectedGems, setCollectedGems] = useState<Record<GemTargetType, number>>({
    ruby: 0,
    emerald: 0,
    diamond: 0,
  });
  const [tray, setTray] = useState<(PieceInstance | null)[]>(() =>
    useSaved
      ? initialClassicSession!.tray
      : generateTrayPieces(buildLevelBoard(levelDef), 0, neededGemTypes)
  );

  const [drag, setDrag] = useState<DragState | null>(null);
  const [clearingCoords, setClearingCoords] = useState<Set<string>>(new Set());
  const [shaking, setShaking] = useState(false);
  const [banner, setBanner] = useState<FloatingBanner | null>(null);
  const [activeTool, setActiveTool] = useState<'none' | 'hammer' | 'bomb'>('none');
  const [powerUpPrompt, setPowerUpPrompt] = useState<keyof PowerUpInventory | null>(null);

  const [usedRevive, setUsedRevive] = useState(() =>
    useSaved ? initialClassicSession!.usedRevive : false
  );
  const [showReviveModal, setShowReviveModal] = useState(false);
  const [isGameOver, setIsGameOver] = useState(false);
  const [levelWon, setLevelWon] = useState(false);
  const [doubledWinCoins, setDoubledWinCoins] = useState(false);

  const boardRef = useRef<HTMLDivElement | null>(null);
  const boardSpaceRef = useRef<HTMLDivElement | null>(null);
  const particleRef = useRef<ParticleLayerHandle | null>(null);
  const bannerIdRef = useRef(1);
  const [boardLayout, setBoardLayout] = useState(() => getBoardLayout(320, 200));
  const boardPx = boardLayout.width;

  // Measure board size dynamically
  useEffect(() => {
    const updateSize = () => {
      if (boardSpaceRef.current) {
        const rect = boardSpaceRef.current.getBoundingClientRect();
        setBoardLayout(getBoardLayout(rect.width, rect.height - 8));
      }
    };
    updateSize();
    const ro =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(updateSize) : null;
    if (ro && boardSpaceRef.current) ro.observe(boardSpaceRef.current);
    window.addEventListener('resize', updateSize);
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', updateSize);
    };
  }, []);

  // Reset state only when switching Adventure levels
  useEffect(() => {
    if (mode !== 'adventure') return;
    const freshBoard = buildLevelBoard(levelDef);
    setBoard(freshBoard);
    setScore(0);
    setSessionCoins(0);
    setComboStreak(0);
    setGraceMoves(0);
    setCollectedGems({ ruby: 0, emerald: 0, diamond: 0 });
    setTray(generateTrayPieces(freshBoard, 0, neededGemTypes));
    setUsedRevive(false);
    setShowReviveModal(false);
    setIsGameOver(false);
    setLevelWon(false);
    setDoubledWinCoins(false);
    setActiveTool('none');
  }, [mode, levelId, levelDef, neededGemTypes]);

  // Auto-save Classic mode session on every move!
  useEffect(() => {
    if (mode !== 'classic') return;
    if (isGameOver) {
      onSaveClassicSession(null);
      return;
    }
    if (score > 0) {
      onSaveClassicSession({
        board,
        score,
        sessionCoins,
        comboStreak,
        graceMoves,
        tray,
        usedRevive,
        updatedAt: Date.now(),
      });
    }
  }, [
    mode,
    board,
    score,
    sessionCoins,
    comboStreak,
    graceMoves,
    tray,
    usedRevive,
    isGameOver,
    onSaveClassicSession,
  ]);

  const showFloating = useCallback((text: string, subtext?: string) => {
    const id = bannerIdRef.current++;
    setBanner({ id, text, subtext });
    window.setTimeout(() => {
      setBanner((curr) => (curr?.id === id ? null : curr));
    }, 950);
  }, []);

  const remainingIceCount = useMemo(() => {
    let count = 0;
    board.forEach((row) =>
      row.forEach((cell) => {
        if (cell?.ice && cell.ice > 0) count++;
      })
    );
    return count;
  }, [board]);

  const checkAdventureVictory = useCallback(
    (
      nextBoard: BoardGrid,
      nextScore: number,
      nextGems: Record<GemTargetType, number>
    ): boolean => {
      if (mode !== 'adventure' || !levelDef) return false;
      if (levelDef.goal.score && nextScore < levelDef.goal.score) return false;

      if (levelDef.goal.gems) {
        for (const [gType, req] of Object.entries(levelDef.goal.gems)) {
          if ((nextGems[gType as GemTargetType] || 0) < (req || 0)) return false;
        }
      }

      if (levelDef.goal.clearIce) {
        for (let r = 0; r < GRID_ROWS; r++) {
          for (let c = 0; c < GRID_SIZE; c++) {
            if (nextBoard[r][c]?.ice && nextBoard[r][c]!.ice! > 0) return false;
          }
        }
      }

      return true;
    },
    [mode, levelDef]
  );

  const evaluateMovesLeft = useCallback(
    (nextBoard: BoardGrid, nextTray: (PieceInstance | null)[]) => {
      const remainingPieces = nextTray.filter((p): p is PieceInstance => p !== null);
      if (remainingPieces.length === 0) return;

      const anyFits = remainingPieces.some((p) => canPlaceMatrixAnywhere(nextBoard, p.matrix));
      if (!anyFits) {
        if (!usedRevive) {
          setShowReviveModal(true);
        } else {
          sound.gameOver();
          setIsGameOver(true);
          onUpdateProfile((prev) => ({ ...prev, gamesPlayed: prev.gamesPlayed + 1 }));
          monetization.maybeShowInterstitial(profile.removeAds);
        }
      }
    },
    [usedRevive, onUpdateProfile, profile.removeAds]
  );

  // Preview lines that will clear if dropped here
  const previewClearCoords = useMemo(() => {
    const coords = new Set<string>();
    if (!drag || !drag.hoverCell) return coords;
    const { r: sr, c: sc } = drag.hoverCell;
    const { matrix, color } = drag.piece;
    if (!canPlaceAt(board, matrix, sr, sc)) return coords;

    const temp = board.map((row) => [...row]);
    for (let pr = 0; pr < matrix.length; pr++) {
      for (let pc = 0; pc < matrix[0].length; pc++) {
        if (matrix[pr][pc] === 1) {
          temp[sr + pr][sc + pc] = { color };
        }
      }
    }

    for (let r = 0; r < GRID_ROWS; r++) {
      if (temp[r].every((cell) => cell !== null)) {
        for (let c = 0; c < GRID_SIZE; c++) coords.add(`${r},${c}`);
      }
    }
    for (let c = 0; c < GRID_SIZE; c++) {
      let full = true;
      for (let r = 0; r < GRID_ROWS; r++) {
        if (temp[r][c] === null) {
          full = false;
          break;
        }
      }
      if (full) {
        for (let r = 0; r < GRID_ROWS; r++) coords.add(`${r},${c}`);
      }
    }
    return coords;
  }, [drag, board]);

  const commitPlacement = useCallback(
    (trayIndex: number, piece: PieceInstance, startR: number, startC: number) => {
      const nextBoard: BoardGrid = board.map((row) =>
        row.map((cell) => (cell ? { ...cell } : null))
      );

      let placedCells = 0;
      for (let pr = 0; pr < piece.matrix.length; pr++) {
        for (let pc = 0; pc < piece.matrix[0].length; pc++) {
          if (piece.matrix[pr][pc] === 1) {
            const gemInfo = piece.gems?.find((g) => g.r === pr && g.c === pc);
            nextBoard[startR + pr][startC + pc] = {
              color: piece.color,
              gem: gemInfo?.type,
            };
            placedCells++;
          }
        }
      }

      const { rows: fullRows, columns: fullCols } = findCompletedLines(nextBoard);

      const totalLines = fullRows.length + fullCols.length;
      let earnedScore = placedCells * 10;
      let earnedCoins = 0;
      let gemsFoundThisTurn = 0;
      let iceSmashedThisTurn = 0;
      let nextStreak = comboStreak;
      let nextGrace = graceMoves;
      const nextGems = { ...collectedGems };

      if (totalLines > 0) {
        nextStreak = comboStreak + 1;
        nextGrace = 1;

        const toProcess = new Set<string>();
        fullRows.forEach((r) => {
          for (let c = 0; c < GRID_SIZE; c++) toProcess.add(`${r},${c}`);
        });
        fullCols.forEach((c) => {
          for (let r = 0; r < GRID_ROWS; r++) toProcess.add(`${r},${c}`);
        });

        setClearingCoords(toProcess);
        window.setTimeout(() => setClearingCoords(new Set()), 190);

        const burstCells: BurstCell[] = [];

        toProcess.forEach((key) => {
          const [rStr, cStr] = key.split(',');
          const r = Number(rStr);
          const c = Number(cStr);
          const cell = nextBoard[r][c];
          if (!cell) return;

          burstCells.push({ r, c, color: cell.color });

          if (cell.ice && cell.ice >= 2) {
            nextBoard[r][c] = { ...cell, ice: 1 };
            iceSmashedThisTurn++;
          } else {
            if (cell.ice === 1) iceSmashedThisTurn++;
            if (cell.gem) {
              nextGems[cell.gem] = (nextGems[cell.gem] || 0) + 1;
              gemsFoundThisTurn++;
              earnedCoins += 3;
            }
            nextBoard[r][c] = null;
          }
        });

        // Trigger 60fps gem shatter particles!
        particleRef.current?.emitCells(burstCells, GRID_SIZE);

        const boardCompletelyEmpty = nextBoard.every((row) =>
          row.every((cell) => cell === null)
        );

        const lineBonus =
          totalLines * 120 * (totalLines > 1 ? totalLines : 1) * Math.min(6, nextStreak);
        earnedScore += lineBonus + (boardCompletelyEmpty ? 500 : 0);
        earnedCoins += totalLines * 4 + (nextStreak > 1 ? nextStreak * 2 : 0);

        sound.lineClear(totalLines, nextStreak);
        if (totalLines >= 2 || nextStreak >= 2) {
          setShaking(true);
          window.setTimeout(() => setShaking(false), 230);
        }

        const label = boardCompletelyEmpty
          ? 'PERFECT CLEAR! +500'
          : totalLines >= 4
          ? 'MEGA BLAST!'
          : totalLines === 3
          ? 'TRIPLE POP!'
          : totalLines === 2
          ? 'DOUBLE POP!'
          : nextStreak >= 2
          ? `COMBO x${nextStreak}!`
          : 'LINE CLEAR!';
        showFloating(label, `+${earnedScore}`);
      } else {
        sound.place();
        if (nextGrace > 0) {
          nextGrace -= 1;
        } else {
          nextStreak = 0;
        }
      }

      const updatedScore = score + earnedScore;
      setBoard(nextBoard);
      setScore(updatedScore);
      setComboStreak(nextStreak);
      setGraceMoves(nextGrace);
      setCollectedGems(nextGems);

      if (earnedCoins > 0) {
        setSessionCoins((c) => c + earnedCoins);
      }

      onUpdateProfile((prev) => ({
        ...prev,
        tutorialSeen: true,
        highScore:
          mode === 'classic' ? Math.max(prev.highScore, updatedScore) : prev.highScore,
        coins: prev.coins + earnedCoins,
        stats: {
          totalLinesCleared: prev.stats.totalLinesCleared + totalLines,
          maxComboReached: Math.max(prev.stats.maxComboReached, nextStreak),
          maxLinesSingleMove: Math.max(prev.stats.maxLinesSingleMove, totalLines),
          totalGemsCollected: prev.stats.totalGemsCollected + gemsFoundThisTurn,
          totalIceSmashed: prev.stats.totalIceSmashed + iceSmashedThisTurn,
          totalScoreEarned: prev.stats.totalScoreEarned + earnedScore,
        },
      }));

      if (checkAdventureVictory(nextBoard, updatedScore, nextGems)) {
        sound.levelWin();
        const reward = levelDef?.rewardCoins || 50;
        const stars = updatedScore >= (levelDef?.goal.score || 300) * 1.4 ? 3 : 2;
        setLevelWon(true);
        onUpdateProfile((prev) => ({
          ...prev,
          coins: prev.coins + reward,
          completedLevels: {
            ...prev.completedLevels,
            [levelDef!.id]: Math.max(prev.completedLevels[levelDef!.id] || 0, stars),
          },
          gamesPlayed: prev.gamesPlayed + 1,
        }));
        return;
      }

      let nextTray = tray.map((item, idx) => (idx === trayIndex ? null : item));
      if (nextTray.every((item) => item === null)) {
        nextTray = generateTrayPieces(nextBoard, updatedScore, neededGemTypes);
      }
      setTray(nextTray);

      evaluateMovesLeft(nextBoard, nextTray);
    },
    [
      board,
      comboStreak,
      graceMoves,
      collectedGems,
      score,
      mode,
      tray,
      neededGemTypes,
      levelDef,
      onUpdateProfile,
      showFloating,
      checkAdventureVictory,
      evaluateMovesLeft,
    ]
  );

  const computeHoverCell = useCallback(
    (clientX: number, clientY: number, offsetY: number, piece: PieceInstance) => {
      if (!boardRef.current) return null;
      const rect = boardRef.current.getBoundingClientRect();
      const pad = 8;
      const gap = 2.5;
      const cellSize = (rect.width - pad * 2 - gap * (GRID_SIZE - 1)) / GRID_SIZE;
      const stride = cellSize + gap;
      const pieceWidthPx = piece.matrix[0].length * stride - gap;
      const pieceHeightPx = piece.matrix.length * stride - gap;

      const topLeftX = clientX - pieceWidthPx / 2;
      const topLeftY = clientY + offsetY - pieceHeightPx / 2;

      const c = Math.round((topLeftX - (rect.left + pad)) / stride);
      const r = Math.round((topLeftY - (rect.top + pad)) / stride);

      if (canPlaceAt(board, piece.matrix, r, c)) {
        return { r, c };
      }
      return null;
    },
    [board]
  );

  useEffect(() => {
    if (!drag) return;

    const handleMove = (e: PointerEvent) => {
      e.preventDefault();
      const hoverCell = computeHoverCell(e.clientX, e.clientY, drag.offsetY, drag.piece);
      setDrag((prev) =>
        prev
          ? {
              ...prev,
              clientX: e.clientX,
              clientY: e.clientY,
              hoverCell,
            }
          : null
      );
    };

    const handleUp = () => {
      if (drag.hoverCell && canPlaceAt(board, drag.piece.matrix, drag.hoverCell.r, drag.hoverCell.c)) {
        commitPlacement(drag.trayIndex, drag.piece, drag.hoverCell.r, drag.hoverCell.c);
      } else {
        sound.invalid();
      }
      setDrag(null);
    };

    window.addEventListener('pointermove', handleMove, { passive: false });
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleUp);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleUp);
    };
  }, [drag, board, computeHoverCell, commitPlacement]);

  const handleStartDrag = (
    e: React.PointerEvent,
    trayIndex: number,
    piece: PieceInstance
  ) => {
    if (isGameOver || levelWon || activeTool !== 'none') return;
    e.preventDefault();
    sound.pickup();
    const offsetY = e.pointerType === 'touch' ? -74 : 0;
    const hoverCell = computeHoverCell(e.clientX, e.clientY, offsetY, piece);
    setDrag({
      trayIndex,
      piece,
      clientX: e.clientX,
      clientY: e.clientY,
      offsetY,
      hoverCell,
    });
  };

  const triggerPowerUp = (type: keyof PowerUpInventory) => {
    if (profile.powerUps[type] <= 0) {
      sound.tap();
      setPowerUpPrompt(type);
      return;
    }

    if (type === 'hammer') {
      sound.tap();
      setActiveTool((curr) => (curr === 'hammer' ? 'none' : 'hammer'));
      return;
    }

    if (type === 'bomb') {
      sound.tap();
      setActiveTool((curr) => (curr === 'bomb' ? 'none' : 'bomb'));
      return;
    }

    if (type === 'rotate') {
      sound.tap();
      setActiveTool('none');
      setTray((prev) =>
        prev.map((p) =>
          p
            ? {
                ...p,
                matrix: rotateMatrixClockwise(p.matrix),
                gems: undefined,
              }
            : null
        )
      );
      onUpdateProfile((prev) => ({
        ...prev,
        powerUps: { ...prev.powerUps, rotate: Math.max(0, prev.powerUps.rotate - 1) },
      }));
    }

    if (type === 'reroll') {
      sound.tap();
      setActiveTool('none');
      const fresh = generateTrayPieces(board, score, neededGemTypes);
      setTray(fresh);
      onUpdateProfile((prev) => ({
        ...prev,
        powerUps: { ...prev.powerUps, reroll: Math.max(0, prev.powerUps.reroll - 1) },
      }));
      evaluateMovesLeft(board, fresh);
    }
  };

  const handleBoardCellTap = (r: number, c: number) => {
    if (activeTool === 'none') return;

    if (activeTool === 'hammer') {
      const targetCell = board[r][c];
      if (!targetCell) return;

      sound.hammerHit();
      const nextBoard = board.map((row) => row.map((cell) => (cell ? { ...cell } : null)));
      const nextGems = { ...collectedGems };
      let gemGot = 0;
      let iceGot = 0;

      particleRef.current?.emitCells([{ r, c, color: targetCell.color }], GRID_SIZE);

      if (targetCell.ice && targetCell.ice >= 2) {
        nextBoard[r][c] = { ...targetCell, ice: 1 };
        iceGot = 1;
      } else {
        if (targetCell.ice === 1) iceGot = 1;
        if (targetCell.gem) {
          nextGems[targetCell.gem] = (nextGems[targetCell.gem] || 0) + 1;
          gemGot = 1;
        }
        nextBoard[r][c] = null;
      }

      setActiveTool('none');
      setBoard(nextBoard);
      setCollectedGems(nextGems);
      const updatedScore = score + 30;
      setScore(updatedScore);
      showFloating('SMASH!', '+30');

      onUpdateProfile((prev) => ({
        ...prev,
        powerUps: { ...prev.powerUps, hammer: Math.max(0, prev.powerUps.hammer - 1) },
        highScore: mode === 'classic' ? Math.max(prev.highScore, updatedScore) : prev.highScore,
        stats: {
          ...prev.stats,
          totalGemsCollected: prev.stats.totalGemsCollected + gemGot,
          totalIceSmashed: prev.stats.totalIceSmashed + iceGot,
          totalScoreEarned: prev.stats.totalScoreEarned + 30,
        },
      }));

      if (checkAdventureVictory(nextBoard, updatedScore, nextGems)) {
        sound.levelWin();
        setLevelWon(true);
      }
      return;
    }

    if (activeTool === 'bomb') {
      sound.bombBlast();
      const nextBoard = board.map((row) => row.map((cell) => (cell ? { ...cell } : null)));
      const nextGems = { ...collectedGems };
      const burstCells: BurstCell[] = [];
      let blasted = 0;
      let gemsGot = 0;
      let iceGot = 0;

      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const nr = r + dr;
          const nc = c + dc;
          if (nr >= 0 && nr < GRID_ROWS && nc >= 0 && nc < GRID_SIZE && nextBoard[nr][nc]) {
            const target = nextBoard[nr][nc]!;
            burstCells.push({ r: nr, c: nc, color: target.color });
            if (target.gem) {
              nextGems[target.gem] = (nextGems[target.gem] || 0) + 1;
              gemsGot++;
            }
            if (target.ice) iceGot++;
            nextBoard[nr][nc] = null;
            blasted++;
          }
        }
      }

      particleRef.current?.emitCells(burstCells, GRID_SIZE);
      setShaking(true);
      window.setTimeout(() => setShaking(false), 230);
      setActiveTool('none');
      setBoard(nextBoard);
      setCollectedGems(nextGems);
      const updatedScore = score + blasted * 25;
      setScore(updatedScore);
      showFloating('BOOM! 3x3 CLEAR', `+${blasted * 25}`);

      onUpdateProfile((prev) => ({
        ...prev,
        powerUps: { ...prev.powerUps, bomb: Math.max(0, prev.powerUps.bomb - 1) },
        highScore: mode === 'classic' ? Math.max(prev.highScore, updatedScore) : prev.highScore,
        stats: {
          ...prev.stats,
          totalGemsCollected: prev.stats.totalGemsCollected + gemsGot,
          totalIceSmashed: prev.stats.totalIceSmashed + iceGot,
          totalScoreEarned: prev.stats.totalScoreEarned + blasted * 25,
        },
      }));

      if (checkAdventureVictory(nextBoard, updatedScore, nextGems)) {
        sound.levelWin();
        setLevelWon(true);
      }
    }
  };

  // Clear the center 4x4 area on the 10-column, 6-row board.
  const executeRevive = () => {
    const nextBoard = board.map((row) => row.map((cell) => (cell ? { ...cell } : null)));
    const burstCells: BurstCell[] = [];
    for (let r = 1; r <= 4; r++) {
      for (let c = 3; c <= 6; c++) {
        if (nextBoard[r][c]) {
          burstCells.push({ r, c, color: nextBoard[r][c]!.color });
        }
        nextBoard[r][c] = null;
      }
    }
    particleRef.current?.emitCells(burstCells, GRID_SIZE);
    const freshTray = generateTrayPieces(nextBoard, score, neededGemTypes);
    sound.bombBlast();
    setBoard(nextBoard);
    setTray(freshTray);
    setUsedRevive(true);
    setShowReviveModal(false);
    showFloating('SECOND CHANCE!', 'Center Cleared');
  };

  const handleWatchAdRevive = async () => {
    const ok = await monetization.showRewardedAd('Second Chance: Clear Center 4x4', true);
    if (ok) executeRevive();
  };

  const handleCoinRevive = () => {
    if (profile.coins < APP_CONFIG.economy.reviveCoinCost) return;
    onUpdateProfile((prev) => ({
      ...prev,
      coins: prev.coins - APP_CONFIG.economy.reviveCoinCost,
    }));
    executeRevive();
  };

  const handleRestart = () => {
    sound.tap();
    if (mode === 'classic') onSaveClassicSession(null);
    const freshBoard = buildLevelBoard(levelDef);
    setBoard(freshBoard);
    setScore(0);
    setSessionCoins(0);
    setComboStreak(0);
    setGraceMoves(0);
    setCollectedGems({ ruby: 0, emerald: 0, diamond: 0 });
    setTray(generateTrayPieces(freshBoard, 0, neededGemTypes));
    setUsedRevive(false);
    setShowReviveModal(false);
    setIsGameOver(false);
    setLevelWon(false);
    setDoubledWinCoins(false);
    setActiveTool('none');
  };

  const cellPx = boardLayout.cell;

  return (
    <div className="flex-1 flex flex-col justify-between px-2.5 py-2 max-w-[560px] w-full mx-auto relative select-none min-h-0">
      {/* Top HUD */}
      <div className="flex items-center justify-between gap-1.5 shrink-0">
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => {
              sound.tap();
              onExit();
            }}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white"
            aria-label="Home"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>

          <button
            onClick={() => {
              sound.tap();
              onUpdateProfile((prev) => ({ ...prev, musicEnabled: !prev.musicEnabled }));
            }}
            title="Toggle Ambient Music"
            className={`p-2 rounded-xl border ${
              profile.musicEnabled
                ? 'bg-amber-400/20 border-amber-300/40 text-amber-300'
                : 'bg-white/5 border-white/10 text-slate-400'
            }`}
          >
            <Music className="w-4 h-4" />
          </button>
        </div>

        {mode === 'classic' ? (
          <div className="flex items-center gap-2">
            <div className="px-3 py-1 rounded-2xl bg-black/35 border border-white/10 text-center">
              <div className="text-[10px] uppercase font-bold text-indigo-200">Score</div>
              <div className="text-base sm:text-lg font-black text-white leading-tight">
                {score.toLocaleString()}
              </div>
            </div>
            <div className="px-2.5 py-1 rounded-2xl bg-amber-500/15 border border-amber-400/30 text-center">
              <div className="text-[10px] uppercase font-bold text-amber-200 flex items-center justify-center gap-1">
                <Trophy className="w-3 h-3 text-amber-300" /> Best
              </div>
              <div className="text-sm sm:text-base font-black text-amber-300 leading-tight">
                {Math.max(profile.highScore, score).toLocaleString()}
              </div>
            </div>
            {comboStreak >= 2 && (
              <div className="px-2 py-1 rounded-xl bg-gradient-to-r from-orange-500 to-pink-500 text-white font-black text-xs shadow animate-pulse">
                🔥x{comboStreak}
              </div>
            )}
          </div>
        ) : (
          <div className="flex-1 px-2.5 py-1 rounded-2xl bg-black/35 border border-white/15 flex items-center justify-between gap-1.5 min-w-0">
            <div className="truncate">
              <div className="text-[10px] font-extrabold uppercase text-emerald-300 truncate">
                Lv.{levelDef?.id} • {levelDef?.chapter}
              </div>
              <div className="text-xs font-black text-white">{score} pts</div>
            </div>

            <div className="flex items-center gap-1.5 text-xs font-extrabold shrink-0">
              {levelDef?.goal.gems &&
                Object.entries(levelDef.goal.gems).map(([gType, target]) => (
                  <div
                    key={gType}
                    className="flex items-center gap-1 px-1.5 py-0.5 rounded-lg bg-white/10"
                  >
                    <GemBadge type={gType as GemTargetType} className="w-3.5 h-3.5" />
                    <span>
                      {Math.min(target || 0, collectedGems[gType as GemTargetType] || 0)}/
                      {target}
                    </span>
                  </div>
                ))}
              {levelDef?.goal.clearIce && (
                <div className="px-1.5 py-0.5 rounded-lg bg-sky-500/20 text-sky-200">
                  ❄️{remainingIceCount}
                </div>
              )}
              {levelDef?.goal.score && (
                <div className="px-1.5 py-0.5 rounded-lg bg-amber-500/20 text-amber-200">
                  🎯{levelDef.goal.score}
                </div>
              )}
            </div>
          </div>
        )}

        <div className="px-2.5 py-1.5 rounded-xl bg-black/35 border border-amber-400/35 flex items-center gap-1 text-xs font-black text-amber-300 shrink-0">
          <Coins className="w-3.5 h-3.5" /> {profile.coins}
        </div>
      </div>

      {/* Tool Targeting Banner */}
      {activeTool !== 'none' && (
        <div className="mt-1 py-1 px-3 rounded-xl bg-rose-500/30 border border-rose-400 text-center text-xs font-extrabold text-rose-100 animate-pulse shrink-0">
          {activeTool === 'hammer'
            ? '🔨 Tap a block to break it.'
            : '💣 Tap a block to clear a 3x3 area.'}
        </div>
      )}

      {/* Measure the available space instead of relying on modern viewport CSS support. */}
      <div ref={boardSpaceRef} className="flex-1 min-h-[90px] flex items-center justify-center py-1">
        <div
          ref={boardRef}
          style={{
            width: boardLayout.width,
            height: boardLayout.height,
            gridTemplateColumns: `repeat(${GRID_SIZE}, minmax(0, 1fr))`,
            gridTemplateRows: `repeat(${GRID_ROWS}, minmax(0, 1fr))`,
            background: theme.boardBg,
            borderColor: activeTool !== 'none' ? '#fb7185' : theme.boardBorder,
          }}
          role="grid"
          aria-label="Game board: 10 columns, 6 rows"
          aria-colcount={GRID_SIZE}
          aria-rowcount={GRID_ROWS}
          data-testid="game-board"
          className={`shrink-0 rounded-2xl border-2 p-[6px] grid gap-[2.5px] shadow-2xl relative ${
            shaking ? 'animate-boardShake' : ''
          }`}
        >
          {board.map((row, r) =>
            row.map((cell, c) => {
              const coordKey = `${r},${c}`;
              const isClearing = clearingCoords.has(coordKey);
              const lineClearColor = previewClearCoords.has(coordKey)
                ? drag?.piece.color || null
                : null;

              let ghostPieceCell: { color: BlockColorId; gem?: GemTargetType } | null = null;
              if (!cell && drag?.hoverCell) {
                const pr = r - drag.hoverCell.r;
                const pc = c - drag.hoverCell.c;
                if (
                  pr >= 0 &&
                  pr < drag.piece.matrix.length &&
                  pc >= 0 &&
                  pc < drag.piece.matrix[0].length &&
                  drag.piece.matrix[pr][pc] === 1
                ) {
                  const g = drag.piece.gems?.find((item) => item.r === pr && item.c === pc);
                  ghostPieceCell = { color: drag.piece.color, gem: g?.type };
                }
              }

              return (
                <div
                  key={coordKey}
                  role="gridcell"
                  aria-label={`Row ${r + 1}, column ${c + 1}`}
                  onClick={() => handleBoardCellTap(r, c)}
                  style={{ background: theme.emptyCellBg }}
                  className={`rounded-[5px] relative ${
                    activeTool !== 'none'
                      ? 'cursor-crosshair hover:ring-2 hover:ring-rose-400'
                      : ''
                  }`}
                >
                  {cell ? (
                    <BlockTile
                      color={cell.color}
                      theme={theme}
                      gem={cell.gem}
                      ice={cell.ice}
                      previewClearColor={lineClearColor}
                      clearing={isClearing}
                    />
                  ) : ghostPieceCell ? (
                    <BlockTile
                      color={ghostPieceCell.color}
                      theme={theme}
                      gem={ghostPieceCell.gem}
                      ghost={!lineClearColor}
                      previewClearColor={lineClearColor}
                    />
                  ) : null}
                </div>
              );
            })
          )}

          {/* 60fps Canvas Shatter Particles */}
          <ParticleLayer ref={particleRef} boardPx={boardPx} boardHeight={boardLayout.height} />

          {/* Floating Combo / Score Banner */}
          {banner && (
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center z-20 animate-floatUp">
              <div className="px-4 py-1.5 rounded-2xl bg-gradient-to-r from-amber-400 via-pink-500 to-purple-600 text-white font-black text-lg shadow-2xl border border-white/40 tracking-wide">
                {banner.text}
              </div>
              {banner.subtext && (
                <div className="text-amber-300 font-black text-base drop-shadow mt-0.5">
                  {banner.subtext}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Controls: First-time hint + 3-Piece Tray + 4 Power-Ups */}
      <div className="shrink-0 space-y-1.5">
        {!profile.tutorialSeen && score === 0 && (
          <div className="text-center text-[11px] font-extrabold text-amber-200 animate-pulse">
            👆 Drag a piece onto the 10x6 board.
          </div>
        )}

        <div data-testid="piece-tray" className="h-[76px] rounded-2xl bg-black/30 border border-white/10 px-2 py-1 grid grid-cols-3 items-center justify-items-center">
          {tray.map((piece, idx) => {
            if (!piece) {
              return <div key={idx} className="w-full h-full" />;
            }
            const isBeingDragged = drag?.trayIndex === idx;
            const fits = canPlaceMatrixAnywhere(board, piece.matrix);
            const miniSize = Math.max(
              11,
              Math.min(17, Math.floor(58 / Math.max(piece.matrix.length, piece.matrix[0].length)))
            );

            return (
              <div
                key={piece.uid}
                data-testid="tray-piece"
                aria-label={`Piece ${idx + 1}`}
                style={{ touchAction: 'none' }}
                onPointerDown={(e) => handleStartDrag(e, idx, piece)}
                className={`w-full h-full flex items-center justify-center cursor-grab active:cursor-grabbing transition-opacity ${
                  isBeingDragged ? 'opacity-15' : fits ? 'opacity-100' : 'opacity-40'
                }`}
              >
                <div
                  style={{
                    gridTemplateColumns: `repeat(${piece.matrix[0].length}, ${miniSize}px)`,
                  }}
                  className="grid gap-[2px] pointer-events-none"
                >
                  {piece.matrix.map((row, r) =>
                    row.map((val, c) => {
                      const gemObj = piece.gems?.find((g) => g.r === r && g.c === c);
                      return (
                        <div
                          key={`${r}_${c}`}
                          style={{ width: miniSize, height: miniSize }}
                        >
                          {val === 1 ? (
                            <BlockTile
                              color={piece.color}
                              theme={theme}
                              gem={gemObj?.type}
                            />
                          ) : null}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* 4 Power-Ups Bar */}
        <div className="grid grid-cols-4 gap-1.5">
          <button
            onClick={() => triggerPowerUp('hammer')}
            className={`py-1.5 px-2 rounded-xl border flex items-center justify-between text-[11px] font-extrabold transition active:scale-95 ${
              activeTool === 'hammer'
                ? 'bg-amber-500 text-slate-950 border-amber-200'
                : 'bg-white/10 border-white/15 text-white'
            }`}
          >
            <span className="flex items-center gap-1 truncate">
              <Hammer className="w-3.5 h-3.5 text-amber-300 shrink-0" /> Hit
            </span>
            <span className="px-1 py-0.5 rounded bg-black/40 text-[10px] text-amber-300">
              {profile.powerUps.hammer > 0 ? profile.powerUps.hammer : '+Ad'}
            </span>
          </button>

          <button
            onClick={() => triggerPowerUp('bomb')}
            className={`py-1.5 px-2 rounded-xl border flex items-center justify-between text-[11px] font-extrabold transition active:scale-95 ${
              activeTool === 'bomb'
                ? 'bg-rose-500 text-white border-rose-300'
                : 'bg-white/10 border-white/15 text-white'
            }`}
          >
            <span className="flex items-center gap-1 truncate">
              <Flame className="w-3.5 h-3.5 text-rose-400 shrink-0" /> Bomb
            </span>
            <span className="px-1 py-0.5 rounded bg-black/40 text-[10px] text-amber-300">
              {profile.powerUps.bomb > 0 ? profile.powerUps.bomb : '+Ad'}
            </span>
          </button>

          <button
            onClick={() => triggerPowerUp('rotate')}
            className="py-1.5 px-2 rounded-xl bg-white/10 border border-white/15 flex items-center justify-between text-[11px] font-extrabold text-white transition active:scale-95"
          >
            <span className="flex items-center gap-1 truncate">
              <RotateCw className="w-3.5 h-3.5 text-sky-400 shrink-0" /> Turn
            </span>
            <span className="px-1 py-0.5 rounded bg-black/40 text-[10px] text-amber-300">
              {profile.powerUps.rotate > 0 ? profile.powerUps.rotate : '+Ad'}
            </span>
          </button>

          <button
            onClick={() => triggerPowerUp('reroll')}
            className="py-1.5 px-2 rounded-xl bg-white/10 border border-white/15 flex items-center justify-between text-[11px] font-extrabold text-white transition active:scale-95"
          >
            <span className="flex items-center gap-1 truncate">
              <RefreshCw className="w-3.5 h-3.5 text-emerald-400 shrink-0" /> Tray
            </span>
            <span className="px-1 py-0.5 rounded bg-black/40 text-[10px] text-amber-300">
              {profile.powerUps.reroll > 0 ? profile.powerUps.reroll : '+Ad'}
            </span>
          </button>
        </div>
      </div>

      {/* Floating Piece when not snapped onto empty board cells */}
      {drag && !drag.hoverCell && (
        <div
          style={{
            left: drag.clientX,
            top: drag.clientY + drag.offsetY,
            transform: 'translate(-50%, -50%)',
          }}
          className="fixed z-50 pointer-events-none drop-shadow-2xl opacity-90"
        >
          <div
            style={{
              gridTemplateColumns: `repeat(${drag.piece.matrix[0].length}, ${cellPx}px)`,
            }}
            className="grid gap-[2.5px]"
          >
            {drag.piece.matrix.map((row, r) =>
              row.map((val, c) => {
                const gemObj = drag.piece.gems?.find((g) => g.r === r && g.c === c);
                return (
                  <div key={`${r}_${c}`} style={{ width: cellPx, height: cellPx }}>
                    {val === 1 ? (
                      <BlockTile
                        color={drag.piece.color}
                        theme={theme}
                        gem={gemObj?.type}
                      />
                    ) : null}
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* Out-of-PowerUp Refill Modal */}
      {powerUpPrompt && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-xs rounded-3xl bg-gradient-to-b from-[#252059] to-[#12102e] border border-white/15 p-5 text-center shadow-2xl animate-popIn">
            <Sparkles className="w-9 h-9 text-amber-300 mx-auto mb-2" />
            <h3 className="text-lg font-black text-white capitalize mb-1">
              Get {powerUpPrompt} Power-Up!
            </h3>
            <p className="text-xs text-indigo-200 mb-4">
              Watch a video ad to get one free {powerUpPrompt} power-up.
            </p>
            <div className="space-y-2.5">
              <button
                onClick={async () => {
                  const type = powerUpPrompt;
                  setPowerUpPrompt(null);
                  const ok = await monetization.showRewardedAd(`Free +1 ${type.toUpperCase()}`);
                  if (ok) {
                    onUpdateProfile((prev) => ({
                      ...prev,
                      powerUps: { ...prev.powerUps, [type]: prev.powerUps[type] + 1 },
                    }));
                  }
                }}
                className="w-full py-3 rounded-2xl bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 font-black text-xs flex items-center justify-center gap-1.5"
              >
                <Film className="w-4 h-4" /> Watch Ad (+1 Free)
              </button>

              <button
                disabled={profile.coins < APP_CONFIG.economy.powerUpCosts[powerUpPrompt]}
                onClick={() => {
                  const type = powerUpPrompt;
                  const cost = APP_CONFIG.economy.powerUpCosts[type];
                  onUpdateProfile((prev) => ({
                    ...prev,
                    coins: prev.coins - cost,
                    powerUps: { ...prev.powerUps, [type]: prev.powerUps[type] + 1 },
                  }));
                  setPowerUpPrompt(null);
                }}
                className="w-full py-2.5 rounded-2xl bg-white/10 disabled:opacity-40 text-white font-bold text-xs"
              >
                Buy with {APP_CONFIG.economy.powerUpCosts[powerUpPrompt]} Coins
              </button>

              <button
                onClick={() => setPowerUpPrompt(null)}
                className="text-xs text-slate-400 pt-1"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Second Chance Revive Modal */}
      {showReviveModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-3xl bg-gradient-to-b from-[#2b1d54] to-[#140e2e] border border-amber-400/35 p-6 text-center shadow-2xl animate-popIn">
            <div className="inline-block px-3 py-1 rounded-full bg-rose-500/20 text-rose-300 text-xs font-extrabold mb-2">
              Board Full!
            </div>
            <h2 className="text-2xl font-black text-white mb-1">Second Chance?</h2>
            <p className="text-xs text-indigo-200 mb-5">
              Clear the center 4x4 area and keep your score with a fresh set of pieces.
            </p>

            <div className="space-y-2.5">
              <button
                onClick={handleWatchAdRevive}
                className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-emerald-400 to-teal-500 text-slate-950 font-black text-sm flex items-center justify-center gap-2 shadow-lg active:scale-95 transition"
              >
                <Film className="w-4 h-4" /> Revive Free (Watch Ad)
              </button>

              <button
                disabled={profile.coins < APP_CONFIG.economy.reviveCoinCost}
                onClick={handleCoinRevive}
                className="w-full py-3 rounded-2xl bg-amber-400/20 border border-amber-400/40 disabled:opacity-40 text-amber-200 font-extrabold text-xs flex items-center justify-center gap-1.5"
              >
                <Coins className="w-4 h-4" /> Revive ({APP_CONFIG.economy.reviveCoinCost} Coins)
              </button>

              <button
                onClick={() => {
                  setShowReviveModal(false);
                  sound.gameOver();
                  setIsGameOver(true);
                  onUpdateProfile((prev) => ({ ...prev, gamesPlayed: prev.gamesPlayed + 1 }));
                  monetization.maybeShowInterstitial(profile.removeAds);
                }}
                className="w-full py-2 text-xs font-bold text-slate-400 hover:text-white"
              >
                No Thanks, End Game
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Level Victory Modal */}
      {levelWon && levelDef && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-3xl bg-gradient-to-b from-[#1e3a3a] to-[#0f172a] border border-emerald-400/40 p-6 text-center shadow-2xl animate-popIn">
            <div className="flex items-center justify-center gap-2 mb-3">
              {[1, 2, 3].map((s) => (
                <Star
                  key={s}
                  className="w-9 h-9 text-amber-300 fill-amber-300 drop-shadow animate-bounce"
                />
              ))}
            </div>
            <h2 className="text-2xl font-black text-white">Level {levelDef.id} Complete!</h2>
            <p className="text-xs text-emerald-200 mt-1 mb-4">
              Reward: +{doubledWinCoins ? levelDef.rewardCoins * 2 : levelDef.rewardCoins} Coins
            </p>

            <div className="space-y-2.5">
              {!doubledWinCoins && (
                <button
                  onClick={async () => {
                    const ok = await monetization.showRewardedAd('2X Level Victory Coins');
                    if (ok) {
                      setDoubledWinCoins(true);
                      onUpdateProfile((prev) => ({
                        ...prev,
                        coins: prev.coins + levelDef.rewardCoins,
                      }));
                    }
                  }}
                  className="w-full py-3 rounded-2xl bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 font-black text-xs flex items-center justify-center gap-1.5"
                >
                  <Film className="w-4 h-4" /> 2X Coins (+{levelDef.rewardCoins} Extra)
                </button>
              )}

              {levelDef.id < ADVENTURE_LEVELS.length ? (
                <button
                  onClick={() => onNextLevel(levelDef.id + 1)}
                  className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 text-white font-black text-sm shadow-lg"
                >
                  Next Level ({levelDef.id + 1}) →
                </button>
              ) : (
                <button
                  onClick={onExit}
                  className="w-full py-3.5 rounded-2xl bg-emerald-500 text-white font-black text-sm"
                >
                  All 50 Levels Cleared! Home
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Game Over Summary Modal */}
      {isGameOver && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-3xl bg-gradient-to-b from-[#231f54] to-[#110f29] border border-white/15 p-6 text-center shadow-2xl animate-popIn">
            <Trophy className="w-12 h-12 text-amber-400 mx-auto mb-2" />
            <h2 className="text-2xl font-black text-white">Out of Moves!</h2>
            <div className="my-4 p-4 rounded-2xl bg-black/35 border border-white/10 space-y-1">
              <div className="text-xs uppercase text-indigo-200 font-bold">Final Score</div>
              <div className="text-3xl font-black text-amber-300">
                {score.toLocaleString()}
              </div>
              <div className="text-xs text-emerald-300 font-bold pt-1">
                +{sessionCoins} Coins Earned
              </div>
            </div>

            <div className="space-y-2.5">
              <button
                onClick={handleRestart}
                style={{ background: theme.accentGradient }}
                className="w-full py-3.5 rounded-2xl text-white font-black text-sm flex items-center justify-center gap-2 shadow-lg"
              >
                <RotateCcw className="w-4 h-4" /> Play Again
              </button>
              <button
                onClick={onExit}
                className="w-full py-2.5 rounded-2xl bg-white/10 text-slate-200 font-bold text-xs"
              >
                Main Menu
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
