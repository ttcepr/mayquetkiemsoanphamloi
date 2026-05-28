import React, { useState } from "react";
import {
  CheckCircle,
  Columns,
  Maximize2,
  Layers,
  Flame,
  Activity,
  AlertTriangle,
  RefreshCw,
  ChevronLeft,
  Sliders,
  Scissors,
  Scan,
  ZoomIn,
  Search,
  Eye,
  Type,
  FileSearch,
  Tag,
  Sparkles,
  ChevronRight
} from "lucide-react";
import { TransformWrapper, TransformComponent } from "react-zoom-pan-pinch";
import { DemoPreset, DefectItem, SystemStats } from "../types";

interface AnalysisStepProps {
  activePreset: DemoPreset;
  similarityScore: number;
  stats: SystemStats;
  defects: DefectItem[];
  masterImage: string;
  capturedImage: string; // original uncropped/uncut raw sheet

  viewMode: "side-by-side" | "split" | "overlay" | "heatmap";
  setViewMode: (v: "side-by-side" | "split" | "overlay" | "heatmap") => void;
  sliderPosition: number;
  setSliderPosition?: (v: number) => void;
  handleSplitMouseMove: (e: any) => void;
  containerRef: React.RefObject<HTMLDivElement | null>;
  overlayOpacity: number;
  setOverlayOpacity: (v: number) => void;
  heatmapImage: string;

  setZoomDefect: (defect: DefectItem) => void;
  setBlinkState: (state: "captured" | "master") => void;
  hoveredDefectId: string | null;
  setHoveredDefectId: (id: string | null) => void;

  // AI Gemini
  aiReportStatus: "idle" | "requesting" | "success" | "error";
  aiReportText: string;
  handleAIServerCompare: () => void;

  // Back & Save triggers
  handleSaveResult: () => void;
  setCurrentStep: (step: "select" | "capture" | "analyze") => void;

  // Alignments/Margins
  uncutMarginTop: number;
  setUncutMarginTop: (v: number) => void;
  uncutMarginBottom: number;
  setUncutMarginBottom: (v: number) => void;
  uncutMarginLeft: number;
  setUncutMarginLeft: (v: number) => void;
  uncutMarginRight: number;
  setUncutMarginRight: (v: number) => void;
  dualArrangement: "horizontal" | "vertical";
  setDualArrangement: (v: "horizontal" | "vertical") => void;
  croppedCapturedImage: string; // cropped aligned sheet matching master
}

export default function AnalysisStep({
  activePreset,
  similarityScore,
  stats,
  defects,
  masterImage,
  capturedImage,
  viewMode,
  setViewMode,
  sliderPosition,
  setSliderPosition,
  handleSplitMouseMove,
  containerRef,
  overlayOpacity,
  setOverlayOpacity,
  heatmapImage,
  setZoomDefect,
  setBlinkState,
  hoveredDefectId,
  setHoveredDefectId,
  aiReportStatus,
  aiReportText,
  handleAIServerCompare,
  handleSaveResult,
  setCurrentStep,

  uncutMarginTop,
  setUncutMarginTop,
  uncutMarginBottom,
  setUncutMarginBottom,
  uncutMarginLeft,
  setUncutMarginLeft,
  uncutMarginRight,
  setUncutMarginRight,
  dualArrangement,
  setDualArrangement,
  croppedCapturedImage,
}: AnalysisStepProps) {
  const isPassed = stats.status === "PASSED";

  // Sidebar navigation tabs inside analysis step
  const [rightPanelTab, setRightPanelTab] = useState<"defects" | "calibration">("defects");

  // Filter defects by specialized inspect target scanning channels
  const [specializedChannel, setSpecializedChannel] = useState<"all" | "text" | "logo" | "barcode" | "vector">("all");

  // Selected defect for micro magnifier
  const [selectedDefect, setSelectedDefect] = useState<DefectItem | null>(null);
  const [enableHighContrastOcr, setEnableHighContrastOcr] = useState<boolean>(true);
  const [magnifierZoom, setMagnifierZoom] = useState<number>(10);

  // Auto flashing/blinking state variables
  const [isFlashing, setIsFlashing] = useState<boolean>(true);
  const [flashSpeed, setFlashSpeed] = useState<number>(400); // interval duration in ms
  const [flashTarget, setFlashTarget] = useState<"master" | "captured">("captured");

  const transformRef = React.useRef<any>(null);

  // Toggle flashTarget continuously
  React.useEffect(() => {
    if (!isFlashing || viewMode !== "overlay") return;
    const interval = setInterval(() => {
      setFlashTarget((prev) => (prev === "master" ? "captured" : "master"));
    }, flashSpeed);
    return () => clearInterval(interval);
  }, [isFlashing, flashSpeed, viewMode]);

  // Handle clicking on a defect region: focus and zoom to it, or toggle back on consecutive clicks
  const handleDefectClick = (defect: DefectItem) => {
    if (selectedDefect?.id === defect.id) {
      // Clicked again: zoom out/return to original
      setSelectedDefect(null);
      if (transformRef.current) {
        transformRef.current.resetTransform();
      }
    } else {
      // First click: zoom and focus on defect
      setSelectedDefect(defect);
      setZoomDefect(defect);
      setBlinkState("captured");
      
      if (transformRef.current) {
        const elementId = `defect-overlay-${defect.id}`;
        // Allow a brief state-update frame, then zoom cleanly
        setTimeout(() => {
          transformRef.current?.zoomToElement(elementId, 4, 300);
        }, 60);
      }
    }
  };

  // Filter defects
  const filteredDefects = defects.filter((df) => {
    if (specializedChannel === "all") return true;
    return df.category === specializedChannel;
  });

  const aspect = activePreset ? activePreset.widthMm / activePreset.heightMm : 1.5;

  return (
    <div className="h-full flex flex-col gap-4 animate-fadeIn w-full relative min-h-0 overflow-y-auto overflow-x-hidden pb-4">

      {/* Main Dashboard Panel Grid layout (4/5 cols for Visualizer, 1/5 cols for control elements) */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5 flex-1 min-h-0 h-full">
        
        {/* Left visually rich comparative inspection card (4/5 of width) */}
        <div className="lg:col-span-4 flex flex-col gap-4 h-full min-h-0">
          <div className="bg-white border-2 border-slate-200 rounded-2xl p-4 flex flex-col gap-4 shadow-sm flex-1 min-h-0">
            
            {/* View Mode Selectors Row */}
            <div className="flex flex-wrap gap-3 justify-between items-center border-b border-blue-100 pb-3 shrink-0">
              <span className="text-[12px] font-extrabold text-blue-900 uppercase tracking-widest block font-mono">
                MẢNG SO SÁNH QUANG HỌC (ĐÃ CÂN CHỈNH XÉN BIÊN BAO PHÔI)
              </span>

              {/* Toggle Mode Buttons */}
              <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200 gap-1 text-[10.5px]">
                <button
                  type="button"
                  onClick={() => setViewMode("side-by-side")}
                  className={`px-3 py-1.5 rounded-lg font-bold transition-all flex items-center gap-1.5 ${
                    viewMode === "side-by-side"
                      ? "bg-blue-600 text-white shadow"
                      : "text-slate-600 hover:text-blue-600 border border-transparent"
                  }`}
                >
                  <Columns className="w-3.5 h-3.5" /> Ảnh song song
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("split")}
                  className={`px-3 py-1.5 rounded-lg font-bold transition-all flex items-center gap-1.5 ${
                    viewMode === "split"
                      ? "bg-blue-600 text-white shadow"
                      : "text-slate-600 hover:text-blue-600 border border-transparent"
                  }`}
                >
                  <Maximize2 className="w-3.5 h-3.5" /> Kéo trượt
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("overlay")}
                  className={`px-3 py-1.5 rounded-lg font-bold transition-all flex items-center gap-1.5 ${
                    viewMode === "overlay"
                      ? "bg-blue-600 text-white shadow"
                      : "text-slate-600 hover:text-blue-600 border border-transparent"
                  }`}
                >
                  <Layers className="w-3.5 h-3.5" /> Chồng lớp
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("heatmap")}
                  className={`px-3 py-1.5 rounded-lg font-bold transition-all flex items-center gap-1.5 ${
                    viewMode === "heatmap"
                      ? "bg-blue-600 text-white shadow"
                      : "text-slate-600 hover:text-blue-600 border border-transparent"
                  }`}
                >
                  <Flame className="w-3.5 h-3.5" /> Bản đồ nhiệt
                </button>
              </div>
            </div>

            {/* Interactive Zoom Map Dragger viewport */}
            <div
              ref={containerRef}
              className="relative w-full flex-1 bg-slate-950 rounded-2xl overflow-hidden border-2 border-slate-300 shadow-inner min-h-[380px] flex items-center justify-center p-2"
            >
              {/* Inject CSS keyframes for flashing red defect points based on color intensity */}
              <style>{`
                @keyframes defectPulseHigh {
                  0%, 100% {
                    border-color: rgba(220, 38, 38, 1);
                    box-shadow: 0 0 20px rgba(220, 38, 38, 0.95);
                    background-color: rgba(220, 38, 38, 0.45);
                  }
                  50% {
                    border-color: rgba(220, 38, 38, 0.5);
                    box-shadow: 0 0 6px rgba(220, 38, 38, 0.25);
                    background-color: rgba(220, 38, 38, 0.15);
                  }
                }
                @keyframes defectPulseMedium {
                  0%, 100% {
                    border-color: rgba(239, 68, 68, 0.85);
                    box-shadow: 0 0 12px rgba(239, 68, 68, 0.6);
                    background-color: rgba(239, 68, 68, 0.22);
                  }
                  50% {
                    border-color: rgba(239, 68, 68, 0.35);
                    box-shadow: 0 0 3px rgba(239, 68, 68, 0.15);
                    background-color: rgba(239, 68, 68, 0.05);
                  }
                }
                @keyframes defectPulseLow {
                  0%, 100% {
                    border-color: rgba(252, 165, 165, 0.7);
                    box-shadow: 0 0 6px rgba(252, 165, 165, 0.3);
                    background-color: rgba(252, 165, 165, 0.1);
                  }
                  50% {
                    border-color: rgba(251, 113, 133, 0.3);
                    box-shadow: 0 0 1px rgba(251, 113, 133, 0.05);
                    background-color: rgba(251, 113, 133, 0.02);
                  }
                }
                .defect-pulse-high {
                  animation: defectPulseHigh 0.75s infinite ease-in-out;
                }
                .defect-pulse-medium {
                  animation: defectPulseMedium 1.1s infinite ease-in-out;
                }
                .defect-pulse-low {
                  animation: defectPulseLow 1.5s infinite ease-in-out;
                }
              `}</style>

              <TransformWrapper
                ref={transformRef}
                initialScale={1}
                minScale={0.4}
                maxScale={12}
                limitToBounds={false}
                panning={{ excluded: ["input", "button", "slider", "drag-handle", "prevent-panning"] }}
              >
                <TransformComponent
                  wrapperClass="w-full h-full"
                  contentClass="w-full h-full flex items-center justify-center animate-fadeIn"
                >
                  {/* Outer relative alignment container using exact Preset Aspect Ratio */}
                  <div
                    className="relative bg-white shadow-xl flex items-center justify-center overflow-hidden transition-all duration-150 select-none mx-auto"
                    style={{
                      width: "100%",
                      height: "100%",
                      aspectRatio: `${aspect}`,
                      maxWidth: "100%",
                      maxHeight: "100%",
                    }}
                  >
                    {viewMode === "side-by-side" && (
                      <div className="grid grid-cols-2 h-full w-full">
                        <div className="relative border-r border-slate-300 bg-white shadow-inner">
                          <img
                            src={masterImage}
                            className="w-full h-full object-fill filter brightness-95"
                            alt="Golden standard master design"
                          />
                          <div className="absolute top-3 left-3 px-2 py-1 bg-blue-100 text-blue-800 font-mono text-[9px] rounded font-bold shadow-sm border border-blue-200 uppercase tracking-wider">
                            1️⃣ Bản mẫu thiết kế (Đã cắt bế sẵn)
                          </div>
                        </div>

                        <div className="relative bg-white shadow-inner">
                          <img
                            src={croppedCapturedImage}
                            className="w-full h-full object-fill"
                            alt="Physical actual cropped carton"
                          />
                          <div className="absolute top-3 left-3 px-2 py-1 bg-amber-100 text-amber-800 border border-amber-200 font-mono text-[9px] rounded font-bold shadow-sm uppercase tracking-wider">
                            2️⃣ Phôi thực tế (Đã cắt lề Calib)
                          </div>

                          {/* Defect Bounding Boxes */}
                          {filteredDefects.map((defect) => {
                            const isHovered = hoveredDefectId === defect.id || selectedDefect?.id === defect.id;
                            const pulseClass = defect.severity === "high" ? "defect-pulse-high" : defect.severity === "medium" ? "defect-pulse-medium" : "defect-pulse-low";
                            const defaultBorder = defect.severity === "high" ? "border-red-600" : defect.severity === "medium" ? "border-red-400" : "border-red-300";
                            const hoverBorder = defect.severity === "high" ? "border-red-700 ring-4 ring-red-600/30" : defect.severity === "medium" ? "border-red-500 ring-3 ring-red-400/25" : "border-red-400 ring-2 ring-red-300/15";
                            return (
                              <div
                                key={defect.id}
                                id={`defect-overlay-${defect.id}`}
                                className={`absolute rounded-md cursor-pointer flex items-center justify-center transition-all prevent-panning ${pulseClass} ${
                                  isHovered
                                    ? `${hoverBorder} scale-[1.03] z-30`
                                    : defaultBorder
                                }`}
                                style={{
                                  left: `${defect.x - defect.width / 2}%`,
                                  top: `${defect.y - defect.height / 2}%`,
                                  width: `${defect.width}%`,
                                  height: `${defect.height}%`,
                                  borderWidth: defect.severity === "high" ? "3px" : defect.severity === "medium" ? "2px" : "1.5px",
                                }}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleDefectClick(defect);
                                }}
                                onMouseEnter={() => setHoveredDefectId(defect.id)}
                                onMouseLeave={() => setHoveredDefectId(null)}
                              >
                                <span className={`absolute -top-6 left-0 text-white font-mono font-bold text-[9px] px-1.5 py-0.5 rounded shadow whitespace-nowrap uppercase tracking-wider ${
                                  defect.severity === "high" ? "bg-red-700 border border-red-600" : defect.severity === "medium" ? "bg-red-500 border border-red-400" : "bg-red-400 border border-red-300"
                                }`}>
                                  Lỗi {defect.id.replace("DEF-", "")} ({defect.category?.toUpperCase()})
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {viewMode === "split" && (
                      <div className="relative w-full h-full">
                        {/* Under: Master Image */}
                        <img
                          src={masterImage}
                          className="absolute inset-0 w-full h-full object-fill filter brightness-95"
                          alt="Master blueprint"
                        />
                        {/* Over: Captured Image (clipped from left using sliderPosition%) */}
                        <img
                          src={croppedCapturedImage}
                          className="absolute inset-0 w-full h-full object-fill select-none pointer-events-none"
                          style={{
                            clipPath: `inset(0 0 0 ${sliderPosition}%)`
                          }}
                          alt="Captured photo"
                        />

                        {/* Moving separator divider line beam */}
                        <div
                          className="absolute inset-y-0 w-[4px] bg-red-500 shadow-[0_0_12px_rgba(239,68,68,0.95)] z-20 pointer-events-none"
                          style={{ left: `${sliderPosition}%` }}
                        >
                          <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-8 h-8 rounded-full bg-red-600 border-2 border-white text-white flex items-center justify-center text-[10px] font-bold shadow-2xl">
                            ↔
                          </div>
                        </div>

                        {/* Defect highlighters clickable and blinking red */}
                        {filteredDefects.map((defect) => {
                          const isHovered = hoveredDefectId === defect.id || selectedDefect?.id === defect.id;
                          const pulseClass = defect.severity === "high" ? "defect-pulse-high" : defect.severity === "medium" ? "defect-pulse-medium" : "defect-pulse-low";
                          const defaultBorder = defect.severity === "high" ? "border-red-600" : defect.severity === "medium" ? "border-red-400" : "border-red-300";
                          const hoverBorder = defect.severity === "high" ? "border-red-700 ring-4 ring-red-600/30" : defect.severity === "medium" ? "border-red-500 ring-3 ring-red-400/25" : "border-red-400 ring-2 ring-red-300/15";
                          return (
                            <div
                              key={defect.id}
                              id={`defect-overlay-${defect.id}`}
                              className={`absolute rounded-md cursor-pointer flex items-center justify-center transition-all prevent-panning ${pulseClass} ${
                                isHovered
                                  ? `${hoverBorder} scale-[1.03] z-30`
                                  : defaultBorder
                              }`}
                              style={{
                                left: `${defect.x - defect.width / 2}%`,
                                top: `${defect.y - defect.height / 2}%`,
                                width: `${defect.width}%`,
                                height: `${defect.height}%`,
                                borderWidth: defect.severity === "high" ? "3px" : defect.severity === "medium" ? "2px" : "1.5px",
                              }}
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDefectClick(defect);
                              }}
                              onMouseEnter={() => setHoveredDefectId(defect.id)}
                              onMouseLeave={() => setHoveredDefectId(null)}
                            >
                              <span className={`absolute -top-6 left-0 text-white font-mono font-bold text-[9px] px-1.5 py-0.5 rounded shadow whitespace-nowrap uppercase tracking-wider z-10 ${
                                defect.severity === "high" ? "bg-red-700 border border-red-600" : defect.severity === "medium" ? "bg-red-500 border border-red-400" : "bg-red-400 border border-red-300"
                              }`}>
                                Lỗi {defect.id.replace("DEF-", "")}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {viewMode === "overlay" && (
                      <div className="relative w-full h-full">
                        {/* Under: Master Image */}
                        <img
                          src={masterImage}
                          className="absolute inset-0 w-full h-full object-fill filter brightness-95"
                          alt="Master"
                        />
                        {/* Over: Captured Comparative Image toggling automatically if isFlashing */}
                        <img
                          src={croppedCapturedImage}
                          className="absolute inset-0 w-full h-full object-fill select-none pointer-events-none"
                          style={{
                            opacity: (isFlashing ? (flashTarget === "captured" ? 100 : 0) : overlayOpacity) / 100
                          }}
                          alt="Captured transparent sheet"
                        />

                        {/* Blinking red defect boxes */}
                        {filteredDefects.map((defect) => {
                          const isHovered = hoveredDefectId === defect.id || selectedDefect?.id === defect.id;
                          const pulseClass = defect.severity === "high" ? "defect-pulse-high" : defect.severity === "medium" ? "defect-pulse-medium" : "defect-pulse-low";
                          const defaultBorder = defect.severity === "high" ? "border-red-600" : defect.severity === "medium" ? "border-red-400" : "border-red-300";
                          const hoverBorder = defect.severity === "high" ? "border-red-700 ring-4 ring-red-600/30" : defect.severity === "medium" ? "border-red-500 ring-3 ring-red-400/25" : "border-red-400 ring-2 ring-red-300/15";
                          return (
                            <div
                              key={defect.id}
                              id={`defect-overlay-${defect.id}`}
                              className={`absolute rounded-md cursor-pointer flex items-center justify-center transition-all prevent-panning ${pulseClass} ${
                                isHovered
                                  ? `${hoverBorder} scale-[1.03] z-30`
                                  : defaultBorder
                              }`}
                              style={{
                                left: `${defect.x - defect.width / 2}%`,
                                top: `${defect.y - defect.height / 2}%`,
                                width: `${defect.width}%`,
                                height: `${defect.height}%`,
                                borderWidth: defect.severity === "high" ? "3px" : defect.severity === "medium" ? "2px" : "1.5px",
                              }}
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDefectClick(defect);
                              }}
                              onMouseEnter={() => setHoveredDefectId(defect.id)}
                              onMouseLeave={() => setHoveredDefectId(null)}
                            >
                              <span className={`absolute -top-6 left-0 text-white font-mono font-bold text-[9px] px-1.5 py-0.5 rounded shadow whitespace-nowrap uppercase tracking-wider z-10 ${
                                defect.severity === "high" ? "bg-red-700 border border-red-600" : defect.severity === "medium" ? "bg-red-500 border border-red-400" : "bg-red-400 border border-red-300"
                              }`}>
                                Lỗi {defect.id.replace("DEF-", "")}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {viewMode === "heatmap" && (
                      <div className="relative h-full w-full bg-slate-900 flex items-center justify-center">
                        {heatmapImage ? (
                          <img
                            src={heatmapImage}
                            className="w-full h-full object-fill filter drop-shadow-2xl"
                            alt="Thermal divergence error map"
                          />
                        ) : (
                          <div className="flex flex-col items-center justify-center text-slate-400 gap-3 font-mono text-[11px]">
                            <Flame className="w-10 h-10 text-orange-500 animate-pulse" />
                            <span>
                              Đang xử lý ảnh mẫu & đối chiếu bản vẽ...
                            </span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </TransformComponent>
              </TransformWrapper>

              {/* FLOATING CONTROLLER OVERLAYS FOR VIEW MODES */}
              {viewMode === "split" && (
                <div
                  className="absolute bottom-4 left-4 right-4 md:left-auto md:right-4 bg-slate-900/95 text-white p-3 md:p-4 rounded-2xl border border-slate-700/80 flex flex-col md:flex-row items-center gap-4 z-20 shadow-2xl backdrop-blur max-w-sm"
                  onMouseDown={(e) => e.stopPropagation()}
                >
                  <div className="flex-1 w-full">
                    <div className="flex justify-between items-center text-[10px] font-bold text-slate-300 uppercase font-mono mb-1.5">
                      <span>↔️ Kéo gạt đường chia:</span>
                      <span className="text-red-400 font-extrabold">{Math.round(sliderPosition)}%</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="range"
                        min="0"
                        max="100"
                        value={sliderPosition}
                        onChange={(e) => {
                          if (setSliderPosition) {
                            setSliderPosition(Number(e.target.value));
                          }
                        }}
                        className="w-full accent-red-500 cursor-pointer h-1.5 bg-slate-700 rounded-lg appearance-none"
                      />
                    </div>
                  </div>
                  <button 
                    onClick={() => setSliderPosition && setSliderPosition(50)}
                    className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-[9.5px] font-bold rounded-lg border border-slate-700 uppercase whitespace-nowrap text-slate-300"
                  >
                    Cận giữa (50%)
                  </button>
                </div>
              )}

              {viewMode === "overlay" && (
                <div
                  className="absolute bottom-4 left-4 right-4 md:left-auto md:right-4 bg-slate-900/95 text-white p-3.5 rounded-2xl border border-slate-700/80 flex flex-col gap-3 z-20 shadow-2xl backdrop-blur w-76"
                  onMouseDown={(e) => e.stopPropagation()}
                >
                  <div className="flex items-center justify-between border-b border-slate-800 pb-1.5">
                    <span className="text-[10px] font-extrabold text-blue-400 font-mono tracking-wider">
                      ⚡ CHẾ ĐỘ CHỒNG LỚP & CHỚP ẢNH
                    </span>
                    <span className="bg-blue-900/50 border border-blue-500/30 text-blue-300 text-[7.5px] font-mono px-1.5 py-0.5 rounded uppercase">
                      ACTIVE
                    </span>
                  </div>

                  {/* Auto flashing toggle element */}
                  <div className="flex items-center justify-between">
                    <label className="text-[10px] text-slate-300 font-bold uppercase tracking-wide flex items-center gap-2 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={isFlashing}
                        onChange={(e) => setIsFlashing(e.target.checked)}
                        className="accent-blue-500 rounded w-3.5 h-3.5"
                      />
                      Tự động nhấp nháy so sánh
                    </label>
                    <span className={`w-2 h-2 rounded-full ${isFlashing ? "bg-emerald-500 animate-ping" : "bg-slate-600"}`} />
                  </div>

                  {/* Speeds control if flashing is active */}
                  {isFlashing ? (
                    <div className="space-y-1">
                      <div className="flex justify-between items-center text-[9px] text-slate-400 font-bold font-mono uppercase">
                        <span>⏱️ Tốc độ chớp:</span>
                        <span className="text-yellow-400 font-bold font-mono">
                          {flashSpeed}ms {flashSpeed < 250 ? "(Rất nhanh)" : flashSpeed < 450 ? "(Nhanh)" : flashSpeed < 850 ? "(Vừa)" : "(Chậm)"}
                        </span>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <span className="text-[8px] font-mono text-slate-500">Fast</span>
                        <input
                          type="range"
                          min="100"
                          max="1500"
                          step="50"
                          value={flashSpeed}
                          onChange={(e) => setFlashSpeed(Number(e.target.value))}
                          className="flex-1 accent-yellow-400 cursor-pointer h-1 bg-slate-700 rounded-lg appearance-none"
                        />
                        <span className="text-[8px] font-mono text-slate-500">Slow</span>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-1">
                      <div className="flex justify-between items-center text-[9px] text-slate-400 font-bold font-mono uppercase">
                        <span>🌓 Độ mờ phôi thực tế:</span>
                        <span className="text-blue-400 font-bold font-mono">{overlayOpacity}%</span>
                      </div>
                      <input
                        type="range"
                        min="0"
                        max="100"
                        value={overlayOpacity}
                        onChange={(e) => setOverlayOpacity(Number(e.target.value))}
                        className="w-full accent-blue-500 cursor-pointer h-1 bg-slate-700 rounded-lg appearance-none"
                      />
                    </div>
                  )}

                  {isFlashing && (
                    <div className="text-[8.5px] text-slate-400 font-medium leading-relaxed bg-slate-950/80 p-1.5 rounded border border-slate-800">
                      💡 Đang chớp liên tục giữa <strong>Bản Vẽ Mẫu</strong> và <strong>Phôi Quét</strong>. Vùng in lệch và lệch khớp sẽ tự động rung/nháy lấp lánh tức thì.
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Instruction Footer with crop alert */}
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 flex justify-between items-center text-[11px] text-slate-600 font-medium shrink-0">
              <span className="flex items-center gap-1.5">
                <Scissors className="w-4 h-4 text-blue-600" />
                <span>
                  Thùng carton phôi mộc lớn chưa xén được Calib bọc tách sọc viền lề ngoài:{" "}
                  <strong>Trên {uncutMarginTop}%, Dưới {uncutMarginBottom}%, Trái {uncutMarginLeft}%, Phải {uncutMarginRight}%</strong>.
                </span>
              </span>
              <span className="bg-emerald-100 text-emerald-800 font-mono font-bold tracking-wider rounded px-2 py-0.5 text-[10px]">
                CALIB ACTIVE
              </span>
            </div>

          </div>
        </div>

        {/* Right inspections summary panel (span 1 - taking 1/5 width) */}
        <div className="lg:col-span-1 flex flex-col gap-4 h-full min-h-0">
          <div className="bg-white border-2 border-slate-200 rounded-2xl p-4 shadow-sm h-full flex flex-col gap-3 min-h-0">
            
            {/* COMPACT SKU CONTROL & STATUS CARD */}
            <div className="bg-slate-900 text-white rounded-2xl p-3 border border-slate-800 shadow-lg flex flex-col gap-2.5 shrink-0">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <div className="flex items-center gap-1.5 min-w-0">
                  <div className="relative flex items-center justify-center shrink-0">
                    <span
                      className={`absolute inline-flex h-3.5 w-3.5 rounded-full opacity-75 ${isPassed ? "bg-emerald-400 animate-ping" : "bg-red-400 animate-ping"}`}
                    />
                    <div
                      className={`w-2 h-2 rounded-full ${isPassed ? "bg-emerald-500" : "bg-red-500"}`}
                    />
                  </div>
                  <h3 className="text-[10px] font-black uppercase tracking-wider text-slate-300 font-mono truncate">
                    KIỂM SOÁT SKU CHUYỀN
                  </h3>
                </div>
                <button
                  onClick={() => setCurrentStep("select")}
                  className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-[9px] font-mono font-bold transition-all border border-slate-700 flex items-center gap-0.5 uppercase shrink-0 active:scale-95"
                >
                  <ChevronLeft className="w-3 h-3" />
                  Quay lại
                </button>
              </div>

              <div className="space-y-1 bg-slate-950 p-2.5 rounded-xl border border-slate-800">
                <div className="text-[12px] font-extrabold text-blue-400 font-mono tracking-wide truncate">
                  {activePreset?.productCode}
                </div>
                <div className="text-[10.5px] text-slate-300 truncate">
                  <strong className="text-white font-sans">{activePreset?.title}</strong>
                </div>
                <div className="text-[9.5px] text-slate-500 font-mono">
                  Sợi phôi: {activePreset?.widthMm}x{activePreset?.heightMm}mm
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 mt-0.5">
                <div className="bg-slate-950/90 border border-slate-800 p-2 rounded-xl text-center">
                  <span className="text-slate-400 block text-[7.5px] uppercase tracking-wider font-sans leading-none mb-1">
                    KHỚP MẪU
                  </span>
                  <span className="text-yellow-350 font-black text-2xl tracking-tight block font-mono leading-none">
                    {similarityScore}%
                  </span>
                </div>

                <div className="bg-slate-950/90 border border-slate-800 p-2 rounded-xl flex flex-col justify-center items-center font-sans">
                  <span className="text-slate-400 block text-[7.5px] uppercase tracking-wider font-sans leading-none mb-1 text-center">
                    QC STATUS
                  </span>
                  <span
                    className={`font-black text-[11px] block text-center uppercase tracking-tighter ${isPassed ? "text-emerald-400" : "text-rose-400 animate-pulse"}`}
                  >
                    {isPassed ? "OK" : "REJECT"}
                  </span>
                </div>
              </div>

              <div className="flex justify-between items-center bg-slate-950/40 p-1.5 px-2.5 rounded-lg border border-slate-800/80 text-[8.5px] font-mono text-slate-300">
                <span>ỐNG KÍNH:</span>
                <span className="text-white font-extrabold uppercase">
                  {activePreset?.layoutMode === "1x1" ? "Đơn" : `Kép`}
                </span>
              </div>
            </div>

            {/* Swappable Right Panel Tabs */}
            <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200 gap-1 text-[11px] font-bold shrink-0">
              <button
                type="button"
                onClick={() => setRightPanelTab("defects")}
                className={`flex-1 py-2 rounded-lg transition-all flex items-center justify-center gap-1.5 uppercase tracking-wide font-mono ${
                  rightPanelTab === "defects"
                    ? "bg-blue-600 text-white shadow-md font-extrabold"
                    : "text-slate-600 hover:text-blue-600"
                }`}
              >
                <Activity className="w-3.5 h-3.5" /> Giám Định QC {filteredDefects.length > 0 && `(${filteredDefects.length})`}
              </button>
              <button
                type="button"
                onClick={() => setRightPanelTab("calibration")}
                className={`flex-1 py-2 rounded-lg transition-all flex items-center justify-center gap-1.5 uppercase tracking-wide font-mono ${
                  rightPanelTab === "calibration"
                    ? "bg-blue-600 text-white shadow-md font-extrabold"
                    : "text-slate-600 hover:text-blue-600"
                }`}
              >
                <Sliders className="w-3.5 h-3.5" /> Calib Phôi Uncut
              </button>
            </div>

            {/* TAB CONENT 1: DEFECT MATRIX & SPECIALISED CHANNELS */}
            {rightPanelTab === "defects" && (
              <div className="flex-1 flex flex-col gap-3 min-h-0">
                {/* 4 Specialized Scanning Channels Bar */}
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-2 shrink-0">
                  <span className="text-[9.5px] font-bold text-slate-500 uppercase font-mono tracking-wider block mb-1.5 pl-1 text-center">
                    📡 KÊNH QUÉT SỌT LỌC THÔNG MINH (INTELLIGENT INTEGRATIVE CHANNELS)
                  </span>
                  <div className="grid grid-cols-5 gap-1 text-[9.5px]">
                    <button
                      onClick={() => setSpecializedChannel("all")}
                      className={`py-1.5 rounded-lg border font-bold text-center leading-tight transition-all font-mono uppercase ${
                        specializedChannel === "all"
                          ? "bg-slate-800 text-white border-slate-800 shadow"
                          : "bg-white text-slate-600 border-slate-200 hover:border-slate-400"
                      }`}
                    >
                      All ({defects.length})
                    </button>
                    <button
                      onClick={() => setSpecializedChannel("text")}
                      className={`py-1.5 rounded-lg border font-bold text-center leading-tight transition-all font-mono uppercase ${
                        specializedChannel === "text"
                          ? "bg-blue-600 text-white border-blue-600 shadow"
                          : "bg-white text-blue-700 border-blue-100 hover:border-blue-400"
                      }`}
                      title="Quét Chữ siêu nhỏ / micro-text"
                    >
                      Chữ ({defects.filter(d => d.category === "text").length})
                    </button>
                    <button
                      onClick={() => setSpecializedChannel("logo")}
                      className={`py-1.5 rounded-lg border font-bold text-center leading-tight transition-all font-mono uppercase ${
                        specializedChannel === "logo"
                          ? "bg-orange-600 text-white border-orange-600 shadow"
                          : "bg-white text-orange-700 border-orange-100 hover:border-orange-400"
                      }`}
                      title="Quét Logo thương hiệu"
                    >
                      Logo ({defects.filter(d => d.category === "logo").length})
                    </button>
                    <button
                      onClick={() => setSpecializedChannel("barcode")}
                      className={`py-1.5 rounded-lg border font-bold text-center leading-tight transition-all font-mono uppercase ${
                        specializedChannel === "barcode"
                          ? "bg-purple-600 text-white border-purple-600 shadow"
                          : "bg-white text-purple-700 border-purple-100 hover:border-purple-400"
                      }`}
                      title="Giải mã kiểm QR / Barcodes"
                    >
                      Mã quét ({defects.filter(d => d.category === "barcode").length})
                    </button>
                    <button
                      onClick={() => setSpecializedChannel("vector")}
                      className={`py-1.5 rounded-lg border font-bold text-center leading-tight transition-all font-mono uppercase ${
                        specializedChannel === "vector"
                          ? "bg-emerald-600 text-white border-emerald-600 shadow"
                          : "bg-white text-emerald-700 border-emerald-100 hover:border-emerald-400"
                      }`}
                      title="Quét bản vẽ rập bế vector"
                    >
                      H.vẽ ({defects.filter(d => d.category === "vector").length})
                    </button>
                  </div>
                </div>

                {/* Defects listing scrollable with categories */}
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 flex-1 flex flex-col min-h-0 shadow-inner">
                  <label className="text-[10px] font-extrabold tracking-wider text-slate-600 uppercase border-b border-slate-200 pb-2 mb-2 flex justify-between items-center font-mono">
                    <span>📋 DANH SÁCH LỖI ({filteredDefects.length})</span>
                    <span className="text-blue-700 underline text-[9px] lowercase cursor-pointer hover:text-blue-900" onClick={() => setSpecializedChannel("all")}>Thiết lập lại</span>
                  </label>

                  {filteredDefects.length === 0 ? (
                    <div className="flex-1 flex flex-col items-center justify-center text-center text-slate-500 gap-2 p-3">
                      <CheckCircle className="w-8 h-8 text-emerald-500/50 animate-bounce" />
                      <span className="text-[11px] font-medium leading-relaxed">
                        Không phát hiện điểm lỗi nào thuộc kênh quét chuyên dụng này trên bề mặt carton.
                      </span>
                    </div>
                  ) : (
                    <div className="flex-1 overflow-y-auto space-y-2 pr-1 scrollbar-thin">
                      {filteredDefects.map((defect, idx) => {
                        const isHovered = hoveredDefectId === defect.id || selectedDefect?.id === defect.id;
                        let catColor = "bg-slate-100 text-slate-700 border-slate-200";
                        if (defect.category === "text") catColor = "bg-blue-100 text-blue-700 border-blue-200";
                        else if (defect.category === "logo") catColor = "bg-orange-100 text-orange-700 border-orange-200";
                        else if (defect.category === "barcode") catColor = "bg-purple-100 text-purple-700 border-purple-200";
                        else if (defect.category === "vector") catColor = "bg-emerald-100 text-emerald-700 border-emerald-200";

                        const severityText = defect.severity === "high" ? "Nặng" : defect.severity === "medium" ? "Trung bình" : "Nhẹ";
                        const severityColor = defect.severity === "high" ? "bg-red-100 text-red-700 border-red-200" : defect.severity === "medium" ? "bg-amber-100 text-amber-700 border-amber-200" : "bg-slate-100 text-slate-600 border-slate-200";

                        return (
                          <div
                            key={defect.id}
                            onClick={() => {
                              handleDefectClick(defect);
                            }}
                            onMouseEnter={() => setHoveredDefectId(defect.id)}
                            onMouseLeave={() => setHoveredDefectId(null)}
                            className={`p-3 rounded-xl border transition-all text-xs flex items-center justify-between cursor-pointer shadow-sm ${
                              isHovered
                                ? "bg-red-50 border-red-350 transform scale-[1.01]"
                                : "bg-white border-slate-200 text-slate-700 hover:border-slate-350"
                            }`}
                          >
                            <span className="font-extrabold text-red-650 flex items-center gap-2 font-sans text-[13px]">
                              <span className={`w-2 h-2 rounded-full ${isHovered ? "bg-red-600 animate-ping" : defect.severity === "high" ? "bg-red-655" : "bg-red-405"}`} />
                              Lỗi {idx + 1}
                            </span>
                            
                            <div className="flex items-center gap-1.5">
                              <span className={`px-2 py-0.5 rounded-full font-mono text-[8.5px] uppercase border font-bold ${severityColor}`}>
                                {severityText}
                              </span>
                              <span className={`px-2 py-0.5 rounded-full font-mono text-[8.5px] uppercase border font-bold ${catColor}`}>
                                {defect.category === "text" ? "Tuyển chữ" : defect.category === "logo" ? "Logo" : defect.category === "barcode" ? "Mã QR" : "Nét vẽ"}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>


              </div>
            )}

            {/* TAB CONTENT 2: UNCUT SHEET MARGINS CALIBRATION & CAM LAYOUTS */}
            {rightPanelTab === "calibration" && (
              <div className="flex-1 flex flex-col gap-3 min-h-0">
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-4 flex-1 overflow-y-auto">
                  
                  {/* Camer layout arrangement mode */}
                  <div className="space-y-1">
                    <span className="text-[10px] font-extrabold text-blue-900 block font-mono uppercase tracking-wider">
                      🎛️ KIỂU GHÉP PHÔI ĐÔI HẬU CẦN (DUAL CAM LAYOUT)
                    </span>
                    <p className="text-[9.5px] text-slate-500 leading-snug">
                      Đặc tả mô hình lắp camera chụp: phôi chạy đôi ngang (side-by-side) hay đôi dọc (stacked) so với bàn dập cắt.
                    </p>
                    <div className="grid grid-cols-2 gap-2 mt-2">
                      <button
                        onClick={() => setDualArrangement("horizontal")}
                        className={`py-2 rounded-lg font-mono text-[10px] font-bold border transition-all ${
                          dualArrangement === "horizontal"
                            ? "bg-slate-800 text-white border-slate-800 shadow-md"
                            : "bg-white text-slate-600 border-slate-300 hover:bg-slate-50"
                        }`}
                      >
                        ⇄ ĐÔI NGANG (SIDE)
                      </button>
                      <button
                        onClick={() => setDualArrangement("vertical")}
                        className={`py-2 rounded-lg font-mono text-[10px] font-bold border transition-all ${
                          dualArrangement === "vertical"
                            ? "bg-slate-800 text-white border-slate-800 shadow-md"
                            : "bg-white text-slate-600 border-slate-300 hover:bg-slate-50"
                        }`}
                      >
                        ⇅ ĐÔI DỌC (STACKED)
                      </button>
                    </div>
                  </div>

                  <div className="border-t border-slate-200 pt-3 space-y-3">
                    <span className="text-[10px] font-extrabold text-blue-900 block font-mono uppercase tracking-wider flex items-center gap-1">
                      <Scissors className="w-3.5 h-3.5 text-blue-600" />
                      THIẾT LẬP LỀ XÉN BỎ CHO PHÔI CHƯA CẮT (UNCUT MARGIN CALIBRATION)
                    </span>
                    <p className="text-[9.5px] text-slate-500 leading-relaxed">
                      Phôi mộc chưa xén mép sẽ có tai ngoài lớn hơn bản mẫu thiết kế. Hãy kéo thanh trượt để xén bỏ vùng phôi thừa, can canh góc chuẩn trước khi so sánh lỗi.
                    </p>

                    {/* Visually representation of uncut sheet crop rectangle */}
                    <div className="bg-slate-900 h-28 rounded-lg relative overflow-hidden border border-slate-800 flex items-center justify-center p-2 shadow-inner">
                      <img
                        src={capturedImage}
                        className="w-full h-full object-contain opacity-50 absolute"
                        alt="Visual setup guide"
                      />
                      {/* Green overlay rectangle showing the trimmed product region */}
                      <div
                        className="border-2 border-dashed border-emerald-400 bg-emerald-500/10 rounded absolute transition-all duration-75 flex items-center justify-center"
                        style={{
                          top: `${uncutMarginTop}%`,
                          bottom: `${uncutMarginBottom}%`,
                          left: `${uncutMarginLeft}%`,
                          right: `${uncutMarginRight}%`
                        }}
                      >
                        <span className="bg-emerald-500/90 text-white font-mono text-[8px] px-1 rounded uppercase tracking-wider font-extrabold shadow">
                          SẢN PHẨM IN ({activePreset?.widthMm || 450}x{activePreset?.heightMm || 300}mm)
                        </span>
                      </div>
                      
                      {/* Margin markers */}
                      <span className="left-0 inset-y-0 absolute w-1 bg-red-400 w-[${uncutMarginLeft}%]" />
                    </div>

                    {/* Interactive crop margin sliders */}
                    <div className="space-y-3 font-mono text-[10px]">
                      <div>
                        <div className="flex justify-between text-slate-600 mb-1 font-bold">
                          <span>XÉN MÚC VIỀN TRÊN (MIN TOP TRIM):</span>
                          <span className="text-blue-700 font-extrabold">{uncutMarginTop}%</span>
                        </div>
                        <input
                          type="range"
                          min="0"
                          max="25"
                          step="1"
                          value={uncutMarginTop}
                          onChange={(e) => setUncutMarginTop(Number(e.target.value))}
                          className="w-full accent-blue-600 h-1 bg-slate-200 rounded-lg appearance-none cursor-pointer"
                        />
                      </div>

                      <div>
                        <div className="flex justify-between text-slate-600 mb-1 font-bold">
                          <span>XÉN MÚC VIỀN DƯỚI (MIN BOTTOM TRIM):</span>
                          <span className="text-blue-700 font-extrabold">{uncutMarginBottom}%</span>
                        </div>
                        <input
                          type="range"
                          min="0"
                          max="25"
                          step="1"
                          value={uncutMarginBottom}
                          onChange={(e) => setUncutMarginBottom(Number(e.target.value))}
                          className="w-full accent-blue-600 h-1 bg-slate-200 rounded-lg appearance-none cursor-pointer"
                        />
                      </div>

                      <div>
                        <div className="flex justify-between text-slate-600 mb-1 font-bold">
                          <span>XÉN MÚC VIỀN TRÁI (MIN LEFT TRIM):</span>
                          <span className="text-blue-700 font-extrabold">{uncutMarginLeft}%</span>
                        </div>
                        <input
                          type="range"
                          min="0"
                          max="25"
                          step="1"
                          value={uncutMarginLeft}
                          onChange={(e) => setUncutMarginLeft(Number(e.target.value))}
                          className="w-full accent-blue-600 h-1 bg-slate-200 rounded-lg appearance-none cursor-pointer"
                        />
                      </div>

                      <div>
                        <div className="flex justify-between text-slate-600 mb-1 font-bold">
                          <span>XÉN MÚC VIỀN PHẢI (MIN RIGHT TRIM):</span>
                          <span className="text-blue-700 font-extrabold">{uncutMarginRight}%</span>
                        </div>
                        <input
                          type="range"
                          min="0"
                          max="25"
                          step="1"
                          value={uncutMarginRight}
                          onChange={(e) => setUncutMarginRight(Number(e.target.value))}
                          className="w-full accent-blue-600 h-1 bg-slate-200 rounded-lg appearance-none cursor-pointer"
                        />
                      </div>
                    </div>

                    <button
                      onClick={() => {
                        setUncutMarginTop(4);
                        setUncutMarginBottom(4);
                        setUncutMarginLeft(5);
                        setUncutMarginRight(5);
                      }}
                      className="w-full py-2 bg-slate-100 hover:bg-slate-200 border border-slate-300 text-slate-700 rounded-lg font-mono text-[9px] font-bold uppercase transition"
                    >
                      ↩️ Khôi phục tỷ lệ dập mặc định (4%x5%)
                    </button>
                  </div>

                </div>
              </div>
            )}

            {/* Save & Back results triggers */}
            <button
              onClick={handleSaveResult}
              className="w-full py-3 bg-blue-600 hover:bg-blue-700 active:scale-95 text-white font-extrabold border border-blue-500 rounded-xl text-[12px] uppercase tracking-wider transition-all flex items-center justify-center gap-2 shadow-lg shrink-0 mt-0.5"
            >
              <CheckCircle className="w-5 h-5 text-white" />
              LƯU KẾT QUẢ VÀ QUAY VỀ MENU TỔNG
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
