/**
 * Hộp thoại ghép đôi Tay cầm Điện thoại trên Máy tính (PC)
 * - Hiển thị mã QR quét bằng camera điện thoại (dùng qrcode.react nội bộ, không phụ thuộc API ngoài)
 * - Hiển thị mã 4 số + nút sao chép link + trạng thái kết nối trực tiếp
 */

import { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Check, Copy, RefreshCw, Smartphone, Unplug, Wifi, WifiOff, X } from 'lucide-react';
import { buildControllerUrl, type HostConnectionStatus } from '../game/remoteController';

interface RemotePairingModalProps {
  status: HostConnectionStatus;
  roomCode: string;
  error?: string | null;
  onRefreshCode: () => void;
  onDisconnectPhone: () => void;
  onOpenPhoneController: () => void;
  onClose: () => void;
}

export function RemotePairingModal({
  status,
  roomCode,
  error,
  onRefreshCode,
  onDisconnectPhone,
  onOpenPhoneController,
  onClose,
}: RemotePairingModalProps) {
  const [copied, setCopied] = useState(false);
  const controllerUrl = roomCode ? buildControllerUrl(roomCode) : '';

  const handleCopy = async () => {
    if (!controllerUrl) return;
    try {
      await navigator.clipboard.writeText(controllerUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback nếu trình duyệt chặn clipboard
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/82 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="max-w-lg w-full max-h-[90vh] overflow-y-auto bg-[#0c121c] border border-slate-700 rounded-2xl p-6 text-left shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-xs font-mono-data text-amber-400 tracking-wider">
              <Smartphone className="w-4 h-4" />
              <span>KẾT NỐI TAY CẦM KHÔNG DÂY</span>
            </div>
            <h2 className="mt-1 font-display text-3xl font-bold text-slate-100">
              Điều khiển bằng Điện thoại
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Trạng thái kết nối trực tiếp */}
        <div
          className={`mt-4 px-4 py-2.5 rounded-xl border flex items-center justify-between gap-3 text-sm font-medium ${
            status === 'connected'
              ? 'bg-emerald-950/60 border-emerald-500/60 text-emerald-200'
              : status === 'error'
                ? 'bg-red-950/60 border-red-500/60 text-red-200'
                : 'bg-slate-900/80 border-slate-700 text-slate-200'
          }`}
        >
          <div className="flex items-center gap-2">
            {status === 'connected' ? (
              <Wifi className="w-4 h-4 text-emerald-400" />
            ) : status === 'error' ? (
              <WifiOff className="w-4 h-4 text-red-400" />
            ) : (
              <span className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-pulse" />
            )}
            <span>
              {status === 'connected'
                ? 'Đã kết nối điện thoại! Có thể chơi ngay.'
                : status === 'starting'
                  ? 'Đang mở phòng ghép đôi...'
                  : status === 'waiting'
                    ? 'Đang chờ điện thoại kết nối...'
                    : status === 'error'
                      ? error || 'Lỗi kết nối'
                      : 'Sẵn sàng mở kết nối'}
            </span>
          </div>

          {status === 'connected' && (
            <button
              type="button"
              onClick={onDisconnectPhone}
              className="px-2.5 py-1 rounded-lg bg-red-900/70 hover:bg-red-800 text-xs text-red-100 flex items-center gap-1 cursor-pointer"
            >
              <Unplug className="w-3.5 h-3.5" />
              <span>Ngắt</span>
            </button>
          )}
        </div>

        {/* QR Code & Mã 4 số */}
        <div className="mt-5 flex flex-col sm:flex-row items-center gap-5 bg-slate-900/65 border border-slate-800 rounded-2xl p-5">
          <div className="bg-white p-3 rounded-xl shadow-lg shrink-0">
            {controllerUrl ? (
              <QRCodeSVG value={controllerUrl} size={156} level="M" includeMargin={false} />
            ) : (
              <div className="w-[156px] h-[156px] flex items-center justify-center text-xs text-slate-500">
                Đang tạo QR...
              </div>
            )}
          </div>

          <div className="flex-1 w-full text-center sm:text-left">
            <div className="text-xs text-slate-400">Mã kết nối 4 số</div>
            <div className="mt-1 font-mono-data text-5xl font-bold tracking-[0.22em] text-amber-400">
              {roomCode || '----'}
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-center sm:justify-start gap-2">
              <button
                type="button"
                onClick={handleCopy}
                className="px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs flex items-center gap-1.5 cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Đã sao chép!' : 'Sao chép link ĐT'}</span>
              </button>

              <button
                type="button"
                onClick={onRefreshCode}
                className="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600/70 text-slate-200 font-semibold text-xs flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Đổi mã</span>
              </button>
            </div>
          </div>
        </div>

        {/* Nút riêng để thiết bị điện thoại bấm vào kết nối làm tay cầm */}
        <div className="mt-4 pt-4 border-t border-slate-800">
          <button
            type="button"
            onClick={onOpenPhoneController}
            className="w-full py-3 px-4 rounded-xl bg-sky-600 hover:bg-sky-500 border border-sky-300/60 text-white font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer transition-colors"
          >
            <Smartphone className="w-4 h-4" />
            <span>Kết nối làm Tay cầm trên điện thoại này</span>
          </button>
        </div>

        {/* Hướng dẫn ngắn gọn */}
        <div className="mt-4 space-y-2 text-xs text-slate-300 leading-relaxed">
          <p>
            <span className="text-amber-400 font-semibold">Cách 1:</span> Dùng camera điện thoại quét mã QR phía trên để mở thẳng tay cầm riêng.
          </p>
          <p>
            <span className="text-amber-400 font-semibold">Cách 2:</span> Mở web game trên điện thoại → vào mục <span className="text-white font-semibold">Tay cầm ĐT</span> → bấm nút xanh phía trên và nhập mã <span className="font-mono-data text-amber-300">{roomCode || '----'}</span>.
          </p>
          <p className="text-[11px] text-slate-400 pt-1">
            Lưu ý: Nếu dùng bản AI Studio dev, hãy mở bằng link Share công khai hoặc bản Vercel để điện thoại truy cập không cần đăng nhập.
          </p>
        </div>
      </div>
    </div>
  );
}
