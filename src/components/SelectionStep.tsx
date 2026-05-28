import React, { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Settings,
  Upload,
  Camera,
  Video,
  HelpCircle,
  Edit,
  Trash2,
  Layers,
  Lock,
  Unlock,
  Sparkles,
  Search,
  CheckCircle,
  Database,
} from "lucide-react";
import { DemoPreset, SavedResult } from "../types";
import QCLogTable from "./QCLogTable";

interface SelectionStepProps {
  customPresets: DemoPreset[];
  activePresetIndex: number;
  selectPreset: (index: number) => void;
  searchProductCode: string;
  handleSearchProductCode: (code: string) => void;
  searchFeedback: string;

  // Custom presets adding
  showCustomCreator: boolean;
  setShowCustomCreator: (show: boolean) => void;
  editingPresetIndex: number | null;
  customCartonCode: string;
  setCustomCartonCode: (code: string) => void;
  customWidthMm: number;
  setCustomWidthMm: (v: number) => void;
  customHeightMm: number;
  setCustomHeightMm: (v: number) => void;
  customLayoutMode: "1x1" | "1x2_horizontal" | "2x1_vertical";
  setCustomLayoutMode: (
    mode: "1x1" | "1x2_horizontal" | "2x1_vertical",
  ) => void;
  handleCustomMasterUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  captureCameraForMaster: () => void;
  customMasterImage: string;
  handleSaveCustomCarton: () => void;
  openCreateForm: () => void;
  openEditForm: (index: number, e: React.MouseEvent) => void;
  handleDeletePreset: (index: number, e: React.MouseEvent) => void;

  // Navigation triggers
  startCamera: () => Promise<void>;
  setCurrentStep: (step: "select" | "capture" | "analyze") => void;

  // History logs
  savedHistory: SavedResult[];
  handleDeleteHistoryItem: (id: string, e: React.MouseEvent) => void;
  handleClearHistory: () => void;
  onSelectHistoryResult: (item: SavedResult) => void;
}

export default function SelectionStep({
  customPresets,
  activePresetIndex,
  selectPreset,
  searchProductCode,
  handleSearchProductCode,
  searchFeedback,
  showCustomCreator,
  setShowCustomCreator,
  editingPresetIndex,
  customCartonCode,
  setCustomCartonCode,
  customWidthMm,
  setCustomWidthMm,
  customHeightMm,
  setCustomHeightMm,
  customLayoutMode,
  setCustomLayoutMode,
  handleCustomMasterUpload,
  captureCameraForMaster,
  customMasterImage,
  handleSaveCustomCarton,
  openCreateForm,
  openEditForm,
  handleDeletePreset,
  startCamera,
  setCurrentStep,
  savedHistory,
  handleDeleteHistoryItem,
  handleClearHistory,
  onSelectHistoryResult,
}: SelectionStepProps) {
  const [calibrationPassed, setCalibrationPassed] = useState(false);
  const [isCalibrating, setIsCalibrating] = useState(false);
  const [showPresetListModal, setShowPresetListModal] = useState(false);

  const activePreset = customPresets[activePresetIndex];

  const triggerCalib = () => {
    if (!customMasterImage) {
      alert("Vui lòng tải hoặc chụp ảnh mẫu trước khi chạy Calib.");
      return;
    }
    setIsCalibrating(true);
    setTimeout(() => {
      setCalibrationPassed(true);
      setIsCalibrating(false);
    }, 1200);
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 animate-fadeIn w-full h-full min-h-0 overflow-hidden pb-2">
      {/* ================= LEFT COLUMN: GOLDEN SAMPLE ================= */}
      <div className="xl:col-span-8 flex flex-col gap-5 h-full min-h-0">
        {/* Golden carton box design preview */}
        <div className="bg-white border-2 border-blue-300 rounded-2xl p-5 flex flex-col gap-4 shadow-sm flex-1 min-h-0">
          <div className="flex justify-between items-center pb-3 border-b border-blue-100 shrink-0">
            <span className="text-sm font-extrabold tracking-wider text-blue-900 uppercase block">
              BẢN VẼ MẪU GỐC ĐANG CHỌN (Golden Sample)
            </span>
            <div className="flex items-center gap-3">
              <span className="text-[10px] font-mono text-blue-700 bg-blue-100 px-2.5 py-1.5 rounded-lg border border-blue-200/50 font-bold uppercase shadow-sm whitespace-nowrap">
                BẢN CHUẨN CỨNG
              </span>
              <button
                onClick={async () => {
                  await startCamera();
                  setCurrentStep("capture");
                }}
                disabled={!activePreset}
                className="bg-blue-600 hover:bg-blue-700 active:scale-95 text-white px-4 py-1.5 rounded-lg shadow-sm shadow-blue-900/10 font-sans font-extrabold text-[11px] tracking-wider transition-all flex items-center justify-center gap-2 border border-blue-500 uppercase disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <Video className="w-4 h-4" />
                <span className="hidden sm:inline">
                  KHOÁ VÀ CHUYỂN CAMERA ĐỐI CHIẾU
                </span>
                <span className="sm:hidden">QUÉT</span>
              </button>
            </div>
          </div>

          <div className="relative w-full aspect-[15/8] mx-auto bg-slate-100 rounded-2xl overflow-hidden border border-slate-300 shadow-inner flex items-center justify-center cursor-zoom-in">
            {activePreset?.masterUrl ? (
              <img
                src={activePreset.masterUrl}
                className="w-full h-full object-contain filter mix-blend-multiply brightness-95 scale-[0.85]"
                alt="Selected Golden reference card"
              />
            ) : (
              <span className="text-xs text-slate-500 font-mono italic">
                Không có hình ảnh mẫu
              </span>
            )}

            {/* Overlay Grid blueprint overlay */}
            <div className="absolute inset-4 pointer-events-none border border-blue-600/10 font-mono text-[10px] text-blue-700">
              <div className="absolute top-2 left-2 border-t-2 border-l-2 border-blue-600/40 w-4 h-4" />
              <div className="absolute top-2 right-2 border-t-2 border-r-2 border-blue-600/40 w-4 h-4" />
              <div className="absolute bottom-2 right-2 border-b-2 border-r-2 border-blue-600/40 w-4 h-4" />
              <div className="absolute bottom-2 left-2 border-b-2 border-l-2 border-blue-600/40 w-4 h-4" />

              {activePreset?.layoutMode === "1x2_horizontal" && (
                <div className="absolute top-2 bottom-2 left-1/2 w-0.5 bg-blue-600/20 -translate-x-1/2 border-dashed" />
              )}
              {activePreset?.layoutMode === "2x1_vertical" && (
                <div className="absolute left-2 right-2 top-1/2 h-0.5 bg-blue-600/20 -translate-y-1/2 border-dashed" />
              )}

              <div className="absolute bottom-3 left-1/2 -translate-x-1/2 bg-white/95 px-3 py-1.5 rounded-lg border border-blue-200 font-bold shadow-sm whitespace-nowrap">
                📐 Mẫu 1500x800mm (Kích thước: {activePreset?.widthMm || 450}x
                {activePreset?.heightMm || 300}mm){" "}
                {activePreset?.layoutMode === "1x2_horizontal"
                  ? "- Phôi 2 ngang"
                  : activePreset?.layoutMode === "2x1_vertical"
                    ? "- Phôi 2 dọc"
                    : ""}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ================= RIGHT COLUMN: INFO & LOGS ================= */}
      <div className="xl:col-span-4 flex flex-col gap-5 h-full min-h-0">
        {/* Module SKU Quick Search */}
        <div className="bg-white border-2 border-blue-300 rounded-2xl p-5 flex flex-col shadow-sm shrink-0">
          <label className="block text-[11px] font-extrabold tracking-wider text-blue-800 uppercase mb-2">
            ⚡ Gõ tìm kiếm hoặc chọn sản phẩm (SKU)
          </label>
          <div className="relative">
            <input
              type="text"
              placeholder="Nhập mã ví dụ: CT-3L-250..."
              value={searchProductCode}
              onChange={(e) => handleSearchProductCode(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-3 pr-[110px] py-3 text-[13px] text-slate-800 placeholder-slate-400 font-mono tracking-wider focus:outline-none focus:border-blue-500 font-extrabold transition-all shadow-inner"
            />
            <div className="absolute right-2 top-2 bottom-2 flex items-center">
              <button
                onClick={() => setShowPresetListModal(true)}
                className="h-full px-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg flex items-center gap-1.5 transition-all font-bold text-[10px] uppercase shadow-sm"
              >
                <Search className="w-3.5 h-3.5" /> Mở DS
              </button>
            </div>
          </div>
          {searchFeedback && (
            <div className="text-[11px] mt-3 font-semibold bg-red-50 border border-red-200 shadow-inner p-2.5 rounded-lg text-red-600">
              {searchFeedback}
            </div>
          )}
        </div>

        <div className="p-4 bg-blue-50 border border-blue-100 rounded-2xl shadow-sm flex flex-col gap-2 shrink-0">
          <span className="text-[11px] text-blue-900 font-extrabold font-sans uppercase flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
            Chi tiết carton:
          </span>
          <p className="text-[11px] text-slate-600 mt-1 font-medium bg-white p-3 rounded-xl border border-slate-200 shadow-inner min-h-[60px] leading-relaxed">
            {activePreset?.description || "Không có mô tả cho mẫu này"}
          </p>
        </div>

        {/* Historic logs dashboard list table */}
        <div className="flex-1 min-h-0 flex flex-col">
          <QCLogTable
            savedHistory={savedHistory}
            onDelete={handleDeleteHistoryItem}
            onClearAll={handleClearHistory}
            onSelectResult={onSelectHistoryResult}
          />
        </div>
      </div>

      <AnimatePresence>
        {showPresetListModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-6"
            onClick={() => setShowPresetListModal(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white border-2 border-blue-200 p-6 rounded-2xl shadow-2xl w-full max-w-5xl flex flex-col h-[85vh]"
            >
              <div className="flex justify-between items-center border-b border-slate-200 pb-4 mb-4 shrink-0">
                <span className="text-[16px] font-extrabold text-blue-900 font-mono tracking-wider block uppercase flex items-center gap-2">
                  <Database className="w-5 h-5 text-blue-600" />
                  DANH SÁCH BẢN VẼ MẪU CARTON CÓ SẴN
                </span>
                <button
                  onClick={() => setShowPresetListModal(false)}
                  className="text-slate-400 hover:text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-full p-2 transition-all"
                >
                  <svg
                    className="w-5 h-5"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M6 18L18 6M6 6l12 12"
                    />
                  </svg>
                </button>
              </div>

              <div className="flex-1 overflow-auto bg-slate-50 border border-slate-200 rounded-xl relative shadow-inner">
                <table className="w-full text-left text-slate-700">
                  <thead className="bg-slate-100 sticky top-0 z-10 border-b border-slate-200">
                    <tr>
                      <th className="px-4 py-3 text-center text-[11px] uppercase font-extrabold text-slate-500 whitespace-nowrap">
                        STT
                      </th>
                      <th className="px-4 py-3 text-[11px] uppercase font-extrabold text-slate-500 whitespace-nowrap">
                        Mã Code / Tên SKU
                      </th>
                      <th className="px-4 py-3 text-center text-[11px] uppercase font-extrabold text-slate-500 whitespace-nowrap">
                        Kích thước (mm)
                      </th>
                      <th className="px-4 py-3 text-center text-[11px] uppercase font-extrabold text-slate-500 whitespace-nowrap">
                        Hành động bảo mật
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {customPresets.map((preset, index) => {
                      const isActive = activePresetIndex === index;
                      return (
                        <tr
                          key={preset.id}
                          onClick={() => {
                            selectPreset(index);
                            setShowPresetListModal(false);
                          }}
                          className={`border-b border-slate-200 cursor-pointer transition-all hover:bg-blue-50 ${isActive ? "bg-blue-100/50" : "bg-white"}`}
                        >
                          <td className="px-4 py-3.5 text-center font-bold align-middle">
                            {isActive ? (
                              <span className="inline-flex items-center justify-center bg-blue-600 text-white w-6 h-6 rounded-full text-xs animate-pulse">
                                ✓
                              </span>
                            ) : (
                              index + 1
                            )}
                          </td>
                          <td className="px-4 py-3.5 align-middle">
                            <div className="flex flex-col gap-1">
                              <span className="font-mono font-bold text-blue-700 text-sm uppercase">
                                {preset.productCode}
                              </span>
                              <span className="text-slate-600 font-medium text-xs">
                                {preset.title}
                              </span>
                            </div>
                          </td>
                          <td className="px-4 py-3.5 text-center font-mono font-bold text-slate-600 align-middle">
                            <span className="bg-slate-100 px-2.5 py-1 rounded-md border border-slate-200 shadow-sm">
                              {preset.widthMm} x {preset.heightMm}
                            </span>
                          </td>
                          <td
                            className="px-4 py-3.5 text-center align-middle whitespace-nowrap"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <button
                              onClick={(e) => {
                                setShowPresetListModal(false);
                                openEditForm(index, e);
                              }}
                              className="text-slate-500 hover:text-blue-600 bg-slate-100 hover:bg-blue-100 p-2 rounded-lg transition-all border border-transparent shadow-sm mr-2 font-bold text-xs uppercase"
                            >
                              <span className="flex items-center gap-1">
                                <Edit className="w-3.5 h-3.5" /> Sửa
                              </span>
                            </button>
                            <button
                              onClick={(e) => handleDeletePreset(index, e)}
                              className="text-slate-500 hover:text-red-600 bg-slate-100 hover:bg-red-100 p-2 rounded-lg transition-all border border-transparent shadow-sm font-bold text-xs uppercase"
                            >
                              <span className="flex items-center gap-1">
                                <Trash2 className="w-3.5 h-3.5" /> Xóa
                              </span>
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </motion.div>
          </motion.div>
        )}

        {showCustomCreator && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4 h-[100dvh]"
            onClick={() => setShowCustomCreator(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white border-2 border-blue-200 p-5 sm:p-6 rounded-2xl flex flex-col gap-4 shadow-2xl w-full max-w-lg max-h-full overflow-y-auto"
            >
              <div className="flex justify-between items-center border-b border-slate-100 pb-3">
                <span className="text-[14px] font-extrabold text-blue-900 font-mono tracking-wider block uppercase flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-blue-500 animate-pulse" />
                  {editingPresetIndex !== null
                    ? "SỬA ĐỔI BẢN VẼ CHI TIẾT"
                    : "THIẾT LẬP THƯ VIỆN MỚI"}
                </span>
                <button
                  onClick={() => setShowCustomCreator(false)}
                  className="text-slate-400 hover:text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-full p-1 transition-all"
                >
                  <svg
                    className="w-5 h-5"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M6 18L18 6M6 6l12 12"
                    />
                  </svg>
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <span className="text-[10px] text-slate-500 block mb-1 font-bold uppercase">
                    Mã Sku Nhận Diện
                  </span>
                  <input
                    type="text"
                    placeholder="Mã Carton SKU (ví dụ: MP-CARTON-X)"
                    value={customCartonCode}
                    onChange={(e) => {
                      setCustomCartonCode(e.target.value);
                      setCalibrationPassed(false);
                    }}
                    className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs text-slate-800 font-mono placeholder-slate-400 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 font-bold w-full"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <span className="text-[10px] text-slate-500 block mb-1 font-bold uppercase">
                      RỘNG (mm)
                    </span>
                    <input
                      type="number"
                      placeholder="450"
                      value={customWidthMm || ""}
                      onChange={(e) => {
                        setCustomWidthMm(Number(e.target.value));
                        setCalibrationPassed(false);
                      }}
                      className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs text-center text-slate-800 font-mono focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 w-full"
                    />
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 block mb-1 font-bold uppercase">
                      CAO (mm)
                    </span>
                    <input
                      type="number"
                      placeholder="300"
                      value={customHeightMm || ""}
                      onChange={(e) => {
                        setCustomHeightMm(Number(e.target.value));
                        setCalibrationPassed(false);
                      }}
                      className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs text-center text-slate-800 font-mono focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 w-full"
                    />
                  </div>
                </div>

                <div>
                  <span className="text-[10px] text-slate-500 block mb-1 font-bold uppercase">
                    CẤU HÌNH PHÔI (SỐ LƯỢNG HÌNH TRÊN 1 TẤM)
                  </span>
                  <select
                    value={customLayoutMode}
                    onChange={(e) => {
                      setCustomLayoutMode(e.target.value as any);
                      setCalibrationPassed(false);
                    }}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs text-slate-800 font-mono focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 font-bold"
                  >
                    <option value="1x1">1 hình (Cơ bản)</option>
                    <option value="1x2_horizontal">
                      2 hình ngang song song (1x2)
                    </option>
                    <option value="2x1_vertical">
                      2 hình dọc song song (2x1)
                    </option>
                  </select>
                </div>

                {/* Master options upload */}
                <div>
                  <span className="text-[11px] text-slate-600 block mb-2 uppercase font-extrabold tracking-wider">
                    Chọn nguồn ảnh mẫu gốc:
                  </span>
                  <div className="grid grid-cols-2 gap-3">
                    <label className="border border-dashed border-slate-300 bg-slate-50 hover:bg-slate-100 transition-all rounded-xl p-3 flex flex-col items-center justify-center cursor-pointer gap-2 text-center h-20">
                      <Upload className="w-5 h-5 text-blue-600" />
                      <span className="text-[10.5px] font-bold text-slate-600">
                        Chọn file ảnh
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => {
                          handleCustomMasterUpload(e);
                          setCalibrationPassed(false);
                        }}
                        className="hidden"
                      />
                    </label>
                    <button
                      onClick={() => {
                        captureCameraForMaster();
                        setCalibrationPassed(false);
                      }}
                      className="border border-dashed border-slate-300 bg-slate-50 hover:bg-slate-100 transition-all rounded-xl p-3 flex flex-col items-center justify-center gap-2 text-emerald-600 h-20"
                    >
                      <Camera className="w-5 h-5" />
                      <span className="text-[10.5px] font-bold text-slate-600">
                        Chụp camera
                      </span>
                    </button>
                  </div>
                </div>

                {customMasterImage && (
                  <div className="w-full h-32 bg-slate-100 rounded-xl overflow-hidden flex items-center justify-center border border-slate-200 relative shadow-inner">
                    <img
                      src={customMasterImage}
                      alt="Master template draft"
                      className="h-full object-contain mix-blend-multiply p-2"
                    />
                  </div>
                )}

                {/* Calibration Process UI Constraint */}
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mt-2 text-left space-y-2.5 shadow-sm">
                  <span className="text-[11px] font-extrabold text-amber-700 block font-mono">
                    🛡️ YÊU CẦU ĐỐI CHIẾU THỬ NGHIỆM ĐỂ LƯU:
                  </span>
                  <p className="text-[10.5px] text-slate-600 font-medium leading-relaxed">
                    Hệ thống yêu cầu sau khi có ảnh mẫu, phải chạy chụp quét thử
                    đối chiếu một lần để xác thực độ ổn định.
                  </p>

                  {!calibrationPassed ? (
                    <button
                      onClick={triggerCalib}
                      disabled={!customMasterImage || isCalibrating}
                      className={`w-full py-2.5 text-white font-extrabold text-[11px] rounded-xl transition-all uppercase tracking-wider flex items-center justify-center gap-2 ${
                        !customMasterImage
                          ? "bg-slate-300 cursor-not-allowed shadow-none"
                          : "bg-amber-500 hover:bg-amber-600 active:scale-95 shadow"
                      }`}
                    >
                      {isCalibrating
                        ? "⏳ Đang chạy đối chiếu quét..."
                        : "🚀 Chạy quét thử nghiệm mẫu"}
                    </button>
                  ) : (
                    <div className="flex flex-col gap-2">
                      <span className="w-full py-2.5 bg-emerald-100 border border-emerald-300 text-emerald-700 text-[11px] font-extrabold font-mono rounded-xl block text-center uppercase tracking-wider">
                        ✅ KIỂM TRA ĐẠT CHUẨN ĐỘ ỔN ĐỊNH
                      </span>
                      <button
                        onClick={triggerCalib}
                        disabled={isCalibrating}
                        className="w-full py-2 bg-white hover:bg-slate-50 border border-slate-300 text-slate-700 font-bold text-[10.5px] rounded-xl transition-all uppercase tracking-wider flex justify-center shadow-sm"
                      >
                        {isCalibrating
                          ? "⏳ Đang quét lại..."
                          : "🔄 Quét kiểm tra lại lần nữa"}
                      </button>
                    </div>
                  )}
                </div>

                {/* Save triggered once calibrating completes first */}
                <button
                  onClick={() => {
                    handleSaveCustomCarton();
                    setShowCustomCreator(false);
                  }}
                  disabled={!calibrationPassed}
                  className={`w-full py-3.5 rounded-xl font-extrabold text-[13px] transition-all uppercase tracking-wider mt-2 ${
                    calibrationPassed
                      ? "bg-blue-600 hover:bg-blue-700 text-white cursor-pointer shadow-lg active:scale-95"
                      : "bg-slate-200 text-slate-400 cursor-not-allowed border border-slate-300"
                  }`}
                >
                  ☑️ Hoàn tất Lưu mẫu carton mới
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
