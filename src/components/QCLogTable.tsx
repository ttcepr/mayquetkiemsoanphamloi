import React from "react";
import { Trash2, AlertTriangle, CheckCircle, Clock, FileText } from "lucide-react";
import { SavedResult } from "../types";

interface QCLogTableProps {
  savedHistory: SavedResult[];
  onDelete: (id: string, e: React.MouseEvent) => void;
  onClearAll: () => void;
  onSelectResult?: (result: SavedResult) => void;
}

export default function QCLogTable({ savedHistory, onDelete, onClearAll, onSelectResult }: QCLogTableProps) {
  const handleExportPDF = () => {
    const printWindow = window.open('', '', 'width=900,height=700');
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
              ${savedHistory.map((item, index) => `
                <tr>
                  <td>${index + 1}</td>
                  <td class="sku">${item.skuCode}</td>
                  <td class="timestamp">${item.timestamp}</td>
                  <td><strong>${item.similarityScore}%</strong></td>
                  <td>${item.defectCount} vùng</td>
                  <td>
                    <span class="${item.status === 'PASSED' ? 'status-passed' : 'status-failed'}">
                      ${item.status === 'PASSED' ? 'ĐẠT CHUẨN' : 'CÓ LỖI'}
                    </span>
                  </td>
                  <td>
                    <div class="img-container">
                      <img src="${item.masterUrl}" alt="Master" />
                      <img src="${item.capturedUrl}" alt="Captured" />
                    </div>
                  </td>
                </tr>
              `).join('')}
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
    <div id="qc-log-table-panel" className="bg-[#0e1625] border border-gray-800 rounded-xl p-4 flex flex-col gap-3.5 shadow-2xl">
      <div className="flex items-center justify-between pb-2 border-b border-gray-800">
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 text-red-400" />
          <h3 className="text-xs font-bold tracking-wider text-gray-300 uppercase">
            Nhật ký kiểm soát ({savedHistory.length})
          </h3>
        </div>
        <div className="flex items-center gap-2">
          {savedHistory.length > 0 && (
            <>
              <button
                onClick={handleExportPDF}
                className="flex items-center gap-1 text-[10px] bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 font-bold border border-blue-500/25 px-2 py-1 rounded transition-all"
                title="Xuất báo cáo PDF"
              >
                <FileText className="w-3 h-3" /> PDF
              </button>
              <button
                onClick={onClearAll}
                className="text-[10px] bg-red-500/10 hover:bg-red-500/20 text-red-400 font-bold border border-red-500/25 px-2 py-1 rounded transition-all"
              >
                Xóa hết
              </button>
            </>
          )}
        </div>
      </div>

      {savedHistory.length === 0 ? (
        <div className="p-6 text-center text-gray-500 border border-gray-850 bg-gray-950/25 rounded-lg text-[11px] leading-relaxed italic">
          Chưa có nhật ký lưu kết quả nào. Hãy nhập mã, chụp ảnh đối sáng từ camera IMOU rồi bấm lưu để ghi nhận lịch sử kiểm hàng.
        </div>
      ) : (
        <div className="overflow-y-auto max-h-[220px] space-y-2 pr-1 scrollbar-thin scrollbar-thumb-gray-800">
          {savedHistory.map((item) => (
            <div
              key={item.id}
              onClick={() => onSelectResult && onSelectResult(item)}
              className="group p-2.5 rounded-lg border border-gray-850/60 hover:border-gray-750 bg-[#121a29]/50 hover:bg-[#121a29]/90 text-left transition-all cursor-pointer relative"
            >
              <div className="flex justify-between items-start gap-2 mb-1">
                <div className="flex flex-col">
                  <span className="text-[11.5px] font-bold text-gray-200 font-mono tracking-wide uppercase">
                    SKU: {item.skuCode}
                  </span>
                  <span className="text-[9px] text-gray-500 font-mono mt-0.5">
                    {item.timestamp}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <span className={`text-[9px] px-1.5 py-0.2 rounded font-bold uppercase ${
                    item.status === "PASSED"
                      ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                      : "bg-red-500/10 text-red-400 border border-red-500/20 animate-pulse"
                  }`}>
                    {item.status === "PASSED" ? "ĐẠT CHUẨN" : "CÓ LỖI"}
                  </span>
                  <button
                    onClick={(e) => onDelete(item.id, e)}
                    className="p-1 text-gray-500 hover:text-red-400 rounded-md hover:bg-red-500/10 transition-all opacity-0 group-hover:opacity-100"
                    title="Xóa bản ghi này"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="mt-2 flex items-center justify-between text-[11px] text-gray-400">
                <span className="font-mono">
                  Lệch: {item.defectCount} điểm ({item.similarityScore}% khớp)
                </span>
                
                <div className="flex gap-1.5 items-center">
                  <div className="w-6 h-6 rounded overflow-hidden border border-gray-850 bg-black">
                    <img src={item.masterUrl} className="w-full h-full object-cover" alt="Mẫu" />
                  </div>
                  <div className="w-6 h-6 rounded overflow-hidden border border-gray-850 bg-black">
                    <img src={item.capturedUrl} className="w-full h-full object-cover" alt="Chụp" />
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
