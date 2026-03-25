"use client";

import { useEffect, useRef, useState } from "react";

interface QRCodeDisplayProps {
  url: string;
  title?: string;
}

export function QRCodeDisplay({ url, title }: QRCodeDisplayProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    async function generateQR() {
      try {
        const QRCode = (await import("qrcode")).default;
        if (canvasRef.current) {
          await QRCode.toCanvas(canvasRef.current, url, {
            width: 200,
            margin: 2,
            color: { dark: "#1e293b", light: "#ffffff" },
          });
        }
      } catch {
        setError(true);
      }
    }
    generateQR();
  }, [url]);

  function handleDownload() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement("a");
    link.download = `QR_${title || "survey"}.png`;
    link.href = canvas.toDataURL();
    link.click();
  }

  if (error) return <div className="text-sm text-red-500">QR코드 생성 실패</div>;

  return (
    <div className="flex flex-col items-center gap-3 p-4 bg-white rounded-lg border border-gray-200 w-fit">
      <canvas ref={canvasRef} />
      {title && <p className="text-xs text-gray-500 text-center max-w-[200px] truncate">{title}</p>}
      <button
        onClick={handleDownload}
        className="text-xs text-blue-600 hover:text-blue-700 underline"
      >
        QR 이미지 다운로드
      </button>
    </div>
  );
}
