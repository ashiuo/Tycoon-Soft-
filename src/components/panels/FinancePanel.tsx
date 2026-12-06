import React from 'react';
import { calculateMonthlyOperatingEstimate } from '../../simulation/economy/financeSystem';
import { getEraForYear } from '../../simulation/history/eraSystem';
import { formatMonthYear } from '../../simulation/time/clock';
import { GameState } from '../../types';

interface FinancePanelProps {
  gameState: GameState;
  onTakeLoan: (amount: number) => void;
  onRepayLoan: (amount: number) => void;
}

export const FinancePanel: React.FC<FinancePanelProps> = ({
  gameState,
  onTakeLoan,
  onRepayLoan,
}) => {
  const era = getEraForYear(gameState.date.year);
  const monthlyEst = calculateMonthlyOperatingEstimate(
    gameState.office,
    gameState.employees,
    era,
    gameState.devOverrides,
    gameState.date.year
  );

  const remainingCredit = Math.max(0, gameState.finance.creditLimit - gameState.finance.debt);

  return (
    <div className="space-y-4">
      {/* Top Financial KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <div className="min-w-0 bg-[#0f141c] border border-[#242e3f] rounded p-3">
          <div className="text-[11px] text-slate-400">Available Cash</div>
          <div
            className={`text-base font-bold font-mono-tabular mt-0.5 ${
              gameState.finance.cash >= 0 ? 'text-emerald-400' : 'text-red-400'
            }`}
          >
            ${gameState.finance.cash.toLocaleString()}
          </div>
        </div>

        <div className="bg-[#0f141c] border border-[#242e3f] rounded p-3">
          <div className="text-[11px] text-slate-400">Est. Monthly Burn</div>
          <div className="text-base font-bold font-mono-tabular text-amber-300 mt-0.5">
            -${monthlyEst.total.toLocaleString()}
          </div>
          <div className="text-[10px] text-slate-500 font-mono-tabular">
            Pay ${monthlyEst.salaries.toLocaleString()} · Rent ${monthlyEst.rent + monthlyEst.upkeep}
          </div>
        </div>

        <div className="bg-[#0f141c] border border-[#242e3f] rounded p-3">
          <div className="text-[11px] text-slate-400">Total Revenue</div>
          <div className="text-base font-bold font-mono-tabular text-slate-100 mt-0.5">
            ${gameState.finance.totalRevenue.toLocaleString()}
          </div>
        </div>

        <div className="bg-[#0f141c] border border-[#242e3f] rounded p-3">
          <div className="text-[11px] text-slate-400">Credit Debt</div>
          <div className="text-base font-bold font-mono-tabular text-slate-100 mt-0.5">
            ${gameState.finance.debt.toLocaleString()}
          </div>
          <div className="text-[10px] text-slate-500 font-mono-tabular">
            Limit ${gameState.finance.creditLimit.toLocaleString()}
          </div>
        </div>
      </div>

      {/* Studio Credit Line */}
      <div className="bg-[#0f141c] border border-[#242e3f] rounded p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-xs font-semibold text-white">Studio Credit Line (1.5% / mo interest)</div>
          <div className="text-[11px] text-slate-400">
            Borrow working capital when cash runs tight, or repay existing balance.
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={remainingCredit < 10000}
            onClick={() => onTakeLoan(10000)}
            className={`px-3 py-1.5 text-xs font-medium rounded border ${
              remainingCredit >= 10000
                ? 'bg-[#1a2434] border-[#32435e] text-white hover:border-amber-500 cursor-pointer'
                : 'bg-[#141a24] border-[#222c3c] text-slate-500 cursor-not-allowed'
            }`}
          >
            Borrow $10,000
          </button>
          <button
            type="button"
            disabled={gameState.finance.debt <= 0 || gameState.finance.cash < Math.min(10000, gameState.finance.debt)}
            onClick={() => onRepayLoan(Math.min(10000, gameState.finance.debt))}
            className={`px-3 py-1.5 text-xs font-medium rounded border ${
              gameState.finance.debt > 0 && gameState.finance.cash >= Math.min(10000, gameState.finance.debt)
                ? 'bg-[#1a2434] border-emerald-600/60 text-emerald-300 hover:bg-emerald-900/30 cursor-pointer'
                : 'bg-[#141a24] border-[#222c3c] text-slate-500 cursor-not-allowed'
            }`}
          >
            Repay Debt
          </button>
        </div>
      </div>

      {/* Monthly P&L Statements */}
      <div className="bg-[#0f141c] border border-[#242e3f] rounded overflow-hidden">
        <div className="px-3.5 py-2.5 border-b border-[#242e3f] text-xs font-semibold text-white">
          Monthly Profit & Loss
        </div>
        {gameState.finance.monthlyHistory.length === 0 ? (
          <div className="p-4 text-xs text-slate-400">
            Monthly statements appear at the end of your first operating month.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-[#151c27] text-slate-400">
                <tr>
                  <th className="py-2 px-3 font-medium">Month</th>
                  <th className="py-2 px-3 font-medium text-right">Revenue</th>
                  <th className="py-2 px-3 font-medium text-right">Salaries</th>
                  <th className="py-2 px-3 font-medium text-right">Rent/Upkeep</th>
                  <th className="py-2 px-3 font-medium text-right">Ops (Dev/Mkt)</th>
                  <th className="py-2 px-3 font-medium text-right">CapEx</th>
                  <th className="py-2 px-3 font-medium text-right">Int / Non-Op</th>
                  <th className="py-2 px-3 font-medium text-right">Net Profit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1e2736] font-mono-tabular">
                {[...gameState.finance.monthlyHistory].reverse().slice(0, 12).map((m) => {
                  const opsTotal =
                    m.development + m.marketing + m.researchAndTraining + (m.other ?? 0);
                  const capexTotal = m.capex ?? m.construction;
                  const nonOpNet = (m.nonOperatingIncome ?? 0) - (m.interest ?? 0);
                  return (
                    <tr key={`${m.year}-${m.month}`}>
                      <td className="py-2 px-3 font-sans text-slate-200">
                        {formatMonthYear(m.year, m.month)}
                      </td>
                      <td className="py-2 px-3 text-right text-emerald-400">
                        ${m.revenue.toLocaleString()}
                      </td>
                      <td className="py-2 px-3 text-right text-slate-300">
                        -${m.salaries.toLocaleString()}
                      </td>
                      <td className="py-2 px-3 text-right text-slate-300">
                        -${m.rentAndUpkeep.toLocaleString()}
                      </td>
                      <td className="py-2 px-3 text-right text-slate-300">
                        -${opsTotal.toLocaleString()}
                      </td>
                      <td className="py-2 px-3 text-right text-sky-300">
                        ${capexTotal.toLocaleString()}
                      </td>
                      <td
                        className={`py-2 px-3 text-right ${
                          nonOpNet > 0
                            ? 'text-emerald-400'
                            : nonOpNet < 0
                            ? 'text-amber-300'
                            : 'text-slate-500'
                        }`}
                      >
                        {nonOpNet === 0
                          ? '$0'
                          : `${nonOpNet > 0 ? '+' : '-'}$${Math.abs(nonOpNet).toLocaleString()}`}
                      </td>
                      <td
                        className={`py-2 px-3 text-right font-semibold ${
                          m.netProfit >= 0 ? 'text-emerald-400' : 'text-red-400'
                        }`}
                      >
                        {m.netProfit >= 0 ? '+' : '-'}${Math.abs(m.netProfit).toLocaleString()}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Transaction Ledger */}
      <div className="bg-[#0f141c] border border-[#242e3f] rounded overflow-hidden">
        <div className="px-3.5 py-2.5 border-b border-[#242e3f] text-xs font-semibold text-white">
          Recent Transactions
        </div>
        <div className="max-h-56 overflow-y-auto overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-[#151c27] text-slate-400 sticky top-0">
              <tr>
                <th className="py-2 px-3 font-medium">Date</th>
                <th className="py-2 px-3 font-medium">Description</th>
                <th className="py-2 px-3 font-medium text-right">Amount</th>
                <th className="py-2 px-3 font-medium text-right">Balance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1e2736] font-mono-tabular">
              {gameState.finance.ledger.slice(0, 40).map((entry) => (
                <tr key={entry.id}>
                  <td className="py-1.5 px-3 text-slate-400">
                    {entry.year}-{String(entry.month).padStart(2, '0')}
                  </td>
                  <td className="py-1.5 px-3 font-sans text-slate-200">{entry.description}</td>
                  <td
                    className={`py-1.5 px-3 text-right ${
                      entry.nonCashAmount
                        ? 'text-cyan-300'
                        : entry.amount >= 0
                        ? 'text-emerald-400'
                        : 'text-red-400'
                    }`}
                  >
                    {entry.nonCashAmount
                      ? `Non-cash +$${entry.nonCashAmount.toLocaleString()}`
                      : `${entry.amount >= 0 ? '+' : '-'}$${Math.abs(entry.amount).toLocaleString()}`}
                  </td>
                  <td className="py-1.5 px-3 text-right text-slate-300">
                    ${entry.balanceAfter.toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
