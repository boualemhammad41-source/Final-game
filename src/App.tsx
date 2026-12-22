import React, { useCallback, useEffect, useRef, useState } from 'react';
import { GameHUD } from './components/GameHUD';
import { MapEditor } from './components/MapEditor';
import {
  AI_PERSONALITIES,
  CAMPAIGN_CHAPTERS,
  CIV_LIST,
  CIVILIZATIONS,
  DEFAULT_MATCH_RULES,
  MAP_SIZES,
  MAP_TYPES,
  POP_CAP_OPTIONS,
  STARTING_ERA_PRESETS,
  STARTING_RESOURCES_PRESETS,
} from './game/catalog';
import { biomeToMapType, loadSavedCustomMaps } from './game/customMaps';
import { RTSEngine } from './game/engine';
import { Camera, renderGame, renderMinimap, screenToTile, TILE_H, tileToWorld } from './game/renderer';
import { sfx } from './game/sound';
import { fetchLanInfo, LanClient } from './game/lanClient';
import {
  AIAggression,
  AIPersonality,
  BuildingType,
  CampaignId,
  CivId,
  CommandMode,
  CustomMapData,
  Difficulty,
  DragShape,
  FactionId,
  FormationType,
  GameMode,
  GeneralId,
  HudSnapshot,
  LanInfoResponse,
  LanMode,
  LanRoomSummary,
  Lang,
  MapSize,
  MapType,
  MatchFormat,
  MatchRules,
  PopCapOption,
  StartingEraPreset,
  StartingResourcesPreset,
  Team,
  TechId,
  Unit,
  UnitType,
  WallAttachmentType,
} from './game/types';
import {
  Check,
  CheckCircle2,
  Copy,
  Crown,
  Lock,
  LogOut,
  Map as MapIcon,
  Maximize2,
  Minimize2,
  Pencil,
  Play,
  RefreshCw,
  RotateCcw,
  Shield,
  Smartphone,
  Sword,
  Users,
  Wifi,
} from 'lucide-react';

const PREFS_KEY = 'crown_bastion_prefs_v1';
const SAVE_KEY = 'crown_bastion_save_v1';
const CAMPAIGN_DONE_KEY = 'crown_bastion_campaign_v1';

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const minimapRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<RTSEngine>(new RTSEngine());
  const camRef = useRef<Camera>({ x: 0, y: 0, zoom: 1.0 });

  const [lang, setLang] = useState<Lang>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(PREFS_KEY) || '{}');
      return saved.lang === 'en' ? 'en' : 'ar';
    } catch {
      return 'ar';
    }
  });
  const [difficulty, setDifficulty] = useState<Difficulty>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(PREFS_KEY) || '{}');
      if (saved.difficulty === 'easy' || saved.difficulty === 'hard') return saved.difficulty;
      return 'normal';
    } catch {
      return 'normal';
    }
  });
  const [muted, setMuted] = useState<boolean>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(PREFS_KEY) || '{}');
      return Boolean(saved.muted);
    } catch {
      return false;
    }
  });

  const [gameMode, setGameMode] = useState<GameMode>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(PREFS_KEY) || '{}');
      if (saved.gameMode === 'survival' || saved.gameMode === 'conquest' || saved.gameMode === 'campaign') {
        return saved.gameMode;
      }
      return 'classic';
    } catch {
      return 'classic';
    }
  });
  const [aiAggression, setAiAggression] = useState<AIAggression>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(PREFS_KEY) || '{}');
      if (saved.aiAggression === 'defensive' || saved.aiAggression === 'aggressive') return saved.aiAggression;
      return 'balanced';
    } catch {
      return 'balanced';
    }
  });
  const [playerCiv, setPlayerCiv] = useState<CivId>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(PREFS_KEY) || '{}');
      if (CIV_LIST.includes(saved.playerCiv)) return saved.playerCiv;
      return 'islamic';
    } catch {
      return 'islamic';
    }
  });
  const [enemyCiv, setEnemyCiv] = useState<CivId>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(PREFS_KEY) || '{}');
      if (CIV_LIST.includes(saved.enemyCiv)) return saved.enemyCiv;
      return 'byzantine';
    } catch {
      return 'byzantine';
    }
  });
  const [campaignChapter, setCampaignChapter] = useState<CampaignId>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(PREFS_KEY) || '{}');
      if (Number.isInteger(saved.campaignChapter) && saved.campaignChapter >= 1 && saved.campaignChapter <= 15) {
        return saved.campaignChapter as CampaignId;
      }
      return 1;
    } catch {
      return 1;
    }
  });
  const [completedChapters, setCompletedChapters] = useState<CampaignId[]>(() => {
    try {
      const raw = JSON.parse(localStorage.getItem(CAMPAIGN_DONE_KEY) || '[]');
      if (Array.isArray(raw)) {
        return raw.filter((n): n is CampaignId => Number.isInteger(n) && n >= 1 && n <= 15);
      }
      return [];
    } catch {
      return [];
    }
  });
  const [mapType, setMapType] = useState<MapType>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(PREFS_KEY) || '{}');
      if (MAP_TYPES.some((m) => m.id === saved.mapType)) return saved.mapType as MapType;
      return 'river_crossing';
    } catch {
      return 'river_crossing';
    }
  });
  const [mapSize, setMapSize] = useState<MapSize>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(PREFS_KEY) || '{}');
      if (saved.mapSize === 'small' || saved.mapSize === 'large') return saved.mapSize;
      return 'medium';
    } catch {
      return 'medium';
    }
  });
  const [matchFormat, setMatchFormat] = useState<MatchFormat>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(PREFS_KEY) || '{}');
      if (saved.matchFormat === '1v2' || saved.matchFormat === '2v2') return saved.matchFormat;
      return '1v1';
    } catch {
      return '1v1';
    }
  });
  const [matchRules, setMatchRules] = useState<MatchRules>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(PREFS_KEY) || '{}');
      const mr = saved.matchRules;
      if (mr && typeof mr === 'object') {
        const sr: StartingResourcesPreset =
          mr.startingResources === 'low' ||
          mr.startingResources === 'high' ||
          mr.startingResources === 'deathmatch'
            ? mr.startingResources
            : 'normal';
        const pc: PopCapOption = POP_CAP_OPTIONS.includes(mr.popCap) ? mr.popCap : DEFAULT_MATCH_RULES.popCap;
        const se: StartingEraPreset = mr.startingEra === 'war_ready' ? 'war_ready' : 'standard';
        return { startingResources: sr, popCap: pc, startingEra: se };
      }
      return { ...DEFAULT_MATCH_RULES };
    } catch {
      return { ...DEFAULT_MATCH_RULES };
    }
  });
  const [aiPersonality, setAiPersonality] = useState<AIPersonality>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(PREFS_KEY) || '{}');
      if (AI_PERSONALITIES.some((p) => p.id === saved.aiPersonality)) {
        return saved.aiPersonality as AIPersonality;
      }
      return 'balanced';
    } catch {
      return 'balanced';
    }
  });
  const [queueMode, setQueueMode] = useState<boolean>(false);
  const queueModeRef = useRef<boolean>(false);
  useEffect(() => {
    queueModeRef.current = queueMode;
  }, [queueMode]);
  const [hasSave, setHasSave] = useState<boolean>(() => {
    try {
      return Boolean(localStorage.getItem(SAVE_KEY));
    } catch {
      return false;
    }
  });
  const [playerName, setPlayerName] = useState<string>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(PREFS_KEY) || '{}');
      return typeof saved.playerName === 'string' && saved.playerName.trim() ? saved.playerName : 'Commander';
    } catch {
      return 'Commander';
    }
  });
  const [autoFullscreenRotate, setAutoFullscreenRotate] = useState<boolean>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(PREFS_KEY) || '{}');
      return saved.autoFullscreenRotate !== false;
    } catch {
      return true;
    }
  });
  const [isFullscreen, setIsFullscreen] = useState<boolean>(() => Boolean(document.fullscreenElement));
  const [fsPromptNeeded, setFsPromptNeeded] = useState<boolean>(false);

  // Wi-Fi LAN PvP State
  const lanClientRef = useRef<LanClient>(new LanClient());
  const [lanOpen, setLanOpen] = useState<boolean>(() => {
    try {
      return Boolean(new URLSearchParams(window.location.search).get('room'));
    } catch {
      return false;
    }
  });
  const [lanConnected, setLanConnected] = useState<boolean>(false);
  const [lanInfo, setLanInfo] = useState<LanInfoResponse | null>(null);
  const [lanRooms, setLanRooms] = useState<LanRoomSummary[]>([]);
  const [lanRoom, setLanRoom] = useState<LanRoomSummary | null>(null);
  const [lanTeam, setLanTeam] = useState<Team | null>(null);
  const [lanFaction, setLanFaction] = useState<FactionId | null>(null);
  const [lanSlotKey, setLanSlotKey] = useState<'host' | 'guest' | null>(null);
  const lanSlotKeyRef = useRef<'host' | 'guest' | null>(null);
  const [lanMode, setLanMode] = useState<LanMode>('pvp');
  const [lanPingMs, setLanPingMs] = useState<number | null>(null);
  const [lanError, setLanError] = useState<{ ar: string; en: string } | null>(null);
  const [joinCodeInput, setJoinCodeInput] = useState<string>(() => {
    try {
      return (new URLSearchParams(window.location.search).get('room') || '').toUpperCase().slice(0, 6);
    } catch {
      return '';
    }
  });
  const [copiedUrl, setCopiedUrl] = useState<boolean>(false);

  // Custom Map Editor State
  const [savedCustomMaps, setSavedCustomMaps] = useState<CustomMapData[]>(() => loadSavedCustomMaps());
  const [selectedCustomMapId, setSelectedCustomMapId] = useState<string | null>(null);
  const [mapEditorOpen, setMapEditorOpen] = useState<boolean>(false);
  const [editingCustomMap, setEditingCustomMap] = useState<CustomMapData | null>(null);
  const activeCustomMapRef = useRef<CustomMapData | null>(null);

  const [gameSpeed, setGameSpeed] = useState<1 | 1.5 | 2>(1);
  const [buildDrawerSignal, setBuildDrawerSignal] = useState(0);
  const [controlGroupCounts, setControlGroupCounts] = useState<number[]>([0, 0, 0, 0, 0]);
  const [hud, setHud] = useState<HudSnapshot>(() => engineRef.current.getHudSnapshot());

  // Interaction refs (kept out of React state for 60fps smoothness)
  const autoEnteredFsRef = useRef<boolean>(false);
  const prevLandscapeRef = useRef<boolean>(
    typeof window !== 'undefined' ? window.innerWidth > window.innerHeight : false
  );
  const gameSpeedRef = useRef<1 | 1.5 | 2>(1);
  const hoverTileRef = useRef<{ x: number; y: number } | null>(null);
  const dragBoxRef = useRef<{ x0: number; y0: number; x1: number; y1: number } | null>(null);
  const wallDragStartRef = useRef<{ x: number; y: number } | null>(null);
  const wallDragTilesRef = useRef<{ x: number; y: number }[] | null>(null);
  const lineDragRef = useRef<{
    x0: number;
    y0: number;
    x1: number;
    y1: number;
    button: number;
    moved: boolean;
    id: number;
  } | null>(null);
  const dragFormationTileRef = useRef<{
    x0: number;
    y0: number;
    x1: number;
    y1: number;
    count: number;
    shape: DragShape;
  } | null>(null);
  const idleCycleRef = useRef(0);
  const prodCycleRef = useRef(0);
  const controlGroupsRef = useRef<number[][]>([[], [], [], [], []]);
  const lastGroupTapRef = useRef<{ slot: number; time: number } | null>(null);
  const pointerDownRef = useRef<{ x: number; y: number; button: number; moved: boolean; id: number } | null>(null);
  const lastTapRef = useRef<{ time: number; unitId: number; unitKey: string } | null>(null);
  const activeTouchesRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchDistRef = useRef<number | null>(null);
  const pinchMidRef = useRef<{ x: number; y: number } | null>(null);
  const keysRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    gameSpeedRef.current = gameSpeed;
  }, [gameSpeed]);

  const syncHud = useCallback(() => {
    const eng = engineRef.current;
    // Prune dead units from control groups
    const nextCounts = controlGroupsRef.current.map((grp, idx) => {
      const alive = grp.filter((id) => Boolean(eng.getUnit(id)));
      controlGroupsRef.current[idx] = alive;
      return alive.length;
    });
    setControlGroupCounts((prev) =>
      prev.every((v, i) => v === nextCounts[i]) ? prev : nextCounts
    );
    setHud(eng.getHudSnapshot());
  }, []);

  // Persist user preferences
  useEffect(() => {
    sfx.muted = muted;
    try {
      localStorage.setItem(
        PREFS_KEY,
        JSON.stringify({
          lang,
          difficulty,
          muted,
          gameMode,
          aiAggression,
          playerCiv,
          enemyCiv,
          campaignChapter,
          mapType,
          mapSize,
          matchFormat,
          matchRules,
          aiPersonality,
          playerName,
          autoFullscreenRotate,
        })
      );
    } catch {
      // ignore storage errors
    }
  }, [lang, difficulty, muted, gameMode, aiAggression, playerCiv, enemyCiv, campaignChapter, mapType, mapSize, matchFormat, matchRules, aiPersonality, playerName, autoFullscreenRotate]);

  // Persist completed campaign chapters on victory
  useEffect(() => {
    if (hud.phase === 'victory' && hud.gameMode === 'campaign' && hud.campaignId) {
      const chapId = hud.campaignId;
      setCompletedChapters((prev) => {
        if (prev.includes(chapId)) return prev;
        const next = [...prev, chapId].sort((a, b) => a - b) as CampaignId[];
        try {
          localStorage.setItem(CAMPAIGN_DONE_KEY, JSON.stringify(next));
        } catch {
          // ignore storage errors
        }
        return next;
      });
    }
  }, [hud.phase, hud.gameMode, hud.campaignId]);

  // Center camera on player starting kingdom
  const focusOnTile = useCallback((tx: number, ty: number) => {
    const p = tileToWorld(tx, ty, 1);
    camRef.current.x = p.x;
    camRef.current.y = p.y;
  }, []);

  // === FULLSCREEN & AUTO-ROTATE TO FULLSCREEN ===
  const getFullscreenEl = (): Element | null => {
    const doc = document as Document & { webkitFullscreenElement?: Element | null };
    return doc.fullscreenElement || doc.webkitFullscreenElement || null;
  };

  const requestFullscreenSafe = useCallback(async (fromAutoRotate = false) => {
    const docEl = document.documentElement as HTMLElement & {
      webkitRequestFullscreen?: () => Promise<void> | void;
    };
    if (getFullscreenEl()) {
      setFsPromptNeeded(false);
      return true;
    }
    try {
      if (docEl.requestFullscreen) {
        await docEl.requestFullscreen({ navigationUI: 'hide' } as FullscreenOptions);
      } else if (docEl.webkitRequestFullscreen) {
        await docEl.webkitRequestFullscreen();
      } else {
        return false;
      }
      autoEnteredFsRef.current = fromAutoRotate;
      setFsPromptNeeded(false);
      return true;
    } catch {
      if (fromAutoRotate) {
        setFsPromptNeeded(true);
      }
      return false;
    }
  }, []);

  const exitFullscreenSafe = useCallback(async () => {
    const doc = document as Document & { webkitExitFullscreen?: () => Promise<void> | void };
    if (!getFullscreenEl()) return;
    try {
      if (doc.exitFullscreen) await doc.exitFullscreen();
      else if (doc.webkitExitFullscreen) await doc.webkitExitFullscreen();
    } catch {
      // ignore exit errors
    }
    autoEnteredFsRef.current = false;
    setFsPromptNeeded(false);
  }, []);

  const toggleFullscreen = useCallback(() => {
    if (getFullscreenEl()) {
      void exitFullscreenSafe();
    } else {
      void requestFullscreenSafe(false);
    }
  }, [exitFullscreenSafe, requestFullscreenSafe]);

  useEffect(() => {
    const syncFs = () => {
      const active = Boolean(getFullscreenEl());
      setIsFullscreen(active);
      if (active) setFsPromptNeeded(false);
      else autoEnteredFsRef.current = false;
    };
    document.addEventListener('fullscreenchange', syncFs);
    document.addEventListener('webkitfullscreenchange', syncFs);
    return () => {
      document.removeEventListener('fullscreenchange', syncFs);
      document.removeEventListener('webkitfullscreenchange', syncFs);
    };
  }, []);

  useEffect(() => {
    const isCurrentlyLandscape = () => {
      if (window.screen?.orientation?.type) {
        return window.screen.orientation.type.startsWith('landscape');
      }
      return window.innerWidth > window.innerHeight;
    };

    const handleRotate = () => {
      const nowLand = isCurrentlyLandscape();
      const wasLand = prevLandscapeRef.current;
      prevLandscapeRef.current = nowLand;
      if (!autoFullscreenRotate) return;
      if (!wasLand && nowLand) {
        if (!getFullscreenEl()) {
          void requestFullscreenSafe(true);
        }
      } else if (wasLand && !nowLand) {
        setFsPromptNeeded(false);
        if (getFullscreenEl() && autoEnteredFsRef.current) {
          void exitFullscreenSafe();
        }
      }
    };

    const mq = window.matchMedia('(orientation: landscape)');
    window.addEventListener('orientationchange', handleRotate);
    window.addEventListener('resize', handleRotate);
    mq.addEventListener?.('change', handleRotate);
    window.screen?.orientation?.addEventListener?.('change', handleRotate);
    return () => {
      window.removeEventListener('orientationchange', handleRotate);
      window.removeEventListener('resize', handleRotate);
      mq.removeEventListener?.('change', handleRotate);
      window.screen?.orientation?.removeEventListener?.('change', handleRotate);
    };
  }, [autoFullscreenRotate, exitFullscreenSafe, requestFullscreenSafe]);

  // === WI-FI LAN MULTIPLAYER CLIENT LIFECYCLE ===
  useEffect(() => {
    const client = lanClientRef.current;
    client.setCallbacks({
      onOpen: () => {
        setLanConnected(true);
        setLanError(null);
        client.send({ type: 'list_rooms' });
      },
      onClose: () => {
        setLanConnected(false);
      },
      onRooms: (rooms) => {
        setLanRooms(rooms);
      },
      onRoomJoined: (room, team, faction) => {
        const slotKey: 'host' | 'guest' = faction === 'player' ? 'host' : 'guest';
        lanSlotKeyRef.current = slotKey;
        setLanRoom(room);
        setLanTeam(team);
        setLanFaction(faction);
        setLanSlotKey(slotKey);
        setLanMode(room.lanMode || 'pvp');
        setLanError(null);
        setLanOpen(true);
      },
      onRoomUpdate: (room) => {
        setLanRoom(room);
        setLanMode(room.lanMode || 'pvp');
        const key = lanSlotKeyRef.current;
        if (key) {
          const me = room.players.find(
            (p) => p.slotKey === key || (key === 'host' ? p.faction === 'player' : p.faction !== 'player')
          );
          if (me) {
            setLanTeam(me.team);
            setLanFaction(me.faction || me.team);
          }
        }
      },
      onRoomLeft: (reason) => {
        lanSlotKeyRef.current = null;
        setLanRoom(null);
        setLanTeam(null);
        setLanFaction(null);
        setLanSlotKey(null);
        if (reason === 'host_left') {
          setLanError({ ar: 'غادر المضيف غرفة اللعب', en: 'Host closed the LAN room' });
        }
      },
      onMatchStart: (payload) => {
        sfx.unlock();
        sfx.horn();
        controlGroupsRef.current = [[], [], [], [], []];
        setLanOpen(false);
        setLanError(null);
        activeCustomMapRef.current = payload.customMap || null;
        const eng = engineRef.current;
        const myFaction: FactionId = payload.faction || payload.team;
        eng.startPvPMatch({
          seed: payload.seed,
          mapType: payload.mapType,
          mapSize: payload.mapSize || 'medium',
          gameMode: payload.gameMode,
          playerCiv: payload.playerCiv,
          enemyCiv: payload.enemyCiv,
          allyCiv: payload.allyCiv,
          enemy2Civ: payload.enemy2Civ,
          lanMode: payload.lanMode || 'pvp',
          aiDifficulty: payload.aiDifficulty || 'normal',
          aiPersonality: payload.aiPersonality || 'balanced',
          matchRules: payload.matchRules || DEFAULT_MATCH_RULES,
          isServer: false,
          localTeam: payload.team,
          localFaction: myFaction,
          customMap: payload.customMap || null,
        });
        const base = eng.getFactionStart(myFaction);
        const offset = payload.team === 'player' ? 2 : -2;
        focusOnTile(base.x + offset, base.y - offset);
        camRef.current.zoom = window.innerWidth < 640 ? 0.78 : 0.96;
        syncHud();
      },
      onState: (state) => {
        const eng = engineRef.current;
        if (!eng.isMultiplayer) return;
        eng.applyNetState(state);
        syncHud();
      },
      onPing: (ms) => {
        setLanPingMs(ms);
      },
      onError: (ar, en) => {
        setLanError({ ar, en });
      },
    });
  }, [focusOnTile, syncHud]);

  useEffect(() => {
    if (lanOpen) {
      lanClientRef.current.connect(playerName);
      fetchLanInfo().then((info) => {
        if (info) setLanInfo(info);
      });
    }
  }, [lanOpen, playerName]);

  useEffect(() => {
    return () => {
      lanClientRef.current.disconnect();
    };
  }, []);

  useEffect(() => {
    const eng = engineRef.current;
    focusOnTile(eng.playerStart.x + 3, eng.playerStart.y - 3);
  }, [focusOnTile]);

  // Main simulation + rendering loop
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    let hudTick = 0;

    const handleResize = () => {
      const c = canvasRef.current;
      if (!c) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      c.width = Math.floor(window.innerWidth * dpr);
      c.height = Math.floor(window.innerHeight * dpr);
      c.style.width = `${window.innerWidth}px`;
      c.style.height = `${window.innerHeight}px`;
      const ctx = c.getContext('2d');
      if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    handleResize();
    window.addEventListener('resize', handleResize);

    const saveCurrentGame = (silent = false) => {
      try {
        localStorage.setItem(SAVE_KEY, engineRef.current.serializeState());
        setHasSave(true);
        if (!silent) {
          engineRef.current.alert('تم حفظ المعركة بنجاح', 'Battle saved');
          sfx.click();
          syncHud();
        }
      } catch {
        if (!silent) {
          engineRef.current.alert('تعذر الحفظ (ذاكرة المتصفح ممتلئة)', 'Save failed (storage full)');
          syncHud();
        }
      }
    };

    const handleControlGroup = (slot: number, assign: boolean) => {
      const idx = slot - 1;
      const eng = engineRef.current;
      if (idx < 0 || idx > 4) return;
      if (assign) {
        const ids = Array.from(eng.selectedUnitIds);
        controlGroupsRef.current[idx] = ids;
        sfx.select();
        eng.alert(`تم حفظ المجموعة ${slot} (${ids.length})`, `Saved Group ${slot} (${ids.length})`);
        syncHud();
        return;
      }
      const alive = controlGroupsRef.current[idx].filter((id) => Boolean(eng.getUnit(id)));
      controlGroupsRef.current[idx] = alive;
      if (alive.length === 0) return;
      eng.selectedBuildingId = null;
      eng.selectedUnitIds.clear();
      for (const id of alive) eng.selectedUnitIds.add(id);
      const now = performance.now();
      const prev = lastGroupTapRef.current;
      if (prev && prev.slot === slot && now - prev.time < 400) {
        const u = eng.getUnit(alive[0]);
        if (u) focusOnTile(u.x, u.y);
      }
      lastGroupTapRef.current = { slot, time: now };
      sfx.select();
      syncHud();
    };

    let autoSaveTick = 0;
    const autoSaveCheck = (dt: number) => {
      if (engineRef.current.phase !== 'playing' || engineRef.current.isMultiplayer) return;
      autoSaveTick += dt;
      if (autoSaveTick >= 45) {
        autoSaveTick = 0;
        saveCurrentGame(true);
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) return;
      const lower = e.key.toLowerCase();
      keysRef.current.add(lower);
      const eng = engineRef.current;
      if (e.key === 'Escape') {
        eng.placingBuilding = null;
        eng.placingWallAttachment = null;
        eng.commandMode = 'none';
        wallDragStartRef.current = null;
        wallDragTilesRef.current = null;
        lineDragRef.current = null;
        dragFormationTileRef.current = null;
        syncHud();
      } else if (e.key === ' ' && eng.phase === 'playing') {
        e.preventDefault();
        const home = eng.getFactionStart(eng.localFaction || eng.localTeam);
        focusOnTile(home.x, home.y);
      } else if (lower === 'h' && eng.phase === 'playing' && eng.lastAlertPos) {
        focusOnTile(eng.lastAlertPos.x, eng.lastAlertPos.y);
        sfx.click();
      } else if (lower === 'x' && eng.phase === 'playing' && eng.selectedUnitIds.size > 0) {
        const hasCombat = Array.from(eng.selectedUnitIds).some((id) => {
          const u = eng.getUnit(id);
          return u && u.type !== 'worker';
        });
        if (hasCombat) {
          eng.placingBuilding = null;
          eng.placingWallAttachment = null;
          eng.commandMode = eng.commandMode === 'attack_move' ? 'none' : 'attack_move';
          sfx.click();
          syncHud();
        }
      } else if (lower === 'g' && eng.phase === 'playing') {
        const ids = eng.getArmyUnitIds();
        if (ids.length > 0) {
          eng.selectedBuildingId = null;
          eng.selectedUnitIds.clear();
          for (const id of ids) eng.selectedUnitIds.add(id);
          const first = eng.getUnit(ids[0]);
          if (first) focusOnTile(first.x, first.y);
          sfx.click();
          syncHud();
        }
      } else if (e.key === '.' && eng.phase === 'playing') {
        const idle = eng.getIdleWorkers();
        if (idle.length > 0) {
          const w = idle[idleCycleRef.current % idle.length];
          idleCycleRef.current += 1;
          eng.selectedBuildingId = null;
          eng.selectedUnitIds.clear();
          eng.selectedUnitIds.add(w.id);
          focusOnTile(w.x, w.y);
          sfx.click();
          syncHud();
        }
      } else if (e.key === 'Tab' && eng.phase === 'playing') {
        const list = eng.getProductionBuildings();
        if (list.length > 0) {
          e.preventDefault();
          const b = list[prodCycleRef.current % list.length];
          prodCycleRef.current += 1;
          eng.selectedUnitIds.clear();
          eng.selectedBuildingId = b.id;
          focusOnTile(b.tileX + b.size * 0.5, b.tileY + b.size * 0.5);
          sfx.click();
          syncHud();
        }
      } else if (lower === 'b' && eng.phase === 'playing') {
        const myFaction = eng.localFaction || eng.localTeam;
        const hasWorker = Array.from(eng.selectedUnitIds).some((id) => {
          const u = eng.getUnit(id);
          return u && eng.getEntityFaction(u) === myFaction && u.type === 'worker';
        });
        if (hasWorker) {
          setBuildDrawerSignal((n) => n + 1);
          sfx.click();
        }
      } else if (eng.phase === 'playing' && ['1', '2', '3', '4', '5'].includes(e.key)) {
        const slot = Number(e.key);
        if (e.ctrlKey || e.metaKey) {
          e.preventDefault();
          handleControlGroup(slot, true);
        } else {
          handleControlGroup(slot, false);
        }
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.key.toLowerCase());
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const eng = engineRef.current;
      const cam = camRef.current;
      const w = window.innerWidth;
      const h = window.innerHeight;

      // Gentle camera pan on title screen
      if (eng.phase === 'title') {
        const midX = (eng.playerStart.x + eng.enemyStart.x) * 0.5 + Math.sin(now * 0.00018) * 10;
        const midY = (eng.playerStart.y + eng.enemyStart.y) * 0.5 + Math.cos(now * 0.00015) * 6;
        const mp = tileToWorld(midX, midY, 1);
        cam.x = mp.x;
        cam.y = mp.y;
        cam.zoom = w < 640 ? 0.72 : 0.92;
      } else if (eng.phase === 'playing') {
        // Keyboard panning
        const panSpeed = (460 / cam.zoom) * dt;
        const k = keysRef.current;
        if (k.has('w') || k.has('arrowup')) cam.y -= panSpeed;
        if (k.has('s') || k.has('arrowdown')) cam.y += panSpeed;
        if (k.has('a') || k.has('arrowleft')) cam.x -= panSpeed;
        if (k.has('d') || k.has('arrowright')) cam.x += panSpeed;
      }

      // Clamp camera to world bounds
      cam.x = Math.max(-eng.mapSize * 27, Math.min(eng.mapSize * 27, cam.x));
      cam.y = Math.max(0, Math.min(eng.mapSize * TILE_H, cam.y));
      cam.zoom = Math.max(0.45, Math.min(1.85, cam.zoom));

      eng.update(dt * gameSpeedRef.current);
      autoSaveCheck(dt);

      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (ctx) {
        renderGame(
          ctx,
          eng,
          cam,
          w,
          h,
          hoverTileRef.current,
          dragBoxRef.current,
          wallDragTilesRef.current,
          dragFormationTileRef.current
        );
      }

      const mini = minimapRef.current;
      const mctx = mini?.getContext('2d');
      if (mini && mctx && eng.phase === 'playing') {
        renderMinimap(mctx, eng, cam, w, h, mini.width);
      }

      hudTick += dt;
      if (hudTick >= 0.14) {
        hudTick = 0;
        syncHud();
      }

      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [focusOnTile, syncHud]);

  // === INPUT HELPERS ===
  const getVisibleUnitsOfType = (unit: Unit): number[] => {
    const eng = engineRef.current;
    const cam = camRef.current;
    const w = window.innerWidth;
    const h = window.innerHeight;
    const out: number[] = [];
    const myFaction = eng.localFaction || eng.localTeam;
    for (const u of eng.units) {
      if (eng.getEntityFaction(u) !== myFaction || u.garrisonedInId) continue;
      if (unit.generalId ? u.generalId !== unit.generalId : u.type !== unit.type || Boolean(u.generalId)) {
        continue;
      }
      const p = tileToWorld(u.x - 0.5, u.y - 0.5, eng.tiles[Math.floor(u.y)]?.[Math.floor(u.x)]?.elevation ?? 1);
      const sx = (p.x - cam.x) * cam.zoom + w * 0.5;
      const sy = (p.y - cam.y) * cam.zoom + h * 0.5;
      if (sx >= -30 && sx <= w + 30 && sy >= -30 && sy <= h + 30) {
        out.push(u.id);
      }
    }
    return out;
  };

  const findUnitAtScreen = (sx: number, sy: number): Unit | undefined => {
    const eng = engineRef.current;
    const cam = camRef.current;
    const w = window.innerWidth;
    const h = window.innerHeight;
    let best: Unit | undefined;
    let bestD = 26;
    for (const u of eng.units) {
      if (u.garrisonedInId) continue;
      if (u.team !== eng.localTeam && eng.getFog(u.x, u.y) < 2) continue;
      const elev = eng.tiles[Math.floor(u.y)]?.[Math.floor(u.x)]?.elevation ?? 1;
      const p = tileToWorld(u.x - 0.5, u.y - 0.5, elev);
      const ux = (p.x - cam.x) * cam.zoom + w * 0.5;
      const uy = (p.y + TILE_H * 0.25 - cam.y) * cam.zoom + h * 0.5;
      const d = Math.hypot(ux - sx, uy - sy);
      if (d < bestD) {
        bestD = d;
        best = u;
      }
    }
    return best;
  };

  const findResourceAtTile = (tx: number, ty: number) => {
    return engineRef.current.resources.find(
      (r) => Math.hypot(r.tileX + 0.5 - tx, r.tileY + 0.5 - ty) < 1.0
    );
  };

  const dispatchAction = {
    move: (unitIds: number[], x: number, y: number, mode: 'move' | 'attack' | 'patrol' | 'defend' = 'move', queue = false) => {
      const eng = engineRef.current;
      if (eng.isMultiplayer) {
        lanClientRef.current.sendCmd({ type: 'move', unitIds, x, y, mode, queue, formation: eng.currentFormation });
        sfx.command();
      } else {
        eng.issueMoveCommand(unitIds, x, y, mode, queue);
      }
    },
    attackMove: (unitIds: number[], x: number, y: number) => {
      const eng = engineRef.current;
      if (eng.isMultiplayer) {
        lanClientRef.current.sendCmd({ type: 'attack_move', unitIds, x, y, formation: eng.currentFormation });
        sfx.command();
      } else {
        eng.issueAttackMove(unitIds, x, y);
      }
    },
    dragShape: (unitIds: number[], shape: DragShape, x0: number, y0: number, x1: number, y1: number) => {
      const eng = engineRef.current;
      if (eng.isMultiplayer) {
        lanClientRef.current.sendCmd({ type: 'drag_shape', unitIds, shape, x0, y0, x1, y1 });
        sfx.command();
      } else {
        eng.issueDragShapeMove(unitIds, shape, x0, y0, x1, y1);
      }
    },
    attackTarget: (unitIds: number[], kind: 'unit' | 'building', targetId: number, queue = false) => {
      const eng = engineRef.current;
      if (eng.isMultiplayer) {
        lanClientRef.current.sendCmd({ type: 'attack_target', unitIds, kind, targetId, queue });
        sfx.command();
      } else {
        eng.issueAttackTarget(unitIds, kind, targetId, queue);
      }
    },
    attackGround: (unitIds: number[], x: number, y: number) => {
      const eng = engineRef.current;
      if (eng.isMultiplayer) {
        lanClientRef.current.sendCmd({ type: 'attack_ground', unitIds, x, y });
        sfx.command();
      } else {
        eng.issueAttackGround(unitIds, x, y);
      }
    },
    convert: (unitIds: number[], targetUnitId: number) => {
      const eng = engineRef.current;
      if (eng.isMultiplayer) {
        lanClientRef.current.sendCmd({ type: 'convert', unitIds, targetUnitId });
        sfx.command();
      } else {
        eng.issueConvertTarget(unitIds, targetUnitId, eng.localTeam);
      }
    },
    gatherResource: (unitIds: number[], nodeId: number, queue = false) => {
      const eng = engineRef.current;
      if (eng.isMultiplayer) {
        lanClientRef.current.sendCmd({ type: 'gather_resource', unitIds, nodeId, queue });
        sfx.command();
      } else {
        eng.issueGatherResource(unitIds, nodeId, queue);
      }
    },
    gatherSheep: (unitIds: number[], sheepId: number) => {
      const eng = engineRef.current;
      if (eng.isMultiplayer) {
        lanClientRef.current.sendCmd({ type: 'gather_sheep', unitIds, sheepId });
        sfx.command();
      } else {
        eng.issueGatherSheep(unitIds, sheepId);
      }
    },
    buildRepair: (unitIds: number[], buildingId: number, queue = false) => {
      const eng = engineRef.current;
      if (eng.isMultiplayer) {
        lanClientRef.current.sendCmd({ type: 'build_repair', unitIds, buildingId, queue });
        sfx.command();
      } else {
        eng.issueBuildRepair(unitIds, buildingId, queue);
      }
    },
    clearWaypoints: (unitIds: number[]) => {
      const eng = engineRef.current;
      if (unitIds.length === 0) return;
      if (eng.isMultiplayer) {
        lanClientRef.current.sendCmd({ type: 'clear_waypoints', unitIds });
        sfx.click();
      } else {
        eng.clearUnitWaypoints(unitIds);
      }
    },
    setAutoRecruit: (buildingId: number, unitType: UnitType | null) => {
      const eng = engineRef.current;
      if (eng.isMultiplayer) {
        lanClientRef.current.sendCmd({ type: 'set_auto_recruit', buildingId, unitType });
        sfx.click();
      } else {
        eng.setBuildingAutoRecruit(eng.localFaction || eng.localTeam, buildingId, unitType);
      }
    },
    hold: (unitIds: number[]) => {
      const eng = engineRef.current;
      if (eng.isMultiplayer) {
        lanClientRef.current.sendCmd({ type: 'hold', unitIds });
        sfx.command();
      } else {
        eng.issueHoldCommand(unitIds);
      }
    },
    protect: (unitIds: number[], buildingId: number) => {
      const eng = engineRef.current;
      if (eng.isMultiplayer) {
        lanClientRef.current.sendCmd({ type: 'protect', unitIds, buildingId });
        sfx.command();
      } else {
        eng.issueProtectBuilding(unitIds, buildingId);
      }
    },
    boardSiege: (unitIds: number[], towerId: number) => {
      const eng = engineRef.current;
      if (eng.isMultiplayer) {
        lanClientRef.current.sendCmd({ type: 'board_siege', unitIds, towerId });
        sfx.command();
      } else {
        eng.issueBoardSiegeTower(unitIds, towerId);
      }
    },
    disembarkSiege: (towerId: number) => {
      const eng = engineRef.current;
      if (eng.isMultiplayer) {
        lanClientRef.current.sendCmd({ type: 'disembark_siege', towerId });
        sfx.horn();
      } else {
        eng.disembarkSiegeTower(towerId, eng.localTeam);
      }
    },
    garrison: (unitIds: number[], buildingId: number) => {
      const eng = engineRef.current;
      if (eng.isMultiplayer) {
        lanClientRef.current.sendCmd({ type: 'garrison', unitIds, buildingId });
        sfx.select();
      } else {
        eng.garrisonUnitsInBuilding(unitIds, buildingId);
      }
    },
    ungarrison: (buildingId: number) => {
      const eng = engineRef.current;
      if (eng.isMultiplayer) {
        lanClientRef.current.sendCmd({ type: 'ungarrison', buildingId });
        sfx.command();
      } else {
        eng.ungarrisonAll(buildingId);
      }
    },
    demolishBuilding: (buildingId: number) => {
      const eng = engineRef.current;
      if (eng.isMultiplayer) {
        lanClientRef.current.sendCmd({ type: 'demolish_building', buildingId });
        eng.selectedBuildingId = null;
        sfx.command();
      } else {
        eng.demolishBuilding(buildingId, eng.localFaction || eng.localTeam);
      }
    },
    pincerAttack: (unitIds: number[], x: number, y: number) => {
      const eng = engineRef.current;
      if (eng.isMultiplayer) {
        lanClientRef.current.sendCmd({ type: 'pincer_attack', unitIds, x, y });
        sfx.horn();
      } else {
        eng.issuePincerAttack(unitIds, x, y, eng.localFaction || eng.localTeam);
      }
    },
    escortUnit: (unitIds: number[], targetUnitId: number) => {
      const eng = engineRef.current;
      if (eng.isMultiplayer) {
        lanClientRef.current.sendCmd({ type: 'escort_unit', unitIds, targetUnitId });
        sfx.command();
      } else {
        eng.issueEscortUnit(unitIds, targetUnitId, eng.localFaction || eng.localTeam);
      }
    },
    startBuild: (buildingType: BuildingType, tileX: number, tileY: number, queue = false): boolean => {
      const eng = engineRef.current;
      const myFaction = eng.localFaction || eng.localTeam;
      if (eng.isMultiplayer) {
        if (!eng.canPlaceBuilding(myFaction, buildingType, tileX, tileY)) {
          eng.alert('لا يمكن البناء في هذا الموقع', 'Cannot build here');
          return false;
        }
        lanClientRef.current.sendCmd({
          type: 'start_build',
          buildingType,
          tileX,
          tileY,
          workerIds: Array.from(eng.selectedUnitIds),
          queue,
        });
        sfx.build();
        return true;
      }
      return eng.startBuild(myFaction, buildingType, tileX, tileY, undefined, queue);
    },
    wallLine: (coords: { x: number; y: number }[]) => {
      const eng = engineRef.current;
      if (eng.isMultiplayer) {
        lanClientRef.current.sendCmd({
          type: 'wall_line',
          coords,
          workerIds: Array.from(eng.selectedUnitIds),
        });
        sfx.build();
      } else {
        eng.startBuildWallLine(coords, eng.localFaction || eng.localTeam);
      }
    },
    attachWall: (wallId: number, attachment: WallAttachmentType) => {
      const eng = engineRef.current;
      if (eng.isMultiplayer) {
        lanClientRef.current.sendCmd({ type: 'attach_wall', wallId, attachment });
        sfx.build();
      } else {
        eng.attachToWall(eng.localFaction || eng.localTeam, wallId, attachment);
      }
    },
    setRally: (buildingId: number, x: number, y: number, resource?: 'food' | 'wood' | 'stone' | 'gold') => {
      const eng = engineRef.current;
      if (eng.isMultiplayer) {
        lanClientRef.current.sendCmd({ type: 'set_rally', buildingId, x, y, resource });
        sfx.command();
      } else {
        eng.setBuildingRally(buildingId, x, y, resource, eng.localFaction || eng.localTeam);
      }
    },
  };

  const handleRightClickCommand = (sx: number, sy: number, queue = false) => {
    const eng = engineRef.current;
    const myTeam = eng.localTeam;
    const myFaction = eng.localFaction || myTeam;
    if (eng.placingBuilding || eng.placingWallAttachment) {
      eng.placingBuilding = null;
      eng.placingWallAttachment = null;
      wallDragStartRef.current = null;
      wallDragTilesRef.current = null;
      syncHud();
      return;
    }
    const tile = screenToTile(sx, sy, window.innerWidth, window.innerHeight, camRef.current);
    if (eng.selectedUnitIds.size === 0 && eng.selectedBuildingId !== null) {
      const sb = eng.buildings.find((b) => b.id === eng.selectedBuildingId && eng.getEntityFaction(b) === myFaction && b.built);
      if (sb) {
        const hitRes = findResourceAtTile(tile.x, tile.y);
        dispatchAction.setRally(sb.id, tile.x, tile.y, sb.type === 'town_center' && hitRes ? hitRes.resource : undefined);
        syncHud();
      }
      return;
    }
    if (eng.selectedUnitIds.size === 0) return;
    const ids = Array.from(eng.selectedUnitIds);

    const hitUnit = findUnitAtScreen(sx, sy);
    if (hitUnit) {
      if (hitUnit.team !== myTeam) {
        const hasCombat = ids.some((id) => {
          const u = eng.getUnit(id);
          return u && u.type !== 'worker';
        });
        if (hasCombat) {
          dispatchAction.attackTarget(ids, 'unit', hitUnit.id, queue);
        } else {
          eng.alert('العمال غير قتاليين ومهمتهم جمع الموارد فقط', 'Workers are non-combat and only gather resources');
        }
        syncHud();
        return;
      } else if (hitUnit.type === 'siege_tower' && hitUnit.team === myTeam) {
        dispatchAction.boardSiege(ids, hitUnit.id);
        syncHud();
        return;
      }
    }

    const hitBuilding = eng.getBuildingAtTile(tile.x, tile.y);
    if (hitBuilding) {
      if (hitBuilding.team !== myTeam) {
        const hasCombat = ids.some((id) => {
          const u = eng.getUnit(id);
          return u && u.type !== 'worker';
        });
        if (hasCombat) {
          dispatchAction.attackTarget(ids, 'building', hitBuilding.id, queue);
        } else {
          eng.alert('العمال غير قتاليين ومهمتهم جمع الموارد فقط', 'Workers are non-combat and only gather resources');
        }
        syncHud();
        return;
      } else if (!hitBuilding.built || hitBuilding.hp < hitBuilding.maxHp) {
        dispatchAction.buildRepair(ids, hitBuilding.id, queue);
        syncHud();
        return;
      }
    }

    const hitRes = findResourceAtTile(tile.x, tile.y);
    if (hitRes && ids.some((id) => eng.getUnit(id)?.type === 'worker')) {
      dispatchAction.gatherResource(ids, hitRes.id, queue);
      syncHud();
      return;
    }

    dispatchAction.move(ids, tile.x, tile.y, 'move', queue);
    syncHud();
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    sfx.unlock();
    if (fsPromptNeeded) {
      void requestFullscreenSafe(true);
    }
    const eng = engineRef.current;
    if (eng.phase !== 'playing') return;

    activeTouchesRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (activeTouchesRef.current.size === 2) {
      const pts = Array.from(activeTouchesRef.current.values());
      pinchDistRef.current = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      dragBoxRef.current = null;
      lineDragRef.current = null;
      dragFormationTileRef.current = null;
      return;
    }

    if (e.button === 2) {
      if (eng.selectedUnitIds.size > 0 && !eng.placingBuilding && !eng.placingWallAttachment) {
        lineDragRef.current = {
          x0: e.clientX,
          y0: e.clientY,
          x1: e.clientX,
          y1: e.clientY,
          button: 2,
          moved: false,
          id: e.pointerId,
        };
      } else {
        handleRightClickCommand(e.clientX, e.clientY, e.shiftKey || queueModeRef.current);
      }
      return;
    }

    if (e.button === 0 && eng.commandMode === 'drag_line' && eng.selectedUnitIds.size > 0) {
      lineDragRef.current = {
        x0: e.clientX,
        y0: e.clientY,
        x1: e.clientX,
        y1: e.clientY,
        button: 0,
        moved: false,
        id: e.pointerId,
      };
      return;
    }

    pointerDownRef.current = { x: e.clientX, y: e.clientY, button: e.button, moved: false, id: e.pointerId };
    if (eng.placingBuilding === 'wall' && e.button === 0) {
      const startTile = screenToTile(e.clientX, e.clientY, window.innerWidth, window.innerHeight, camRef.current);
      wallDragStartRef.current = { x: Math.floor(startTile.x), y: Math.floor(startTile.y) };
      wallDragTilesRef.current = [{ x: Math.floor(startTile.x), y: Math.floor(startTile.y) }];
      return;
    }
    if (eng.dragSelectMode && e.button === 0 && !eng.placingBuilding && !eng.placingWallAttachment && eng.commandMode === 'none') {
      dragBoxRef.current = { x0: e.clientX, y0: e.clientY, x1: e.clientX, y1: e.clientY };
    }
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    hoverTileRef.current = screenToTile(e.clientX, e.clientY, window.innerWidth, window.innerHeight, camRef.current);

    if (activeTouchesRef.current.has(e.pointerId)) {
      activeTouchesRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }

    // Two-finger pinch zoom centered around pinch midpoint
    if (activeTouchesRef.current.size === 2 && pinchDistRef.current) {
      const pts = Array.from(activeTouchesRef.current.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const midX = (pts[0].x + pts[1].x) * 0.5;
      const midY = (pts[0].y + pts[1].y) * 0.5;
      const prevZoom = camRef.current.zoom;
      const factor = dist / pinchDistRef.current;
      const nextZoom = Math.max(0.45, Math.min(1.85, prevZoom * factor));
      // Keep world point under pinch midpoint anchored smoothly
      const w = window.innerWidth;
      const h = window.innerHeight;
      const worldMidX = (midX - w * 0.5) / prevZoom + camRef.current.x;
      const worldMidY = (midY - h * 0.5) / prevZoom + camRef.current.y;
      camRef.current.zoom = nextZoom;
      camRef.current.x = worldMidX - (midX - w * 0.5) / nextZoom;
      camRef.current.y = worldMidY - (midY - h * 0.5) / nextZoom;
      if (pinchMidRef.current) {
        camRef.current.x -= (midX - pinchMidRef.current.x) / nextZoom;
        camRef.current.y -= (midY - pinchMidRef.current.y) / nextZoom;
      }
      pinchDistRef.current = dist;
      pinchMidRef.current = { x: midX, y: midY };
      return;
    }

    if (lineDragRef.current && lineDragRef.current.id === e.pointerId) {
      const ld = lineDragRef.current;
      ld.x1 = e.clientX;
      ld.y1 = e.clientY;
      if (Math.hypot(ld.x1 - ld.x0, ld.y1 - ld.y0) > 14) {
        ld.moved = true;
        const eng = engineRef.current;
        const t0 = screenToTile(ld.x0, ld.y0, window.innerWidth, window.innerHeight, camRef.current);
        const t1 = screenToTile(ld.x1, ld.y1, window.innerWidth, window.innerHeight, camRef.current);
        const combatCount = Array.from(eng.selectedUnitIds).filter((id) => {
          const u = eng.getUnit(id);
          return u && u.type !== 'worker';
        }).length;
        dragFormationTileRef.current = {
          x0: t0.x,
          y0: t0.y,
          x1: t1.x,
          y1: t1.y,
          count: Math.max(1, combatCount || eng.selectedUnitIds.size),
          shape: eng.dragShape,
        };
      }
      return;
    }

    const pd = pointerDownRef.current;
    if (!pd || pd.id !== e.pointerId) return;

    const dx = e.clientX - pd.x;
    const dy = e.clientY - pd.y;
    if (Math.hypot(dx, dy) > 6) pd.moved = true;

    const eng = engineRef.current;
    if (wallDragStartRef.current && eng.placingBuilding === 'wall') {
      const curTile = hoverTileRef.current;
      if (curTile) {
        wallDragTilesRef.current = eng.computeWallLine(
          wallDragStartRef.current.x,
          wallDragStartRef.current.y,
          curTile.x,
          curTile.y
        );
      }
      return;
    }
    if (dragBoxRef.current) {
      dragBoxRef.current.x1 = e.clientX;
      dragBoxRef.current.y1 = e.clientY;
    } else if (pd.moved && (pd.button === 1 || (!eng.dragSelectMode && !eng.placingBuilding && !eng.placingWallAttachment))) {
      // Pan camera smoothly when drag-select is OFF (perfect for mobile!)
      camRef.current.x -= dx / camRef.current.zoom;
      camRef.current.y -= dy / camRef.current.zoom;
      pd.x = e.clientX;
      pd.y = e.clientY;
    }
  };

  const handleCanvasPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    activeTouchesRef.current.delete(e.pointerId);
    if (activeTouchesRef.current.size < 2) {
      pinchDistRef.current = null;
      pinchMidRef.current = null;
    }

    const eng = engineRef.current;

    if (lineDragRef.current && lineDragRef.current.id === e.pointerId) {
      const ld = lineDragRef.current;
      lineDragRef.current = null;
      dragFormationTileRef.current = null;
      if (ld.moved && eng.phase === 'playing' && eng.selectedUnitIds.size > 0) {
        const t0 = screenToTile(ld.x0, ld.y0, window.innerWidth, window.innerHeight, camRef.current);
        const t1 = screenToTile(ld.x1, ld.y1, window.innerWidth, window.innerHeight, camRef.current);
        dispatchAction.dragShape(Array.from(eng.selectedUnitIds), eng.dragShape, t0.x, t0.y, t1.x, t1.y);
        if (eng.commandMode === 'drag_line') eng.commandMode = 'none';
        syncHud();
      } else if (ld.button === 2) {
        handleRightClickCommand(e.clientX, e.clientY, e.shiftKey || queueModeRef.current);
      } else if (eng.phase === 'playing' && eng.selectedUnitIds.size > 0) {
        const tile = screenToTile(e.clientX, e.clientY, window.innerWidth, window.innerHeight, camRef.current);
        dispatchAction.move(Array.from(eng.selectedUnitIds), tile.x, tile.y, 'move', e.shiftKey || queueModeRef.current);
        eng.commandMode = 'none';
        syncHud();
      }
      return;
    }

    const pd = pointerDownRef.current;
    pointerDownRef.current = null;

    // Complete wall drag-build line
    if (wallDragStartRef.current && wallDragTilesRef.current && eng.placingBuilding === 'wall') {
      const line = wallDragTilesRef.current;
      wallDragStartRef.current = null;
      wallDragTilesRef.current = null;
      dispatchAction.wallLine(line);
      syncHud();
      return;
    }

    // Complete drag-box selection
    if (dragBoxRef.current) {
      const box = dragBoxRef.current;
      dragBoxRef.current = null;
      const minX = Math.min(box.x0, box.x1);
      const maxX = Math.max(box.x0, box.x1);
      const minY = Math.min(box.y0, box.y1);
      const maxY = Math.max(box.y0, box.y1);
      if (maxX - minX > 12 || maxY - minY > 12) {
        const w = window.innerWidth;
        const h = window.innerHeight;
        const cam = camRef.current;
        eng.selectedBuildingId = null;
        eng.selectedUnitIds.clear();
        const pad = 12;
        const boxFaction = eng.localFaction || eng.localTeam;
        for (const u of eng.units) {
          if (eng.getEntityFaction(u) !== boxFaction || u.garrisonedInId) continue;
          const elev = eng.tiles[Math.floor(u.y)]?.[Math.floor(u.x)]?.elevation ?? 1;
          const p = tileToWorld(u.x - 0.5, u.y - 0.5, elev);
          const sx = (p.x - cam.x) * cam.zoom + w * 0.5;
          const sy = (p.y + TILE_H * 0.25 - cam.y) * cam.zoom + h * 0.5;
          if (sx >= minX - pad && sx <= maxX + pad && sy >= minY - pad && sy <= maxY + pad) {
            eng.selectedUnitIds.add(u.id);
          }
        }
        syncHud();
        return;
      }
    }

    if (!pd || pd.moved || pd.button !== 0 || eng.phase !== 'playing') return;

    const myTeam = eng.localTeam;
    const myFaction = eng.localFaction || myTeam;
    const tile = screenToTile(e.clientX, e.clientY, window.innerWidth, window.innerHeight, camRef.current);

    // 1. Building placement
    if (eng.placingBuilding) {
      const placed = dispatchAction.startBuild(eng.placingBuilding, tile.x, tile.y, e.shiftKey || queueModeRef.current);
      // Keep wall mode active so players can easily lay continuous connected walls!
      if (placed && eng.placingBuilding !== 'wall' && !(e.shiftKey || queueModeRef.current)) {
        eng.placingBuilding = null;
      }
      syncHud();
      return;
    }

    // 2. Wall Attachment placement directly ON a wall segment
    if (eng.placingWallAttachment) {
      const wall = eng.getBuildingAtTile(tile.x, tile.y);
      if (wall && wall.type === 'wall' && eng.getEntityFaction(wall) === myFaction) {
        dispatchAction.attachWall(wall.id, eng.placingWallAttachment);
        eng.selectedBuildingId = wall.id;
        eng.selectedUnitIds.clear();
        eng.placingWallAttachment = null;
      } else {
        eng.alert('اختر قطعة سور حجرية لتركيب الملحق عليها', 'Click directly on a stone wall segment');
      }
      syncHud();
      return;
    }

    // 2b. Set building rally point (with smart TC resource auto-gather)
    if (eng.commandMode === 'set_rally' && eng.selectedBuildingId !== null) {
      const sb = eng.buildings.find((b) => b.id === eng.selectedBuildingId);
      const hitRes = sb?.type === 'town_center' ? findResourceAtTile(tile.x, tile.y) : undefined;
      dispatchAction.setRally(eng.selectedBuildingId, tile.x, tile.y, hitRes?.resource);
      eng.commandMode = 'none';
      syncHud();
      return;
    }

    // 2c. Ally Ping command (works with or without unit selection)
    if (eng.commandMode === 'ally_ping') {
      if (eng.isMultiplayer) {
        lanClientRef.current.sendCmd({ type: 'ally_ping', x: tile.x, y: tile.y });
        sfx.horn();
      } else {
        eng.pingAlly(tile.x, tile.y);
      }
      eng.commandMode = 'none';
      syncHud();
      return;
    }

    // 3. Explicit army command mode (mobile-friendly!)
    if (eng.commandMode !== 'none' && eng.selectedUnitIds.size > 0) {
      const ids = Array.from(eng.selectedUnitIds);
      const mode = eng.commandMode;
      const hasCombat = ids.some((id) => {
        const u = eng.getUnit(id);
        return u && u.type !== 'worker';
      });
      const isQueue = e.shiftKey || queueModeRef.current;
      if (mode === 'move') {
        dispatchAction.move(ids, tile.x, tile.y, 'move', isQueue);
      } else if (mode === 'garrison') {
        const b = eng.getBuildingAtTile(tile.x, tile.y);
        if (b && b.team === myTeam) {
          dispatchAction.garrison(ids, b.id);
        } else {
          eng.alert('اختر مبنى دفاعياً أو مركز المدينة للتحصّن', 'Tap a friendly Tower, Keep, or Town Center');
        }
      } else if (mode === 'attack_ground') {
        dispatchAction.attackGround(ids, tile.x, tile.y);
      } else if (mode === 'convert') {
        const u = findUnitAtScreen(e.clientX, e.clientY);
        if (u && u.team !== myTeam) dispatchAction.convert(ids, u.id);
        else eng.alert('اضغط على جندي معادٍ لتحويله', 'Tap an enemy unit to convert');
      } else if (
        !hasCombat &&
        (mode === 'defend' ||
          mode === 'patrol' ||
          mode === 'protect' ||
          mode === 'attack' ||
          mode === 'attack_move' ||
          mode === 'board_siege' ||
          mode === 'pincer' ||
          mode === 'escort')
      ) {
        eng.alert('العمال غير قتاليين ومهمتهم جمع الموارد فقط', 'Workers are non-combat and only gather resources');
      } else if (mode === 'pincer') {
        dispatchAction.pincerAttack(ids, tile.x, tile.y);
      } else if (mode === 'escort') {
        const u = findUnitAtScreen(e.clientX, e.clientY);
        if (u && u.team === myTeam) {
          dispatchAction.escortUnit(ids, u.id);
        } else {
          eng.alert('اضغط على وحدة صديقة لمرافقتها وحمايتها', 'Tap a friendly unit to escort');
        }
      } else if (mode === 'defend') {
        dispatchAction.move(ids, tile.x, tile.y, 'defend', isQueue);
      } else if (mode === 'patrol') {
        dispatchAction.move(ids, tile.x, tile.y, 'patrol');
      } else if (mode === 'protect') {
        const b = eng.getBuildingAtTile(tile.x, tile.y);
        if (b && b.team === myTeam) {
          dispatchAction.protect(ids, b.id);
        } else {
          eng.alert('اختر مبنى تابعاً لك لحمايته', 'Select one of your buildings to protect');
        }
      } else if (mode === 'attack_move') {
        dispatchAction.attackMove(ids, tile.x, tile.y);
      } else if (mode === 'attack') {
        const u = findUnitAtScreen(e.clientX, e.clientY);
        const b = eng.getBuildingAtTile(tile.x, tile.y);
        if (u && u.team !== myTeam) dispatchAction.attackTarget(ids, 'unit', u.id, isQueue);
        else if (b && b.team !== myTeam) dispatchAction.attackTarget(ids, 'building', b.id, isQueue);
        else dispatchAction.move(ids, tile.x, tile.y, 'attack', isQueue);
      } else if (mode === 'board_siege') {
        const u = findUnitAtScreen(e.clientX, e.clientY);
        if (u && u.team === myTeam && u.type === 'siege_tower') {
          dispatchAction.boardSiege(ids, u.id);
        } else {
          eng.alert('اضغط على برج حصار صديق', 'Tap a friendly Siege Tower');
        }
      }
      eng.commandMode = 'none';
      syncHud();
      return;
    }

    // 4. Unit Selection + Double-click same-type / Double-click additive selection!
    const hitUnit = findUnitAtScreen(e.clientX, e.clientY);
    if (hitUnit) {
      if (eng.getEntityFaction(hitUnit) === myFaction) {
        const now = performance.now();
        const unitKey = hitUnit.generalId ? `g:${hitUnit.generalId}` : hitUnit.type;
        const prev = lastTapRef.current;
        const isDouble = prev && now - prev.time < 360 && prev.unitKey === unitKey;

        if (isDouble) {
          const visibleIds = getVisibleUnitsOfType(hitUnit);
          if (hitUnit.type === 'worker') {
            eng.selectedUnitIds.clear();
          } else {
            for (const sid of Array.from(eng.selectedUnitIds)) {
              const su = eng.getUnit(sid);
              if (!su || su.type === 'worker') eng.selectedUnitIds.delete(sid);
            }
            let hasDifferentCombatType = false;
            for (const sid of eng.selectedUnitIds) {
              const su = eng.getUnit(sid);
              if (su) {
                const sk = su.generalId ? `g:${su.generalId}` : su.type;
                if (sk !== unitKey) {
                  hasDifferentCombatType = true;
                  break;
                }
              }
            }
            if (!hasDifferentCombatType) {
              eng.selectedUnitIds.clear();
            }
          }
          eng.selectedBuildingId = null;
          for (const vid of visibleIds) eng.selectedUnitIds.add(vid);
          lastTapRef.current = null;
          sfx.click();
        } else {
          eng.selectedBuildingId = null;
          eng.selectedUnitIds.clear();
          eng.selectedUnitIds.add(hitUnit.id);
          lastTapRef.current = { time: now, unitId: hitUnit.id, unitKey };
          sfx.click();
        }
        syncHud();
        return;
      } else if (eng.selectedUnitIds.size > 0) {
        const ids = Array.from(eng.selectedUnitIds);
        const hasCombat = ids.some((id) => {
          const u = eng.getUnit(id);
          return u && u.type !== 'worker';
        });
        if (hasCombat) {
          dispatchAction.attackTarget(ids, 'unit', hitUnit.id, e.shiftKey || queueModeRef.current);
        } else {
          eng.alert('العمال غير قتاليين ومهمتهم جمع الموارد فقط', 'Workers are non-combat and only gather resources');
        }
        syncHud();
        return;
      }
    }

    // 5. Building Selection (or attack enemy building if combat units selected)
    const hitBuilding = eng.getBuildingAtTile(tile.x, tile.y);
    if (hitBuilding) {
      if (hitBuilding.team !== myTeam && eng.selectedUnitIds.size > 0) {
        const ids = Array.from(eng.selectedUnitIds);
        const hasCombat = ids.some((id) => {
          const u = eng.getUnit(id);
          return u && u.type !== 'worker';
        });
        if (hasCombat) {
          dispatchAction.attackTarget(ids, 'building', hitBuilding.id, e.shiftKey || queueModeRef.current);
        } else {
          eng.alert('العمال غير قتاليين ومهمتهم جمع الموارد فقط', 'Workers are non-combat and only gather resources');
        }
      } else {
        eng.selectedUnitIds.clear();
        eng.selectedBuildingId = hitBuilding.id;
        sfx.click();
      }
      syncHud();
      return;
    }

    // 6. Quick tap owned Sheep or resource node with workers selected -> gather!
    const hasWorkerSel = eng.selectedUnitIds.size > 0 && Array.from(eng.selectedUnitIds).some((id) => eng.getUnit(id)?.type === 'worker');
    if (hasWorkerSel) {
      const hitSheep = eng.sheep.find((s) => s.food > 0 && Math.hypot(s.x - tile.x, s.y - tile.y) <= 1.25);
      if (hitSheep) {
        dispatchAction.gatherSheep(Array.from(eng.selectedUnitIds), hitSheep.id);
        syncHud();
        return;
      }
      const hitRes = findResourceAtTile(tile.x, tile.y);
      if (hitRes) {
        dispatchAction.gatherResource(Array.from(eng.selectedUnitIds), hitRes.id, e.shiftKey || queueModeRef.current);
        syncHud();
        return;
      }
    }

    // 7. Tap empty ground: move selected units directly (Shift+Click or Queue mode chains waypoints!)
    if (eng.selectedUnitIds.size > 0) {
      dispatchAction.move(Array.from(eng.selectedUnitIds), tile.x, tile.y, 'move', e.shiftKey || queueModeRef.current);
      syncHud();
      return;
    }

    eng.selectedBuildingId = null;
    syncHud();
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    const factor = e.deltaY < 0 ? 1.1 : 0.91;
    camRef.current.zoom = Math.max(0.45, Math.min(1.85, camRef.current.zoom * factor));
  };

  const handleMinimapClick = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const rx = (e.clientX - rect.left) / rect.width;
    const ry = (e.clientY - rect.top) / rect.height;
    focusOnTile(rx * engineRef.current.mapSize, ry * engineRef.current.mapSize);
  };

  const handleSaveGame = () => {
    try {
      localStorage.setItem(SAVE_KEY, engineRef.current.serializeState());
      setHasSave(true);
      engineRef.current.alert('تم حفظ المعركة بنجاح', 'Battle saved');
      sfx.click();
      syncHud();
    } catch {
      engineRef.current.alert('تعذر الحفظ (ذاكرة المتصفح ممتلئة)', 'Save failed (storage full)');
      syncHud();
    }
  };

  const handleLoadGame = () => {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return;
      sfx.unlock();
      if (engineRef.current.loadState(raw)) {
        controlGroupsRef.current = [[], [], [], [], []];
        focusOnTile(engineRef.current.playerStart.x + 2, engineRef.current.playerStart.y - 2);
        sfx.horn();
        syncHud();
      } else {
        setHasSave(false);
      }
    } catch {
      setHasSave(false);
    }
  };

  const handleControlGroupClick = (slot: number, assign: boolean) => {
    const idx = slot - 1;
    const eng = engineRef.current;
    if (idx < 0 || idx > 4) return;
    if (assign) {
      const ids = Array.from(eng.selectedUnitIds);
      controlGroupsRef.current[idx] = ids;
      sfx.select();
      eng.alert(`تم حفظ المجموعة ${slot} (${ids.length})`, `Saved Group ${slot} (${ids.length})`);
      syncHud();
      return;
    }
    const alive = controlGroupsRef.current[idx].filter((id) => Boolean(eng.getUnit(id)));
    controlGroupsRef.current[idx] = alive;
    if (alive.length === 0) return;
    eng.selectedBuildingId = null;
    eng.selectedUnitIds.clear();
    for (const id of alive) eng.selectedUnitIds.add(id);
    const now = performance.now();
    const prev = lastGroupTapRef.current;
    if (prev && prev.slot === slot && now - prev.time < 400) {
      const u = eng.getUnit(alive[0]);
      if (u) focusOnTile(u.x, u.y);
    }
    lastGroupTapRef.current = { slot, time: now };
    sfx.select();
    syncHud();
  };

  const startNewGame = (
    diff: Difficulty = difficulty,
    mode: GameMode = gameMode,
    agg: AIAggression = aiAggression,
    pCiv: CivId = playerCiv,
    eCiv: CivId = enemyCiv,
    chapId: CampaignId = campaignChapter,
    mType: MapType = mapType,
    mFmt: MatchFormat = matchFormat,
    customMapOverride?: CustomMapData | null,
    mSize: MapSize = mapSize,
    rules: MatchRules = matchRules,
    personality: AIPersonality = aiPersonality
  ) => {
    sfx.unlock();
    sfx.horn();
    controlGroupsRef.current = [[], [], [], [], []];
    const resolvedCustom =
      mode === 'campaign'
        ? null
        : customMapOverride !== undefined
        ? customMapOverride
        : selectedCustomMapId
        ? savedCustomMaps.find((m) => m.id === selectedCustomMapId) || null
        : null;
    activeCustomMapRef.current = resolvedCustom;
    engineRef.current.reset(
      diff,
      true,
      mode,
      agg,
      pCiv,
      eCiv,
      mode === 'campaign' ? chapId : null,
      mType,
      mFmt,
      undefined,
      resolvedCustom,
      undefined,
      mSize,
      rules,
      personality
    );
    focusOnTile(engineRef.current.playerStart.x + 2, engineRef.current.playerStart.y - 2);
    camRef.current.zoom = window.innerWidth < 640 ? 0.78 : 0.96;
    syncHud();
  };

  const isAr = lang === 'ar';
  const activeChapterDef = CAMPAIGN_CHAPTERS.find((c) => c.id === campaignChapter) || CAMPAIGN_CHAPTERS[0];

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#141210]" onContextMenu={(e) => e.preventDefault()}>
      <canvas
        ref={canvasRef}
        onPointerDown={handleCanvasPointerDown}
        onPointerMove={handleCanvasPointerMove}
        onPointerUp={handleCanvasPointerUp}
        onPointerCancel={handleCanvasPointerUp}
        onWheel={handleWheel}
        className="block w-full h-full touch-none"
      />

      {/* === TITLE SCREEN OVERLAY === */}
      {hud.phase === 'title' && (
        <div
          dir={isAr ? 'rtl' : 'ltr'}
          className="fixed inset-0 z-20 flex flex-col items-center justify-center bg-gradient-to-t from-black/80 via-black/45 to-black/60 p-3 sm:p-4"
        >
          <div className="w-full max-w-2xl max-h-[92vh] overflow-y-auto hud-scroll rounded-xl bg-[#181410]/92 backdrop-blur-md border border-[#d4a94d]/50 p-5 sm:p-7 text-center shadow-2xl">
            <div className="flex items-center justify-center gap-2 text-[#d4a94d] mb-1.5">
              <Crown className="w-7 h-7" />
            </div>
            <h1 className={`text-3xl sm:text-4xl font-bold text-[#f7f0e3] tracking-wide ${isAr ? 'font-display-ar' : 'font-display-en'}`}>
              {isAr ? 'التاج والحصن' : 'Crown & Bastion'}
            </h1>
            <p className="text-xs sm:text-sm text-[#d6cec0] mt-1.5 leading-relaxed">
              {isAr
                ? '14 حضارة بوحدات خاصة · حملة قصصية من 15 فصلاً · الحضارة الإسلامية والممالك الكبرى'
                : '14 Civilizations · 15-Chapter Story Campaign · Unique Units & Day/Night Weather'}
            </p>

            {/* Game Mode selector */}
            <div className="mt-4 text-[10px] font-semibold text-[#a8a29e] text-start px-0.5">
              {isAr ? 'نمط اللعب' : 'Game Mode'}
            </div>
            <div className="flex items-center justify-center gap-1 mt-1 p-1 bg-black/35 rounded-lg">
              {(['classic', 'survival', 'conquest', 'campaign'] as GameMode[]).map((m) => (
                <button
                  key={m}
                  onClick={() => setGameMode(m)}
                  className={`flex-1 py-1.5 px-2 rounded-md text-[11px] font-semibold transition-colors whitespace-nowrap ${
                    gameMode === m
                      ? 'bg-[#d4a94d] text-[#141210]'
                      : 'text-[#cbd5e1] hover:text-white'
                  }`}
                >
                  {m === 'classic'
                    ? isAr ? 'كلاسيكي' : 'Classic'
                    : m === 'survival'
                    ? isAr ? 'موجات' : 'Survival'
                    : m === 'conquest'
                    ? isAr ? 'سيطرة' : 'Conquest'
                    : isAr ? 'حملة' : 'Campaign'}
                </button>
              ))}
            </div>

            {gameMode === 'campaign' ? (
              /* === 15-CHAPTER STORY CAMPAIGN SELECTOR === */
              <div className="mt-3 text-start">
                <div className="flex items-center justify-between text-[10px] font-semibold text-[#a8a29e] mb-1.5 px-0.5">
                  <span>{isAr ? 'اختر فصل الحملة المتتالية' : 'Select Sequential Campaign Chapter'}</span>
                  <span className="tabular-nums text-[#d4a94d]">
                    {completedChapters.length}/15 {isAr ? 'مكتمل' : 'Done'}
                  </span>
                </div>
                <div className="flex flex-col gap-1.5 max-h-[215px] overflow-y-auto hud-scroll pr-1">
                  {CAMPAIGN_CHAPTERS.map((ch) => {
                    const unlocked = ch.id === 1 || completedChapters.includes((ch.id - 1) as CampaignId);
                    const done = completedChapters.includes(ch.id);
                    const active = campaignChapter === ch.id;
                    const chCiv = CIVILIZATIONS[ch.civId];
                    return (
                      <button
                        key={ch.id}
                        disabled={!unlocked}
                        onClick={() => setCampaignChapter(ch.id)}
                        className={`w-full text-start p-2 rounded-lg border transition-colors ${
                          !unlocked
                            ? 'bg-black/25 border-white/5 opacity-50 cursor-not-allowed'
                            : active
                            ? 'bg-[#2a2219] border-[#d4a94d]'
                            : 'bg-black/35 border-white/10 hover:border-[#d4a94d]/50'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 min-w-0">
                            {done ? (
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                            ) : !unlocked ? (
                              <Lock className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                            ) : (
                              <span
                                className="w-2.5 h-2.5 rounded-full shrink-0"
                                style={{ backgroundColor: chCiv.accent }}
                              />
                            )}
                            <span className="text-xs font-bold text-[#f7f0e3] truncate">{ch.title[lang]}</span>
                          </div>
                          <span className="text-[10px] font-semibold text-[#cbd5e1] whitespace-nowrap shrink-0">
                            {chCiv.name[lang]}
                          </span>
                        </div>
                        <div className="text-[10px] text-[#a8a29e] mt-0.5 truncate">{ch.subtitle[lang]}</div>
                      </button>
                    );
                  })}
                </div>
                <div className="mt-2.5 p-2.5 rounded-lg bg-black/40 border border-[#d4a94d]/30 space-y-1.5">
                  <div className="text-[11px] text-[#f5e7c6] leading-relaxed border-s-2 border-[#d4a94d] ps-2">
                    {activeChapterDef.storyPrologue[lang]}
                  </div>
                  <div className="text-[11px] text-[#cbd5e1] leading-relaxed pt-1 border-t border-white/10">
                    <span className="font-bold text-[#d4a94d] me-1">{isAr ? 'المهمة:' : 'Mission:'}</span>
                    {activeChapterDef.brief[lang]}
                  </div>
                </div>
              </div>
            ) : (
              /* === 14 CIVILIZATIONS + SKIRMISH SETTINGS === */
              <>
                <div className="mt-3 flex items-center justify-between text-[10px] font-semibold text-[#a8a29e] px-0.5">
                  <span>{isAr ? 'اختر حضارتك (14 حضارة)' : 'Choose Your Civilization (14)'}</span>
                  <span className="text-[#d4a94d]">{CIVILIZATIONS[playerCiv].name[lang]}</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 mt-1 text-start max-h-[195px] overflow-y-auto hud-scroll pr-1">
                  {CIV_LIST.map((cid) => {
                    const civ = CIVILIZATIONS[cid];
                    const selected = playerCiv === cid;
                    return (
                      <button
                        key={cid}
                        onClick={() => {
                          setPlayerCiv(cid);
                          if (enemyCiv === cid) {
                            const alt = CIV_LIST.find((x) => x !== cid) || 'byzantine';
                            setEnemyCiv(alt);
                          }
                        }}
                        className={`p-2 rounded-lg border transition-colors ${
                          selected
                            ? 'bg-[#2a2219] border-[#d4a94d]'
                            : 'bg-black/35 border-white/10 hover:border-white/30'
                        }`}
                      >
                        <div className="flex items-center gap-1.5">
                          <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: civ.accent }} />
                          <span className="text-xs font-bold text-[#f7f0e3] truncate">{civ.name[lang]}</span>
                        </div>
                        <div className="mt-1 text-[10px] text-[#fde68a] font-medium truncate">
                          {civ.bonuses[2][lang]}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Selected Civ full details */}
                <div className="mt-2 p-2.5 rounded-lg bg-black/40 border border-[#d4a94d]/30 text-start">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: CIVILIZATIONS[playerCiv].accent }}
                      />
                      <span className="text-xs font-bold text-[#f7f0e3]">
                        {CIVILIZATIONS[playerCiv].name[lang]}
                      </span>
                    </div>
                    <span className="text-[10px] text-[#a8a29e] truncate">
                      {CIVILIZATIONS[playerCiv].tagline[lang]}
                    </span>
                  </div>
                  <div className="mt-1.5 grid grid-cols-1 sm:grid-cols-3 gap-1 text-[10px]">
                    {CIVILIZATIONS[playerCiv].bonuses.map((b, bi) => (
                      <div
                        key={bi}
                        className={`px-2 py-1 rounded bg-white/5 ${
                          bi === 2 ? 'text-[#fde68a] font-semibold' : 'text-[#cbd5e1]'
                        }`}
                      >
                        {b[lang]}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Enemy Civilization selector */}
                <div className="mt-2 flex items-center justify-between gap-2 px-0.5">
                  <label htmlFor="enemy-civ-select" className="text-[11px] font-semibold text-[#a8a29e] whitespace-nowrap">
                    {isAr ? 'حضارة الخصم' : 'Enemy Civilization'}
                  </label>
                  <div className="flex-1 flex items-center gap-2 bg-black/40 border border-white/15 rounded-lg px-2.5 py-1.5">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: CIVILIZATIONS[enemyCiv].accent }}
                    />
                    <select
                      id="enemy-civ-select"
                      value={enemyCiv}
                      onChange={(e) => setEnemyCiv(e.target.value as CivId)}
                      className="w-full bg-transparent text-xs font-semibold text-[#f7f0e3] focus:outline-none cursor-pointer"
                    >
                      {CIV_LIST.map((cid) => (
                        <option key={cid} value={cid} className="bg-[#181410] text-[#f7f0e3]">
                          {CIVILIZATIONS[cid].name[lang]} — {CIVILIZATIONS[cid].bonuses[2][lang]}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Map Size Selector */}
                <div className="mt-2.5 text-start">
                  <div className="flex items-center justify-between gap-2 text-[10px] font-semibold text-[#a8a29e] px-0.5 mb-1">
                    <span>{isAr ? 'حجم الخريطة' : 'Map Size'}</span>
                    <span className="text-[#d4a94d]">
                      {selectedCustomMapId
                        ? isAr ? 'حسب الخريطة المخصصة' : 'From custom map'
                        : MAP_SIZES.find((s) => s.id === mapSize)?.desc[lang]}
                    </span>
                  </div>
                  <div
                    className={`grid grid-cols-3 gap-1 p-1 bg-black/35 rounded-lg ${
                      selectedCustomMapId ? 'opacity-55' : ''
                    }`}
                  >
                    {MAP_SIZES.map((ms) => (
                      <button
                        key={ms.id}
                        type="button"
                        disabled={Boolean(selectedCustomMapId)}
                        onClick={() => {
                          setMapSize(ms.id);
                          sfx.click();
                        }}
                        className={`py-1.5 px-2 rounded-md text-[11px] font-bold transition-colors flex items-center justify-center gap-1.5 ${
                          mapSize === ms.id && !selectedCustomMapId
                            ? 'bg-[#d4a94d] text-[#141210]'
                            : 'text-[#cbd5e1] hover:text-white hover:bg-white/5 disabled:hover:bg-transparent disabled:cursor-not-allowed'
                        }`}
                      >
                        <span>{ms.name[lang]}</span>
                        <span
                          className={`text-[9px] font-mono ${
                            mapSize === ms.id && !selectedCustomMapId
                              ? 'text-[#141210]/75'
                              : 'text-[#a8a29e]'
                          }`}
                        >
                          {ms.tiles}×{ms.tiles}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Map Biome & Custom Maps */}
                <div className="mt-2.5 text-start">
                  <div className="flex items-center justify-between gap-2 text-[10px] font-semibold text-[#a8a29e] px-0.5 mb-1">
                    <span>{isAr ? 'تضاريس الخريطة' : 'Map Terrain'}</span>
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-[#d4a94d] truncate">
                        {selectedCustomMapId
                          ? savedCustomMaps.find((cm) => cm.id === selectedCustomMapId)?.name || ''
                          : MAP_TYPES.find((m) => m.id === mapType)?.desc[lang]}
                      </span>
                      <button
                        onClick={() => {
                          const cur = selectedCustomMapId
                            ? savedCustomMaps.find((cm) => cm.id === selectedCustomMapId) || null
                            : null;
                          setEditingCustomMap(cur);
                          setMapEditorOpen(true);
                        }}
                        className="flex items-center gap-1 px-2 py-0.5 rounded bg-[#2a2219] hover:bg-[#3a2f22] border border-[#d4a94d]/50 text-[#fde68a] font-bold whitespace-nowrap shrink-0"
                      >
                        <MapIcon className="w-3 h-3" />
                        <span>{isAr ? 'محرر الخرائط' : 'Map Editor'}</span>
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-1 p-1 bg-black/35 rounded-lg">
                    {MAP_TYPES.map((m) => (
                      <button
                        key={m.id}
                        onClick={() => {
                          setSelectedCustomMapId(null);
                          setMapType(m.id);
                        }}
                        title={m.desc[lang]}
                        className={`py-1.5 px-1.5 rounded-md text-[10px] font-semibold transition-colors truncate ${
                          !selectedCustomMapId && mapType === m.id
                            ? 'bg-[#d4a94d] text-[#141210]'
                            : 'text-[#cbd5e1] hover:text-white hover:bg-white/5'
                        }`}
                      >
                        {m.name[lang]}
                      </button>
                    ))}
                  </div>
                  {savedCustomMaps.length > 0 && (
                    <div className="mt-1.5 flex items-center gap-1.5 overflow-x-auto hud-scroll pb-0.5">
                      <span className="text-[10px] text-[#a8a29e] whitespace-nowrap shrink-0">
                        {isAr ? 'مخصصة:' : 'Custom:'}
                      </span>
                      {savedCustomMaps.map((cm) => {
                        const active = selectedCustomMapId === cm.id;
                        return (
                          <div
                            key={cm.id}
                            className={`flex items-center rounded-md border shrink-0 ${
                              active
                                ? 'bg-[#d4a94d] border-[#fde68a] text-[#141210]'
                                : 'bg-black/35 border-white/10 text-[#f3ece0] hover:border-[#d4a94d]/50'
                            }`}
                          >
                            <button
                              onClick={() => setSelectedCustomMapId(cm.id)}
                              className="px-2 py-1 text-[10px] font-bold truncate max-w-[130px]"
                            >
                              {cm.name}
                            </button>
                            <button
                              onClick={() => {
                                setEditingCustomMap(cm);
                                setMapEditorOpen(true);
                              }}
                              className={`px-1.5 py-1 border-s ${
                                active ? 'border-[#141210]/20 hover:bg-black/10' : 'border-white/10 hover:bg-white/10'
                              }`}
                              title={isAr ? 'تعديل الخريطة' : 'Edit Map'}
                            >
                              <Pencil className="w-2.5 h-2.5" />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Difficulty, Match Format & AI Aggression */}
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <div className="flex-1 min-w-[140px] flex items-center justify-center gap-1 p-1 bg-black/35 rounded-lg">
                    {(['easy', 'normal', 'hard'] as Difficulty[]).map((d) => (
                      <button
                        key={d}
                        onClick={() => setDifficulty(d)}
                        className={`flex-1 py-1.5 px-1.5 rounded-md text-[11px] font-semibold transition-colors ${
                          difficulty === d
                            ? 'bg-[#d4a94d] text-[#141210]'
                            : 'text-[#cbd5e1] hover:text-white'
                        }`}
                      >
                        {d === 'easy'
                          ? isAr ? 'سهل' : 'Easy'
                          : d === 'normal'
                          ? isAr ? 'متوسط' : 'Norm'
                          : isAr ? 'صعب' : 'Hard'}
                      </button>
                    ))}
                  </div>
                  {gameMode !== 'survival' && (
                    <div className="flex items-center justify-center gap-1 p-1 bg-black/35 rounded-lg">
                      {(['1v1', '1v2', '2v2'] as MatchFormat[]).map((fmt) => (
                        <button
                          key={fmt}
                          onClick={() => setMatchFormat(fmt)}
                          title={
                            fmt === '1v1'
                              ? isAr ? 'مواجهة ثنائية' : '1 vs 1 Duel'
                              : fmt === '1v2'
                              ? isAr ? 'ضد خصمين' : '1 vs 2 Outnumbered'
                              : isAr ? 'حليف معك ضد خصمين' : '2 vs 2 Allied Battle'
                          }
                          className={`py-1.5 px-2.5 rounded-md text-[11px] font-bold transition-colors ${
                            matchFormat === fmt
                              ? 'bg-teal-400 text-[#0f172a]'
                              : 'text-[#cbd5e1] hover:text-white'
                          }`}
                        >
                          {fmt}
                        </button>
                      ))}
                    </div>
                  )}
                  <div className="flex-1 min-w-[140px] flex items-center justify-center gap-1 p-1 bg-black/35 rounded-lg">
                    {(['defensive', 'balanced', 'aggressive'] as AIAggression[]).map((a) => (
                      <button
                        key={a}
                        onClick={() => setAiAggression(a)}
                        className={`flex-1 py-1.5 px-1.5 rounded-md text-[11px] font-semibold transition-colors ${
                          aiAggression === a
                            ? 'bg-sky-500 text-[#0f172a]'
                            : 'text-[#cbd5e1] hover:text-white'
                        }`}
                        title={isAr ? 'سلوك العدو' : 'AI Aggression'}
                      >
                        {a === 'defensive'
                          ? isAr ? 'دفاعي' : 'Def'
                          : a === 'balanced'
                          ? isAr ? 'متوازن' : 'Bal'
                          : isAr ? 'هجومي' : 'Agg'}
                      </button>
                    ))}
                  </div>
                </div>

                {/* AI Personality Selector */}
                <div className="mt-2.5 text-start">
                  <div className="flex items-center justify-between gap-2 text-[10px] font-semibold text-[#a8a29e] px-0.5 mb-1">
                    <span>{isAr ? 'شخصية الذكاء الاصطناعي' : 'AI Personality'}</span>
                    <span className="text-amber-300 truncate">
                      {AI_PERSONALITIES.find((p) => p.id === aiPersonality)?.desc[lang]}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-1 p-1 bg-black/35 rounded-lg">
                    {AI_PERSONALITIES.map((ap) => (
                      <button
                        key={ap.id}
                        type="button"
                        onClick={() => {
                          setAiPersonality(ap.id);
                          sfx.click();
                        }}
                        title={ap.desc[lang]}
                        className={`py-1.5 px-1.5 rounded-md text-[10px] font-bold transition-colors truncate ${
                          aiPersonality === ap.id
                            ? 'bg-amber-400 text-[#141210]'
                            : 'text-[#cbd5e1] hover:text-white hover:bg-white/5'
                        }`}
                      >
                        {ap.name[lang]}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Advanced Match Rules */}
                <div className="mt-2.5 text-start">
                  <div className="flex items-center justify-between gap-2 text-[10px] font-semibold text-[#a8a29e] px-0.5 mb-1">
                    <span>{isAr ? 'قواعد المعركة' : 'Match Rules'}</span>
                    <span className="text-[#d4a94d]">
                      {STARTING_RESOURCES_PRESETS.find((r) => r.id === matchRules.startingResources)?.name[lang]} ·{' '}
                      {isAr ? `سكان ${matchRules.popCap}` : `Pop ${matchRules.popCap}`} ·{' '}
                      {STARTING_ERA_PRESETS.find((e) => e.id === matchRules.startingEra)?.name[lang]}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5 p-1.5 bg-black/35 rounded-lg">
                    <select
                      value={matchRules.startingResources}
                      onChange={(e) => {
                        setMatchRules((prev) => ({
                          ...prev,
                          startingResources: e.target.value as StartingResourcesPreset,
                        }));
                        sfx.click();
                      }}
                      className="px-2 py-1.5 rounded bg-[#181410] border border-[#d4a94d]/30 text-[11px] font-semibold text-[#f7f0e3]"
                    >
                      {STARTING_RESOURCES_PRESETS.map((sr) => (
                        <option key={sr.id} value={sr.id} className="bg-[#181410]">
                          {isAr ? `الموارد: ${sr.name[lang]}` : `Res: ${sr.name[lang]}`}
                        </option>
                      ))}
                    </select>
                    <select
                      value={matchRules.popCap}
                      onChange={(e) => {
                        setMatchRules((prev) => ({
                          ...prev,
                          popCap: Number(e.target.value) as PopCapOption,
                        }));
                        sfx.click();
                      }}
                      className="px-2 py-1.5 rounded bg-[#181410] border border-[#d4a94d]/30 text-[11px] font-semibold text-[#f7f0e3]"
                    >
                      {POP_CAP_OPTIONS.map((pc) => (
                        <option key={pc} value={pc} className="bg-[#181410]">
                          {isAr ? `الحد الأقصى للسكان: ${pc}` : `Max Pop: ${pc}`}
                        </option>
                      ))}
                    </select>
                    <select
                      value={matchRules.startingEra}
                      onChange={(e) => {
                        setMatchRules((prev) => ({
                          ...prev,
                          startingEra: e.target.value as StartingEraPreset,
                        }));
                        sfx.click();
                      }}
                      className="px-2 py-1.5 rounded bg-[#181410] border border-[#d4a94d]/30 text-[11px] font-semibold text-[#f7f0e3]"
                    >
                      {STARTING_ERA_PRESETS.map((se) => (
                        <option key={se.id} value={se.id} className="bg-[#181410]">
                          {isAr ? `البداية: ${se.name[lang]}` : `Start: ${se.name[lang]}`}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </>
            )}

            {/* Start / Continue / Wi-Fi LAN PvP buttons */}
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                onClick={() =>
                  startNewGame(difficulty, gameMode, aiAggression, playerCiv, enemyCiv, campaignChapter, mapType, matchFormat)
                }
                className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-lg bg-[#d4a94d] hover:bg-[#e5bf69] active:scale-[0.99] text-[#141210] font-bold text-sm sm:text-base transition-all shadow-lg"
              >
                <Play className="w-5 h-5 fill-current" />
                <span>
                  {gameMode === 'campaign'
                    ? isAr ? `ابدأ الفصل ${campaignChapter}` : `Start Chapter ${campaignChapter}`
                    : isAr ? 'ابدأ المعركة' : 'Start Battle'}
                </span>
              </button>
              <button
                onClick={() => setLanOpen(true)}
                className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-lg bg-sky-900/75 hover:bg-sky-800/85 border border-sky-400/50 text-sky-100 font-bold text-sm sm:text-base transition-all shadow-lg"
              >
                <Wifi className="w-5 h-5 text-sky-300" />
                <span>{isAr ? 'لعب جماعي Wi-Fi (LAN)' : 'Wi-Fi LAN PvP'}</span>
              </button>
            </div>
            {hasSave && (
              <button
                onClick={handleLoadGame}
                className="mt-2 w-full flex items-center justify-center gap-2 py-2 px-4 rounded-lg bg-emerald-900/70 hover:bg-emerald-800/80 border border-emerald-400/40 text-emerald-100 font-semibold text-sm transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
                <span>{isAr ? 'متابعة المعركة المحفوظة' : 'Continue Saved Battle'}</span>
              </button>
            )}

            {/* Language, Fullscreen & Auto-Rotate toggles */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-[#a8a29e]">
              <div className="flex items-center gap-3">
                <span className="flex items-center gap-1"><Shield className="w-3.5 h-3.5 text-[#d4a94d]" /> {isAr ? '26 مبنى' : '26 Buildings'}</span>
                <span className="flex items-center gap-1"><Sword className="w-3.5 h-3.5 text-[#d4a94d]" /> {isAr ? '31 وحدة و8 قادة' : '31 Units · 8 Generals'}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => setAutoFullscreenRotate((v) => !v)}
                  className={`flex items-center gap-1 px-2 py-1 rounded text-[11px] font-semibold transition-colors ${
                    autoFullscreenRotate
                      ? 'bg-amber-950/75 text-amber-200 border border-amber-400/40'
                      : 'bg-[#26211c] text-[#a8a29e]'
                  }`}
                  title={isAr ? 'ملء الشاشة تلقائياً عند تدوير الهاتف' : 'Auto fullscreen on screen rotation'}
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>{isAr ? 'ملء عند التدوير' : 'Rotate FS'}</span>
                </button>
                <button
                  onClick={toggleFullscreen}
                  className="p-1.5 rounded bg-[#26211c] text-[#e7e5e4] hover:bg-[#352e27]"
                  title={isFullscreen ? (isAr ? 'إنهاء ملء الشاشة' : 'Exit Fullscreen') : (isAr ? 'ملء الشاشة' : 'Fullscreen')}
                >
                  {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
                </button>
                <button
                  onClick={() => setLang((l) => (l === 'ar' ? 'en' : 'ar'))}
                  className="px-2.5 py-1 rounded bg-[#26211c] text-[#d4a94d] font-bold hover:bg-[#352e27]"
                >
                  {lang === 'ar' ? 'English' : 'العربية'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* === WI-FI LAN MULTIPLAYER LOBBY MODAL === */}
      {lanOpen && (
        <div
          dir={isAr ? 'rtl' : 'ltr'}
          className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 backdrop-blur-sm p-3 sm:p-4"
        >
          <div className="w-full max-w-xl max-h-[92vh] overflow-y-auto hud-scroll rounded-xl bg-[#181410] border border-sky-400/45 p-5 shadow-2xl text-start">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-white/10">
              <div className="flex items-center gap-2">
                <Wifi className="w-5 h-5 text-sky-400" />
                <h2 className="text-lg font-bold text-[#f7f0e3]">
                  {isAr ? 'معركة جماعية عبر شبكة Wi-Fi (LAN)' : 'Wi-Fi LAN PvP Multiplayer'}
                </h2>
              </div>
              <div className="flex items-center gap-2">
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                    lanConnected ? 'bg-emerald-900/70 text-emerald-200' : 'bg-amber-900/70 text-amber-200'
                  }`}
                >
                  {lanConnected ? (isAr ? 'متصل' : 'Connected') : isAr ? 'جاري الاتصال...' : 'Connecting...'}
                </span>
                <button
                  onClick={() => {
                    if (lanRoom) {
                      lanClientRef.current.send({ type: 'leave_room' });
                    }
                    setLanOpen(false);
                  }}
                  className="px-2.5 py-1 rounded bg-[#26211c] text-xs font-semibold text-[#cbd5e1] hover:text-white"
                >
                  {isAr ? 'إغلاق' : 'Close'}
                </button>
              </div>
            </div>

            {lanError && (
              <div className="mt-3 px-3 py-2 rounded bg-red-950/80 border border-red-400/45 text-xs font-semibold text-red-200">
                {lanError[lang]}
              </div>
            )}

            {/* Wi-Fi IP Share Info */}
            <div className="mt-3 p-3 rounded-lg bg-black/40 border border-sky-400/25">
              <div className="text-[11px] font-semibold text-sky-200 mb-1">
                {isAr
                  ? 'لعب مع صديق على نفس شبكة Wi-Fi — افتح هذا الرابط في متصفح الجهاز الآخر:'
                  : 'Play with a friend on the same Wi-Fi — open this URL on the other device:'}
              </div>
              {lanInfo && lanInfo.urls.length > 0 ? (
                <div className="flex flex-col gap-1.5">
                  {lanInfo.urls.slice(0, 2).map((baseUrl) => {
                    const shareUrl = lanRoom ? `${baseUrl}?room=${lanRoom.code}` : baseUrl;
                    return (
                      <div key={baseUrl} className="flex items-center justify-between gap-2 bg-[#14110e] px-2.5 py-1.5 rounded border border-white/10">
                        <span className="text-xs font-mono text-[#fde68a] truncate select-all" dir="ltr">
                          {shareUrl}
                        </span>
                        <button
                          onClick={() => {
                            navigator.clipboard?.writeText(shareUrl);
                            setCopiedUrl(true);
                            setTimeout(() => setCopiedUrl(false), 1800);
                          }}
                          className="flex items-center gap-1 px-2 py-1 rounded bg-[#26211c] hover:bg-[#352e27] text-[10px] font-semibold text-[#f3ece0] shrink-0"
                        >
                          {copiedUrl ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                          <span>{copiedUrl ? (isAr ? 'نُسخ' : 'Copied') : isAr ? 'نسخ' : 'Copy'}</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-[11px] font-mono text-[#cbd5e1]" dir="ltr">
                  {window.location.origin}{lanRoom ? `?room=${lanRoom.code}` : ''}
                </div>
              )}
            </div>

            {!lanRoom ? (
              /* === HOST OR JOIN SCREEN === */
              <div className="mt-4 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-semibold text-[#a8a29e] mb-1">
                      {isAr ? 'اسم القائد' : 'Commander Name'}
                    </label>
                    <input
                      type="text"
                      maxLength={22}
                      value={playerName}
                      onChange={(e) => setPlayerName(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-black/45 border border-white/15 text-xs text-[#f7f0e3] focus:border-[#d4a94d] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#a8a29e] mb-1">
                      {isAr ? 'حضارتك' : 'Your Civilization'}
                    </label>
                    <select
                      value={playerCiv}
                      onChange={(e) => setPlayerCiv(e.target.value as CivId)}
                      className="w-full px-3 py-2 rounded-lg bg-black/45 border border-white/15 text-xs text-[#f7f0e3] focus:border-[#d4a94d] focus:outline-none"
                    >
                      {CIV_LIST.map((cid) => (
                        <option key={cid} value={cid} className="bg-[#181410]">
                          {CIVILIZATIONS[cid].name[lang]}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Host New LAN Room */}
                <div className="p-3 rounded-lg bg-[#211c16] border border-[#d4a94d]/35 space-y-2.5">
                  <div className="text-xs font-bold text-[#fde68a]">
                    {isAr ? 'إنشاء غرفة جديدة على الشبكة (مضيف)' : 'Host a New LAN Match'}
                  </div>

                  {/* LAN Match Type: 1v1 PvP vs 2v1 Co-op vs 2v2 Co-op */}
                  <div>
                    <div className="text-[11px] font-semibold text-[#a8a29e] mb-1">
                      {isAr ? 'نمط اللعب الجماعي' : 'Multiplayer Mode'}
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(
                        [
                          { id: 'pvp', ar: '1 ضد 1 (PvP)', en: '1v1 PvP' },
                          { id: 'coop_1ai', ar: '2 ضد ذكاء 1', en: '2v1 Co-op AI' },
                          { id: 'coop_2ai', ar: '2 ضد ذكائين', en: '2v2 Co-op AI' },
                        ] as { id: LanMode; ar: string; en: string }[]
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          onClick={() => setLanMode(opt.id)}
                          className={`py-1.5 px-2 rounded-md text-[11px] font-bold transition-colors border ${
                            lanMode === opt.id
                              ? opt.id === 'pvp'
                                ? 'bg-[#d4a94d] text-[#141210] border-[#d4a94d]'
                                : 'bg-teal-400 text-[#0f172a] border-teal-300'
                              : 'bg-black/40 text-[#cbd5e1] border-white/10 hover:border-white/25'
                          }`}
                        >
                          {isAr ? opt.ar : opt.en}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={selectedCustomMapId ? `custom:${selectedCustomMapId}` : mapType}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (val.startsWith('custom:')) {
                          setSelectedCustomMapId(val.slice(7));
                        } else {
                          setSelectedCustomMapId(null);
                          setMapType(val as MapType);
                        }
                      }}
                      className="px-2.5 py-1.5 rounded bg-black/45 border border-white/15 text-xs text-[#f7f0e3]"
                    >
                      {MAP_TYPES.map((m) => (
                        <option key={m.id} value={m.id} className="bg-[#181410]">
                          {m.name[lang]}
                        </option>
                      ))}
                      {savedCustomMaps.length > 0 && (
                        <optgroup label={isAr ? 'خرائطك المخصصة' : 'Custom Maps'} className="bg-[#181410]">
                          {savedCustomMaps.map((cm) => (
                            <option key={cm.id} value={`custom:${cm.id}`} className="bg-[#181410]">
                              ★ {cm.name}
                            </option>
                          ))}
                        </optgroup>
                      )}
                    </select>
                    <select
                      value={gameMode === 'conquest' ? 'conquest' : 'classic'}
                      onChange={(e) => setGameMode(e.target.value as GameMode)}
                      className="px-2.5 py-1.5 rounded bg-black/45 border border-white/15 text-xs text-[#f7f0e3]"
                    >
                      <option value="classic" className="bg-[#181410]">
                        {isAr ? 'كلاسيكي (تدمير القاعدة)' : 'Classic Skirmish'}
                      </option>
                      <option value="conquest" className="bg-[#181410]">
                        {isAr ? 'السيطرة على المعالم' : 'Conquest'}
                      </option>
                    </select>
                  </div>

                  {/* Map Size Selector (LAN Host) */}
                  <div className={selectedCustomMapId ? 'opacity-55' : ''}>
                    <div className="text-[10px] font-semibold text-[#a8a29e] mb-1">
                      {isAr ? 'حجم الخريطة:' : 'Map Size:'}
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {MAP_SIZES.map((ms) => (
                        <button
                          key={ms.id}
                          type="button"
                          disabled={Boolean(selectedCustomMapId)}
                          onClick={() => {
                            setMapSize(ms.id);
                            sfx.click();
                          }}
                          className={`py-1.5 px-2 rounded-md text-[11px] font-bold transition-colors border flex items-center justify-center gap-1 ${
                            mapSize === ms.id && !selectedCustomMapId
                              ? 'bg-[#d4a94d] text-[#141210] border-[#d4a94d]'
                              : 'bg-black/40 text-[#cbd5e1] border-white/10 hover:border-white/25 disabled:cursor-not-allowed'
                          }`}
                        >
                          <span>{ms.name[lang]}</span>
                          <span className="text-[9px] font-mono opacity-80">
                            {ms.tiles}×{ms.tiles}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Match Rules for LAN Room */}
                  <div className="grid grid-cols-3 gap-1.5">
                    <select
                      value={matchRules.startingResources}
                      onChange={(e) =>
                        setMatchRules((prev) => ({
                          ...prev,
                          startingResources: e.target.value as StartingResourcesPreset,
                        }))
                      }
                      className="px-2 py-1.5 rounded bg-black/45 border border-white/15 text-[11px] text-[#f7f0e3]"
                    >
                      {STARTING_RESOURCES_PRESETS.map((sr) => (
                        <option key={sr.id} value={sr.id} className="bg-[#181410]">
                          {sr.name[lang]}
                        </option>
                      ))}
                    </select>
                    <select
                      value={matchRules.popCap}
                      onChange={(e) =>
                        setMatchRules((prev) => ({
                          ...prev,
                          popCap: Number(e.target.value) as PopCapOption,
                        }))
                      }
                      className="px-2 py-1.5 rounded bg-black/45 border border-white/15 text-[11px] text-[#f7f0e3]"
                    >
                      {POP_CAP_OPTIONS.map((pc) => (
                        <option key={pc} value={pc} className="bg-[#181410]">
                          {isAr ? `سكان ${pc}` : `Pop ${pc}`}
                        </option>
                      ))}
                    </select>
                    <select
                      value={matchRules.startingEra}
                      onChange={(e) =>
                        setMatchRules((prev) => ({
                          ...prev,
                          startingEra: e.target.value as StartingEraPreset,
                        }))
                      }
                      className="px-2 py-1.5 rounded bg-black/45 border border-white/15 text-[11px] text-[#f7f0e3]"
                    >
                      {STARTING_ERA_PRESETS.map((se) => (
                        <option key={se.id} value={se.id} className="bg-[#181410]">
                          {se.name[lang]}
                        </option>
                      ))}
                    </select>
                  </div>

                  {lanMode !== 'pvp' && (
                    <div className="grid grid-cols-3 gap-2">
                      <select
                        value={difficulty}
                        onChange={(e) => setDifficulty(e.target.value as Difficulty)}
                        className="px-2 py-1.5 rounded bg-black/45 border border-teal-400/30 text-xs text-[#f7f0e3]"
                      >
                        <option value="easy" className="bg-[#181410]">
                          {isAr ? 'الذكاء: سهل' : 'AI: Easy'}
                        </option>
                        <option value="normal" className="bg-[#181410]">
                          {isAr ? 'الذكاء: متوسط' : 'AI: Normal'}
                        </option>
                        <option value="hard" className="bg-[#181410]">
                          {isAr ? 'الذكاء: صعب' : 'AI: Hard'}
                        </option>
                      </select>
                      <select
                        value={aiPersonality}
                        onChange={(e) => setAiPersonality(e.target.value as AIPersonality)}
                        className="px-2 py-1.5 rounded bg-black/45 border border-teal-400/30 text-xs text-[#f7f0e3]"
                      >
                        {AI_PERSONALITIES.map((ap) => (
                          <option key={ap.id} value={ap.id} className="bg-[#181410]">
                            {ap.name[lang]}
                          </option>
                        ))}
                      </select>
                      <select
                        value={enemyCiv}
                        onChange={(e) => setEnemyCiv(e.target.value as CivId)}
                        className="px-2 py-1.5 rounded bg-black/45 border border-teal-400/30 text-xs text-[#f7f0e3]"
                      >
                        {CIV_LIST.map((cid) => (
                          <option key={cid} value={cid} className="bg-[#181410]">
                            {CIVILIZATIONS[cid].name[lang]}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <button
                    disabled={!lanConnected}
                    onClick={() => {
                      const cm = selectedCustomMapId
                        ? savedCustomMaps.find((m) => m.id === selectedCustomMapId) || null
                        : null;
                      lanClientRef.current.send({
                        type: 'host_room',
                        name: playerName,
                        civId: playerCiv,
                        mapType,
                        mapSize,
                        customMap: cm,
                        gameMode: gameMode === 'conquest' ? 'conquest' : 'classic',
                        lanMode,
                        aiDifficulty: difficulty,
                        aiPersonality,
                        matchRules,
                        enemyCiv,
                      });
                    }}
                    className="w-full py-2.5 px-4 rounded-lg bg-[#d4a94d] hover:bg-[#e5bf69] disabled:opacity-50 text-[#141210] font-bold text-sm transition-colors"
                  >
                    {isAr ? 'إنشاء غرفة LAN' : 'Host Wi-Fi Room'}
                  </button>
                </div>

                {/* Join by Code */}
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    maxLength={6}
                    placeholder={isAr ? 'رمز الغرفة (مثل A7K2)' : 'Room Code (e.g. A7K2)'}
                    value={joinCodeInput}
                    onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
                    className="flex-1 px-3 py-2 rounded-lg bg-black/45 border border-white/15 text-xs font-mono uppercase text-[#f7f0e3] focus:border-sky-400 focus:outline-none"
                    dir="ltr"
                  />
                  <button
                    disabled={!lanConnected || joinCodeInput.trim().length < 3}
                    onClick={() =>
                      lanClientRef.current.send({
                        type: 'join_room',
                        code: joinCodeInput.trim().toUpperCase(),
                        name: playerName,
                        civId: playerCiv,
                      })
                    }
                    className="px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white font-bold text-xs whitespace-nowrap"
                  >
                    {isAr ? 'انضمام بالرمز' : 'Join Code'}
                  </button>
                </div>

                {/* Open Rooms on same Wi-Fi LAN */}
                <div>
                  <div className="flex items-center justify-between text-[11px] font-semibold text-[#a8a29e] mb-1.5">
                    <span className="flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5 text-sky-300" />
                      {isAr ? 'الغرف المتاحة على شبكة Wi-Fi' : 'Open Rooms on Your Wi-Fi LAN'}
                    </span>
                    <button
                      onClick={() => lanClientRef.current.send({ type: 'list_rooms' })}
                      className="flex items-center gap-1 text-sky-300 hover:text-sky-200"
                    >
                      <RefreshCw className="w-3 h-3" />
                      <span>{isAr ? 'تحديث' : 'Refresh'}</span>
                    </button>
                  </div>
                  {lanRooms.length === 0 ? (
                    <div className="p-3 rounded-lg bg-black/30 border border-white/10 text-center text-xs text-[#a8a29e]">
                      {isAr ? 'لا توجد غرف مفتوحة حالياً — أنشئ غرفة أو أدخل الرمز' : 'No open rooms yet — host one or enter a code'}
                    </div>
                  ) : (
                    <div className="space-y-1.5 max-h-40 overflow-y-auto hud-scroll">
                      {lanRooms.map((r) => (
                        <div
                          key={r.code}
                          className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-black/40 border border-white/15"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 text-xs font-bold text-[#f7f0e3] truncate">
                              <span className="truncate">{r.hostName}</span>
                              <span className="font-mono text-[#fde68a]">[{r.code}]</span>
                              <span
                                className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${
                                  r.lanMode === 'pvp'
                                    ? 'bg-red-950/70 text-red-200'
                                    : 'bg-teal-950/80 text-teal-200'
                                }`}
                              >
                                {r.lanMode === 'coop_1ai'
                                  ? isAr ? '2 ضد ذكاء 1' : '2v1 Co-op'
                                  : r.lanMode === 'coop_2ai'
                                  ? isAr ? '2 ضد ذكائين' : '2v2 Co-op'
                                  : isAr ? '1 ضد 1' : '1v1 PvP'}
                              </span>
                            </div>
                            <div className="text-[10px] text-[#a8a29e]">
                              {r.customMapName || MAP_TYPES.find((m) => m.id === r.mapType)?.name[lang]} ·{' '}
                              {!r.customMapName && (
                                <>
                                  {MAP_SIZES.find((s) => s.id === (r.mapSize || 'medium'))?.name[lang]} ·{' '}
                                </>
                              )}
                              {r.gameMode === 'conquest' ? (isAr ? 'سيطرة' : 'Conquest') : (isAr ? 'كلاسيكي' : 'Classic')} ·{' '}
                              {isAr ? `سكان ${(r.matchRules || DEFAULT_MATCH_RULES).popCap}` : `Pop ${(r.matchRules || DEFAULT_MATCH_RULES).popCap}`} ·{' '}
                              {r.playerCount}/{r.maxPlayers}
                            </div>
                          </div>
                          <button
                            disabled={r.status !== 'lobby' || r.playerCount >= r.maxPlayers}
                            onClick={() =>
                              lanClientRef.current.send({
                                type: 'join_room',
                                code: r.code,
                                name: playerName,
                                civId: playerCiv,
                              })
                            }
                            className="px-3 py-1.5 rounded bg-emerald-700 hover:bg-emerald-600 disabled:opacity-45 text-white text-xs font-bold shrink-0"
                          >
                            {r.status !== 'lobby'
                              ? isAr ? 'قيد اللعب' : 'Playing'
                              : isAr ? 'انضمام' : 'Join'}
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ) : (
              /* === INSIDE ROOM LOBBY === */
              <div className="mt-4 space-y-3">
                <div className="flex items-center justify-between bg-[#211c16] border border-[#d4a94d]/40 rounded-lg p-3">
                  <div>
                    <div className="text-[10px] text-[#a8a29e]">{isAr ? 'رمز الغرفة' : 'Room Code'}</div>
                    <div className="text-2xl font-mono font-bold tracking-widest text-[#fde68a]">{lanRoom.code}</div>
                  </div>
                  <div className="text-end text-xs text-[#cbd5e1]">
                    <div className="font-semibold text-[#f7f0e3]">
                      {lanRoom.customMapName || MAP_TYPES.find((m) => m.id === lanRoom.mapType)?.name[lang]}
                      {!lanRoom.customMapName && (
                        <span className="text-[#d4a94d] text-[11px] ms-1.5">
                          ({MAP_SIZES.find((s) => s.id === (lanRoom.mapSize || 'medium'))?.name[lang]})
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-sky-300">
                      {lanRoom.lanMode === 'coop_1ai'
                        ? isAr ? 'تعاوني: لاعبان ضد ذكاء 1' : 'Co-op: 2 vs 1 AI'
                        : lanRoom.lanMode === 'coop_2ai'
                        ? isAr ? 'تعاوني: لاعبان ضد ذكائين' : 'Co-op: 2 vs 2 AIs'
                        : isAr ? 'مواجهة: 1 ضد 1' : '1v1 PvP'}
                      {' · '}
                      {lanRoom.gameMode === 'conquest' ? (isAr ? 'السيطرة' : 'Conquest') : (isAr ? 'كلاسيكي' : 'Classic')}
                      {typeof lanPingMs === 'number' ? ` · ${lanPingMs}ms` : ''}
                    </div>
                    <div className="text-[10px] text-[#d4a94d]/90 mt-0.5">
                      {STARTING_RESOURCES_PRESETS.find((sr) => sr.id === (lanRoom.matchRules?.startingResources || 'normal'))?.name[lang]} ·{' '}
                      {isAr ? `سكان ${lanRoom.matchRules?.popCap || 80}` : `Pop ${lanRoom.matchRules?.popCap || 80}`} ·{' '}
                      {STARTING_ERA_PRESETS.find((se) => se.id === (lanRoom.matchRules?.startingEra || 'standard'))?.name[lang]}
                    </div>
                    {lanRoom.lanMode !== 'pvp' && (
                      <div className="text-[10px] text-teal-300 mt-0.5">
                        {isAr ? 'ضد' : 'vs'} {CIVILIZATIONS[lanRoom.enemyCiv || 'byzantine'].name[lang]} ·{' '}
                        {AI_PERSONALITIES.find((ap) => ap.id === (lanRoom.aiPersonality || 'balanced'))?.name[lang]} (
                        {lanRoom.aiDifficulty === 'easy'
                          ? isAr ? 'سهل' : 'Easy'
                          : lanRoom.aiDifficulty === 'hard'
                          ? isAr ? 'صعب' : 'Hard'
                          : isAr ? 'متوسط' : 'Normal'}
                        )
                      </div>
                    )}
                  </div>
                </div>

                {/* Players 1 & 2 */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {(['host', 'guest'] as const).map((slotKey) => {
                    const slot = lanRoom.players.find(
                      (pl) => pl.slotKey === slotKey || (slotKey === 'host' ? pl.faction === 'player' : pl.faction !== 'player')
                    );
                    const isMe = lanSlotKey === slotKey;
                    const isCoop = lanRoom.lanMode !== 'pvp';
                    const cardClass =
                      slotKey === 'host'
                        ? 'bg-sky-950/30 border-sky-400/35'
                        : isCoop
                        ? 'bg-teal-950/30 border-teal-400/35'
                        : 'bg-red-950/30 border-red-400/35';
                    const roleLabel =
                      slotKey === 'host'
                        ? isAr ? 'المضيف (أزرق)' : 'Host (Blue)'
                        : isCoop
                        ? isAr ? 'الحليف (أخضر مائي)' : 'Ally (Teal)'
                        : isAr ? 'الضيف (أحمر)' : 'Guest (Red)';
                    return (
                      <div key={slotKey} className={`p-3 rounded-lg border ${cardClass}`}>
                        <div className="flex items-center justify-between text-[11px] mb-1">
                          <span className="font-bold text-[#f7f0e3]">
                            {roleLabel}
                            {isMe ? (isAr ? ' · أنت' : ' · You') : ''}
                          </span>
                          {slot && (
                            <span
                              className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                                slot.ready ? 'bg-emerald-900/75 text-emerald-200' : 'bg-stone-800 text-stone-300'
                              }`}
                            >
                              {slot.ready ? (isAr ? 'جاهز ✓' : 'Ready ✓') : (isAr ? 'يستعد' : 'Waiting')}
                            </span>
                          )}
                        </div>
                        {slot ? (
                          <>
                            <div className="text-sm font-bold text-[#fde68a] truncate">{slot.name}</div>
                            {isMe ? (
                              <select
                                value={slot.civId}
                                onChange={(e) => {
                                  const nextCiv = e.target.value as CivId;
                                  setPlayerCiv(nextCiv);
                                  lanClientRef.current.send({ type: 'lobby_update', civId: nextCiv });
                                }}
                                className="mt-2 w-full px-2 py-1.5 rounded bg-black/50 border border-white/15 text-xs text-[#f7f0e3]"
                              >
                                {CIV_LIST.map((cid) => (
                                  <option key={cid} value={cid} className="bg-[#181410]">
                                    {CIVILIZATIONS[cid].name[lang]} — {CIVILIZATIONS[cid].bonuses[2][lang]}
                                  </option>
                                ))}
                              </select>
                            ) : (
                              <div className="mt-1.5 text-xs text-[#cbd5e1]">
                                {CIVILIZATIONS[slot.civId].name[lang]}
                              </div>
                            )}
                          </>
                        ) : (
                          <div className="py-3 text-xs text-[#a8a29e]">
                            {isAr ? 'بانتظار انضمام اللاعب الثاني عبر Wi-Fi...' : 'Waiting for Player 2 to join over Wi-Fi...'}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Host settings */}
                {lanSlotKey === 'host' && (
                  <div className="space-y-2">
                    <div className="grid grid-cols-3 gap-1.5">
                      {(
                        [
                          { id: 'pvp', ar: '1 ضد 1 (PvP)', en: '1v1 PvP' },
                          { id: 'coop_1ai', ar: '2 ضد ذكاء 1', en: '2v1 Co-op AI' },
                          { id: 'coop_2ai', ar: '2 ضد ذكائين', en: '2v2 Co-op AI' },
                        ] as { id: LanMode; ar: string; en: string }[]
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          onClick={() => {
                            setLanMode(opt.id);
                            lanClientRef.current.send({ type: 'lobby_update', lanMode: opt.id });
                          }}
                          className={`py-1.5 px-2 rounded-md text-[11px] font-bold transition-colors border ${
                            lanRoom.lanMode === opt.id
                              ? opt.id === 'pvp'
                                ? 'bg-[#d4a94d] text-[#141210] border-[#d4a94d]'
                                : 'bg-teal-400 text-[#0f172a] border-teal-300'
                              : 'bg-black/40 text-[#cbd5e1] border-white/10 hover:border-white/25'
                          }`}
                        >
                          {isAr ? opt.ar : opt.en}
                        </button>
                      ))}
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <select
                        value={
                          lanRoom.customMapName && selectedCustomMapId
                            ? `custom:${selectedCustomMapId}`
                            : lanRoom.mapType
                        }
                        onChange={(e) => {
                          const val = e.target.value;
                          if (val.startsWith('custom:')) {
                            const cid = val.slice(7);
                            const cm = savedCustomMaps.find((m) => m.id === cid) || null;
                            setSelectedCustomMapId(cid);
                            lanClientRef.current.send({ type: 'lobby_update', customMap: cm });
                          } else {
                            const mt = val as MapType;
                            setSelectedCustomMapId(null);
                            setMapType(mt);
                            lanClientRef.current.send({ type: 'lobby_update', mapType: mt, customMap: null });
                          }
                        }}
                        className="px-2.5 py-2 rounded bg-black/45 border border-white/15 text-xs text-[#f7f0e3]"
                      >
                        {MAP_TYPES.map((m) => (
                          <option key={m.id} value={m.id} className="bg-[#181410]">
                            {m.name[lang]}
                          </option>
                        ))}
                        {savedCustomMaps.length > 0 && (
                          <optgroup label={isAr ? 'خرائطك المخصصة' : 'Custom Maps'} className="bg-[#181410]">
                            {savedCustomMaps.map((cm) => (
                              <option key={cm.id} value={`custom:${cm.id}`} className="bg-[#181410]">
                                ★ {cm.name}
                              </option>
                            ))}
                          </optgroup>
                        )}
                      </select>
                      <select
                        value={lanRoom.gameMode}
                        onChange={(e) => {
                          const gm = e.target.value as 'classic' | 'conquest';
                          setGameMode(gm);
                          lanClientRef.current.send({ type: 'lobby_update', gameMode: gm });
                        }}
                        className="px-2.5 py-2 rounded bg-black/45 border border-white/15 text-xs text-[#f7f0e3]"
                      >
                        <option value="classic" className="bg-[#181410]">
                          {isAr ? 'كلاسيكي' : 'Classic'}
                        </option>
                        <option value="conquest" className="bg-[#181410]">
                          {isAr ? 'سيطرة' : 'Conquest'}
                        </option>
                      </select>
                    </div>

                    <div className={`grid grid-cols-3 gap-1.5 ${lanRoom.customMapName ? 'opacity-55' : ''}`}>
                      {MAP_SIZES.map((ms) => (
                        <button
                          key={ms.id}
                          type="button"
                          disabled={Boolean(lanRoom.customMapName)}
                          onClick={() => {
                            setMapSize(ms.id);
                            lanClientRef.current.send({ type: 'lobby_update', mapSize: ms.id });
                          }}
                          className={`py-1.5 px-2 rounded-md text-[11px] font-bold transition-colors border flex items-center justify-center gap-1 ${
                            (lanRoom.mapSize || 'medium') === ms.id && !lanRoom.customMapName
                              ? 'bg-[#d4a94d] text-[#141210] border-[#d4a94d]'
                              : 'bg-black/40 text-[#cbd5e1] border-white/10 hover:border-white/25 disabled:cursor-not-allowed'
                          }`}
                        >
                          <span>{ms.name[lang]}</span>
                          <span className="text-[9px] font-mono opacity-80">
                            {ms.tiles}×{ms.tiles}
                          </span>
                        </button>
                      ))}
                    </div>

                    <div className="grid grid-cols-3 gap-1.5">
                      <select
                        value={lanRoom.matchRules?.startingResources || 'normal'}
                        onChange={(e) => {
                          const nextRules: MatchRules = {
                            ...(lanRoom.matchRules || DEFAULT_MATCH_RULES),
                            startingResources: e.target.value as StartingResourcesPreset,
                          };
                          setMatchRules(nextRules);
                          lanClientRef.current.send({ type: 'lobby_update', matchRules: nextRules });
                        }}
                        className="px-2 py-1.5 rounded bg-black/45 border border-white/15 text-[11px] text-[#f7f0e3]"
                      >
                        {STARTING_RESOURCES_PRESETS.map((sr) => (
                          <option key={sr.id} value={sr.id} className="bg-[#181410]">
                            {sr.name[lang]}
                          </option>
                        ))}
                      </select>
                      <select
                        value={lanRoom.matchRules?.popCap || 80}
                        onChange={(e) => {
                          const nextRules: MatchRules = {
                            ...(lanRoom.matchRules || DEFAULT_MATCH_RULES),
                            popCap: Number(e.target.value) as PopCapOption,
                          };
                          setMatchRules(nextRules);
                          lanClientRef.current.send({ type: 'lobby_update', matchRules: nextRules });
                        }}
                        className="px-2 py-1.5 rounded bg-black/45 border border-white/15 text-[11px] text-[#f7f0e3]"
                      >
                        {POP_CAP_OPTIONS.map((pc) => (
                          <option key={pc} value={pc} className="bg-[#181410]">
                            {isAr ? `سكان ${pc}` : `Pop ${pc}`}
                          </option>
                        ))}
                      </select>
                      <select
                        value={lanRoom.matchRules?.startingEra || 'standard'}
                        onChange={(e) => {
                          const nextRules: MatchRules = {
                            ...(lanRoom.matchRules || DEFAULT_MATCH_RULES),
                            startingEra: e.target.value as StartingEraPreset,
                          };
                          setMatchRules(nextRules);
                          lanClientRef.current.send({ type: 'lobby_update', matchRules: nextRules });
                        }}
                        className="px-2 py-1.5 rounded bg-black/45 border border-white/15 text-[11px] text-[#f7f0e3]"
                      >
                        {STARTING_ERA_PRESETS.map((se) => (
                          <option key={se.id} value={se.id} className="bg-[#181410]">
                            {se.name[lang]}
                          </option>
                        ))}
                      </select>
                    </div>

                    {lanRoom.lanMode !== 'pvp' && (
                      <div className="grid grid-cols-3 gap-2">
                        <select
                          value={lanRoom.aiDifficulty}
                          onChange={(e) => {
                            const d = e.target.value as Difficulty;
                            setDifficulty(d);
                            lanClientRef.current.send({ type: 'lobby_update', aiDifficulty: d });
                          }}
                          className="px-2 py-2 rounded bg-black/45 border border-teal-400/30 text-xs text-[#f7f0e3]"
                        >
                          <option value="easy" className="bg-[#181410]">
                            {isAr ? 'الذكاء: سهل' : 'AI: Easy'}
                          </option>
                          <option value="normal" className="bg-[#181410]">
                            {isAr ? 'الذكاء: متوسط' : 'AI: Normal'}
                          </option>
                          <option value="hard" className="bg-[#181410]">
                            {isAr ? 'الذكاء: صعب' : 'AI: Hard'}
                          </option>
                        </select>
                        <select
                          value={lanRoom.aiPersonality || 'balanced'}
                          onChange={(e) => {
                            const ap = e.target.value as AIPersonality;
                            setAiPersonality(ap);
                            lanClientRef.current.send({ type: 'lobby_update', aiPersonality: ap });
                          }}
                          className="px-2 py-2 rounded bg-black/45 border border-teal-400/30 text-xs text-[#f7f0e3]"
                        >
                          {AI_PERSONALITIES.map((ap) => (
                            <option key={ap.id} value={ap.id} className="bg-[#181410]">
                              {ap.name[lang]}
                            </option>
                          ))}
                        </select>
                        <select
                          value={lanRoom.enemyCiv}
                          onChange={(e) => {
                            const ec = e.target.value as CivId;
                            setEnemyCiv(ec);
                            lanClientRef.current.send({ type: 'lobby_update', enemyCiv: ec });
                          }}
                          className="px-2 py-2 rounded bg-black/45 border border-teal-400/30 text-xs text-[#f7f0e3]"
                        >
                          {CIV_LIST.map((cid) => (
                            <option key={cid} value={cid} className="bg-[#181410]">
                              {CIVILIZATIONS[cid].name[lang]}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>
                )}

                {/* Lobby Action Buttons */}
                {(() => {
                  const guestSlot = lanRoom.players.find(
                    (p) => p.slotKey === 'guest' || p.faction !== 'player'
                  );
                  const guestReady = Boolean(guestSlot?.ready);
                  const startLabel =
                    lanRoom.lanMode === 'coop_1ai'
                      ? isAr ? 'ابدأ معركة 2 ضد ذكاء واحد!' : 'Start 2v1 Co-op Match!'
                      : lanRoom.lanMode === 'coop_2ai'
                      ? isAr ? 'ابدأ معركة 2 ضد ذكائين!' : 'Start 2v2 Co-op Match!'
                      : isAr ? 'ابدأ المباراة ضد صديقك!' : 'Start PvP Match!';
                  return (
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      {lanSlotKey === 'guest' && (
                        <button
                          onClick={() => lanClientRef.current.send({ type: 'lobby_update', ready: !guestReady })}
                          className={`flex-1 py-2.5 px-4 rounded-lg font-bold text-sm transition-colors ${
                            guestReady ? 'bg-emerald-700 text-white' : 'bg-[#d4a94d] text-[#141210]'
                          }`}
                        >
                          {guestReady
                            ? isAr ? 'جاهز ✓ (اضغط للإلغاء)' : 'Ready ✓ (Click to Unready)'
                            : isAr ? 'تأكيد الجاهزية' : 'Mark Ready'}
                        </button>
                      )}
                      {lanSlotKey === 'host' && (
                        <button
                          disabled={!guestReady}
                          onClick={() => lanClientRef.current.send({ type: 'start_match' })}
                          className="flex-1 py-2.5 px-4 rounded-lg bg-[#d4a94d] hover:bg-[#e5bf69] disabled:opacity-45 text-[#141210] font-bold text-sm"
                        >
                          {guestReady
                            ? startLabel
                            : isAr ? 'بانتظار جاهزية اللاعب الثاني...' : 'Waiting for Player 2 Ready...'}
                        </button>
                      )}
                      <button
                        onClick={() => {
                          lanClientRef.current.send({ type: 'leave_room' });
                          lanSlotKeyRef.current = null;
                          setLanRoom(null);
                          setLanTeam(null);
                          setLanFaction(null);
                          setLanSlotKey(null);
                        }}
                        className="flex items-center gap-1 px-3 py-2.5 rounded-lg bg-[#26211c] text-xs font-semibold text-red-300 hover:bg-[#342d26]"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        <span>{isAr ? 'مغادرة' : 'Leave'}</span>
                      </button>
                    </div>
                  );
                })()}
              </div>
            )}
          </div>
        </div>
      )}

      {/* === AUTO-FULLSCREEN ROTATE FALLBACK PROMPT === */}
      {fsPromptNeeded && !isFullscreen && (
        <div className="fixed top-14 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 bg-[#171411]/95 border border-[#d4a94d] rounded-full px-3 py-1.5 shadow-xl">
          <button
            onClick={() => void requestFullscreenSafe(true)}
            className="flex items-center gap-1.5 text-xs font-bold text-[#fde68a]"
          >
            <Maximize2 className="w-3.5 h-3.5" />
            <span>{isAr ? 'اضغط لتفعيل ملء الشاشة' : 'Tap for Fullscreen'}</span>
          </button>
          <button
            onClick={() => setFsPromptNeeded(false)}
            className="text-xs text-[#a8a29e] hover:text-white px-1"
            aria-label="Dismiss"
          >
            ×
          </button>
        </div>
      )}

      {/* === ACTIVE GAME HUD === */}
      {hud.phase !== 'title' && (
        <GameHUD
          hud={hud}
          lang={lang}
          muted={muted}
          minimapRef={minimapRef}
          controlGroupCounts={controlGroupCounts}
          gameSpeed={gameSpeed}
          buildDrawerSignal={buildDrawerSignal}
          isFullscreen={isFullscreen}
          onToggleFullscreen={toggleFullscreen}
          lanPingMs={hud.isMultiplayer ? lanPingMs : null}
          onLanRematch={() => {
            if (hud.isMultiplayer) {
              lanClientRef.current.send({ type: 'rematch' });
              engineRef.current.isMultiplayer = false;
              engineRef.current.phase = 'title';
              setLanOpen(true);
              syncHud();
            }
          }}
          onCycleGameSpeed={() => {
            setGameSpeed((s) => (s === 1 ? 1.5 : s === 1.5 ? 2 : 1));
            sfx.click();
          }}
          onZoomIn={() => {
            camRef.current.zoom = Math.min(1.85, camRef.current.zoom * 1.18);
          }}
          onZoomOut={() => {
            camRef.current.zoom = Math.max(0.45, camRef.current.zoom * 0.85);
          }}
          onCancelQueueItem={(buildingId: number, index: number) => {
            const eng = engineRef.current;
            if (eng.isMultiplayer) {
              lanClientRef.current.sendCmd({ type: 'cancel_queue', buildingId, index });
              sfx.click();
            } else {
              eng.cancelQueueItem(eng.localTeam, buildingId, index);
            }
            syncHud();
          }}
          onToggleTownBell={(buildingId: number) => {
            const eng = engineRef.current;
            if (eng.isMultiplayer) {
              lanClientRef.current.sendCmd({ type: 'town_bell', buildingId });
              sfx.bell();
            } else {
              eng.toggleTownBell(buildingId, eng.localTeam);
            }
            syncHud();
          }}
          onUngarrisonAll={(buildingId: number) => {
            dispatchAction.ungarrison(buildingId);
            syncHud();
          }}
          onDemolishBuilding={(buildingId: number) => {
            dispatchAction.demolishBuilding(buildingId);
            syncHud();
          }}
          onToggleAutoReseedFarms={() => {
            const eng = engineRef.current;
            if (eng.isMultiplayer) {
              lanClientRef.current.sendCmd({ type: 'auto_reseed' });
              sfx.click();
            } else {
              eng.toggleAutoReseedFarms(eng.localTeam);
            }
            syncHud();
          }}
          onReturnToTitle={() => {
            const eng = engineRef.current;
            if (eng.isMultiplayer) {
              lanClientRef.current.send({ type: 'leave_room' });
              lanSlotKeyRef.current = null;
              setLanRoom(null);
              setLanTeam(null);
              setLanFaction(null);
              setLanSlotKey(null);
            }
            eng.reset(
              difficulty,
              false,
              gameMode,
              aiAggression,
              playerCiv,
              enemyCiv,
              campaignChapter,
              mapType,
              matchFormat,
              undefined,
              null,
              undefined,
              mapSize,
              matchRules,
              aiPersonality
            );
            controlGroupsRef.current = [[], [], [], [], []];
            setControlGroupCounts([0, 0, 0, 0, 0]);
            syncHud();
          }}
          onControlGroupClick={handleControlGroupClick}
          onSaveGame={handleSaveGame}
          onJumpToLastAlert={() => {
            const pos = engineRef.current.lastAlertPos;
            if (pos) {
              focusOnTile(pos.x, pos.y);
              sfx.click();
            }
          }}
          onUpgradeConnectedWalls={(wallId: number) => {
            const eng = engineRef.current;
            if (eng.isMultiplayer) {
              lanClientRef.current.sendCmd({ type: 'upgrade_walls', wallId });
              sfx.build();
            } else {
              eng.upgradeConnectedWalls(eng.localTeam, wallId);
            }
            syncHud();
          }}
          onRepairConnectedWalls={(wallId: number) => {
            const eng = engineRef.current;
            if (eng.isMultiplayer) {
              lanClientRef.current.sendCmd({ type: 'repair_walls', wallId });
              sfx.command();
            } else {
              eng.repairConnectedWalls(eng.localTeam, wallId);
            }
            syncHud();
          }}
          onToggleLang={() => setLang((l) => (l === 'ar' ? 'en' : 'ar'))}
          onToggleMute={() => setMuted((m) => !m)}
          onTogglePause={() => {
            const eng = engineRef.current;
            eng.phase = eng.phase === 'paused' ? 'playing' : 'paused';
            syncHud();
          }}
          onRestart={() =>
            startNewGame(
              difficulty,
              hud.gameMode,
              aiAggression,
              playerCiv,
              enemyCiv,
              hud.campaignId || campaignChapter,
              hud.mapType,
              hud.matchFormat,
              activeCustomMapRef.current,
              hud.mapSize,
              hud.matchRules,
              hud.aiPersonality
            )
          }
          onToggleAutoScout={() => {
            const eng = engineRef.current;
            const ids = Array.from(eng.selectedUnitIds);
            if (eng.isMultiplayer) {
              lanClientRef.current.sendCmd({ type: 'auto_scout', unitIds: ids });
              sfx.click();
            } else {
              eng.toggleAutoScout(ids, eng.localTeam);
            }
            syncHud();
          }}
          onActivateGeneralAbility={(unitId: number) => {
            const eng = engineRef.current;
            if (eng.isMultiplayer) {
              lanClientRef.current.sendCmd({ type: 'general_ability', unitId });
              sfx.ability();
            } else {
              eng.activateGeneralAbility(unitId, eng.localTeam);
            }
            syncHud();
          }}
          onSetFormation={(formation: FormationType) => {
            const eng = engineRef.current;
            eng.currentFormation = formation;
            if (eng.isMultiplayer) {
              lanClientRef.current.sendCmd({
                type: 'set_formation',
                unitIds: Array.from(eng.selectedUnitIds),
                formation,
              });
              sfx.click();
            } else {
              eng.setFormation(formation);
            }
            syncHud();
          }}
          onOrganizeArmy={() => {
            const eng = engineRef.current;
            const ids = Array.from(eng.selectedUnitIds);
            eng.currentFormation = 'layered';
            if (eng.isMultiplayer) {
              lanClientRef.current.sendCmd({ type: 'organize_army', unitIds: ids });
              sfx.command();
            } else {
              eng.organizeArmy(ids, eng.localFaction || eng.localTeam);
            }
            syncHud();
          }}
          onToggleUnitTactic={(tactic) => {
            const eng = engineRef.current;
            const ids = Array.from(eng.selectedUnitIds);
            if (eng.isMultiplayer) {
              lanClientRef.current.sendCmd({ type: 'toggle_unit_tactic', unitIds: ids, tactic });
              sfx.click();
            } else {
              eng.toggleUnitTactic(ids, tactic, eng.localFaction || eng.localTeam);
            }
            syncHud();
          }}
          onVolleyFire={() => {
            const eng = engineRef.current;
            const ids = Array.from(eng.selectedUnitIds);
            if (eng.isMultiplayer) {
              lanClientRef.current.sendCmd({ type: 'volley_fire', unitIds: ids });
              sfx.horn();
            } else {
              eng.triggerVolleyFire(ids, eng.localFaction || eng.localTeam);
            }
            syncHud();
          }}
          onNextCampaignChapter={(nextId: CampaignId) => {
            setCampaignChapter(nextId);
            startNewGame(difficulty, 'campaign', aiAggression, playerCiv, enemyCiv, nextId);
          }}
          onToggleDragSelect={() => {
            engineRef.current.dragSelectMode = !engineRef.current.dragSelectMode;
            syncHud();
          }}
          onSetCommandMode={(mode: CommandMode) => {
            const eng = engineRef.current;
            eng.placingBuilding = null;
            eng.placingWallAttachment = null;
            eng.commandMode = eng.commandMode === mode ? 'none' : mode;
            syncHud();
          }}
          onSelectDragShape={(shape: DragShape) => {
            const eng = engineRef.current;
            eng.placingBuilding = null;
            eng.placingWallAttachment = null;
            if (eng.commandMode === 'drag_line' && eng.dragShape === shape) {
              eng.commandMode = 'none';
            } else {
              eng.setDragShape(shape);
              eng.commandMode = 'drag_line';
            }
            syncHud();
          }}
          onHoldPosition={() => {
            const eng = engineRef.current;
            dispatchAction.hold(Array.from(eng.selectedUnitIds));
            eng.commandMode = 'none';
            syncHud();
          }}
          onClearSelection={() => {
            const eng = engineRef.current;
            eng.selectedUnitIds.clear();
            eng.selectedBuildingId = null;
            eng.commandMode = 'none';
            syncHud();
          }}
          onStartPlaceBuilding={(type: BuildingType | null) => {
            const eng = engineRef.current;
            eng.placingBuilding = type;
            eng.placingWallAttachment = null;
            eng.commandMode = 'none';
            syncHud();
          }}
          onStartPlaceAttachment={(type: WallAttachmentType | null) => {
            const eng = engineRef.current;
            eng.placingWallAttachment = type;
            eng.placingBuilding = null;
            eng.commandMode = 'none';
            syncHud();
          }}
          onAttachToSelectedWall={(type: WallAttachmentType) => {
            const eng = engineRef.current;
            if (eng.selectedBuildingId !== null) {
              dispatchAction.attachWall(eng.selectedBuildingId, type);
              syncHud();
            }
          }}
          onToggleGateManual={(wallId: number) => {
            const eng = engineRef.current;
            if (eng.isMultiplayer) {
              lanClientRef.current.sendCmd({ type: 'toggle_gate', wallId });
              sfx.click();
            } else {
              eng.toggleGateManual(wallId, eng.localTeam);
            }
            syncHud();
          }}
          onSetGateAuto={(wallId: number) => {
            const eng = engineRef.current;
            if (eng.isMultiplayer) {
              lanClientRef.current.sendCmd({ type: 'set_gate_auto', wallId });
              sfx.click();
            } else {
              eng.setGateAuto(wallId, eng.localTeam);
            }
            syncHud();
          }}
          onQueueUnit={(buildingId: number, unit: UnitType) => {
            const eng = engineRef.current;
            if (eng.isMultiplayer) {
              lanClientRef.current.sendCmd({ type: 'queue_unit', buildingId, unitType: unit });
              sfx.click();
            } else {
              eng.queueUnit(eng.localTeam, buildingId, unit);
            }
            syncHud();
          }}
          onQueueGeneral={(buildingId: number, general: GeneralId) => {
            const eng = engineRef.current;
            if (eng.isMultiplayer) {
              lanClientRef.current.sendCmd({ type: 'queue_general', buildingId, generalId: general });
              sfx.click();
            } else {
              eng.queueGeneral(eng.localTeam, buildingId, general);
            }
            syncHud();
          }}
          onResearchTech={(buildingId: number, tech: TechId) => {
            const eng = engineRef.current;
            if (eng.isMultiplayer) {
              lanClientRef.current.sendCmd({ type: 'research_tech', buildingId, techId: tech });
              sfx.click();
            } else {
              eng.researchTech(eng.localTeam, buildingId, tech);
            }
            syncHud();
          }}
          onUpgradeBuilding={(buildingId: number) => {
            const eng = engineRef.current;
            if (eng.isMultiplayer) {
              lanClientRef.current.sendCmd({ type: 'upgrade_building', buildingId });
              sfx.build();
            } else {
              eng.upgradeBuilding(eng.localTeam, buildingId);
            }
            syncHud();
          }}
          onAdvanceAge={() => {
            const eng = engineRef.current;
            if (eng.isMultiplayer) {
              lanClientRef.current.sendCmd({ type: 'advance_age' });
              sfx.horn();
            } else {
              eng.advanceAge(eng.localTeam);
            }
            syncHud();
          }}
          onMarketTrade={(res, mode) => {
            const eng = engineRef.current;
            if (eng.isMultiplayer) {
              lanClientRef.current.sendCmd({ type: 'market_trade', res, mode });
              sfx.click();
            } else {
              eng.marketTrade(eng.localTeam, res, mode);
            }
            syncHud();
          }}
          onDisembarkSiege={(towerId: number) => {
            dispatchAction.disembarkSiege(towerId);
            syncHud();
          }}
          onLayTrap={() => {
            const eng = engineRef.current;
            const firstId = Array.from(eng.selectedUnitIds)[0];
            const u = firstId ? eng.getUnit(firstId) : undefined;
            if (u) {
              if (eng.isMultiplayer) {
                lanClientRef.current.sendCmd({ type: 'lay_trap', unitId: u.id });
                sfx.build();
              } else {
                eng.placeTrapAtUnit(eng.localTeam, u.x, u.y);
              }
              syncHud();
            }
          }}
          onMinimapClick={handleMinimapClick}
          onSelectIdleWorker={() => {
            const eng = engineRef.current;
            const idle = eng.getIdleWorkers();
            if (idle.length === 0) {
              eng.alert('لا يوجد عمال خاملون حالياً', 'No idle workers right now');
              syncHud();
              return;
            }
            const w = idle[idleCycleRef.current % idle.length];
            idleCycleRef.current += 1;
            eng.selectedBuildingId = null;
            eng.selectedUnitIds.clear();
            eng.selectedUnitIds.add(w.id);
            focusOnTile(w.x, w.y);
            sfx.click();
            syncHud();
          }}
          onSelectAllArmy={() => {
            const eng = engineRef.current;
            const ids = eng.getArmyUnitIds();
            if (ids.length === 0) {
              eng.alert('لا توجد وحدات جيش بعد', 'No army units recruited yet');
              syncHud();
              return;
            }
            eng.selectedBuildingId = null;
            eng.selectedUnitIds.clear();
            for (const id of ids) eng.selectedUnitIds.add(id);
            const first = eng.getUnit(ids[0]);
            if (first) focusOnTile(first.x, first.y);
            sfx.click();
            syncHud();
          }}
          onCycleProductionBuilding={() => {
            const eng = engineRef.current;
            const list = eng.getProductionBuildings();
            if (list.length === 0) return;
            const b = list[prodCycleRef.current % list.length];
            prodCycleRef.current += 1;
            eng.selectedUnitIds.clear();
            eng.selectedBuildingId = b.id;
            focusOnTile(b.tileX + b.size * 0.5, b.tileY + b.size * 0.5);
            sfx.click();
            syncHud();
          }}
          onSendExtraWorker={(buildingId: number) => {
            const eng = engineRef.current;
            if (eng.isMultiplayer) {
              lanClientRef.current.sendCmd({ type: 'extra_worker', buildingId });
              sfx.command();
            } else {
              eng.sendExtraWorkerToBuilding(buildingId, eng.localTeam);
            }
            syncHud();
          }}
          onSetSmartAutoEconomy={(enabled, plan) => {
            const eng = engineRef.current;
            if (eng.isMultiplayer) {
              lanClientRef.current.sendCmd({ type: 'set_auto_economy', enabled, plan });
              sfx.click();
            } else {
              eng.setSmartAutoEconomy(enabled, plan, eng.localFaction || eng.localTeam, true);
            }
            syncHud();
          }}
          queueMode={queueMode}
          onToggleQueueMode={() => {
            setQueueMode((q) => !q);
            sfx.click();
          }}
          onClearWaypoints={() => {
            dispatchAction.clearWaypoints(Array.from(engineRef.current.selectedUnitIds));
            syncHud();
          }}
          onSetAutoRecruit={(buildingId: number, unitType: UnitType | null) => {
            dispatchAction.setAutoRecruit(buildingId, unitType);
            syncHud();
          }}
        />
      )}

      {/* === INTERACTIVE CUSTOM MAP EDITOR === */}
      {mapEditorOpen && (
        <MapEditor
          lang={lang}
          savedMaps={savedCustomMaps}
          initialMap={editingCustomMap}
          onSavedMapsChange={(nextMaps) => {
            setSavedCustomMaps(nextMaps);
            if (selectedCustomMapId && !nextMaps.some((m) => m.id === selectedCustomMapId)) {
              setSelectedCustomMapId(null);
            }
          }}
          onPlayMap={(cm) => {
            setSelectedCustomMapId(cm.id);
            setMapEditorOpen(false);
            const targetMode = gameMode === 'campaign' ? 'classic' : gameMode;
            if (gameMode === 'campaign') setGameMode('classic');
            startNewGame(
              difficulty,
              targetMode,
              aiAggression,
              playerCiv,
              enemyCiv,
              campaignChapter,
              biomeToMapType(cm.biome),
              matchFormat,
              cm
            );
          }}
          onClose={() => setMapEditorOpen(false)}
        />
      )}
    </div>
  );
}

