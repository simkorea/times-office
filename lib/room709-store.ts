/**
 * 709호 채팅·일정 저장소 — 서버 전용.
 *
 * 저장 위치
 *  - Vercel Blob(비공개) `709/state.json` — `BLOB_READ_WRITE_TOKEN` 이 있을 때 (운영)
 *  - `.data/room709.json` — 토큰이 없을 때 (로컬 개발). git 에는 올리지 않는다.
 *
 * 두 사람이 거의 동시에 쓰면 한쪽 메시지가 덮일 수 있어서,
 * 쓰기 뒤에 한 번 더 읽어 내 메시지가 남아 있는지 확인하고 없으면 합쳐 다시 쓴다.
 */

import { get, put } from "@vercel/blob";
import { promises as fs } from "node:fs";
import path from "node:path";
import type {
  Room709Event,
  Room709Message,
  Room709Sender,
} from "@/lib/room709";

export type Room709State = {
  version: number;
  messages: Room709Message[];
  events: Room709Event[];
};

const BLOB_PATHNAME = "709/state.json";
const LOCAL_PATH = path.join(process.cwd(), ".data", "room709.json");
const MAX_MESSAGES = 300;
const MAX_EVENTS = 80;
const CACHE_MS = 5000;

let cache: { state: Room709State; at: number } | null = null;

export function storageKind(): "blob" | "file" {
  return process.env.BLOB_READ_WRITE_TOKEN ? "blob" : "file";
}

function emptyState(): Room709State {
  return { version: 1, messages: [], events: [] };
}

function normalize(raw: unknown): Room709State {
  const value = raw as Partial<Room709State> | null;
  const messages = Array.isArray(value?.messages) ? value!.messages : [];
  const events = Array.isArray(value?.events) ? value!.events : [];
  return {
    version: 1,
    messages: messages
      .filter((m): m is Room709Message => Boolean(m && m.id && m.content))
      .slice(-MAX_MESSAGES),
    events: events.filter((e): e is Room709Event => Boolean(e && e.id && e.title)),
  };
}

async function readRaw(): Promise<Room709State> {
  if (storageKind() === "blob") {
    try {
      const found = await get(BLOB_PATHNAME, {
        access: "private",
        useCache: false,
      });
      if (!found) return emptyState();
      const text = await new Response(found.stream).text();
      return normalize(text ? JSON.parse(text) : null);
    } catch {
      return emptyState();
    }
  }
  try {
    const text = await fs.readFile(LOCAL_PATH, "utf8");
    return normalize(JSON.parse(text));
  } catch {
    return emptyState();
  }
}

async function writeRaw(state: Room709State): Promise<void> {
  const pruned: Room709State = {
    version: 1,
    messages: state.messages.slice(-MAX_MESSAGES),
    events: state.events.slice(-MAX_EVENTS),
  };
  const body = JSON.stringify(pruned);
  if (storageKind() === "blob") {
    await put(BLOB_PATHNAME, body, {
      access: "private",
      addRandomSuffix: false,
      allowOverwrite: true,
      contentType: "application/json",
      cacheControlMaxAge: 60,
    });
  } else {
    await fs.mkdir(path.dirname(LOCAL_PATH), { recursive: true });
    await fs.writeFile(LOCAL_PATH, body, "utf8");
  }
  cache = { state: pruned, at: Date.now() };
}

/** 읽기 — 5초 캐시. 폴링이 잦아도 Blob 읽기 횟수를 아낀다. */
export async function readRoom709(): Promise<Room709State> {
  if (cache && Date.now() - cache.at < CACHE_MS) return cache.state;
  const state = await readRaw();
  cache = { state, at: Date.now() };
  return state;
}

/** 읽기 — 캐시 무시(쓰기 직후 검증용). */
export async function readRoom709Fresh(): Promise<Room709State> {
  const state = await readRaw();
  cache = { state, at: Date.now() };
  return state;
}

export function invalidateRoom709(): void {
  cache = null;
}

/**
 * 읽고-고치고-쓰기. `checkId` 를 주면 그 id 가 저장 뒤에도 남아 있는지 확인한다.
 */
export async function mutateRoom709<T>(
  fn: (state: Room709State) => {
    state: Room709State;
    result: T;
    checkId?: string;
  },
): Promise<T> {
  let lastResult: T | null = null;
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const fresh = await readRaw();
    const { state, result, checkId } = fn(fresh);
    await writeRaw(state);
    lastResult = result;
    if (!checkId) return result;
    const verify = await readRaw();
    const alive =
      verify.messages.some((m) => m.id === checkId) ||
      verify.events.some((e) => e.id === checkId);
    if (alive) return result;
    await new Promise((r) => setTimeout(r, 80 + Math.random() * 160));
  }
  if (lastResult !== null) return lastResult;
  throw new Error("room709 write conflict");
}

export function newId(prefix: string): string {
  const stamp = Date.now().toString(36);
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${stamp}${rand}`;
}

export function isSender(value: unknown): value is Room709Sender {
  return value === "junhyung" || value === "wisihyeon" || value === "shiny";
}
