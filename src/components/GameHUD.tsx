import React, { useEffect, useState } from 'react';
import {
  AGES,
  BUILDING_LIST_BY_CATEGORY,
  BUILDINGS,
  CAMPAIGN_CHAPTERS,
  canAfford,
  CIVILIZATIONS,
  GENERAL_LIST,
  GENERALS,
  getUpgradeCost,
  MAP_TYPES,
  TECHS,
  UNITS,
  WALL_ATTACHMENT_LIST,
  WALL_ATTACHMENTS,
} from '../game/catalog';
import {
  BuildingType,
  CampaignId,
  CivId,
  CommandMode,
  DragShape,
  EconomyAllocation,
  FormationType,
  GeneralId,
  HudSnapshot,
  Lang,
  Resources,
  ResourceType,
  TechId,
  UnitType,
  WallAttachmentType,
} from '../game/types';
import {
  ArrowUpCircle,
  Bell,
  Castle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  CloudFog,
  CloudLightning,
  CloudRain,
  Coins,
  Compass,
  Crosshair,
  Crown,
  DoorOpen,
  EyeOff,
  Flag,
  Flame,
  Footprints,
  GitFork,
  Hammer,
  HardHat,
  HeartPulse,
  Layers,
  ListPlus,
  Maximize2,
  Minimize2,
  Minus,
  Moon,
  Mountain,
  MousePointerClick,
  Pause,
  Play,
  RectangleHorizontal,
  RefreshCw,
  Repeat,
  RotateCcw,
  Save,
  Scale,
  Shield,
  ShieldAlert,
  Square,
  SquareDashedMousePointer,
  Sun,
  Sunrise,
  Sunset,
  Sword,
  Target,
  Trash2,
  Trees,
  Triangle,
  Users,
  Volume2,
  VolumeX,
  Wheat,
  Wifi,
  Wind,
  Wrench,
  X,
  Zap,
} from 'lucide-react';

function getCivBuildingCost(civ: CivId, type: BuildingType): Resources {
  const base = BUILDINGS[type].cost;
  if (civ === 'ottoman' && (type === 'siege_workshop' || type === 'cannon_tower')) {
    return {
      food: Math.round(base.food * 0.85),
      wood: Math.round(base.wood * 0.85),
      stone: Math.round(base.stone * 0.85),
      gold: Math.round(base.gold * 0.85),
    };
  }
  if (civ === 'english' && type === 'farm') {
    return { ...base, wood: Math.round(base.wood * 0.85) };
  }
  if (civ === 'islamic' && base.wood > 0) {
    return { ...base, wood: Math.round(base.wood * 0.9) };
  }
  return base;
}

function getCivTechCost(civ: CivId, tid: TechId): Resources {
  const base = TECHS[tid].cost;
  if (civ === 'abbasid') {
    return {
      food: Math.round(base.food * 0.85),
      wood: Math.round(base.wood * 0.85),
      stone: Math.round(base.stone * 0.85),
      gold: Math.round(base.gold * 0.85),
    };
  }
  return base;
}

interface GameHUDProps {
  hud: HudSnapshot;
  lang: Lang;
  muted: boolean;
  minimapRef: React.RefObject<HTMLCanvasElement | null>;
  controlGroupCounts: number[];
  gameSpeed: 1 | 1.5 | 2;
  buildDrawerSignal: number;
  onCycleGameSpeed: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onCancelQueueItem: (buildingId: number, index: number) => void;
  onToggleTownBell: (buildingId: number) => void;
  onUngarrisonAll: (buildingId: number) => void;
  onDemolishBuilding: (buildingId: number) => void;
  onToggleAutoReseedFarms: () => void;
  onReturnToTitle: () => void;
  onControlGroupClick: (slot: number, assign: boolean) => void;
  onSaveGame: () => void;
  onJumpToLastAlert: () => void;
  onUpgradeConnectedWalls: (wallId: number) => void;
  onRepairConnectedWalls: (wallId: number) => void;
  onToggleLang: () => void;
  onToggleMute: () => void;
  onTogglePause: () => void;
  onRestart: () => void;
  onToggleDragSelect: () => void;
  onSetCommandMode: (mode: CommandMode) => void;
  onSelectDragShape: (shape: DragShape) => void;
  onHoldPosition: () => void;
  onClearSelection: () => void;
  onStartPlaceBuilding: (type: BuildingType | null) => void;
  onStartPlaceAttachment: (type: WallAttachmentType | null) => void;
  onAttachToSelectedWall: (type: WallAttachmentType) => void;
  onToggleGateManual: (wallId: number) => void;
  onSetGateAuto: (wallId: number) => void;
  onQueueUnit: (buildingId: number, unit: UnitType) => void;
  onQueueGeneral: (buildingId: number, general: GeneralId) => void;
  onResearchTech: (buildingId: number, tech: TechId) => void;
  onUpgradeBuilding: (buildingId: number) => void;
  onAdvanceAge: () => void;
  onMarketTrade: (res: 'food' | 'wood' | 'stone', mode: 'buy' | 'sell') => void;
  onDisembarkSiege: (towerId: number) => void;
  onLayTrap: () => void;
  onMinimapClick: (e: React.PointerEvent<HTMLCanvasElement>) => void;
  onSelectIdleWorker: () => void;
  onSelectAllArmy: () => void;
  onCycleProductionBuilding: () => void;
  onSendExtraWorker: (buildingId: number) => void;
  onSetSmartAutoEconomy: (enabled: boolean, plan?: Partial<EconomyAllocation>) => void;
  onToggleAutoScout: () => void;
  onActivateGeneralAbility: (unitId: number) => void;
  onSetFormation: (formation: FormationType) => void;
  onOrganizeArmy: () => void;
  onToggleUnitTactic: (tactic: 'counterTargeting' | 'syncMarch' | 'autoKite' | 'autoRetreat' | 'shieldWall' | 'holdFire') => void;
  onVolleyFire: () => void;
  onNextCampaignChapter?: (nextId: CampaignId) => void;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  lanPingMs?: number | null;
  onLanRematch?: () => void;
  queueMode: boolean;
  onToggleQueueMode: () => void;
  onClearWaypoints: () => void;
  onSetAutoRecruit: (buildingId: number, unitType: UnitType | null) => void;
}

type BuildTab = 'economic' | 'military' | 'defense' | 'wall';

function CostLine({ cost, have }: { cost: Resources; have: Resources }) {
  const items: { key: keyof Resources; label: string; color: string }[] = [
    { key: 'food', label: 'F', color: '#f87171' },
    { key: 'wood', label: 'W', color: '#d97706' },
    { key: 'stone', label: 'S', color: '#d6d3d1' },
    { key: 'gold', label: 'G', color: '#facc15' },
  ];
  return (
    <div className="flex flex-wrap items-center gap-1.5 text-[10px] tabular-nums leading-none">
      {items.map((it) => {
        const val = cost[it.key];
        if (!val) return null;
        const ok = have[it.key] >= val;
        return (
          <span key={it.key} style={{ color: ok ? it.color : '#ef4444' }} className="font-semibold">
            {val}
            {it.label}
          </span>
        );
      })}
    </div>
  );
}

function formatTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}

export const GameHUD: React.FC<GameHUDProps> = ({
  hud,
  lang,
  muted,
  minimapRef,
  controlGroupCounts,
  gameSpeed,
  buildDrawerSignal,
  onCycleGameSpeed,
  onZoomIn,
  onZoomOut,
  onCancelQueueItem,
  onToggleTownBell,
  onUngarrisonAll,
  onDemolishBuilding,
  onToggleAutoReseedFarms,
  onReturnToTitle,
  onControlGroupClick,
  onSaveGame,
  onJumpToLastAlert,
  onUpgradeConnectedWalls,
  onRepairConnectedWalls,
  onToggleLang,
  onToggleMute,
  onTogglePause,
  onRestart,
  onToggleDragSelect,
  onSetCommandMode,
  onSelectDragShape,
  onHoldPosition,
  onClearSelection,
  onStartPlaceBuilding,
  onStartPlaceAttachment,
  onAttachToSelectedWall,
  onToggleGateManual,
  onSetGateAuto,
  onQueueUnit,
  onQueueGeneral,
  onResearchTech,
  onUpgradeBuilding,
  onAdvanceAge,
  onMarketTrade,
  onDisembarkSiege,
  onLayTrap,
  onMinimapClick,
  onSelectIdleWorker,
  onSelectAllArmy,
  onCycleProductionBuilding,
  onSendExtraWorker,
  onSetSmartAutoEconomy,
  onToggleAutoScout,
  onActivateGeneralAbility,
  onSetFormation,
  onOrganizeArmy,
  onToggleUnitTactic,
  onVolleyFire,
  onNextCampaignChapter,
  isFullscreen,
  onToggleFullscreen,
  lanPingMs,
  onLanRematch,
  queueMode,
  onToggleQueueMode,
  onClearWaypoints,
  onSetAutoRecruit,
}) => {
  const [buildTab, setBuildTab] = useState<BuildTab>('economic');
  const [dockOpen, setDockOpen] = useState(true);
  const [showBuildDrawer, setShowBuildDrawer] = useState(false);
  const [ecoModalOpen, setEcoModalOpen] = useState(false);

  useEffect(() => {
    if (buildDrawerSignal > 0) {
      setShowBuildDrawer((v) => !v);
      setDockOpen(true);
    }
  }, [buildDrawerSignal]);

  const isAr = lang === 'ar';
  const t = (ar: string, en: string) => (isAr ? ar : en);
  const dir = isAr ? 'rtl' : 'ltr';
  const p = hud.player;
  const sel = hud.selectedSummary;
  const nextAge = p.age < 4 ? AGES[(p.age + 1) as 2 | 3 | 4] : null;
  const nextAgeCost: Resources | null = nextAge
    ? p.civId === 'crusader'
      ? {
          food: Math.round(nextAge.cost.food * 0.9),
          wood: Math.round(nextAge.cost.wood * 0.9),
          stone: Math.round(nextAge.cost.stone * 0.9),
          gold: Math.round(nextAge.cost.gold * 0.9),
        }
      : nextAge.cost
    : null;
  const canAdvanceAge = Boolean(nextAgeCost && !p.advancingToAge && canAfford(p.resources, nextAgeCost));
  const playerCivDef = CIVILIZATIONS[hud.playerCiv];
  const dayLabel =
    hud.dayPhase === 'dawn'
      ? t('فجر', 'Dawn')
      : hud.dayPhase === 'day'
      ? t('نهار', 'Day')
      : hud.dayPhase === 'dusk'
      ? t('غروب', 'Dusk')
      : t('ليل', 'Night');
  const weatherLabel =
    hud.weather === 'rain'
      ? t('مطر', 'Rain')
      : hud.weather === 'storm'
      ? t('عاصفة', 'Storm')
      : hud.weather === 'mist'
      ? t('ضباب', 'Mist')
      : '';

  const localTeam = hud.localTeam;
  const localFaction = hud.localFaction || localTeam;
  const selectedWall =
    sel?.kind === 'building' && sel.building?.type === 'wall' && (sel.building.faction || sel.building.team) === localFaction
      ? sel.building
      : null;
  const hasWorkerSelected = Boolean(sel?.hasWorkerSelected);
  const allWorkersSelected = Boolean(sel?.allWorkersSelected);
  const workerBuildOpen = showBuildDrawer && hasWorkerSelected;

  useEffect(() => {
    if (!hasWorkerSelected && showBuildDrawer) {
      setShowBuildDrawer(false);
    }
  }, [hasWorkerSelected, showBuildDrawer]);

  const setResourceRatio = (targetKey: ResourceType, rawVal: number, splitRestEvenly = false) => {
    const val = Math.max(0, Math.min(100, Math.round(rawVal)));
    const allKeys: ResourceType[] = ['food', 'wood', 'stone', 'gold'];
    const others = allKeys.filter((k) => k !== targetKey);
    const rem = 100 - val;
    const cur = hud.economyPlan;
    const otherSum = others.reduce((s, k) => s + cur[k], 0);
    const next: EconomyAllocation = { ...cur, [targetKey]: val };

    const exactOthers = others.map((k) => ({
      k,
      val:
        splitRestEvenly || otherSum <= 0
          ? rem / others.length
          : (cur[k] / otherSum) * rem,
    }));
    exactOthers.forEach((o) => {
      next[o.k] = Math.floor(o.val);
    });
    let left = rem - others.reduce((s, k) => s + next[k], 0);
    exactOthers
      .map((o) => ({ k: o.k, frac: o.val - next[o.k] }))
      .sort((a, b) => b.frac - a.frac)
      .forEach((o) => {
        if (left > 0) {
          next[o.k] += 1;
          left--;
        }
      });
    onSetSmartAutoEconomy(true, next);
  };

  const applyLowestNeedPlan = () => {
    const order = (['food', 'wood', 'stone', 'gold'] as ResourceType[]).sort(
      (a, b) => p.resources[a] - p.resources[b]
    );
    const next: EconomyAllocation = { food: 25, wood: 25, stone: 25, gold: 25 };
    const weights = [40, 30, 20, 10];
    order.forEach((k, idx) => {
      next[k] = weights[idx];
    });
    onSetSmartAutoEconomy(true, next);
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between" dir={dir}>
      {/* === TOP RESOURCE & UTILITY BAR === */}
      <header className="pointer-events-auto flex items-center justify-between gap-2 bg-[#171411]/92 backdrop-blur-sm border-b border-[#d4a94d]/25 px-2.5 py-1.5 text-xs">
        <div className="flex items-center gap-3 overflow-x-auto hud-scroll tabular-nums">
          <div className="flex items-center gap-1 whitespace-nowrap shrink-0" title={t('طعام', 'Food')}>
            <Wheat className="w-3.5 h-3.5 text-red-400" />
            <span className="font-semibold text-[#f3ece0]">{Math.floor(p.resources.food)}</span>
          </div>
          <div className="flex items-center gap-1 whitespace-nowrap shrink-0" title={t('خشب', 'Wood')}>
            <Trees className="w-3.5 h-3.5 text-amber-500" />
            <span className="font-semibold text-[#f3ece0]">{Math.floor(p.resources.wood)}</span>
          </div>
          <div className="flex items-center gap-1 whitespace-nowrap shrink-0" title={t('حجارة', 'Stone')}>
            <Mountain className="w-3.5 h-3.5 text-stone-300" />
            <span className="font-semibold text-[#f3ece0]">{Math.floor(p.resources.stone)}</span>
          </div>
          <div className="flex items-center gap-1 whitespace-nowrap shrink-0" title={t('ذهب', 'Gold')}>
            <Coins className="w-3.5 h-3.5 text-yellow-400" />
            <span className="font-semibold text-[#f3ece0]">{Math.floor(p.resources.gold)}</span>
          </div>
          <div className="flex items-center gap-1 whitespace-nowrap shrink-0 text-[#cbd5e1]" title={t('السكان', 'Population')}>
            <Users className="w-3.5 h-3.5 text-sky-400" />
            <span className="font-semibold">
              {p.population}/{p.popCap}
            </span>
          </div>
          <span className="hidden sm:inline text-[#d4a94d]/50">·</span>
          <div className="hidden sm:flex items-center gap-1.5 whitespace-nowrap shrink-0">
            <Crown className="w-3.5 h-3.5 text-[#d4a94d]" />
            <span className="text-[#f3ece0] font-semibold">{AGES[p.age].name[lang]}</span>
            {p.advancingToAge ? (
              <span className="text-sky-300 tabular-nums">
                {Math.round((p.ageProgress / Math.max(1, p.ageTotalTime)) * 100)}%
              </span>
            ) : nextAge && nextAgeCost ? (
              <button
                onClick={onAdvanceAge}
                className={`px-2 py-0.5 rounded text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  canAdvanceAge
                    ? 'bg-[#d4a94d] text-[#141210] hover:bg-[#e5bf69]'
                    : 'bg-[#2a241f] text-[#a8a29e] hover:bg-[#362f28]'
                }`}
                title={`${nextAgeCost.food}F ${nextAgeCost.wood}W ${nextAgeCost.stone}S ${nextAgeCost.gold}G`}
              >
                {t('تطوير', 'Age Up')}
              </button>
            ) : null}
          </div>
          <span className="hidden lg:inline text-[#d4a94d]/50">·</span>
          <div className="hidden lg:flex items-center gap-1.5 whitespace-nowrap shrink-0 text-[#cbd5e1]">
            <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: playerCivDef.accent }} />
            <span className="font-semibold text-[#f3ece0]">{playerCivDef.name[lang]}</span>
            <span className="text-[#d4a94d]/45">·</span>
            {hud.weather === 'storm' ? (
              <CloudLightning className="w-3.5 h-3.5 text-sky-300" />
            ) : hud.weather === 'rain' ? (
              <CloudRain className="w-3.5 h-3.5 text-sky-300" />
            ) : hud.weather === 'mist' ? (
              <CloudFog className="w-3.5 h-3.5 text-stone-300" />
            ) : hud.dayPhase === 'dawn' ? (
              <Sunrise className="w-3.5 h-3.5 text-amber-300" />
            ) : hud.dayPhase === 'dusk' ? (
              <Sunset className="w-3.5 h-3.5 text-orange-300" />
            ) : hud.dayPhase === 'night' ? (
              <Moon className="w-3.5 h-3.5 text-indigo-300" />
            ) : (
              <Sun className="w-3.5 h-3.5 text-yellow-300" />
            )}
            <span>
              {dayLabel}
              {weatherLabel ? ` · ${weatherLabel}` : ''}
            </span>
            {hud.matchFormat !== '1v1' && (
              <>
                <span className="text-[#d4a94d]/45">·</span>
                <span className="px-1.5 py-0.5 rounded bg-teal-950/70 border border-teal-400/40 text-teal-200 font-bold text-[10px]">
                  {hud.matchFormat}
                </span>
              </>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {hud.isMultiplayer && (
            <div
              className="hidden sm:flex items-center gap-1 px-2 py-1 rounded bg-emerald-950/80 border border-emerald-400/40 text-[10px] font-bold text-emerald-200 tabular-nums whitespace-nowrap shrink-0"
              title={t('متصل عبر شبكة Wi-Fi (LAN)', 'Connected via Wi-Fi LAN')}
            >
              <Wifi className="w-3 h-3 text-emerald-300" />
              <span>{hud.matchFormat === '2v1' ? '2v1 Co-op' : hud.matchFormat === '2v2' ? '2v2 Co-op' : 'PvP'}</span>
              {typeof lanPingMs === 'number' && <span>{lanPingMs}ms</span>}
            </div>
          )}
          <button
            onClick={onToggleDragSelect}
            className={`flex items-center gap-1 px-2 py-1 rounded text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
              hud.dragSelectMode
                ? 'bg-[#d4a94d] text-[#141210]'
                : 'bg-[#26211c] text-[#e7e5e4] hover:bg-[#332c25]'
            }`}
            title={t('تبديل التحديد بالسحب', 'Toggle Drag Box Selection')}
          >
            <SquareDashedMousePointer className="w-3.5 h-3.5" />
            <span className="hidden md:inline">
              {hud.dragSelectMode ? t('تحديد: تشغيل', 'Box: ON') : t('تحديد: إيقاف', 'Box: OFF')}
            </span>
          </button>

          {!hud.isMultiplayer && (
            <button
              onClick={onCycleGameSpeed}
              className={`px-2 py-1 rounded text-[11px] font-bold tabular-nums transition-colors whitespace-nowrap shrink-0 ${
                gameSpeed > 1
                  ? 'bg-amber-900/75 text-amber-200 border border-amber-400/40'
                  : 'bg-[#26211c] text-[#e7e5e4] hover:bg-[#332c25]'
              }`}
              title={t('سرعة اللعبة', 'Game Speed')}
            >
              {gameSpeed}×
            </button>
          )}

          {!hud.isMultiplayer && (
            <button
              onClick={onSaveGame}
              className="p-1.5 rounded bg-[#26211c] text-[#e7e5e4] hover:bg-[#332c25]"
              title={t('حفظ المعركة', 'Save Battle')}
              aria-label="Save"
            >
              <Save className="w-3.5 h-3.5 text-emerald-300" />
            </button>
          )}
          <button
            onClick={onToggleFullscreen}
            className={`p-1.5 rounded transition-colors ${
              isFullscreen ? 'bg-[#d4a94d] text-[#141210]' : 'bg-[#26211c] text-[#e7e5e4] hover:bg-[#332c25]'
            }`}
            title={isFullscreen ? t('إنهاء ملء الشاشة', 'Exit Fullscreen') : t('ملء الشاشة', 'Fullscreen')}
            aria-label="Fullscreen"
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
          <button
            onClick={onToggleLang}
            className="px-2 py-1 rounded bg-[#26211c] text-[#d4a94d] text-[11px] font-bold hover:bg-[#332c25] whitespace-nowrap shrink-0"
          >
            {lang === 'ar' ? 'EN' : 'ع'}
          </button>
          <button
            onClick={onToggleMute}
            className="p-1.5 rounded bg-[#26211c] text-[#e7e5e4] hover:bg-[#332c25]"
            aria-label="Audio"
          >
            {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
          </button>
          <button
            onClick={onTogglePause}
            className="p-1.5 rounded bg-[#26211c] text-[#e7e5e4] hover:bg-[#332c25]"
            aria-label="Pause"
          >
            <Pause className="w-3.5 h-3.5" />
          </button>
        </div>
      </header>

      {/* === ALERT BANNER & MINIMAP === */}
      <div className="relative flex-1 flex items-start justify-between p-2 pointer-events-none">
        {/* Placement / Mode Indicator */}
        <div className="flex flex-col gap-1.5 max-w-[260px]">
          {(hud.placingBuilding || hud.placingWallAttachment || hud.commandMode !== 'none') && (
            <div className="pointer-events-auto flex items-center gap-2 bg-[#171411]/90 border border-[#d4a94d]/50 rounded px-2.5 py-1.5 text-xs">
              <span className="text-[#f3ece0] font-semibold">
                {hud.placingBuilding === 'wall'
                  ? t('اسحب لرسم خط سور متصل', 'Drag to draw a connected wall line')
                  : hud.placingBuilding
                  ? `${t('بناء:', 'Place:')} ${BUILDINGS[hud.placingBuilding].name[lang]}`
                  : hud.placingWallAttachment
                  ? `${t('تركيب على السور:', 'Mount on Wall:')} ${WALL_ATTACHMENTS[hud.placingWallAttachment].name[lang]}`
                  : hud.commandMode === 'move'
                  ? t('اضغط الوجهة للحركة', 'Tap destination to move')
                  : hud.commandMode === 'attack'
                  ? t('اضغط الهدف للهجوم', 'Tap target to attack')
                  : hud.commandMode === 'attack_move'
                  ? t('اضغط الوجهة للهجوم أثناء التقدم (X)', 'Tap destination to Attack-Move (X)')
                  : hud.commandMode === 'drag_line'
                  ? hud.dragShape === 'circle'
                    ? t('اسحب على الخريطة لرسم دائرة اصطفاف الجيش', 'Drag across map to draw a Circle formation')
                    : hud.dragShape === 'triangle'
                    ? t('اسحب على الخريطة لرسم مثلث اصطفاف الجيش', 'Drag across map to draw a Triangle formation')
                    : hud.dragShape === 'rectangle'
                    ? t('اسحب على الخريطة لرسم مستطيل اصطفاف الجيش', 'Drag across map to draw a Rectangle formation')
                    : hud.dragShape === 'square'
                    ? t('اسحب على الخريطة لرسم مربع اصطفاف الجيش', 'Drag across map to draw a Square formation')
                    : t('اسحب على الخريطة لرسم خط اصطفاف الجيش', 'Drag across map to draw a Battle Line')
                  : hud.commandMode === 'ally_ping'
                  ? t('اضغط على الخريطة لتوجيه جيش الحليف', 'Tap map to rally Allied forces')
                  : hud.commandMode === 'attack_ground'
                  ? t('اضغط نقطة أرضية لقصفها (يقطع الأشجار أيضاً!)', 'Tap ground to bombard (cuts trees too!)')
                  : hud.commandMode === 'convert'
                  ? t('اضغط على جندي معادٍ لتحويله', 'Tap enemy unit to convert')
                  : hud.commandMode === 'garrison'
                  ? t('اضغط على مركز المدينة أو برج للتحصّن', 'Tap Town Center or Tower to garrison')
                  : hud.commandMode === 'defend'
                  ? t('اضغط موقع الدفاع', 'Tap area to defend')
                  : hud.commandMode === 'protect'
                  ? t('اضغط المبنى لحمايته', 'Tap friendly building to protect')
                  : hud.commandMode === 'patrol'
                  ? t('اضغط نقطة الدورية', 'Tap patrol waypoint')
                  : hud.commandMode === 'board_siege'
                  ? t('اضغط برج الحصار للصعود', 'Tap Siege Tower to board')
                  : hud.commandMode === 'pincer'
                  ? t('اضغط الهدف لتطويقه بحركة الكماشة (وسط + جناحين)', 'Tap target to launch 3-prong Pincer flank')
                  : hud.commandMode === 'escort'
                  ? t('اضغط على وحدة صديقة (منجنيق/قائد/راهب) لمرافقتها وحمايتها', 'Tap a friendly unit (Siege/General/Monk) to escort')
                  : hud.commandMode === 'set_rally'
                  ? t('اضغط نقطة التجمع (أو انقر على مورد لجمع العمال تلقائياً)', 'Tap rally point (or resource node for auto-gather)')
                  : ''}
              </span>
              <button
                onClick={() => {
                  onStartPlaceBuilding(null);
                  onStartPlaceAttachment(null);
                  onSetCommandMode('none');
                }}
                className="p-0.5 text-red-400 hover:text-red-300"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {hud.alertText && (
            <div className="bg-[#171411]/88 border border-[#d4a94d]/40 rounded px-2.5 py-1 text-xs font-semibold text-[#fde68a]">
              {hud.alertText[lang]}
            </div>
          )}

          {/* Wonder Victory Countdown Pill */}
          {hud.wonderOwner && (
            <div className={`bg-[#171411]/92 border rounded px-2.5 py-1 text-[11px] font-bold tabular-nums flex items-center gap-1.5 ${
              hud.wonderOwner === localTeam
                ? 'border-yellow-400/70 text-yellow-200'
                : 'border-red-500/70 text-red-200'
            }`}>
              <Crown className="w-3.5 h-3.5" />
              <span>
                {hud.wonderOwner === localTeam
                  ? t(`نصر العجيبة: ${formatTime(hud.wonderTimeLeft)}`, `Wonder Victory: ${formatTime(hud.wonderTimeLeft)}`)
                  : t(`عجيبة العدو: ${formatTime(hud.wonderTimeLeft)}`, `Enemy Wonder: ${formatTime(hud.wonderTimeLeft)}`)}
              </span>
            </div>
          )}

          {/* Relics Counter (when relics collected or held) */}
          {(hud.relicsHeldPlayer > 0 || hud.relicsHeldEnemy > 0) && (
            <div className="bg-[#171411]/88 border border-amber-400/40 rounded px-2.5 py-0.5 text-[10px] font-semibold text-amber-200 tabular-nums">
              {t(`الآثار: ${hud.relicsHeldPlayer}/${hud.totalRelics}`, `Relics: ${hud.relicsHeldPlayer}/${hud.totalRelics}`)}
            </div>
          )}

          {/* Capturable Neutral Strongholds Status */}
          {hud.neutralSites.length > 0 && (
            <div className="bg-[#171411]/88 border border-[#d4a94d]/30 rounded px-2.5 py-0.5 text-[10px] font-semibold text-[#e7e5e4] tabular-nums flex items-center gap-1.5">
              <span className="text-[#d4a94d]">{t('المعاقل', 'Sites')}:</span>
              <div className="flex items-center gap-1">
                {hud.neutralSites.map((s) => (
                  <span
                    key={s.id}
                    title={`${s.name[lang]} (${s.kind === 'merc_camp' ? t('مرتزقة', 'Mercs') : t('منجم', 'Mine')})`}
                    className={`inline-block w-2 h-2 rounded-sm ${
                      s.owner === localTeam
                        ? 'bg-sky-400'
                        : s.owner === 'neutral'
                        ? 'bg-amber-400/70'
                        : 'bg-red-400'
                    }`}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Campaign Chapter Objectives Panel */}
          {hud.gameMode === 'campaign' && hud.campaignObjectives.length > 0 && (
            <div className="bg-[#171411]/90 border border-[#d4a94d]/45 rounded px-2.5 py-1.5 text-[11px] text-[#f3ece0] tabular-nums flex flex-col gap-1">
              {hud.campaignId && (
                <div className="text-[10px] font-bold text-[#fde68a] truncate">
                  {CAMPAIGN_CHAPTERS.find((c) => c.id === hud.campaignId)?.title[lang]}
                </div>
              )}
              {hud.campaignObjectives.map((obj) => (
                <div key={obj.id} className="flex items-center justify-between gap-2 text-[10px]">
                  <span className="flex items-center gap-1 min-w-0">
                    {obj.done ? (
                      <CheckCircle2 className="w-3 h-3 text-emerald-400 shrink-0" />
                    ) : (
                      <Circle className="w-3 h-3 text-stone-400 shrink-0" />
                    )}
                    <span className={obj.done ? 'text-emerald-200 line-through opacity-80 truncate' : 'text-[#e7e5e4] truncate'}>
                      {obj.label[lang]}
                    </span>
                  </span>
                  <span className={obj.done ? 'text-emerald-300 font-bold shrink-0' : 'text-[#cbd5e1] shrink-0'}>
                    {Math.min(obj.progress, obj.target)}/{obj.target}
                  </span>
                </div>
              ))}
            </div>
          )}

          {/* Mode Objective Pill (Survival / Conquest) */}
          {hud.gameMode === 'survival' && (
            <div className="bg-[#171411]/88 border border-amber-500/45 rounded px-2.5 py-1 text-[11px] font-semibold text-amber-200 tabular-nums">
              {t(`الموجة ${hud.waveNumber}/${hud.maxWaves}`, `Wave ${hud.waveNumber}/${hud.maxWaves}`)} ·{' '}
              {t(`التالية: ${hud.nextWaveIn}ث`, `Next: ${hud.nextWaveIn}s`)}
            </div>
          )}
          {hud.gameMode === 'conquest' && (
            <div className="bg-[#171411]/88 border border-sky-400/45 rounded px-2.5 py-1 text-[11px] font-semibold text-[#f3ece0] tabular-nums flex flex-col gap-1">
              <div className="flex items-center gap-2">
                <span className="text-sky-300">{t('أنت', 'You')}: {Math.round(hud.playerControlScore)}%</span>
                <span className="text-white/30">|</span>
                <span className="text-red-300">{t('العدو', 'Enemy')}: {Math.round(hud.enemyControlScore)}%</span>
              </div>
              {hud.controlPoints.length > 0 && (
                <div className="flex items-center gap-1.5 text-[10px]">
                  {hud.controlPoints.map((cp) => (
                    <span
                      key={cp.id}
                      className="flex items-center gap-1 text-[#cbd5e1]"
                      title={cp.name[lang]}
                    >
                      <span
                        className={`inline-block w-2 h-2 rounded-full ${
                          cp.owner === localTeam
                            ? 'bg-sky-400'
                            : cp.owner === 'neutral'
                            ? 'bg-stone-400'
                            : 'bg-red-400'
                        }`}
                      />
                    </span>
                  ))}
                  <span className="text-[#a8a29e] truncate">{t('المعالم', 'Landmarks')}</span>
                </div>
              )}
            </div>
          )}

          {/* Control Groups 1–5 (Mobile tap & Desktop Ctrl+1..5) */}
          <div className="pointer-events-auto flex items-center gap-1 pt-0.5">
            {controlGroupCounts.map((cnt, idx) => {
              const slot = idx + 1;
              const hasSelection = hud.selectedUnitIds.length > 0;
              return (
                <div key={slot} className="flex flex-col items-center gap-0.5">
                  <button
                    onClick={() => onControlGroupClick(slot, false)}
                    className={`min-w-[30px] h-[28px] px-1 rounded border text-[10px] font-bold tabular-nums transition-colors ${
                      cnt > 0
                        ? 'bg-[#2a241d]/92 border-[#d4a94d]/55 text-[#fde68a] hover:bg-[#3a3126]'
                        : 'bg-[#171411]/75 border-white/10 text-[#a8a29e]'
                    }`}
                    title={t(`مجموعة ${slot} (Ctrl+${slot} للحفظ)`, `Group ${slot} (Ctrl+${slot} to assign)`)}
                  >
                    {slot}
                    {cnt > 0 ? `·${cnt}` : ''}
                  </button>
                  {hasSelection && (
                    <button
                      onClick={() => onControlGroupClick(slot, true)}
                      className="w-full h-[14px] rounded bg-[#1d2226]/90 border border-sky-400/35 text-[9px] leading-none text-sky-200 hover:bg-sky-900/70"
                      title={t(`حفظ التحديد في المجموعة ${slot}`, `Save selection to Group ${slot}`)}
                    >
                      +
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Minimap */}
        <div className="pointer-events-auto flex flex-col items-end gap-1">
          <div className="rounded overflow-hidden border border-[#d4a94d]/45 bg-[#171411] shadow-lg">
            <canvas
              ref={minimapRef}
              width={116}
              height={116}
              onPointerDown={onMinimapClick}
              onPointerMove={(e) => {
                if (e.buttons === 1) onMinimapClick(e);
              }}
              className="block w-[92px] h-[92px] sm:w-[116px] sm:h-[116px] cursor-crosshair"
            />
          </div>
          <div className="flex items-center justify-between gap-1 w-[92px] sm:w-[116px]">
            <div className="text-[10px] text-[#e7e5e4]/80 bg-[#171411]/75 px-1.5 py-0.5 rounded tabular-nums truncate">
              {formatTime(hud.time)} · {t('ع', 'E')}{AGES[hud.enemyAge].age}
            </div>
            <div className="flex items-center gap-0.5 shrink-0">
              <button
                onClick={onZoomOut}
                className="w-5 h-5 rounded bg-[#171411]/85 border border-white/15 text-[11px] font-bold text-[#e7e5e4] hover:bg-[#2a241d] leading-none"
                title={t('تصغير الخريطة', 'Zoom Out')}
                aria-label="Zoom out"
              >
                −
              </button>
              <button
                onClick={onZoomIn}
                className="w-5 h-5 rounded bg-[#171411]/85 border border-white/15 text-[11px] font-bold text-[#e7e5e4] hover:bg-[#2a241d] leading-none"
                title={t('تكبير الخريطة', 'Zoom In')}
                aria-label="Zoom in"
              >
                +
              </button>
            </div>
          </div>

          {/* Quick Control Buttons */}
          <div className="flex flex-col gap-1 w-[92px] sm:w-[116px]">
            <button
              onClick={onSelectIdleWorker}
              className={`flex items-center justify-between gap-1 px-2 py-1 rounded border text-[10px] font-semibold transition-colors ${
                hud.idleWorkerCount > 0
                  ? 'bg-[#2a2219]/92 border-amber-400/60 text-amber-200 hover:bg-[#3a2e20]'
                  : 'bg-[#171411]/85 border-white/10 text-[#a8a29e]'
              }`}
              title={t('الانتقال إلى عامل خامل', 'Jump to Idle Worker')}
            >
              <span className="flex items-center gap-1 truncate">
                <HardHat className="w-3 h-3 shrink-0" />
                <span className="truncate">{t('خامل', 'Idle')}</span>
              </span>
              <span className="tabular-nums font-bold">{hud.idleWorkerCount}</span>
            </button>
            <button
              onClick={() => {
                if (!hud.autoEconomy) {
                  onSetSmartAutoEconomy(true, hud.economyPlan);
                }
                setEcoModalOpen((v) => !v);
              }}
              className={`flex items-center justify-between gap-1 px-2 py-1 rounded border text-[10px] font-semibold transition-colors ${
                hud.autoEconomy
                  ? 'bg-emerald-950/92 border-emerald-400/65 text-emerald-200 hover:bg-emerald-900/90'
                  : 'bg-[#171411]/88 border-[#d4a94d]/30 text-[#f3ece0] hover:border-[#d4a94d]/70'
              }`}
              title={t('الاقتصاد الذكي: تقسيم العمال بنسب مئوية على الموارد', 'Smart Auto-Economy: split workers across resources by percentage')}
            >
              <span className="flex items-center gap-1 truncate">
                <Scale className="w-3 h-3 shrink-0 text-emerald-400" />
                <span className="truncate">{t('اقتصاد ذكي', 'Smart Eco')}</span>
              </span>
              <span className="tabular-nums font-bold text-[9px]">
                {hud.autoEconomy ? `${hud.workerAllocation.total}` : 'OFF'}
              </span>
            </button>
            <button
              onClick={onSelectAllArmy}
              className="flex items-center justify-between gap-1 px-2 py-1 rounded bg-[#171411]/88 border border-[#d4a94d]/30 text-[10px] font-semibold text-[#f3ece0] hover:border-[#d4a94d]/70"
              title={t('تحديد جميع وحدات الجيش', 'Select All Army')}
            >
              <span className="flex items-center gap-1 truncate">
                <Sword className="w-3 h-3 shrink-0 text-[#d4a94d]" />
                <span className="truncate">{t('الجيش', 'Army')}</span>
              </span>
              <span className="tabular-nums font-bold">{hud.armyCount}</span>
            </button>
            <button
              onClick={onCycleProductionBuilding}
              className="flex items-center justify-between gap-1 px-2 py-1 rounded bg-[#171411]/88 border border-sky-400/30 text-[10px] font-semibold text-sky-200 hover:border-sky-400/70"
              title={t('التنقل بين مباني الإنتاج', 'Cycle Production Buildings')}
            >
              <span className="flex items-center gap-1 truncate">
                <Castle className="w-3 h-3 shrink-0" />
                <span className="truncate">{t('الإنتاج', 'Train')}</span>
              </span>
              <span className="tabular-nums font-bold">{hud.productionBuildingCount}</span>
            </button>
            {hud.hasAlly && (
              <button
                onClick={() => onSetCommandMode('ally_ping')}
                className={`flex items-center justify-between gap-1 px-2 py-1 rounded border text-[10px] font-semibold transition-colors ${
                  hud.commandMode === 'ally_ping'
                    ? 'bg-teal-600 border-teal-300 text-[#0f172a]'
                    : 'bg-[#171411]/88 border-teal-400/40 text-teal-200 hover:border-teal-300'
                }`}
                title={t('إرسال إشارة تكتيكية للحليف على الخريطة', 'Send tactical ping to ally on the map')}
              >
                <span className="flex items-center gap-1 truncate">
                  <Flag className="w-3 h-3 shrink-0" />
                  <span className="truncate">{t('حليف', 'Ally')}</span>
                </span>
                <span className="tabular-nums font-bold">{hud.allyUnits}</span>
              </button>
            )}
            {hud.hasLastAlert && (
              <button
                onClick={onJumpToLastAlert}
                className={`flex items-center justify-between gap-1 px-2 py-1 rounded border text-[10px] font-semibold transition-colors ${
                  hud.activePingCount > 0
                    ? 'bg-red-950/90 border-red-400/80 text-red-200 animate-pulse'
                    : 'bg-[#171411]/88 border-red-400/35 text-red-300 hover:border-red-400/70'
                }`}
                title={t('الانتقال إلى آخر تنبيه (H)', 'Jump to Last Alert (H)')}
              >
                <span className="flex items-center gap-1 truncate">
                  <Bell className="w-3 h-3 shrink-0" />
                  <span className="truncate">{t('تنبيه', 'Alert')}</span>
                </span>
                <span className="tabular-nums font-bold">{hud.activePingCount || '!'}</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* === BOTTOM COMMAND & BUILD DOCK === */}
      <footer className="pointer-events-auto bg-[#171411]/94 backdrop-blur-sm border-t border-[#d4a94d]/28 px-2 py-1.5">
        {/* Compact Dock Toggle Row */}
        <div className="flex items-center justify-between gap-2 mb-1">
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => {
                setShowBuildDrawer(false);
                setDockOpen(true);
              }}
              className={`flex items-center gap-1 px-2.5 py-1 rounded text-xs font-semibold whitespace-nowrap shrink-0 ${
                !workerBuildOpen && dockOpen
                  ? 'bg-[#d4a94d] text-[#141210]'
                  : 'bg-[#26211c] text-[#e7e5e4] hover:bg-[#342d26]'
              }`}
            >
              <MousePointerClick className="w-3.5 h-3.5" />
              {t('الأوامر والتدريب', 'Command & Train')}
            </button>
            {hasWorkerSelected && (
              <button
                onClick={() => {
                  setShowBuildDrawer(true);
                  setDockOpen(true);
                }}
                className={`flex items-center gap-1 px-2.5 py-1 rounded text-xs font-semibold whitespace-nowrap shrink-0 ${
                  workerBuildOpen && dockOpen
                    ? 'bg-[#d4a94d] text-[#141210]'
                    : 'bg-[#26211c] text-[#fde68a] border border-[#d4a94d]/40 hover:bg-[#342d26]'
                }`}
              >
                <Hammer className="w-3.5 h-3.5" />
                {t('بناء', 'Build')}
              </button>
            )}
            {nextAge && !p.advancingToAge && (
              <button
                onClick={onAdvanceAge}
                className={`sm:hidden px-2 py-1 rounded text-[11px] font-semibold whitespace-nowrap shrink-0 ${
                  canAdvanceAge ? 'bg-[#d4a94d] text-[#141210]' : 'bg-[#26211c] text-[#a8a29e]'
                }`}
              >
                {t(`عصر ${p.age + 1}`, `Age ${p.age + 1}`)}
              </button>
            )}
          </div>

          <button
            onClick={() => setDockOpen((v) => !v)}
            className="p-1 rounded bg-[#26211c] text-[#d4a94d] hover:bg-[#342d26]"
            aria-label="Toggle Panel"
          >
            {dockOpen ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
          </button>
        </div>

        {dockOpen && (
          <div className="max-h-[188px] overflow-y-auto hud-scroll">
            {workerBuildOpen ? (
              /* === WORKER BUILD & WALLS DRAWER === */
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1 overflow-x-auto hud-scroll">
                    {(
                      [
                        ['economic', t('اقتصاد (10)', 'Economy (10)')],
                        ['military', t('جيش وتقنية (8)', 'Military (8)')],
                        ['defense', t('دفاع وأبراج (6)', 'Defense (6)')],
                        ['wall', t('الأسوار والملحقات', 'Walls & Mounts')],
                      ] as [BuildTab, string][]
                  ).map(([tabId, label]) => (
                    <button
                      key={tabId}
                      onClick={() => setBuildTab(tabId)}
                      className={`px-2.5 py-1 rounded text-[11px] font-semibold whitespace-nowrap shrink-0 ${
                        buildTab === tabId
                          ? 'bg-[#3b332b] text-[#fde68a] border border-[#d4a94d]/60'
                          : 'bg-[#211d18] text-[#cbd5e1] border border-transparent hover:bg-[#2c2620]'
                      }`}
                    >
                      {label}
                      </button>
                    ))}
                  </div>
                  <button
                    onClick={() => setShowBuildDrawer(false)}
                    className="px-2.5 py-1 rounded bg-[#26211c] text-[11px] font-semibold text-[#e7e5e4] hover:bg-[#342d26] whitespace-nowrap shrink-0"
                  >
                    {t('رجوع للأوامر', 'Back')}
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-1.5">
                  {BUILDING_LIST_BY_CATEGORY[buildTab].map((bType) => {
                    const def = BUILDINGS[bType];
                    const ageOk = p.age >= def.ageReq;
                    const active = hud.placingBuilding === bType;
                    return (
                      <button
                        key={bType}
                        onClick={() => onStartPlaceBuilding(active ? null : bType)}
                        className={`text-start p-2 rounded border transition-colors ${
                          active
                            ? 'bg-[#3b3022] border-[#d4a94d]'
                            : ageOk
                            ? 'bg-[#221d18] border-[#d4a94d]/20 hover:border-[#d4a94d]/60'
                            : 'bg-[#1b1815] border-white/10 opacity-60'
                        }`}
                      >
                        <div className="text-[11px] font-bold text-[#f3ece0] truncate">
                          {def.name[lang]}
                        </div>
                        <CostLine cost={getCivBuildingCost(p.civId, bType)} have={p.resources} />
                        {!ageOk && (
                          <div className="text-[10px] text-amber-400 mt-0.5">
                            {AGES[def.ageReq].name[lang]}
                          </div>
                        )}
                      </button>
                    );
                  })}

                  {/* Wall attachments right alongside Wall builder */}
                  {buildTab === 'wall' &&
                    WALL_ATTACHMENT_LIST.map((att) => {
                      const def = WALL_ATTACHMENTS[att];
                      const ageOk = p.age >= def.ageReq;
                      const active = hud.placingWallAttachment === att;
                      return (
                        <button
                          key={att}
                          onClick={() => {
                            if (selectedWall) onAttachToSelectedWall(att);
                            else onStartPlaceAttachment(active ? null : att);
                          }}
                          className={`text-start p-2 rounded border transition-colors ${
                            active
                              ? 'bg-[#3b3022] border-[#d4a94d]'
                              : ageOk
                              ? 'bg-[#221d18] border-sky-400/25 hover:border-sky-400/60'
                              : 'bg-[#1b1815] border-white/10 opacity-60'
                          }`}
                          title={def.shortDesc[lang]}
                        >
                          <div className="text-[11px] font-bold text-sky-200 truncate">
                            {def.name[lang]}
                          </div>
                          <CostLine cost={def.cost} have={p.resources} />
                          <div className="text-[9px] text-[#a8a29e] truncate mt-0.5">
                            {t('يُركّب على السور', 'On wall segment')}
                          </div>
                        </button>
                      );
                    })}
                </div>
              </div>
            ) : !sel ? (
              <div className="flex flex-wrap items-center justify-between gap-2 py-2 px-1 text-xs text-[#a8a29e]">
                <span>
                  {t(
                    'اضغط لتحديد وحدة ثم انقر على الخريطة لتحريكها مباشرة · حدد العمال لإظهار زر البناء · اضغط مرتين لاختيار جميع الوحدات من نفس النوع',
                    'Tap a unit then tap the map to move directly · Select Workers to reveal the Build button · Double-tap a unit for all visible of the same type'
                  )}
                </span>
              </div>
            ) : sel.kind === 'building' && sel.building ? (
              /* === SELECTED BUILDING PANEL === */
              <div className="flex flex-col md:flex-row gap-2">
                {/* Summary */}
                <div className="md:w-56 shrink-0 bg-[#211d18] border border-[#d4a94d]/20 rounded p-2">
                  <div className="flex items-center justify-between gap-1">
                    <div className="text-xs font-bold text-[#fde68a] truncate">
                      {BUILDINGS[sel.building.type].name[lang]}
                    </div>
                    <span className="text-[10px] text-[#cbd5e1] tabular-nums">
                      Lv.{sel.building.level}
                    </span>
                  </div>
                  <div className="text-[10px] text-[#a8a29e] truncate mt-0.5">
                    {sel.building.attachment
                      ? WALL_ATTACHMENTS[sel.building.attachment].name[lang]
                      : BUILDINGS[sel.building.type].shortDesc[lang]}
                  </div>
                  <div className="mt-1.5 h-1.5 bg-black/50 rounded overflow-hidden">
                    <div
                      className={`h-full ${
                        (sel.building.faction || sel.building.team) === localFaction
                          ? 'bg-emerald-400'
                          : sel.building.team === localTeam
                          ? 'bg-teal-400'
                          : 'bg-red-400'
                      }`}
                      style={{ width: `${Math.max(0, Math.min(100, (sel.building.hp / sel.building.maxHp) * 100))}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[10px] tabular-nums text-[#cbd5e1] mt-1">
                    <span>
                      HP {sel.building.hp}/{sel.building.maxHp}
                    </span>
                    {!sel.building.built && (
                      <span className="text-amber-400">{Math.round(sel.building.buildProgress * 100)}%</span>
                    )}
                  </div>

                  {/* Queue bar (click active or waiting items to cancel & refund 100%) */}
                  {sel.building.queue.length > 0 && (
                    <div className="mt-1.5 pt-1 border-t border-white/10">
                      <div className="flex items-center justify-between gap-1 text-[10px] text-sky-300 tabular-nums">
                        <span className="truncate">
                          {sel.building.queue[0].kind === 'unit'
                            ? UNITS[sel.building.queue[0].id as UnitType].name[lang]
                            : sel.building.queue[0].kind === 'general'
                            ? GENERALS[sel.building.queue[0].id as GeneralId].name[lang]
                            : sel.building.queue[0].kind === 'tech'
                            ? TECHS[sel.building.queue[0].id as TechId].name[lang]
                            : t('ترقية المبنى', 'Upgrading')}
                        </span>
                        <div className="flex items-center gap-1 shrink-0">
                          <span>({sel.building.queue.length})</span>
                          {(sel.building.faction || sel.building.team) === localFaction && (
                            <button
                              onClick={() => onCancelQueueItem(sel.building!.id, 0)}
                              className="px-1 rounded bg-red-900/70 text-red-200 hover:bg-red-800 leading-tight"
                              title={t('إلغاء واسترداد الموارد 100%', 'Cancel & refund 100%')}
                            >
                              ×
                            </button>
                          )}
                        </div>
                      </div>
                      <div className="mt-0.5 h-1 bg-black/50 rounded overflow-hidden">
                        <div
                          className="h-full bg-sky-400"
                          style={{
                            width: `${(sel.building.queue[0].progress / Math.max(0.1, sel.building.queue[0].totalTime)) * 100}%`,
                          }}
                        />
                      </div>
                      {sel.building.queue.length > 1 && (sel.building.faction || sel.building.team) === localFaction && (
                        <div className="mt-1 flex flex-wrap gap-1">
                          {sel.building.queue.slice(1).map((qi, idx) => (
                            <button
                              key={`${qi.kind}-${qi.id}-${idx}`}
                              onClick={() => onCancelQueueItem(sel.building!.id, idx + 1)}
                              className="flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-[#14110e] border border-white/10 text-[9px] text-[#cbd5e1] hover:border-red-400/50 hover:text-red-200"
                              title={t('إلغاء واسترداد الموارد', 'Cancel & refund')}
                            >
                              <span className="truncate max-w-[60px]">
                                {qi.kind === 'unit'
                                  ? UNITS[qi.id as UnitType].name[lang]
                                  : qi.kind === 'general'
                                  ? GENERALS[qi.id as GeneralId].name[lang]
                                  : qi.kind === 'tech'
                                  ? TECHS[qi.id as TechId].name[lang]
                                  : t('ترقية', 'Upgrade')}
                              </span>
                              <span className="text-red-300">×</span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Building Upgrade, Rally Point, Town Bell, Garrison, Relics, Auto-Reseed & Gate controls */}
                  {(sel.building.faction || sel.building.team) === localFaction && (
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {sel.building.built && sel.building.type === 'town_center' && (
                        <button
                          onClick={() => onToggleTownBell(sel.building!.id)}
                          className={`flex items-center gap-1 px-2 py-1 rounded border text-[10px] font-semibold transition-colors ${
                            sel.building.bellActive
                              ? 'bg-amber-600/80 border-amber-300 text-[#141210]'
                              : 'bg-amber-950/70 border-amber-400/40 text-amber-200 hover:bg-amber-900/70'
                          }`}
                          title={t('دقّ جرس المدينة لإدخال/إخراج العمال', 'Ring Town Bell to shelter/release workers')}
                        >
                          <Bell className="w-3 h-3" />
                          <span>{sel.building.bellActive ? t('إخراج العمال', 'Release Bell') : t('جرس المدينة', 'Town Bell')}</span>
                        </button>
                      )}
                      {sel.building.built && sel.building.autoRecruitUnit && (
                        <button
                          onClick={() => onSetAutoRecruit(sel.building!.id, null)}
                          className="flex items-center gap-1 px-2 py-1 rounded border text-[10px] font-semibold bg-emerald-950/80 border-emerald-400/50 text-emerald-200 hover:bg-emerald-900/80 transition-colors"
                          title={t('إيقاف التجنيد التلقائي', 'Disable Auto-Recruit')}
                        >
                          <Repeat className="w-3 h-3" />
                          <span>
                            {t('تلقائي:', 'Auto:')} {UNITS[sel.building.autoRecruitUnit].name[lang]}
                          </span>
                          <X className="w-2.5 h-2.5 opacity-80" />
                        </button>
                      )}
                      {sel.building.built && (sel.building.garrisonCapacity || 0) > 0 && (sel.building.garrisonedCount || 0) > 0 && (
                        <button
                          onClick={() => onUngarrisonAll(sel.building!.id)}
                          className="flex items-center gap-1 px-2 py-1 rounded bg-sky-900/70 border border-sky-400/40 text-[10px] font-semibold text-sky-200 hover:bg-sky-800/80"
                          title={t('إخراج جميع الوحدات المحصّنة', 'Ungarrison all sheltered units')}
                        >
                          <Users className="w-3 h-3" />
                          <span>{t('إخلاء', 'Ungarrison')} ({sel.building.garrisonedCount}/{sel.building.garrisonCapacity})</span>
                        </button>
                      )}
                      {sel.building.built && (sel.building.type === 'mill' || sel.building.type === 'town_center') && (
                        <button
                          onClick={onToggleAutoReseedFarms}
                          className={`flex items-center gap-1 px-2 py-1 rounded border text-[10px] font-semibold transition-colors ${
                            sel.building.autoReseedFarms
                              ? 'bg-emerald-900/80 border-emerald-400/60 text-emerald-200'
                              : 'bg-[#2a241f] border-white/15 text-[#cbd5e1] hover:bg-[#362f28]'
                          }`}
                          title={t('إعادة زرع المزارع تلقائياً (+40% إنتاج طعام)', 'Auto-reseed farms (+40% food yield)')}
                        >
                          <Wheat className="w-3 h-3" />
                          <span>{sel.building.autoReseedFarms ? t('زرع تلقائي: ✓', 'Auto-Reseed: ON') : t('زرع تلقائي', 'Auto-Reseed')}</span>
                        </button>
                      )}
                      {sel.building.built && sel.building.type === 'town_center' && (
                        <button
                          onClick={() => {
                            if (!hud.autoEconomy) onSetSmartAutoEconomy(true, hud.economyPlan);
                            setEcoModalOpen(true);
                          }}
                          className={`flex items-center gap-1 px-2 py-1 rounded border text-[10px] font-semibold transition-colors ${
                            hud.autoEconomy
                              ? 'bg-emerald-900/80 border-emerald-400/60 text-emerald-200'
                              : 'bg-[#2a241f] border-[#d4a94d]/35 text-[#fde68a] hover:bg-[#362f28]'
                          }`}
                          title={t('توزيع العمال تلقائياً على الموارد', 'Smart Auto-Economy worker ratio manager')}
                        >
                          <Scale className="w-3 h-3" />
                          <span>{t('اقتصاد ذكي', 'Smart Eco')}</span>
                        </button>
                      )}
                      {sel.building.type === 'healing_center' && (sel.building.relicCount || 0) > 0 && (
                        <span className="flex items-center gap-1 px-2 py-1 rounded bg-yellow-900/60 border border-yellow-400/40 text-[10px] font-semibold text-yellow-200">
                          <Crown className="w-3 h-3" />
                          <span>{t(`آثار: ${sel.building.relicCount}`, `Relics: ${sel.building.relicCount}`)}</span>
                        </span>
                      )}
                      {(!sel.building.built || sel.building.hp < sel.building.maxHp) && (
                        <button
                          onClick={() => onSendExtraWorker(sel.building!.id)}
                          className="flex items-center gap-1 px-2 py-1 rounded bg-emerald-900/70 border border-emerald-400/40 text-[10px] font-semibold text-emerald-200 hover:bg-emerald-800/80"
                          title={t('إرسال عامل إضافي لتسريع البناء أو الإصلاح', 'Send another worker to speed up build/repair')}
                        >
                          <HardHat className="w-3 h-3" />
                          <span>
                            {sel.building.built ? t('إصلاح +عامل', 'Repair +1') : t('بناء +عامل', 'Build +1')}
                            {sel.building.builderCount ? ` (${sel.building.builderCount})` : ''}
                          </span>
                        </button>
                      )}
                      {sel.building.built && sel.building.canRally && (
                        <button
                          onClick={() => onSetCommandMode('set_rally')}
                          className={`flex items-center gap-1 px-2 py-1 rounded border text-[10px] font-semibold transition-colors ${
                            hud.commandMode === 'set_rally'
                              ? 'bg-[#d4a94d] border-[#d4a94d] text-[#141210]'
                              : 'bg-[#2e2821] border-amber-400/35 text-amber-200 hover:bg-[#3a3228]'
                          }`}
                        >
                          <Flag className="w-3 h-3" />
                          <span>
                            {t('نقطة التجمع', 'Rally')}
                            {sel.building.rallyResource
                              ? ` (${
                                  sel.building.rallyResource === 'food'
                                    ? 'F'
                                    : sel.building.rallyResource === 'wood'
                                    ? 'W'
                                    : sel.building.rallyResource === 'stone'
                                    ? 'S'
                                    : 'G'
                                })`
                              : ''}
                          </span>
                        </button>
                      )}
                      {sel.building.built && sel.building.autoRecruitUnit && (
                        <button
                          onClick={() => onSetAutoRecruit(sel.building!.id, null)}
                          className="flex items-center gap-1 px-2 py-1 rounded border text-[10px] font-semibold bg-emerald-950/80 border-emerald-400/50 text-emerald-200 hover:bg-emerald-900/80 transition-colors"
                          title={t('إيقاف التجنيد التلقائي', 'Disable Auto-Recruit')}
                        >
                          <Repeat className="w-3 h-3" />
                          <span>
                            {t('تلقائي:', 'Auto:')} {UNITS[sel.building.autoRecruitUnit].name[lang]}
                          </span>
                          <X className="w-2.5 h-2.5 opacity-80" />
                        </button>
                      )}
                      {sel.building.built && sel.building.level < BUILDINGS[sel.building.type].maxLevel && (
                        <button
                          onClick={() => onUpgradeBuilding(sel.building!.id)}
                          disabled={Boolean(sel.building.typeUpgrading)}
                          className={`flex items-center gap-1 px-2 py-1 rounded border text-[10px] font-semibold transition-colors ${
                            sel.building.typeUpgrading
                              ? 'bg-[#1f1b17] border-amber-400/25 text-amber-300/70 cursor-not-allowed'
                              : 'bg-[#2e2821] border-[#d4a94d]/45 text-[#fde68a] hover:bg-[#3a3228]'
                          }`}
                          title={t('ترقية جميع المباني من هذا النوع (الحالية والجديدة)', 'Upgrades all buildings of this type (existing & future)')}
                        >
                          <ArrowUpCircle className="w-3 h-3" />
                          <span>
                            {sel.building.typeUpgrading
                              ? t('جاري الترقية...', 'Upgrading...')
                              : `${t('ترقية الكل', 'Upgrade All')} (${getUpgradeCost(BUILDINGS[sel.building.type], sel.building.level + 1).stone}S)`}
                          </span>
                        </button>
                      )}
                      {sel.building.type === 'wall' && (sel.building.connectedWallDamagedCount || 0) > 0 && (
                        <button
                          onClick={() => onRepairConnectedWalls(sel.building!.id)}
                          className="flex items-center gap-1 px-2 py-1 rounded bg-emerald-950/80 border border-emerald-400/45 text-[10px] font-semibold text-emerald-200 hover:bg-emerald-900/80"
                          title={t('إرسال عمال لإصلاح السور المتصل', 'Send workers to repair connected walls')}
                        >
                          <Wrench className="w-3 h-3" />
                          <span>{t(`إصلاح (${sel.building.connectedWallDamagedCount})`, `Repair (${sel.building.connectedWallDamagedCount})`)}</span>
                        </button>
                      )}
                      {sel.building.built && sel.building.attachment === 'gate' && (
                        <>
                          <button
                            onClick={() => onToggleGateManual(sel.building!.id)}
                            className="flex items-center gap-1 px-2 py-1 rounded bg-sky-900/70 border border-sky-400/40 text-[10px] font-semibold text-sky-200 hover:bg-sky-800/80"
                          >
                            <DoorOpen className="w-3 h-3" />
                            <span>{sel.building.gateOpen ? t('إغلاق البوابة', 'Close Gate') : t('فتح البوابة', 'Open Gate')}</span>
                          </button>
                          {sel.building.gateManual && (
                            <button
                              onClick={() => onSetGateAuto(sel.building!.id)}
                              className="px-2 py-1 rounded bg-[#2e2821] text-[10px] text-[#cbd5e1] hover:bg-[#3a3228]"
                            >
                              {t('تلقائي', 'Auto')}
                            </button>
                          )}
                        </>
                      )}
                      <button
                        onClick={() => onDemolishBuilding(sel.building!.id)}
                        className="flex items-center gap-1 px-2 py-1 rounded bg-red-950/80 border border-red-500/45 text-[10px] font-semibold text-red-200 hover:bg-red-900/80 hover:border-red-400 transition-colors"
                        title={t('هدم المبنى فوراً', 'Demolish building immediately')}
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>{t('هدم', 'Demolish')}</span>
                      </button>
                    </div>
                  )}
                </div>

                {/* Right side: Train Units / Wall Attachments / Generals / Techs / Market */}
                {(sel.building.faction || sel.building.team) === localFaction && sel.building.built && (
                  <div className="flex-1 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-1.5 content-start">
                    {/* Wall attachments mounted directly on selected wall */}
                    {sel.building.type === 'wall' &&
                      !sel.building.attachment &&
                      WALL_ATTACHMENT_LIST.map((att) => {
                        const def = WALL_ATTACHMENTS[att];
                        const okAge = p.age >= def.ageReq;
                        return (
                          <button
                            key={att}
                            onClick={() => onAttachToSelectedWall(att)}
                            className={`text-start p-1.5 rounded border ${
                              okAge
                                ? 'bg-[#221d18] border-sky-400/30 hover:border-sky-400/70'
                                : 'bg-[#1b1815] border-white/10 opacity-55'
                            }`}
                          >
                            <div className="flex items-center gap-1 text-[11px] font-bold text-sky-200 truncate">
                              {att === 'boiling_oil' ? <Flame className="w-3 h-3 text-orange-400 shrink-0" /> : <Castle className="w-3 h-3 shrink-0" />}
                              <span className="truncate">{def.name[lang]}</span>
                            </div>
                            <CostLine cost={def.cost} have={p.resources} />
                          </button>
                        );
                      })}

                    {/* Unit Training */}
                    {BUILDINGS[sel.building.type].trains
                      ?.filter((ut) => !UNITS[ut].civOnly || UNITS[ut].civOnly === p.civId)
                      .map((ut) => {
                        const def = UNITS[ut];
                        const okAge = p.age >= def.ageReq;
                        const displayCost =
                          p.civId === 'mongol' && ut === 'light_cavalry'
                            ? { ...def.cost, food: Math.round(def.cost.food * 0.85) }
                            : def.cost;
                        const isAuto = sel.building?.autoRecruitUnit === ut;
                        return (
                          <div key={ut} className="relative group">
                            <button
                              onClick={() => onQueueUnit(sel.building!.id, ut)}
                              className={`w-full text-start p-1.5 pe-7 rounded border ${
                                isAuto
                                  ? 'bg-[#1c2820] border-emerald-400/70 hover:border-emerald-300'
                                  : okAge
                                  ? def.civOnly
                                    ? 'bg-[#2a2117] border-[#d4a94d]/55 hover:border-[#d4a94d]'
                                    : 'bg-[#221d18] border-[#d4a94d]/25 hover:border-[#d4a94d]/70'
                                  : 'bg-[#1b1815] border-white/10 opacity-55'
                              }`}
                              title={def.role[lang]}
                            >
                              <div className="text-[11px] font-bold text-[#f3ece0] truncate">
                                {def.civOnly ? '★ ' : ''}
                                {def.name[lang]}
                              </div>
                              <CostLine cost={displayCost} have={p.resources} />
                              <div className="text-[9px] text-[#a8a29e] truncate mt-0.5">{def.role[lang]}</div>
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onSetAutoRecruit(sel.building!.id, isAuto ? null : ut);
                              }}
                              title={
                                isAuto
                                  ? t('إيقاف التجنيد التلقائي لهذا الجندي', 'Disable Auto-Recruit for this unit')
                                  : t('تفعيل التجنيد التلقائي (يعيد التدريب عند انتهاء كل وحدة)', 'Enable Auto-Recruit (continuously re-queue)')
                              }
                              className={`absolute top-1 end-1 p-1 rounded border transition-colors ${
                                isAuto
                                  ? 'bg-emerald-500 border-emerald-300 text-[#0f172a]'
                                  : 'bg-[#14110e]/85 border-white/15 text-[#cbd5e1] hover:border-emerald-400/60 hover:text-emerald-200'
                              }`}
                            >
                              <Repeat className="w-2.5 h-2.5" />
                            </button>
                          </div>
                        );
                      })}

                    {/* Generals Hall (all 8 generals) */}
                    {BUILDINGS[sel.building.type].trainsGenerals &&
                      GENERAL_LIST.map((gid) => {
                        const g = GENERALS[gid];
                        const recruited = p.recruitedGenerals.includes(gid);
                        const okAge = p.age >= g.ageReq;
                        return (
                          <button
                            key={gid}
                            onClick={() => onQueueGeneral(sel.building!.id, gid)}
                            disabled={recruited}
                            className={`text-start p-1.5 rounded border ${
                              recruited
                                ? 'bg-[#1a1815] border-emerald-500/30 opacity-60'
                                : okAge
                                ? 'bg-[#241f1a] border-[#d4a94d]/40 hover:border-[#d4a94d]'
                                : 'bg-[#1b1815] border-white/10 opacity-55'
                            }`}
                            title={g.desc[lang]}
                          >
                            <div className="text-[11px] font-bold truncate" style={{ color: g.color }}>
                              {g.name[lang]}
                            </div>
                            <CostLine cost={g.cost} have={p.resources} />
                            <div className="text-[9px] text-[#a8a29e] truncate">
                              {recruited ? t('تم التجنيد', 'Recruited') : g.title[lang]}
                            </div>
                          </button>
                        );
                      })}

                    {/* Tech Research (filtered by civOnly for Imperial Crown Techs!) */}
                    {BUILDINGS[sel.building.type].techs
                      ?.filter((tid) => !TECHS[tid].civOnly || TECHS[tid].civOnly === p.civId)
                      .map((tid) => {
                        const tech = TECHS[tid];
                        const done = p.techs.includes(tid);
                        const okAge = p.age >= tech.ageReq;
                        const isCrown = Boolean(tech.civOnly);
                        return (
                          <button
                            key={tid}
                            onClick={() => onResearchTech(sel.building!.id, tid)}
                            disabled={done}
                            className={`text-start p-1.5 rounded border ${
                              done
                                ? 'bg-[#1a1f1b] border-emerald-500/35 opacity-65'
                                : okAge
                                ? isCrown
                                  ? 'bg-[#2a2115] border-[#d4a94d]/75 hover:border-[#fde047]'
                                  : 'bg-[#1d2226] border-sky-400/30 hover:border-sky-400'
                                : 'bg-[#1b1815] border-white/10 opacity-55'
                            }`}
                            title={tech.desc[lang]}
                          >
                            <div className={`text-[11px] font-bold truncate ${isCrown ? 'text-[#fde68a]' : 'text-sky-200'}`}>
                              {isCrown ? '♛ ' : ''}
                              {tech.name[lang]} {done ? '✓' : ''}
                            </div>
                            <CostLine cost={getCivTechCost(p.civId, tid)} have={p.resources} />
                            <div className="text-[9px] text-[#a8a29e] truncate">{tech.desc[lang]}</div>
                          </button>
                        );
                      })}

                    {/* Market Buy/Sell */}
                    {sel.building.type === 'market' &&
                      (['food', 'wood', 'stone'] as ('food' | 'wood' | 'stone')[]).map((res) => (
                        <div key={res} className="bg-[#221d18] border border-[#d4a94d]/25 rounded p-1.5 flex flex-col gap-1">
                          <div className="text-[10px] font-bold text-[#f3ece0] capitalize">
                            {res === 'food' ? t('طعام', 'Food') : res === 'wood' ? t('خشب', 'Wood') : t('حجارة', 'Stone')}
                          </div>
                          <div className="flex gap-1">
                            <button
                              onClick={() => onMarketTrade(res, 'buy')}
                              className="flex-1 py-0.5 rounded bg-emerald-900/70 text-[10px] text-emerald-200 hover:bg-emerald-800"
                            >
                              {t('شراء', 'Buy')}
                            </button>
                            <button
                              onClick={() => onMarketTrade(res, 'sell')}
                              className="flex-1 py-0.5 rounded bg-amber-900/70 text-[10px] text-amber-200 hover:bg-amber-800"
                            >
                              {t('بيع', 'Sell')}
                            </button>
                          </div>
                        </div>
                      ))}
                  </div>
                )}
              </div>
            ) : sel.primaryUnit ? (
              /* === SELECTED UNIT(S) & ARMY COMMAND PANEL (NO FORMATIONS!) === */
              <div className="flex flex-col md:flex-row gap-2">
                <div className="md:w-64 shrink-0 bg-[#211d18] border border-[#d4a94d]/20 rounded p-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-xs font-bold truncate" style={{ color: sel.primaryUnit.generalId ? GENERALS[sel.primaryUnit.generalId].color : '#fde68a' }}>
                      {sel.primaryUnit.generalId
                        ? GENERALS[sel.primaryUnit.generalId].name[lang]
                        : UNITS[sel.primaryUnit.type].name[lang]}
                      {sel.totalSelectedUnits > 1 ? ` ×${sel.totalSelectedUnits}` : ''}
                    </div>
                    <button onClick={onClearSelection} className="text-[#a8a29e] hover:text-white">
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="mt-1 h-1.5 bg-black/50 rounded overflow-hidden">
                    <div
                      className="h-full bg-emerald-400"
                      style={{ width: `${Math.max(0, Math.min(100, (sel.primaryUnit.hp / sel.primaryUnit.maxHp) * 100))}%` }}
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] tabular-nums text-[#cbd5e1] mt-1">
                    <span>HP {sel.primaryUnit.hp}/{sel.primaryUnit.maxHp}</span>
                    {allWorkersSelected ? (
                      <>
                        {sel.primaryUnit.workerTask && (
                          <span
                            className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${
                              sel.primaryUnit.workerTask === 'idle'
                                ? 'bg-amber-900/80 text-amber-200'
                                : sel.primaryUnit.workerTask === 'build'
                                ? 'bg-sky-900/80 text-sky-200'
                                : sel.primaryUnit.workerTask === 'gather'
                                ? 'bg-emerald-900/80 text-emerald-200'
                                : 'bg-stone-700/80 text-stone-200'
                            }`}
                          >
                            {sel.primaryUnit.workerTask === 'idle'
                              ? t('خامل', 'Idle')
                              : sel.primaryUnit.workerTask === 'build'
                              ? t('يبني', 'Building')
                              : sel.primaryUnit.workerTask === 'gather'
                              ? t('يجمع', 'Gathering')
                              : t('يتحرك', 'Moving')}
                          </span>
                        )}
                        {sel.primaryUnit.carryAmount > 0 && sel.primaryUnit.carryResource && (
                          <span className="text-amber-300 font-semibold">
                            {t('يحمل:', 'Carry:')}{' '}
                            {Math.round(sel.primaryUnit.carryAmount)}{' '}
                            {sel.primaryUnit.carryResource === 'food'
                              ? t('طعام', 'Food')
                              : sel.primaryUnit.carryResource === 'wood'
                              ? t('خشب', 'Wood')
                              : sel.primaryUnit.carryResource === 'stone'
                              ? t('حجارة', 'Stone')
                              : t('ذهب', 'Gold')}
                          </span>
                        )}
                        <span className="text-[#a8a29e]">
                          {t('وحدة اقتصادية غير قتالية', 'Non-combat economic unit')}
                        </span>
                      </>
                    ) : (
                      <>
                        <span>ATK {sel.primaryUnit.attack}</span>
                        <span>ARM {sel.primaryUnit.armor}</span>
                        <span>RNG {sel.primaryUnit.range}</span>
                        {(sel.primaryUnit.vetRank || 0) > 0 && (
                          <span className="text-yellow-300 font-bold">
                            {'★'.repeat(sel.primaryUnit.vetRank || 0)} ({sel.primaryUnit.kills})
                          </span>
                        )}
                        {sel.primaryUnit.carryingRelic && (
                          <span className="text-yellow-200 font-bold">{t('يحمل أثراً مقدساً', 'Carrying Relic')}</span>
                        )}
                        {sel.primaryUnit.generalId && (
                          <span className="text-amber-200 font-semibold">
                            {GENERALS[sel.primaryUnit.generalId].title[lang]}
                          </span>
                        )}
                        {sel.primaryUnit.auraActive && (
                          <span className="text-amber-300 font-semibold">{t('هالة فعّالة', 'Aura Active')}</span>
                        )}
                        {(sel.primaryUnit.abilityActiveTimer || 0) > 0 && (
                          <span className="text-yellow-300 font-bold tabular-nums">
                            {t(`قدرة نشطة (${Math.ceil(sel.primaryUnit.abilityActiveTimer!)}ث)`, `Active (${Math.ceil(sel.primaryUnit.abilityActiveTimer!)}s)`)}
                          </span>
                        )}
                      </>
                    )}
                  </div>
                  {sel.unitCounts && sel.unitCounts.length > 1 && (
                    <div className="flex flex-wrap gap-x-2 text-[10px] text-[#a8a29e] mt-1">
                      {sel.unitCounts.map((uc) => (
                        <span key={uc.generalId || uc.type}>
                          {uc.generalId ? GENERALS[uc.generalId].name[lang] : UNITS[uc.type].name[lang]}: {uc.count}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Practical Commands (strictly separated for Workers vs Combat Units) */}
                <div className="flex-1 flex flex-wrap items-start gap-1.5">
                  {hasWorkerSelected && (
                    <CmdBtn
                      active={workerBuildOpen}
                      onClick={() => {
                        setShowBuildDrawer(true);
                        setDockOpen(true);
                      }}
                      label={t('بناء', 'Build')}
                      icon={<Hammer className="w-3.5 h-3.5" />}
                    />
                  )}
                  {hasWorkerSelected && (
                    <CmdBtn
                      active={hud.autoEconomy}
                      onClick={() => {
                        if (!hud.autoEconomy) onSetSmartAutoEconomy(true, hud.economyPlan);
                        setEcoModalOpen(true);
                      }}
                      label={t('اقتصاد ذكي', 'Smart Eco')}
                      icon={<Scale className="w-3.5 h-3.5" />}
                    />
                  )}
                  <CmdBtn active={hud.commandMode === 'move'} onClick={() => onSetCommandMode('move')} label={t('تحرك', 'Move')} />
                  <button
                    onClick={onToggleQueueMode}
                    title={t(
                      'وضع الطابور (Shift): إضافة أوامر الحركة والهجوم والجمع والبناء بالتسلسل',
                      'Queue Mode (Shift): Chain move, attack, gather, and build orders'
                    )}
                    className={`flex items-center gap-1 px-2.5 py-1.5 rounded border text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 min-h-[34px] ${
                      queueMode
                        ? 'bg-sky-500 border-sky-300 text-[#0f172a]'
                        : 'bg-[#221d18] border-sky-400/35 text-sky-200 hover:bg-sky-950/60'
                    }`}
                  >
                    <ListPlus className="w-3.5 h-3.5" />
                    <span>{t('طابور', 'Queue')}</span>
                  </button>
                  {(sel.primaryUnit?.queuedOrderCount || 0) > 0 && (
                    <button
                      onClick={onClearWaypoints}
                      title={t('مسح جميع الأوامر المجدولة للوحدات المحددة', 'Clear queued orders for selected units')}
                      className="flex items-center gap-1 px-2 py-1.5 rounded border border-rose-400/45 bg-rose-950/70 text-[11px] font-semibold text-rose-200 hover:bg-rose-900/80 whitespace-nowrap shrink-0 min-h-[34px]"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>
                        {t('مسح الطابور', 'Clear')} ({sel.primaryUnit?.queuedOrderCount})
                      </span>
                    </button>
                  )}
                  <button
                    onClick={onToggleQueueMode}
                    title={t(
                      'وضع الطابور (Shift): إضافة أوامر الحركة والهجوم والجمع والبناء بالتسلسل',
                      'Queue Mode (Shift): Chain move, attack, gather, and build orders'
                    )}
                    className={`flex items-center gap-1 px-2.5 py-1.5 rounded border text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 min-h-[34px] ${
                      queueMode
                        ? 'bg-sky-500 border-sky-300 text-[#0f172a]'
                        : 'bg-[#221d18] border-sky-400/35 text-sky-200 hover:bg-sky-950/60'
                    }`}
                  >
                    <ListPlus className="w-3.5 h-3.5" />
                    <span>{t('طابور', 'Queue')}</span>
                  </button>
                  {(sel.primaryUnit?.queuedOrderCount || 0) > 0 && (
                    <button
                      onClick={onClearWaypoints}
                      title={t('مسح جميع الأوامر المجدولة للوحدات المحددة', 'Clear queued orders for selected units')}
                      className="flex items-center gap-1 px-2 py-1.5 rounded border border-rose-400/45 bg-rose-950/70 text-[11px] font-semibold text-rose-200 hover:bg-rose-900/80 whitespace-nowrap shrink-0 min-h-[34px]"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>
                        {t('مسح الطابور', 'Clear')} ({sel.primaryUnit?.queuedOrderCount})
                      </span>
                    </button>
                  )}

                  {!allWorkersSelected && (
                    <>
                      <CmdBtn active={hud.commandMode === 'attack'} onClick={() => onSetCommandMode('attack')} label={t('هجوم', 'Attack')} icon={<Sword className="w-3.5 h-3.5" />} />
                      <CmdBtn active={hud.commandMode === 'attack_move'} onClick={() => onSetCommandMode('attack_move')} label={t('زحف قتالي', 'Atk-Move')} icon={<Crosshair className="w-3.5 h-3.5" />} />

                      {/* Geometric Drag-Drawing Group: Line, Circle, Triangle, Rectangle, Square */}
                      <div className="flex items-center gap-0.5 bg-[#1b1713] border border-[#d4a94d]/35 rounded p-0.5">
                        {(
                          [
                            ['line', t('رسم صف', 'Line'), Minus, t('اسحب لرسم صف خطي', 'Drag to draw a Line')],
                            ['circle', t('دائري', 'Circle'), Circle, t('اسحب لرسم دائرة مقاتلين', 'Drag to draw a Circle')],
                            ['triangle', t('مثلث', 'Triangle'), Triangle, t('اسحب لرسم مثلث هجومي', 'Drag to draw a Triangle')],
                            ['rectangle', t('مستطيل', 'Rect'), RectangleHorizontal, t('اسحب لرسم مستطيل منتظم', 'Drag to draw a Rectangle')],
                            ['square', t('مربع', 'Square'), Square, t('اسحب لرسم مربع دفاعي', 'Drag to draw a Square')],
                          ] as [DragShape, string, React.ComponentType<{ className?: string }>, string][]
                        ).map(([shapeId, label, IconComp, title]) => {
                          const isShapeActive = hud.commandMode === 'drag_line' && hud.dragShape === shapeId;
                          return (
                            <button
                              key={shapeId}
                              onClick={() => onSelectDragShape(shapeId)}
                              title={title}
                              className={`flex items-center gap-1 px-2 py-1.5 rounded text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 min-h-[34px] ${
                                isShapeActive
                                  ? 'bg-[#d4a94d] text-[#141210]'
                                  : 'text-[#f3ece0] hover:bg-[#2a231c]'
                              }`}
                            >
                              <IconComp className="w-3.5 h-3.5" />
                              <span>{label}</span>
                            </button>
                          );
                        })}
                      </div>

                      <CmdBtn active={sel.primaryUnit.stance === 'hold'} onClick={onHoldPosition} label={t('ثبات', 'Hold Position')} icon={<Shield className="w-3.5 h-3.5" />} />
                      <CmdBtn active={hud.commandMode === 'defend'} onClick={() => onSetCommandMode('defend')} label={t('دفاع عن موقع', 'Defend Position')} icon={<Crosshair className="w-3.5 h-3.5" />} />
                      <CmdBtn active={hud.commandMode === 'protect'} onClick={() => onSetCommandMode('protect')} label={t('حماية مبنى', 'Protect Building')} icon={<Castle className="w-3.5 h-3.5" />} />
                      <CmdBtn active={hud.commandMode === 'patrol'} onClick={() => onSetCommandMode('patrol')} label={t('دورية', 'Patrol')} />

                      {/* Tactical Formations */}
                      <div className="flex items-center gap-1 bg-[#1b1713] border border-[#d4a94d]/25 rounded p-0.5">
                        {(
                          [
                            ['none', t('حر', 'Free'), t('بدون تشكيل محدد', 'No rigid formation')],
                            ['layered', t('منظّم', 'Ranked'), t('صفوف ذكية: دروع ورماح أمام، رماة وسط، حصار خلف', 'Smart ranks: Shields/Spears front, Archers mid, Siege rear')],
                            ['line', t('خط', 'Line'), t('تشكيل خطي عريض للرمي والاشتباك', 'Wide battle line')],
                            ['box', t('مربع', 'Box'), t('تشكيل دفاعي متراص', 'Compact defensive box')],
                            ['wedge', t('سهم', 'Wedge'), t('رأس حربة لاختراق الصفوف', 'Spearhead wedge')],
                            ['staggered', t('متباعد', 'Staggered'), t('تشكيل متباعد (-35% ضرر القصف الجماعي)', 'Spread (-35% splash damage)')],
                          ] as [FormationType, string, string][]
                        ).map(([fid, label, title]) => {
                          const isAct = (sel.primaryUnit?.formation || hud.currentFormation) === fid;
                          return (
                            <button
                              key={fid}
                              onClick={() => onSetFormation(fid)}
                              title={title}
                              className={`px-2 py-1.5 rounded text-[11px] font-semibold transition-colors whitespace-nowrap ${
                                isAct
                                  ? 'bg-[#d4a94d] text-[#141210]'
                                  : 'text-[#cbd5e1] hover:bg-[#2a231c]'
                              }`}
                            >
                              {label}
                            </button>
                          );
                        })}
                      </div>

                      {/* Smart Army Automation & Micro Tactics */}
                      <div className="flex flex-wrap items-center gap-1 bg-[#181512] border border-sky-400/30 rounded p-0.5">
                        <button
                          onClick={onOrganizeArmy}
                          title={t(
                            'تنظيم الجيش تلقائياً: الدروع والرماح في المقدمة، الرماة في الوسط، والحصار في المؤخرة',
                            'Auto-Organize Ranks: Shields/Spears front, Archers mid, Siege rear'
                          )}
                          className={`flex items-center gap-1 px-2 py-1.5 rounded text-[11px] font-bold transition-colors whitespace-nowrap shrink-0 min-h-[34px] ${
                            (sel.primaryUnit?.formation || hud.currentFormation) === 'layered'
                              ? 'bg-sky-500 text-[#0f172a]'
                              : 'bg-[#222830] text-sky-200 hover:bg-sky-900/60'
                          }`}
                        >
                          <Layers className="w-3.5 h-3.5" />
                          <span>{t('تنظيم الصفوف', 'Organize')}</span>
                        </button>

                        <button
                          onClick={() => onToggleUnitTactic('counterTargeting')}
                          title={t(
                            'استهداف مضاد ذكي: الرماح للفرسان، النشاب للدروع الثقيلة، والفرسان للرماة والحصار',
                            'Smart Counter-Targeting: Spearmen focus Cavalry, Crossbows focus Armor, Cav dive Siege/Ranged'
                          )}
                          className={`flex items-center gap-1 px-2 py-1.5 rounded text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 min-h-[34px] ${
                            sel.primaryUnit.counterTargeting
                              ? 'bg-emerald-500 text-[#0f172a]'
                              : 'text-[#e7e5e4] hover:bg-[#2a231c]'
                          }`}
                        >
                          <Target className="w-3.5 h-3.5" />
                          <span>{t('تخصص ذكي', 'Counter')}</span>
                        </button>

                        <button
                          onClick={() => onToggleUnitTactic('syncMarch')}
                          title={t(
                            'مسير موحّد: تسير الوحدات بسرعة أبطأ وحدة بالحملة حتى تصل معاً للمعركة',
                            'March in Sync: Faster troops match slower units speed during advance'
                          )}
                          className={`flex items-center gap-1 px-2 py-1.5 rounded text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 min-h-[34px] ${
                            sel.primaryUnit.syncMarch
                              ? 'bg-sky-400 text-[#0f172a]'
                              : 'text-[#e7e5e4] hover:bg-[#2a231c]'
                          }`}
                        >
                          <Footprints className="w-3.5 h-3.5" />
                          <span>{t('مسير موحّد', 'Sync March')}</span>
                        </button>

                        {(sel.hasRangedSelected || sel.primaryUnit.autoKite) && (
                          <button
                            onClick={() => onToggleUnitTactic('autoKite')}
                            title={t(
                              'كرّ وفرّ تلقائي للرماة: التراجع خطوات أثناء الشحن ثم الرمي فوراً',
                              'Auto-Kite: Ranged troops step back between shots when enemies close in'
                            )}
                            className={`flex items-center gap-1 px-2 py-1.5 rounded text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 min-h-[34px] ${
                              sel.primaryUnit.autoKite
                                ? 'bg-cyan-400 text-[#0f172a]'
                                : 'text-[#e7e5e4] hover:bg-[#2a231c]'
                            }`}
                          >
                            <Wind className="w-3.5 h-3.5" />
                            <span>{t('كرّ وفرّ', 'Auto-Kite')}</span>
                          </button>
                        )}

                        <button
                          onClick={() => onSetCommandMode('pincer')}
                          title={t(
                            'مناورة الكماشة: يهاجم الوسط مباشرة وتلتف الأجنحة السريعة من اليمين واليسار',
                            'Pincer Maneuver: Center pushes forward while fast wings flank wide from both sides'
                          )}
                          className={`flex items-center gap-1 px-2 py-1.5 rounded text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 min-h-[34px] ${
                            hud.commandMode === 'pincer'
                              ? 'bg-rose-500 text-white'
                              : 'text-[#e7e5e4] hover:bg-[#2a231c]'
                          }`}
                        >
                          <GitFork className="w-3.5 h-3.5" />
                          <span>{t('كماشة', 'Pincer')}</span>
                        </button>

                        <button
                          onClick={() => onToggleUnitTactic('autoRetreat')}
                          title={t(
                            'الانسحاب الذكي: عند انخفاض الصحة تحت 30% ينسحب الجندي للطبيب أو مركز العلاج ثم يعود',
                            'Smart Triage Retreat: Injured troops (<30% HP) fall back to heal until recovered'
                          )}
                          className={`flex items-center gap-1 px-2 py-1.5 rounded text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 min-h-[34px] ${
                            sel.primaryUnit.autoRetreat
                              ? 'bg-emerald-400 text-[#0f172a]'
                              : 'text-[#e7e5e4] hover:bg-[#2a231c]'
                          }`}
                        >
                          <HeartPulse className="w-3.5 h-3.5" />
                          <span>{t('انسحاب المصابين', 'Auto-Retreat')}</span>
                        </button>

                        <button
                          onClick={() => onSetCommandMode('escort')}
                          title={t(
                            'مرافقة وحماية وحدة صديقة (منجنيق أو قائد أو راهب) وملازمتها أثناء التقدم',
                            'Escort: Guard a friendly Siege Engine, General, or Monk everywhere it moves'
                          )}
                          className={`flex items-center gap-1 px-2 py-1.5 rounded text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 min-h-[34px] ${
                            hud.commandMode === 'escort'
                              ? 'bg-sky-500 text-[#0f172a]'
                              : sel.primaryUnit.escorting
                              ? 'bg-sky-900/80 text-sky-200 border border-sky-400/60'
                              : 'text-[#e7e5e4] hover:bg-[#2a231c]'
                          }`}
                        >
                          <ShieldAlert className="w-3.5 h-3.5" />
                          <span>{t('مرافقة', 'Escort')}</span>
                        </button>

                        <button
                          onClick={() => onToggleUnitTactic('shieldWall')}
                          title={t(
                            'جدار الدروع: تقارب المشاة مع درع إضافي وتقليل ضرر السهام بنسبة ~30% مقابل حركة أبطأ',
                            'Shield Wall: Tightens front ranks (+2 Armor, -30% Pierce dmg, slower pace)'
                          )}
                          className={`flex items-center gap-1 px-2 py-1.5 rounded text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 min-h-[34px] ${
                            sel.primaryUnit.shieldWall
                              ? 'bg-amber-400 text-[#141210]'
                              : 'text-[#e7e5e4] hover:bg-[#2a231c]'
                          }`}
                        >
                          <Shield className="w-3.5 h-3.5" />
                          <span>{t('جدار الدروع', 'Shield Wall')}</span>
                        </button>

                        <button
                          onClick={() => onToggleUnitTactic('holdFire')}
                          title={t(
                            'منع الإطلاق: إيقاف الرمي التلقائي للكمين أو التسلل حتى إعطاء أمر وابل متزامن',
                            'Hold Fire: Suppress auto-fire for stealth ambushes until Volley Fire'
                          )}
                          className={`flex items-center gap-1 px-2 py-1.5 rounded text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 min-h-[34px] ${
                            sel.primaryUnit.holdFire
                              ? 'bg-slate-400 text-[#0f172a]'
                              : 'text-[#e7e5e4] hover:bg-[#2a231c]'
                          }`}
                        >
                          <EyeOff className="w-3.5 h-3.5" />
                          <span>{t('منع الإطلاق', 'Hold Fire')}</span>
                        </button>

                        <button
                          onClick={onVolleyFire}
                          title={t(
                            'وابل متزامن: إلغاء منع الإطلاق وإطلاق جميع الرماة والمنجنيق ضربة موحدة فورية',
                            'Volley Fire: Cancels Hold Fire and unleashes an immediate synchronized ranged salvo!'
                          )}
                          className="flex items-center gap-1 px-2.5 py-1.5 rounded text-[11px] font-bold transition-colors whitespace-nowrap shrink-0 min-h-[34px] bg-orange-600/85 text-white hover:bg-orange-500 border border-orange-300/40"
                        >
                          <Flame className="w-3.5 h-3.5" />
                          <span>{t('وابل متزامن!', 'Volley!')}</span>
                        </button>
                      </div>

                      {/* Active General Ability */}
                      {sel.primaryUnit.generalId && sel.primaryUnit.abilityName && (
                        <button
                          onClick={() => onActivateGeneralAbility(sel.primaryUnit!.id)}
                          disabled={(sel.primaryUnit.abilityCooldown || 0) > 0}
                          title={sel.primaryUnit.abilityDesc?.[lang] || ''}
                          className={`flex items-center gap-1.5 px-3 py-2 rounded text-xs font-bold transition-colors whitespace-nowrap shrink-0 min-h-[38px] tabular-nums border ${
                            (sel.primaryUnit.abilityActiveTimer || 0) > 0
                              ? 'bg-amber-500 text-[#141210] border-amber-200 animate-pulse'
                              : (sel.primaryUnit.abilityCooldown || 0) > 0
                              ? 'bg-[#1e1a16] text-[#a8a29e] border-white/10 opacity-70 cursor-not-allowed'
                              : 'bg-[#362b17] text-[#fde68a] border-[#d4a94d] hover:bg-[#493a1f]'
                          }`}
                        >
                          <Zap className="w-3.5 h-3.5" />
                          <span>
                            {sel.primaryUnit.abilityName[lang]}
                            {(sel.primaryUnit.abilityCooldown || 0) > 0
                              ? ` (${Math.ceil(sel.primaryUnit.abilityCooldown!)}s)`
                              : ''}
                          </span>
                        </button>
                      )}

                      {/* Siege Tower Boarding / Disembarking */}
                      {sel.primaryUnit.type === 'siege_tower' && sel.primaryUnit.passengers > 0 && (
                        <CmdBtn
                          active={false}
                          onClick={() => onDisembarkSiege(sel.primaryUnit!.id)}
                          label={`${t('إنزال المشاة', 'Deploy')} (${sel.primaryUnit.passengers})`}
                        />
                      )}
                      {UNITS[sel.primaryUnit.type].category === 'infantry' && (
                        <CmdBtn
                          active={hud.commandMode === 'board_siege'}
                          onClick={() => onSetCommandMode('board_siege')}
                          label={t('صعود برج حصار', 'Board Siege Tower')}
                        />
                      )}

                      {/* Auto-Scout & Lay Hidden Trap (Scout) */}
                      {sel.primaryUnit.type === 'scout' && (
                        <>
                          <CmdBtn
                            active={Boolean(sel.primaryUnit.autoScout)}
                            onClick={onToggleAutoScout}
                            label={t('استكشاف تلقائي', 'Auto-Scout')}
                            icon={<Compass className="w-3.5 h-3.5" />}
                          />
                          <CmdBtn active={false} onClick={onLayTrap} label={t('نصب فخ (35W 15S)', 'Lay Trap (35W 15S)')} />
                        </>
                      )}

                      {/* Catapult Attack Ground (tree cutting & area bombardment!) */}
                      {sel.primaryUnit.type === 'catapult' && (
                        <CmdBtn
                          active={hud.commandMode === 'attack_ground'}
                          onClick={() => onSetCommandMode('attack_ground')}
                          label={t('قصف أرضي', 'Attack Ground')}
                          icon={<Flame className="w-3.5 h-3.5" />}
                        />
                      )}

                      {/* Monk Conversion */}
                      {sel.primaryUnit.canConvert && (
                        <CmdBtn
                          active={hud.commandMode === 'convert'}
                          onClick={() => onSetCommandMode('convert')}
                          label={sel.primaryUnit.convertReady ? t('تحويل عدو', 'Convert') : t('يشحن...', 'Charging...')}
                          icon={<Crown className="w-3.5 h-3.5" />}
                        />
                      )}
                    </>
                  )}

                  <CmdBtn
                    active={hud.commandMode === 'garrison'}
                    onClick={() => onSetCommandMode('garrison')}
                    label={t('تحصّن', 'Garrison')}
                    icon={<Castle className="w-3.5 h-3.5" />}
                  />
                  <CmdBtn active={false} onClick={onClearSelection} label={t('إلغاء التحديد', 'Clear')} />
                </div>
              </div>
            ) : null}
          </div>
        )}
      </footer>

      {/* === SMART AUTO-ECONOMY WORKER DISTRIBUTION MODAL === */}
      {ecoModalOpen && (
        <div
          className="pointer-events-auto fixed inset-0 z-30 bg-black/55 backdrop-blur-[2px] flex items-center justify-center p-3"
          onClick={() => setEcoModalOpen(false)}
        >
          <div
            className="w-full max-w-lg max-h-[88vh] overflow-y-auto hud-scroll bg-[#171411] border border-[#d4a94d]/45 rounded-xl p-4 shadow-2xl text-[#f3ece0]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-white/10">
              <div className="flex items-center gap-2">
                <Scale className="w-5 h-5 text-emerald-400 shrink-0" />
                <div>
                  <h3 className="text-sm font-bold text-[#fde68a]">
                    {t('الاقتصاد الذكي — توزيع العمال', 'Smart Auto-Economy — Worker Ratios')}
                  </h3>
                  <p className="text-[11px] text-[#a8a29e]">
                    {t(
                      'قسّم عمالك بنسب مئوية؛ وأي عامل متبقٍ يعمل في المورد الأقل تلقائياً.',
                      'Split workers by %; remainder workers automatically gather your lowest resource.'
                    )}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => onSetSmartAutoEconomy(!hud.autoEconomy, hud.economyPlan)}
                  className={`px-2.5 py-1 rounded text-xs font-bold border transition-colors ${
                    hud.autoEconomy
                      ? 'bg-emerald-500 border-emerald-300 text-[#0f172a]'
                      : 'bg-[#25201a] border-white/15 text-[#cbd5e1]'
                  }`}
                >
                  {hud.autoEconomy ? t('مفعّل ✓', 'ON ✓') : t('متوقف', 'OFF')}
                </button>
                <button
                  onClick={() => setEcoModalOpen(false)}
                  className="p-1 rounded bg-[#25201a] text-[#a8a29e] hover:text-white"
                  aria-label="Close"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Live Worker Distribution Summary */}
            <div className="mt-2.5 grid grid-cols-5 gap-1.5 bg-[#110f0d] border border-white/10 rounded-lg p-2 text-center text-[11px] tabular-nums">
              <div>
                <div className="text-[#a8a29e] text-[10px]">{t('الكل', 'Total')}</div>
                <div className="font-bold text-white">{hud.workerAllocation.total}</div>
              </div>
              <div>
                <div className="text-red-300 text-[10px]">{t('طعام', 'Food')}</div>
                <div className="font-bold text-red-400">{hud.workerAllocation.food}</div>
              </div>
              <div>
                <div className="text-amber-400 text-[10px]">{t('خشب', 'Wood')}</div>
                <div className="font-bold text-amber-500">{hud.workerAllocation.wood}</div>
              </div>
              <div>
                <div className="text-stone-300 text-[10px]">{t('حجر', 'Stone')}</div>
                <div className="font-bold text-stone-200">{hud.workerAllocation.stone}</div>
              </div>
              <div>
                <div className="text-yellow-300 text-[10px]">{t('ذهب', 'Gold')}</div>
                <div className="font-bold text-yellow-400">{hud.workerAllocation.gold}</div>
              </div>
            </div>

            {/* Diverse Ratio Presets */}
            <div className="mt-3">
              <div className="text-[11px] font-bold text-[#d4a94d] mb-1.5">
                {t('توزيعات متنوعة جاهزة (انقر للتطبيق فوراً):', 'Diverse Presets (Click to apply immediately):')}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                <button
                  onClick={() => onSetSmartAutoEconomy(true, { food: 25, wood: 25, stone: 25, gold: 25 })}
                  className="px-2 py-1.5 rounded bg-[#231e18] border border-[#d4a94d]/35 hover:border-[#d4a94d] text-start"
                >
                  <div className="text-[11px] font-bold text-[#fde68a]">{t('متوازن 25% × 4', 'Balanced 25% × 4')}</div>
                  <div className="text-[10px] text-[#a8a29e]">{t('25% لكل مورد بالتساوي', '25% Food · Wood · Stone · Gold')}</div>
                </button>
                <button
                  onClick={() => onSetSmartAutoEconomy(true, { food: 17, wood: 17, stone: 16, gold: 50 })}
                  className="px-2 py-1.5 rounded bg-[#231e18] border border-yellow-400/35 hover:border-yellow-400 text-start"
                >
                  <div className="text-[11px] font-bold text-yellow-300">{t('50% ذهب + 50% متنوع', '50% Gold + 50% Rest')}</div>
                  <div className="text-[10px] text-[#a8a29e]">{t('نصف للذهب والنصف للبقية', '50%G · 17%F · 17%W · 16%S')}</div>
                </button>
                <button
                  onClick={() => onSetSmartAutoEconomy(true, { food: 50, wood: 17, stone: 16, gold: 17 })}
                  className="px-2 py-1.5 rounded bg-[#231e18] border border-red-400/35 hover:border-red-400 text-start"
                >
                  <div className="text-[11px] font-bold text-red-300">{t('50% طعام + 50% متنوع', '50% Food + 50% Rest')}</div>
                  <div className="text-[10px] text-[#a8a29e]">{t('تدريب عمال وجنود بسرعة', '50%F · 17%W · 16%S · 17%G')}</div>
                </button>
                <button
                  onClick={() => onSetSmartAutoEconomy(true, { food: 17, wood: 50, stone: 16, gold: 17 })}
                  className="px-2 py-1.5 rounded bg-[#231e18] border border-amber-500/35 hover:border-amber-400 text-start"
                >
                  <div className="text-[11px] font-bold text-amber-300">{t('50% خشب + 50% متنوع', '50% Wood + 50% Rest')}</div>
                  <div className="text-[10px] text-[#a8a29e]">{t('بناء ورماة وأسلحة حصار', '50%W · 17%F · 16%S · 17%G')}</div>
                </button>
                <button
                  onClick={() => onSetSmartAutoEconomy(true, { food: 17, wood: 17, stone: 50, gold: 16 })}
                  className="px-2 py-1.5 rounded bg-[#231e18] border border-stone-400/35 hover:border-stone-300 text-start"
                >
                  <div className="text-[11px] font-bold text-stone-200">{t('50% حجر + 50% متنوع', '50% Stone + 50% Rest')}</div>
                  <div className="text-[10px] text-[#a8a29e]">{t('قلاع وأسوار وأبراج دفاع', '50%S · 17%F · 17%W · 16%G')}</div>
                </button>
                <button
                  onClick={() => onSetSmartAutoEconomy(true, { food: 40, wood: 15, stone: 5, gold: 40 })}
                  className="px-2 py-1.5 rounded bg-[#231e18] border border-sky-400/35 hover:border-sky-400 text-start"
                >
                  <div className="text-[11px] font-bold text-sky-300">{t('حشد جيش (40/40)', 'War Economy')}</div>
                  <div className="text-[10px] text-[#a8a29e]">{t('40% طعام · 40% ذهب · 15% خشب', '40%F · 40%G · 15%W · 5%S')}</div>
                </button>
              </div>
              <button
                onClick={applyLowestNeedPlan}
                className="mt-1.5 w-full px-2.5 py-1.5 rounded bg-emerald-950/75 border border-emerald-400/45 hover:bg-emerald-900/80 text-xs font-bold text-emerald-200 flex items-center justify-center gap-1.5"
              >
                <Zap className="w-3.5 h-3.5 text-emerald-300" />
                <span>{t('توجيه تلقائي حسب المورد الأقل لديك الآن (40/30/20/10)', 'Auto-Focus Lowest Resources Now (40/30/20/10)')}</span>
              </button>
            </div>

            {/* Per-Resource Fine Control Sliders */}
            <div className="mt-3 space-y-2">
              <div className="text-[11px] font-bold text-[#d4a94d]">
                {t('تخصيص النسب يدوياً (المجموع 100% دائماً):', 'Custom Percentages (Always sums to 100%):')}
              </div>
              {(
                [
                  ['food', t('طعام', 'Food'), Wheat, '#f87171'],
                  ['wood', t('خشب', 'Wood'), Trees, '#f59e0b'],
                  ['stone', t('حجارة', 'Stone'), Mountain, '#d6d3d1'],
                  ['gold', t('ذهب', 'Gold'), Coins, '#facc15'],
                ] as [ResourceType, string, React.ComponentType<{ className?: string }>, string][]
              ).map(([rk, label, IconComp, color]) => {
                const pct = hud.economyPlan[rk];
                const cnt = hud.workerAllocation[rk];
                return (
                  <div key={rk} className="bg-[#110f0d] border border-white/10 rounded-lg px-2.5 py-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-1.5 font-semibold" style={{ color }}>
                        <IconComp className="w-3.5 h-3.5" />
                        <span>{label}</span>
                        <span className="text-[10px] text-[#a8a29e] font-normal">
                          ({cnt} {t('عامل', 'workers')})
                        </span>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => setResourceRatio(rk, 50, true)}
                          className="px-1.5 py-0.5 rounded bg-[#231e18] border border-white/15 text-[10px] font-bold text-[#fde68a] hover:border-[#d4a94d]"
                          title={t('50% لهذا المورد و50% على البقية', '50% here & split 50% across others')}
                        >
                          50%
                        </button>
                        <button
                          onClick={() => setResourceRatio(rk, 0)}
                          className="px-1.5 py-0.5 rounded bg-[#231e18] border border-white/10 text-[10px] text-[#a8a29e] hover:text-white"
                        >
                          0%
                        </button>
                        <button
                          onClick={() => setResourceRatio(rk, pct - 5)}
                          className="w-5 h-5 rounded bg-[#25201a] border border-white/15 text-xs font-bold leading-none"
                        >
                          -
                        </button>
                        <span className="w-9 text-center font-bold tabular-nums text-[#f3ece0]">{pct}%</span>
                        <button
                          onClick={() => setResourceRatio(rk, pct + 5)}
                          className="w-5 h-5 rounded bg-[#25201a] border border-white/15 text-xs font-bold leading-none"
                        >
                          +
                        </button>
                      </div>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={1}
                      value={pct}
                      onChange={(e) => setResourceRatio(rk, Number(e.target.value))}
                      className="w-full h-1.5 mt-1 accent-[#d4a94d] cursor-pointer"
                    />
                  </div>
                );
              })}
            </div>

            <div className="mt-3 flex items-center justify-between gap-2 pt-2.5 border-t border-white/10">
              <button
                onClick={() => onSetSmartAutoEconomy(true, hud.economyPlan)}
                className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#d4a94d] text-[#141210] font-bold text-xs hover:bg-[#e5be63]"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>{t('إعادة توزيع العمال الآن', 'Rebalance Workers Now')}</span>
              </button>
              <button
                onClick={() => {
                  onSetSmartAutoEconomy(false, hud.economyPlan);
                  setEcoModalOpen(false);
                }}
                className="px-3 py-2 rounded-lg bg-[#25201a] border border-white/15 text-xs font-semibold text-[#cbd5e1] hover:bg-[#312b23]"
              >
                {t('إيقاف وإغلاق', 'Disable & Close')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* === PAUSE / VICTORY / DEFEAT MODAL === */}
      {(hud.phase === 'paused' || hud.phase === 'victory' || hud.phase === 'defeat') && (
        <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-black/65 backdrop-blur-xs p-4">
          <div className="w-full max-w-sm rounded-lg bg-[#1c1814] border border-[#d4a94d]/50 p-6 text-center shadow-2xl">
            <h2 className={`text-2xl font-bold mb-2 ${isAr ? 'font-display-ar' : 'font-display-en'} ${
              hud.phase === 'victory' ? 'text-[#fde047]' : hud.phase === 'defeat' ? 'text-red-400' : 'text-[#f3ece0]'
            }`}>
              {hud.phase === 'victory'
                ? t('نصر مجيد!', 'Victory!')
                : hud.phase === 'defeat'
                ? t('هزيمة', 'Defeat')
                : t('اللعبة متوقفة', 'Paused')}
            </h2>
            <div className="text-[11px] text-[#a8a29e] mb-2">
              {hud.gameMode === 'classic'
                ? t('معركة كلاسيكية', 'Classic Skirmish')
                : hud.gameMode === 'survival'
                ? t('بقاء الأمواج', 'Wave Survival')
                : hud.gameMode === 'campaign'
                ? t(`حملة · الفصل ${hud.campaignId || 1}`, `Campaign · Ch. ${hud.campaignId || 1}`)
                : t('السيطرة على المعالم', 'Conquest')}{' '}
              {hud.matchFormat !== '1v1' ? `(${hud.matchFormat}) ` : ''}
              · {hud.customMapName || MAP_TYPES.find((m) => m.id === hud.mapType)?.name[lang] || ''}{' '}
              · {CIVILIZATIONS[hud.playerCiv].name[lang]} vs {CIVILIZATIONS[hud.enemyCiv].name[lang]}{' '}
              ·{' '}
              {hud.difficulty === 'easy'
                ? t('سهل', 'Easy')
                : hud.difficulty === 'hard'
                ? t('صعب', 'Hard')
                : t('متوسط', 'Normal')}
            </div>

            <div className="grid grid-cols-2 gap-2 my-3 text-xs tabular-nums bg-[#14110e] rounded p-3 border border-white/10">
              <div className="text-[#a8a29e] text-start">{t('الوقت', 'Time')}</div>
              <div className="text-[#f3ece0] font-semibold text-end">{formatTime(hud.time)}</div>
              <div className="text-[#a8a29e] text-start">{t('قتلى العدو', 'Enemies Defeated')}</div>
              <div className="text-[#f3ece0] font-semibold text-end">{p.kills}</div>
              <div className="text-[#a8a29e] text-start">{t('وحدات مدرّبة', 'Units Trained')}</div>
              <div className="text-[#f3ece0] font-semibold text-end">{p.unitsTrained}</div>
              <div className="text-[#a8a29e] text-start">{t('موارد مجمّعة', 'Resources Gathered')}</div>
              <div className="text-[#f3ece0] font-semibold text-end">{Math.round(p.resourcesGathered)}</div>
              <div className="text-[#a8a29e] text-start">{t('مباني مفقودة', 'Buildings Lost')}</div>
              <div className="text-[#f3ece0] font-semibold text-end">{p.buildingsLost}</div>
              {hud.gameMode === 'survival' && (
                <>
                  <div className="text-[#a8a29e] text-start">{t('الموجات', 'Waves')}</div>
                  <div className="text-amber-300 font-semibold text-end">{hud.waveNumber}/{hud.maxWaves}</div>
                </>
              )}
            </div>

            {hud.history.length >= 2 && (
              <div className="my-3 bg-[#14110e] border border-white/10 rounded p-2">
                <div className="flex items-center justify-between text-[10px] text-[#a8a29e] mb-1">
                  <span>{t('تطور الجيش عبر الوقت', 'Army Timeline')}</span>
                  <span className="flex items-center gap-2">
                    <span className="text-sky-300">● {t('أنت', 'You')}</span>
                    <span className="text-red-400">● {t('العدو', 'Enemy')}</span>
                  </span>
                </div>
                <HistoryChart history={hud.history} />
              </div>
            )}

            <div className="flex flex-wrap items-center justify-center gap-2">
              {hud.phase === 'victory' &&
                hud.gameMode === 'campaign' &&
                hud.campaignId &&
                hud.campaignId < 15 &&
                onNextCampaignChapter && (
                  <button
                    onClick={() => onNextCampaignChapter((hud.campaignId! + 1) as CampaignId)}
                    className="flex items-center gap-1.5 px-4 py-2 rounded bg-[#d4a94d] text-[#141210] font-bold text-sm hover:bg-[#e5bf69]"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    {t('الفصل التالي', 'Next Chapter')}
                  </button>
                )}
              {hud.phase === 'paused' && (
                <>
                  <button
                    onClick={onTogglePause}
                    className="flex items-center gap-1.5 px-4 py-2 rounded bg-[#d4a94d] text-[#141210] font-bold text-sm hover:bg-[#e5bf69]"
                  >
                    <Play className="w-4 h-4" />
                    {t('متابعة', 'Resume')}
                  </button>
                  {!hud.isMultiplayer && (
                    <button
                      onClick={onSaveGame}
                      className="flex items-center gap-1.5 px-3 py-2 rounded bg-emerald-900/80 text-emerald-100 border border-emerald-400/40 font-semibold text-sm hover:bg-emerald-800"
                    >
                      <Save className="w-4 h-4" />
                      {t('حفظ', 'Save')}
                    </button>
                  )}
                </>
              )}
              {hud.isMultiplayer ? (
                onLanRematch && (
                  <button
                    onClick={onLanRematch}
                    className="flex items-center gap-1.5 px-4 py-2 rounded bg-[#2d2620] text-[#f3ece0] border border-[#d4a94d]/35 font-semibold text-sm hover:bg-[#3a3129]"
                  >
                    <RotateCcw className="w-4 h-4" />
                    {t('العودة لغرفة اللعب', 'Back to Lobby')}
                  </button>
                )
              ) : (
                <button
                  onClick={onRestart}
                  className="flex items-center gap-1.5 px-4 py-2 rounded bg-[#2d2620] text-[#f3ece0] border border-[#d4a94d]/35 font-semibold text-sm hover:bg-[#3a3129]"
                >
                  <RotateCcw className="w-4 h-4" />
                  {t('معركة جديدة', 'New Battle')}
                </button>
              )}
              <button
                onClick={onReturnToTitle}
                className="flex items-center gap-1.5 px-3 py-2 rounded bg-[#1d1915] text-[#cbd5e1] border border-white/15 font-semibold text-sm hover:bg-[#2a241e]"
              >
                {t('القائمة الرئيسية', 'Main Menu')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

function HistoryChart({ history }: { history: HudSnapshot['history'] }) {
  const w = 280;
  const h = 68;
  const maxU = Math.max(10, ...history.map((d) => Math.max(d.playerUnits, d.enemyUnits)));
  const toPts = (key: 'playerUnits' | 'enemyUnits') =>
    history
      .map((d, i) => {
        const x = (i / Math.max(1, history.length - 1)) * w;
        const y = h - 4 - (d[key] / maxU) * (h - 10);
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-[68px] block">
      <line x1={0} y1={h - 4} x2={w} y2={h - 4} stroke="rgba(255,255,255,0.12)" strokeWidth={1} />
      <polyline fill="none" stroke="#38bdf8" strokeWidth={2} points={toPts('playerUnits')} />
      <polyline fill="none" stroke="#f87171" strokeWidth={2} points={toPts('enemyUnits')} />
    </svg>
  );
}

function CmdBtn({
  active,
  onClick,
  label,
  icon,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  icon?: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-1.5 px-3 py-2 rounded text-xs font-semibold transition-colors whitespace-nowrap shrink-0 min-h-[38px] ${
        active
          ? 'bg-[#d4a94d] text-[#141210]'
          : 'bg-[#26211c] text-[#f3ece0] border border-[#d4a94d]/25 hover:border-[#d4a94d]/65'
      }`}
    >
      {icon}
      <span>{label}</span>
    </button>
  );
}
