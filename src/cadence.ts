import { initializeApp, getApps, getApp } from "firebase/app";
import { getFirestore, doc, getDoc, setDoc, updateDoc } from "firebase/firestore";

// Same Firebase project the Cadence web app uses (peace_v3/app.js).
// This is a public client API key — access is controlled by Firestore rules,
// not by keeping this secret.
const firebaseConfig = {
  apiKey: "AIzaSyCnZqsMs8aR9FgNeUGUHPio59MuaCR9MoM",
  authDomain: "peace-8b20c.firebaseapp.com",
  projectId: "peace-8b20c",
  storageBucket: "peace-8b20c.firebasestorage.app",
  messagingSenderId: "575797819032",
  appId: "1:575797819032:web:b8c4e5f888d2a450b002ed",
};

// Fixed permanent sync ID — same constant used in peace_v3/app.js.
// Every client (web app, iPhone, Raycast) reads/writes this one document.
export const FIXED_USER_ID = "cadence-senthil-focus";

function app() {
  return getApps().length ? getApp() : initializeApp(firebaseConfig);
}

function db() {
  return getFirestore(app());
}

function docRef() {
  return doc(db(), "cadence", FIXED_USER_ID);
}

export function genId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}

export interface Subtask {
  id: string;
  title: string;
  completed: boolean;
}

export interface CadenceTask {
  id: string;
  title: string;
  projectId: string | null;
  labelIds: string[];
  status: "todo" | "done";
  done: boolean;
  note: string;
  boardOrder: number;
  manualOrder: number;
  pinnedToday: boolean;
  createdAt: number;
  lastModified?: number;
  subtasks?: Subtask[];
  targetDate?: string;
}

export interface CadenceProject {
  id: string;
  name: string;
  colorKey: string;
  order: number;
  archived: boolean;
  createdAt: number;
}

export interface CadenceLabel {
  id: string;
  name: string;
  colorKey: string;
  createdAt: number;
}

export interface CadenceSession {
  id: string;
  taskId: string | null;
  projectId: string | null;
  startAt: string;
  endAt: string;
  durationSeconds: number;
  note: string;
  pauseCount: number;
  idleSecs: number;
}

// Live timer state — owned exclusively by Raycast's independent timer.
// The web app does not read or write this; it's a separate concept from
// the web app's own in-browser timer.
export interface LiveSession {
  taskId: string | null;
  startedAt: number; // epoch ms
  paused: boolean;
  pausedAt: number | null; // epoch ms, set while paused
  accumulatedPauseMs: number;
  pauseCount: number;
}

export interface CadenceState {
  settings: Record<string, unknown>;
  projects: CadenceProject[];
  labels: CadenceLabel[];
  tasks: CadenceTask[];
  sessions: CadenceSession[];
  liveSession?: LiveSession | null;
  lastUpdated?: number;
}

const EMPTY_STATE: CadenceState = {
  settings: {},
  projects: [],
  labels: [],
  tasks: [],
  sessions: [],
  liveSession: null,
};

export async function fetchState(): Promise<CadenceState> {
  const snap = await getDoc(docRef());
  if (!snap.exists()) return { ...EMPTY_STATE };
  const data = snap.data() as Partial<CadenceState>;
  return {
    ...EMPTY_STATE,
    ...data,
  };
}

export async function patchState(partial: Partial<CadenceState>): Promise<void> {
  const ref = docRef();
  const snap = await getDoc(ref);
  if (!snap.exists()) {
    await setDoc(ref, { ...EMPTY_STATE, ...partial, lastUpdated: Date.now() });
    return;
  }
  await updateDoc(ref, { ...partial, lastUpdated: Date.now() } as Record<string, unknown>);
}

export function pendingTasks(state: CadenceState): CadenceTask[] {
  return state.tasks.filter((t) => t.status !== "done");
}

export function projectFor(state: CadenceState, task: CadenceTask | null | undefined): CadenceProject | undefined {
  if (!task?.projectId) return undefined;
  return state.projects.find((p) => p.id === task.projectId);
}

export function formatElapsed(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  const mm = String(m).padStart(2, "0");
  const ss = String(s).padStart(2, "0");
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

export function liveElapsedMs(live: LiveSession): number {
  const now = Date.now();
  const pauseMs = live.accumulatedPauseMs + (live.paused && live.pausedAt ? now - live.pausedAt : 0);
  return now - live.startedAt - pauseMs;
}
