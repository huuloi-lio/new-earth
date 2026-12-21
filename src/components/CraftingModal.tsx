/**
 * Bàn Chế Tạo 3x3 kiểu Minecraft cho "NEW EARTH: TÍN HIỆU CUỐI CÙNG"
 * - Người chơi có thể bấm đặt nguyên liệu thủ công vào 9 ô lưới HOẶC chọn công thức để xếp nhanh
 * - Chi phí nguyên liệu tự động tăng theo chế độ khó đã chọn
 */

import { useEffect, useRef, useState } from 'react';
import { Hammer, Trash2, X, ArrowRight, Check } from 'lucide-react';
import {
  CRAFT_RECIPES,
  MATERIALS,
  MATERIAL_LIST,
  getDifficultyConfig,
  getRecipeCosts,
  matchRecipeGrid,
  type CraftRecipe,
} from '../game/crafting';
import type { DifficultyId, MaterialId } from '../game/types';

interface CraftingModalProps {
  difficulty: DifficultyId;
  inventory: Record<MaterialId, number>;
  hasDrill: boolean;
  requiredCraftId?: string | null;
  craftConfirmTick?: number;
  onCraft: (recipe: CraftRecipe) => boolean;
  onClose: () => void;
}

export function CraftingModal({
  difficulty,
  inventory,
  hasDrill,
  requiredCraftId,
  craftConfirmTick = 0,
  onCraft,
  onClose,
}: CraftingModalProps) {
  const diff = getDifficultyConfig(difficulty);
  const [selectedMat, setSelectedMat] = useState<MaterialId>('scrap');
  const [grid, setGrid] = useState<(MaterialId | null)[]>(Array(9).fill(null));
  const [activeRecipe, setActiveRecipe] = useState<CraftRecipe | null>(null);
  const [justCraftedName, setJustCraftedName] = useState<string | null>(null);
  const lastConfirmRef = useRef(craftConfirmTick);

  useEffect(() => {
    if (!requiredCraftId) return;
    const req = CRAFT_RECIPES.find((r) => r.id === requiredCraftId);
    if (req) {
      setActiveRecipe(req);
      setGrid([...req.pattern]);
    }
  }, [requiredCraftId]);

  const matchedRecipe = matchRecipeGrid(grid);
  const displayRecipe = matchedRecipe || activeRecipe;

  const canAfford = (r: CraftRecipe): boolean => {
    const costs = getRecipeCosts(r, diff.resourceCostMult);
    return MATERIAL_LIST.every((m) => inventory[m] >= costs[m]);
  };

  const handleCellClick = (idx: number) => {
    setActiveRecipe(null);
    setGrid((prev) => {
      const next = [...prev];
      next[idx] = next[idx] === selectedMat ? null : selectedMat;
      return next;
    });
  };

  const loadRecipePattern = (r: CraftRecipe) => {
    setActiveRecipe(r);
    setGrid([...r.pattern]);
  };

  const handleCraftClick = () => {
    const target = matchedRecipe || activeRecipe;
    if (!target) return;
    if (onCraft(target)) {
      setJustCraftedName(target.name);
      if (target.id === 'mining_drill' || target.id === requiredCraftId) {
        setGrid(Array(9).fill(null));
        setActiveRecipe(null);
      }
    }
  };

  useEffect(() => {
    if (craftConfirmTick !== lastConfirmRef.current) {
      lastConfirmRef.current = craftConfirmTick;
      handleCraftClick();
    }
  });

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="max-w-4xl w-full max-h-[90vh] flex flex-col bg-[#0c121c] border border-amber-500/45 rounded-2xl overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <Hammer className="w-6 h-6 text-amber-400" />
            <div>
              <h3 className="font-display text-2xl font-bold text-slate-100">Bàn Chế Tạo 3×3</h3>
              <p className="text-xs text-slate-400">
                Chế độ {diff.name} · Hệ số nguyên liệu ×{diff.resourceCostMult}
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

        <div className="flex-1 overflow-y-auto p-5 grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Cột trái: Danh sách công thức */}
          <div className="lg:col-span-5 space-y-2">
            <div className="text-xs font-semibold text-slate-400 tracking-wider mb-2">
              SÁCH CÔNG THỨC (BẤM ĐỂ XẾP NHANH)
            </div>
            {CRAFT_RECIPES.map((r) => {
              const affordable = canAfford(r);
              const ownedDrill = r.id === 'mining_drill' && hasDrill;
              const isRequired = r.id === requiredCraftId;
              const costs = getRecipeCosts(r, diff.resourceCostMult);
              return (
                <button
                  key={r.id}
                  onClick={() => loadRecipePattern(r)}
                  className={`w-full text-left p-3 rounded-xl border transition-colors cursor-pointer ${
                    activeRecipe?.id === r.id || matchedRecipe?.id === r.id
                      ? 'bg-slate-800/95 border-amber-400'
                      : isRequired
                        ? 'bg-amber-950/35 border-amber-500/70'
                        : 'bg-slate-900/75 border-slate-800 hover:border-slate-600'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-3.5 h-3.5 rounded-sm shrink-0"
                        style={{ backgroundColor: r.iconColor }}
                      />
                      <span className="text-sm font-semibold text-slate-100 truncate">{r.name}</span>
                      {isRequired && (
                        <span className="shrink-0 text-[10px] font-bold text-amber-300 border border-amber-400/60 rounded px-1.5 py-0.5">
                          Cần để tiếp tục
                        </span>
                      )}
                    </div>
                    {ownedDrill ? (
                      <span className="text-[11px] text-emerald-400 flex items-center gap-1">
                        <Check className="w-3 h-3" /> Đã có
                      </span>
                    ) : (
                      <span
                        className={`text-[11px] font-mono-data ${
                          affordable ? 'text-emerald-400' : 'text-red-400'
                        }`}
                      >
                        {affordable ? 'Đủ đồ' : 'Thiếu'}
                      </span>
                    )}
                  </div>
                  <div className="mt-1 flex flex-wrap gap-2 text-[11px] text-slate-400 font-mono-data">
                    {MATERIAL_LIST.filter((m) => costs[m] > 0).map((m) => (
                      <span
                        key={m}
                        className={inventory[m] >= costs[m] ? 'text-slate-300' : 'text-red-400'}
                      >
                        {MATERIALS[m].shortName}: {costs[m]}
                      </span>
                    ))}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Cột phải: Lưới 3x3 Minecraft + Kho nguyên liệu */}
          <div className="lg:col-span-7 flex flex-col justify-between gap-5">
            {/* Khu lưới 3x3 -> Kết quả */}
            <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-5">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold text-slate-400 tracking-wider">
                  LƯỚI CHẾ TẠO 3×3 (BẤM Ô ĐỂ ĐẶT NGUYÊN LIỆU)
                </span>
                <button
                  onClick={() => {
                    setGrid(Array(9).fill(null));
                    setActiveRecipe(null);
                  }}
                  className="text-xs text-slate-400 hover:text-red-300 flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Xóa lưới
                </button>
              </div>

              <div className="flex flex-col sm:flex-row items-center justify-center gap-5">
                {/* 9 ô lưới */}
                <div className="grid grid-cols-3 gap-2 p-2.5 bg-[#1a2230] border-2 border-slate-700 rounded-xl">
                  {grid.map((cell, idx) => {
                    const mat = cell ? MATERIALS[cell] : null;
                    return (
                      <button
                        key={idx}
                        onClick={() => handleCellClick(idx)}
                        className="w-16 h-16 sm:w-18 sm:h-18 rounded-lg bg-[#0d131d] border-2 border-slate-700/80 hover:border-amber-400 flex flex-col items-center justify-center transition-colors cursor-pointer"
                      >
                        {mat && (
                          <>
                            <span
                              className="w-7 h-7 rounded-sm border border-white/25"
                              style={{ backgroundColor: mat.color }}
                            />
                            <span className="text-[10px] text-slate-300 mt-1">{mat.shortName}</span>
                          </>
                        )}
                      </button>
                    );
                  })}
                </div>

                <ArrowRight className="w-7 h-7 text-amber-400 shrink-0 rotate-90 sm:rotate-0" />

                {/* Ô kết quả chế tạo */}
                <div className="w-full sm:w-48 min-h-[156px] p-4 rounded-xl bg-[#0d131d] border-2 border-slate-700 flex flex-col items-center justify-center text-center">
                  {displayRecipe ? (
                    <>
                      <span
                        className="w-11 h-11 rounded-md border border-white/30 shadow-lg"
                        style={{ backgroundColor: displayRecipe.iconColor }}
                      />
                      <div className="mt-2 font-semibold text-sm text-slate-100">
                        {displayRecipe.name}
                      </div>
                      <div className="mt-1 text-[11px] text-slate-400">{displayRecipe.resultText}</div>
                      <button
                        onClick={handleCraftClick}
                        disabled={!canAfford(displayRecipe) || (displayRecipe.id === 'mining_drill' && hasDrill)}
                        className="mt-3 w-full py-2 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-bold text-xs cursor-pointer disabled:cursor-not-allowed"
                      >
                        {displayRecipe.id === 'mining_drill' && hasDrill
                          ? 'Đã sở hữu'
                          : canAfford(displayRecipe)
                            ? 'CHẾ TẠO'
                            : 'THIẾU VẬT LIỆU'}
                      </button>
                    </>
                  ) : (
                    <p className="text-xs text-slate-500">
                      Xếp đúng công thức hoặc bấm chọn 1 món ở danh sách bên trái
                    </p>
                  )}
                </div>
              </div>

              {displayRecipe && (
                <p className="mt-4 text-xs text-slate-300 text-center">{displayRecipe.desc}</p>
              )}
            </div>

            {/* Thanh chọn nguyên liệu trong túi */}
            <div>
              <div className="text-xs font-semibold text-slate-400 tracking-wider mb-2">
                TÚI NGUYÊN LIỆU CỦA BẠN (CHỌN ĐỂ ĐẶT VÀO LƯỚI)
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {MATERIAL_LIST.map((m) => {
                  const info = MATERIALS[m];
                  const active = selectedMat === m;
                  return (
                    <button
                      key={m}
                      onClick={() => setSelectedMat(m)}
                      className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                        active
                          ? 'bg-slate-800 border-amber-400'
                          : 'bg-slate-900/70 border-slate-800 hover:border-slate-600'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span
                          className="w-5 h-5 rounded-sm border border-white/25"
                          style={{ backgroundColor: info.color }}
                        />
                        <span className="font-mono-data text-lg font-bold text-slate-100">
                          {inventory[m]}
                        </span>
                      </div>
                      <div className="mt-1.5 text-xs font-medium text-slate-200">{info.shortName}</div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Footer: Sau khi chế tạo xong, bấm nút Hành động để thoát màn hình chế tạo */}
        <div className="px-5 py-3.5 border-t border-slate-800 bg-slate-950/75 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="text-xs font-medium text-center sm:text-left">
            {justCraftedName ? (
              <span className="text-emerald-300 flex items-center justify-center sm:justify-start gap-1.5">
                <Check className="w-4 h-4 shrink-0" />
                <span>Đã chế tạo {justCraftedName}! Bấm HÀNH ĐỘNG (E / Space) để thoát.</span>
              </span>
            ) : (
              <span className="text-slate-400">
                Chế tạo tại Bàn chế tạo · Bấm HÀNH ĐỘNG (E / Space) để thoát bất cứ lúc nào.
              </span>
            )}
          </div>
          <div className="w-full sm:w-auto flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleCraftClick}
              disabled={
                !displayRecipe ||
                !canAfford(displayRecipe) ||
                (displayRecipe.id === 'mining_drill' && hasDrill)
              }
              className="flex-1 sm:flex-initial px-6 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-bold text-sm tracking-wide flex items-center justify-center gap-1.5 cursor-pointer disabled:cursor-not-allowed"
            >
              <Hammer className="w-4 h-4" />
              <span>CHẾ TẠO</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className={`flex-1 sm:flex-initial px-6 py-2.5 rounded-xl font-bold text-sm tracking-wide cursor-pointer ${
                justCraftedName
                  ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 animate-target-pulse'
                  : 'bg-slate-800 hover:bg-slate-700 border border-slate-600/70 text-slate-100'
              }`}
            >
              THOÁT (HÀNH ĐỘNG)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
