/**
 * Chess board component
 */

import type { BoardSize, Position, PieceInstance, Move, PlayerColor } from '@hyper-fairy-chess/shared';
import { BOARD_CONFIGS, positionToString, PIECE_BY_ID, isVoidSquare } from '@hyper-fairy-chess/shared';
import { ThreePlayerBoard } from './ThreePlayerBoard';
import './Board.css';

interface SpecialCaptureTarget {
  position: Position;
  movePosition: Position; // The move that causes this capture
}

interface BoardProps {
  size: BoardSize;
  pieces: PieceInstance[];
  selectedSquare: Position | null;
  validMoves: Position[];
  onSquareClick: (position: Position) => void;
  lastMove?: Move | null;
  validPlacementSquares?: Position[];
  isPlacementMode?: boolean;
  specialCaptureTargets?: SpecialCaptureTarget[];
  hoveredMove?: Position | null;
  onSquareHover?: (position: Position | null) => void;
  currentTurn?: PlayerColor;
  onPieceRightClick?: (pieceTypeId: string, color: PlayerColor, x: number, y: number) => void;
  flipped?: boolean;
  isViewingEnemy?: boolean; // True when viewing enemy piece moves (not executable)
  threatSquares?: Position[]; // Empty squares the selected piece could capture on, if that isn't simply where it moves
  defendedSquares?: Position[]; // Friendly pieces the selected piece defends
  checkmatedKings?: Position[]; // Squares of checkmated kings, shown in red
  checkedKings?: Position[]; // Squares of kings in check, given a red glow
}

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j', 'k', 'l'] as const;

export function Board({
  size,
  pieces,
  selectedSquare,
  validMoves,
  onSquareClick,
  lastMove,
  validPlacementSquares = [],
  isPlacementMode: _isPlacementMode = false,
  specialCaptureTargets = [],
  hoveredMove = null,
  onSquareHover,
  currentTurn,
  onPieceRightClick,
  flipped = false,
  isViewingEnemy = false,
  threatSquares = [],
  defendedSquares = [],
  checkmatedKings = [],
  checkedKings = [],
}: BoardProps) {
  // The 3-player board is three sections folded together at the centre; it is
  // not a rectangle and gets its own renderer.
  if (size === '3player') {
    return (
      <ThreePlayerBoard
        pieces={pieces}
        selectedSquare={selectedSquare}
        validMoves={validMoves}
        onSquareClick={onSquareClick}
        lastMove={lastMove}
        validPlacementSquares={validPlacementSquares}
        specialCaptureTargets={specialCaptureTargets}
        hoveredMove={hoveredMove}
        onSquareHover={onSquareHover}
        currentTurn={currentTurn}
        onPieceRightClick={onPieceRightClick}
        isViewingEnemy={isViewingEnemy}
        threatSquares={threatSquares}
        defendedSquares={defendedSquares}
        checkmatedKings={checkmatedKings}
        checkedKings={checkedKings}
      />
    );
  }

  const config = BOARD_CONFIGS[size];
  const baseFiles = FILES.slice(0, config.files);
  const baseRanks = Array.from({ length: config.ranks }, (_, i) => config.ranks - i);

  // Flip board for black player (reverse both files and ranks)
  const files = flipped ? [...baseFiles].reverse() : baseFiles;
  const ranks = flipped ? [...baseRanks].reverse() : baseRanks;

  // Create position -> piece lookup
  const pieceMap = new Map<string, PieceInstance>();
  for (const piece of pieces) {
    if (piece.position) {
      pieceMap.set(positionToString(piece.position), piece);
    }
  }

  // Create valid moves set for quick lookup
  const validMoveSet = new Set(validMoves.map(positionToString));

  const threatSet = new Set(threatSquares.map(positionToString));
  const defendedSet = new Set(defendedSquares.map(positionToString));
  const checkmatedSet = new Set(checkmatedKings.map(positionToString));
  const checkedSet = new Set(checkedKings.map(positionToString));

  // Get selected piece's owner for determining swap vs capture
  const selectedPiece = selectedSquare ? pieceMap.get(positionToString(selectedSquare)) : null;
  const selectedPieceOwner = selectedPiece?.owner;

  // Create valid placement squares set for quick lookup
  const validPlacementSet = new Set(validPlacementSquares.map(positionToString));

  // Create special capture targets set for quick lookup (only for hovered move)
  const hoveredMoveKey = hoveredMove ? positionToString(hoveredMove) : null;
  const specialCaptureSet = new Set(
    specialCaptureTargets
      .filter((t) => positionToString(t.movePosition) === hoveredMoveKey)
      .map((t) => positionToString(t.position))
  );

  // Last move squares
  const lastMoveFromKey = lastMove ? positionToString(lastMove.from) : null;
  const lastMoveToKey = lastMove ? positionToString(lastMove.to) : null;

  const isLightSquare = (fileIndex: number, rank: number): boolean => {
    return (fileIndex + rank) % 2 === 1;
  };

  const turnClass = currentTurn ? `${currentTurn}-turn` : '';

  return (
    <div className={`board-container ${turnClass}`}>
      <div
        className="board"
        style={{
          gridTemplateColumns: `repeat(${config.files}, 1fr)`,
          gridTemplateRows: `repeat(${config.ranks}, 1fr)`,
          aspectRatio: `${config.files} / ${config.ranks}`,
        }}
      >
        {ranks.map((rank) =>
          files.map((file, fileIndex) => {
            const position: Position = { file, rank: rank as Position['rank'] };
            const posKey = positionToString(position);
            const isVoid = isVoidSquare(position, size);
            const piece = pieceMap.get(posKey);
            const pieceType = piece ? PIECE_BY_ID[piece.typeId] : null;

            if (isVoid) {
              return <div key={posKey} className="square void" />;
            }

            const isSelected =
              selectedSquare &&
              selectedSquare.file === file &&
              selectedSquare.rank === rank;
            const isValidMove = validMoveSet.has(posKey);
            const isLastMoveSquare = posKey === lastMoveFromKey || posKey === lastMoveToKey;
            const isValidPlacement = validPlacementSet.has(posKey);
            const isSpecialCaptureTarget = specialCaptureSet.has(posKey);
            const isThreat = threatSet.has(posKey);
            const isDefended = defendedSet.has(posKey);
            const isCheckmated = checkmatedSet.has(posKey);

            // Determine if this is a capturable piece (valid move target with enemy piece)
            // or a swap target (valid move target with friendly piece)
            const isCapture = isValidMove && piece !== undefined && piece.owner !== selectedPieceOwner;
            const isSwap = isValidMove && piece !== undefined && piece.owner === selectedPieceOwner;

            return (
              <div
                key={posKey}
                className={`square ${isLightSquare(fileIndex, rank) ? 'light' : 'dark'} ${isSelected ? 'selected' : ''} ${isValidMove ? 'valid-move' : ''} ${isLastMoveSquare ? 'last-move' : ''} ${isValidPlacement ? 'valid-placement' : ''} ${isCapture ? 'capturable' : ''} ${isSwap ? 'swap-target' : ''} ${isSpecialCaptureTarget ? 'special-capture-target' : ''} ${isViewingEnemy && isValidMove ? 'viewing-enemy' : ''} ${isThreat ? 'threatened' : ''} ${isDefended && !isSwap ? 'defended' : ''} ${isCheckmated ? 'checkmated' : ''} ${checkedSet.has(posKey) ? 'in-check' : ''}`}
                onClick={() => onSquareClick(position)}
                onMouseEnter={() => isValidMove && onSquareHover?.(position)}
                onMouseLeave={() => isValidMove && onSquareHover?.(null)}
                onContextMenu={(e) => {
                  if (piece && onPieceRightClick) {
                    e.preventDefault();
                    onPieceRightClick(piece.typeId, piece.owner, e.clientX, e.clientY);
                  }
                }}
              >
                {piece && pieceType && (
                  <div
                    className={`piece ${piece.owner} ${piece.isFrozen ? 'frozen' : ''} ${isCapture ? 'piece-capturable' : ''} ${isSwap ? 'piece-swap' : ''} ${isSpecialCaptureTarget ? 'piece-special-capture' : ''} ${isCheckmated ? 'checkmated' : ''}`}
                    title={`${pieceType.name} (${piece.owner})`}
                  >
                    {pieceType.symbol}
                  </div>
                )}
                {isValidMove && !piece && <div className={`move-indicator ${isViewingEnemy ? 'viewing-enemy' : ''}`} />}
                {isValidPlacement && !piece && <div className="placement-indicator" />}
              </div>
            );
          })
        )}
      </div>

      {/* File labels */}
      <div
        className="file-labels"
        style={{ gridTemplateColumns: `repeat(${config.files}, 1fr)` }}
      >
        {files.map((file) => (
          <div key={file} className="label">
            {file}
          </div>
        ))}
      </div>

      {/* Rank labels */}
      <div
        className="rank-labels"
        style={{ gridTemplateRows: `repeat(${config.ranks}, 1fr)` }}
      >
        {ranks.map((rank) => (
          <div key={rank} className="label">
            {rank}
          </div>
        ))}
      </div>
    </div>
  );
}

