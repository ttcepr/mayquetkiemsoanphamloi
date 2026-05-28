/**
 * Types and interfaces for the Product Defect Inspection System.
 */

export interface DefectItem {
  id: string;
  x: number; // Percentage from left (0 to 100)
  y: number; // Percentage from top (0 to 100)
  width: number; // Percentage width
  height: number; // Percentage height
  description: string;
  severity: "low" | "medium" | "high";
  confidence?: number;
  category?: "text" | "logo" | "barcode" | "vector";
  readout?: string;
  grade?: "A" | "B" | "C" | "D" | "F";
}

export type InspectionMode = "local-cv" | "ai-gemini";

export interface SystemStats {
  fps: number;
  compareTimeMs: number;
  defectCount: number;
  status: "READY" | "SCANNING" | "ANALYZING" | "ERR_MISALIGNED" | "PASSED" | "FAILED";
  similarityScore: number; // Similarity percentage
}

export interface DemoPreset {
  id: string;
  title: string;
  category: string;
  description: string;
  masterUrl: string;
  capturedUrl: string;
  promptContext: string;
  productCode: string; // Mã code tìm kiếm nhanh
  widthMm?: number; // Kích thước mm thực tế rỗng rộng
  heightMm?: number; // Kích thước mm thực tế cao
  aspectRatioLabel?: string; // Tỷ lệ vàng ví dụ "3:2" "1:1"
  aspectRatioDecimal?: number; // Số decimal để ép kích thước camera frame
  layoutMode?: "1x1" | "1x2_horizontal" | "2x1_vertical";
}

export interface SavedResult {
  id: string;
  skuCode: string;
  title: string;
  timestamp: string;
  similarityScore: number;
  defectCount: number;
  status: "PASSED" | "FAILED";
  masterUrl: string;
  capturedUrl: string;
}

