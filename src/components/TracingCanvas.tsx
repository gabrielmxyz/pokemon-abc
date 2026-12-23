import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import {
  Eraser,
  Play,
  Square,
  Star,
  Trash2,
  CheckCircle2,
  ArrowRight,
  Pencil,
} from 'lucide-react';
import {
  CRAYON_PALETTE,
  type PokemonAlphabetEntry,
} from '../data/pokemonAlphabet';
import {
  GUIDE_LINES,
  getLetterStrokes,
  getStrokeLength,
  samplePointOnStroke,
  type Point,
} from '../data/letterPaths';

const COVERAGE_THRESHOLD = 65;
const MASK_SIZE = 200;

interface RecordedSegment {
  from: Point;
  to: Point;
  color: string;
  isEraser: boolean;
}

interface BurstParticle {
  id: number;
  tx: string;
  ty: string;
  rot: string;
  color: string;
  size: number;
}

interface TracingCanvasProps {
  entry: PokemonAlphabetEntry;
  isUppercase: boolean;
  isCaseComplete: boolean;
  upperDone: boolean;
  lowerDone: boolean;
  selectedCrayon: string;
  hintTrigger: number;
  clearTrigger: number;
  canGoNext: boolean;
  onCaseChange: (isUpper: boolean) => void;
  onSelectCrayon: (hex: string) => void;
  onCompleteCase: (coverage: number) => void;
  onNextLetter: () => void;
}

function makeBurstParticles(seedColor: string): BurstParticle[] {
  const colors = ['#f59e0b', '#fbbf24', '#10b981', '#0284c7', '#e11d48', seedColor];
  return Array.from({ length: 16 }, (_, i) => {
    const angle = (Math.PI * 2 * i) / 16 + (i % 2 === 0 ? 0.1 : -0.1);
    const radius = 85 + (i % 3) * 38;
    return {
      id: i,
      tx: `${Math.round(Math.cos(angle) * radius)}px`,
      ty: `${Math.round(Math.sin(angle) * radius)}px`,
      rot: `${(i % 2 === 0 ? 1 : -1) * (120 + i * 18)}deg`,
      color: colors[i % colors.length],
      size: i % 3 === 0 ? 22 : 16,
    };
  });
}

export function TracingCanvas({
  entry,
  isUppercase,
  isCaseComplete,
  upperDone,
  lowerDone,
  selectedCrayon,
  hintTrigger,
  clearTrigger,
  canGoNext,
  onCaseChange,
  onSelectCrayon,
  onCompleteCase,
  onNextLetter,
}: TracingCanvasProps) {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const guideCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const inkCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const hintCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const maskDataRef = useRef<Uint8ClampedArray | null>(null);
  const maskTotalRef = useRef<number>(0);
  const userMaskCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const segmentsRef = useRef<RecordedSegment[]>([]);
  const isDrawingRef = useRef<boolean>(false);
  const lastNormPtRef = useRef<Point | null>(null);
  const lastEvalTimeRef = useRef<number>(0);
  const rewardedThisTraceRef = useRef<boolean>(false);
  const hintRafRef = useRef<number | null>(null);
  const canvasSizeRef = useRef<{ w: number; h: number }>({ w: 460, h: 460 });

  const [tool, setTool] = useState<'crayon' | 'eraser'>('crayon');
  const [coverage, setCoverage] = useState<number>(0);
  const [justEarned, setJustEarned] = useState<boolean>(false);
  const [isHintPlaying, setIsHintPlaying] = useState<boolean>(false);
  const [burstKey, setBurstKey] = useState<number>(0);
  const [burstParticles, setBurstParticles] = useState<BurstParticle[]>([]);

  const glyphChar = isUppercase ? entry.letter.toUpperCase() : entry.letter.toLowerCase();
  const hasDescender = !isUppercase && ['g', 'j', 'p', 'q', 'y'].includes(glyphChar);

  const getStrokes = useCallback(
    () => getLetterStrokes(entry.letter, isUppercase),
    [entry.letter, isUppercase]
  );

  // Stop any running animated stroke hint
  const stopHint = useCallback(() => {
    if (hintRafRef.current !== null) {
      window.cancelAnimationFrame(hintRafRef.current);
      hintRafRef.current = null;
    }
    const hc = hintCanvasRef.current;
    if (hc) {
      const ctx = hc.getContext('2d');
      if (ctx) {
        ctx.clearRect(0, 0, hc.width, hc.height);
      }
    }
    setIsHintPlaying(false);
  }, []);

  // Build logical offscreen coverage mask
  const rebuildCoverageMask = useCallback(() => {
    const strokes = getStrokes();
    const maskCanvas = document.createElement('canvas');
    maskCanvas.width = MASK_SIZE;
    maskCanvas.height = MASK_SIZE;
    const mctx = maskCanvas.getContext('2d');
    if (!mctx) return;

    mctx.clearRect(0, 0, MASK_SIZE, MASK_SIZE);
    mctx.strokeStyle = '#ffffff';
    mctx.lineWidth = MASK_SIZE * 0.1;
    mctx.lineCap = 'round';
    mctx.lineJoin = 'round';

    for (const stroke of strokes) {
      mctx.beginPath();
      if (stroke.length === 1) {
        mctx.moveTo(stroke[0][0] * MASK_SIZE, stroke[0][1] * MASK_SIZE);
        mctx.lineTo(stroke[0][0] * MASK_SIZE + 0.5, stroke[0][1] * MASK_SIZE);
      } else {
        stroke.forEach(([nx, ny], idx) => {
          if (idx === 0) mctx.moveTo(nx * MASK_SIZE, ny * MASK_SIZE);
          else mctx.lineTo(nx * MASK_SIZE, ny * MASK_SIZE);
        });
      }
      mctx.stroke();
    }

    const imgData = mctx.getImageData(0, 0, MASK_SIZE, MASK_SIZE).data;
    let total = 0;
    for (let i = 3; i < imgData.length; i += 4) {
      if (imgData[i] > 120) total++;
    }
    maskDataRef.current = imgData;
    maskTotalRef.current = Math.max(total, 1);

    const userMask = document.createElement('canvas');
    userMask.width = MASK_SIZE;
    userMask.height = MASK_SIZE;
    userMaskCanvasRef.current = userMask;
  }, [getStrokes]);

  // Draw the static handwriting guide lines & dashed glyph
  const renderGuideLayer = useCallback(() => {
    const canvas = guideCanvasRef.current;
    if (!canvas) return;
    const { w, h } = canvasSizeRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.round(w * dpr));
    canvas.height = Math.max(1, Math.round(h * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    const padX = w * 0.08;
    const lineRight = w - padX;

    // Subtle primary-school handwriting lines
    const drawRule = (yNorm: number, color: string, dash: number[] = []) => {
      const y = yNorm * h;
      ctx.save();
      ctx.beginPath();
      ctx.setLineDash(dash);
      ctx.strokeStyle = color;
      ctx.lineWidth = yNorm === GUIDE_LINES.base ? 2 : 1.5;
      ctx.moveTo(padX, y);
      ctx.lineTo(lineRight, y);
      ctx.stroke();
      ctx.restore();
    };

    drawRule(GUIDE_LINES.top, '#dbeafe');
    drawRule(GUIDE_LINES.mid, '#cbd5e1', [8, 8]);
    drawRule(GUIDE_LINES.base, '#94a3b8');
    if (hasDescender) {
      drawRule(GUIDE_LINES.desc, '#e2e8f0', [5, 7]);
    }

    const strokes = getStrokes();
    const scale = Math.min(w, h);
    const offsetX = (w - scale) / 2;
    const offsetY = (h - scale) / 2;
    const mapX = (nx: number) => offsetX + nx * scale;
    const mapY = (ny: number) => offsetY + ny * scale;

    // Wide soft track silhouette
    ctx.save();
    ctx.strokeStyle = '#f1f5f9';
    ctx.lineWidth = scale * 0.115;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const stroke of strokes) {
      ctx.beginPath();
      if (stroke.length === 1) {
        ctx.moveTo(mapX(stroke[0][0]), mapY(stroke[0][1]));
        ctx.lineTo(mapX(stroke[0][0]) + 0.5, mapY(stroke[0][1]));
      } else {
        stroke.forEach(([nx, ny], idx) => {
          if (idx === 0) ctx.moveTo(mapX(nx), mapY(ny));
          else ctx.lineTo(mapX(nx), mapY(ny));
        });
      }
      ctx.stroke();
    }
    ctx.restore();

    // Crisp dashed center guide glyph
    ctx.save();
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = Math.max(3, scale * 0.011);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.setLineDash([scale * 0.025, scale * 0.024]);
    for (const stroke of strokes) {
      ctx.beginPath();
      if (stroke.length === 1) {
        ctx.moveTo(mapX(stroke[0][0]), mapY(stroke[0][1]));
        ctx.lineTo(mapX(stroke[0][0]) + 0.5, mapY(stroke[0][1]));
      } else {
        stroke.forEach(([nx, ny], idx) => {
          if (idx === 0) ctx.moveTo(mapX(nx), mapY(ny));
          else ctx.lineTo(mapX(nx), mapY(ny));
        });
      }
      ctx.stroke();
    }
    ctx.restore();

    // Numbered start-point markers for each stroke (nudge later badges along their stroke if they overlap)
    const r = Math.max(10, scale * 0.028);
    const minDistPx = r * 2.45;
    const minDistNorm = minDistPx / Math.max(scale, 1);
    const placedMarkers: { sIdx: number; sx: number; sy: number }[] = [];

    strokes.forEach((stroke, sIdx) => {
      if (!stroke.length) return;
      let markerPt = stroke[0];
      const totalLen = getStrokeLength(stroke);
      const maxAdvance = totalLen * 0.45;
      const isTooClose = (pt: Point) => {
        const px = mapX(pt[0]);
        const py = mapY(pt[1]);
        return placedMarkers.some((m) => Math.hypot(px - m.sx, py - m.sy) < minDistPx);
      };

      if (isTooClose(markerPt) && totalLen > 0.001) {
        const step = Math.max(0.005, minDistNorm * 0.1);
        for (let d = step; d <= maxAdvance; d += step) {
          const candidate = samplePointOnStroke(stroke, d);
          if (!isTooClose(candidate)) {
            markerPt = candidate;
            break;
          }
          markerPt = candidate;
        }
      }

      placedMarkers.push({
        sIdx,
        sx: mapX(markerPt[0]),
        sy: mapY(markerPt[1]),
      });
    });

    // Draw in reverse order so marker 1 stays crisp and on top
    for (let i = placedMarkers.length - 1; i >= 0; i--) {
      const { sIdx, sx, sy } = placedMarkers[i];
      ctx.save();
      ctx.beginPath();
      ctx.fillStyle = sIdx === 0 ? '#0284c7' : '#ffffff';
      ctx.strokeStyle = sIdx === 0 ? '#0284c7' : '#94a3b8';
      ctx.lineWidth = 2;
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = sIdx === 0 ? '#ffffff' : '#475569';
      ctx.font = `700 ${Math.round(r * 1.15)}px "Outfit", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(sIdx + 1), sx, sy + 0.5);
      ctx.restore();
    }
  }, [getStrokes, hasDescender]);

  // Draw one normalized segment onto visible ink canvas
  const drawVisibleSegment = useCallback((seg: RecordedSegment) => {
    const canvas = inkCanvasRef.current;
    if (!canvas) return;
    const { w, h } = canvasSizeRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const scale = Math.min(w, h);
    const offsetX = (w - scale) / 2;
    const offsetY = (h - scale) / 2;
    const x1 = offsetX + seg.from[0] * scale;
    const y1 = offsetY + seg.from[1] * scale;
    const x2 = offsetX + seg.to[0] * scale;
    const y2 = offsetY + seg.to[1] * scale;

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (seg.isEraser) {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.strokeStyle = 'rgba(0,0,0,1)';
      ctx.lineWidth = scale * 0.11;
    } else {
      ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = seg.color;
      ctx.lineWidth = scale * 0.088;
    }
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2 === x1 && y2 === y1 ? x2 + 0.5 : x2, y2);
    ctx.stroke();
    ctx.restore();
  }, []);

  // Re-render ink canvas on resize preserving user drawing
  const renderInkLayer = useCallback(() => {
    const canvas = inkCanvasRef.current;
    if (!canvas) return;
    const { w, h } = canvasSizeRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.round(w * dpr));
    canvas.height = Math.max(1, Math.round(h * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    for (const seg of segmentsRef.current) {
      drawVisibleSegment(seg);
    }

    const hc = hintCanvasRef.current;
    if (hc) {
      hc.width = Math.max(1, Math.round(w * dpr));
      hc.height = Math.max(1, Math.round(h * dpr));
      const hctx = hc.getContext('2d');
      hctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
  }, [drawVisibleSegment]);

  // Draw one segment into logical hit-mask canvas
  const drawMaskSegment = useCallback((seg: RecordedSegment) => {
    const um = userMaskCanvasRef.current;
    if (!um) return;
    const mctx = um.getContext('2d');
    if (!mctx) return;

    mctx.save();
    mctx.lineCap = 'round';
    mctx.lineJoin = 'round';
    if (seg.isEraser) {
      mctx.globalCompositeOperation = 'destination-out';
      mctx.strokeStyle = 'rgba(0,0,0,1)';
      mctx.lineWidth = MASK_SIZE * 0.12;
    } else {
      mctx.globalCompositeOperation = 'source-over';
      mctx.strokeStyle = '#ffffff';
      mctx.lineWidth = MASK_SIZE * 0.118;
    }
    mctx.beginPath();
    mctx.moveTo(seg.from[0] * MASK_SIZE, seg.from[1] * MASK_SIZE);
    mctx.lineTo(
      seg.to[0] * MASK_SIZE + (seg.to[0] === seg.from[0] && seg.to[1] === seg.from[1] ? 0.5 : 0),
      seg.to[1] * MASK_SIZE
    );
    mctx.stroke();
    mctx.restore();
  }, []);

  // Measure coverage percentage inside the target guide mask
  const evaluateCoverage = useCallback(() => {
    const maskData = maskDataRef.current;
    const total = maskTotalRef.current;
    const um = userMaskCanvasRef.current;
    if (!maskData || !total || !um) return 0;
    const uctx = um.getContext('2d');
    if (!uctx) return 0;

    const userData = uctx.getImageData(0, 0, MASK_SIZE, MASK_SIZE).data;
    let covered = 0;
    for (let i = 3; i < maskData.length; i += 4) {
      if (maskData[i] > 120 && userData[i] > 100) {
        covered++;
      }
    }

    // Scale gently so reaching ~62% raw overlap feels like a rich 65%+ completion
    const pct = Math.min(100, Math.round((covered / total) * 100));
    setCoverage(pct);

    if (pct >= COVERAGE_THRESHOLD && !rewardedThisTraceRef.current) {
      rewardedThisTraceRef.current = true;
      setJustEarned(true);
      setBurstParticles(makeBurstParticles(selectedCrayon));
      setBurstKey((k) => k + 1);
      onCompleteCase(pct);
    }
    return pct;
  }, [onCompleteCase, selectedCrayon]);

  // Clear drawing board
  const clearCanvas = useCallback(() => {
    stopHint();
    segmentsRef.current = [];
    rewardedThisTraceRef.current = false;
    setCoverage(0);
    setJustEarned(false);
    const ink = inkCanvasRef.current;
    if (ink) {
      const ctx = ink.getContext('2d');
      ctx?.clearRect(0, 0, ink.width, ink.height);
    }
    const um = userMaskCanvasRef.current;
    if (um) {
      const uctx = um.getContext('2d');
      uctx?.clearRect(0, 0, um.width, um.height);
    }
  }, [stopHint]);

  // Play animated stroke hint beacon
  const startHint = useCallback(() => {
    stopHint();
    const hc = hintCanvasRef.current;
    if (!hc) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const strokes = getStrokes();
    const lengths = strokes.map(getStrokeLength);
    const { w, h } = canvasSizeRef.current;
    const scale = Math.min(w, h);
    const offsetX = (w - scale) / 2;
    const offsetY = (h - scale) / 2;
    const mapX = (nx: number) => offsetX + nx * scale;
    const mapY = (ny: number) => offsetY + ny * scale;

    if (prefersReduced) {
      const ctx = hc.getContext('2d');
      if (!ctx) return;
      ctx.clearRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(2, 132, 199, 0.55)';
      ctx.lineWidth = scale * 0.045;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (const stroke of strokes) {
        ctx.beginPath();
        stroke.forEach(([nx, ny], idx) => {
          if (idx === 0) ctx.moveTo(mapX(nx), mapY(ny));
          else ctx.lineTo(mapX(nx), mapY(ny));
        });
        ctx.stroke();
      }
      setIsHintPlaying(true);
      return;
    }

    setIsHintPlaying(true);
    let strokeIndex = 0;
    let strokeStart = performance.now();
    const speed = 0.42; // normalized units per second

    const step = (now: number) => {
      const ctx = hc.getContext('2d');
      if (!ctx) return;
      ctx.clearRect(0, 0, w, h);

      const stroke = strokes[strokeIndex];
      const len = lengths[strokeIndex];
      const durationMs = Math.max(480, (len / speed) * 1000);
      const elapsed = now - strokeStart;
      const t = Math.min(1, elapsed / durationMs);
      const dist = t * len;

      // Draw completed strokes softly
      ctx.save();
      ctx.strokeStyle = 'rgba(2, 132, 199, 0.25)';
      ctx.lineWidth = scale * 0.048;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (let i = 0; i < strokeIndex; i++) {
        ctx.beginPath();
        strokes[i].forEach(([nx, ny], idx) => {
          if (idx === 0) ctx.moveTo(mapX(nx), mapY(ny));
          else ctx.lineTo(mapX(nx), mapY(ny));
        });
        ctx.stroke();
      }

      // Draw active trail up to beacon position
      const beacon = samplePointOnStroke(stroke, dist);
      ctx.strokeStyle = 'rgba(2, 132, 199, 0.65)';
      ctx.beginPath();
      const samples = 24;
      for (let i = 0; i <= samples; i++) {
        const p = samplePointOnStroke(stroke, (dist * i) / samples);
        if (i === 0) ctx.moveTo(mapX(p[0]), mapY(p[1]));
        else ctx.lineTo(mapX(p[0]), mapY(p[1]));
      }
      ctx.stroke();

      // Draw bright animated beacon dot
      const bx = mapX(beacon[0]);
      const by = mapY(beacon[1]);
      ctx.fillStyle = 'rgba(245, 158, 11, 0.28)';
      ctx.beginPath();
      ctx.arc(bx, by, scale * 0.056, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#0284c7';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(bx, by, scale * 0.03, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      if (t < 1) {
        hintRafRef.current = window.requestAnimationFrame(step);
      } else if (strokeIndex < strokes.length - 1) {
        strokeIndex++;
        strokeStart = now + 220;
        hintRafRef.current = window.requestAnimationFrame(step);
      } else {
        hintRafRef.current = null;
        window.setTimeout(() => {
          if (hintRafRef.current === null) {
            ctx.clearRect(0, 0, w, h);
            setIsHintPlaying(false);
          }
        }, 450);
      }
    };

    hintRafRef.current = window.requestAnimationFrame(step);
  }, [getStrokes, stopHint]);

  // Reset pad whenever letter or case changes
  useEffect(() => {
    stopHint();
    segmentsRef.current = [];
    rewardedThisTraceRef.current = false;
    setCoverage(0);
    setJustEarned(false);
    setTool('crayon');
    rebuildCoverageMask();
    renderGuideLayer();
    renderInkLayer();
  }, [entry.letter, isUppercase, rebuildCoverageMask, renderGuideLayer, renderInkLayer, stopHint]);

  // Respond to external keyboard Clear shortcut
  useEffect(() => {
    if (clearTrigger > 0) {
      clearCanvas();
    }
  }, [clearTrigger, clearCanvas]);

  // Respond to external keyboard Hint shortcut
  useEffect(() => {
    if (hintTrigger > 0) {
      startHint();
    }
  }, [hintTrigger, startHint]);

  // ResizeObserver for crisp high-DPI canvas across mobile/tablet/desktop
  useEffect(() => {
    const el = wrapperRef.current;
    if (!el) return;

    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width < 20 || rect.height < 20) return;
      canvasSizeRef.current = { w: rect.width, h: rect.height };
      renderGuideLayer();
      renderInkLayer();
    };

    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    return () => {
      ro.disconnect();
      stopHint();
    };
  }, [renderGuideLayer, renderInkLayer, stopHint]);

  // Convert pointer event into normalized [0..1] square coordinates
  const toNormPoint = (e: ReactPointerEvent<HTMLCanvasElement>): Point => {
    const rect = e.currentTarget.getBoundingClientRect();
    const scale = Math.min(rect.width, rect.height);
    const offsetX = (rect.width - scale) / 2;
    const offsetY = (rect.height - scale) / 2;
    const nx = (e.clientX - rect.left - offsetX) / scale;
    const ny = (e.clientY - rect.top - offsetY) / scale;
    return [nx, ny];
  };

  const handlePointerDown = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    if (isHintPlaying) {
      stopHint();
    }
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = toNormPoint(e);
    isDrawingRef.current = true;
    lastNormPtRef.current = pt;

    const seg: RecordedSegment = {
      from: pt,
      to: pt,
      color: selectedCrayon,
      isEraser: tool === 'eraser',
    };
    segmentsRef.current.push(seg);
    drawVisibleSegment(seg);
    drawMaskSegment(seg);
    evaluateCoverage();
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current || !lastNormPtRef.current) return;
    e.preventDefault();
    const pt = toNormPoint(e);
    const seg: RecordedSegment = {
      from: lastNormPtRef.current,
      to: pt,
      color: selectedCrayon,
      isEraser: tool === 'eraser',
    };
    lastNormPtRef.current = pt;
    segmentsRef.current.push(seg);
    drawVisibleSegment(seg);
    drawMaskSegment(seg);

    const now = performance.now();
    if (now - lastEvalTimeRef.current > 90) {
      lastEvalTimeRef.current = now;
      evaluateCoverage();
    }
  };

  const handlePointerEnd = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;
    lastNormPtRef.current = null;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore if pointer already released
    }
    evaluateCoverage();
  };

  const progressVisualPct = Math.min(100, Math.round((coverage / COVERAGE_THRESHOLD) * 100));
  const starUnlocked = justEarned || isCaseComplete;

  return (
    <section
      aria-label={`Tracing pad for ${isUppercase ? 'uppercase' : 'lowercase'} letter ${glyphChar}`}
      className="flex h-full flex-col justify-between rounded-3xl border border-[#e2e8f0] bg-white p-4 sm:p-6"
    >
      {/* Studio Toolbar: Case Toggle + Hint + Eraser + Clear */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          className="inline-flex items-center rounded-xl bg-[#f1f5f9] p-1"
          role="group"
          aria-label="Letter case"
        >
          <button
            type="button"
            onClick={() => onCaseChange(true)}
            aria-pressed={isUppercase}
            className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-3.5 py-1.5 font-display text-sm font-bold transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0284c7] ${
              isUppercase
                ? 'bg-white text-[#0f172a] shadow-sm'
                : 'text-[#475569] hover:text-[#0f172a]'
            }`}
          >
            <span>ABC</span>
            {upperDone && (
              <Star className="h-3.5 w-3.5 text-[#f59e0b]" fill="#f59e0b" aria-label="completed" />
            )}
          </button>
          <button
            type="button"
            onClick={() => onCaseChange(false)}
            aria-pressed={!isUppercase}
            className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-3.5 py-1.5 font-display text-sm font-bold transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0284c7] ${
              !isUppercase
                ? 'bg-white text-[#0f172a] shadow-sm'
                : 'text-[#475569] hover:text-[#0f172a]'
            }`}
          >
            <span>abc</span>
            {lowerDone && (
              <Star className="h-3.5 w-3.5 text-[#f59e0b]" fill="#f59e0b" aria-label="completed" />
            )}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={isHintPlaying ? stopHint : startHint}
            className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3.5 py-2 text-sm font-bold transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0284c7] ${
              isHintPlaying
                ? 'border-[#0284c7] bg-[#e0f2fe] text-[#0369a1]'
                : 'border-[#e2e8f0] bg-[#f8fafc] text-[#0f172a] hover:border-[#94a3b8]'
            }`}
          >
            {isHintPlaying ? (
              <>
                <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                <span>Stop Hint</span>
              </>
            ) : (
              <>
                <Play className="h-4 w-4 text-[#0284c7]" aria-hidden="true" />
                <span>Show Hint</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setTool((t) => (t === 'eraser' ? 'crayon' : 'eraser'))}
            aria-pressed={tool === 'eraser'}
            className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3.5 py-2 text-sm font-bold transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0284c7] ${
              tool === 'eraser'
                ? 'border-[#e11d48] bg-[#fff1f2] text-[#be123c]'
                : 'border-[#e2e8f0] bg-[#f8fafc] text-[#0f172a] hover:border-[#94a3b8]'
            }`}
          >
            <Eraser className="h-4 w-4" aria-hidden="true" />
            <span>Eraser</span>
          </button>

          <button
            type="button"
            onClick={clearCanvas}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#e2e8f0] bg-[#f8fafc] px-3.5 py-2 text-sm font-bold text-[#475569] transition-colors hover:border-[#94a3b8] hover:text-[#0f172a] whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0284c7]"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            <span>Clear</span>
          </button>
        </div>
      </div>

      {/* Interactive HTML5 Tracing Stage */}
      <div
        ref={wrapperRef}
        className="relative mt-4 aspect-[4/3] w-full max-h-[440px] min-h-[280px] overflow-hidden rounded-2xl border border-[#e2e8f0] bg-[#fcfdff] select-none sm:aspect-[16/11]"
      >
        <canvas
          ref={guideCanvasRef}
          className="pointer-events-none absolute inset-0 h-full w-full"
          aria-hidden="true"
        />
        <canvas
          ref={inkCanvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerEnd}
          onPointerCancel={handlePointerEnd}
          role="img"
          aria-label={`Interactive canvas to trace ${isUppercase ? 'uppercase' : 'lowercase'} letter ${glyphChar}`}
          className={`absolute inset-0 h-full w-full touch-none ${
            tool === 'eraser' ? 'cursor-cell' : 'cursor-crosshair'
          }`}
        />
        <canvas
          ref={hintCanvasRef}
          className="pointer-events-none absolute inset-0 h-full w-full"
          aria-hidden="true"
        />

        {/* Star Burst Celebration Overlay */}
        {burstKey > 0 && justEarned && (
          <div
            key={burstKey}
            className="pointer-events-none absolute inset-0 overflow-hidden"
            aria-hidden="true"
          >
            {burstParticles.map((p) => (
              <span
                key={p.id}
                className="animate-burst-star absolute left-1/2 top-1/2"
                style={
                  {
                    '--tx': p.tx,
                    '--ty': p.ty,
                    '--rot': p.rot,
                    color: p.color,
                  } as React.CSSProperties
                }
              >
                <Star
                  style={{ width: p.size, height: p.size }}
                  fill="currentColor"
                />
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Multi-color Crayon Picker */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-4 border-t border-[#f1f5f9] pt-4">
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Crayon colors">
          <span className="mr-1 inline-flex items-center gap-1.5 text-xs font-bold text-[#475569]">
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Crayons</span>
          </span>
          {CRAYON_PALETTE.map((crayon) => {
            const active = tool === 'crayon' && selectedCrayon === crayon.hex;
            return (
              <button
                key={crayon.id}
                type="button"
                aria-label={`${crayon.label} crayon`}
                aria-pressed={active}
                title={crayon.label}
                onClick={() => {
                  onSelectCrayon(crayon.hex);
                  setTool('crayon');
                }}
                className={`flex h-11 w-11 items-center justify-center rounded-full border-2 transition-transform duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0284c7] focus-visible:ring-offset-2 ${
                  active
                    ? 'scale-110 border-[#0f172a] shadow-sm'
                    : 'border-transparent hover:scale-105'
                }`}
              >
                <span
                  className="h-8 w-8 rounded-full shadow-inner"
                  style={{ backgroundColor: crayon.hex }}
                  aria-hidden="true"
                />
              </button>
            );
          })}
        </div>

        {/* Forgiving Coverage Progress Bar & Star Reward */}
        <div className="flex min-w-[220px] flex-1 items-center gap-3 sm:max-w-xs">
          <div className="flex-1">
            <div className="mb-1 flex items-center justify-between text-xs font-bold">
              <span className={starUnlocked ? 'inline-flex items-center gap-1 text-[#059669]' : 'text-[#475569]'}>
                {starUnlocked ? (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{justEarned ? 'Star earned!' : 'Star collected'}</span>
                  </>
                ) : (
                  <span>Trace to earn a star</span>
                )}
              </span>
              <span className="font-mono tabular-nums text-[#0f172a]">
                {progressVisualPct}%
              </span>
            </div>
            <div
              className="h-3 w-full overflow-hidden rounded-full bg-[#e2e8f0]"
              role="progressbar"
              aria-valuenow={progressVisualPct}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Tracing progress toward star reward"
            >
              <div
                className={`h-full rounded-full transition-all duration-150 ${
                  starUnlocked ? 'bg-[#10b981]' : 'bg-[#0284c7]'
                }`}
                style={{ width: `${progressVisualPct}%` }}
              />
            </div>
          </div>

          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-colors ${
              starUnlocked ? 'bg-[#fef3c7]' : 'bg-[#f1f5f9]'
            } ${justEarned ? 'animate-star-pop' : ''}`}
            aria-hidden="true"
          >
            <Star
              className={`h-6 w-6 ${starUnlocked ? 'text-[#f59e0b]' : 'text-[#cbd5e1]'}`}
              fill={starUnlocked ? '#f59e0b' : 'none'}
            />
          </div>
        </div>
      </div>

      {/* Gentle Inline Next Letter Prompt when Star Earned */}
      {justEarned && canGoNext && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#ecfdf5] px-4 py-3 text-sm font-bold text-[#065f46]">
          <span>
            Great job tracing <strong>{glyphChar}</strong> for {entry.name}!
          </span>
          <button
            type="button"
            onClick={onNextLetter}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#059669] px-4 py-2 text-sm font-bold text-white transition-colors hover:bg-[#047857] whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#059669] focus-visible:ring-offset-2"
          >
            <span>Next Letter</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}
    </section>
  );
}
