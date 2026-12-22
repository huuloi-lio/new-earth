/**
 * Bảng xem các kết thúc đã mở khóa (cho phép xem lại cutscene bất kỳ kết thúc nào đã đạt được)
 */

import { Award, Lock, Play, X } from 'lucide-react';
import { ENDING_META, ENDING_ORDER } from './EndingCutscene';
import type { EndingType } from '../game/types';

interface UnlockedEndingsModalProps {
  unlocked: EndingType[];
  onWatchEnding: (type: EndingType) => void;
  onClose: () => void;
}

export function UnlockedEndingsModal({
  unlocked,
  onWatchEnding,
  onClose,
}: UnlockedEndingsModalProps) {
  return (
    <div className="fixed inset-0 z-50 bg-black/84 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="max-w-2xl w-full max-h-[86vh] flex flex-col bg-[#0c121c] border border-slate-700 rounded-2xl overflow-hidden shadow-2xl text-left">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <Award className="w-5 h-5 text-amber-400" />
            <div>
              <h3 className="font-display text-2xl font-bold text-slate-100">
                Các kết thúc đã mở khóa ({unlocked.length}/{ENDING_ORDER.length})
              </h3>
              <p className="text-xs text-slate-400">
                Bấm vào kết thúc đã mở để xem lại cảnh kết điện ảnh đầy đủ.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-3">
          {ENDING_ORDER.map((id) => {
            const meta = ENDING_META[id];
            const isUnlocked = unlocked.includes(id);
            return (
              <div
                key={id}
                className={`p-4 rounded-xl border transition-colors ${
                  isUnlocked
                    ? 'bg-slate-900/90 border-slate-600/80'
                    : 'bg-slate-950/70 border-slate-800/80 opacity-75'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className={`text-[11px] font-mono-data tracking-wider ${isUnlocked ? meta.accent : 'text-slate-500'}`}>
                      {meta.code}
                    </div>
                    <h4 className={`font-display text-xl font-bold mt-0.5 ${isUnlocked ? 'text-slate-100' : 'text-slate-400'}`}>
                      {isUnlocked ? meta.title : 'Chưa mở khóa'}
                    </h4>
                  </div>

                  {isUnlocked ? (
                    <button
                      onClick={() => onWatchEnding(id)}
                      className="shrink-0 px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5 fill-slate-950" />
                      <span>Xem lại</span>
                    </button>
                  ) : (
                    <span className="shrink-0 px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-500 text-xs flex items-center gap-1">
                      <Lock className="w-3.5 h-3.5" />
                      <span>Khóa</span>
                    </span>
                  )}
                </div>

                <p className="mt-2 text-xs text-slate-300 leading-relaxed">
                  {isUnlocked
                    ? meta.summaryDesc
                    : id === 'HIDDEN'
                      ? 'Điều kiện: Hoàn thành chuỗi nhiệm vụ ẩn rải ngoài tuyến đường chính...'
                      : `Điều kiện: ${meta.condition}`}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
