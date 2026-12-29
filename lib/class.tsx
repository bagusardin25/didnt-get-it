"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { HttpError, liveApi, NEWS_SEEN, nowMinutes, savedClasses } from "./live";
import { DEMO_NAME, DEMO_NOW, mockApi } from "./mock";
import type { ClassApi, ClockMinutes, News } from "./types";

const NEWS_EVERY_MS = 20_000;

interface ClassValue {
  api: ClassApi;
  /** Where this class's pages live. */
  base: string;
  demo: boolean;
  code?: string;
}

const ClassContext = createContext<ClassValue | null>(null);

/** Without a code, this is the demo class. */
export function ClassProvider({ code, children }: { code?: string; children: React.ReactNode }) {
  const value = useMemo<ClassValue>(
    () =>
      code
        ? { api: liveApi(code), base: `/c/${code}`, demo: false, code }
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

/** The class name, as soon as this phone knows it. */
export function useClassName(): string {
  const { code } = useClass();
  const classes = useSyncExternalStore(savedClasses.subscribe, savedClasses.get, savedClasses.getOnServer);
  return code ? (classes.find((c) => c.code === code)?.name ?? "") : DEMO_NAME;
}

/** What is new for me here. Asked less often than the lists, because every page shows it. */
export function useNews(): News | undefined {
  const { api, demo } = useClass();
  const [news, setNews] = useState<News>();

  useEffect(() => {
    let current = true;
    const load = () => {
      if (document.visibilityState !== "visible") return;
      api.news().then(
        (next) => current && setNews(next),
        () => {},
      );
    };
    load();
    const timer = setInterval(load, NEWS_EVERY_MS);
    const stop = demo ? api.subscribe(load) : () => {};
    window.addEventListener(NEWS_SEEN, load);
    document.addEventListener("visibilitychange", load);
    return () => {
      current = false;
      clearInterval(timer);
      stop();
      window.removeEventListener(NEWS_SEEN, load);
      document.removeEventListener("visibilitychange", load);
    };
  }, [api, demo]);

  return news;
}

type Result<T> = { data: T | undefined; problem: "missing" | "offline" | null; reload: () => void };

/** Runs a query, and runs it again whenever the class changes, unless `live` is off. */
export function useQuery<T>(query: (api: ClassApi) => Promise<T>, key = "", live = true): Result<T> {
  const { api } = useClass();
  const [data, setData] = useState<T>();
  const [problem, setProblem] = useState<Result<T>["problem"]>(null);
  const latest = useRef(query);
  const turn = useRef(0);
  const newest = useRef<Promise<void>>(undefined);

  useEffect(() => {
    latest.current = query;
  });

  const load = useCallback(() => {
    const mine = ++turn.current;
    const answer: Promise<void> = latest.current(api).then(
      (next) => {
        // An older answer must not replace a newer one.
        if (mine < turn.current) return newest.current;
        setData(next);
        setProblem(null);
      },
      (error: unknown) => {
        if (mine === turn.current) setProblem(error instanceof HttpError && error.status === 404 ? "missing" : "offline");
      },
    );
    newest.current = answer;
    return answer;
  }, [api]);

  useEffect(() => {
    void load();
    return live ? api.subscribe(load) : undefined;
  }, [api, load, key, live]);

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
