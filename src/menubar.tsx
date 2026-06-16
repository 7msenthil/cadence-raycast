import { MenuBarExtra, Icon, launchCommand, LaunchType } from "@raycast/api";
import { useEffect, useState } from "react";
import {
  fetchState,
  patchState,
  pendingTasks,
  formatElapsed,
  liveElapsedMs,
  genId,
  CadenceState,
  LiveSession,
} from "./cadence";

export default function Command() {
  const [state, setState] = useState<CadenceState | null>(null);
  const [tick, setTick] = useState(0);

  async function refresh() {
    const fresh = await fetchState();
    setState(fresh);
  }

  useEffect(() => {
    refresh();
  }, []);

  // Re-render every second while a session is active so the elapsed time ticks.
  useEffect(() => {
    const id = setInterval(() => setTick((n) => n + 1), 1000);
    return () => clearInterval(id);
  }, []);

  const live = state?.liveSession ?? null;
  const isActive = !!live;
  const activeTask = live?.taskId ? state?.tasks.find((t) => t.id === live.taskId) ?? null : null;

  async function startSession(taskId: string | null) {
    const newLive: LiveSession = {
      taskId,
      startedAt: Date.now(),
      paused: false,
      pausedAt: null,
      accumulatedPauseMs: 0,
      pauseCount: 0,
    };
    await patchState({ liveSession: newLive });
    await refresh();
  }

  async function togglePause() {
    if (!state?.liveSession) return;
    const current = state.liveSession;
    const updated: LiveSession = current.paused
      ? {
          ...current,
          paused: false,
          pausedAt: null,
          accumulatedPauseMs: current.accumulatedPauseMs + (current.pausedAt ? Date.now() - current.pausedAt : 0),
        }
      : { ...current, paused: true, pausedAt: Date.now(), pauseCount: current.pauseCount + 1 };
    await patchState({ liveSession: updated });
    await refresh();
  }

  async function endSession() {
    if (!state?.liveSession) return;
    const current = state.liveSession;
    const durationSeconds = Math.round(liveElapsedMs(current) / 1000);
    const task = current.taskId ? state.tasks.find((t) => t.id === current.taskId) : null;
    const session = {
      id: genId(),
      taskId: current.taskId,
      projectId: task?.projectId ?? null,
      startAt: new Date(current.startedAt).toISOString(),
      endAt: new Date().toISOString(),
      durationSeconds,
      note: "",
      pauseCount: current.pauseCount,
      idleSecs: 0,
    };
    await patchState({
      sessions: [...state.sessions, session],
      liveSession: null,
    });
    await refresh();
  }

  if (!state) {
    return <MenuBarExtra isLoading icon={Icon.Clock} />;
  }

  const title = isActive ? `${formatElapsed(liveElapsedMs(live!))}${live!.paused ? " ⏸" : ""}` : undefined;
  const pinned = pendingTasks(state)
    .filter((t) => t.pinnedToday)
    .sort((a, b) => (a.manualOrder ?? 0) - (b.manualOrder ?? 0));

  return (
    <MenuBarExtra icon={Icon.Clock} title={title} tooltip="Cadence">
      {isActive ? (
        <>
          <MenuBarExtra.Item title={activeTask ? activeTask.title : "Focus session (no task)"} />
          <MenuBarExtra.Item
            title={live!.paused ? "Resume" : "Pause"}
            icon={live!.paused ? Icon.Play : Icon.Pause}
            onAction={togglePause}
          />
          <MenuBarExtra.Item title="End Session" icon={Icon.Stop} onAction={endSession} />
        </>
      ) : (
        <>
          <MenuBarExtra.Item title="Start Focus (No Task)" icon={Icon.Play} onAction={() => startSession(null)} />
          {pinned.length > 0 && (
            <MenuBarExtra.Section title="Pinned for Today">
              {pinned.map((t) => (
                <MenuBarExtra.Item key={t.id} title={t.title} icon={Icon.Play} onAction={() => startSession(t.id)} />
              ))}
            </MenuBarExtra.Section>
          )}
        </>
      )}
      <MenuBarExtra.Section>
        <MenuBarExtra.Item
          title="Add Task…"
          icon={Icon.Plus}
          onAction={() => launchCommand({ name: "add-task", type: LaunchType.UserInitiated })}
        />
        <MenuBarExtra.Item
          title="View Tasks…"
          icon={Icon.List}
          onAction={() => launchCommand({ name: "view-tasks", type: LaunchType.UserInitiated })}
        />
      </MenuBarExtra.Section>
    </MenuBarExtra>
  );
}
