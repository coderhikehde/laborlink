import { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';

export default function WorkerQRCode({ workerId, size = 200 }) {
  const canvasRef = useRef(null);
  const [dataUrl, setDataUrl] = useState('');

  useEffect(() => {
    if (!workerId || !canvasRef.current) return;
    const url = `https://laborlink.app/public/${workerId}`;
    QRCode.toCanvas(canvasRef.current, url, {
      width: size,
      margin: 2,
      color: { dark: '#1d4ed8', light: '#ffffff' },
    });
    QRCode.toDataURL(url, { width: size, margin: 2 }, (err, url) => {
      if (!err) setDataUrl(url);
    });
  }, [workerId, size]);

  function handleDownload() {
    if (!dataUrl) return;
    const link = document.createElement('a');
    link.download = `${workerId}-qr.png`;
    link.href = dataUrl;
    link.click();
  }

  return (
    <div className="flex flex-col items-center">
      <canvas ref={canvasRef} />
      <button
        onClick={handleDownload}
        className="mt-2 text-sm text-blue-600 underline hover:text-blue-800"
      >
        Download QR
      </button>
    </div>
  );
}
