import React from "react";
import { Cpu, Clock, HelpCircle, Settings, PlusCircle } from "lucide-react";
import { SystemStats } from "../types";

interface HeaderProps {
  currentTime: string;
  isScanningLive: boolean;
  stats: SystemStats;
  productCode: string;
  onShowGuide?: () => void;
  onAddPreset?: () => void;
  onConfigCamera?: () => void;
}

export default function Header({
  currentTime,
  isScanningLive,
  stats,
  productCode,
  onShowGuide,
  onAddPreset,
  onConfigCamera,
}: HeaderProps) {
  return (
    <header className="border-b border-gray-800 bg-[#0e1625]/90 px-6 py-4 flex flex-col md:flex-row items-center justify-between gap-4 sticky top-0 z-50 backdrop-blur-xl">
      <div className="flex items-center gap-3">
        <div className="p-2 bg-red-500/10 border border-red-500/30 rounded-lg animate-pulse">
          <Cpu className="w-6 h-6 text-red-500" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h1
              id="header-app-title"
              className="text-[14px] font-bold tracking-tight text-white uppercase"
            >
              Hệ thống kiểm sản phẩm lỗi carton - Công ty Cổ phần MPPack
            </h1>
            <span className="px-2 py-0.5 text-[10px] bg-red-500/10 text-red-400 font-mono border border-red-500/20 rounded font-bold uppercase">
              Live Inspector v4.2
            </span>
          </div>
          <p className="text-xs text-gray-400">
            Giám định ảnh chuẩn đối chiếu và chụp ảnh trực tiếp từ camera xử lý
            lỗi
          </p>
        </div>
      </div>

      <div className="flex items-center gap-5 text-xs">
        {/* Real-time details */}
        <div className="hidden sm:flex items-center gap-3 border-r border-gray-850 pr-4">
          <div className="flex items-center gap-1.5 font-mono text-emerald-400 text-[11px] font-bold">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
            <span>WEBCAM CHẠY THỰC</span>
          </div>
          {stats.compareTimeMs > 0 && (
            <span className="text-gray-500 font-mono text-[11px]">
              (So khớp: {stats.compareTimeMs}ms)
            </span>
          )}
        </div>

        {/* Dynamic code badge */}
        <div className="bg-red-500/15 border border-red-500/30 text-red-400 px-2.5 py-1 rounded text-xs font-mono font-bold uppercase tracking-wider">
          SKU: {productCode}
        </div>

        {onAddPreset && (
          <button
            onClick={onAddPreset}
            className="flex items-center gap-1.5 bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 hover:bg-emerald-600 hover:text-white hover:border-emerald-500 px-3 py-1.5 rounded-lg text-xs font-bold transition-all shadow-md active:scale-95 cursor-pointer uppercase"
          >
            <PlusCircle className="w-4 h-4 text-emerald-400" />
            <span>THÊM MẪU CHUẨN</span>
          </button>
        )}

        {onConfigCamera && (
          <button
            onClick={onConfigCamera}
            className="flex items-center gap-1.5 bg-purple-500/20 border border-purple-500/40 text-purple-400 hover:bg-purple-600 hover:text-white hover:border-purple-500 px-3 py-1.5 rounded-lg text-xs font-bold transition-all shadow-md active:scale-95 cursor-pointer uppercase"
          >
            <Settings className="w-4 h-4 text-purple-400" />
            <span>CẤU HÌNH CAMERA</span>
          </button>
        )}

        {onShowGuide && (
          <button
            onClick={onShowGuide}
            className="flex items-center gap-1.5 bg-blue-500/20 border border-blue-500/40 text-blue-400 hover:bg-blue-600 hover:text-white hover:border-blue-500 px-3 py-1.5 rounded-lg text-xs font-bold transition-all shadow-md active:scale-95 cursor-pointer"
          >
            <HelpCircle className="w-4 h-4 text-blue-400" />
            <span>HƯỚNG DẪN VIP</span>
          </button>
        )}

        <div className="flex items-center gap-2 font-mono text-[12px] bg-gray-900/90 px-3 py-1.5 rounded-lg border border-gray-800 text-gray-300 font-bold shadow-inner">
          <Clock className="w-4 h-4 text-red-500" />
          <span>{currentTime || "00:00:00"}</span>
        </div>
      </div>
    </header>
  );
}
