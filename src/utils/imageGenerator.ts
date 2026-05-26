/**
 * Programmatic generator for high-fidelity technical mock test boards.
 * Provides Golden Sample and Defected Sample without relying on external assets.
 */

import { DemoPreset } from "../types";

// Draw an exquisite PCB Circuit Board
export function generatePCBDesign(hasDefects: boolean): string {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";

  // 1. Draw PCB Background (Golden green matte)
  const grad = ctx.createRadialGradient(512, 512, 50, 512, 512, 700);
  grad.addColorStop(0, "#0d3c1a");
  grad.addColorStop(1, "#061f0d");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 1024);

  // 2. Draw Circuit Grid Patterns
  ctx.strokeStyle = "rgba(16, 220, 90, 0.08)";
  ctx.lineWidth = 1;
  const gridSize = 32;
  for (let x = 0; x < 1024; x += gridSize) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 1024);
    ctx.stroke();
  }
  for (let y = 0; y < 1024; y += gridSize) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(1024, y);
    ctx.stroke();
  }

  // 3. Draw copper traces (circuit lines)
  ctx.strokeStyle = "#c6a152"; // Gold trace
  ctx.lineWidth = 2;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  const traces = [
    [[100, 100], [200, 100], [250, 150], [250, 300]],
    [[900, 100], [800, 100], [750, 150], [750, 300]],
    [[100, 900], [200, 900], [250, 850], [250, 700]],
    [[900, 900], [800, 900], [750, 850], [750, 700]],
    [[150, 512], [300, 512]],
    [[874, 512], [724, 512]],
  ];

  traces.forEach((points) => {
    ctx.beginPath();
    ctx.moveTo(points[0][0], points[0][1]);
    for (let i = 1; i < points.length; i++) {
      ctx.lineTo(points[i][0], points[i][1]);
    }
    ctx.stroke();
  });

  // 4. Draw central microchip socket and central MCU unit
  ctx.fillStyle = "#1e1e1e"; // Dark carbon plastic body
  ctx.shadowColor = "rgba(0,0,0,0.5)";
  ctx.shadowBlur = 15;
  ctx.fillRect(362, 362, 300, 300);
  ctx.shadowBlur = 0; // reset

  // Draw pins around the MCU
  ctx.fillStyle = "#d3d3d3"; // Silver pins
  const pinCount = 10;
  for (let i = 0; i < pinCount; i++) {
    const offset = 380 + i * 28;
    // Top pins
    ctx.fillRect(offset, 342, 12, 20);
    // Bottom pins
    ctx.fillRect(offset, 662, 12, 20);
    // Left pins
    ctx.fillRect(342, offset, 20, 12);
    // Right pins
    ctx.fillRect(662, offset, 20, 12);
  }

  // Silicon branding text
  ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
  ctx.font = "bold 24px 'JetBrains Mono', Courier, monospace";
  ctx.textAlign = "center";
  ctx.fillText("ARM-QA2026", 512, 490);
  ctx.font = "14px 'JetBrains Mono', monospace";
  ctx.fillStyle = "rgba(255, 255, 255, 0.4)";
  ctx.fillText("VER 1.25.x", 512, 515);
  ctx.fillText("CORE REVISION", 512, 535);

  // Add the corner circle key
  ctx.fillStyle = "#ffcc00";
  ctx.beginPath();
  ctx.arc(385, 385, 8, 0, Math.PI * 2);
  ctx.fill();

  // 5. Build Subcomponents: Capators & LEDs
  // Top-left capacitor at position C18 (X=250, Y=250)
  if (!hasDefects) {
    // Draw capacitor C18 (Sliver housing, orange accent)
    ctx.fillStyle = "#d4af37"; // Gold cap body
    ctx.fillRect(210, 210, 80, 45);
    ctx.fillStyle = "#e5e5e5"; // metal head
    ctx.fillRect(280, 210, 10, 45);
    ctx.fillStyle = "#3a3a3a"; // polarization
    ctx.fillRect(210, 210, 15, 45);
    
    ctx.font = "bold 14px 'JetBrains Mono', monospace";
    ctx.fillStyle = "#ffffff";
    ctx.shadowColor = "rgba(0,0,0,0.3)";
    ctx.shadowBlur = 2;
    ctx.fillText("C18", 250, 195);
    ctx.shadowBlur = 0;
  } else {
    // Defect condition: Draw empty capacitor mounting pads with missing component!
    ctx.strokeStyle = "rgba(255,255,255,0.4)";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(210, 210, 80, 45);
    // Draw empty pad dots
    ctx.fillStyle = "#aaaaaa";
    ctx.beginPath();
    ctx.arc(205, 232, 5, 0, Math.PI * 2);
    ctx.arc(295, 232, 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.font = "bold 14px 'JetBrains Mono', monospace";
    ctx.fillStyle = "rgba(255,255,255,0.5)";
    ctx.fillText("C18 (MISSING)", 250, 195);
  }

  // 6. Draw LED indicator
  // If defective, make the solder joints bridges (solder overflow) on bottom right sensor R4
  if (!hasDefects) {
    // Healthy resistor assembly (R4)
    ctx.fillStyle = "#3b82f6"; // Blue resistor
    ctx.fillRect(720, 610, 60, 25);
    ctx.fillStyle = "#e11d48"; // Red band
    ctx.fillRect(735, 610, 8, 25);
    ctx.fillStyle = "#10b981"; // Green band
    ctx.fillRect(750, 610, 8, 25);

    ctx.font = "bold 14px 'JetBrains Mono', monospace";
    ctx.fillStyle = "#ffffff";
    ctx.fillText("R4", 750, 600);
  } else {
    // Defective resistor: Draw resistor slightly shifted AND a metal line bridge (short circuit) next to it
    ctx.fillStyle = "#3b82f6";
    ctx.fillRect(735, 615, 60, 25); // shifted and askew
    ctx.fillStyle = "#e11d48";
    ctx.fillRect(750, 615, 8, 25);

    // Draw Solder bridge (tin solder smudge) crossing to adjacent trace
    ctx.fillStyle = "#b0c4de"; // silver glob
    ctx.shadowColor = "rgba(0,0,0,0.5)";
    ctx.shadowBlur = 4;
    ctx.beginPath();
    ctx.arc(770, 642, 14, 0, Math.PI * 2);
    ctx.arc(752, 655, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    // Solder line crossing traces
    ctx.strokeStyle = "#b0c4de";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(752, 655);
    ctx.lineTo(790, 680);
    ctx.stroke();

    ctx.font = "bold 14px 'JetBrains Mono', monospace";
    ctx.fillStyle = "#ef4444";
    ctx.fillText("R4 (FAULTY)", 750, 600);
  }

  // 7. Solder points
  ctx.fillStyle = "#ffd700"; // Golden pads
  const solderPoints = [
    [150, 200], [150, 300], [150, 400],
    [874, 200], [874, 300], [874, 400],
    [320, 800], [420, 800], [520, 800],
  ];
  solderPoints.forEach((pt) => {
    ctx.beginPath();
    ctx.arc(pt[0], pt[1], 10, 0, Math.PI * 2);
    ctx.fill();
    // Inner center
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(pt[0], pt[1], 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffd700"; // Restore
  });

  return canvas.toDataURL("image/png");
}

// Generate medicine label
export function generateLabelDesign(hasDefects: boolean): string {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";

  // Background (White label gloss)
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, 1024, 1024);

  // Border frame
  ctx.strokeStyle = "#1e3a8a"; // Navy
  ctx.lineWidth = 16;
  ctx.strokeRect(32, 32, 960, 960);

  // Hospital Cross Graphic
  ctx.fillStyle = "#3b82f6"; // Blue Cross
  ctx.fillRect(472, 100, 80, 240);
  ctx.fillRect(392, 180, 240, 80);

  // Main Header Text
  ctx.fillStyle = "#1e1e1e";
  ctx.font = "bold 64px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("VITAMIN COMPLEX C+", 512, 430);

  // Sub headers and descriptions
  ctx.font = "28px sans-serif";
  ctx.fillStyle = "#4b5563";
  ctx.fillText("Bổ sung khoáng chất & tăng cường đề kháng", 512, 480);

  // Technical metadata
  ctx.strokeStyle = "#e5e7eb";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(100, 520);
  ctx.lineTo(924, 520);
  ctx.stroke();

  // Content specifications
  ctx.textAlign = "left";
  ctx.font = "bold 32px sans-serif";
  ctx.fillStyle = "#1e3a8a";
  ctx.fillText("THÀNH PHẦN HOẠT CHẤT", 120, 570);

  ctx.font = "28px sans-serif";
  ctx.fillStyle = "#1e1e1e";
  ctx.fillText("1. Vitamin C (Ascorbic Acid)", 120, 630);
  ctx.fillText("2. Zinc Gluconated (Kẽm hữu cơ)", 120, 680);
  
  if (!hasDefects) {
    // Correct Volume
    ctx.fillText("3. Citrus Bioflavonoids Extract", 120, 730);
    ctx.textAlign = "right";
    ctx.font = "bold 36px 'JetBrains Mono', Courier, monospace";
    ctx.fillStyle = "#059669"; // Emerald Green
    ctx.fillText("Hộp 60 Viên nén", 900, 680);
    ctx.fillText("HSD: 2028-12-31", 900, 730);
    ctx.textAlign = "center";
    ctx.fillStyle = "#4b5563";
    ctx.font = "18px sans-serif";
    ctx.fillText("SỐ ĐK: TCVN-9002/2026. SẢN XUẤT TẠI VIỆT NAM", 512, 940);
  } else {
    // Defect condition: Print overlap / text smear (Distorted values/mismatch)
    // Blur Citrus Bioflavonoids text
    ctx.save();
    ctx.filter = "blur(4px)";
    ctx.fillText("3. Citrus Bioflavor (SMEARED TEXT)", 120, 730);
    ctx.restore();

    ctx.textAlign = "right";
    ctx.font = "bold 36px 'JetBrains Mono', Courier, monospace";
    ctx.fillStyle = "#dc2626"; // Red warning mismatch
    // Mismatch volume (e.g. 50 vs 60 capsules)
    ctx.fillText("Hộp 50 Viên nén", 900, 680); // Defect print error
    ctx.font = "bold 36px 'JetBrains Mono', Courier, monospace";
    ctx.fillStyle = "#4b5563";
    ctx.fillText("HSD: 2025-01-01", 900, 730); // Expired Date discrepancy
    ctx.textAlign = "center";
    ctx.fillStyle = "#dc2626";
    ctx.font = "bold 20px sans-serif";
    // Mismatch SỐ ĐK
    ctx.fillText("SỐ ĐK: CHƯA ĐĂNG KÝ. SẢN XUẤT TẠI VIỆT NAM", 512, 940);
  }

  // Barcode representation
  ctx.fillStyle = "#111111";
  const startX = 250;
  ctx.fillRect(startX, 780, 524, 100);
  
  // Cut slits of barcode if hasDefects is true we make barcode broken/scratched
  ctx.fillStyle = "#ffffff";
  const bars = [12, 24, 6, 18, 12, 30, 8, 14, 16, 24, 8, 32, 12, 10, 28, 14];
  let currX = startX + 15;
  bars.forEach((w) => {
    ctx.fillRect(currX, 780, w, 100);
    currX += w + 8;
  });

  if (hasDefects) {
    // Defect: Draw a physical tear/dent in the barcode (white line scratch)
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 15;
    ctx.beginPath();
    ctx.moveTo(350, 760);
    ctx.lineTo(370, 890);
    ctx.stroke();

    // Defect: Slander overlay alert
    ctx.fillStyle = "rgba(239, 68, 68, 0.4)";
    ctx.beginPath();
    ctx.arc(360, 825, 30, 0, Math.PI*2);
    ctx.fill();
  }

  return canvas.toDataURL("image/png");
}

/**
 * Programmatic generator for high-fidelity cardboard carton packaging designs.
 * Allows quick loading and custom size frame templates for QC engineers.
 */
export function generateCartonDesign(hasDefects: boolean, type: "standard" | "export" | "heavy"): string {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";

  // 1. Draw Cardboard Base (Kraft brown corrugated texture)
  ctx.fillStyle = "#c5945e"; // Kraft paper cardboard brown
  ctx.fillRect(0, 0, 1024, 1024);

  // Add subtle corrugated vertical line pattern (Sóng giấy carton)
  ctx.strokeStyle = "rgba(100, 60, 20, 0.12)";
  ctx.lineWidth = 4;
  for (let x = 12; x < 1024; x += 16) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 1024);
    ctx.stroke();
  }

  // Draw box flap crease lines (Đường cấn lằn nếp gấp hộp)
  ctx.strokeStyle = "rgba(50, 25, 5, 0.28)";
  ctx.lineWidth = 6;
  // horizontal fold lines
  ctx.beginPath();
  ctx.moveTo(0, 150); ctx.lineTo(1024, 150);
  ctx.moveTo(0, 874); ctx.lineTo(1024, 874);
  ctx.stroke();

  // Vertical split flaps
  ctx.beginPath();
  ctx.moveTo(300, 0); ctx.lineTo(300, 150);
  ctx.moveTo(300, 874); ctx.lineTo(300, 1024);
  ctx.moveTo(724, 0); ctx.lineTo(724, 150);
  ctx.moveTo(724, 874); ctx.lineTo(724, 1024);
  ctx.stroke();

  // Slot cutouts (Rãnh cắt khe cắm carton)
  const drawSlot = (sx: number, sy: number, sw: number, sh: number) => {
    ctx.fillStyle = "#2b1a08"; // Shadow slot depth
    ctx.fillRect(sx - sw/2, sy, sw, sh);
  };

  if (!hasDefects) {
    drawSlot(300, 0, 16, 150);
    drawSlot(300, 874, 16, 150);
    drawSlot(724, 0, 16, 150);
    drawSlot(724, 874, 16, 150);
  } else {
    // Defect on slots: Shifted cut / misaligned crease slot at 300, 874
    drawSlot(300, 0, 16, 150);
    drawSlot(724, 0, 16, 150);
    drawSlot(724, 874, 16, 150);
    // Errant slot cut: Shifted 45px right, looking crooked and out of tolerance!
    drawSlot(345, 874, 18, 150);
  }

  // 2. Draw Printed Flexo Artwork
  ctx.fillStyle = "#1e293b"; // Dark Slate Flexo Printing ink (eco friendly solvent ink)
  ctx.textAlign = "center";

  // Eco recycle & Hazard icons
  const drawFragileGlass = (cx: number, cy: number, size: number) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.strokeStyle = ctx.fillStyle;
    ctx.lineWidth = size * 0.08;
    ctx.lineCap = "round";
    // Cup glass lines
    ctx.beginPath();
    ctx.moveTo(-size*0.3, -size*0.4);
    ctx.lineTo(size*0.3, -size*0.4);
    ctx.lineTo(size*0.25, size*0.05);
    ctx.lineTo(-size*0.25, size*0.05);
    ctx.closePath();
    ctx.stroke();
    // Stem
    ctx.beginPath();
    ctx.moveTo(0, size*0.05);
    ctx.lineTo(0, size*0.4);
    ctx.moveTo(-size*0.2, size*0.4);
    ctx.lineTo(size*0.2, size*0.4);
    ctx.stroke();
    // Crack inside cup if hasDefects and standard type
    if (hasDefects && type === "standard") {
      ctx.strokeStyle = "#ef4444"; // red color crack or printed fault
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-size*0.05, -size*0.3);
      ctx.lineTo(size*0.1, -size*0.15);
      ctx.lineTo(0, size*0.02);
      ctx.stroke();
    }
    ctx.restore();
  };

  const drawUmbrella = (cx: number, cy: number, size: number) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.strokeStyle = ctx.fillStyle;
    ctx.lineWidth = size * 0.08;
    // Umbrella canopy arc
    ctx.beginPath();
    ctx.arc(0, -size*0.05, size*0.4, Math.PI, 0, false);
    ctx.lineTo(size*0.4, -size*0.05);
    ctx.stroke();
    ctx.fillStyle = ctx.strokeStyle;
    ctx.fill();
    // Shaft & handle hook
    ctx.beginPath();
    ctx.moveTo(0, -size*0.05);
    ctx.lineTo(0, size*0.3);
    ctx.arc(-size*0.1, size*0.3, size*0.1, 0, Math.PI, false);
    ctx.stroke();
    ctx.restore();
  };

  // 3. Draw Brand & Carton box specifications based on product sub-types
  if (type === "standard") {
    // Standard 3-Layer Carton Brand
    ctx.fillStyle = "#0f172a";
    ctx.font = "600 52px sans-serif";
    ctx.fillText("📦 THIẾT KẾ BOX-CARTON ALPHA", 512, 340);
    
    ctx.font = "italic 26px sans-serif";
    ctx.fillStyle = "#334155";
    ctx.fillText("TIÊU CHUẨN XUẤT KHẨU KHU VỰC ĐÔNG NAM Á", 512, 390);

    // Box dimensions printing
    ctx.font = "bold 32px 'JetBrains Mono', monospace";
    ctx.fillStyle = "#1e293b";
    if (!hasDefects) {
      ctx.fillText("KÍCH THƯỚC: 350 x 250 x 180 mm", 512, 450);
      ctx.fillText("MÃ SẢN PHẨM: CT-3L-250", 512, 500);
    } else {
      // Print smudge error (Mã sản phẩm bị in sai lệch nội dung thô)
      ctx.fillText("KÍCH THƯỚC: 350 x 250 x 280 mm", 512, 450); // ERROR Height mismatch!
      ctx.fillStyle = "rgba(239, 68, 68, 0.4)"; // faint color or blurry shifted print
      ctx.fillText("MÃ SẢN PHẨM: CT-3L-250", 528, 506); // shifted smudge offset!
      ctx.fillStyle = "#1e293b";
      ctx.fillText("MÃ SẢN PHẨM: CT-3L-250", 512, 500);
    }

    // FSC wood logo
    ctx.strokeStyle = "#1e293b";
    ctx.lineWidth = 4;
    ctx.strokeRect(360, 560, 300, 110);
    ctx.font = "bold 24px sans-serif";
    ctx.fillText("FSC® C124700", 512, 605);
    ctx.font = "16px sans-serif";
    ctx.fillText("Rừng trồng tái sinh bền vững", 512, 640);

    drawFragileGlass(200, 350, 60);
    drawUmbrella(200, 480, 60);
    
  } else if (type === "export") {
    // Large heavy-duty carton box printing
    ctx.fillStyle = "#0c1a30"; // Dark Navy Flexo print
    ctx.font = "800 58px sans-serif";
    ctx.fillText("⚜️ BAO BÌ FRUIT EXPORT", 512, 320);

    ctx.font = "400 24px sans-serif";
    ctx.fillStyle = "#1e293b";
    ctx.fillText("QUY CÁCH: HỘP ĐỰNG TRÁI CÂY TRỮ LẠNH", 512, 365);

    ctx.font = "bold 34px 'JetBrains Mono', monospace";
    ctx.fillText("KÍCH THƯỚC: 500 x 350 x 300 mm", 512, 420);
    ctx.fillText("MÃ SẢN PHẨM: CT-5L-450", 512, 470);

    // Hazard graphic boxes
    ctx.strokeRect(352, 540, 320, 140);
    ctx.font = "900 22px 'JetBrains Mono', monospace";
    ctx.fillText("TRỌNG TẢI TỐI ĐA: 25 KG", 512, 582);
    ctx.font = "16px sans-serif";
    ctx.fillText("Kiểm bọc phủ nilon chống ẩm mốc", 512, 615);
    ctx.fillText("TIÊU CHUẨN: SÓNG BC ĐÔI", 512, 645);

    drawFragileGlass(180, 400, 70);
    drawUmbrella(180, 560, 70);

    // If defective, paint a heavy black grease smudge/dirty spot on the right corner
    if (hasDefects) {
      // Carton dirt defect (Vết bẩn bẩn dính dầu/nhòe mực in trên bao bì)
      ctx.fillStyle = "#221105"; // very dark grease stain
      ctx.beginPath();
      ctx.arc(810, 460, 40, 0, Math.PI * 2);
      ctx.arc(840, 490, 25, 0, Math.PI * 2);
      ctx.arc(790, 500, 30, 0, Math.PI * 2);
      ctx.fill();

      // Splashes
      ctx.beginPath();
      ctx.arc(740, 480, 8, 0, Math.PI * 2);
      ctx.arc(760, 420, 12, 0, Math.PI * 2);
      ctx.arc(880, 520, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    
  } else {
    // Ultra high tech corrugated carton box - CT-EXPORT-FLEXO
    ctx.fillStyle = "#1e1e24";
    ctx.font = "bold 64px sans-serif";
    ctx.fillText("📦 TECH-LOGISTICS BOX", 512, 330);

    ctx.font = "bold 32px 'JetBrains Mono', Courier, monospace";
    ctx.fillText("MÃ SẢN PHẨM: CT-EXPORT-FLEXO", 512, 420);
    ctx.fillText("KÍCH THƯỚC: 600 x 400 x 200 mm", 512, 470);

    // Barcode details
    ctx.fillStyle = "#111111";
    ctx.fillRect(362, 580, 300, 90);
    
    // Slits of barcode
    ctx.fillStyle = "#ffffff";
    const whiteBars = [6, 12, 4, 18, 6, 20, 8, 14, 6, 10, 8, 16, 12, 2];
    let startBx = 375;
    whiteBars.forEach((w) => {
      ctx.fillRect(startBx, 580, w, 90);
      startBx += w + 6;
    });

    // If defect, render a huge split/tear crack over the main printed logo and barcode
    if (hasDefects) {
      // Major print defect: Scratch across barcode
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.moveTo(430, 550);
      ctx.lineTo(470, 710);
      ctx.stroke();

      // Ink smear in logo
      ctx.fillStyle = "#1a0d00";
      ctx.beginPath();
      ctx.ellipse(320, 330, 60, 15, Math.PI/6, 0, Math.PI*2);
      ctx.fill();
    }

    drawFragileGlass(160, 450, 70);
    drawUmbrella(860, 450, 70);
  }

  // 4. Batch numbers, certifications and outer borders
  ctx.fillStyle = "rgba(0,0,0,0.4)";
  ctx.font = "bold 14px 'JetBrains Mono', Courier, monospace";
  ctx.textAlign = "left";
  ctx.fillText("BẢN QUYỀN THIẾT KẾ © 2026 BAO BÌ CARTON ĐÔNG Á", 100, 840);
  ctx.textAlign = "right";
  ctx.fillText("TIÊU CHUẨN ISO 9001:2015 / CORRUGATED CERTIFIED", 924, 840);

  return canvas.toDataURL("image/png");
}

export const PRESETS: DemoPreset[] = [
  {
    id: "carton-3l-250",
    productCode: "CT-3L-250",
    title: "Thùng Carton 3 Lớp Alpha",
    category: "Bao Bì Carton",
    description: "Thùng carton nhỏ 3 lớp. Kiểm lỗi in lệch chiều cao (280mm thay vì 180mm) & nhòe mã sản phẩm.",
    masterUrl: generateCartonDesign(false, "standard"),
    capturedUrl: generateCartonDesign(true, "standard"),
    promptContext: "Thùng carton 3 lớp mã CT-3L-250. Kiểm tra sự sai lệch in ấn thông số kích thước hộp và nhòe chữ flexo.",
    widthMm: 350,
    heightMm: 250,
    aspectRatioLabel: "7:5",
    aspectRatioDecimal: 1.4,
  },
  {
    id: "carton-5l-450",
    productCode: "CT-5L-450",
    title: "Thùng Carton Xuất Khẩu 5 Lớp",
    category: "Bao Bì Carton",
    description: "Thùng carton 5 lớp chuyên dụng đựng hoa quả refrigeration. Kiểm lỗi dơ bẩn mực loang lổ góc bên phải.",
    masterUrl: generateCartonDesign(false, "export"),
    capturedUrl: generateCartonDesign(true, "export"),
    promptContext: "Thùng carton 5 lớp đựng trái cây xuất khẩu mã CT-5L-450. Kiểm tra vết bẩn grease / dầu loang to bản ở góc phải của vỏ thùng.",
    widthMm: 500,
    heightMm: 350,
    aspectRatioLabel: "10:7",
    aspectRatioDecimal: 1.43,
  },
  {
    id: "carton-export-flexo",
    productCode: "CT-EXPORT-FLEXO",
    title: "Thùng Carton Logistics Công Nghệ",
    category: "Bao Bì Carton",
    description: "Thùng carton flexo 600x400x200 khổ lớn. Kiểm lỗi rách xước mã vạch barcode nghiêm trọng.",
    masterUrl: generateCartonDesign(false, "heavy"),
    capturedUrl: generateCartonDesign(true, "heavy"),
    promptContext: "Thùng carton xuất khẩu cao cấp mã CT-EXPORT-FLEXO. Phát hiện lỗi xước rách màu trắng cắt ngang mã vạch phân phối.",
    widthMm: 600,
    heightMm: 400,
    aspectRatioLabel: "3:2",
    aspectRatioDecimal: 1.5,
  },
  {
    id: "pcb-shield",
    productCode: "Mạch-IoT-Alpha",
    title: "Mạch điện tử PCB",
    category: "Linh kiện điện tử",
    description: "Kiểm tra sự hiện diện của linh kiện tụ điện C18 và sự hoàn hảo của mạch hàn R4.",
    masterUrl: generatePCBDesign(false),
    capturedUrl: generatePCBDesign(true),
    promptContext: "Bản mạch điện tử điều khiển công nghiệp. Kiểm tra linh kiện tụ điện C18 ở vị trí góc trái và điện trở nối hàn R4 ở phía dưới bên phải.",
    widthMm: 120,
    heightMm: 120,
    aspectRatioLabel: "1:1",
    aspectRatioDecimal: 1.0,
  },
  {
    id: "med-label",
    productCode: "Label-Vitamin-C",
    title: "Nhãn lọ dược phẩm",
    category: "Đóng gói bao bì",
    description: "Kiểm tra tem nhãn sản phẩm về nội dung in ấn, mã vạch bị rách và thông số thể tích bị in sai.",
    masterUrl: generateLabelDesign(false),
    capturedUrl: generateLabelDesign(true),
    promptContext: "Nhãn chai Vitamin C+. Kiểm tra lỗi in đè chữ dòng 3, mã vạch bị xước rách, và số lượng viên thuốc bị in sai khác so với tiêu chuẩn mẫu.",
    widthMm: 150,
    heightMm: 150,
    aspectRatioLabel: "1:1",
    aspectRatioDecimal: 1.0,
  }
];
