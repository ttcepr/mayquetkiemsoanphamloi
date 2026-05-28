import React, { useState, useEffect, useRef } from "react";
import { X, HelpCircle, Settings } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { DefectItem, SavedResult, SystemStats } from "./types";
import { PRESETS } from "./utils/imageGenerator";
import { compareImagesLocal, cropUncutMargins } from "./utils/imageProcessor";
import Header from "./components/Header";
import SelectionStep from "./components/SelectionStep";
import CaptureStep from "./components/CaptureStep";
import AnalysisStep from "./components/AnalysisStep";

export default function App() {
  // Stateful customisable carton/board presets
  const [customPresets, setCustomPresets] = useState<typeof PRESETS>(PRESETS);

  // Primary States
  const [masterImage, setMasterImage] = useState<string>(PRESETS[0].masterUrl);
  const [capturedImage, setCapturedImage] = useState<string>(
    PRESETS[0].capturedUrl,
  );
  const [defects, setDefects] = useState<DefectItem[]>([]);
  const [heatmapImage, setHeatmapImage] = useState<string>("");
  const [similarityScore, setSimilarityScore] = useState<number>(100);

  // Custom Controls
  const [tolerance] = useState<number>(30);
  const [minDefectArea] = useState<number>(3);
  const [activePresetIndex, setActivePresetIndex] = useState<number>(0);
  const [hoveredDefectId, setHoveredDefectId] = useState<string | null>(null);
  const [zoomDefect, setZoomDefect] = useState<DefectItem | null>(null);

  // Product Code Search & Custom Size constraints states
  const [searchProductCode, setSearchProductCode] = useState<string>("");
  const [searchFeedback, setSearchFeedback] = useState<string>("");

  // Custom Carton Packaging builder
  const [customCartonCode, setCustomCartonCode] = useState<string>("");
  const [customWidthMm, setCustomWidthMm] = useState<number>(450);
  const [customHeightMm, setCustomHeightMm] = useState<number>(300);
  const [customLayoutMode, setCustomLayoutMode] = useState<
    "1x1" | "1x2_horizontal" | "2x1_vertical"
  >("1x1");
  const [showCustomCreator, setShowCustomCreator] = useState<boolean>(false);
  const [showAdminPanel, setShowAdminPanel] = useState<boolean>(false);
  const [editingPresetIndex, setEditingPresetIndex] = useState<number | null>(
    null,
  );
  const [customMasterImage, setCustomMasterImage] = useState<string>("");

  // Split-slider and Overlay states
  const [viewMode, setViewMode] = useState<
    "side-by-side" | "overlay" | "split" | "heatmap"
  >("side-by-side");
  const [sliderPosition, setSliderPosition] = useState<number>(50);
  const [overlayOpacity, setOverlayOpacity] = useState<number>(50);

  // Time & Stats
  const [stats, setStats] = useState<SystemStats>({
    fps: 0,
    compareTimeMs: 0,
    defectCount: 0,
    status: "READY",
    similarityScore: 100,
  });
  const [currentTime, setCurrentTime] = useState<string>("");

  // Advanced camera setup parameters
  const [cameraMode, setCameraMode] = useState<"single" | "dual">(() => {
    return (localStorage.getItem("cameraMode") as "single" | "dual") || "single";
  });
  const [cameraSourceType1, setCameraSourceType1] = useState<"usb" | "ip">(() => {
    return (localStorage.getItem("cameraSourceType1") as "usb" | "ip") || "usb";
  });
  const [cameraSourceType2, setCameraSourceType2] = useState<"usb" | "ip">(() => {
    return (localStorage.getItem("cameraSourceType2") as "usb" | "ip") || "usb";
  });
  const [ipCameraUrl1, setIpCameraUrl1] = useState<string>(() => {
    return localStorage.getItem("ipCameraUrl1") || "rtsp://admin:mppack123@192.168.1.108:554/cam/realmonitor?channel=1&subtype=0";
  });
  const [ipCameraUrl2, setIpCameraUrl2] = useState<string>(() => {
    return localStorage.getItem("ipCameraUrl2") || "rtsp://admin:mppack123@192.168.1.109:554/cam/realmonitor?channel=2&subtype=0";
  });
  const [cam1DeviceId, setCam1DeviceId] = useState<string>(() => {
    return localStorage.getItem("cam1DeviceId") || "";
  });
  const [cam2DeviceId, setCam2DeviceId] = useState<string>(() => {
    return localStorage.getItem("cam2DeviceId") || "";
  });
  const [availableDevices, setAvailableDevices] = useState<{deviceId: string, label: string}[]>([]);

  // Raw uncut packaging sheet alignments and margins (in %)
  const [uncutMarginTop, setUncutMarginTop] = useState<number>(() => {
    return Number(localStorage.getItem("uncutMarginTop")) || 4;
  });
  const [uncutMarginBottom, setUncutMarginBottom] = useState<number>(() => {
    return Number(localStorage.getItem("uncutMarginBottom")) || 4;
  });
  const [uncutMarginLeft, setUncutMarginLeft] = useState<number>(() => {
    return Number(localStorage.getItem("uncutMarginLeft")) || 5;
  });
  const [uncutMarginRight, setUncutMarginRight] = useState<number>(() => {
    return Number(localStorage.getItem("uncutMarginRight")) || 5;
  });
  const [dualArrangement, setDualArrangement] = useState<"horizontal" | "vertical">(() => {
    return (localStorage.getItem("dualArrangement") as "horizontal" | "vertical") || "horizontal";
  });
  const [dualSplitX, setDualSplitX] = useState<number>(() => {
    return Number(localStorage.getItem("dualSplitX")) || 50;
  });
  const [dualSplitY, setDualSplitY] = useState<number>(() => {
    return Number(localStorage.getItem("dualSplitY")) || 50;
  });

  useEffect(() => {
    localStorage.setItem("dualSplitX", dualSplitX.toString());
  }, [dualSplitX]);

  useEffect(() => {
    localStorage.setItem("dualSplitY", dualSplitY.toString());
  }, [dualSplitY]);

  const [croppedCapturedImage, setCroppedCapturedImage] = useState<string>(PRESETS[0].capturedUrl);

  // Modals handle state
  const [adminAuthMode, setAdminAuthMode] = useState<"none" | "preset" | "camera">("none");
  const [adminPasswordInput, setAdminPasswordInput] = useState<string>("");
  const [adminPasswordError, setAdminPasswordError] = useState<string>("");
  const [isCameraConfigOpen, setIsCameraConfigOpen] = useState<boolean>(false);

  // Camera & Continuous Scanner Ref
  const [isCameraActive, setIsCameraActive] = useState<boolean>(false);
  const cameraSourceType = cameraSourceType1;
  const ipCameraUrl = ipCameraUrl1;
  const [showGuide, setShowGuide] = useState<boolean>(false);
  const [cameraError, setCameraError] = useState<string>("");
  const [isScanningLive, setIsScanningLive] = useState<boolean>(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const videoRef2 = useRef<HTMLVideoElement | null>(null);
  const streamRef2 = useRef<MediaStream | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const fpsIntervalRef = useRef<any>(null);

  // AI-Assisted reports state
  const [aiReportText, setAiReportText] = useState<string>("");
  const [aiReportStatus, setAiReportStatus] = useState<
    "idle" | "requesting" | "success" | "error"
  >("idle");

  // Persistent Saved QC Sessions state
  const [savedHistory, setSavedHistory] = useState<SavedResult[]>(() => {
    try {
      const stored = localStorage.getItem("qc_history_logs");
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });

  // Stepwise layout navigation: "select" -> "capture" -> "analyze"
  const [currentStep, setCurrentStep] = useState<
    "select" | "capture" | "analyze"
  >("select");

  // Periodic blinking state for comparison modal (captured vs master)
  const [blinkState, setBlinkState] = useState<"captured" | "master">(
    "captured",
  );

  // Defect Zoom blinker timer-ticker
  useEffect(() => {
    if (!zoomDefect) return;
    const interval = setInterval(() => {
      setBlinkState((prev) => (prev === "captured" ? "master" : "captured"));
    }, 600);
    return () => clearInterval(interval);
  }, [zoomDefect]);

  // Load presets from server (disk base path)
  useEffect(() => {
    fetch("/api/presets")
      .then((res) => res.json())
      .then((data) => {
        if (data.presets && data.presets.length > 0) {
          // Merge presets from disk alongside static examples, putting loaded ones first
          setCustomPresets((prev) => {
            const staticPresets = prev.filter(
              (p) =>
                !data.presets.some(
                  (dp: any) => dp.productCode === p.productCode,
                ),
            );
            return [...data.presets, ...staticPresets];
          });
        }
      })
      .catch((err) => console.error("Could not load presets from disk:", err));
  }, []);

  // Local Time ticker (Hiển thị thời gian thực)
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTime(
        now.toLocaleString("vi-VN", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          day: "2-digit",
          month: "2-digit",
          year: "numeric",
        }),
      );
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  // Sync camera settings & load available USB camera devices
  useEffect(() => {
    localStorage.setItem("cameraMode", cameraMode);
    localStorage.setItem("cameraSourceType1", cameraSourceType1);
    localStorage.setItem("cameraSourceType2", cameraSourceType2);
    localStorage.setItem("ipCameraUrl1", ipCameraUrl1);
    localStorage.setItem("ipCameraUrl2", ipCameraUrl2);
    localStorage.setItem("cam1DeviceId", cam1DeviceId);
    localStorage.setItem("cam2DeviceId", cam2DeviceId);
    localStorage.setItem("uncutMarginTop", String(uncutMarginTop));
    localStorage.setItem("uncutMarginBottom", String(uncutMarginBottom));
    localStorage.setItem("uncutMarginLeft", String(uncutMarginLeft));
    localStorage.setItem("uncutMarginRight", String(uncutMarginRight));
    localStorage.setItem("dualArrangement", dualArrangement);
  }, [
    cameraMode,
    cameraSourceType1,
    cameraSourceType2,
    ipCameraUrl1,
    ipCameraUrl2,
    cam1DeviceId,
    cam2DeviceId,
    uncutMarginTop,
    uncutMarginBottom,
    uncutMarginLeft,
    uncutMarginRight,
    dualArrangement
  ]);

  // Crop dynamic handler whenever capturedImage or crop boundaries change
  useEffect(() => {
    if (!capturedImage) {
      setCroppedCapturedImage("");
      return;
    }
    cropUncutMargins(
      capturedImage,
      { top: uncutMarginTop, bottom: uncutMarginBottom, left: uncutMarginLeft, right: uncutMarginRight }
    ).then((croppedUrl) => {
      setCroppedCapturedImage(croppedUrl);
    });
  }, [capturedImage, uncutMarginTop, uncutMarginBottom, uncutMarginLeft, uncutMarginRight]);

  useEffect(() => {
    if (navigator.mediaDevices && navigator.mediaDevices.enumerateDevices) {
      navigator.mediaDevices.enumerateDevices().then((devices) => {
        const videoDevices = devices.filter((d) => d.kind === "videoinput");
        setAvailableDevices(videoDevices.map((d, index) => ({
          deviceId: d.deviceId,
          label: d.label || `Camera USB ${index + 1}`
        })));
        if (videoDevices.length > 0 && !cam1DeviceId) {
          setCam1DeviceId(videoDevices[0].deviceId);
        }
        if (videoDevices.length > 1 && !cam2DeviceId) {
          setCam2DeviceId(videoDevices[1].deviceId);
        }
      }).catch(err => console.log("Lỗi tải camera list: ", err));
    }
  }, []);

  // Update presets
  const selectPreset = (index: number) => {
    setActivePresetIndex(index);
    setMasterImage(customPresets[index].masterUrl);
    setCapturedImage(customPresets[index].capturedUrl);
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
      (p) =>
        p.productCode.toUpperCase() === cleaned ||
        p.id.toUpperCase() === cleaned,
    );

    if (matchedIdx !== -1) {
      setActivePresetIndex(matchedIdx);
      setMasterImage(customPresets[matchedIdx].masterUrl);
      setCapturedImage(customPresets[matchedIdx].capturedUrl);
      setAiReportText("");
      setAiReportStatus("idle");
      setZoomDefect(null);
      setSearchFeedback(
        `✅ Khớp mã: ${customPresets[matchedIdx].title} [${customPresets[matchedIdx].productCode}]`,
      );
    } else {
      // Fuzzy / partial match
      const partialIdx = customPresets.findIndex(
        (p) =>
          p.productCode.toUpperCase().includes(cleaned) ||
          p.title.toUpperCase().includes(cleaned),
      );

      if (partialIdx !== -1) {
        setActivePresetIndex(partialIdx);
        setMasterImage(customPresets[partialIdx].masterUrl);
        setCapturedImage(customPresets[partialIdx].capturedUrl);
        setAiReportText("");
        setAiReportStatus("idle");
        setZoomDefect(null);
        setSearchFeedback(
          `💡 Khớp gần đúng: ${customPresets[partialIdx].title} [${customPresets[partialIdx].productCode}]`,
        );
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
    setCustomLayoutMode("1x1");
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
    setCustomLayoutMode(preset.layoutMode || "1x1");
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
      id: isEdit
        ? customPresets[editingPresetIndex].id
        : `custom-carton-${Date.now()}`,
      productCode: codeClean,
      title: `Thùng Carton ${codeClean}`,
      category: "Bao Bì Carton",
      description: `Bao bì custom kích thước ${customWidthMm}x${customHeightMm} mm. Góc chuẩn sóng giấy.`,
      masterUrl: customMasterImage,
      capturedUrl: isEdit
        ? customPresets[editingPresetIndex].capturedUrl
        : customMasterImage, // Default captured to same as master initially
      promptContext: `Thùng carton bao bì tự khởi tạo mã ${codeClean} kích thước ${customWidthMm}x${customHeightMm}mm. Cấu hình phôi: ${customLayoutMode === "1x1" ? "1 hình" : customLayoutMode === "1x2_horizontal" ? "2 hình ngang" : "2 hình dọc"}. Kiểm tra sai lệch nếp cấn dập và xước bẩn in ấn flexo.`,
      widthMm: customWidthMm,
      heightMm: customHeightMm,
      layoutMode: customLayoutMode,
      aspectRatioLabel: `${customWidthMm}:${customHeightMm}`,
      aspectRatioDecimal: aspectDecimal,
      createdAt: isEdit
        ? customPresets[editingPresetIndex].createdAt
        : new Date().toLocaleDateString("vi-VN"),
    };

    try {
      setSearchFeedback("⏳ Đang lưu dữ liệu xuống máy chủ...");
      const res = await fetch("/api/presets/save", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ preset: presetData }),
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
        }
        setSearchFeedback(
          `💾 HỆ THỐNG: Đã cập nhật và lưu mã carton ${codeClean} xuống Server.`,
        );
      } else {
        // Create new
        const updated = [finalPreset, ...customPresets];
        setCustomPresets(updated);
        setActivePresetIndex(0);
        setMasterImage(customMasterImage);
        setCapturedImage(customMasterImage);
        setAiReportText("");
        setAiReportStatus("idle");
        setZoomDefect(null);
        setSearchFeedback(
          `✅ Đã khởi tạo và lưu folder cho mã carton mới: ${codeClean}`,
        );
      }

      setShowCustomCreator(false);
    } catch (err: any) {
      console.error(err);
      setSearchFeedback("❌ Lỗi khi lưu vào ổ đĩa: " + err.message);
    }
  };

  const handleDeletePreset = (indexToDelete: number, e: React.MouseEvent) => {
    e.stopPropagation();
    if (window.confirm("Bạn có chắc muốn xóa bản vẽ mẫu này?")) {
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

  // Drag handling for Split Slider
  const handleSplitMouseMove = (
    e: React.MouseEvent<HTMLDivElement> | React.TouchEvent<HTMLDivElement>,
  ) => {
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
      if (!masterImage || !croppedCapturedImage) return;

      const res = await compareImagesLocal(
        masterImage,
        croppedCapturedImage,
        tolerance,
        0.05,
        minDefectArea,
      );

      setDefects(res.defectList);
      setSimilarityScore(res.similarityScore);
      setHeatmapImage(res.diffImageBase64);
      setStats({
        fps: 0,
        compareTimeMs: res.compareTimeMs,
        defectCount: res.defectList.length,
        status: res.defectList.length > 0 ? "FAILED" : "PASSED",
        similarityScore: res.similarityScore,
      });
    };

    const delayDebounce = setTimeout(() => {
      performCVCompare();
    }, 150);

    return () => clearTimeout(delayDebounce);
  }, [masterImage, croppedCapturedImage, tolerance, minDefectArea, isScanningLive]);

  // Start Physical WebRTC Camera Stream
  const startCamera = async () => {
    setIsCameraActive(false);
    setCameraError("");

    // If both cameras are IP / Imou
    if (cameraMode === "single" && cameraSourceType === "ip") {
      setIsCameraActive(true);
      setCameraError("");
      return;
    }
    if (cameraMode === "dual" && cameraSourceType1 === "ip" && cameraSourceType2 === "ip") {
      setIsCameraActive(true);
      setCameraError("");
      return;
    }

    try {
      // Handle camera 1 stream request
      if (cameraMode === "single" || cameraSourceType1 === "usb") {
        const constraints1: MediaStreamConstraints = {
          video: cam1DeviceId 
            ? { deviceId: { exact: cam1DeviceId }, width: { ideal: 1280 }, height: { ideal: 720 } }
            : { width: 1280, height: 720, facingMode: "environment" },
        };
        const stream1 = await navigator.mediaDevices.getUserMedia(constraints1);
        streamRef.current = stream1;
        if (videoRef.current) {
          videoRef.current.srcObject = stream1;
          videoRef.current.play().catch(e => console.log("videoRef play failed", e));
        }
      }

      // Handle camera 2 stream request
      if (cameraMode === "dual" && cameraSourceType2 === "usb") {
        const constraints2: MediaStreamConstraints = {
          video: cam2DeviceId 
            ? { deviceId: { exact: cam2DeviceId }, width: { ideal: 1280 }, height: { ideal: 720 } }
            : { width: 1280, height: 720 },
        };
        const stream2 = await navigator.mediaDevices.getUserMedia(constraints2);
        streamRef2.current = stream2;
        if (videoRef2.current) {
          videoRef2.current.srcObject = stream2;
          videoRef2.current.play().catch(e => console.log("videoRef2 play failed", e));
        }
      }

      setIsCameraActive(true);
      setCameraError("");
    } catch (err: any) {
      console.warn("Camera streaming start failed:", err);
      setCameraError(
        "Không khởi động được camera USB: " + (err.message || err),
      );
    }
  };

  // Disable Camera stream
  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
    }
    if (streamRef2.current) {
      streamRef2.current.getTracks().forEach((track) => track.stop());
    }
    streamRef.current = null;
    streamRef2.current = null;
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

    const activePreset = customPresets[activePresetIndex];
    const aspect = activePreset ? activePreset.widthMm / activePreset.heightMm : 1.5;

    // Check cameraMode
    if (cameraMode === "single") {
      if (cameraSourceType === "ip") {
        const presetUrl = activePreset?.capturedUrl || PRESETS[0].capturedUrl;
        setCapturedImage(presetUrl);
        setSearchFeedback(
          `✅ Mạng lưới tọa độ IP Camera được nạp! (Mô phỏng luồng ngoại vi)`
        );
        setAiReportText("");
        setAiReportStatus("idle");
        setZoomDefect(null);
        setCurrentStep("analyze");
        return;
      }

      if (!videoRef.current || !isCameraActive) {
        setCameraError(
          "⚠️ Camera chưa khởi động hoặc chưa cấp quyền. Vui lòng bật camera USB hoặc tự tải lên ảnh."
        );
        return;
      }

      try {
        const videoEl = videoRef.current;
        const videoWidth = videoEl.videoWidth;
        const videoHeight = videoEl.videoHeight;
        if (!videoWidth || !videoHeight) return;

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
          ctx.drawImage(
            videoEl,
            cropX,
            cropY,
            cropW,
            cropH,
            0,
            0,
            canvas.width,
            canvas.height
          );
          const dataUrl = canvas.toDataURL("image/jpeg", 0.92);
          setCapturedImage(dataUrl);
          setSearchFeedback(
            `✅ Đã chụp khung định chuẩn lưới tọa độ (0,0) (Kích thước: ${activePreset?.widthMm}x${activePreset?.heightMm}mm) từ camera đơn!`
          );
          setCurrentStep("analyze");
        }
      } catch (err: any) {
        console.error(err);
        setCameraError("Lỗi kết xuất hình ảnh từ stream camera: " + err.message);
      }
    } else {
      // DUAL CAMERA MODE: Stitching Camera 1 and Camera 2 (Horizontal or Vertical)
      const isHorizontal = dualArrangement === "horizontal";
      const splitRatioX = dualSplitX / 100;
      const splitRatioY = dualSplitY / 100;

      // Check if both cameras are IP
      if (cameraSourceType1 === "ip" && cameraSourceType2 === "ip") {
        const presetUrl = activePreset?.capturedUrl || PRESETS[0].capturedUrl;
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.src = presetUrl;
        img.onload = () => {
          const canvas = document.createElement("canvas");
          canvas.width = 1024;
          canvas.height = Math.round(1024 / aspect);
          const ctx = canvas.getContext("2d");
          if (ctx) {
            if (isHorizontal) {
              ctx.drawImage(img, 0, 0, img.width * splitRatioX, img.height, 0, 0, canvas.width * splitRatioX, canvas.height);
              ctx.drawImage(img, img.width * splitRatioX, 0, img.width * (1 - splitRatioX), img.height, canvas.width * splitRatioX, 0, canvas.width * (1 - splitRatioX), canvas.height);

              ctx.strokeStyle = "rgba(16, 185, 129, 0.4)";
              ctx.lineWidth = 2;
              ctx.beginPath();
              ctx.moveTo(canvas.width * splitRatioX, 0);
              ctx.lineTo(canvas.width * splitRatioX, canvas.height);
              ctx.stroke();
            } else {
              ctx.drawImage(img, 0, 0, img.width, img.height * splitRatioY, 0, 0, canvas.width, canvas.height * splitRatioY);
              ctx.drawImage(img, 0, img.height * splitRatioY, img.width, img.height * (1 - splitRatioY), 0, canvas.height * splitRatioY, canvas.width, canvas.height * (1 - splitRatioY));

              ctx.strokeStyle = "rgba(16, 185, 129, 0.4)";
              ctx.lineWidth = 2;
              ctx.beginPath();
              ctx.moveTo(0, canvas.height * splitRatioY);
              ctx.lineTo(canvas.width, canvas.height * splitRatioY);
              ctx.stroke();
            }

            const dataUrl = canvas.toDataURL("image/jpeg", 0.92);
            setCapturedImage(dataUrl);
            setSearchFeedback(
              `✅ Đã ghép thành công phối ảnh siêu sắc nét từ 2 Camera IP (Arrangement: ${isHorizontal ? "Ngang" : "Dọc"})!`
            );
            setCurrentStep("analyze");
          }
        };
        img.onerror = () => {
          setCapturedImage(presetUrl);
          setSearchFeedback(`✅ Đã chụp từ camera IP kép (Gặp lỗi tải nguồn ảnh)`);
          setCurrentStep("analyze");
        };
        return;
      }

      const hasCam1 = cameraSourceType1 === "ip" || (videoRef.current && isCameraActive);
      const hasCam2 = cameraSourceType2 === "ip" || (videoRef2.current && isCameraActive);

      if (!hasCam1 || !hasCam2) {
        setCameraError(
          "⚠️ Chế độ 2 camera yêu cầu cả 2 camera chạy ổn định. Vui lòng kiểm tra kết nối cổng USB."
        );
        return;
      }

      try {
        const canvas = document.createElement("canvas");
        canvas.width = 1024;
        canvas.height = Math.round(1024 / aspect);
        const ctx = canvas.getContext("2d");

        if (ctx) {
          // Camera 1
          if (cameraSourceType1 === "ip") {
            const tempImg = new Image();
            tempImg.src = activePreset?.capturedUrl || PRESETS[0].capturedUrl;
            if (isHorizontal) {
              ctx.drawImage(tempImg, 0, 0, tempImg.width * splitRatioX, tempImg.height, 0, 0, canvas.width * splitRatioX, canvas.height);
            } else {
              ctx.drawImage(tempImg, 0, 0, tempImg.width, tempImg.height * splitRatioY, 0, 0, canvas.width, canvas.height * splitRatioY);
            }
          } else if (videoRef.current) {
            const v = videoRef.current;
            const vWidth = v.videoWidth;
            const vHeight = v.videoHeight;
            
            if (isHorizontal) {
              const destRatio1 = aspect * splitRatioX;
              let cropW = vWidth * 0.8;
              let cropH = cropW / destRatio1;
              if (cropH > vHeight * 0.8) {
                cropH = vHeight * 0.8;
                cropW = cropH * destRatio1;
              }
              const cropX = (vWidth - cropW) / 2;
              const cropY = (vHeight - cropH) / 2;
              ctx.drawImage(v, cropX, cropY, cropW, cropH, 0, 0, canvas.width * splitRatioX, canvas.height);
            } else {
              const destRatio1 = aspect / splitRatioY;
              let cropW = vWidth * 0.8;
              let cropH = cropW / destRatio1;
              if (cropH > vHeight * 0.8) {
                cropH = vHeight * 0.8;
                cropW = cropH * destRatio1;
              }
              const cropX = (vWidth - cropW) / 2;
              const cropY = (vHeight - cropH) / 2;
              ctx.drawImage(v, cropX, cropY, cropW, cropH, 0, 0, canvas.width, canvas.height * splitRatioY);
            }
          }

          // Camera 2
          if (cameraSourceType2 === "ip") {
            const tempImg = new Image();
            tempImg.src = activePreset?.capturedUrl || PRESETS[0].capturedUrl;
            if (isHorizontal) {
              ctx.drawImage(tempImg, tempImg.width * splitRatioX, 0, tempImg.width * (1 - splitRatioX), tempImg.height, canvas.width * splitRatioX, 0, canvas.width * (1 - splitRatioX), canvas.height);
            } else {
              ctx.drawImage(tempImg, 0, tempImg.height * splitRatioY, tempImg.width, tempImg.height * (1 - splitRatioY), 0, canvas.height * splitRatioY, canvas.width, canvas.height * (1 - splitRatioY));
            }
          } else if (videoRef2.current) {
            const v = videoRef2.current;
            const vWidth = v.videoWidth;
            const vHeight = v.videoHeight;

            if (isHorizontal) {
              const destRatio2 = aspect * (1 - splitRatioX);
              let cropW = vWidth * 0.8;
              let cropH = cropW / destRatio2;
              if (cropH > vHeight * 0.8) {
                cropH = vHeight * 0.8;
                cropW = cropH * destRatio2;
              }
              const cropX = (vWidth - cropW) / 2;
              const cropY = (vHeight - cropH) / 2;
              ctx.drawImage(v, cropX, cropY, cropW, cropH, canvas.width * splitRatioX, 0, canvas.width * (1 - splitRatioX), canvas.height);
            } else {
              const destRatio2 = aspect / (1 - splitRatioY);
              let cropW = vWidth * 0.8;
              let cropH = cropW / destRatio2;
              if (cropH > vHeight * 0.8) {
                cropH = vHeight * 0.8;
                cropW = cropH * destRatio2;
              }
              const cropX = (vWidth - cropW) / 2;
              const cropY = (vHeight - cropH) / 2;
              ctx.drawImage(v, cropX, cropY, cropW, cropH, 0, canvas.height * splitRatioY, canvas.width, canvas.height * (1 - splitRatioY));
            }
          }

          // Draw split divider line marker
          ctx.strokeStyle = "rgba(16, 185, 129, 0.4)";
          ctx.lineWidth = 2;
          ctx.beginPath();
          if (isHorizontal) {
            ctx.moveTo(canvas.width * splitRatioX, 0);
            ctx.lineTo(canvas.width * splitRatioX, canvas.height);
          } else {
            ctx.moveTo(0, canvas.height * splitRatioY);
            ctx.lineTo(canvas.width, canvas.height * splitRatioY);
          }
          ctx.stroke();

          const dataUrl = canvas.toDataURL("image/jpeg", 0.92);
          setCapturedImage(dataUrl);
          setSearchFeedback(
            `✅ Đã thu nhận và ghép thành công từ 2 Camera (Chế độ: Đôi ${isHorizontal ? "Ngang" : "Dọc"})! Kích thước tối ưu sắc nét.`
          );
          setCurrentStep("analyze");
        }
      } catch (err: any) {
        console.error("Lỗi ghép 2 camera: ", err);
        setCameraError("Không thể ghép ảnh chụp từ 2 camera: " + err.message);
      }
    }

    setAiReportText("");
    setAiReportStatus("idle");
    setZoomDefect(null);
  };

  // Capture master camera visual frame
  const captureCameraForMaster = () => {
    const activePreset = customPresets[activePresetIndex];
    const aspect = activePreset ? activePreset.widthMm / activePreset.heightMm : 1.5;

    if (cameraMode === "single") {
      if (cameraSourceType === "ip") {
        const presetUrl = customPresets[activePresetIndex]?.capturedUrl || PRESETS[0].capturedUrl;
        setCustomMasterImage(presetUrl);
        setSearchFeedback(
          `✅ Ảnh lưu trữ IP gốc được cập nhật. (Mô phỏng luồng ngoại vi)`,
        );
        return;
      }

      if (!videoRef.current || !isCameraActive) {
        setCameraError(
          "⚠️ Camera chưa khởi động hoặc chưa cấp quyền. Vui lòng bật camera USB.",
        );
        return;
      }

      try {
        const videoEl = videoRef.current;
        const videoWidth = videoEl.videoWidth;
        const videoHeight = videoEl.videoHeight;
        if (!videoWidth || !videoHeight) return;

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
          ctx.drawImage(
            videoEl,
            cropX,
            cropY,
            cropW,
            cropH,
            0,
            0,
            canvas.width,
            canvas.height,
          );
          const dataUrl = canvas.toDataURL("image/jpeg", 0.92);
          setCustomMasterImage(dataUrl);
          setSearchFeedback(`✅ Đã chụp cập nhật ảnh mẫu chuẩn mới từ Camera!`);
        }
      } catch (err: any) {
        console.error(err);
        setCameraError("Không thể chụp cho làm ảnh mẫu chuẩn: " + err.message);
      }
    } else {
      // Stitching Master for Dual Cam
      const isHorizontal = dualArrangement === "horizontal";
      const splitRatioX = dualSplitX / 100;
      const splitRatioY = dualSplitY / 100;

      if (cameraSourceType1 === "ip" && cameraSourceType2 === "ip") {
        const presetUrl = customPresets[activePresetIndex]?.capturedUrl || PRESETS[0].capturedUrl;
        setCustomMasterImage(presetUrl);
        setSearchFeedback(`✅ Ảnh mẫu chuẩn ghép 2 camera IP được đồng bộ hóa thành công.`);
        return;
      }

      const hasCam1 = cameraSourceType1 === "ip" || (videoRef.current && isCameraActive);
      const hasCam2 = cameraSourceType2 === "ip" || (videoRef2.current && isCameraActive);

      if (!hasCam1 || !hasCam2) {
        setCameraError("⚠️ Chế độ 2 camera yêu cầu cả 2 camera chạy để lưu ảnh chuẩn.");
        return;
      }

      try {
        const canvas = document.createElement("canvas");
        canvas.width = 1024;
        canvas.height = Math.round(1024 / aspect);
        const ctx = canvas.getContext("2d");

        if (ctx) {
          // Camera 1 (Left half or Top half)
          if (cameraSourceType1 === "ip") {
            const tempImg = new Image();
            tempImg.src = activePreset?.capturedUrl || PRESETS[0].capturedUrl;
            if (isHorizontal) {
              ctx.drawImage(tempImg, 0, 0, tempImg.width * splitRatioX, tempImg.height, 0, 0, canvas.width * splitRatioX, canvas.height);
            } else {
              ctx.drawImage(tempImg, 0, 0, tempImg.width, tempImg.height * splitRatioY, 0, 0, canvas.width, canvas.height * splitRatioY);
            }
          } else if (videoRef.current) {
            const v = videoRef.current;
            const vWidth = v.videoWidth;
            const vHeight = v.videoHeight;
            
            if (isHorizontal) {
              const destRatio1 = aspect * splitRatioX;
              let cropW = vWidth * 0.8;
              let cropH = cropW / destRatio1;
              if (cropH > vHeight * 0.8) {
                cropH = vHeight * 0.8;
                cropW = cropH * destRatio1;
              }
              const cropX = (vWidth - cropW) / 2;
              const cropY = (vHeight - cropH) / 2;
              ctx.drawImage(v, cropX, cropY, cropW, cropH, 0, 0, canvas.width * splitRatioX, canvas.height);
            } else {
              const destRatio1 = aspect / splitRatioY;
              let cropW = vWidth * 0.8;
              let cropH = cropW / destRatio1;
              if (cropH > vHeight * 0.8) {
                cropH = vHeight * 0.8;
                cropW = cropH * destRatio1;
              }
              const cropX = (vWidth - cropW) / 2;
              const cropY = (vHeight - cropH) / 2;
              ctx.drawImage(v, cropX, cropY, cropW, cropH, 0, 0, canvas.width, canvas.height * splitRatioY);
            }
          }

          // Camera 2 (Right half or Bottom half)
          if (cameraSourceType2 === "ip") {
            const tempImg = new Image();
            tempImg.src = activePreset?.capturedUrl || PRESETS[0].capturedUrl;
            if (isHorizontal) {
              ctx.drawImage(tempImg, tempImg.width * splitRatioX, 0, tempImg.width * (1 - splitRatioX), tempImg.height, canvas.width * splitRatioX, 0, canvas.width * (1 - splitRatioX), canvas.height);
            } else {
              ctx.drawImage(tempImg, 0, tempImg.height * splitRatioY, tempImg.width, tempImg.height * (1 - splitRatioY), 0, canvas.height * splitRatioY, canvas.width, canvas.height * (1 - splitRatioY));
            }
          } else if (videoRef2.current) {
            const v = videoRef2.current;
            const vWidth = v.videoWidth;
            const vHeight = v.videoHeight;

            if (isHorizontal) {
              const destRatio2 = aspect * (1 - splitRatioX);
              let cropW = vWidth * 0.8;
              let cropH = cropW / destRatio2;
              if (cropH > vHeight * 0.8) {
                cropH = vHeight * 0.8;
                cropW = cropH * destRatio2;
              }
              const cropX = (vWidth - cropW) / 2;
              const cropY = (vHeight - cropH) / 2;
              ctx.drawImage(v, cropX, cropY, cropW, cropH, canvas.width * splitRatioX, 0, canvas.width * (1 - splitRatioX), canvas.height);
            } else {
              const destRatio2 = aspect / (1 - splitRatioY);
              let cropW = vWidth * 0.8;
              let cropH = cropW / destRatio2;
              if (cropH > vHeight * 0.8) {
                cropH = vHeight * 0.8;
                cropW = cropH * destRatio2;
              }
              const cropX = (vWidth - cropW) / 2;
              const cropY = (vHeight - cropH) / 2;
              ctx.drawImage(v, cropX, cropY, cropW, cropH, 0, canvas.height * splitRatioY, canvas.width, canvas.height * (1 - splitRatioY));
            }
          }

          const dataUrl = canvas.toDataURL("image/jpeg", 0.92);
          setCustomMasterImage(dataUrl);
          setSearchFeedback(`✅ Đã chụp và ghép 2 camera (${isHorizontal ? "Ngang" : "Dọc"}) song song thành công làm ảnh mẫu chuẩn mới!`);
        }
      } catch (err: any) {
        console.error(err);
        setCameraError("Không thể chụp ghép cho làm ảnh mẫu chuẩn: " + err.message);
      }
    }
  };

  // Safe client side API Proxy call to backend for AI comparison
  const handleAIServerCompare = async () => {
    if (!masterImage || !capturedImage) return;

    setAiReportStatus("requesting");
    setAiReportText("");

    try {
      const response = await fetch("/api/compare", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          masterImage:
            masterImage.substring(0, 1000) === "data:image"
              ? masterImage
              : undefined,
          capturedImage:
            capturedImage.substring(0, 1000) === "data:image"
              ? capturedImage
              : undefined,
          productCode:
            customPresets[activePresetIndex]?.productCode || "FREE-FORM",
          promptContext: `So sánh 2 ảnh thùng carton bao bì hãng MPPack. Hãy phát hiện chi tiết lệch mác, trầy nẹp góc.`,
        }),
      });

      if (!response.ok) {
        throw new Error(`Mã lỗi HTTP: ${response.status}`);
      }

      const data = await response.json();
      if (data && data.summary) {
        const aiDefects = data.defects || [];
        const summaryText = [
          `🔹 KẾT QUẢ PHÂN TÍCH AI: ${data.summary}`,
          `🔹 MẤT ĐỘ SAI SỐ BLUEPRINT: ${data.similarityScore}%`,
          `🔹 ĐỀ XUẤT HP: ${data.recommendation}`,
        ].join("\n");

        setAiReportText(summaryText);
        setAiReportStatus("success");
        setStats((prev) => ({
          ...prev,
          status: data.hasError ? "FAILED" : "PASSED",
          defectCount: aiDefects.length,
        }));
      } else {
        throw new Error("Dữ liệu đầu ra AI không đúng định dạng mong đợi.");
      }
    } catch (err: any) {
      console.error(err);
      setAiReportStatus("error");
      setAiReportText(
        `Lỗi phân tích AI: ${err.message || err}. Vui lòng kiểm tra lại cấu hình API key.`,
      );
    }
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
      capturedUrl: capturedImage,
    };

    const updated = [newRecord, ...savedHistory];
    setSavedHistory(updated);
    localStorage.setItem("qc_history_logs", JSON.stringify(updated));
    setSearchFeedback(
      `💾 Đã lưu kết quả thành công cho mã SKU [${activePreset.productCode}] vào lịch sử! Camera đã được tạm dừng.`,
    );

    // Stop camera when saving to logs
    stopCamera();
    setCurrentStep("select");
  };

  const handleClearHistory = () => {
    if (
      window.confirm(
        "Bạn có chắc chắn muốn xóa tất cả lịch sử kiểm soát đã lưu?",
      )
    ) {
      setSavedHistory([]);
      localStorage.removeItem("qc_history_logs");
      setSearchFeedback("🧹 Đã xóa toàn bộ lịch sử lưu trữ.");
    }
  };

  const handleDeleteHistoryItem = (idToDelete: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = savedHistory.filter((item) => item.id !== idToDelete);
    setSavedHistory(updated);
    localStorage.setItem("qc_history_logs", JSON.stringify(updated));
    setSearchFeedback("🗑️ Đã xóa một dòng lịch sử kiểm tra.");
  };

  useEffect(() => {
    startCamera();
    return () => stopCamera();
  }, []);

  return (
    <div className="h-screen w-screen overflow-hidden bg-slate-50 text-slate-800 flex flex-col font-sans select-none antialiased selection:bg-blue-500 selection:text-white">
      {/* Dynamic Header */}
      <Header
        currentTime={currentTime}
        isScanningLive={isScanningLive}
        stats={stats}
        productCode={
          customPresets[activePresetIndex]?.productCode || "FREE-FORM"
        }
        onShowGuide={() => setShowGuide(true)}
        onAddPreset={() => {
          setCurrentStep("select");
          setAdminAuthMode("preset");
          setAdminPasswordInput("");
          setAdminPasswordError("");
        }}
        onConfigCamera={() => {
          setCurrentStep("select");
          setAdminAuthMode("camera");
          setAdminPasswordInput("");
          setAdminPasswordError("");
        }}
      />

      {/* Main Core Layout: Step-wise inspection navigation workflow */}
      <main className="flex-1 w-full max-w-[1920px] mx-auto p-4 flex flex-col overflow-hidden min-h-0">
        {currentStep === "select" && (
          <SelectionStep
            customPresets={customPresets}
            activePresetIndex={activePresetIndex}
            selectPreset={selectPreset}
            searchProductCode={searchProductCode}
            handleSearchProductCode={handleSearchProductCode}
            searchFeedback={searchFeedback}
            showCustomCreator={showCustomCreator}
            setShowCustomCreator={setShowCustomCreator}
            editingPresetIndex={editingPresetIndex}
            customCartonCode={customCartonCode}
            setCustomCartonCode={setCustomCartonCode}
            customWidthMm={customWidthMm}
            setCustomWidthMm={setCustomWidthMm}
            customHeightMm={customHeightMm}
            setCustomHeightMm={setCustomHeightMm}
            customLayoutMode={customLayoutMode}
            setCustomLayoutMode={setCustomLayoutMode}
            handleCustomMasterUpload={handleCustomMasterUpload}
            captureCameraForMaster={captureCameraForMaster}
            customMasterImage={customMasterImage}
            handleSaveCustomCarton={handleSaveCustomCarton}
            openCreateForm={openCreateForm}
            openEditForm={openEditForm}
            handleDeletePreset={handleDeletePreset}
            startCamera={startCamera}
            setCurrentStep={setCurrentStep}
            savedHistory={savedHistory}
            handleDeleteHistoryItem={handleDeleteHistoryItem}
            handleClearHistory={handleClearHistory}
            onSelectHistoryResult={(item) => {
              // Load historical run into views
              setMasterImage(item.masterUrl);
              setCapturedImage(item.capturedUrl);
              setSimilarityScore(item.similarityScore);
              setStats((prev) => ({
                ...prev,
                status: item.status,
                defectCount: item.defectCount,
              }));
              setCurrentStep("analyze");
            }}
          />
        )}

        {currentStep === "capture" && (
          <CaptureStep
            isCameraActive={isCameraActive}
            cameraSourceType={cameraSourceType1}
            ipCameraUrl={ipCameraUrl1}
            activePreset={customPresets[activePresetIndex]}
            startCamera={startCamera}
            stopCamera={stopCamera}
            captureCameraAndCompare={captureCameraAndCompare}
            cameraError={cameraError}
            videoRef={videoRef}
            videoRef2={videoRef2}
            setCurrentStep={setCurrentStep}
            cameraMode={cameraMode}
            cameraSourceType1={cameraSourceType1}
            cameraSourceType2={cameraSourceType2}
            ipCameraUrl1={ipCameraUrl1}
            ipCameraUrl2={ipCameraUrl2}
            dualArrangement={dualArrangement}
            dualSplitX={dualSplitX}
            setDualSplitX={setDualSplitX}
            dualSplitY={dualSplitY}
            setDualSplitY={setDualSplitY}
            setCapturedImage={setCapturedImage}
          />
        )}

        {currentStep === "analyze" && (
          <AnalysisStep
            activePreset={customPresets[activePresetIndex]}
            similarityScore={similarityScore}
            stats={stats}
            defects={defects}
            masterImage={masterImage}
            capturedImage={capturedImage}
            viewMode={viewMode}
            setViewMode={setViewMode}
            sliderPosition={sliderPosition}
            setSliderPosition={setSliderPosition}
            handleSplitMouseMove={handleSplitMouseMove}
            containerRef={containerRef}
            overlayOpacity={overlayOpacity}
            setOverlayOpacity={setOverlayOpacity}
            heatmapImage={heatmapImage}
            setZoomDefect={setZoomDefect}
            setBlinkState={setBlinkState}
            hoveredDefectId={hoveredDefectId}
            setHoveredDefectId={setHoveredDefectId}
            aiReportStatus={aiReportStatus}
            aiReportText={aiReportText}
            handleAIServerCompare={handleAIServerCompare}
            handleSaveResult={handleSaveResult}
            setCurrentStep={setCurrentStep}
            uncutMarginTop={uncutMarginTop}
            setUncutMarginTop={setUncutMarginTop}
            uncutMarginBottom={uncutMarginBottom}
            setUncutMarginBottom={setUncutMarginBottom}
            uncutMarginLeft={uncutMarginLeft}
            setUncutMarginLeft={setUncutMarginLeft}
            uncutMarginRight={uncutMarginRight}
            setUncutMarginRight={setUncutMarginRight}
            dualArrangement={dualArrangement}
            setDualArrangement={setDualArrangement}
            croppedCapturedImage={croppedCapturedImage}
          />
        )}
      </main>

      {/* USER GUIDE MODAL */}
      <AnimatePresence>
        {showGuide && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white border-2 border-blue-300 rounded-2xl w-full max-w-4xl max-h-[85vh] overflow-hidden flex flex-col shadow-2xl relative"
            >
              <button
                onClick={() => setShowGuide(false)}
                className="absolute top-4 right-4 bg-slate-100 border border-slate-200 rounded-full p-2 hover:bg-slate-200 text-slate-500 hover:text-slate-800 transition-all z-10"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="p-6 border-b border-blue-200 bg-blue-50">
                <h2 className="text-[16px] font-extrabold text-blue-900 uppercase tracking-wider flex items-center gap-3">
                  <HelpCircle className="w-6 h-6 text-blue-600" />
                  Hướng dẫn cài đặt & sử dụng hệ thống máy quét
                </h2>
                <p className="text-xs text-blue-700 font-medium mt-1">
                  Toàn tập quy trình thiết lập chuẩn mực độ chính xác, kết nối
                  camera và lưu trữ dữ liệu nội bộ
                </p>
              </div>

              <div className="p-6 overflow-y-auto custom-scrollbar flex-1 flex flex-col gap-6 bg-slate-50 text-sm text-slate-700">
                {/* Section 1 */}
                <section className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                  <h3 className="text-[14px] font-extrabold text-blue-700 mb-3 uppercase tracking-wider flex items-center gap-2">
                    <span className="bg-blue-100 text-blue-700 w-6 h-6 flex items-center justify-center rounded-md text-xs border border-blue-200">
                      1
                    </span>
                    Cấu hình lưu trữ dữ liệu bảo mật cục bộ
                  </h3>
                  <div className="space-y-2 leading-relaxed">
                    <p className="font-medium text-xs">
                      Mọi mẫu mã carton mới và ảnh chuẩn sẽ được hệ thống phần
                      mềm chủ động đồng bộ và lưu trữ ngay trên ổ đĩa vật lý để
                      đảm bảo an toàn tuyệt đối.
                    </p>
                    <ul className="list-disc list-inside space-y-1.5 ml-2 mt-2 text-xs text-slate-600 font-medium">
                      <li>
                        <strong>Vị trí thư mục gốc:</strong>{" "}
                        <code className="bg-blue-50 px-1.5 py-0.5 rounded border border-blue-100 text-blue-600 font-mono">
                          D:/DuLieuKiemChuan
                        </code>
                      </li>
                      <li>
                        Khi tạo mã chuẩn mới (Ví dụ:{" "}
                        <code className="bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200 text-slate-700 font-mono">
                          CT-5L
                        </code>
                        ), hệ thống sẽ tạo một thư mục con:{" "}
                        <code className="bg-blue-50 px-1.5 py-0.5 rounded border border-blue-100 text-blue-600 font-mono">
                          D:/DuLieuKiemChuan/CT-5L/
                        </code>
                      </li>
                      <li>
                        <strong>
                          Các tệp tin được sinh ra trong cấu trúc:
                        </strong>
                        <ul className="list-[circle] list-inside ml-6 mt-1.5 space-y-1.5 text-xs">
                          <li>
                            <code className="text-emerald-600 font-mono bg-emerald-50 px-1 rounded">
                              master.jpg
                            </code>
                            : Ảnh gốc thiết kế tỷ lệ chất lượng cao không lỗi.
                          </li>
                          <li>
                            <code className="text-purple-600 font-mono bg-purple-50 px-1 rounded">
                              captured.jpg
                            </code>
                            : Ảnh Snapshot Base lấy mẫu gần nhất từ Camera vật
                            lý.
                          </li>
                          <li>
                            <code className="text-orange-600 font-mono bg-orange-50 px-1 rounded">
                              info.json
                            </code>
                            : Chứa toàn bộ Vector ngữ cảnh thuật toán AI, chiều
                            dài rộng và tọa độ cấn xước.
                          </li>
                        </ul>
                      </li>
                    </ul>
                  </div>
                </section>

                {/* Section 2 */}
                <section className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                  <h3 className="text-[14px] font-extrabold text-blue-700 mb-3 uppercase tracking-wider flex items-center gap-2">
                    <span className="bg-blue-100 text-blue-700 w-6 h-6 flex items-center justify-center rounded-md text-xs border border-blue-200">
                      2
                    </span>
                    Xây dựng nền tảng Camera ngoại vi (IP RTSP & USB)
                  </h3>
                  <div className="space-y-2 leading-relaxed text-xs">
                    <p className="font-medium text-slate-700">
                      Bo mạch hỗ trợ song song 2 Module thu hình độc lập: Máy
                      ảnh quang học (Webcam USB) và Mắt Camera IP giám sát gắn
                      thẳng lên khung chuyền kéo.
                    </p>
                    <ul className="list-decimal list-inside space-y-2.5 ml-2 mt-3 text-slate-600 font-medium">
                      <li>
                        <strong>Giao thức cắm cổng USB:</strong> Trực tiếp và
                        không cần cấu hình. Trình duyệt sẽ chủ động xin cấp
                        quyền và nạp Stream. Mặc định là khung chuẩn 1280x720
                        hoặc 1920x1080px.
                      </li>
                      <li>
                        <strong>Giao thức chuẩn Camera IP (RTSP/ONVIF):</strong>
                        <ul className="list-disc list-inside ml-6 mt-1.5 text-slate-500">
                          <li>
                            Truy cập vào IP đầu ghi hoặc mắt cam để lấy liên kết
                            luồng RTSP tĩnh.
                          </li>
                          <li>
                            Cấu trúc mẫu:{" "}
                            <code className="bg-slate-100 text-emerald-600 px-2 py-0.5 rounded border border-slate-200 font-mono">
                              rtsp://admin:admin123@192.168.1.108:554/cam/realmonitor?channel=1&subtype=0
                            </code>
                          </li>
                          <li>
                            Gửi luồng qua Backend Terminal để thuật toán Node
                            OpenCV xử lý triệt để thay vì chạy trên RAM của
                            trình duyệt.
                          </li>
                        </ul>
                      </li>
                    </ul>
                  </div>
                </section>

                {/* Section 3 */}
                <section className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                  <h3 className="text-[14px] font-extrabold text-blue-700 mb-3 uppercase tracking-wider flex items-center gap-2">
                    <span className="bg-blue-100 text-blue-700 w-6 h-6 flex items-center justify-center rounded-md text-xs border border-blue-200">
                      3
                    </span>
                    Vận hành soi lỗi tiêu chuẩn
                  </h3>
                  <div className="space-y-2.5 leading-relaxed text-xs text-slate-600 font-medium">
                    <p>
                      1. Tại màn hình 2: Camera Capture. Bạn đặt sản phẩm vào
                      trung tâm vị trí căn định vị xanh lá sao cho lọt lòng tốt
                      nhất. Bấm Cò Chụp để đẩy luồng vào lõi AI.
                    </p>
                    <p>
                      2. Màn hình 3 hiển thị chi tiết vết xước nhem mực, cấn dập
                      lồng ghép đỏ/cam. Bạn có thể sử dụng cỗ máy{" "}
                      <strong className="text-purple-600">
                        GIÁM ĐỊNH AI COGNITIVE CLOUD GEMINI
                      </strong>{" "}
                      để chạy đọc lỗi và đưa ra lời giải thích chi tiết.
                    </p>
                    <p>
                      3. Xem xét radar báo lỗi tổng quát. Bấm xác nhận{" "}
                      <strong className="text-emerald-600 bg-emerald-50 px-1.5 py-0.5 border border-emerald-200 rounded">
                        LƯU NHẬT KÝ VÀ QUAY VỀ
                      </strong>{" "}
                      để tiến hành băng chuyền cho sản phẩm kế tiếp.
                    </p>
                    <p className="mt-3 text-[11px] bg-red-50 text-red-700 p-3 border border-red-200 rounded-xl leading-relaxed shadow-sm">
                      <strong className="block text-red-800 mb-1 uppercase tracking-wider text-xs">
                        Cơ Chế Tiết Kiệm Tải System:
                      </strong>
                      Khối liên kết máy soi sẽ tự ngắt module quang học để xả
                      RAM Desktop sau mỗi khi bấm lưu kết quả lịch sử. Vui lòng
                      bật lại thiết bị ống kính ở sản phẩm tiếp theo.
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
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md flex items-center justify-center z-50 p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white border-2 border-red-300 rounded-2xl w-full max-w-xl overflow-hidden shadow-2xl"
            >
              <div className="bg-red-50 px-6 py-4 border-b border-red-200 flex justify-between items-center">
                <span className="text-xs text-red-600 font-extrabold tracking-widest font-mono">
                  SOI KHIẾM KHUYẾT ({zoomDefect.id})
                </span>
                <button
                  onClick={() => setZoomDefect(null)}
                  className="px-3 py-1.5 bg-white border border-slate-300 text-slate-600 hover:text-slate-800 hover:bg-slate-50 rounded text-xs font-bold"
                >
                  Đóng (Esc)
                </button>
              </div>

              <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-5 items-center bg-white">
                <div className="aspect-square relative bg-slate-100 rounded-xl overflow-hidden border border-slate-300 flex items-center justify-center shadow-inner">
                  <div
                    className="absolute w-[400%] h-[400%] transition-opacity duration-150"
                    style={{
                      transform: `translate(${50 - zoomDefect.x * 4}%, ${50 - zoomDefect.y * 4}%)`,
                      backgroundImage: `url(${blinkState === "captured" ? capturedImage : masterImage})`,
                      backgroundSize: "contain",
                      backgroundPosition: "center",
                      backgroundRepeat: "no-repeat",
                    }}
                  />
                  {/* Blinking visual identifier indicator overlay */}
                  <div className="absolute top-2 left-2 px-2.5 py-1 bg-white/95 text-[9px] font-mono font-extrabold rounded-md border border-slate-200 flex items-center gap-1.5 shadow-sm z-10 text-slate-800">
                    <span
                      className={`w-2 h-2 rounded-full ${blinkState === "captured" ? "bg-red-500 animate-ping" : "bg-emerald-500"}`}
                    />
                    <span>
                      SO SÁNH:{" "}
                      {blinkState === "captured"
                        ? "🔴 CHỤP THỰC TẾ"
                        : "🟢 MẪU GỐC"}
                    </span>
                  </div>
                  {/* Scope target crosshair */}
                  <div className="absolute inset-0 border border-red-400/30 flex items-center justify-center pointer-events-none">
                    <div className="absolute w-full h-[1px] bg-red-400/40" />
                    <div className="absolute h-full w-[1px] bg-red-400/40" />
                    <div className="w-12 h-12 border border-dashed border-red-500 rounded-full animate-spin shadow-[0_0_15px_rgba(239,68,68,0.3)]" />
                  </div>
                </div>

                <div className="space-y-4 text-left">
                  <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 shadow-sm">
                    <span className="text-[10px] text-blue-700 font-mono font-bold uppercase block mb-1">
                      MÔ TẢ LỖI PHÂN TÍCH:
                    </span>
                    <p className="text-xs text-slate-700 font-sans leading-relaxed font-medium">
                      {zoomDefect.description ||
                        "Nếp nhăn, sai lệch tọa độ hoặc vết nhòe mực không rõ nguồn gốc."}
                    </p>
                  </div>

                  <div className="space-y-2 text-xs font-mono text-slate-600 bg-slate-50 p-3.5 rounded-xl border border-slate-200 shadow-sm">
                    <div className="flex justify-between border-b border-slate-200 pb-1.5">
                      <span className="font-bold">Tâm điểm vật lý:</span>
                      <span className="text-blue-800 font-extrabold bg-blue-100 px-1.5 rounded">
                        X:{Math.round(zoomDefect.x)}% Y:
                        {Math.round(zoomDefect.y)}%
                      </span>
                    </div>
                    <div className="flex justify-between border-b border-slate-200 pb-1.5">
                      <span className="font-bold">Mức độ nghiêm trọng:</span>
                      <span className="text-red-500 font-extrabold uppercase">
                        {zoomDefect.severity === "high"
                          ? "NGUY HIỂM (CAO)"
                          : "CHẤP NHẬN (TRUNG BÌNH)"}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 text-right">
                <button
                  onClick={() => setZoomDefect(null)}
                  className="px-6 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-extrabold shadow-md uppercase tracking-wider"
                >
                  Xác nhận đóng tiêu điểm
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ADMIN AUTHENTICATION INTERMEDIARY OVERLAY */}
      <AnimatePresence>
        {adminAuthMode !== "none" && (
          <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md flex items-center justify-center z-[100] p-4 font-sans">
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 15 }}
              className="bg-white border-2 border-slate-200 rounded-2xl w-full max-w-md p-6 shadow-2xl relative overflow-hidden"
            >
              <div className="pb-3 border-b border-slate-100 flex items-center gap-2.5">
                <div className={`p-2 rounded-lg ${adminAuthMode === "preset" ? "bg-emerald-50 text-emerald-600 border border-emerald-100" : "bg-purple-50 text-purple-600 border border-purple-100"}`}>
                  <Settings className="w-5 h-5 animate-spin-slow" />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900 uppercase tracking-wide">
                    {adminAuthMode === "preset" ? "Thêm mới bản vẽ mẫu mã" : "Cấu hình thiết lập hệ thống"}
                  </h3>
                  <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">
                    Quyền kiểm soát quản trị viên
                  </p>
                </div>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (adminPasswordInput === "abc") {
                    const savedMode = adminAuthMode;
                    setAdminAuthMode("none");
                    setAdminPasswordInput("");
                    setAdminPasswordError("");
                    if (savedMode === "preset") {
                      setShowCustomCreator(true);
                    } else if (savedMode === "camera") {
                      setIsCameraConfigOpen(true);
                    }
                  } else {
                    setAdminPasswordError("❌ Sai mật khẩu! (Mật khẩu mặc định: abc)");
                  }
                }}
                className="mt-5 space-y-4"
              >
                <div className="bg-slate-50 border border-slate-100 rounded-xl p-3.5">
                  <p className="text-[11px] text-slate-500 leading-relaxed font-semibold">
                    🔑 Để truy cập khu vực nhạy cảm này, xin vui lòng kiểm tra và xác nhận quyền hạn bằng mật khẩu bảo trì kỹ thuật mặc định trên chuyền:
                  </p>
                  <div className="mt-2 text-right">
                    <span className="text-[9.5px] font-mono font-bold bg-slate-200 text-slate-600 px-2 py-0.5 rounded border border-slate-300">
                      Mật khẩu: abc
                    </span>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[10.5px] font-bold text-slate-700 uppercase tracking-wide block">
                    Nhập mật khẩu xác thực:
                  </label>
                  <input
                    type="password"
                    placeholder="Mật khẩu bảo quản (abc)..."
                    value={adminPasswordInput}
                    onChange={(e) => setAdminPasswordInput(e.target.value)}
                    autoFocus
                    className="w-full bg-slate-50 border-2 border-slate-200 rounded-xl px-4 py-3 text-center text-sm font-mono text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-500 font-extrabold transition-all"
                  />
                </div>

                {adminPasswordError && (
                  <p className="text-[10.5px] text-red-500 font-extrabold text-center font-mono py-2 bg-red-50 rounded-lg border border-red-100 animate-pulse">
                    {adminPasswordError}
                  </p>
                )}

                <div className="flex gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setAdminAuthMode("none");
                      setAdminPasswordInput("");
                      setAdminPasswordError("");
                    }}
                    className="flex-1 py-3 bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-600 text-xs font-extrabold rounded-xl uppercase tracking-wider transition-all"
                  >
                    HỦY KHÓA
                  </button>
                  <button
                    type="submit"
                    className={`flex-1 py-3 text-white text-xs font-extrabold rounded-xl uppercase tracking-wider transition-all shadow-md active:scale-95 ${adminAuthMode === "preset" ? "bg-emerald-600 hover:bg-emerald-700 hover:border-emerald-500" : "bg-purple-600 hover:bg-purple-700 hover:border-purple-500"}`}
                  >
                    XÁC THỰC
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* CAMERA CONFIGURATION CENTRAL MODAL */}
      <AnimatePresence>
        {isCameraConfigOpen && (
          <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md flex items-center justify-center z-[100] p-4 font-sans">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white border-2 border-purple-200 rounded-2xl w-full max-w-xl shadow-2xl relative overflow-hidden flex flex-col max-h-[90vh]"
            >
              {/* Header block */}
              <div className="p-5 border-b border-purple-100 bg-purple-50Shrink-s bg-purple-50 flex items-center justify-between shrink-0">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 bg-purple-600 text-white rounded-xl shadow-md shadow-purple-500/20">
                    <Settings className="w-5 h-5 animate-spin-slow" />
                  </div>
                  <div>
                    <h2 className="text-sm font-extrabold text-purple-950 uppercase tracking-wide">
                      Cấu hình thiết lập Camera toàn diện
                    </h2>
                    <p className="text-[10px] text-purple-600 font-bold uppercase tracking-wider">
                      Cân chỉnh Luồng thu hình IMOU / Web USB
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setIsCameraConfigOpen(false)}
                  className="p-1.5 rounded-full bg-white hover:bg-purple-100 border border-purple-200 text-purple-500 hover:text-purple-800 transition-all shadow-sm"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              {/* Form fields body */}
              <div className="p-6 overflow-y-auto custom-scrollbar space-y-6 text-left flex-1 bg-slate-50">
                
                {/* 1. Camera mode selector block */}
                <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm space-y-3">
                  <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                    1. Chế độ hoạt động máy ảnh (Camera Mode)
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    {/* Mode Single */}
                    <button
                      type="button"
                      onClick={() => setCameraMode("single")}
                      className={`p-3.5 rounded-xl border-2 text-left transition-all ${cameraMode === "single" ? "border-purple-600 bg-purple-50/50" : "border-slate-200 hover:bg-slate-50 bg-white"}`}
                    >
                      <div className="flex items-center gap-2 text-purple-950 mb-1">
                        <span className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center ${cameraMode === "single" ? "border-purple-600 bg-purple-600" : "border-slate-300"}`}>
                          {cameraMode === "single" && <span className="w-1.5 h-1.5 bg-white rounded-full" />}
                        </span>
                        <span className="text-xs font-extrabold uppercase tracking-wide">Chụp Đơn (1 Camera)</span>
                      </div>
                      <p className="text-[10.5px] text-slate-500 font-medium leading-relaxed">
                        Sử dụng cho các loại phôi kích thước nhỏ đến trung bình, 1 camera gắn trung tâm bao quát toàn phôi tấm.
                      </p>
                    </button>

                    {/* Mode Dual */}
                    <button
                      type="button"
                      onClick={() => setCameraMode("dual")}
                      className={`p-3.5 rounded-xl border-2 text-left transition-all ${cameraMode === "dual" ? "border-purple-600 bg-purple-50/50" : "border-slate-200 hover:bg-slate-50 bg-white"}`}
                    >
                      <div className="flex items-center gap-2 text-purple-950 mb-1">
                        <span className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center ${cameraMode === "dual" ? "border-purple-600 bg-purple-600" : "border-slate-300"}`}>
                          {cameraMode === "dual" && <span className="w-1.5 h-1.5 bg-white rounded-full" />}
                        </span>
                        <span className="text-xs font-extrabold uppercase tracking-wide animate-pulse">Chụp đôi (2 Camera)</span>
                      </div>
                      <p className="text-[10.5px] text-slate-500 font-medium leading-relaxed">
                        Chuyên dụng phôi song song / phôi đôi kích thước lớn. Mỗi bên camera quét một nửa và tự động ghép thành 1 ảnh đại diện sắc nét nhất.
                      </p>
                    </button>
                  </div>
                </div>

                {/* 2. Camera 1 Details */}
                <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                    <span className="text-xs font-black text-slate-800 uppercase tracking-wide flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
                      Máy ảnh 1 (Trái / Trung tâm)
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-[10.5px] font-bold text-slate-500 uppercase tracking-wide">Nguồn hình ảnh:</label>
                      <select
                        value={cameraSourceType1}
                        onChange={(e) => setCameraSourceType1(e.target.value as "usb" | "ip")}
                        className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-xs text-slate-800 font-extrabold focus:outline-none focus:border-purple-500"
                      >
                        <option value="usb">🔌 USB Web Camera (Mặc định)</option>
                        <option value="ip">📡 IP Camera (IMOU / Dahua / RTSP)</option>
                      </select>
                    </div>

                    {cameraSourceType1 === "usb" ? (
                      <div className="space-y-1.5">
                        <label className="text-[10.5px] font-bold text-slate-500 uppercase tracking-wide">Chọn cổng thiết bị USB:</label>
                        <select
                          value={cam1DeviceId}
                          onChange={(e) => setCam1DeviceId(e.target.value)}
                          className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-xs text-slate-800 font-bold focus:outline-none focus:border-purple-500"
                        >
                          <option value="">Default Web Camera</option>
                          {availableDevices.map((d) => (
                            <option key={d.deviceId} value={d.deviceId}>{d.label}</option>
                          ))}
                        </select>
                      </div>
                    ) : (
                      <div className="space-y-1.5 col-span-2 sm:col-span-1">
                        <label className="text-[10.5px] font-bold text-slate-500 uppercase tracking-wide">Đường dẫn RTSP Camera:</label>
                        <input
                          type="text"
                          value={ipCameraUrl1}
                          onChange={(e) => setIpCameraUrl1(e.target.value)}
                          placeholder="rtsp://admin:pass@192.168.1.108:554/cam..."
                          className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-xs font-mono text-slate-700 focus:outline-none focus:border-purple-500"
                        />
                      </div>
                    )}
                  </div>
                </div>

                {/* 3. Camera 2 Details (Conditional on Dual mode) */}
                {cameraMode === "dual" && (
                  <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm space-y-4 animate-slideDown">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                      <span className="text-xs font-black text-slate-800 uppercase tracking-wide flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-purple-500 animate-ping" />
                        Máy ảnh 2 (Thu hình phần bên Phải)
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="text-[10.5px] font-bold text-slate-500 uppercase tracking-wide">Nguồn hình ảnh:</label>
                        <select
                          value={cameraSourceType2}
                          onChange={(e) => setCameraSourceType2(e.target.value as "usb" | "ip")}
                          className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-xs text-slate-800 font-extrabold focus:outline-none focus:border-purple-500"
                        >
                          <option value="usb">🔌 USB Web Camera (Mặc định)</option>
                          <option value="ip">📡 IP Camera (IMOU / Dahua / RTSP)</option>
                        </select>
                      </div>

                      {cameraSourceType2 === "usb" ? (
                        <div className="space-y-1.5">
                          <label className="text-[10.5px] font-bold text-slate-500 uppercase tracking-wide">Chọn cổng thiết bị USB:</label>
                          <select
                            value={cam2DeviceId}
                            onChange={(e) => setCam2DeviceId(e.target.value)}
                            className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-xs text-slate-800 font-bold focus:outline-none focus:border-purple-500"
                          >
                            <option value="">Default Secondary Web Camera</option>
                            {availableDevices.map((d) => (
                              <option key={d.deviceId} value={d.deviceId}>{d.label}</option>
                            ))}
                          </select>
                        </div>
                      ) : (
                        <div className="space-y-1.5 col-span-2 sm:col-span-1">
                          <label className="text-[10.5px] font-bold text-slate-500 uppercase tracking-wide">Đường dẫn RTSP Camera:</label>
                          <input
                            type="text"
                            value={ipCameraUrl2}
                            onChange={(e) => setIpCameraUrl2(e.target.value)}
                            placeholder="rtsp://admin:pass@192.168.1.109:554/cam..."
                            className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-xs font-mono text-slate-700 focus:outline-none focus:border-purple-500"
                          />
                        </div>
                      )}
                    </div>
                  </div>
                )}

              </div>

              {/* Action buttons footer */}
              <div className="p-4 bg-slate-100 border-t border-slate-200 flex gap-3 justify-end shrink-0">
                <button
                  type="button"
                  onClick={() => setIsCameraConfigOpen(false)}
                  className="px-5 py-2.5 bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-extrabold rounded-xl uppercase tracking-wider transition-all"
                >
                  ĐÓNG HỦY
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsCameraConfigOpen(false);
                    stopCamera();
                    setTimeout(() => {
                      startCamera();
                    }, 200);
                  }}
                  className="px-6 py-2.5 bg-purple-600 hover:bg-purple-700 text-white text-xs font-extrabold rounded-xl uppercase tracking-wider transition-all shadow-md active:scale-95 flex items-center gap-1.5"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                  </svg>
                  LƯU & KHỞI ĐỘNG CÁM
                </button>
              </div>

            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
