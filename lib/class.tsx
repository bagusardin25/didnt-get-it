"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { HttpError, liveApi, nowMinutes } from "./live";
import { DEMO_NOW, mockApi } from "./mock";
import type { ClassApi, ClockMinutes } from "./types";

interface ClassValue {
  api: ClassApi;
  /** Where this class's pages live. */
  base: string;
  demo: boolean;
}

const ClassContext = createContext<ClassValue | null>(null);

/** Without a code, this is the demo class. */
export function ClassProvider({ code, children }: { code?: string; children: React.ReactNode }) {
  const value = useMemo<ClassValue>(
    () =>
      code
        ? { api: liveApi(code), base: `/c/${code}`, demo: false }
        : { api: mockApi, base: "/class/demo", demo: true },
    [code],
  );
  return <ClassContext value={value}>{children}</ClassContext>;
}

export function useClass(): ClassValue {
  const value = useContext(ClassContext);
  if (!value) throw new Error("useClass needs a ClassProvider");
  return value;
}

type Result<T> = { data: T | undefined; problem: "missing" | "offline" | null; reload: () => void };

/** Runs a query, and runs it again whenever the class changes. */
export function useQuery<T>(query: (api: ClassApi) => Promise<T>, key = ""): Result<T> {
  const { api } = useClass();
  const [data, setData] = useState<T>();
  const [problem, setProblem] = useState<Result<T>["problem"]>(null);
  const latest = useRef(query);
  const turn = useRef(0);

  useEffect(() => {
    latest.current = query;
  });

  const load = useCallback(() => {
    const mine = ++turn.current;
    latest.current(api).then(
      (next) => {
        // An older answer must not replace a newer one.
        if (mine < turn.current) return;
        setData(next);
        setProblem(null);
      },
      (error: unknown) => {
        if (mine === turn.current) setProblem(error instanceof HttpError && error.status === 404 ? "missing" : "offline");
      },
    );
  }, [api]);

  useEffect(() => {
    load();
    return api.subscribe(load);
  }, [api, load, key]);

  return { data, problem, reload: load };
}

/** The class clock, ticking every second, and a way to read it exactly. */
export function useClock(): [ClockMinutes | undefined, () => ClockMinutes] {
  const { demo } = useClass();
  const began = useRef<number | null>(null);
  const [shown, setShown] = useState<ClockMinutes>();

  const read = useCallback(() => {
    if (!demo) return nowMinutes();
    began.current ??= performance.now();
    return DEMO_NOW + (performance.now() - began.current) / 60_000;
  }, [demo]);

  useEffect(() => {
    const show = () => setShown(read());
    const first = setTimeout(show, 0);
    const timer = setInterval(show, 1000);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, [read]);

  return [shown, read];
}
