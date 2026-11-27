/**
 * 업무실 채팅 저장소 — 서버 전용.
 *
 * 709호와 같은 방식(`lib/room709-store.ts`)을 쓴다.
 *  - Vercel Blob(비공개) `office/state.json` — `BLOB_READ_WRITE_TOKEN` 이 있을 때 (운영)
 *  - `.data/office.json` — 토큰이 없을 때 (로컬 개발). git 에는 올리지 않는다.
 *
 * 메시지와 '업무 대기'(접수된 지시)를 한 파일에 둔다.
 * 쓰기는 읽고-고치고-쓰기 + 쓰기 뒤 id 확인으로 동시 쓰기 유실을 줄인다.
 */

import { get, put } from "@vercel/blob";
import { promises as fs } from "node:fs";
import path from "node:path";
import type { OfficeChatMessage, OfficeOrder } from "@/lib/office-chat";

export type OfficeState = {
  version: number;
  messages: OfficeChatMessage[];
  orders: OfficeOrder[];
};

const BLOB_PATHNAME = "office/state.json";
const LOCAL_PATH = path.join(process.cwd(), ".data", "office.json");
const MAX_MESSAGES = 400;
const MAX_ORDERS = 80;
const CACHE_MS = 5000;

let cache: { state: OfficeState; at: number } | null = null;

export function officeStorageKind(): "blob" | "file" {
  return process.env.BLOB_READ_WRITE_TOKEN ? "blob" : "file";
}

function emptyState(): OfficeState {
  return { version: 1, messages: [], orders: [] };
}

function normalize(raw: unknown): OfficeState {
  const value = raw as Partial<OfficeState> | null;
  const messages = Array.isArray(value?.messages) ? value!.messages : [];
  const orders = Array.isArray(value?.orders) ? value!.orders : [];
  return {
    version: 1,
    messages: messages
      .filter((m): m is OfficeChatMessage => Boolean(m && m.id && m.content))
      .slice(-MAX_MESSAGES),
    orders: orders
      .filter((o): o is OfficeOrder => Boolean(o && o.id && o.text))
      .slice(-MAX_ORDERS),
  };
}

async function readRaw(): Promise<OfficeState> {
  if (officeStorageKind() === "blob") {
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

async function writeRaw(state: OfficeState): Promise<void> {
  const pruned: OfficeState = {
    version: 1,
    messages: state.messages.slice(-MAX_MESSAGES),
    orders: state.orders.slice(-MAX_ORDERS),
  };
  const body = JSON.stringify(pruned);
  if (officeStorageKind() === "blob") {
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

/** 읽기 — 5초 캐시. */
export async function readOfficeChat(): Promise<OfficeState> {
  if (cache && Date.now() - cache.at < CACHE_MS) return cache.state;
  const state = await readRaw();
  cache = { state, at: Date.now() };
  return state;
}

export function invalidateOfficeChat(): void {
  cache = null;
}

/**
 * 읽고-고치고-쓰기. `checkId` 를 주면 그 id 가 저장 뒤에도 남아 있는지 확인한다.
 */
export async function mutateOfficeChat<T>(
  fn: (state: OfficeState) => {
    state: OfficeState;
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
      verify.orders.some((o) => o.id === checkId);
    if (alive) return result;
    await new Promise((r) => setTimeout(r, 80 + Math.random() * 160));
  }
  if (lastResult !== null) return lastResult;
  throw new Error("office write conflict");
}

export function newOfficeId(prefix: string): string {
  const stamp = Date.now().toString(36);
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${stamp}${rand}`;
}
