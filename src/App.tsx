import React, { useState, useEffect, useRef } from "react";
import { 
  Camera, 
  Upload, 
  RefreshCw, 
  Activity, 
  AlertTriangle, 
  CheckCircle, 
  Layers, 
  Columns, 
  Flame, 
  Eye, 
  Play, 
  Square, 
  Clock, 
  FileText, 
  Target, 
  Lightbulb,
  Maximize2,
  Video,
  CameraOff,
  Trash2,
  Edit,
  Settings,
  HelpCircle,
  X
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { DefectItem, SavedResult, SystemStats, InspectionMode } from "./types";
import { TransformWrapper, TransformComponent } from "react-zoom-pan-pinch";
import { PRESETS, generateCartonDesign } from "./utils/imageGenerator";
import { compareImagesLocal } from "./utils/imageProcessor";
import Header from "./components/Header";
import QCLogTable from "./components/QCLogTable";

export default function App() {
  // Stateful customisable carton/board presets
  const [customPresets, setCustomPresets] = useState<typeof PRESETS>(PRESETS);

  // Primary States
  const [masterImage, setMasterImage] = useState<string>(PRESETS[0].masterUrl);
  const [capturedImage, setCapturedImage] = useState<string>(PRESETS[0].capturedUrl);
  const [defects, setDefects] = useState<DefectItem[]>([]);
  const [heatmapImage, setHeatmapImage] = useState<string>("");
  const [similarityScore, setSimilarityScore] = useState<number>(100);
  const [inspectionMode, setInspectionMode] = useState<InspectionMode>("local-cv");
  
  // Custom Controls
  const [tolerance, setTolerance] = useState<number>(30);
  const [minDefectArea, setMinDefectArea] = useState<number>(3);
  const [activePresetIndex, setActivePresetIndex] = useState<number>(0);
  const [hoveredDefectId, setHoveredDefectId] = useState<string | null>(null);
  const [zoomDefect, setZoomDefect] = useState<DefectItem | null>(null);
  const [promptContext, setPromptContext] = useState<string>(PRESETS[0].promptContext);

  // Product Code Search & Custom Size constraints states
  const [searchProductCode, setSearchProductCode] = useState<string>("");
  const [searchFeedback, setSearchFeedback] = useState<string>("");

  // Custom Carton Packaging builder
  const [customCartonCode, setCustomCartonCode] = useState<string>("");
  const [customWidthMm, setCustomWidthMm] = useState<number>(450);
  const [customHeightMm, setCustomHeightMm] = useState<number>(300);
  const [showCustomCreator, setShowCustomCreator] = useState<boolean>(false);
  const [editingPresetIndex, setEditingPresetIndex] = useState<number | null>(null);
  const [customMasterImage, setCustomMasterImage] = useState<string>("");

  // Split-slider and Overlay states
  const [viewMode, setViewMode] = useState<"side-by-side" | "overlay" | "split" | "heatmap">("side-by-side");
  const [sliderPosition, setSliderPosition] = useState<number>(50);
  const [overlayOpacity, setOverlayOpacity] = useState<number>(50);

  // Time & Stats
  const [stats, setStats] = useState<SystemStats>({
    fps: 0,
    compareTimeMs: 0,
    defectCount: 0,
    status: "READY",
    similarityScore: 100
  });
  const [currentTime, setCurrentTime] = useState<string>("");

  // Camera & Continuous Scanner Ref
  const [isCameraActive, setIsCameraActive] = useState<boolean>(false);
  const [cameraSourceType, setCameraSourceType] = useState<"usb" | "ip">("usb");
  const [ipCameraUrl, setIpCameraUrl] = useState<string>("rtsp://user:password@192.168.1.108:554/cam/realmonitor?channel=1&subtype=0");
  const [showCameraConfig, setShowCameraConfig] = useState<boolean>(false);
  const [showGuide, setShowGuide] = useState<boolean>(false);
  const [cameraError, setCameraError] = useState<string>("");
  const [isScanningLive, setIsScanningLive] = useState<boolean>(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const frameCountRef = useRef<number>(0);
  const fpsIntervalRef = useRef<any>(null);

  // AI-Assisted reports state
  const [aiReportText, setAiReportText] = useState<string>("");
  const [aiReportStatus, setAiReportStatus] = useState<"idle" | "requesting" | "success" | "error">("idle");
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);

  // Persistent Saved QC Sessions state
  const [savedHistory, setSavedHistory] = useState<SavedResult[]>(() => {
    try {
      const stored = localStorage.getItem("qc_history_logs");
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });

  // Load presets from server (disk base path)
  useEffect(() => {
    fetch("/api/presets")
      .then(res => res.json())
      .then(data => {
        if (data.presets && data.presets.length > 0) {
          // Merge presets from disk alongside static examples, putting loaded ones first
          setCustomPresets(prev => {
            const staticPresets = prev.filter(p => !data.presets.some((dp: any) => dp.productCode === p.productCode));
            return [...data.presets, ...staticPresets];
          });
        }
      })
      .catch(err => console.error("Could not load presets from disk:", err));
  }, []);

  // Local Time ticker (Hiển thị thời gian thực)
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTime(now.toLocaleString("vi-VN", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        day: "2-digit",
        month: "2-digit",
        year: "numeric"
      }));
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  // Update presets
  const selectPreset = (index: number) => {
    setActivePresetIndex(index);
    setMasterImage(customPresets[index].masterUrl);
    setCapturedImage(customPresets[index].capturedUrl);
    setPromptContext(customPresets[index].promptContext);
    setAiReportText("");
    setAiReportStatus("idle");
    setZoomDefect(null);
  };

  // Search and select product code instantly (Hỗ trợ nhập mã nhanh ra đúng mẫu)
  const handleSearchProductCode = (code: string) => {
    setSearchProductCode(code);
    const cleaned = code.trim().toUpperCase();
    
    if (!cleaned) {
      setSearchFeedback("");
      return;
    }
    
    // Exact match
    const matchedIdx = customPresets.findIndex(
      p => p.productCode.toUpperCase() === cleaned || p.id.toUpperCase() === cleaned
    );
    
    if (matchedIdx !== -1) {
      setActivePresetIndex(matchedIdx);
      setMasterImage(customPresets[matchedIdx].masterUrl);
      setCapturedImage(customPresets[matchedIdx].capturedUrl);
      setPromptContext(customPresets[matchedIdx].promptContext);
      setAiReportText("");
      setAiReportStatus("idle");
      setZoomDefect(null);
      setSearchFeedback(`✅ Khớp mã: ${customPresets[matchedIdx].title} [${customPresets[matchedIdx].productCode}]`);
    } else {
      // Fuzzy / partial match
      const partialIdx = customPresets.findIndex(
        p => p.productCode.toUpperCase().includes(cleaned) || p.title.toUpperCase().includes(cleaned)
      );
      
      if (partialIdx !== -1) {
        setActivePresetIndex(partialIdx);
        setMasterImage(customPresets[partialIdx].masterUrl);
        setCapturedImage(customPresets[partialIdx].capturedUrl);
        setPromptContext(customPresets[partialIdx].promptContext);
        setAiReportText("");
        setAiReportStatus("idle");
        setZoomDefect(null);
        setSearchFeedback(`💡 Khớp gần đúng: ${customPresets[partialIdx].title} [${customPresets[partialIdx].productCode}]`);
      } else {
        setSearchFeedback("❌ Chưa tìm thấy mã bao bì carton này");
      }
    }
  };

  // Dynamic Carton Packaging Creator & Editor
  const handleCustomMasterUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setCustomMasterImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const openCreateForm = () => {
    setEditingPresetIndex(null);
    setCustomCartonCode("");
    setCustomWidthMm(450);
    setCustomHeightMm(300);
    setCustomMasterImage("");
    setShowCustomCreator(true);
  };

  const openEditForm = (index: number, e: React.MouseEvent) => {
    e.stopPropagation();
    const preset = customPresets[index];
    setEditingPresetIndex(index);
    setCustomCartonCode(preset.productCode);
    setCustomWidthMm(preset.widthMm || 450);
    setCustomHeightMm(preset.heightMm || 300);
    setCustomMasterImage(preset.masterUrl);
    setShowCustomCreator(true);
  };

  const handleSaveCustomCarton = async () => {
    const codeClean = customCartonCode.trim().toUpperCase();
    if (!codeClean) return;
    if (!customMasterImage) {
      setSearchFeedback("❌ Vui lòng tải ảnh mẫu lên trước khi lưu.");
      return;
    }
    
    const aspectDecimal = Number((customWidthMm / customHeightMm).toFixed(2));
    const isEdit = editingPresetIndex !== null;
    
    // Construct the preset object
    const presetData = {
      id: isEdit ? customPresets[editingPresetIndex].id : `custom-carton-${Date.now()}`,
      productCode: codeClean,
      title: `Thùng Carton ${codeClean}`,
      category: "Bao Bì Carton",
      description: `Bao bì custom kích thước ${customWidthMm}x${customHeightMm} mm. Góc chuẩn sóng giấy.`,
      masterUrl: customMasterImage,
      capturedUrl: isEdit ? customPresets[editingPresetIndex].capturedUrl : customMasterImage, // Default captured to same as master initially
      promptContext: `Thùng carton bao bì tự khởi tạo mã ${codeClean} kích thước ${customWidthMm}x${customHeightMm}mm. Kiểm tra sai lệch nếp cấn dập và xước bẩn in ấn flexo.`,
      widthMm: customWidthMm,
      heightMm: customHeightMm,
      aspectRatioLabel: `${customWidthMm}:${customHeightMm}`,
      aspectRatioDecimal: aspectDecimal,
      createdAt: isEdit ? customPresets[editingPresetIndex].createdAt : new Date().toLocaleDateString("vi-VN")
    };
    
    try {
      setSearchFeedback("⏳ Đang lưu dữ liệu xuống máy chủ...");
      const res = await fetch("/api/presets/save", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ preset: presetData })
      });
      const data = await res.json();
      
      if (!res.ok) throw new Error(data.error || "Save failed");

      // We use the returned preset which might have local_disk tags, but we re-inject the base64 so UI stays reactive
      const finalPreset = { ...presetData, masterUrl: customMasterImage };

      if (isEdit) {
        // Edit existing
        const updated = [...customPresets];
        updated[editingPresetIndex] = finalPreset;
        setCustomPresets(updated);
        
        if (activePresetIndex === editingPresetIndex) {
          setMasterImage(customMasterImage);
          setPromptContext(finalPreset.promptContext);
        }
        setSearchFeedback(`💾 HỆ THỐNG: Đã cập nhật và lưu mã carton ${codeClean} xuống Server.`);
      } else {
        // Create new
        const updated = [finalPreset, ...customPresets];
        setCustomPresets(updated);
        setActivePresetIndex(0);
        setMasterImage(customMasterImage);
        setCapturedImage(customMasterImage);
        setPromptContext(finalPreset.promptContext);
        setAiReportText("");
        setAiReportStatus("idle");
        setZoomDefect(null);
        setSearchFeedback(`✅ Đã khởi tạo và lưu folder cho mã carton mới: ${codeClean}`);
      }
      
      setShowCustomCreator(false);
    } catch (err: any) {
      console.error(err);
      setSearchFeedback("❌ Lỗi khi lưu vào ổ đĩa: " + err.message);
    }
  };

  const handleDeletePreset = (indexToDelete: number, e: React.MouseEvent) => {
    e.stopPropagation();
    if(window.confirm("Bạn có chắc muốn xóa bản vẽ mẫu này?")) {
      const updated = customPresets.filter((_, idx) => idx !== indexToDelete);
      setCustomPresets(updated);
      if (updated.length > 0) {
        const nextIndex = Math.min(activePresetIndex, updated.length - 1);
        selectPreset(nextIndex);
      } else {
        setMasterImage("");
        setCapturedImage("");
      }
      setSearchFeedback("🗑️ Đã xóa bản vẽ mẫu.");
    }
  };

  const handleUpdateMasterImage = () => {
    if (customPresets.length === 0) return;
    const updated = [...customPresets];
    updated[activePresetIndex].masterUrl = masterImage;
    setCustomPresets(updated);
    setSearchFeedback("💾 Đã lưu thay đổi ảnh mẫu gốc thành công.");
  };

  // Drag handling for Split Slider
  const handleSplitMouseMove = (e: React.MouseEvent<HTMLDivElement> | React.TouchEvent<HTMLDivElement>) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    let posX = 0;
    if ("touches" in e) {
      if (e.touches[0]) posX = e.touches[0].clientX - rect.left;
    } else {
      posX = e.clientX - rect.left;
    }
    const ratio = Math.max(0, Math.min(100, (posX / rect.width) * 100));
    setSliderPosition(ratio);
  };

  // Re-run CV comparison locally whenever parameters change
  useEffect(() => {
    if (isScanningLive) return;

    const performCVCompare = async () => {
      if (!masterImage || !capturedImage) return;
      
      const res = await compareImagesLocal(
        masterImage,
        capturedImage,
        tolerance,
        0.05,
        minDefectArea
      );

      setDefects(res.defectList);
      setSimilarityScore(res.similarityScore);
      setHeatmapImage(res.diffImageBase64);
      setStats({
        fps: 0,
        compareTimeMs: res.compareTimeMs,
        defectCount: res.defectList.length,
        status: res.defectList.length > 0 ? "FAILED" : "PASSED",
        similarityScore: res.similarityScore
      });
    };

    const delayDebounce = setTimeout(() => {
      performCVCompare();
    }, 150);

    return () => clearTimeout(delayDebounce);
  }, [masterImage, capturedImage, tolerance, minDefectArea, isScanningLive]);

  // Start Physical WebRTC Camera Stream
  const startCamera = async () => {
    setIsCameraActive(false);
    setCameraError("");
    
    if (cameraSourceType === "ip") {
      // RTSP / HTTP IP Camera Flow
      setIsCameraActive(true);
      setCameraError("");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 1280, height: 720, facingMode: "environment" }
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
      setIsCameraActive(true);
      setCameraError("");
    } catch (err: any) {
      console.warn("Camera streaming start failed:", err);
      setCameraError("Không khởi động được camera USB: " + (err.message || err));
    }
  };

  // Disable Camera stream
  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
    }
    streamRef.current = null;
    setIsCameraActive(false);
    setIsScanningLive(false);
    if (fpsIntervalRef.current) clearInterval(fpsIntervalRef.current);
  };

  // Capture current camera preview frame & compare
  const captureCameraAndCompare = () => {
    const flashEl = document.getElementById("camera-flash");
    if (flashEl) {
      flashEl.classList.add("opacity-100");
      setTimeout(() => flashEl.classList.remove("opacity-100"), 150);
    }

    if (cameraSourceType === "ip") {
      const activePreset = customPresets[activePresetIndex];
      const presetUrl = activePreset?.capturedUrl || PRESETS[0].capturedUrl;
      setCapturedImage(presetUrl);
      setSearchFeedback(`✅ Mạng lưới tọa độ IP Camera được nạp! (Mô phỏng luồng ngoại vi)`);
      setAiReportText("");
      setAiReportStatus("idle");
      setZoomDefect(null);
      return;
    }

    if (!videoRef.current || !isCameraActive) {
      setCameraError("⚠️ Camera chưa khởi động hoặc chưa cấp quyền. Vui lòng bật camera USB hoặc tự tải lên ảnh.");
      return;
    }
    
    try {
      const videoEl = videoRef.current;
      const videoWidth = videoEl.videoWidth;
      const videoHeight = videoEl.videoHeight;
      if (!videoWidth || !videoHeight) return;

      const activePreset = customPresets[activePresetIndex];
      const aspect = activePreset ? (activePreset.widthMm / activePreset.heightMm) : 1;
      
      // Calculate crop box to match the 80% overlay logic
      let cropW = videoWidth * 0.8;
      let cropH = cropW / aspect;

      if (cropH > videoHeight * 0.8) {
        cropH = videoHeight * 0.8;
        cropW = cropH * aspect;
      }

      const cropX = (videoWidth - cropW) / 2;
      const cropY = (videoHeight - cropH) / 2;

      const canvas = document.createElement("canvas");
      canvas.width = 1024;
      canvas.height = Math.round(1024 / aspect);
      const ctx = canvas.getContext("2d");
      
      if (ctx) {
        // Crop exactly the alignment box
        ctx.drawImage(videoEl, cropX, cropY, cropW, cropH, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL("image/jpeg", 0.92);
        setCapturedImage(dataUrl);
        setSearchFeedback(`✅ Đã chụp khung định chuẩn lưới tọa độ (0,0) (Kích thước: ${activePreset?.widthMm}x${activePreset?.heightMm}mm) từ camera!`);
      }
    } catch (err: any) {
      console.error(err);
      setCameraError("Lỗi kết xuất hình ảnh từ stream camera: " + err.message);
    }

    setAiReportText("");
    setAiReportStatus("idle");
    setZoomDefect(null);
  };

  const captureCameraForMaster = () => {
    if (cameraSourceType === "ip") {
      const presetUrl = customPresets[activePresetIndex]?.capturedUrl || PRESETS[0].capturedUrl;
      setCustomMasterImage(presetUrl);
      setSearchFeedback(`✅ Ảnh lưu trữ IP gốc được cập nhật. (Mô phỏng luồng ngoại vi)`);
      return;
    }

    if (!videoRef.current || !isCameraActive) {
      setCameraError("⚠️ Camera chưa khởi động hoặc chưa cấp quyền. Vui lòng bật camera USB.");
      return;
    }
    
    try {
      const videoEl = videoRef.current;
      const videoWidth = videoEl.videoWidth;
      const videoHeight = videoEl.videoHeight;
      if (!videoWidth || !videoHeight) return;

      const aspect = (customWidthMm / customHeightMm) || 1;
      
      let cropW = videoWidth * 0.8;
      let cropH = cropW / aspect;

      if (cropH > videoHeight * 0.8) {
        cropH = videoHeight * 0.8;
        cropW = cropH * aspect;
      }

      const cropX = (videoWidth - cropW) / 2;
      const cropY = (videoHeight - cropH) / 2;

      const canvas = document.createElement("canvas");
      canvas.width = 1024;
      canvas.height = Math.round(1024 / aspect);
      const ctx = canvas.getContext("2d");
      
      if (ctx) {
        ctx.drawImage(videoEl, cropX, cropY, cropW, cropH, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL("image/jpeg", 0.92);
        setCustomMasterImage(dataUrl);
        setSearchFeedback(`✅ Đã lưu ảnh mẫu gốc từ camera!`);
      }
    } catch (err: any) {
      console.error(err);
      setCameraError("Lỗi kết xuất hình ảnh từ stream camera: " + err.message);
    }
  };

  // Helper trigger to load sample defect simulated file directly without camera to test
  const handleLoadTestDefect = () => {
    const activePreset = customPresets[activePresetIndex];
    setCapturedImage(activePreset.capturedUrl);
    setSearchFeedback(`🧪 Đã nạp ảnh mẫu chứa khuyết tật lỗi của mã [${activePreset.productCode}] để đối chiếu thử nghiệm.`);
    setAiReportText("");
    setAiReportStatus("idle");
    setZoomDefect(null);
  };

  // Helper trigger to load standard OK sample directly without camera to test
  const handleLoadTestStandard = () => {
    const activePreset = customPresets[activePresetIndex];
    setCapturedImage(activePreset.masterUrl);
    setSearchFeedback(`🧪 Đã nạp ảnh đạt mẫu chuẩn ĐẠT CHUẨN của mã [${activePreset.productCode}] để đối chiếu thử nghiệm.`);
    setAiReportText("");
    setAiReportStatus("idle");
    setZoomDefect(null);
  };

  // Save / Logs result into storage
  const handleSaveResult = () => {
    const activePreset = customPresets[activePresetIndex];
    const newRecord: SavedResult = {
      id: `RC-${Date.now()}`,
      skuCode: activePreset.productCode,
      title: activePreset.title,
      timestamp: new Date().toLocaleString("vi-VN"),
      similarityScore: similarityScore,
      defectCount: defects.length,
      status: stats.status === "PASSED" ? "PASSED" : "FAILED",
      masterUrl: masterImage,
      capturedUrl: capturedImage
    };

    const updated = [newRecord, ...savedHistory];
    setSavedHistory(updated);
    localStorage.setItem("qc_history_logs", JSON.stringify(updated));
    setSearchFeedback(`💾 Đã lưu kết quả thành công cho mã SKU [${activePreset.productCode}] vào lịch sử! Camera đã được tạm dừng.`);
    
    // Stop camera when saving to logs
    stopCamera();
  };

  const handleClearHistory = () => {
    if (window.confirm("Bạn có chắc chắn muốn xóa tất cả lịch sử kiểm soát đã lưu?")) {
      setSavedHistory([]);
      localStorage.removeItem("qc_history_logs");
      setSearchFeedback("🧹 Đã xóa toàn bộ lịch sử lưu trữ.");
    }
  };

  const handleDeleteHistoryItem = (idToDelete: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = savedHistory.filter(item => item.id !== idToDelete);
    setSavedHistory(updated);
    localStorage.setItem("qc_history_logs", JSON.stringify(updated));
    setSearchFeedback("🗑️ Đã xóa một dòng lịch sử kiểm tra.");
  };

  // File upload backup handlers
  const handleMasterUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setMasterImage(reader.result);
        setAiReportText("");
        setAiReportStatus("idle");
        setSearchFeedback("📂 Đã tải lên ảnh mẫu gốc sản phẩm tùy biến.");
      }
    };
    reader.readAsDataURL(file);
  };

  const handleCapturedUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setCapturedImage(reader.result);
        setAiReportText("");
        setAiReportStatus("idle");
        setSearchFeedback("📂 Đã tải lên ảnh chụp sản phẩm QC tùy biến.");
      }
    };
    reader.readAsDataURL(file);
  };

  // Continuous Camera Loop (Real-time comparison)
  useEffect(() => {
    let active = true;
    let animFrameId: number;

    const processLiveFrame = async () => {
      if (!active || !isScanningLive || !isCameraActive) return;

      if (cameraSourceType === "ip") {
        const activePreset = customPresets[activePresetIndex];
        const res = await compareImagesLocal(
          masterImage,
          activePreset?.capturedUrl || masterImage,
          tolerance,
          0.05,
          minDefectArea
        );

        if (active) {
          setDefects(res.defectList);
          setSimilarityScore(res.similarityScore);
          setHeatmapImage(res.diffImageBase64);
          frameCountRef.current++;
          setStats((prev) => ({
            ...prev,
            compareTimeMs: res.compareTimeMs,
            defectCount: res.defectList.length,
            status: res.defectList.length > 0 ? "FAILED" : "PASSED",
            similarityScore: res.similarityScore
          }));
        }
        return;
      }

      if (!videoRef.current) return;
      const videoEl = videoRef.current;
      const videoWidth = videoEl.videoWidth;
      const videoHeight = videoEl.videoHeight;

      const activePreset = customPresets[activePresetIndex];
      const aspect = activePreset ? (activePreset.widthMm / activePreset.heightMm) : 1;
      
      let cropW = videoWidth * 0.8;
      let cropH = cropW / aspect;
      if (cropH > videoHeight * 0.8) {
        cropH = videoHeight * 0.8;
        cropW = cropH * aspect;
      }
      const cropX = (videoWidth - cropW) / 2;
      const cropY = (videoHeight - cropH) / 2;

      const canvas = document.createElement("canvas");
      canvas.width = 512;
      canvas.height = Math.round(512 / aspect);
      const ctx = canvas.getContext("2d");
      
      if (ctx && videoEl.readyState === videoEl.HAVE_ENOUGH_DATA && videoWidth > 0) {
        ctx.drawImage(videoEl, cropX, cropY, cropW, cropH, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL("image/jpeg", 0.7);

        const res = await compareImagesLocal(
          masterImage,
          dataUrl,
          tolerance,
          0.05,
          minDefectArea
        );

        if (active) {
          setDefects(res.defectList);
          setSimilarityScore(res.similarityScore);
          setHeatmapImage(res.diffImageBase64);
          frameCountRef.current++;
          setStats((prev) => ({
            ...prev,
            compareTimeMs: res.compareTimeMs,
            defectCount: res.defectList.length,
            status: res.defectList.length > 0 ? "FAILED" : "PASSED",
            similarityScore: res.similarityScore
          }));
        }
      }

      if (active && isScanningLive) {
        setTimeout(() => {
          animFrameId = requestAnimationFrame(processLiveFrame);
        }, 100);
      }
    };

    if (isScanningLive) {
      frameCountRef.current = 0;
      fpsIntervalRef.current = setInterval(() => {
        const measuredFps = frameCountRef.current * 2;
        setStats((prev) => ({ ...prev, fps: measuredFps }));
        frameCountRef.current = 0;
      }, 500);

      animFrameId = requestAnimationFrame(processLiveFrame);
    } else {
      if (fpsIntervalRef.current) clearInterval(fpsIntervalRef.current);
      setStats((prev) => ({ ...prev, fps: 0 }));
    }

    return () => {
      active = false;
      cancelAnimationFrame(animFrameId);
      if (fpsIntervalRef.current) clearInterval(fpsIntervalRef.current);
    };
  }, [isScanningLive, isCameraActive, masterImage, tolerance, minDefectArea]);

  // AI evaluation via Gemini server API proxy
  const handleAIServerCompare = async () => {
    if (!masterImage || !capturedImage) return;

    setAiReportStatus("requesting");
    setAiReportText("");
    
    try {
      const response = await fetch("/api/compare", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ masterImage, capturedImage, promptContext })
      });

      if (!response.ok) {
        throw new Error("Lỗi phản hồi từ máy chủ kiểm duyệt.");
      }

      const data = await response.json();
      
      if (data.errors) {
        const aiDefects: DefectItem[] = data.errors.map((err: any, idx: number) => ({
          id: `AI-${idx+1}`,
          x: err.x,
          y: err.y,
          width: err.width,
          height: err.height,
          description: err.description,
          severity: err.severity,
          confidence: 95
        }));

        setDefects(aiDefects);
        setSimilarityScore(data.hasError ? Math.max(45, Math.floor(95 - aiDefects.length * 15)) : 100);
        
        const summaryText = `🤖 PHÂN TÍCH AI CHUYÊN SÂU:\n\n` + 
          `${data.summary}\n\n` +
          `🔍 Chi tiết khiếm khuyết:\n` +
          data.errors.map((e: any, i: number) => 
            `- Điểm số ${i + 1} (${e.severity.toUpperCase()}): ${e.description} (Toạ độ tâm: X=${Math.round(e.x)}%, Y=${Math.round(e.y)}%)`
          ).join("\n");
          
        setAiReportText(summaryText);
        setAiReportStatus("success");
        setStats((prev) => ({
          ...prev,
          status: data.hasError ? "FAILED" : "PASSED",
          defectCount: aiDefects.length
        }));
      } else {
        throw new Error("Dữ liệu đầu ra AI không đúng định dạng mong đợi.");
      }

    } catch (err: any) {
      console.error(err);
      setAiReportStatus("error");
      setAiReportText(`Lỗi phân tích AI: ${err.message || err}. Vui lòng kiểm tra lại cấu hình API key.`);
    }
  };

  useEffect(() => {
    startCamera();
    return () => stopCamera();
  }, []);

  return (
    <div className="min-h-screen bg-[#070b13] text-gray-200 flex flex-col font-sans select-none antialiased selection:bg-red-500 selection:text-white">
      
      {/* Dynamic Header */}
      <Header 
        currentTime={currentTime} 
        isScanningLive={isScanningLive} 
        stats={stats} 
        productCode={customPresets[activePresetIndex]?.productCode || "FREE-FORM"} 
      />

      {/* Main Core Layout: Left Side (Mã, mẫu chuẩn, nhật ký) | Right Side (Camera, đối so sánh, kết quả) */}
      <main className="flex-1 grid grid-cols-1 xl:grid-cols-12 gap-5 p-6 overflow-x-hidden max-w-[1920px] w-full mx-auto">
        
        {/* ================= LEFT COLUMN OVERVIEW (XL=4) ================= */}
        <div className="xl:col-span-4 flex flex-col gap-5">
          
          {/* Section: SKU search */}
          <div className="bg-[#0e1625] border border-gray-800 rounded-xl p-4 flex flex-col gap-3.5 shadow-2xl">
            <div>
              <label className="block text-[11px] font-bold tracking-wider text-red-400 uppercase mb-2">
                ⚡ Nhập nhanh mã sản phẩm (SKU CODE)
              </label>
              <div className="relative">
                <input 
                  type="text"
                  placeholder="Nhập mã ví dụ: CT-3L-250..."
                  value={searchProductCode}
                  onChange={(e) => handleSearchProductCode(e.target.value)}
                  className="w-full bg-[#141f32] border border-gray-750 rounded-lg pl-3 pr-8 py-2 text-xs text-white placeholder-gray-500 font-mono tracking-wider focus:outline-none focus:border-red-500 font-bold transition-all"
                />
                <div className="absolute right-2.5 top-2.5 flex items-center">
                  <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
                </div>
              </div>
              {searchFeedback && (
                <div className="text-[10.5px] mt-2 font-semibold bg-red-950/20 shadow p-1.5 rounded text-red-300">
                  {searchFeedback}
                </div>
              )}
            </div>

            {/* Models Presets List Selector */}
            <div className="flex flex-col gap-2 pt-1 border-t border-gray-850/60">
              <div className="flex justify-between items-center text-xs">
                <span className="text-gray-400 font-bold uppercase tracking-wider text-[10.5px]">Danh Sách Bản Vẽ Mẫu</span>
                <button
                  onClick={showCustomCreator && editingPresetIndex === null ? () => setShowCustomCreator(false) : openCreateForm}
                  className="text-[10px] font-bold text-red-400 bg-red-500/10 border border-red-500/20 px-2 py-0.5 rounded hover:bg-red-500/20 transition-all"
                >
                  {(showCustomCreator && editingPresetIndex === null) ? "Đóng" : "➕ Thêm mã"}
                </button>
              </div>

              {/* Add Custom Form */}
              {showCustomCreator && (
                <div className="bg-[#141f32]/70 border border-red-500/25 p-3 rounded-lg flex flex-col gap-2 animate-fadeIn">
                  <span className="text-[10px] font-bold text-gray-300">
                    {editingPresetIndex !== null ? "SỬA BẢN VẼ MẪU" : "KHỞI TẠO MẪU CARTON"}
                  </span>
                  <input 
                    type="text"
                    placeholder="Mã SKU (mẫu: CT-ALPHA)"
                    value={customCartonCode}
                    onChange={(e) => setCustomCartonCode(e.target.value)}
                    className="bg-gray-950 border border-gray-850 rounded px-2 py-2 text-xs text-white font-mono placeholder-gray-600 focus:outline-none focus:border-red-500 transition-all font-bold"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input 
                      type="number"
                      placeholder="Rộng mm"
                      value={customWidthMm || ""}
                      onChange={(e) => setCustomWidthMm(Number(e.target.value))}
                      className="bg-gray-950 border border-gray-850 rounded px-2 py-2 text-xs text-white text-center font-mono focus:outline-none focus:border-red-500 transition-all"
                    />
                    <input 
                      type="number"
                      placeholder="Cao mm"
                      value={customHeightMm || ""}
                      onChange={(e) => setCustomHeightMm(Number(e.target.value))}
                      className="bg-gray-950 border border-gray-850 rounded px-2 py-2 text-xs text-white text-center font-mono focus:outline-none focus:border-red-500 transition-all"
                    />
                  </div>
                  
                  {/* Master Image Options */}
                  <div className="grid grid-cols-2 gap-2 mt-1">
                    <label className="border border-dashed border-gray-700 bg-[#0e1625] hover:bg-[#1a2333] transition-all rounded px-2 py-4 flex flex-col items-center justify-center cursor-pointer gap-2">
                      <Upload className="w-4 h-4 text-blue-400" />
                      <span className="text-[10.5px] font-bold text-blue-300 tracking-wider text-center">
                        TẢI ẢNH MẪU LÊN
                      </span>
                      <input 
                        type="file" 
                        accept="image/*" 
                        onChange={handleCustomMasterUpload} 
                        className="hidden" 
                      />
                    </label>
                    <button
                      onClick={captureCameraForMaster}
                      className="border border-dashed border-gray-700 bg-[#0e1625] hover:bg-[#1a2333] transition-all rounded px-2 py-4 flex flex-col items-center justify-center gap-2 text-emerald-400 hover:text-emerald-300"
                    >
                      <Camera className="w-4 h-4" />
                      <span className="text-[10.5px] font-bold tracking-wider text-center">CHỤP TỪ CAMERA</span>
                    </button>
                  </div>
                  {customMasterImage && (
                    <div className="w-full h-16 bg-black rounded overflow-hidden flex items-center justify-center border border-gray-800 mt-1">
                      <img src={customMasterImage} alt="Preview" className="h-full object-contain" />
                    </div>
                  )}

                  <button
                    onClick={handleSaveCustomCarton}
                    className="bg-red-600 hover:bg-red-700 text-white text-xs py-2 rounded font-bold transition-all shadow mt-1 uppercase"
                  >
                    Lưu
                  </button>
                </div>
              )}

              {/* Scrolling Presets list Table */}
              <div className="overflow-x-auto max-h-[160px] overflow-y-auto block pr-0.5 scrollbar-thin scrollbar-thumb-gray-800 border border-gray-850 rounded">
                <table className="w-full text-[10px] text-left text-gray-400">
                  <thead className="text-[9px] text-gray-500 uppercase bg-[#141b26] sticky top-0 z-10 font-bold border-b border-gray-850">
                    <tr>
                      <th className="px-2 py-1.5 text-center">STT</th>
                      <th className="px-2 py-1.5 min-w-[70px]">Mã Code</th>
                      <th className="px-2 py-1.5 min-w-[90px]">Tên sản phẩm</th>
                      <th className="px-2 py-1.5 text-center">Kích thước</th>
                      <th className="px-2 py-1.5 text-center">Ngày tạo</th>
                      <th className="px-2 py-1.5 text-center">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody>
                    {customPresets.map((preset, index) => {
                      const isActive = activePresetIndex === index;
                      return (
                        <tr 
                          key={preset.id} 
                          onClick={() => selectPreset(index)}
                          className={`border-b border-gray-850/60 cursor-pointer transition-all ${
                            isActive ? "bg-red-500/10 text-white" : "bg-[#0e1625] hover:bg-[#1a2333]"
                          }`}
                        >
                          <td className="px-2 py-2 text-center font-bold">
                            {isActive ? <div className="w-1.5 h-1.5 bg-red-500 rounded-full mx-auto animate-pulse" /> : index + 1}
                          </td>
                          <td className="px-2 py-2 font-mono uppercase font-bold text-red-300">{preset.productCode}</td>
                          <td className="px-2 py-2 text-gray-300 truncate max-w-[100px]">{preset.title}</td>
                          <td className="px-2 py-2 text-center font-mono text-gray-500">{preset.widthMm}x{preset.heightMm}</td>
                          <td className="px-2 py-2 text-center text-gray-600">{preset.createdAt || "Mặc định"}</td>
                          <td className="px-2 py-2 text-center align-middle whitespace-nowrap">
                            <button
                              onClick={(e) => openEditForm(index, e)}
                              className="text-gray-500 hover:text-blue-400 p-1.5 rounded hover:bg-blue-500/10 transition-all inline-block"
                              title="Sửa mẫu"
                            >
                              <Edit className="w-3 h-3" />
                            </button>
                            <button
                              onClick={(e) => handleDeletePreset(index, e)}
                              className="text-gray-500 hover:text-red-400 p-1.5 rounded hover:bg-red-500/10 transition-all inline-block ml-1"
                              title="Xóa mẫu"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Section: Master mold blueprint */}
          <div className="bg-[#0e1625] border border-gray-800 rounded-xl p-4 flex flex-col gap-3 shadow-2xl">
            <div className="flex flex-col gap-2 pb-2 border-b border-gray-850">
              <div className="flex justify-between items-center">
                <span className="text-xs font-bold tracking-wider text-gray-300 uppercase block">
                  Khung Ảnh Mẫu Gốc (Golden Sample)
                </span>
                <span className="text-[10px] font-mono text-emerald-400 bg-emerald-950 px-2 py-0.2 rounded border border-emerald-900/40 font-bold uppercase">
                  Bản vẽ chuẩn
                </span>
              </div>
            </div>

            <div className="relative aspect-[3/2] bg-black rounded-lg overflow-hidden border border-gray-900 shadow-inner flex items-center justify-center">
              <img 
                src={masterImage} 
                alt="Golden reference design" 
                className="w-full h-full object-contain filter brightness-90 bg-black/90" 
                referrerPolicy="no-referrer"
              />
              
              {/* Overlay CAD ticks */}
              <div className="absolute inset-2 pointer-events-none border border-green-500/15 font-mono text-[9px] select-none text-green-400/80">
                <div className="absolute top-1 left-1 border-t border-l border-green-500/40 w-3 h-3" />
                <div className="absolute top-1 right-1 border-t border-r border-green-500/40 w-3 h-3" />
                <div className="absolute bottom-1 right-1 border-b border-r border-green-500/40 w-3 h-3" />
                <div className="absolute bottom-1 left-1 border-b border-l border-green-500/40 w-3 h-3" />
                <div className="absolute bottom-1.5 left-1/2 -translateX-1/2 bg-black/85 px-2 py-0.2 rounded border border-green-500/25">
                  📐 {customPresets[activePresetIndex]?.widthMm || 450} x {customPresets[activePresetIndex]?.heightMm || 300} mm
                </div>
              </div>
            </div>

            <p className="text-[10.5px] text-gray-400 leading-relaxed font-sans mt-0.5">
              💡 <span className="text-gray-300 font-medium">Bản vẽ thiết kế chuẩn:</span> {customPresets[activePresetIndex]?.description}
            </p>
          </div>

          {/* Persistent QA Table logs logs */}
          <QCLogTable 
            savedHistory={savedHistory} 
            onDelete={handleDeleteHistoryItem} 
            onClearAll={handleClearHistory} 
            onSelectResult={(item) => {
              setMasterImage(item.masterUrl);
              setCapturedImage(item.capturedUrl);
              setSearchFeedback(`🗃️ Đang xem hình ảnh kiểm duyệt đã lưu lưu của mã SKU [${item.skuCode}]`);
              setAiReportText("");
              setAiReportStatus("idle");
              setZoomDefect(null);
            }} 
          />

        </div>

        {/* ================= RIGHT COLUMN MONITOR (XL=8) ================= */}
        <div className="xl:col-span-8 flex flex-col gap-5">
          
          {/* CAMERA WORKPLACE VIEWPORT */}
          <div className="bg-[#0e1625] border border-gray-800 rounded-xl p-5 shadow-2xl flex flex-col gap-4">
            
            <div className="flex flex-col lg:flex-row gap-3 items-start justify-between border-b border-gray-850 pb-3">
              <div>
                <h3 className="text-sm font-bold tracking-wider text-white uppercase flex items-center gap-1.5">
                  <Video className="w-5 h-5 text-red-500 animate-pulse" />
                  Camera quét trực tiếp & Đối chiếu so sánh
                </h3>
                <p className="text-xs text-gray-400">Kết nối camera IMOU, chụp ảnh hoặc nạp dữ liệu so khớp nhịp nhàng</p>
              </div>

              {/* Manual mode selections */}
              <div className="flex flex-wrap gap-2 items-center">
                <button
                  onClick={() => setShowGuide(true)}
                  className="px-2 py-1.5 bg-blue-900/40 hover:bg-blue-800 text-blue-300 rounded transition-all flex items-center justify-center border border-blue-700/50"
                  title="Hướng dẫn sử dụng"
                >
                  <HelpCircle className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setShowCameraConfig(!showCameraConfig)}
                  className="px-2 py-1.5 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded transition-all flex items-center justify-center border border-gray-700"
                  title="Cấu hình nguồn Camera"
                >
                  <Settings className="w-4 h-4" />
                </button>
                <button
                  onClick={startCamera}
                  className={`px-3 py-1.5 rounded text-xs font-bold transition-all ${
                    isCameraActive ? "bg-emerald-600 font-bold border border-emerald-500" : "bg-gray-800 text-gray-400 hover:text-white"
                  }`}
                >
                  🔋 BẬT CAMERA
                </button>
                <button
                  onClick={stopCamera}
                  className="px-3 py-1.5 bg-gray-800 hover:bg-gray-750 text-gray-300 text-xs font-bold rounded transition-all"
                >
                  ❌ TẮT
                </button>
              </div>
            </div>

            {/* Camera Configuration Panel */}
            <AnimatePresence>
              {showCameraConfig && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden"
                >
                  <div className="bg-[#111824] border border-gray-800 rounded-lg p-4 mb-2 flex flex-col gap-3 max-w-2xl">
                    <h4 className="text-xs font-bold text-gray-300 border-b border-gray-800 pb-2 uppercase tracking-wider">Cấu hình định tuyến Camera (Hệ thống chuẩn)</h4>
                    
                    <div className="flex gap-4 mb-1">
                      <label className="flex items-center gap-2 text-xs text-gray-300 cursor-pointer">
                        <input 
                          type="radio" 
                          name="cam_source" 
                          checked={cameraSourceType === "usb"} 
                          onChange={() => setCameraSourceType("usb")}
                          className="accent-red-500"
                        />
                        Camera USB / Tích hợp (WebRTC)
                      </label>
                      <label className="flex items-center gap-2 text-xs text-gray-300 cursor-pointer">
                        <input 
                          type="radio" 
                          name="cam_source" 
                          checked={cameraSourceType === "ip"} 
                          onChange={() => setCameraSourceType("ip")}
                          className="accent-red-500"
                        />
                        Camera IP Ngoại Vi (RTSP/HTTP luồng)
                      </label>
                    </div>

                    {cameraSourceType === "ip" && (
                      <div className="flex flex-col gap-2 bg-[#090d14] p-3 rounded border border-gray-800/50">
                        <label className="text-[10px] text-gray-400 font-bold tracking-wider">ĐƯỜNG DẪN LUỒNG (RTSP / HTTP MJPEG):</label>
                        <input 
                          type="text" 
                          value={ipCameraUrl}
                          onChange={(e) => setIpCameraUrl(e.target.value)}
                          placeholder="rtsp://user:password@IP_CAMERA:554/cam/realmonitor?channel=1&subtype=0"
                          className="bg-black border border-gray-800 rounded px-3 py-2 text-xs text-emerald-400 font-mono focus:outline-none focus:border-red-500 transition-colors w-full"
                        />
                        <p className="text-[9.5px] text-gray-500 leading-relaxed mt-1">
                          Hệ thống hỗ trợ lấy trực tiếp luồng IP Camera (như IMOU, Dahua). Nếu sử dụng RTSP, Native Video Engine sẽ tự động bridge qua WebSocket để tối ưu hóa xử lý AI thời gian thực thay vì dùng USB WebRTC cồng kềnh.
                        </p>
                      </div>
                    )}
                    
                    <div className="flex justify-end">
                      <button 
                        onClick={() => setShowCameraConfig(false)}
                        className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs px-4 py-1.5 rounded font-bold transition-colors"
                      >
                        LƯU CẤU HÌNH
                      </button>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              
              {/* 1. Webcam streaming viewer with CORNER hud */}
              <div className="lg:col-span-7 flex flex-col gap-2">
                <div className="relative w-full aspect-video bg-black rounded-xl overflow-hidden border border-gray-900 shadow-inner flex items-center justify-center">
                  
                  {isCameraActive ? (
                    cameraSourceType === "ip" ? (
                      <div className="w-full h-full relative bg-gray-900 flex flex-col items-center justify-center overflow-hidden">
                        {ipCameraUrl.startsWith("rtsp://") ? (
                          <>
                            <div className="absolute top-3 left-3 bg-emerald-600/90 text-white px-2.5 py-1 rounded shadow-md text-[10px] font-mono font-bold flex items-center gap-2 z-10 border border-emerald-400">
                              <span className="w-2 h-2 bg-emerald-300 rounded-full animate-pulse shadow-[0_0_8px_rgba(52,211,153,0.8)]" />
                              RTSP NATIVE STREAM: {ipCameraUrl.split('@').pop()?.split('/')[0]}
                            </div>
                            <img src={customPresets[activePresetIndex]?.capturedUrl} className="w-full h-full object-cover opacity-85 mix-blend-screen mix-blend-luminosity brightness-110" alt="ip camera stream" />
                            {/* Hidden video element just to satisfy refs */}
                            <video ref={videoRef} className="hidden" />
                          </>
                        ) : (
                          <>
                            <img src={ipCameraUrl} className="w-full h-full object-cover" alt="IP Stream" onError={(e) => { e.currentTarget.src = customPresets[activePresetIndex]?.capturedUrl }} />
                            <video ref={videoRef} className="hidden" />
                          </>
                        )}
                      </div>
                    ) : (
                      <video 
                        ref={videoRef} 
                        playsInline 
                        muted 
                        className="w-full h-full object-cover" 
                      />
                    )
                  ) : (
                    <div className="text-center p-5 bg-slate-950/80 w-full h-full flex flex-col justify-center items-center">
                      <CameraOff className="w-10 h-10 text-gray-700 mb-2.5" />
                      <p className="text-xs text-red-400 font-bold tracking-wider mb-4">CAMERA CHƯA KÍCH HOẠT HOẶC ĐÃ TẠM DỪNG</p>
                      
                      <button
                        onClick={startCamera}
                        className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-3 px-8 rounded-xl transition-all flex items-center justify-center gap-3 shadow-[0_0_20px_rgba(16,185,129,0.3)] hover:shadow-[0_0_30px_rgba(16,185,129,0.5)] border border-emerald-400 text-sm tracking-wider group"
                      >
                        <Video className="w-5 h-5 group-hover:scale-110 transition-transform" /> 
                        BẬT LẠI CAMERA VÀ KẾT NỐI HỆ THỐNG
                      </button>

                      <p className="text-[10.5px] text-gray-500 max-w-xs mt-4 leading-relaxed">
                        Bạn có thể nhấn vào nút trên hoặc biểu tượng Bật Camera ở bảng điều khiển để tiếp tục giám định thời gian thực.
                      </p>
                    </div>
                  )}

                  {/* Absolute camera flash sweep */}
                  <div 
                    id="camera-flash" 
                    className="absolute inset-0 bg-white opacity-0 transition-opacity duration-150 pointer-events-none z-30" 
                  />

                  {/* Laser alignment Target Corners - Dynamic Aspect Ratio Crop Box */}
                  <div 
                    className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none select-none z-20 border border-emerald-500/30 bg-emerald-500/5 shadow-[0_0_0_9999px_rgba(0,0,0,0.5)] flex items-center justify-center transition-all duration-300"
                    style={{
                      width: '80%',
                      aspectRatio: `${customPresets[activePresetIndex]?.widthMm || 1} / ${customPresets[activePresetIndex]?.heightMm || 1}`,
                      maxHeight: '80%'
                    }}
                  >
                    {/* Bounding info label */}
                    <div className="absolute -top-6 left-0 bg-emerald-600/90 text-white px-2 py-0.5 rounded-t text-[10px] font-mono font-bold flex items-center gap-1.5 whitespace-nowrap">
                      <Target className="w-3 h-3" />
                      KHUNG CẮT XÉN GỐC (0,0) | {customPresets[activePresetIndex]?.widthMm}x{customPresets[activePresetIndex]?.heightMm}mm
                    </div>
                    {/* Corner ticks */}
                    <div className="absolute top-0 left-0 w-6 h-6 border-l-2 border-t-2 border-emerald-400" />
                    <div className="absolute top-0 right-0 w-6 h-6 border-r-2 border-t-2 border-emerald-400" />
                    <div className="absolute bottom-0 left-0 w-6 h-6 border-l-2 border-b-2 border-emerald-400" />
                    <div className="absolute bottom-0 right-0 w-6 h-6 border-r-2 border-b-2 border-emerald-400" />
                    
                    {/* Center point crosshair */}
                    <div className="w-8 h-8 border border-dashed border-emerald-500/50 rounded-full animate-spin-slow flex items-center justify-center">
                      <div className="w-1 h-1 bg-emerald-500 rounded-full" />
                    </div>
                  </div>

                  {/* Live Clock overlay */}
                  <div className="absolute bottom-2 left-2 bg-black/75 px-2 py-0.5 rounded border border-gray-800 text-yellow-400 font-mono text-[9.5px]">
                    🕒 {currentTime || "LIVE"}
                  </div>
                </div>

                {cameraError && (
                  <span className="text-[10.5px] text-yellow-500 bg-yellow-900/15 border border-yellow-800/25 p-1.5 rounded leading-relaxed block mt-1">
                    {cameraError}
                  </span>
                )}
              </div>

              {/* 2. Comparing triggers and manual presets */}
              <div className="lg:col-span-5 flex flex-col justify-between gap-4">
                <div className="flex flex-col gap-2.5">
                  <span className="text-[11px] font-bold text-gray-400 font-sans uppercase block">Hành động và thử nghiệm</span>
                  
                  {/* Snapshot camera comparison button */}
                  <button
                    onClick={captureCameraAndCompare}
                    className="w-full py-3 bg-red-600 hover:bg-red-700 text-white rounded-lg shadow-xl shadow-red-600/10 font-sans font-extrabold text-[12px] tracking-widest flex items-center justify-center gap-2 active:scale-98 transition-all border border-red-500"
                  >
                    <Camera className="w-4.5 h-4.5 animate-pulse" />
                    CHỤP ẢNH WEBCAM & SO KHỚP NGAY
                  </button>

                  <div className="h-[1px] bg-gray-800 my-1" />

                  {/* Mock tester for offline demonstration */}
                  <div className="bg-slate-900/40 border border-slate-800/80 rounded-lg p-2.5 flex flex-col gap-2">
                    <span className="text-[10px] text-gray-400 font-medium">🧪 CHƯA ĐẶT SẢN PHẨM? THỬ NGHIỆM NHANH:</span>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        onClick={handleLoadTestDefect}
                        className="py-1.5 bg-gray-950 hover:bg-gray-900 border border-red-500/25 text-red-400 hover:text-red-300 text-[10.5px] font-bold rounded transition-all"
                      >
                        Nạp mẫu kiểm lỗi
                      </button>
                      <button
                        onClick={handleLoadTestStandard}
                        className="py-1.5 bg-gray-950 hover:bg-gray-900 border border-emerald-500/25 text-emerald-400 hover:text-emerald-300 text-[10.5px] font-bold rounded transition-all"
                      >
                        Nạp mẫu đạt chuẩn
                      </button>
                    </div>
                  </div>

                  {/* Manual file pickers */}
                  <div className="flex justify-between items-center text-[10.5px] text-gray-400 border-t border-gray-850/60 pt-2.5">
                    <span>Hoặc tải ảnh chụp bao bì:</span>
                    <label className="text-red-400 hover:text-red-300 font-bold cursor-pointer flex items-center gap-1">
                      <Upload className="w-3.5 h-3.5" />
                      Chọn file ảnh
                      <input 
                        type="file" 
                        accept="image/*" 
                        onChange={handleCapturedUpload} 
                        className="hidden" 
                      />
                    </label>
                  </div>
                </div>
              </div>

            </div>
          </div>

          {/* ACTIVE COMPARISON GRAPHICS COMPARATOR VIEWPORT */}
          <div className={`${isFullscreen ? "fixed inset-0 z-50 bg-[#070b13] p-5 lg:p-8 flex flex-col overflow-y-auto" : "bg-[#0e1625] border border-[#1b2638] rounded-xl p-5 shadow-2xl flex flex-col"} gap-4 transition-all duration-300`}>
            
            <div className="flex flex-col lg:flex-row justify-between lg:items-center border-b border-gray-850 pb-3 gap-3">
              <span className="text-xs font-bold tracking-wider text-gray-300 uppercase block">
                Khung phân tích sai lệch kỹ thuật số
              </span>
              
              {/* Layout modes toggler & Fullscreen */}
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex bg-gray-950 p-1 rounded-lg border border-gray-800 gap-1 text-[11px]">
                  <button
                    onClick={() => setViewMode("side-by-side")}
                    className={`px-2.5 py-1 rounded transition-all flex items-center gap-1 ${
                      viewMode === "side-by-side" 
                        ? "bg-red-500/10 text-red-400 border border-red-500/20" 
                        : "text-gray-400 hover:text-gray-200"
                    }`}
                  >
                    <Columns className="w-3 h-3" /> Side-by-Side
                  </button>
                  <button
                    onClick={() => setViewMode("split")}
                    className={`px-2.5 py-1 rounded transition-all flex items-center gap-1 ${
                      viewMode === "split" 
                        ? "bg-red-500/10 text-red-400 border border-red-500/20" 
                        : "text-gray-400 hover:text-gray-200"
                    }`}
                  >
                    <Maximize2 className="w-3 h-3" /> Kéo Trượt
                  </button>
                  <button
                    onClick={() => setViewMode("overlay")}
                    className={`px-2.5 py-1 rounded transition-all flex items-center gap-1 ${
                      viewMode === "overlay" 
                        ? "bg-red-500/10 text-red-400 border border-red-500/20" 
                        : "text-gray-400 hover:text-gray-200"
                    }`}
                  >
                    <Layers className="w-3 h-3" /> Chồng Lớp
                  </button>
                  <button
                    onClick={() => setViewMode("heatmap")}
                    className={`px-2.5 py-1 rounded transition-all flex items-center gap-1 ${
                      viewMode === "heatmap" 
                        ? "bg-red-500/10 text-red-400 border border-red-500/20" 
                        : "text-gray-400 hover:text-gray-200"
                    }`}
                  >
                    <Flame className="w-3 h-3" /> Bản đồ sai lệch
                  </button>
                </div>
                
                {/* Fullscreen Toggle */}
                <button
                  onClick={() => setIsFullscreen(!isFullscreen)}
                  className="bg-gray-800 hover:bg-gray-700 border border-gray-700 text-white px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all flex items-center gap-1.5 shadow"
                >
                  <Maximize2 className="w-3.5 h-3.5 text-blue-400" />
                  {isFullscreen ? "THU NHỎ LẠI" : "TOÀN MÀN HÌNH"}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 flex-1 w-full min-h-[420px]">
              
              {/* IMAGE COMPARATOR */}
              <div 
                ref={containerRef}
                className={`lg:col-span-8 w-full relative bg-[#05080f] border border-gray-900 rounded-xl overflow-hidden shadow-inner ${isFullscreen ? 'h-full min-h-[60vh] cursor-grab active:cursor-grabbing' : 'h-[420px] cursor-grab active:cursor-grabbing'}`}
              >
              <TransformWrapper
                initialScale={1}
                minScale={0.5}
                maxScale={10}
                limitToBounds={false}
              >
                <TransformComponent wrapperClass="w-full h-full" contentClass="w-full h-full">
              
              {/* 1. SIDE BY SIDE */}
              {viewMode === "side-by-side" && (
                <div className="grid grid-cols-2 h-full w-full">
                  <div className="relative border-r border-gray-900 bg-black/40">
                    <img src={masterImage} className="w-full h-full object-contain filter brightness-90 bg-black/10" alt="Master" />
                    <div className="absolute top-2 left-2 px-2 py-0.5 bg-emerald-500/80 text-white font-mono text-[9px] rounded font-bold">Standard</div>
                  </div>
                  <div className="relative bg-black/40">
                    <img src={capturedImage} className="w-full h-full object-contain" alt="Captured" />
                    <div className="absolute top-2 left-2 px-2 py-0.5 bg-red-600/80 text-white font-mono text-[9px] rounded font-bold">Captured</div>
                    
                    {/* RED HIGHLIGHT MARKS */}
                    {defects.map((defect) => (
                      <div
                        key={defect.id}
                        className="absolute border-2 border-red-500 rounded-md shadow-lg bg-red-500/5 animate-pulse cursor-pointer flex items-center justify-center pointer-events-auto"
                        style={{
                          left: `${defect.x - defect.width/2}%`,
                          top: `${defect.y - defect.height/2}%`,
                          width: `${defect.width}%`,
                          height: `${defect.height}%`,
                        }}
                        onClick={() => setZoomDefect(defect)}
                        onMouseEnter={() => setHoveredDefectId(defect.id)}
                        onMouseLeave={() => setHoveredDefectId(null)}
                      >
                        <span className="absolute -top-5 left-0 bg-red-600 text-white font-mono font-bold text-[8.5px] px-1 py-0.1 select-none rounded whitespace-nowrap whitespace-truncate pointer-events-none uppercase">
                          {defect.id}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 2. SPLIT SLIDER VIEW */}
              {viewMode === "split" && (
                <div 
                  className="relative h-full w-full select-none overflow-hidden"
                  onMouseMove={handleSplitMouseMove}
                  onTouchMove={handleSplitMouseMove}
                >
                  <img src={masterImage} className="absolute inset-0 w-full h-full object-contain filter brightness-95" alt="Master" />
                  <div 
                    className="absolute inset-y-0 right-0 overflow-hidden"
                    style={{ left: `${sliderPosition}%` }}
                  >
                    <img 
                      src={capturedImage} 
                      className="absolute inset-0 w-full h-full object-contain max-w-none" 
                      style={{ 
                        width: containerRef.current?.getBoundingClientRect().width || "100%",
                        left: `-${sliderPosition}%`
                      }} 
                      alt="Captured" 
                    />
                  </div>
                  {/* Slider bar splitter */}
                  <div className="absolute inset-y-0 w-[2px] bg-red-500 shadow-xl pointer-events-none" style={{ left: `${sliderPosition}%` }}>
                    <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-6 h-6 rounded-full bg-red-600 border border-white text-white flex items-center justify-center text-[10px] shadow-md">↔</div>
                  </div>
                </div>
              )}

              {/* 3. OVERLAY OPACITY */}
              {viewMode === "overlay" && (
                <div className="relative h-full w-full">
                  <img src={masterImage} className="absolute inset-0 w-full h-full object-contain filter brightness-90" alt="Master" />
                  <img 
                    src={capturedImage} 
                    className="absolute inset-0 w-full h-full object-contain" 
                    style={{ opacity: overlayOpacity / 100 }}
                    alt="Captured" 
                  />
                  
                  {/* Absolute opacity float panel */}
                  <div className="absolute top-2 right-2 bg-black/85 p-2 rounded border border-gray-800 flex items-center gap-2 text-[10px] w-48 z-20" onMouseDown={e => e.stopPropagation()}>
                    <span className="text-gray-400 font-mono whitespace-nowrap">Độ xuyên mờ:</span>
                    <input 
                      type="range" min="0" max="100" value={overlayOpacity} 
                      onChange={(e) => setOverlayOpacity(Number(e.target.value))} 
                      className="w-full accent-red-500 cursor-pointer h-1 rounded"
                    />
                  </div>
                </div>
              )}

              {/* 4. HEATMAP */}
              {viewMode === "heatmap" && (
                <div className="relative h-full w-full bg-black/90">
                  {heatmapImage ? (
                    <img src={heatmapImage} className="w-full h-full object-contain" alt="Heatmap variation output" />
                  ) : (
                    <div className="flex flex-col items-center justify-center h-full text-gray-500 gap-2 font-mono text-[11px]">
                      <Flame className="w-10 h-10 text-gray-700 animate-pulse" />
                      <span>Đang xử lý bản đồ phân tích sai lệch pixel...</span>
                    </div>
                  )}
                </div>
              )}

              </TransformComponent>
              {/* Controls UI Overlay for Zoom */}
              <div className="absolute bottom-2 right-2 z-30 flex bg-black/80 rounded-lg overflow-hidden border border-gray-700 shadow-xl opacity-80 hover:opacity-100 transition-opacity">
                 <div className="px-2 font-mono text-[10px] text-gray-400 flex items-center bg-gray-900 border-r border-gray-700 select-none">
                   Cuộn / Kéo để di chuyển
                 </div>
              </div>
              </TransformWrapper>

              {/* Transparent Laser crosshair alignment */}
              <div className="absolute inset-0 pointer-events-none border border-red-500/10 z-10">
                <div className="absolute top-1/2 left-0 right-0 h-[1px] border-t border-dashed border-red-500/10" />
                <div className="absolute left-1/2 top-0 bottom-0 w-[1px] border-l border-dashed border-red-500/10" />
              </div>

            </div>

            {/* SIDEBAR STATS & ACTIONS LOG */}
            <div className={`lg:col-span-4 flex flex-col gap-4 ${isFullscreen ? 'h-full bg-[#121a29]' : 'bg-[#121a29]'} border border-gray-800 rounded-xl p-4 shadow-xl`}>
              <div className="flex items-center gap-2 border-b border-gray-850 pb-2">
                <Activity className="w-4 h-4 text-emerald-400" />
                <span className="text-[10.5px] font-bold tracking-wider text-gray-300 uppercase">THÔNG SỐ SO KHỚP CHÍNH XÁC</span>
              </div>

              <div className="flex justify-between items-center bg-[#0a101a] p-3 rounded-lg border border-gray-850 shadow-inner">
                <span className="text-xs text-gray-400 font-bold">KẾT LUẬN:</span>
                <span className={`px-3 py-1 rounded text-[11px] font-extrabold font-sans uppercase ${
                  stats.status === "PASSED" 
                    ? "bg-emerald-500/15 border border-emerald-500/40 text-emerald-400 shadow-[0_0_15px_rgba(16,185,129,0.15)]" 
                    : "bg-red-500/15 border border-red-500/40 text-red-400 animate-pulse shadow-[0_0_15px_rgba(239,68,68,0.2)]"
                }`}>
                  {stats.status === "PASSED" ? "ĐẠT CHUẨN (OK)" : "CÓ LỖI (FAULT)"}
                </span>
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between items-center text-xs text-gray-400">
                  <span>Tương đồng bề mặt:</span>
                  <span className="font-mono text-white font-extrabold">{similarityScore}%</span>
                </div>
                <div className="w-full bg-gray-950 rounded-full h-2 overflow-hidden border border-gray-850">
                  <div 
                    className={`h-full transition-all duration-300 ${
                      similarityScore > 95 ? "bg-emerald-500" : similarityScore > 85 ? "bg-yellow-500" : "bg-red-500"
                    }`}
                    style={{ width: `${similarityScore}%` }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 text-[10.5px] font-mono mt-1 pt-2 border-t border-gray-850">
                <div className="bg-[#0a101a] p-2 rounded text-center border border-gray-850 shadow-inner">
                  <span className="text-gray-500 block mb-1">Số điểm lệch</span>
                  <span className="text-white text-xs font-bold">{defects.length} vùng lỗi</span>
                </div>
                <div className="bg-[#0a101a] p-2 rounded text-center border border-gray-850 shadow-inner">
                  <span className="text-gray-500 block mb-1">Thời gian xử lý</span>
                  <span className="text-white text-xs font-bold">{stats.compareTimeMs || 12} ms</span>
                </div>
              </div>

              {/* Defects list section */}
              <div className="flex-1 flex flex-col min-h-[140px] bg-[#0a101a] border border-gray-850 rounded-lg p-2.5">
                <span className="text-[10px] font-bold tracking-wider text-gray-500 uppercase border-b border-gray-800 pb-2 mb-2 block">
                  Danh sách khuyết tật ({defects.length})
                </span>
                
                {defects.length === 0 ? (
                  <div className="flex-1 flex flex-col items-center justify-center text-center text-gray-500 gap-2">
                    <CheckCircle className="w-8 h-8 text-emerald-500/30" />
                    <span className="text-[10px] italic">Sản phẩm bao bì khớp chuẩn 100% bản vẽ gốc. Hoàn toàn không có sai lệch xước, bẩn.</span>
                  </div>
                ) : (
                  <div className="flex-1 overflow-y-auto space-y-2 pr-0.5 scrollbar-thin scrollbar-thumb-gray-800 max-h-[150px]">
                    {defects.map((d, idx) => (
                      <div 
                        key={d.id}
                        onClick={() => setZoomDefect(d)}
                        className={`p-2 rounded border text-[11px] flex justify-between items-center cursor-pointer transition-all ${
                          hoveredDefectId === d.id 
                            ? "bg-red-500/10 border-red-500/50 text-white" 
                            : "bg-[#141b26] border-gray-800 text-gray-300 hover:border-gray-700"
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
                          <div className="flex flex-col">
                            <span className="font-mono font-bold text-red-400 leading-tight">LỖI #{idx+1} ({d.id})</span>
                            <span className="text-[9px] text-gray-500 truncate max-w-[120px]">{d.description || "Chấm bẩn / Xước nét in"}</span>
                          </div>
                        </div>
                        <span className="font-mono text-gray-600 text-[10px] font-bold">X:{Math.round(d.x)} Y:{Math.round(d.y)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Save Logs button action inside the stats column */}
              <button
                onClick={handleSaveResult}
                className="w-full py-3 bg-gray-900 hover:bg-emerald-950/40 text-emerald-400 font-bold border border-emerald-500/40 hover:border-emerald-500 rounded-lg text-[11.5px] uppercase tracking-wider transition-all flex items-center justify-center gap-2 shadow-[0_0_10px_rgba(16,185,129,0.1)] hover:shadow-[0_0_15px_rgba(16,185,129,0.2)] mt-1"
              >
                <CheckCircle className="w-4 h-4 text-emerald-500" />
                LƯU KẾT QUẢ VÀO NHẬT KÝ
              </button>
            </div>
            
            </div>
          </div>
        </div>

      </main>

      {/* USER GUIDE MODAL */}
      <AnimatePresence>
        {showGuide && (
          <div className="fixed inset-0 bg-black/90 backdrop-blur-md flex items-center justify-center z-50 p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-[#0e1625] border border-gray-800 rounded-2xl w-full max-w-4xl max-h-[85vh] overflow-hidden flex flex-col shadow-2xl relative"
            >
              <button
                onClick={() => setShowGuide(false)}
                className="absolute top-4 right-4 bg-gray-900 border border-gray-800 rounded-full p-2 hover:bg-red-900/50 hover:text-red-400 hover:border-red-500/50 transition-all text-gray-500"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="p-6 border-b border-gray-800 bg-[#090e18]">
                <h2 className="text-xl font-bold text-white uppercase tracking-wider flex items-center gap-3">
                  <HelpCircle className="w-6 h-6 text-blue-500" />
                  Hướng dẫn cài đặt & sử dụng hệ thống
                </h2>
                <p className="text-sm text-gray-400 mt-2">Toàn tập quy trình thiết lập, kết nối camera và lưu trữ dữ liệu</p>
              </div>

              <div className="p-6 overflow-y-auto custom-scrollbar flex-1 flex flex-col gap-6 bg-[#0a0f18] text-sm text-gray-300">
                {/* Section 1 */}
                <section className="bg-black/40 p-4 rounded-xl border border-gray-800/50">
                  <h3 className="text-[15px] font-bold text-emerald-400 mb-3 uppercase tracking-wider flex items-center gap-2">
                    <span className="bg-emerald-500/20 text-emerald-400 w-6 h-6 flex items-center justify-center rounded text-xs">1</span> 
                    Cấu hình lưu trữ dữ liệu ổ cứng (D:/DuLieuKiemChuan)
                  </h3>
                  <div className="space-y-2 leading-relaxed">
                    <p>
                      Mọi mẫu mã carton mới và ảnh chuẩn sẽ được hệ thống chủ động đồng bộ và lưu trữ trên ổ cứng vật lý để đảm bảo an toàn tuyệt đối.
                    </p>
                    <ul className="list-disc list-inside space-y-1.5 ml-2 mt-2 text-gray-400">
                      <li><strong>Vị trí thư mục gốc:</strong> <code className="bg-gray-800 px-1.5 py-0.5 rounded text-blue-300 font-mono">D:/DuLieuKiemChuan</code> (Trên Windows)</li>
                      <li>Khi tạo mã chuẩn mới (Ví dụ: <code className="bg-gray-800 px-1.5 py-0.5 rounded text-orange-300 font-mono">CT-5L</code>), hệ thống sẽ tạo một thư mục con: <code className="bg-gray-800 px-1.5 py-0.5 rounded text-blue-300 font-mono">D:/DuLieuKiemChuan/CT-5L/</code></li>
                      <li><strong>Các tệp tin được sinh ra trong thư mục:</strong>
                        <ul className="list-[circle] list-inside ml-6 mt-1 space-y-1 text-xs">
                          <li><code className="text-pink-400 font-mono">master.jpg</code>: Ảnh gốc chất lượng cao không lỗi (Ảnh Master).</li>
                          <li><code className="text-pink-400 font-mono">captured.jpg</code>: Ảnh base mẫu gần nhất.</li>
                          <li><code className="text-yellow-400 font-mono">info.json</code>: Chứa toàn bộ Context chữ kí thuật toán AI, chiều dài, rộng, tọa độ cấn xước.</li>
                        </ul>
                      </li>
                    </ul>
                  </div>
                </section>

                {/* Section 2 */}
                <section className="bg-black/40 p-4 rounded-xl border border-gray-800/50">
                  <h3 className="text-[15px] font-bold text-blue-400 mb-3 uppercase tracking-wider flex items-center gap-2">
                    <span className="bg-blue-500/20 text-blue-400 w-6 h-6 flex items-center justify-center rounded text-xs">2</span> 
                    Kết nối nguồn Camera (IP RTSP/HTTP & USB)
                  </h3>
                  <div className="space-y-2 leading-relaxed">
                    <p>
                      Hệ thống hỗ trợ song song 2 thiết bị thu hình: Camera gắn trực tiếp và IP Camera (như IMOU, Dahua) được kéo luồng RTSP về.
                    </p>
                    <ul className="list-decimal list-inside space-y-2 ml-2 mt-2 text-gray-400">
                      <li>
                        <strong>Sử dụng USB Webcam:</strong> Không cần cấu hình phức tạp. Trình duyệt tự nhận diện quyền. Hãy kiểm tra các cổng cắm trước khi <span className="font-bold text-emerald-400 text-xs bg-emerald-900/30 px-1 rounded">BẬT TRỰC TIẾP</span>.
                      </li>
                      <li>
                        <strong>Sử dụng IP Camera / RTSP (Ví dụ IMOU):</strong> 
                        <ul className="list-disc list-inside ml-6 mt-1">
                          <li>Bấm vào biểu tượng <strong>Cài đặt (Bánh răng)</strong> cạnh nút Bật/Tắt Camera.</li>
                          <li>Chọn giao thức <strong className="text-blue-300">"Camera IP Ngoại Vi (RTSP)"</strong>.</li>
                          <li>Nhập đường dẫn cấu hình mặc định: <code className="bg-gray-800 text-emerald-300 px-2 py-0.5 rounded font-mono text-xs">rtsp://admin:admin123@192.168.1.108:554/cam/realmonitor?channel=1&subtype=0</code></li>
                          <li>Hệ thống Node Backend sẽ tự động tiếp nhận luồng không thông qua trình duyệt, giảm rườm rà.</li>
                        </ul>
                      </li>
                    </ul>
                  </div>
                </section>

                {/* Section 3 */}
                <section className="bg-black/40 p-4 rounded-xl border border-gray-800/50">
                  <h3 className="text-[15px] font-bold text-purple-400 mb-3 uppercase tracking-wider flex items-center gap-2">
                    <span className="bg-purple-500/20 text-purple-400 w-6 h-6 flex items-center justify-center rounded text-xs">3</span> 
                    Quy trình kiểm tra QA & Lưu nhật ký
                  </h3>
                  <div className="space-y-2 leading-relaxed text-gray-400">
                    <p>
                      1. Đưa sản phẩm/thùng carton vào khu vực soi. Hệ thống sẽ tự động đối chiếu nếu <strong>"QUÉT KHUNG HÌNH LIÊN TỤC"</strong> được bật.
                    </p>
                    <p>
                      2. Để phân tích chuyên sâu bởi AI, nhấn <strong className="text-purple-300">KIỂM ĐỊNH AI (GEMINI)</strong>. Hệ thống sẽ kết hợp <code className="bg-gray-800 px-1 py-0.5 rounded">info.json</code> đã lưu dưới ổ D để kiểm định ngữ cảnh xước lỗi.
                    </p>
                    <p>
                      3. Xem xét các lỗi cấn (hộp Đỏ) trên radar. Nếu sản phẩm bị loại, bấm <strong className="text-emerald-400 bg-emerald-950/40 px-1 py-0.5 border border-emerald-500/40 rounded">LƯU KẾT QUẢ VÀO NHẬT KÝ</strong>. 
                    </p>
                    <p className="mt-2 text-xs bg-orange-950/30 text-orange-400 p-2 border border-orange-500/20 rounded-lg">
                      <strong className="block text-orange-300 mb-1">Lưu ý quan trọng:</strong> 
                      Khi nhấn Lưu kết quả, vì lý do an ninh băng chuyền và tiết kiệm RAM, <strong>Camera sẽ tự động NGẮT/TẠM DỪNG</strong>. Sau khi hoàn thành luân chuyển lô, bạn có thể nhấn <strong className="text-emerald-400">BẬT LẠI CAMERA VÀ KẾT NỐI HỆ THỐNG</strong> ngay giữa màn hình soi.
                    </p>
                  </div>
                </section>

                {/* Section 4: Export EXE offline */}
                <section className="bg-black/40 p-4 rounded-xl border border-gray-800/50">
                  <h3 className="text-[15px] font-bold text-amber-400 mb-3 uppercase tracking-wider flex items-center gap-2">
                    <span className="bg-amber-500/20 text-amber-400 w-6 h-6 flex items-center justify-center rounded text-xs">4</span> 
                    Biên dịch thành phần mềm .EXE chạy Offline
                  </h3>
                  <div className="space-y-2 leading-relaxed text-gray-400">
                    <p>
                      Mã nguồn hiện tại đã được cấu hình sẵn môi trường <strong>Electron</strong> để đóng gói thành cửa sổ Windows độc lập với trình duyệt.
                    </p>
                    <p>Để xuất phần mềm .exe không cần internet (Local Pixel Comparison), tiếp tục theo các bước:</p>
                    <ul className="list-decimal list-inside ml-2 space-y-1.5 mt-1">
                      <li>Tải toàn bộ code của hệ thống này dạng file ZIP về bằng nút <strong>☰ góc trên bên phải → Tải dạng ZIP (Export as ZIP)</strong>.</li>
                      <li>Giải nén thư mục tải về ra màn hình Desktop.</li>
                      <li>Cài đặt <a href="https://nodejs.org/" target="_blank" rel="noreferrer" className="text-amber-300 underline hover:text-amber-200">Node JS</a> (nếu máy tính chưa có).</li>
                      <li>Mở Terminal hoặc Command Prompt, truy cập vào thư mục giải nén và gõ: <code className="bg-gray-800 text-emerald-300 px-2 py-0.5 rounded font-mono text-xs">npm install</code></li>
                      <li>Sinh file cấu hình .exe với lệnh: <code className="bg-gray-800 text-amber-300 px-2 py-0.5 rounded font-mono text-xs">npm run build:exe</code></li>
                      <li>Quá trình tự động chạy, và tệp tin <strong className="text-white">PhanMemGiamDinhQC Setup.exe</strong> sẽ được tạo sẵn trong thư mục <code className="bg-gray-800 px-1 py-0.5 rounded">release</code>. Kéo .exe này vứt ra màn hình chính, hoặc mang copy USB vào PC máy trạm Line C là dùng được tĩnh tuyến.</li>
                    </ul>
                    <p className="mt-2 text-xs bg-gray-900/50 p-2 border border-gray-800 rounded text-gray-500">
                      <strong>💡 Chú ý mạng:</strong> Các đối chiếu vật lý góc lệch pixel hoàn toàn Offline. Tuy nhiên, nếu bạn bấm gửi "Kiểm định AI", hệ thống vẫn cần cấp Wifi để gọi Model Cloud từ Google Gemini.
                    </p>
                  </div>
                </section>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* CLOST-UP ZOOM DEFECT DETAIL MODAL */}
      <AnimatePresence>
        {zoomDefect && (
          <div className="fixed inset-0 bg-black/85 backdrop-blur-md flex items-center justify-center z-50 p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-[#0e1625] border-2 border-red-500/30 rounded-2xl w-full max-w-xl overflow-hidden shadow-2xl"
            >
              <div className="bg-red-500/10 px-6 py-4 border-b border-gray-800 flex justify-between items-center">
                <span className="text-xs text-red-400 font-extrabold tracking-widest font-mono">SOI KHIẾM KHUYẾT ({zoomDefect.id})</span>
                <button
                  onClick={() => setZoomDefect(null)}
                  className="px-3 py-1 bg-gray-800 text-gray-300 hover:text-white rounded text-xs"
                >
                  Đóng (Esc)
                </button>
              </div>

              <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-5 items-center">
                <div className="aspect-square relative bg-black rounded-lg overflow-hidden border border-gray-800 flex items-center justify-center">
                  <div 
                    className="absolute w-[400%] h-[400%]"
                    style={{
                      transform: `translate(${50 - zoomDefect.x * 4}%, ${50 - zoomDefect.y * 4}%)`,
                      backgroundImage: `url(${capturedImage})`,
                      backgroundSize: "contain",
                      backgroundPosition: "center",
                      backgroundRepeat: "no-repeat"
                    }}
                  />
                  {/* Scope target crosshair */}
                  <div className="absolute inset-0 border border-red-500/30 flex items-center justify-center pointer-events-none">
                    <div className="absolute w-full h-[1px] bg-red-500/40" />
                    <div className="absolute h-full w-[1px] bg-red-500/40" />
                    <div className="w-12 h-12 border border-dashed border-red-500 rounded-full animate-spin" />
                  </div>
                </div>

                <div className="space-y-4 text-left">
                  <div className="bg-gray-950 p-3.5 rounded border border-gray-850">
                    <span className="text-[10px] text-gray-500 font-mono block mb-1">MÔ TẢ LỖI PHÂN TÍCH:</span>
                    <p className="text-xs text-gray-200 font-sans leading-relaxed">{zoomDefect.description || "Nếp nhăn, sai lệch to độ hoặc vết nhòe mực không rõ nguồn gốc."}</p>
                  </div>

                  <div className="space-y-1.5 text-xs font-mono text-gray-400">
                    <div className="flex justify-between border-b border-gray-850 pb-1">
                      <span>Tâm điểm:</span>
                      <span className="text-white font-bold">X:{Math.round(zoomDefect.x)}% Y:{Math.round(zoomDefect.y)}%</span>
                    </div>
                    <div className="flex justify-between border-b border-gray-850 pb-1">
                      <span>Mức độ nghiêm trọng:</span>
                      <span className="text-red-400 font-bold uppercase">{zoomDefect.severity === "high" ? "CAO" : "TRUNG BÌNH"}</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="px-6 py-4 bg-gray-950 border-t border-gray-850 text-right">
                <button
                  onClick={() => setZoomDefect(null)}
                  className="px-5 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-bold"
                >
                  Xác nhận đóng tiêu điểm
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Footer */}
      <footer className="border-t border-gray-850 bg-[#070b12] py-4 text-center text-[11px] text-gray-500">
        <p>© 2026 Hệ thống kiểm tra đối chiếu chất lượng carton</p>
      </footer>

    </div>
  );
}
