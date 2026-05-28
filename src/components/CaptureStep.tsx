import React, { useState, useRef } from "react";
import { Camera, Video, CameraOff, ChevronLeft, Sliders, Upload, Trash2, Eye } from "lucide-react";
import { DemoPreset } from "../types";

interface CaptureStepProps {
  isCameraActive: boolean;
  cameraSourceType: "usb" | "ip";
  ipCameraUrl: string;
  activePreset: DemoPreset;
  startCamera: () => Promise<void>;
  stopCamera: () => void;
  captureCameraAndCompare: () => void;
  cameraError: string;
  videoRef: React.RefObject<HTMLVideoElement | null>;
  videoRef2?: React.RefObject<HTMLVideoElement | null>;
  setCurrentStep: (step: "select" | "capture" | "analyze") => void;
  cameraMode?: "single" | "dual";
  cameraSourceType1?: "usb" | "ip";
  cameraSourceType2?: "usb" | "ip";
  ipCameraUrl1?: string;
  ipCameraUrl2?: string;
  
  // Custom split parameters passed from parent
  dualArrangement?: "horizontal" | "vertical";
  dualSplitX?: number;
  setDualSplitX?: (val: number) => void;
  dualSplitY?: number;
  setDualSplitY?: (val: number) => void;
  setCapturedImage?: (val: string) => void;
}

export default function CaptureStep({
  isCameraActive,
  cameraSourceType,
  ipCameraUrl,
  activePreset,
  startCamera,
  stopCamera,
  captureCameraAndCompare,
  cameraError,
  videoRef,
  videoRef2,
  setCurrentStep,
  cameraMode = "single",
  cameraSourceType1 = "usb",
  cameraSourceType2 = "usb",
  ipCameraUrl1 = "",
  ipCameraUrl2 = "",
  dualArrangement = "horizontal",
  dualSplitX = 50,
  setDualSplitX = () => {},
  dualSplitY = 50,
  setDualSplitY = () => {},
  setCapturedImage = () => {},
}: CaptureStepProps) {
  const [masterOpacity, setMasterOpacity] = useState<number>(35);
  const [uploadedLocalImage, setUploadedLocalImage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const aspect = activePreset
    ? activePreset.widthMm / activePreset.heightMm
    : 1.5;

  const isHorizontalSplit = dualArrangement === "horizontal";

  const handleImageFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      if (event.target?.result) {
        const dataUrl = event.target.result as string;
        setUploadedLocalImage(dataUrl);
        setCapturedImage(dataUrl);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      if (event.target?.result) {
        const dataUrl = event.target.result as string;
        setUploadedLocalImage(dataUrl);
        setCapturedImage(dataUrl);
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="w-full h-full flex flex-col p-2 sm:p-4 animate-fadeIn overflow-hidden">
      <div className="bg-white border-2 border-blue-300 rounded-2xl p-4 md:p-6 shadow-xl flex flex-col gap-4 w-full h-full">
        {/* Step Navigation Header */}
        <div className="flex justify-between items-start pb-4 border-b border-blue-100 shrink-0">
          <div>
            <h3 className="text-[16px] font-extrabold tracking-wider text-blue-900 uppercase flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-blue-500 animate-ping" />
              CĂN CHỈNH KHUNG CHỤP SẢN PHẨM (BƯỚC 2/3)
            </h3>
            <p className="text-xs text-slate-500 mt-1.5 leading-relaxed font-medium">
              Vui lòng đặt sản phẩm bao bì Carton lọt lòng khớp các dải tiêu
              chuẩn nét xanh lá, hoặc tải file ảnh trực tiếp từ máy để thực hiện đối chiếu.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => {
                stopCamera();
                setCurrentStep("select");
              }}
              className="px-4 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-all border border-slate-300 flex items-center gap-1.5 uppercase shadow-sm animate-fadeIn"
            >
              <ChevronLeft className="w-4 h-4" />
              Hủy & Trở về
            </button>
            {uploadedLocalImage ? (
              <button
                onClick={() => setCurrentStep("analyze")}
                className="px-8 py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl shadow-md border border-emerald-500 font-sans font-extrabold text-sm tracking-widest uppercase transition-all flex items-center gap-2 active:scale-95 animate-fadeIn"
              >
                <Eye className="w-5 h-5 animate-pulse" />
                ĐỐI CHIẾU ẢNH FILE
              </button>
            ) : (
              <button
                onClick={captureCameraAndCompare}
                className="px-8 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl shadow-md border border-blue-500 font-sans font-extrabold text-sm tracking-widest uppercase transition-all flex items-center gap-2 active:scale-95"
              >
                <Camera className="w-5 h-5 animate-bounce" />
                CHỤP
              </button>
            )}
          </div>
        </div>

        {/* Central visual camera workspace */}
        <div
          onDragOver={handleDragOver}
          onDrop={handleDrop}
          className="relative w-full flex-1 bg-slate-900 rounded-2xl overflow-hidden border border-slate-300 shadow-inner flex flex-col items-center justify-center min-h-[350px] py-1 cursor-crosshair group"
          title="Kéo thả file ảnh sản phẩm tại đây để thay thế camera"
        >
          <div
            className="relative w-full max-w-full max-h-full bg-black shadow-2xl flex items-center justify-center overflow-hidden border border-slate-800 transition-all duration-300"
            style={{ aspectRatio: `${aspect}` }}
          >
            {uploadedLocalImage ? (
              <div className="w-full h-full relative">
                <div className="absolute top-4 left-4 bg-blue-600 border border-blue-400 text-white font-mono text-[9px] px-2.5 py-1 rounded-md z-10 font-bold uppercase tracking-wider shadow-lg flex items-center gap-1.5">
                  <Upload className="w-3.5 h-3.5" />
                  HÌNH FILE TỪ MÁT TÍNH CHỜ ĐỐI CHIẾU
                </div>
                <img
                  src={uploadedLocalImage}
                  className="w-full h-full object-fill filter contrast-125 saturate-100 brightness-100"
                  alt="Uploaded file carton box layout"
                />
                <button
                  onClick={() => setUploadedLocalImage(null)}
                  className="absolute top-4 right-4 bg-red-600 hover:bg-red-700 text-white text-[10px] uppercase font-extrabold py-1.5 px-3 rounded-xl flex items-center gap-1 z-30 shadow hover:brightness-110 active:scale-95 transition-all"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Xóa & Bật lại Camera
                </button>
              </div>
            ) : isCameraActive ? (
              cameraMode === "dual" ? (
                isHorizontalSplit ? (
                  <div className="w-full h-full flex flex-row">
                    {/* LEFT CAMERA */}
                    <div 
                      className="relative h-full border-r border-emerald-500/30 flex items-center justify-center overflow-hidden bg-black transition-all duration-150"
                      style={{ width: `${dualSplitX}%` }}
                    >
                      <div className="absolute top-4 left-4 bg-emerald-600 border border-emerald-400 text-white font-mono text-[9px] px-2 py-0.5 rounded z-10 font-bold uppercase shadow">
                        📡 CAM 1 (TRÁI): {cameraSourceType1 === "ip" ? "IMOU IP" : "USB WEB"}
                      </div>
                      {cameraSourceType1 === "ip" ? (
                        <div className="w-full h-full relative">
                          <img
                            src={activePreset?.capturedUrl}
                            className="w-[200%] max-w-none h-full object-cover opacity-90 filter contrast-125 saturate-50 hover:brightness-110"
                            style={{ objectPosition: "0% 50%" }}
                            alt="Left half"
                          />
                          <video ref={videoRef} className="hidden" />
                        </div>
                      ) : (
                        <video
                          ref={videoRef}
                          playsInline
                          muted
                          className="w-full h-full object-cover filter contrast-125 saturate-50 hover:brightness-110"
                        />
                      )}
                    </div>

                    {/* RIGHT CAMERA */}
                    <div 
                      className="relative h-full flex items-center justify-center overflow-hidden bg-black transition-all duration-150"
                      style={{ width: `${100 - dualSplitX}%` }}
                    >
                      <div className="absolute top-4 left-4 bg-purple-600 border border-purple-400 text-white font-mono text-[9px] px-2 py-0.5 rounded z-10 font-bold uppercase shadow">
                        📡 CAM 2 (PHẢI): {cameraSourceType2 === "ip" ? "IMOU IP" : "USB WEB"}
                      </div>
                      {cameraSourceType2 === "ip" ? (
                        <div className="w-full h-full relative">
                          <img
                            src={activePreset?.capturedUrl}
                            className="w-[200%] max-w-none h-full object-cover opacity-90 filter contrast-125 saturate-50 hover:brightness-110"
                            style={{ objectPosition: "100% 50%" }}
                            alt="Right half"
                          />
                          <video ref={videoRef2} className="hidden" />
                        </div>
                      ) : (
                        <video
                          ref={videoRef2}
                          playsInline
                          muted
                          className="w-full h-full object-cover filter contrast-125 saturate-50 hover:brightness-110"
                        />
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="w-full h-full flex flex-col">
                    {/* TOP CAMERA */}
                    <div 
                      className="relative w-full border-b border-emerald-500/30 flex items-center justify-center overflow-hidden bg-black transition-all duration-150"
                      style={{ height: `${dualSplitY}%` }}
                    >
                      <div className="absolute top-4 left-4 bg-emerald-600 border border-emerald-400 text-white font-mono text-[9px] px-2 py-0.5 rounded z-10 font-bold uppercase shadow">
                        📡 CAM 1 (TRÊN): {cameraSourceType1 === "ip" ? "IMOU IP" : "USB WEB"}
                      </div>
                      {cameraSourceType1 === "ip" ? (
                        <div className="w-full h-full relative">
                          <img
                            src={activePreset?.capturedUrl}
                            className="w-full h-[200%] max-w-none object-cover opacity-90 filter contrast-125 saturate-50 hover:brightness-110"
                            style={{ objectPosition: "50% 0%" }}
                            alt="Top half"
                          />
                          <video ref={videoRef} className="hidden" />
                        </div>
                      ) : (
                        <video
                          ref={videoRef}
                          playsInline
                          muted
                          className="w-full h-full object-cover filter contrast-125 saturate-50 hover:brightness-110"
                        />
                      )}
                    </div>

                    {/* BOTTOM CAMERA */}
                    <div 
                      className="relative w-full flex items-center justify-center overflow-hidden bg-black transition-all duration-150"
                      style={{ height: `${100 - dualSplitY}%` }}
                    >
                      <div className="absolute top-4 left-4 bg-purple-600 border border-purple-400 text-white font-mono text-[9px] px-2 py-0.5 rounded z-10 font-bold uppercase shadow">
                        📡 CAM 2 (DƯỚI): {cameraSourceType2 === "ip" ? "IMOU IP" : "USB WEB"}
                      </div>
                      {cameraSourceType2 === "ip" ? (
                        <div className="w-full h-full relative">
                          <img
                            src={activePreset?.capturedUrl}
                            className="w-full h-[200%] max-w-none object-cover opacity-90 filter contrast-125 saturate-50 hover:brightness-110"
                            style={{ objectPosition: "50% 100%" }}
                            alt="Bottom half"
                          />
                          <video ref={videoRef2} className="hidden" />
                        </div>
                      ) : (
                        <video
                          ref={videoRef2}
                          playsInline
                          muted
                          className="w-full h-full object-cover filter contrast-125 saturate-50 hover:brightness-110"
                        />
                      )}
                    </div>
                  </div>
                )
              ) : (
                cameraSourceType === "ip" ? (
                  <div className="w-full h-full relative flex flex-col items-center justify-center">
                    <div className="absolute top-4 left-4 bg-emerald-600 border border-emerald-400 text-white font-mono text-[9.5px] px-2.5 py-1 rounded-md z-10 font-bold uppercase tracking-wider shadow">
                      📡 LIVE IP RTSP WEB-STREAM:{" "}
                      {ipCameraUrl.split("@").pop()?.split("/")[0] || "IP-CAMERA"}
                    </div>
                    <img
                      src={activePreset?.capturedUrl}
                      className="w-full h-full object-fill opacity-90 filter contrast-125 saturate-50"
                      alt="IP RTSP backup visual card"
                    />
                    <video ref={videoRef} className="hidden" />
                  </div>
                ) : (
                  <video
                    ref={videoRef}
                    playsInline
                    muted
                    className="w-full h-full object-fill filter contrast-125 saturate-50"
                  />
                )
              )
            ) : (
              <div className="text-center p-6 flex flex-col items-center justify-center h-full gap-3 bg-slate-800 w-full">
                <CameraOff className="w-12 h-12 text-slate-400 animate-pulse" />
                <div className="space-y-1">
                  <span className="text-xs text-red-400 font-extrabold uppercase tracking-wider block">
                    CHƯA KHỞI ĐỘNG CAMERA HOẶC KHÔNG KẾT NỐI KHÍ CỤ CỔNG USB
                  </span>
                  <span className="text-[10.5px] text-slate-400 block max-w-md mx-auto">
                    Thiết bị phụ trợ chưa sẵn sàng. Bạn có thể kéo thả tệp tin ảnh từ máy tính thẳng vào đây hoặc bật camera để liên kiết chụp.
                  </span>
                </div>
                <div className="flex gap-2.5 mt-1.5 justify-center">
                  <button
                    onClick={startCamera}
                    className="bg-blue-600 hover:bg-blue-700 text-white font-extrabold py-2.5 px-6 rounded-xl text-xs uppercase shadow-md tracking-wider transition-all min-w-[170px]"
                  >
                    🚀 Bật Camera
                  </button>
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold py-2.5 px-6 rounded-xl text-xs uppercase shadow-md tracking-wider transition-all flex items-center justify-center gap-1.5"
                  >
                    <Upload className="w-4 h-4" />
                    Tải ảnh từ máy...
                  </button>
                </div>
              </div>
            )}

            {/* Quick overlay crosshair lines (Dynamic viewport grid) */}
            <div className="absolute inset-0 pointer-events-none border border-emerald-500/10 z-10">
              <div 
                className="absolute left-0 right-0 h-[1px] border-t border-dashed border-emerald-500/40 transition-all duration-150" 
                style={{ top: `${cameraMode === "dual" ? dualSplitY : 50}%` }}
              />
              <div 
                className="absolute top-0 bottom-0 w-[1px] border-l border-dashed border-emerald-500/40 transition-all duration-150" 
                style={{ left: `${cameraMode === "dual" ? dualSplitX : 50}%` }}
              />
            </div>

            {/* Camera sweep effect */}
            <div
              id="camera-flash"
              className="absolute inset-0 bg-white opacity-0 transition-opacity duration-150 pointer-events-none z-30"
            />

            {/* Bounding Green Guidelines Box based on dynamic aspect and full product width/height */}
            <div
              className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none select-none z-20 border-[3px] border-emerald-500 shadow-[0_0_0_9999px_rgba(0,0,0,0.55)] flex items-center justify-center transition-all duration-300"
              style={{
                width: "92%",
                height: "92%",
              }}
            >
              {/* Translucent Master Template overlay fitted perfectly inside the green guidelines box for physical comparison */}
              {activePreset?.masterUrl && (
                <img
                  src={activePreset.masterUrl}
                  className="absolute inset-0 w-full h-full object-fill transition-opacity duration-150 pointer-events-none mix-blend-normal rounded"
                  style={{ opacity: masterOpacity / 100 }}
                  alt="Master reference template standard"
                />
              )}

              {/* Box metric tag */}
              <div className="absolute -top-6 left-[-3px] bg-emerald-600 border border-emerald-500 text-white px-3 py-0.5 rounded-t-lg text-[10px] font-mono font-bold whitespace-nowrap uppercase tracking-wider shadow">
                📐 CHUẨN MÔ HÌNH: {activePreset?.widthMm}x{activePreset?.heightMm}mm (Tỷ lệ {activePreset?.aspectRatioLabel || "Gốc"})
              </div>

              {/* Neon safety bracket overlays */}
              <div className="absolute -top-1 -left-1 w-8 h-8 border-l-[6px] border-t-[6px] border-emerald-500" />
              <div className="absolute -top-1 -right-1 w-8 h-8 border-r-[6px] border-t-[6px] border-emerald-500" />
              <div className="absolute -bottom-1 -left-1 w-8 h-8 border-l-[6px] border-b-[6px] border-emerald-500" />
              <div className="absolute -bottom-1 -right-1 w-8 h-8 border-r-[6px] border-b-[6px] border-emerald-500" />

              {/* Product Layout dividers for multi-product boards */}
              {activePreset?.layoutMode === "1x2_horizontal" && (
                <div className="absolute top-0 bottom-0 left-1/2 w-0.5 bg-emerald-500/80 -translate-x-1/2 border-dashed shadow" />
              )}
              {activePreset?.layoutMode === "2x1_vertical" && (
                <div className="absolute left-0 right-0 top-1/2 h-0.5 bg-emerald-500/80 -translate-y-1/2 border-dashed shadow" />
              )}

              {/* Focal Point center scope */}
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-12 h-12 border border-emerald-500/55 rounded-full flex items-center justify-center animate-[spin_4s_linear_infinite]">
                <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full" />
              </div>
            </div>

            {/* Floating Live Overlay Blending controls */}
            {activePreset?.masterUrl && (
              <div 
                className="absolute bottom-4 right-4 bg-slate-950/90 border border-slate-700 px-3 py-2 rounded-xl flex items-center gap-2.5 z-30 shadow-2xl backdrop-blur select-none pointer-events-auto" 
                onMouseDown={(e) => e.stopPropagation()}
              >
                <Sliders className="w-3.5 h-3.5 text-emerald-500" />
                <span className="text-emerald-400 font-mono text-[9px] font-extrabold whitespace-nowrap uppercase tracking-wider block">
                  ĐỘ MỜ MẪU:
                </span>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={masterOpacity}
                  onChange={(e) => setMasterOpacity(Number(e.target.value))}
                  className="w-20 accent-emerald-500 cursor-pointer h-1 bg-slate-800 rounded-lg appearance-none"
                />
                <span className="text-white font-mono text-[10px] font-extrabold w-8 text-right block">
                  {masterOpacity}%
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Dynamic Controls Row (Stitching sliders & Local file inputs for flexible alignments) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-1 border-t border-slate-100 pt-3 shrink-0">
          {/* Box 1: PC Image Uploader Dropzone / Input Selector */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 flex flex-col justify-between">
            <div>
              <span className="text-xs font-extrabold text-blue-900 tracking-wider uppercase block mb-1 flex items-center gap-1.5">
                <Upload className="w-3.5 h-3.5 text-emerald-600" />
                SỬ DỤNG ẢNH TỪ MÁY TÍNH ĐỂ ĐỐI CHIẾU MẪU
              </span>
              <p className="text-[10px] text-slate-500 font-medium leading-relaxed mb-2.5">
                Chế độ so khớp ảnh tĩnh: Thích hợp khi bạn đã xuất file chụp carton ra đĩa cứng của PC. Thử kéo thả trực tiếp file ảnh vào khung đen bên trên!
              </p>
            </div>
            
            <div className="flex gap-2">
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleImageFileChange}
                accept="image/*"
                className="hidden"
              />
              <button
                onClick={() => fileInputRef.current?.click()}
                className="flex-1 py-2.5 bg-white hover:bg-slate-50 border-2 border-dashed border-slate-300 text-slate-700 text-xs font-extrabold rounded-lg transition-all flex items-center justify-center gap-1.5 uppercase shadow-sm"
              >
                <Upload className="w-4 h-4 text-emerald-600" />
                Chọn hình ảnh từ thiết bị...
              </button>
              {uploadedLocalImage && (
                <button
                  onClick={() => {
                    setUploadedLocalImage(null);
                  }}
                  className="px-4.5 bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 text-xs font-bold rounded-lg transition-all flex items-center justify-center shadow-sm"
                  title="Xóa hình đã tải lên"
                >
                  Xóa
                </button>
              )}
            </div>
          </div>

          {/* Box 2: Split Stitching Sliders */}
          {cameraMode === "dual" ? (
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 flex flex-col justify-center">
              <span className="text-xs font-extrabold text-blue-900 tracking-wider uppercase block mb-2 flex items-center gap-1.5">
                <Sliders className="w-3.5 h-3.5 text-blue-500" />
                ĐIỀU CHỈNH TRỤC TÂM CHIA GHÉP (2 CAMERA)
              </span>
              
              <div className="space-y-3.5">
                {/* Horizontal split controller (Vertical dividing line alignment) */}
                <div>
                  <div className="flex justify-between items-center text-[10px] text-slate-500 font-extrabold uppercase mb-1">
                    <span>Tâm giữa dọc (Cột chia Trái / Phải):</span>
                    <span className="font-mono text-emerald-600 text-xs">{dualSplitX}%</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="range"
                      min="30"
                      max="70"
                      value={dualSplitX}
                      onChange={(e) => setDualSplitX(Number(e.target.value))}
                      className="flex-1 accent-emerald-500 cursor-pointer h-1 bg-slate-300 rounded"
                    />
                    <button
                      onClick={() => setDualSplitX(50)}
                      className="px-2 py-0.5 bg-white border border-slate-300 text-[9px] font-extrabold rounded hover:bg-slate-100 uppercase transition-all"
                    >
                      Mặc định
                    </button>
                  </div>
                </div>

                {/* Vertical split controller (Horizontal dividing line alignment) */}
                <div>
                  <div className="flex justify-between items-center text-[10px] text-slate-500 font-extrabold uppercase mb-1">
                    <span>Tâm giữa ngang (Dòng chia Trên / Dưới):</span>
                    <span className="font-mono text-emerald-600 text-xs">{dualSplitY}%</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="range"
                      min="30"
                      max="70"
                      value={dualSplitY}
                      onChange={(e) => setDualSplitY(Number(e.target.value))}
                      className="flex-1 accent-emerald-500 cursor-pointer h-1 bg-slate-300 rounded"
                    />
                    <button
                      onClick={() => setDualSplitY(50)}
                      className="px-2 py-0.5 bg-white border border-slate-300 text-[9px] font-extrabold rounded hover:bg-slate-100 uppercase transition-all"
                    >
                      Mặc định
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 flex flex-col justify-center items-center text-center">
              <span className="text-[10px] text-slate-400 font-extrabold uppercase tracking-widest block mb-1">
                ⚙️ CÂN CHỈNH BÙ SAI LỆCH 2 CAMERA
              </span>
              <p className="text-[10.5px] text-slate-500 max-w-sm font-medium leading-relaxed">
                Tính năng hiệu chỉnh "Tâm giữa dọc" (trục X) và "Tâm giữa ngang" (trục Y) tự động hiển thị khi lắp đặt **2 Camera song hành** nhằm bù trừ phần rìa gối chồng thấu kính.
              </p>
            </div>
          )}
        </div>

        {/* Any Camera connection failures */}
        {cameraError && !uploadedLocalImage && (
          <div className="text-xs text-red-600 bg-red-50 border border-red-200 p-3 rounded-xl font-bold shadow-sm shrink-0">
            {cameraError}
          </div>
        )}
      </div>
    </div>
  );
}
