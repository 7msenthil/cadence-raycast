import { List, ActionPanel, Action, Icon, showToast, Toast, Color } from "@raycast/api";
import { useEffect, useState } from "react";
import { fetchState, patchState, pendingTasks, projectFor, CadenceState, CadenceTask, LiveSession } from "./cadence";

export default function Command() {
  const [state, setState] = useState<CadenceState | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  async function load() {
    setIsLoading(true);
    const s = await fetchState();
    setState(s);
    setIsLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  async function togglePin(task: CadenceTask) {
    if (!state) return;
    const updatedTasks = state.tasks.map((t) =>
      t.id === task.id ? { ...t, pinnedToday: !t.pinnedToday, lastModified: Date.now() } : t
    );
    await patchState({ tasks: updatedTasks });
    await showToast({
      style: Toast.Style.Success,
      title: task.pinnedToday ? "Removed from Today" : "Pinned to Today",
      message: task.title,
    });
    await load();
  }

  async function markDone(task: CadenceTask) {
    if (!state) return;
    const updatedTasks = state.tasks.map((t) =>
      t.id === task.id ? { ...t, status: "done" as const, done: true, lastModified: Date.now() } : t
    );
    await patchState({ tasks: updatedTasks });
    await showToast({ style: Toast.Style.Success, title: "Marked done", message: task.title });
    await load();
  }

  async function startThisTask(task: CadenceTask) {
    if (state?.liveSession) {
      await showToast({
        style: Toast.Style.Failure,
        title: "A session is already running",
        message: "End it from the Cadence menu bar icon first",
      });
      return;
    }
    const newLive: LiveSession = {
      taskId: task.id,
      startedAt: Date.now(),
      paused: false,
      pausedAt: null,
      accumulatedPauseMs: 0,
      pauseCount: 0,
    };
    await patchState({ liveSession: newLive });
    await showToast({ style: Toast.Style.Success, title: "Focus started", message: task.title });
  }

  const tasks = state
    ? pendingTasks(state).sort((a, b) => (a.manualOrder ?? 0) - (b.manualOrder ?? 0))
    : [];

  return (
    <List isLoading={isLoading} searchBarPlaceholder="Search tasks...">
      {tasks.map((task) => {
        const proj = state ? projectFor(state, task) : undefined;
        return (
          <List.Item
            key={task.id}
            title={task.title}
            subtitle={proj?.name}
            accessories={
              task.pinnedToday
                ? [{ icon: { source: Icon.Tack, tintColor: Color.Red }, tooltip: "Pinned to Today" }]
                : []
            }
            actions={
              <ActionPanel>
                <Action
                  title={task.pinnedToday ? "Remove from Today" : "Pin to Today"}
                  icon={Icon.Tack}
                  onAction={() => togglePin(task)}
                />
                <Action title="Mark Done" icon={Icon.Check} onAction={() => markDone(task)} />
                <Action title="Start Focus on This Task" icon={Icon.Play} onAction={() => startThisTask(task)} />
              </ActionPanel>
            }
          />
        );
      })}
    </List>
  );
}
