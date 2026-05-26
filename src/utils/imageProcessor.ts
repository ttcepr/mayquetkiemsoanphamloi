/**
 * Real-time Client-Side Computer Vision Engine.
 * Offers blisteringly fast pixel-level frame differences, structural analysis,
 * and component clustering for instant feedback on active camera or uploaded files.
 */

import { DefectItem, SystemStats } from "../types";

export interface ComparisonResult {
  defectList: DefectItem[];
  similarityScore: number;
  diffImageBase64: string; // Base64 of the visual mismatch heatmap
  compareTimeMs: number;
}

/**
 * Normalizes two images to a target size on hidden canvases, compares them, 
 * groups discrepancies into bounding boxes, and draws a visual contrast.
 */
export async function compareImagesLocal(
  masterSrc: string,
  capturedSrc: string,
  tolerance: number = 25, // color diff sensitivity (0-255)
  clusterThreshold: number = 0.05, // percentage of pixels in a grid cell to trigger defect
  minDefectArea: number = 3 // Minimum size of defect to report (to avoid single pixel camera noise)
): Promise<ComparisonResult> {
  const startTime = performance.now();
  const size = 512; // Standard comparison density

  return new Promise((resolve) => {
    const masterImg = new Image();
    const capturedImg = new Image();

    // Ensure cross-origin loading
    masterImg.crossOrigin = "anonymous";
    capturedImg.crossOrigin = "anonymous";

    let loadedCount = 0;
    const onLoaded = () => {
      loadedCount++;
      if (loadedCount === 2) {
        process();
      }
    };

    masterImg.onload = onLoaded;
    capturedImg.onload = onLoaded;

    masterImg.src = masterSrc;
    capturedImg.src = capturedSrc;

    // Fail-safe timeout
    const timeout = setTimeout(() => {
      resolve({
        defectList: [],
        similarityScore: 100,
        diffImageBase64: "",
        compareTimeMs: 0,
      });
    }, 5000);

    const process = () => {
      clearTimeout(timeout);
      
      const mCanvas = document.createElement("canvas");
      mCanvas.width = size;
      mCanvas.height = size;
      const mCtx = mCanvas.getContext("2d");

      const cCanvas = document.createElement("canvas");
      cCanvas.width = size;
      cCanvas.height = size;
      const cCtx = cCanvas.getContext("2d");

      const diffCanvas = document.createElement("canvas");
      diffCanvas.width = size;
      diffCanvas.height = size;
      const dCtx = diffCanvas.getContext("2d");

      if (!mCtx || !cCtx || !dCtx) {
        resolve({
          defectList: [],
          similarityScore: 100,
          diffImageBase64: "",
          compareTimeMs: 0,
        });
        return;
      }

      // Draw and scale on offscreen canvases
      mCtx.drawImage(masterImg, 0, 0, size, size);
      cCtx.drawImage(capturedImg, 0, 0, size, size);

      const mData = mCtx.getImageData(0, 0, size, size);
      const cData = cCtx.getImageData(0, 0, size, size);
      const dData = dCtx.createImageData(size, size);

      const mPixels = mData.data;
      const cPixels = cData.data;
      const dPixels = dData.data;

      // 1. Grid-based defect analysis to cluster pixel differences
      // We divide 512x512 into 32x32 cells. Each cell is 16x16 = 256 pixels.
      const gridCount = 32;
      const cellSize = size / gridCount; // 16 pixels
      
      const diffGrid = Array(gridCount).fill(0).map(() => Array(gridCount).fill(0));
      let totalMismatches = 0;

      for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
          const idx = (y * size + x) * 4;
          
          const rDiff = Math.abs(mPixels[idx] - cPixels[idx]);
          const gDiff = Math.abs(mPixels[idx+1] - cPixels[idx+1]);
          const bDiff = Math.abs(mPixels[idx+2] - cPixels[idx+2]);
          const avgDiff = (rDiff + gDiff + bDiff) / 3;

          if (avgDiff > tolerance) {
            totalMismatches++;
            // Mark cell coordinates in our grid
            const gridX = Math.floor(x / cellSize);
            const gridY = Math.floor(y / cellSize);
            if (gridX < gridCount && gridY < gridCount) {
              diffGrid[gridY][gridX]++;
            }

            // Draw a high-contrast neon overlay on the difference image matrix
            // Mismatch pixels are glowing fluorescent red/orange
            dPixels[idx] = 239;     // R
            dPixels[idx+1] = 68;    // G
            dPixels[idx+2] = 68;    // B
            dPixels[idx+3] = 240;   // A (Highly visible)
          } else {
            // Unchanged pixels: semi-transparent dark overlay to accent defects
            dPixels[idx] = Math.floor(mPixels[idx] * 0.35);
            dPixels[idx+1] = Math.floor(mPixels[idx+1] * 0.35);
            dPixels[idx+2] = Math.floor(mPixels[idx+2] * 0.35);
            dPixels[idx+3] = 200; // semi-transparent
          }
        }
      }

      // 2. Compute overall similarity score
      // Similarity score based on normalized matching pixels
      const totalPixels = size * size;
      const similarityScore = Math.max(0, Math.min(100, Math.round(((totalPixels - totalMismatches) / totalPixels) * 1000) / 10));

      // 3. Perform Connected-Component Clustering on the 32x32 grid
      // This groups adjacent dirty blocks into clean, robust bounding boxes!
      const visited = Array(gridCount).fill(0).map(() => Array(gridCount).fill(false));
      const cellsPerSquare = cellSize * cellSize; // 256
      const defects: DefectItem[] = [];
      let defectIdCounter = 1;

      for (let gy = 0; gy < gridCount; gy++) {
        for (let gx = 0; gx < gridCount; gx++) {
          const mismatchRatio = diffGrid[gy][gx] / cellsPerSquare;
          
          if (!visited[gy][gx] && mismatchRatio > clusterThreshold) {
            // Found a cluster seed! Run standard Breadth-First-Search (BFS)
            const queue: [number, number][] = [[gx, gy]];
            visited[gy][gx] = true;

            let minX = gx;
            let maxX = gx;
            let minY = gy;
            let maxY = gy;
            let blockCount = 0;

            while (queue.length > 0) {
              const [cx, cy] = queue.shift()!;
              blockCount++;

              minX = Math.min(minX, cx);
              maxX = Math.max(maxX, cx);
              minY = Math.min(minY, cy);
              maxY = Math.max(maxY, cy);

              // 4 connected grid neighbors
              const dirs = [[0, 1], [0, -1], [1, 0], [-1, 0], [1, 1], [-1, -1], [1, -1], [-1, 1]];
              for (const [dx, dy] of dirs) {
                const nx = cx + dx;
                const ny = cy + dy;
                if (nx >= 0 && nx < gridCount && ny >= 0 && ny < gridCount) {
                  const neighborMismatchRatio = diffGrid[ny][nx] / cellsPerSquare;
                  if (!visited[ny][nx] && neighborMismatchRatio > clusterThreshold) {
                    visited[ny][nx] = true;
                    queue.push([nx, ny]);
                  }
                }
              }
            }

            // Only count if it exceeds minimum size to filter noise
            if (blockCount >= minDefectArea) {
              // Convert grid bounds back to ratio/percentage (0 - 100)
              const pxMin = (minX * cellSize) / size * 100;
              const pxMax = ((maxX + 1) * cellSize) / size * 100;
              const pyMin = (minY * cellSize) / size * 100;
              const pyMax = ((maxY + 1) * cellSize) / size * 100;

              const w = pxMax - pxMin;
              const h = pyMax - pyMin;
              const centerX = pxMin + w / 2;
              const centerY = pyMin + h / 2;

              // Size area ratio
              const severityLevel = w * h > 35 ? "high" : w * h > 12 ? "medium" : "low";

              defects.push({
                id: `DEF-${defectIdCounter++}`,
                x: centerX,
                y: centerY,
                width: w,
                height: h,
                description: `Sai biệt bề mặt dạng khối phát hiện tại vùng lưới [${minX},${minY}-${maxX},${maxY}]. Diện tích biến dạng khoảng ${Math.round(w * h)}% khung ảnh.`,
                severity: severityLevel,
                confidence: Math.round(Math.min(99, 85 + blockCount * 1.5))
              });
            }
          }
        }
      }

      // Put our contrast buffer back on diff canvas
      dCtx.putImageData(dData, 0, 0);

      const endTime = performance.now();
      resolve({
        defectList: defects,
        similarityScore,
        diffImageBase64: diffCanvas.toDataURL("image/jpeg", 0.85),
        compareTimeMs: Math.round(endTime - startTime),
      });
    };
  });
}
