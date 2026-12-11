import React, { useEffect, useRef, useState } from "react";
import { Cpu, Play, RotateCcw, Search } from "lucide-react";

type SimTab = "sorting" | "binary_search" | "cpu" | "deadlock";

export const CSLabsPage: React.FC = () => {
  const [tab, setTab] = useState<SimTab>("sorting");

  // Sorting state
  const [arr, setArr] = useState<number[]>([42, 18, 75, 29, 64, 12, 88, 37, 53, 24]);
  const [activeIdx, setActiveIdx] = useState<number[]>([]);
  const [sorting, setSorting] = useState(false);
  const [comparisons, setComparisons] = useState(0);
  const cancelRef = useRef(false);

  // Binary search state
  const sortedArr = [4, 11, 17, 23, 31, 42, 55, 68, 79, 91];
  const [target, setTarget] = useState(55);
  const [bsRange, setBsRange] = useState<{ low: number; mid: number; high: number; found: boolean | null }>({
    low: 0,
    mid: -1,
    high: sortedArr.length - 1,
    found: null,
  });

  // CPU Scheduling (Round Robin / FCFS)
  const [algo, setAlgo] = useState<"FCFS" | "RR">("RR");
  const [quantum, setQuantum] = useState(2);
  const processes = [
    { pid: "P1", burst: 5, color: "#6366f1" },
    { pid: "P2", burst: 3, color: "#0ea5e9" },
    { pid: "P3", burst: 6, color: "#10b981" },
    { pid: "P4", burst: 2, color: "#f59e0b" },
  ];

  const resetArray = () => {
    cancelRef.current = true;
    setSorting(false);
    setActiveIdx([]);
    setComparisons(0);
    setArr(Array.from({ length: 12 }, () => Math.floor(Math.random() * 85) + 10));
  };

  const runBubbleSort = async () => {
    cancelRef.current = false;
    setSorting(true);
    setComparisons(0);
    const a = [...arr];
    let comps = 0;
    for (let i = 0; i < a.length; i++) {
      for (let j = 0; j < a.length - i - 1; j++) {
        if (cancelRef.current) return;
        setActiveIdx([j, j + 1]);
        comps++;
        setComparisons(comps);
        if (a[j] > a[j + 1]) {
          [a[j], a[j + 1]] = [a[j + 1], a[j]];
          setArr([...a]);
        }
        await new Promise((r) => setTimeout(r, 120));
      }
    }
    setActiveIdx([]);
    setSorting(false);
  };

  const runBinarySearch = async () => {
    let low = 0;
    let high = sortedArr.length - 1;
    setBsRange({ low, mid: -1, high, found: null });
    while (low <= high) {
      const mid = Math.floor((low + high) / 2);
      setBsRange({ low, mid, high, found: sortedArr[mid] === target ? true : null });
      await new Promise((r) => setTimeout(r, 650));
      if (sortedArr[mid] === target) return;
      if (sortedArr[mid] < target) low = mid + 1;
      else high = mid - 1;
    }
    setBsRange({ low, mid: -1, high, found: false });
  };

  useEffect(() => () => { cancelRef.current = true; }, []);

  // Compute CPU Gantt chart
  const gantt: Array<{ pid: string; start: number; end: number; color: string }> = [];
  let t = 0;
  if (algo === "FCFS") {
    for (const p of processes) {
      gantt.push({ pid: p.pid, start: t, end: t + p.burst, color: p.color });
      t += p.burst;
    }
  } else {
    const rem = processes.map((p) => ({ ...p }));
    while (rem.some((p) => p.burst > 0)) {
      for (const p of rem) {
        if (p.burst > 0) {
          const slice = Math.min(quantum, p.burst);
          gantt.push({ pid: p.pid, start: t, end: t + slice, color: p.color });
          t += slice;
          p.burst -= slice;
        }
      }
    }
  }

  return (
    <div className="p-6 lg:p-8 max-w-6xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-violet-500 text-xs font-mono uppercase tracking-wider mb-1">
            <Cpu className="w-4 h-4" />
            <span>Computer Science Labs</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight">Interactive Algorithm &amp; OS Simulations</h1>
        </div>

        <div className="flex gap-1.5 p-1 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121722] text-xs">
          {[
            { id: "sorting", label: "Sorting Visualizer" },
            { id: "binary_search", label: "Binary Search" },
            { id: "cpu", label: "CPU Scheduling" },
            { id: "deadlock", label: "Deadlock & Memory" },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => setTab(item.id as SimTab)}
              className={`px-3 py-1.5 rounded-lg font-medium transition-colors ${
                tab === item.id ? "bg-violet-600 text-white" : "text-slate-500 hover:text-white"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {tab === "sorting" && (
        <div className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121722] space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="text-sm font-semibold">Bubble Sort Simulation · <span className="font-mono text-violet-400">{comparisons} comparisons</span></div>
            <div className="flex gap-2">
              <button onClick={resetArray} className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs inline-flex items-center gap-1.5">
                <RotateCcw className="w-3.5 h-3.5" /> Shuffle
              </button>
              <button onClick={runBubbleSort} disabled={sorting} className="px-3.5 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-xs font-medium inline-flex items-center gap-1.5 disabled:opacity-50">
                <Play className="w-3.5 h-3.5" /> {sorting ? "Sorting..." : "Start Sort"}
              </button>
            </div>
          </div>
          <div className="h-64 flex items-end gap-2 pt-4 px-2 border-b border-slate-200 dark:border-slate-800">
            {arr.map((val, idx) => (
              <div key={idx} className="flex-1 flex flex-col items-center gap-1">
                <span className="text-[11px] font-mono text-slate-400">{val}</span>
                <div
                  className={`w-full rounded-t-md transition-all duration-150 ${
                    activeIdx.includes(idx) ? "bg-amber-500" : "bg-violet-500/80"
                  }`}
                  style={{ height: `${val * 2.1}px` }}
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "binary_search" && (
        <div className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121722] space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="text-sm font-semibold">Binary Search O(log n) Stepper</div>
            <div className="flex items-center gap-2">
              <label className="text-xs text-slate-500">Target:</label>
              <input
                type="number"
                value={target}
                onChange={(e) => setTarget(Number(e.target.value))}
                className="w-20 px-2.5 py-1 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0b0e14]"
              />
              <button onClick={runBinarySearch} className="px-3.5 py-1.5 rounded-lg bg-violet-600 text-white text-xs font-medium inline-flex items-center gap-1.5">
                <Search className="w-3.5 h-3.5" /> Trace Search
              </button>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 py-4">
            {sortedArr.map((val, idx) => {
              const inRange = idx >= bsRange.low && idx <= bsRange.high;
              const isMid = idx === bsRange.mid;
              return (
                <div
                  key={idx}
                  className={`w-14 h-14 rounded-xl border flex flex-col items-center justify-center font-mono transition-all ${
                    isMid
                      ? bsRange.found
                        ? "border-emerald-500 bg-emerald-500/20 text-emerald-400"
                        : "border-amber-500 bg-amber-500/20 text-amber-400"
                      : inRange
                      ? "border-violet-500/40 bg-violet-500/10"
                      : "border-slate-800 opacity-35"
                  }`}
                >
                  <span className="text-sm font-bold">{val}</span>
                  <span className="text-[10px] text-slate-500">[{idx}]</span>
                </div>
              );
            })}
          </div>
          {bsRange.found !== null && (
            <p className={`text-xs font-mono ${bsRange.found ? "text-emerald-500" : "text-rose-400"}`}>
              {bsRange.found ? `Found ${target} at index ${bsRange.mid}` : `${target} not found in array`}
            </p>
          )}
        </div>
      )}

      {tab === "cpu" && (
        <div className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121722] space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="text-sm font-semibold">OS CPU Scheduling Gantt Chart</div>
            <div className="flex items-center gap-3 text-xs">
              <select
                value={algo}
                onChange={(e) => setAlgo(e.target.value as any)}
                className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0b0e14]"
              >
                <option value="RR">Round Robin (RR)</option>
                <option value="FCFS">First-Come First-Served (FCFS)</option>
              </select>
              {algo === "RR" && (
                <label className="flex items-center gap-1.5">
                  Quantum:
                  <input
                    type="number"
                    min={1}
                    max={6}
                    value={quantum}
                    onChange={(e) => setQuantum(Math.max(1, Number(e.target.value)))}
                    className="w-14 px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0b0e14] font-mono"
                  />
                </label>
              )}
            </div>
          </div>

          <div className="flex gap-1 overflow-x-auto py-3">
            {gantt.map((g, idx) => (
              <div
                key={idx}
                style={{ width: `${(g.end - g.start) * 36}px`, backgroundColor: g.color }}
                className="h-14 rounded-lg text-white flex flex-col items-center justify-center font-mono text-xs shrink-0"
              >
                <span className="font-bold">{g.pid}</span>
                <span className="text-[10px] opacity-85">
                  {g.start}–{g.end}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "deadlock" && (
        <div className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121722] space-y-5 text-xs">
          <div>
            <h2 className="text-sm font-semibold">Deadlock Cycle &amp; Contiguous Memory Allocation</h2>
            <p className="text-slate-500 mt-1">
              Wait-for graph: <span className="font-mono text-rose-400">P1 → R1 → P2 → R2 → P1</span> (Circular Wait detected).
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-lg border border-rose-500/30 bg-rose-500/5 space-y-2">
              <div className="font-semibold text-rose-400">Coffman Deadlock Conditions</div>
              <ul className="list-disc pl-4 space-y-1 text-slate-300">
                <li>Mutual Exclusion (R1, R2 non-shareable)</li>
                <li>Hold and Wait (P1 holds R2, waits for R1)</li>
                <li>No Preemption</li>
                <li>Circular Wait (Cycle length = 2)</li>
              </ul>
            </div>
            <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0b0e14] space-y-2">
              <div className="font-semibold">Memory Partition Map (256 MB)</div>
              <div className="flex h-10 rounded-lg overflow-hidden font-mono text-[11px] text-white">
                <div className="w-[25%] bg-indigo-600 flex items-center justify-center">OS (64M)</div>
                <div className="w-[30%] bg-emerald-600 flex items-center justify-center">P1 (76M)</div>
                <div className="w-[20%] bg-slate-700 flex items-center justify-center">Free (52M)</div>
                <div className="w-[25%] bg-sky-600 flex items-center justify-center">P2 (64M)</div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
