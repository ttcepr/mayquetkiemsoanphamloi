import React from "react";
import {
  Trash2,
  AlertTriangle,
  CheckCircle,
  Clock,
  FileText,
} from "lucide-react";
import { SavedResult } from "../types";

interface QCLogTableProps {
  savedHistory: SavedResult[];
  onDelete: (id: string, e: React.MouseEvent) => void;
  onClearAll: () => void;
  onSelectResult?: (result: SavedResult) => void;
}

export default function QCLogTable({
  savedHistory,
  onDelete,
  onClearAll,
  onSelectResult,
}: QCLogTableProps) {
  const handleExportPDF = () => {
    const printWindow = window.open("", "", "width=900,height=700");
    if (!printWindow) {
      alert("Vui lòng cho phép popup để xuất PDF.");
      return;
    }

    const htmlContent = `
      <html>
        <head>
          <title>Báo Cáo Nhật Ký Kiểm Soát Lỗi (QC Report)</title>
          <style>
            body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; padding: 30px; color: #111; }
            h1 { text-align: center; color: #b91c1c; font-size: 24px; text-transform: uppercase; margin-bottom: 5px; }
            p.subtitle { text-align: center; font-size: 14px; color: #555; margin-bottom: 30px; }
            table { width: 100%; border-collapse: collapse; margin-top: 10px; }
            th, td { border: 1px solid #ddd; padding: 12px; text-align: center; font-size: 13px; vertical-align: middle; }
            th { background-color: #f8f9fa; color: #333; font-weight: bold; text-transform: uppercase; font-size: 12px; }
            .status-passed { color: #166534; font-weight: bold; background-color: #dcfce7; padding: 4px 8px; border-radius: 4px; display: inline-block; }
            .status-failed { color: #991b1b; font-weight: bold; background-color: #fee2e2; padding: 4px 8px; border-radius: 4px; display: inline-block; }
            .img-container { display: flex; gap: 10px; justify-content: center; }
            img { width: 80px; height: 80px; object-fit: contain; border: 1px solid #eee; border-radius: 4px; background: #fff; }
            .timestamp { font-family: monospace; font-size: 12px; color: #666; }
            .sku { font-weight: bold; font-family: monospace; font-size: 14px; }
          </style>
        </head>
        <body>
          <h1>BÁO CÁO NHẬT KÝ KIỂM SOÁT LỖI BAO BÌ</h1>
          <p class="subtitle">Thời gian xuất báo cáo: ${new Date().toLocaleString("vi-VN")}</p>
          <table>
            <thead>
              <tr>
                <th>STT</th>
                <th>Mã Sản Phẩm (SKU)</th>
                <th>Thời gian quét</th>
                <th>Tương đồng</th>
                <th>Số lỗi</th>
                <th>Kết luận</th>
                <th>Hình ảnh (Mẫu chuẩn / Chụp thực tế)</th>
              </tr>
            </thead>
            <tbody>
              ${savedHistory
                .map(
                  (item, index) => `
                <tr>
                  <td>${index + 1}</td>
                  <td class="sku">${item.skuCode}</td>
                  <td class="timestamp">${item.timestamp}</td>
                  <td><strong>${item.similarityScore}%</strong></td>
                  <td>${item.defectCount} vùng</td>
                  <td>
                    <span class="${item.status === "PASSED" ? "status-passed" : "status-failed"}">
                      ${item.status === "PASSED" ? "ĐẠT CHUẨN" : "CÓ LỖI"}
                    </span>
                  </td>
                  <td>
                    <div class="img-container">
                      <img src="${item.masterUrl}" alt="Master" />
                      <img src="${item.capturedUrl}" alt="Captured" />
                    </div>
                  </td>
                </tr>
              `,
                )
                .join("")}
            </tbody>
          </table>
          <script>
            window.onload = function() { 
              setTimeout(() => {
                window.print();
                window.close();
              }, 500);
            }
          </script>
        </body>
      </html>
    `;

    printWindow.document.write(htmlContent);
    printWindow.document.close();
  };

  return (
    <div
      id="qc-log-table-panel"
      className="bg-white border-2 border-slate-200 rounded-xl p-4 flex flex-col gap-3.5 shadow-sm h-full w-full relative"
    >
      <div className="flex items-center justify-between pb-2 border-b border-slate-200 shrink-0">
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 text-slate-500" />
          <h3 className="text-[12px] font-extrabold tracking-wider text-slate-700 uppercase">
            Nhật ký kiểm soát ({savedHistory.length})
          </h3>
        </div>
        <div className="flex items-center gap-2">
          {savedHistory.length > 0 && (
            <>
              <button
                onClick={handleExportPDF}
                className="flex items-center gap-1 text-[11px] bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold border border-blue-200 px-2.5 py-1.5 rounded-lg transition-all shadow-sm"
                title="Xuất báo cáo PDF"
              >
                <FileText className="w-3.5 h-3.5" /> Xuất Báo Cáo
              </button>
              <button
                onClick={onClearAll}
                className="text-[11px] bg-red-50 hover:bg-red-100 text-red-600 font-bold border border-red-200 px-2.5 py-1.5 rounded-lg transition-all shadow-sm"
              >
                Xóa hết
              </button>
            </>
          )}
        </div>
      </div>

      {savedHistory.length === 0 ? (
        <div className="p-6 text-center text-slate-500 border border-slate-200 bg-slate-50 rounded-xl text-[11px] leading-relaxed italic">
          Chưa có nhật ký lưu kết quả nào. Hãy nhập mã, chụp ảnh đối chiếu rồi
          bấm lưu để ghi nhận lịch sử kiểm hàng.
        </div>
      ) : (
        <div className="overflow-y-auto min-h-0 flex-1 space-y-2 pr-1 scrollbar-thin scrollbar-thumb-slate-300">
          {savedHistory.map((item) => (
            <div
              key={item.id}
              onClick={() => onSelectResult && onSelectResult(item)}
              className="group p-3 rounded-xl border border-slate-200 hover:border-slate-300 bg-white hover:bg-slate-50 text-left transition-all cursor-pointer relative shadow-sm"
            >
              <div className="flex justify-between items-start gap-2 mb-1">
                <div className="flex flex-col">
                  <span className="text-[11.5px] font-bold text-slate-800 font-mono tracking-wide uppercase">
                    SKU: {item.skuCode}
                  </span>
                  <span className="text-[9.5px] text-slate-500 font-mono mt-0.5">
                    {item.timestamp}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded-md font-bold uppercase ${
                      item.status === "PASSED"
                        ? "bg-emerald-100 text-emerald-700 border border-emerald-200"
                        : "bg-red-100 text-red-700 border border-red-200 animate-pulse"
                    }`}
                  >
                    {item.status === "PASSED" ? "ĐẠT CHUẨN" : "CÓ LỖI"}
                  </span>
                  <button
                    onClick={(e) => onDelete(item.id, e)}
                    className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg hover:bg-red-50 transition-all opacity-0 group-hover:opacity-100"
                    title="Xóa bản ghi này"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="mt-3 flex items-center justify-between text-[11px] text-slate-600">
                <span className="font-mono font-medium">
                  Lệch: {item.defectCount} điểm ({item.similarityScore}% khớp)
                </span>

                <div className="flex gap-1.5 items-center">
                  <div className="w-7 h-7 rounded border border-slate-200 bg-slate-100 shadow-inner flex items-center justify-center p-0.5">
                    <img
                      src={item.masterUrl}
                      className="w-full h-full object-contain mix-blend-multiply"
                      alt="Mẫu"
                    />
                  </div>
                  <div className="w-7 h-7 rounded border border-slate-200 bg-slate-100 shadow-inner flex items-center justify-center p-0.5">
                    <img
                      src={item.capturedUrl}
                      className="w-full h-full object-contain mix-blend-multiply"
                      alt="Chụp"
                    />
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
