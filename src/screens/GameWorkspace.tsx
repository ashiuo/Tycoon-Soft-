import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Building2,
  Coins,
  FastForward,
  FlaskConical,
  Gamepad2,
  Hammer,
  Maximize2,
  Pause,
  Play,
  Redo2,
  Save,
  TrendingUp,
  Trophy,
  Undo2,
  Users,
  Volume2,
  VolumeX,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { sfx } from '../audio/sfx';
import { BuildToolMode, OfficeCanvas, RoomDragRect } from '../canvas/OfficeCanvas';
import { InspectorCard } from '../components/modals/InspectorCard';
import { ReleaseModal } from '../components/modals/ReleaseModal';
import { SaveLoadModal } from '../components/modals/SaveLoadModal';
import { BuildPanel } from '../components/panels/BuildPanel';
import { FinancePanel } from '../components/panels/FinancePanel';
import { GamesCatalogPanel } from '../components/panels/GamesCatalogPanel';
import { MarketPanel } from '../components/panels/MarketPanel';
import { ProjectsPanel } from '../components/panels/ProjectsPanel';
import { ResearchPanel } from '../components/panels/ResearchPanel';
import { StaffPanel } from '../components/panels/StaffPanel';
import { saveGameToSlot } from '../save/indexedDb';
import { stepEmployeesAnimation } from '../simulation/employees/employeeSystem';
import {
  actionApplyFloorToRoom,
  actionApplyWallMaterialToRoom,
  actionAssignEmployeeToTeam,
  actionAssignTeamTask,
  actionBuildStructure,
  actionBuildWalledRoom,
  actionCreateProject,
  actionCreateProprietaryEngine,
  actionCreateRoomZone,
  actionCreateTeam,
  actionDeleteRoom,
  actionDisbandTeam,
  actionExpandTile,
  actionFireEmployee,
  actionHireCandidate,
  actionMoveFurniture,
  actionPaintFloor,
  actionPlaceFurniture,
  actionRefreshCandidates,
  actionReleaseProject,
  actionRepayLoan,
  actionResizeRoomFromRect,
  actionRetrieveFurniture,
  actionRunMarketing,
  actionSellFurniture,
  actionSellInventoryFurniture,
  actionSetWallMaterial,
  actionStartResearch,
  actionStoreFurniture,
  actionTakeLoan,
  actionToggleProjectEmployee,
  actionTrainEmployee,
  actionUpdateRoom,
  actionUpdateTeamSettings,
  actionUpgradeProprietaryEngine,
  actionZoneRoom,
  tickSimulationDay,
} from '../simulation/engine/gameEngine';
import {
  ConstructionHistoryState,
  createEmptyConstructionHistory,
  recordConstructionChange,
  redoConstructionAction,
  undoConstructionAction,
} from '../simulation/office/constructionHistory';
import { CreateProjectInput, getProjectOverallProgress } from '../simulation/projects/projectSystem';
import { formatSimDate } from '../simulation/time/clock';
import {
  Direction,
  EmployeeSkills,
  FloorType,
  GameSpeed,
  GameState,
  MarketingChannelId,
  RecruitmentCandidate,
  ReleasedGame,
  RoomType,
  TeamTaskKind,
  TeamWorkloadMode,
  WallMaterialType,
} from '../types';

type DrawerTab = 'build' | 'staff' | 'projects' | 'research' | 'market' | 'finance' | 'games' | null;

interface GameWorkspaceProps {
  initialState: GameState;
  onLoadSlot: (slotId: string) => void;
  onReturnToTitle: () => void;
}

export const GameWorkspace: React.FC<GameWorkspaceProps> = ({
  initialState,
  onLoadSlot,
  onReturnToTitle,
}) => {
  const [gameState, setGameState] = useState<GameState>(initialState);
  const [constructionHistory, setConstructionHistory] = useState<ConstructionHistoryState>(() =>
    createEmptyConstructionHistory()
  );
  const [speed, setSpeed] = useState<GameSpeed>(1);
  const [activeDrawer, setActiveDrawer] = useState<DrawerTab>(null);
  const [tool, setTool] = useState<BuildToolMode>({ kind: 'select' });
  const [rotation, setRotation] = useState<Direction>(0);
  const [showRoomOverlay, setShowRoomOverlay] = useState(false);
  const [zoom, setZoom] = useState(2);
  const [cameraResetSeq, setCameraResetSeq] = useState(0);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string | null>(null);
  const [selectedFurnitureId, setSelectedFurnitureId] = useState<string | null>(null);
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [releasedPopup, setReleasedPopup] = useState<ReleasedGame | null>(null);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [toast, setToast] = useState<string | null>(null);

  const gameStateRef = useRef(gameState);
  gameStateRef.current = gameState;

  const toastTimerRef = useRef<number | null>(null);
  const notify = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3200);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  useEffect(() => {
    setGameState(initialState);
    setConstructionHistory(createEmptyConstructionHistory());
  }, [initialState]);

  useEffect(() => {
    if (speed === 0 || gameState.finance.isBankrupt) return;

    const intervalMs = speed === 1 ? 700 : speed === 2 ? 320 : 140;
    const timer = window.setInterval(() => {
      setGameState((prev) => {
        const res = tickSimulationDay(prev);
        if (res.events.length > 0) {
          const important = res.events.find(
            (e) =>
              e.type === 'project_ready' ||
              e.type === 'research_complete' ||
              e.type === 'year_start' ||
              e.type === 'bankrupt'
          );
          if (important) {
            notify(important.message);
            if (important.type === 'project_ready') sfx.fanfare();
          }
        }
        return res.state;
      });
    }, intervalMs);

    return () => window.clearInterval(timer);
  }, [speed, gameState.finance.isBankrupt, notify]);

  useEffect(() => {
    if (speed === 0) return;
    const stepMs = 50;
    const timer = window.setInterval(() => {
      setGameState((prev) => ({
        ...prev,
        employees: stepEmployeesAnimation(prev.employees, (stepMs / 1000) * (speed === 4 ? 1.8 : 1.0)),
      }));
    }, stepMs);
    return () => window.clearInterval(timer);
  }, [speed]);

  useEffect(() => {
    const auto = window.setInterval(() => {
      const current = gameStateRef.current;
      saveGameToSlot(current.slotId, current).catch(() => {});
    }, 45000);
    return () => window.clearInterval(auto);
  }, []);

  const commitConstruction = useCallback(
    (label: string, prevState: GameState, nextState: GameState) => {
      if (nextState === prevState || nextState.office === prevState.office) return;
      setGameState(nextState);
      setConstructionHistory((h) => recordConstructionChange(h, label, prevState, nextState));
    },
    []
  );

  const handleUndo = useCallback(() => {
    const res = undoConstructionAction(gameStateRef.current, constructionHistory);
    if (res.error) {
      sfx.error();
      notify(res.error);
      return;
    }
    sfx.click();
    setGameState(res.state);
    setConstructionHistory(res.history);
    if (res.undoneLabel) notify(`Undid: ${res.undoneLabel}`);
  }, [constructionHistory, notify]);

  const handleRedo = useCallback(() => {
    const res = redoConstructionAction(gameStateRef.current, constructionHistory);
    if (res.error) {
      sfx.error();
      notify(res.error);
      return;
    }
    sfx.click();
    setGameState(res.state);
    setConstructionHistory(res.history);
    if (res.redoneLabel) notify(`Redid: ${res.redoneLabel}`);
  }, [constructionHistory, notify]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
      } else if (e.key === 'r' || e.key === 'R') {
        setRotation((r) => ((r + 1) % 4) as Direction);
      } else if (e.key === 'Escape') {
        if (tool.kind !== 'select') setTool({ kind: 'select' });
        else setActiveDrawer(null);
      } else if (e.key === ' ') {
        e.preventDefault();
        setSpeed((s) => (s === 0 ? 1 : 0));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [tool.kind, handleUndo, handleRedo]);

  const handleTileAction = (x: number, y: number) => {
    if (tool.kind === 'structure') {
      const res = actionBuildStructure(gameState, x, y, tool.structure);
      if (res.error) {
        sfx.error();
        notify(res.error);
      } else {
        sfx.place();
        commitConstruction(`Structure: ${tool.structure}`, gameState, res.state);
      }
    } else if (tool.kind === 'floor') {
      const res = actionPaintFloor(gameState, x, y, tool.floor);
      if (res.error) {
        sfx.error();
        notify(res.error);
      } else if (res.state !== gameState) {
        sfx.place();
        commitConstruction(`Floor: ${tool.floor}`, gameState, res.state);
      }
    } else if (tool.kind === 'wall_material') {
      const res = actionSetWallMaterial(gameState, x, y, tool.wallMaterial);
      if (res.error) {
        sfx.error();
        notify(res.error);
      } else {
        sfx.place();
        commitConstruction(`Wall finish: ${tool.wallMaterial}`, gameState, res.state);
      }
    } else if (tool.kind === 'room') {
      const next = actionZoneRoom(gameState, x, y, tool.roomType);
      if (next !== gameState) {
        sfx.click();
        commitConstruction(`Zone tile (${tool.roomType})`, gameState, next);
      }
    } else if (tool.kind === 'expand') {
      const res = actionExpandTile(gameState, x, y);
      if (res.error) {
        sfx.error();
        notify(res.error);
      } else {
        sfx.place();
        commitConstruction('Expand studio floor', gameState, res.state);
      }
    } else if (tool.kind === 'furniture') {
      const res = actionPlaceFurniture(gameState, tool.furnitureType, x, y, rotation);
      if (res.error) {
        sfx.error();
        notify(res.error);
      } else {
        sfx.place();
        commitConstruction(`Place ${tool.furnitureType}`, gameState, res.state);
      }
    } else if (tool.kind === 'retrieve_furniture') {
      const res = actionRetrieveFurniture(gameState, tool.inventoryItemId, x, y, rotation);
      if (res.error) {
        sfx.error();
        notify(res.error);
      } else {
        sfx.place();
        commitConstruction(`Retrieve ${tool.furnitureType}`, gameState, res.state);
        setTool({ kind: 'select' });
        notify('Placed item from inventory');
      }
    } else if (tool.kind === 'move_furniture') {
      const res = actionMoveFurniture(gameState, tool.furnitureId, x, y, rotation);
      if (res.error) {
        sfx.error();
        notify(res.error);
      } else {
        sfx.place();
        commitConstruction('Move furniture', gameState, res.state);
        setTool({ kind: 'select' });
      }
    } else if (tool.kind === 'store_furniture') {
      const target = gameState.office.furniture.find((f) => f.x === x && f.y === y);
      if (target) {
        const res = actionStoreFurniture(gameState, target.id);
        if (res.error) {
          sfx.error();
          notify(res.error);
        } else {
          sfx.click();
          commitConstruction('Store furniture', gameState, res.state);
          notify('Stored furniture in inventory');
        }
      }
    } else if (tool.kind === 'sell_furniture') {
      const target = gameState.office.furniture.find((f) => f.x === x && f.y === y);
      if (target) {
        sfx.cash();
        commitConstruction('Sell furniture', gameState, actionSellFurniture(gameState, target.id));
      }
    }
  };

  const handleRoomDragComplete = (rect: RoomDragRect) => {
    if (tool.kind === 'draw_room') {
      const res = actionCreateRoomZone(
        gameState,
        rect.x1,
        rect.y1,
        rect.x2,
        rect.y2,
        tool.roomType
      );
      if (res.error) {
        sfx.error();
        notify(res.error);
      } else {
        sfx.place();
        commitConstruction(`Create ${tool.roomType} room`, gameState, res.state);
        notify('Room created');
      }
    } else if (tool.kind === 'build_walled_room') {
      const res = actionBuildWalledRoom(
        gameState,
        rect.x1,
        rect.y1,
        rect.x2,
        rect.y2,
        tool.roomType,
        undefined,
        tool.wallMaterial
      );
      if (res.error) {
        sfx.error();
        notify(res.error);
      } else {
        sfx.place();
        commitConstruction(`Build walled ${tool.roomType} room`, gameState, res.state);
        notify('Walled room built');
      }
    } else if (tool.kind === 'resize_room') {
      const res = actionResizeRoomFromRect(
        gameState,
        tool.roomId,
        rect.x1,
        rect.y1,
        rect.x2,
        rect.y2
      );
      if (res.error) {
        sfx.error();
        notify(res.error);
      } else {
        sfx.place();
        commitConstruction('Resize room', gameState, res.state);
        setTool({ kind: 'select' });
        notify('Room resized');
      }
    }
  };

  const handleStoreFurniture = (fid: string) => {
    const res = actionStoreFurniture(gameState, fid);
    if (res.error) {
      sfx.error();
      notify(res.error);
    } else {
      sfx.click();
      commitConstruction('Store furniture', gameState, res.state);
      notify('Stored furniture in inventory');
    }
  };

  const handleSellInventoryItem = (inventoryItemId: string) => {
    const res = actionSellInventoryFurniture(gameState, inventoryItemId);
    if (res.error) {
      sfx.error();
      notify(res.error);
    } else {
      sfx.cash();
      commitConstruction('Sell stored furniture', gameState, res.state);
      if (tool.kind === 'retrieve_furniture' && tool.inventoryItemId === inventoryItemId) {
        setTool({ kind: 'select' });
      }
      notify('Sold stored furniture');
    }
  };

  const handleUpdateRoom = (roomId: string, updates: { name?: string; roomType?: RoomType }) => {
    const res = actionUpdateRoom(gameState, roomId, updates);
    if (res.error) {
      sfx.error();
      notify(res.error);
    } else {
      commitConstruction('Edit room', gameState, res.state);
    }
  };

  const handleDeleteRoom = (roomId: string) => {
    const next = actionDeleteRoom(gameState, roomId);
    if (next !== gameState) {
      sfx.click();
      commitConstruction('Clear room zone', gameState, next);
      notify('Room zone cleared (walls & furniture preserved)');
    }
  };

  const handleApplyRoomFloor = (roomId: string, floor: FloorType) => {
    const res = actionApplyFloorToRoom(gameState, roomId, floor);
    if (res.error) {
      sfx.error();
      notify(res.error);
    } else {
      sfx.place();
      commitConstruction('Apply room flooring', gameState, res.state);
    }
  };

  const handleApplyRoomWallMaterial = (roomId: string, wallMaterial: WallMaterialType) => {
    const res = actionApplyWallMaterialToRoom(gameState, roomId, wallMaterial);
    if (res.error) {
      sfx.error();
      notify(res.error);
    } else {
      sfx.place();
      commitConstruction('Apply room wall finish', gameState, res.state);
    }
  };

  const handleHire = (cand: RecruitmentCandidate, teamId?: string | null) => {
    const res = actionHireCandidate(gameState, cand, teamId);
    if (res.error) {
      sfx.error();
      notify(res.error);
    } else {
      sfx.cash();
      setGameState(res.state);
      notify(`Hired ${cand.name}`);
    }
  };

  const handleTrain = (empId: string, skill: keyof EmployeeSkills) => {
    const res = actionTrainEmployee(gameState, empId, skill);
    if (res.error) {
      sfx.error();
      notify(res.error);
    } else {
      sfx.click();
      setGameState(res.state);
      notify('Skill training completed!');
    }
  };

  const handleCreateProject = (input: CreateProjectInput) => {
    const res = actionCreateProject(gameState, input);
    if (res.error) {
      sfx.error();
      notify(res.error);
    } else {
      sfx.place();
      setGameState(res.state);
      notify(`Started development on "${input.title}"`);
    }
  };

  const handleRunMarketing = (projectId: string, channelId: MarketingChannelId) => {
    const res = actionRunMarketing(gameState, projectId, channelId);
    if (res.error) {
      sfx.error();
      notify(res.error);
    } else {
      sfx.cash();
      setGameState(res.state);
      notify('Marketing campaign launched!');
    }
  };

  const handleRelease = (projectId: string) => {
    const res = actionReleaseProject(gameState, projectId);
    if (res.error) {
      sfx.error();
      notify(res.error);
    } else if (res.released) {
      sfx.fanfare();
      setGameState(res.state);
      setReleasedPopup(res.released);
    }
  };

  const handleStartResearch = (techId: string, teamId?: string | null) => {
    const res = actionStartResearch(gameState, techId, teamId ?? null);
    if (res.error) {
      sfx.error();
      notify(res.error);
    } else {
      sfx.click();
      setGameState(res.state);
    }
  };

  const handleCreateEngine = (name: string, featureIds: string[]) => {
    const res = actionCreateProprietaryEngine(gameState, name, featureIds);
    if (res.error) {
      sfx.error();
      notify(res.error);
    } else {
      sfx.fanfare();
      setGameState(res.state);
      notify(`Engine "${name}" built!`);
    }
  };

  const handleUpgradeEngine = (engineId: string, featureIds: string[]) => {
    const res = actionUpgradeProprietaryEngine(gameState, engineId, featureIds);
    if (res.error) {
      sfx.error();
      notify(res.error);
    } else {
      sfx.fanfare();
      setGameState(res.state);
      notify('Engine upgraded!');
    }
  };

  const handleCreateTeam = (name: string) => {
    const res = actionCreateTeam(gameState, name);
    if (res.error) {
      sfx.error();
      notify(res.error);
    } else {
      sfx.click();
      setGameState(res.state);
      notify(`Created team "${name}"`);
    }
  };

  const handleDisbandTeam = (teamId: string) => {
    const res = actionDisbandTeam(gameState, teamId);
    if (res.error) {
      sfx.error();
      notify(res.error);
    } else {
      sfx.click();
      setGameState(res.state);
      notify('Team disbanded');
    }
  };

  const handleAssignEmployeeToTeam = (employeeId: string, teamId: string | null) => {
    const res = actionAssignEmployeeToTeam(gameState, employeeId, teamId);
    if (res.error) {
      sfx.error();
      notify(res.error);
    } else {
      sfx.click();
      setGameState(res.state);
    }
  };

  const handleUpdateTeamSettings = (
    teamId: string,
    updates: { name?: string; leaderId?: string | null; workloadMode?: TeamWorkloadMode }
  ) => {
    setGameState(actionUpdateTeamSettings(gameState, teamId, updates));
  };

  const handleAssignTeamTask = (teamId: string, taskKind: TeamTaskKind, targetId?: string | null) => {
    const res = actionAssignTeamTask(gameState, teamId, taskKind, targetId ?? null);
    if (res.error) {
      sfx.error();
      notify(res.error);
    } else {
      sfx.click();
      setGameState(res.state);
    }
  };

  const toggleSound = () => {
    const next = !soundEnabled;
    sfx.enabled = next;
    setSoundEnabled(next);
  };

  const visibleProjects = gameState.projects.slice(0, 2);
  const canUndo = constructionHistory.undoStack.length > 0;
  const canRedo = constructionHistory.redoStack.length > 0;
  const nextUndoLabel = constructionHistory.undoStack[constructionHistory.undoStack.length - 1]?.label;
  const nextRedoLabel = constructionHistory.redoStack[constructionHistory.redoStack.length - 1]?.label;

  const navItems: Array<{ id: Exclude<DrawerTab, null>; label: string; icon: React.ReactNode; badge?: number }> = [
    { id: 'build', label: 'Build', icon: <Hammer className="w-4 h-4 shrink-0" /> },
    { id: 'staff', label: 'Staff', icon: <Users className="w-4 h-4 shrink-0" />, badge: gameState.employees.length },
    { id: 'projects', label: 'Projects', icon: <Gamepad2 className="w-4 h-4 shrink-0" />, badge: gameState.projects.length },
    { id: 'research', label: 'Research', icon: <FlaskConical className="w-4 h-4 shrink-0" /> },
    { id: 'market', label: 'Market', icon: <TrendingUp className="w-4 h-4 shrink-0" /> },
    { id: 'finance', label: 'Finance', icon: <Coins className="w-4 h-4 shrink-0" /> },
    { id: 'games', label: 'Catalog', icon: <Trophy className="w-4 h-4 shrink-0" />, badge: gameState.releasedGames.length },
  ];

  const selectBuildTool = (nextTool: BuildToolMode) => {
    setTool(nextTool);
    if (nextTool.kind !== 'select' && typeof window !== 'undefined' && window.innerWidth < 768) {
      setActiveDrawer(null);
    }
  };

  return (
    <div className="relative h-[100dvh] w-full max-w-full overflow-hidden bg-[#0f141c] text-slate-100 flex flex-col">
      {/* Responsive Top Studio Header */}
      <header className="shrink-0 bg-[#151c27] border-b border-[#283345] z-30">
        <div className="px-3 sm:px-4 py-2 md:h-14 md:py-0 flex flex-wrap md:flex-nowrap items-center justify-between gap-2 md:gap-4">
          <div className="flex items-center gap-2 min-w-0 flex-1 md:flex-initial">
            <Building2 className="w-4 h-4 text-[#e07a38] shrink-0" />
            <span className="font-display font-bold text-sm sm:text-base text-white truncate">
              {gameState.company.name}
            </span>
            <span className="hidden lg:inline text-xs text-slate-400 font-mono-tabular whitespace-nowrap shrink-0">
              Rep {gameState.company.reputation} · {gameState.company.fans.toLocaleString()} fans
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0 md:order-3">
            <div className="md:hidden font-mono-tabular text-xs font-bold whitespace-nowrap mr-1">
              <span className={gameState.finance.cash >= 0 ? 'text-emerald-400' : 'text-red-400'}>
                ${gameState.finance.cash.toLocaleString()}
              </span>
            </div>
            <button
              type="button"
              onClick={toggleSound}
              aria-label={soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
              className="p-2 rounded bg-[#0f141c] border border-[#283345] text-slate-300 hover:text-white cursor-pointer"
            >
              {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => setShowSaveModal(true)}
              className="px-2.5 sm:px-3 py-1.5 min-h-[34px] rounded bg-[#232f42] hover:bg-[#2d3c54] text-xs font-semibold text-white flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Save className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">Save / Menu</span>
              <span className="sm:hidden">Menu</span>
            </button>
          </div>

          <div className="w-full md:w-auto flex items-center justify-between md:justify-center gap-2 sm:gap-4 pt-1.5 md:pt-0 border-t border-[#222c3d] md:border-t-0 md:order-2">
            <div className="flex items-center gap-0.5 sm:gap-1 bg-[#0f141c] border border-[#283345] rounded p-0.5 sm:p-1">
              <span className="px-1.5 sm:px-2 text-[11px] sm:text-xs font-mono-tabular text-slate-200 whitespace-nowrap">
                {formatSimDate(gameState.date)}
              </span>
              <button
                type="button"
                onClick={() => setSpeed(0)}
                aria-label="Pause simulation"
                className={`p-1.5 rounded transition-colors cursor-pointer ${
                  speed === 0 ? 'bg-[#e07a38] text-slate-950' : 'text-slate-400 hover:text-white'
                }`}
              >
                <Pause className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setSpeed(1)}
                aria-label="Normal speed"
                className={`px-2 py-1 text-xs font-mono-tabular rounded transition-colors cursor-pointer ${
                  speed === 1 ? 'bg-[#e07a38] text-slate-950 font-semibold' : 'text-slate-400 hover:text-white'
                }`}
              >
                <Play className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setSpeed(2)}
                aria-label="Fast speed"
                className={`px-2 py-1 text-xs font-mono-tabular rounded transition-colors cursor-pointer ${
                  speed === 2 ? 'bg-[#e07a38] text-slate-950 font-semibold' : 'text-slate-400 hover:text-white'
                }`}
              >
                2x
              </button>
              <button
                type="button"
                onClick={() => setSpeed(4)}
                aria-label="Very fast speed"
                className={`px-2 py-1 text-xs font-mono-tabular rounded transition-colors flex items-center gap-0.5 cursor-pointer ${
                  speed === 4 ? 'bg-[#e07a38] text-slate-950 font-semibold' : 'text-slate-400 hover:text-white'
                }`}
              >
                <FastForward className="w-3 h-3" />
                <span>4x</span>
              </button>
            </div>

            <span className="md:hidden text-[11px] font-mono-tabular text-slate-400 whitespace-nowrap">
              Rep {gameState.company.reputation}
            </span>

            <div className="hidden md:block font-mono-tabular text-sm font-bold whitespace-nowrap">
              <span className={gameState.finance.cash >= 0 ? 'text-emerald-400' : 'text-red-400'}>
                ${gameState.finance.cash.toLocaleString()}
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Office Viewport */}
      <main className="relative flex-1 min-h-0 min-w-0">
        <OfficeCanvas
          gameState={gameState}
          tool={tool}
          rotation={rotation}
          showRoomOverlay={showRoomOverlay}
          selectedEmployeeId={selectedEmployeeId}
          selectedFurnitureId={selectedFurnitureId}
          onTileAction={handleTileAction}
          onRoomDragComplete={handleRoomDragComplete}
          onCancelOperation={() => {
            setTool({ kind: 'select' });
            notify('Cancelled build operation');
          }}
          onSelectEmployee={setSelectedEmployeeId}
          onSelectFurniture={setSelectedFurnitureId}
          zoom={zoom}
          onZoomChange={setZoom}
          resetTrigger={cameraResetSeq}
        />

        {/* Non-Overlapping Top Overlay Container */}
        <div className="pointer-events-none absolute top-2 inset-x-2 sm:top-3 sm:inset-x-4 z-10 flex flex-wrap items-start justify-between gap-2">
          {visibleProjects.length > 0 && (
            <div className="flex flex-col gap-1.5 w-full max-w-[240px] sm:w-64">
              {visibleProjects.map((proj) => (
                <div
                  key={proj.id}
                  className="pointer-events-auto w-full bg-[#151c27]/95 border border-[#2d394e] rounded-lg p-2.5 sm:p-3 space-y-1.5 shadow-md"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-white truncate">{proj.title}</span>
                    <span className="text-[11px] font-mono-tabular text-amber-300 shrink-0">
                      {getProjectOverallProgress(proj)}%
                    </span>
                  </div>
                  <div className="h-1.5 bg-[#0f141c] rounded overflow-hidden">
                    <div
                      className={`h-full ${
                        proj.status === 'ready_to_release' ? 'bg-emerald-500' : 'bg-[#e07a38]'
                      }`}
                      style={{ width: `${getProjectOverallProgress(proj)}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-400">
                    <span>
                      {proj.status === 'ready_to_release'
                        ? 'Ready to launch!'
                        : `Quality est. ${proj.estimatedQuality}`}
                    </span>
                    {proj.status === 'ready_to_release' ? (
                      <button
                        type="button"
                        onClick={() => handleRelease(proj.id)}
                        className="text-emerald-400 hover:text-emerald-300 font-semibold cursor-pointer"
                      >
                        Release Now
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setActiveDrawer('projects')}
                        className="text-sky-300 hover:text-sky-200 cursor-pointer"
                      >
                        Details
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {tool.kind !== 'select' && (
            <div className="pointer-events-auto bg-[#151c27]/95 border border-[#e07a38] rounded px-3 py-1.5 flex flex-wrap items-center gap-1.5 text-xs shadow-lg">
              <span className="text-white font-medium mr-1">
                Build: <strong className="text-amber-300 capitalize">{tool.kind.replace(/_/g, ' ')}</strong>
              </span>
              {(tool.kind === 'furniture' ||
                tool.kind === 'move_furniture' ||
                tool.kind === 'retrieve_furniture') && (
                <button
                  type="button"
                  onClick={() => setRotation((r) => ((r + 1) % 4) as Direction)}
                  className="px-2 py-1 bg-[#232f42] hover:bg-[#2d3d56] rounded text-slate-100 cursor-pointer"
                >
                  Rotate ({rotation * 90}°)
                </button>
              )}
              <button
                type="button"
                onClick={handleUndo}
                disabled={!canUndo}
                aria-label="Undo last construction"
                className="px-2 py-1 bg-[#232f42] hover:bg-[#2d3d56] disabled:opacity-40 rounded text-slate-100 flex items-center gap-1 cursor-pointer"
              >
                <Undo2 className="w-3 h-3" />
                <span>Undo</span>
              </button>
              <button
                type="button"
                onClick={handleRedo}
                disabled={!canRedo}
                aria-label="Redo construction"
                className="px-2 py-1 bg-[#232f42] hover:bg-[#2d3d56] disabled:opacity-40 rounded text-slate-100 flex items-center gap-1 cursor-pointer"
              >
                <Redo2 className="w-3 h-3" />
                <span>Redo</span>
              </button>
              <button
                type="button"
                onClick={() => setTool({ kind: 'select' })}
                className="px-2 py-1 bg-[#e07a38] text-slate-950 font-semibold rounded cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )}
        </div>

        {/* Camera Zoom & Center Controls */}
        <div className="absolute right-3 bottom-3 z-10 flex items-center gap-1 bg-[#151c27]/95 border border-[#283345] rounded p-1">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(1, z - 1))}
            aria-label="Zoom out"
            className="p-2 text-slate-300 hover:text-white cursor-pointer"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <span className="px-1 text-xs font-mono-tabular text-slate-300">{zoom}x</span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(4, z + 1))}
            aria-label="Zoom in"
            className="p-2 text-slate-300 hover:text-white cursor-pointer"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setCameraResetSeq((n) => n + 1)}
            aria-label="Center office camera"
            title="Center Office"
            className="p-2 text-slate-300 hover:text-white border-l border-[#283345] cursor-pointer"
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Floating Selection Inspector */}
        <InspectorCard
          gameState={gameState}
          selectedEmployeeId={selectedEmployeeId}
          selectedFurnitureId={selectedFurnitureId}
          onClose={() => {
            setSelectedEmployeeId(null);
            setSelectedFurnitureId(null);
          }}
          onTrainEmployee={handleTrain}
          onMoveFurnitureStart={(fid) => {
            setTool({ kind: 'move_furniture', furnitureId: fid });
            setSelectedFurnitureId(null);
          }}
          onRotateFurniture={(fid) => {
            const target = gameState.office.furniture.find((f) => f.id === fid);
            if (!target) return;
            const nextDir = ((target.direction + 1) % 4) as Direction;
            const res = actionMoveFurniture(gameState, fid, target.x, target.y, nextDir);
            if (res.error) notify(res.error);
            else commitConstruction('Rotate furniture', gameState, res.state);
          }}
          onStoreFurniture={handleStoreFurniture}
          onSellFurniture={(fid) => {
            sfx.cash();
            commitConstruction('Sell furniture', gameState, actionSellFurniture(gameState, fid));
          }}
        />

        {/* Slide-Over Responsive Management Drawer */}
        {activeDrawer && (
          <aside className="absolute inset-0 md:right-auto md:w-[min(42rem,90vw)] z-25 bg-[#151c27]/98 md:border-r border-[#2d394e] flex flex-col shadow-2xl min-w-0">
            <div className="flex items-center justify-between px-4 sm:px-5 py-3 border-b border-[#242e3f] shrink-0">
              <h2 className="font-display text-base font-semibold text-white capitalize truncate">
                {activeDrawer === 'games' ? 'Released Games Catalog' : activeDrawer}
              </h2>
              <button
                type="button"
                onClick={() => setActiveDrawer(null)}
                aria-label="Close panel"
                className="p-2 text-slate-400 hover:text-white cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 min-h-0 min-w-0 overflow-y-auto overscroll-y-contain p-3.5 sm:p-5">
              {activeDrawer === 'build' && (
                <BuildPanel
                  gameState={gameState}
                  tool={tool}
                  rotation={rotation}
                  showRoomOverlay={showRoomOverlay}
                  canUndo={canUndo}
                  canRedo={canRedo}
                  nextUndoLabel={nextUndoLabel}
                  nextRedoLabel={nextRedoLabel}
                  onSelectTool={selectBuildTool}
                  onRotate={() => setRotation((r) => ((r + 1) % 4) as Direction)}
                  onToggleRoomOverlay={() => setShowRoomOverlay((v) => !v)}
                  onUndo={handleUndo}
                  onRedo={handleRedo}
                  onSellInventoryItem={handleSellInventoryItem}
                  onUpdateRoom={handleUpdateRoom}
                  onDeleteRoom={handleDeleteRoom}
                  onApplyRoomFloor={handleApplyRoomFloor}
                  onApplyRoomWallMaterial={handleApplyRoomWallMaterial}
                />
              )}
              {activeDrawer === 'staff' && (
                <StaffPanel
                  gameState={gameState}
                  onHire={handleHire}
                  onFire={(id) => setGameState(actionFireEmployee(gameState, id))}
                  onTrain={handleTrain}
                  onRefreshCandidates={() => {
                    const res = actionRefreshCandidates(gameState);
                    if (res.error) notify(res.error);
                    else setGameState(res.state);
                  }}
                  onCreateTeam={handleCreateTeam}
                  onDisbandTeam={handleDisbandTeam}
                  onAssignEmployeeToTeam={handleAssignEmployeeToTeam}
                  onUpdateTeamSettings={handleUpdateTeamSettings}
                  onAssignTeamTask={handleAssignTeamTask}
                />
              )}
              {activeDrawer === 'projects' && (
                <ProjectsPanel
                  gameState={gameState}
                  onCreateProject={handleCreateProject}
                  onToggleEmployee={(pid, eid) =>
                    setGameState(actionToggleProjectEmployee(gameState, pid, eid))
                  }
                  onRunMarketing={handleRunMarketing}
                  onReleaseProject={handleRelease}
                />
              )}
              {activeDrawer === 'research' && (
                <ResearchPanel
                  gameState={gameState}
                  onStartResearch={handleStartResearch}
                  onCreateEngine={handleCreateEngine}
                  onUpgradeEngine={handleUpgradeEngine}
                />
              )}
              {activeDrawer === 'market' && <MarketPanel gameState={gameState} />}
              {activeDrawer === 'finance' && (
                <FinancePanel
                  gameState={gameState}
                  onTakeLoan={(amt) => {
                    const res = actionTakeLoan(gameState, amt);
                    if (res.error) notify(res.error);
                    else {
                      sfx.cash();
                      setGameState(res.state);
                    }
                  }}
                  onRepayLoan={(amt) => {
                    const res = actionRepayLoan(gameState, amt);
                    if (res.error) notify(res.error);
                    else {
                      sfx.click();
                      setGameState(res.state);
                    }
                  }}
                />
              )}
              {activeDrawer === 'games' && <GamesCatalogPanel gameState={gameState} />}
            </div>
          </aside>
        )}

        {/* Toast Message */}
        {toast && (
          <div className="absolute bottom-16 sm:bottom-4 left-1/2 -translate-x-1/2 z-40 max-w-[calc(100%-1.5rem)] px-4 py-2 rounded bg-[#182130] border border-[#3a4b68] text-xs font-medium text-white shadow-lg text-center">
            {toast}
          </div>
        )}
      </main>

      {/* Bottom Action Bar */}
      <nav className="shrink-0 bg-[#151c27] border-t border-[#283345] px-2 sm:px-4 py-2 flex items-center justify-start md:justify-center gap-1.5 sm:gap-2 overflow-x-auto overscroll-x-contain z-30">
        {navItems.map((item) => {
          const open = activeDrawer === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveDrawer(open ? null : item.id)}
              className={`min-h-[40px] px-3 sm:px-3.5 py-2 rounded text-xs font-medium flex items-center gap-1.5 sm:gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                open
                  ? 'bg-[#e07a38] text-slate-950 font-semibold'
                  : 'bg-[#0f141c] text-slate-200 border border-[#242e3f] hover:border-slate-500'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
              {item.badge !== undefined && item.badge > 0 && (
                <span
                  className={`font-mono-tabular text-[11px] ${
                    open ? 'text-slate-900' : 'text-slate-400'
                  }`}
                >
                  ({item.badge})
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Modals */}
      {showSaveModal && (
        <SaveLoadModal
          gameState={gameState}
          onClose={() => setShowSaveModal(false)}
          onLoadSlot={(slotId) => {
            setShowSaveModal(false);
            onLoadSlot(slotId);
          }}
          onReturnToTitle={onReturnToTitle}
          onNotify={notify}
        />
      )}

      {releasedPopup && (
        <ReleaseModal game={releasedPopup} onClose={() => setReleasedPopup(null)} />
      )}

      {gameState.finance.isBankrupt && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="w-full max-w-md max-h-[calc(100dvh-2rem)] overflow-y-auto bg-[#151c27] border border-red-500/60 rounded-lg p-5 sm:p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-red-400">Studio Insolvency</h2>
            <p className="text-xs text-slate-300 leading-relaxed">
              {gameState.company.name} exhausted its available cash and credit limit (${gameState.finance.creditLimit.toLocaleString()}). You can return to the title screen to start a new venture or reload a prior save.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowSaveModal(true)}
                className="flex-1 min-h-[40px] py-2 bg-[#232f42] hover:bg-[#2d3c54] text-xs font-semibold text-white rounded cursor-pointer"
              >
                Load Saved Studio
              </button>
              <button
                type="button"
                onClick={onReturnToTitle}
                className="flex-1 min-h-[40px] py-2 bg-[#e07a38] hover:bg-[#ea8748] text-xs font-semibold text-slate-950 rounded cursor-pointer"
              >
                Title Screen
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
