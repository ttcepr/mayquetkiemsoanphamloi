import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

// Set body parser limits for base64 images
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));

// File System Configuration
const getBaseDir = () => {
  // Use D:/DuLieuKiemChuan if on Windows, fallback to local folder for Linux/preview
  return process.platform === "win32" ? "D:/DuLieuKiemChuan" : path.join(process.cwd(), "DuLieuKiemChuan");
};

const ensureDirectoryExistence = (dirPath: string) => {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
};

const BASE_DIR = getBaseDir();
ensureDirectoryExistence(BASE_DIR);

// API To Save Preset to Disk
app.post("/api/presets/save", (req, res) => {
  try {
    const { preset } = req.body;
    if (!preset || !preset.productCode) {
      return res.status(400).json({ error: "Missing preset data or product code" });
    }

    const code = preset.productCode.trim().toUpperCase();
    const folderPath = path.join(BASE_DIR, code);
    
    ensureDirectoryExistence(folderPath);

    // Save master image if it exists as base64
    if (preset.masterUrl && preset.masterUrl.startsWith("data:image")) {
      const base64Data = preset.masterUrl.split(";base64,").pop();
      const imagePath = path.join(folderPath, "master.jpg");
      fs.writeFileSync(imagePath, base64Data, { encoding: "base64" });
      preset.masterUrl = `local_disk:${code}/master.jpg`; // Mark as local file
    }

    // Save captured image if it exists
    if (preset.capturedUrl && preset.capturedUrl.startsWith("data:image")) {
      const base64Data = preset.capturedUrl.split(";base64,").pop();
      const imagePath = path.join(folderPath, "captured.jpg");
      fs.writeFileSync(imagePath, base64Data, { encoding: "base64" });
      preset.capturedUrl = `local_disk:${code}/captured.jpg`; // Mark as local file
    }

    // Save JSON data
    const infoPath = path.join(folderPath, "info.json");
    fs.writeFileSync(infoPath, JSON.stringify(preset, null, 2), "utf-8");

    res.json({ success: true, message: `Đã lưu thành công vào ${folderPath}`, preset });
  } catch (error: any) {
    console.error("Lỗi khi lưu preset:", error);
    res.status(500).json({ error: "Không thể lưu dữ liệu", details: error.message });
  }
});

// API To Load Presets from Disk
app.get("/api/presets", (req, res) => {
  try {
    if (!fs.existsSync(BASE_DIR)) {
      return res.json({ presets: [] });
    }

    const presets: any[] = [];
    const folders = fs.readdirSync(BASE_DIR);

    for (const folder of folders) {
      const folderPath = path.join(BASE_DIR, folder);
      if (fs.statSync(folderPath).isDirectory()) {
        const infoPath = path.join(folderPath, "info.json");
        if (fs.existsSync(infoPath)) {
          const presetData = JSON.parse(fs.readFileSync(infoPath, "utf-8"));
          
          // Helper to reload base64 so frontend can display without extra endpoints
          const loadLocalImage = (fileName: string) => {
            const imgPath = path.join(folderPath, fileName);
            if (fs.existsSync(imgPath)) {
              const base64 = fs.readFileSync(imgPath, { encoding: "base64" });
              return `data:image/jpeg;base64,${base64}`;
            }
            return "";
          };

          if (presetData.masterUrl && presetData.masterUrl.startsWith("local_disk:")) {
            presetData.masterUrl = loadLocalImage("master.jpg");
          }
          if (presetData.capturedUrl && presetData.capturedUrl.startsWith("local_disk:")) {
            presetData.capturedUrl = loadLocalImage("captured.jpg");
          }
          
          presets.push(presetData);
        }
      }
    }

    // Sort by newest based on folder creation or keep as is
    res.json({ presets });
  } catch (error: any) {
    console.error("Lỗi khi tải presets:", error);
    res.status(500).json({ error: "Không thể đọc dữ liệu", details: error.message });
  }
});

// Helper to initialize Gemini Client lazily
let aiInstance: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    console.warn("GEMINI_API_KEY is not configured or uses placeholder. Running in simulated fallback mode.");
    return null;
  }
  
  if (!aiInstance) {
    aiInstance = new GoogleGenAI({
      apiKey: apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return aiInstance;
}

// REST API for Image Comparison
app.post("/api/compare", async (req, res) => {
  try {
    const { masterImage, capturedImage, promptContext } = req.body;

    if (!masterImage || !capturedImage) {
      return res.status(400).json({ error: "Thiếu hình ảnh gốc hoặc ảnh chụp từ camera." });
    }

    const ai = getGeminiClient();

    // Utility to parse dataURL to { mimeType, data }
    const parseBase64Image = (dataUrl: string) => {
      const matches = dataUrl.match(/^data:([a-zA-Z0-9]+\/[a-zA-Z0-9-.+]+);base64,(.+)$/);
      if (!matches || matches.length !== 3) {
        throw new Error("Định dạng ảnh base64 không hợp lệ.");
      }
      return {
        mimeType: matches[1],
        data: matches[2],
      };
    };

    if (!ai) {
      // Fallback: Simulate smart AI inspection if no API key is specified!
      // This allows the application to work perfectly even before the user sets up secrets.
      console.log("Simulating AI inspection because Gemini API key is missing...");
      
      // Let's create a dynamic, interesting simulation that checks details
      const demoErrors = [
        {
          x: 42.5,
          y: 35.2,
          width: 8.0,
          height: 12.0,
          description: "Mẫu linh kiện bị thiếu tụ điện lọc nguồn tại vị trí C18 (Khu vực trung tâm).",
          severity: "high"
        },
        {
          x: 75.1,
          y: 62.8,
          width: 10.5,
          height: 9.0,
          description: "Có mối hàn bị nguội (cold solder joint) hoặc gãy nứt tại đầu nối cổng ra R4.",
          severity: "medium"
        }
      ];

      setTimeout(() => {
        return res.json({
          hasError: true,
          errors: demoErrors,
          summary: "Hệ thống AI (CHẾ ĐỘ MÔ PHỎNG - Chưa cấu hình API key) phát hiện 2 điểm bất thường so với ảnh mẫu PCB của bạn. Vui lòng thêm API Key trong Settings để thực hiện phân tích thực tế.",
          isSimulated: true
        });
      }, 1500);
      return;
    }

    const masterParsed = parseBase64Image(masterImage);
    const capturedParsed = parseBase64Image(capturedImage);

    const masterPart = {
      inlineData: {
        mimeType: masterParsed.mimeType,
        data: masterParsed.data,
      },
    };

    const capturedPart = {
      inlineData: {
        mimeType: capturedParsed.mimeType,
        data: capturedParsed.data,
      },
    };

    const textPart = {
      text: `Bạn là một kỹ sư kiểm định chất lượng sản phẩm (QA/QC Engineer) chuyên nghiệp sử dụng thị giác máy tính AI.
Hãy so sánh hai tấm ảnh được gửi kèm:
1. Ảnh thứ nhất: Ảnh gốc (hình ảnh chuẩn mẫu / Golden Sample).
2. Ảnh thứ hai: Ảnh mới được chụp qua camera quét.

Yêu cầu phân tích:
- Xác định xem ảnh chụp mới có những điểm bất thường, sai lỗi kỹ thuật hoặc sự xê dịch, hỏng hóc hay thiếu sót linh kiện nào so với ảnh gốc không.
- Chỉ ra tọa độ (x, y) đại diện cho TÂM điểm lỗi đó dưới dạng tỷ lệ phần trăm (từ 0 đến 100) của ảnh gốc. Trục X chạy từ trái sang phải, trục Y chạy từ trên xuống dưới.
- Ước lượng chiều rộng (width) và chiều cao (height) của ô bao quanh vùng lỗi (bounding box) theo tỷ lệ phần trăm (1% đến 100%).
- Viết mô tả chi tiết bằng tiếng Việt trong trường 'description'.
- Đánh giá mức độ nghiêm trọng (low, medium, high) trong trường 'severity'.
- Bối cảnh bổ sung hoặc loại sản phẩm được quét nếu có: ${promptContext || "Mạch điện tử hoặc chi tiết linh kiện"}.`,
    };

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: [
        {
          role: "user",
          parts: [
            { text: "Dưới đây là hình ảnh mẫu gốc:" },
            masterPart,
            { text: "Dưới đây là hình ảnh chụp camera mới cần so sánh:" },
            capturedPart,
            textPart,
          ],
        },
      ],
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            hasError: {
              type: Type.BOOLEAN,
              description: "True if there is any defect or visual discrepancy between the two images."
            },
            errors: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  x: { type: Type.NUMBER, description: "X coordinate of the center of the defect, as a percentage from 0 to 100." },
                  y: { type: Type.NUMBER, description: "Y coordinate of the center of the defect, as a percentage from 0 to 100." },
                  width: { type: Type.NUMBER, description: "Width of the error bounding box, as a percentage of overall width from 1 to 100." },
                  height: { type: Type.NUMBER, description: "Height of the error bounding box, as a percentage of overall height from 1 to 100." },
                  description: { type: Type.STRING, description: "Detail of the defect in Vietnamese." },
                  severity: { type: Type.STRING, description: "Severity of the defect: low, medium, or high." }
                },
                required: ["x", "y", "width", "height", "description", "severity"]
              },
              description: "List of detected discrepancies/errors."
            },
            summary: {
              type: Type.STRING,
              description: "An overall quality audit score summary in Vietnamese."
            }
          },
          required: ["hasError", "errors", "summary"]
        },
      },
    });

    const resultText = response.text || "{}";
    const resultJson = JSON.parse(resultText);

    res.json({
      ...resultJson,
      isSimulated: false
    });

  } catch (error: any) {
    console.error("Lỗi trong quá trình so sánh AI:", error);
    res.status(500).json({
      error: "Không thể hoàn thành phân tích AI của hai ảnh.",
      details: error.message || error
    });
  }
});

// Setup Vite Dev Server / Static Hosting
async function start() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
    console.log("Vite dev server middleware mounted.");
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server fully listening on http://0.0.0.0:${PORT}`);
  });
}

start().catch((err) => {
  console.error("Failed to start fullstack server:", err);
});
