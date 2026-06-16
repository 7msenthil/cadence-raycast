import { Form, ActionPanel, Action, showToast, Toast, popToRoot } from "@raycast/api";
import { useEffect, useState } from "react";
import { fetchState, patchState, genId, CadenceProject, CadenceTask } from "./cadence";

export default function Command() {
  const [projects, setProjects] = useState<CadenceProject[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchState().then((s) => {
      setProjects(s.projects.filter((p) => !p.archived));
      setIsLoading(false);
    });
  }, []);

  async function handleSubmit(values: { title: string; projectId: string; pinnedToday: boolean }) {
    if (!values.title.trim()) {
      await showToast({ style: Toast.Style.Failure, title: "Title is required" });
      return;
    }
    const state = await fetchState();
    const newTask: CadenceTask = {
      id: genId(),
      title: values.title.trim(),
      projectId: values.projectId || null,
      labelIds: [],
      status: "todo",
      done: false,
      note: "",
      boardOrder: state.tasks.length,
      manualOrder: state.tasks.length,
      pinnedToday: values.pinnedToday,
      createdAt: Date.now(),
    };
    await patchState({ tasks: [...state.tasks, newTask] });
    await showToast({ style: Toast.Style.Success, title: "Task added", message: newTask.title });
    popToRoot();
  }

  return (
    <Form
      isLoading={isLoading}
      actions={
        <ActionPanel>
          <Action.SubmitForm title="Add Task" onSubmit={handleSubmit} />
        </ActionPanel>
      }
    >
      <Form.TextField id="title" title="Title" placeholder="What do you need to do?" autoFocus />
      <Form.Dropdown id="projectId" title="Project" defaultValue="">
        <Form.Dropdown.Item value="" title="No project" />
        {projects.map((p) => (
          <Form.Dropdown.Item key={p.id} value={p.id} title={p.name} />
        ))}
      </Form.Dropdown>
      <Form.Checkbox id="pinnedToday" label="Pin to Today" defaultValue={false} />
    </Form>
  );
}
