import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from "react";
import { useAuth } from "../auth/AuthContext";
import type { Task, TaskStatus } from "../types";

const filters: Array<{ label: string; value: TaskStatus | "ALL" }> = [
  { label: "Todas", value: "ALL" },
  { label: "Pendentes", value: "PENDING" },
  { label: "Em andamento", value: "IN_PROGRESS" },
  { label: "Concluídas", value: "COMPLETED" },
];
const statusLabels: Record<TaskStatus, string> = {
  PENDING: "Pendente",
  IN_PROGRESS: "Em andamento",
  COMPLETED: "Concluída",
};

function formatDate(value: string) {
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "short",
  }).format(new Date(value));
}

export function TaskBoard() {
  const { email, request, signOut } = useAuth();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [filter, setFilter] = useState<TaskStatus | "ALL">("ALL");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadTasks = useCallback(async () => {
    setTasks(await request<Task[]>("/tasks"));
  }, [request]);

  useEffect(() => {
    loadTasks().catch((failure) =>
      setError(
        failure instanceof Error
          ? failure.message
          : "Falha ao carregar tarefas.",
      ),
    );
  }, [loadTasks]);

  const completedCount = useMemo(
    () => tasks.filter((task) => task.status === "COMPLETED").length,
    [tasks],
  );
  const visibleTasks = useMemo(
    () =>
      filter === "ALL" ? tasks : tasks.filter((task) => task.status === filter),
    [filter, tasks],
  );

  async function submitTask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await request<Task>("/tasks", {
        method: "POST",
        body: JSON.stringify({
          title,
          ...(description ? { description } : {}),
        }),
      });
      setTitle("");
      setDescription("");
      setNotice("Tarefa adicionada ao seu dia.");
      await loadTasks();
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : "Não foi possível criar a tarefa.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function updateStatus(task: Task, status: TaskStatus) {
    setError("");
    try {
      await request<Task>(`/tasks/${task.id}`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      await loadTasks();
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : "Não foi possível atualizar a tarefa.",
      );
    }
  }

  async function saveTitle(task: Task, newTitle: string) {
    if (!newTitle.trim() || newTitle === task.title) {
      setEditing(null);
      return;
    }
    try {
      await request<Task>(`/tasks/${task.id}`, {
        method: "PATCH",
        body: JSON.stringify({ title: newTitle }),
      });
      setEditing(null);
      await loadTasks();
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : "Não foi possível editar a tarefa.",
      );
    }
  }

  async function removeTask(task: Task) {
    try {
      await request<void>(`/tasks/${task.id}`, { method: "DELETE" });
      await loadTasks();
      setNotice("Tarefa removida.");
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : "Não foi possível remover a tarefa.",
      );
    }
  }

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="/" aria-label="Ritmo início">
          <span className="brand-mark">r</span> ritmo
        </a>
        <div className="side-label">ESPAÇO DE TRABALHO</div>
        <div className="side-current">
          <span className="side-icon">◷</span>
          <span>Meu dia</span>
          <span className="side-count">{tasks.length}</span>
        </div>
        <div className="sidebar-bottom">
          <div className="sidebar-tip">
            <span className="tip-star">✳</span>
            <p>
              Pequenos passos
              <br />
              também movem você.
            </p>
          </div>
          <div className="profile">
            <div className="avatar">{(email?.[0] ?? "U").toUpperCase()}</div>
            <div className="profile-copy">
              <strong>{email?.split("@")[0]}</strong>
              <span>Plano pessoal</span>
            </div>
            <button
              className="icon-button"
              onClick={() => void signOut()}
              title="Sair"
              aria-label="Sair da conta"
            >
              ↗
            </button>
          </div>
        </div>
      </aside>
      <section className="main-panel">
        <header className="topbar">
          <div className="breadcrumb">
            Seu espaço <span>/</span> <strong>Meu dia</strong>
          </div>
          <div className="topbar-date">
            <span className="date-mark">◷</span>{" "}
            {new Intl.DateTimeFormat("pt-BR", {
              weekday: "long",
              day: "numeric",
              month: "long",
            }).format(new Date())}
          </div>
        </header>
        <div className="board-content">
          <div className="welcome-row">
            <div>
              <span className="eyebrow">VISÃO GERAL</span>
              <h1>
                Seu dia, no <em>seu ritmo.</em>
              </h1>
              <p className="muted">
                Um pouco de foco faz um dia inteiro de diferença.
              </p>
            </div>
            <div className="progress-card">
              <div className="progress-ring">
                <span>
                  {tasks.length
                    ? Math.round((completedCount / tasks.length) * 100)
                    : 0}
                  <small>%</small>
                </span>
              </div>
              <div>
                <strong>Bom trabalho</strong>
                <span>
                  {completedCount} de {tasks.length} concluídas
                </span>
              </div>
            </div>
          </div>

          <form className="composer" onSubmit={submitTask}>
            <div className="composer-icon">＋</div>
            <div className="composer-fields">
              <input
                aria-label="Título da tarefa"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="O que você precisa fazer?"
                maxLength={200}
                required
              />
              <input
                aria-label="Descrição da tarefa"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Adicione uma descrição (opcional)"
                maxLength={1000}
              />
            </div>
            <button
              className="button button-primary add-button"
              type="submit"
              disabled={busy || !title.trim()}
            >
              {busy ? "Adicionando..." : "Adicionar"} <span>↗</span>
            </button>
          </form>

          <div className="list-heading">
            <div>
              <h2>
                Suas tarefas <span>{visibleTasks.length}</span>
              </h2>
              <p>Cuide de uma coisa de cada vez.</p>
            </div>
            <div className="filters" role="group" aria-label="Filtrar tarefas">
              {filters.map((item) => (
                <button
                  key={item.value}
                  className={filter === item.value ? "filter active" : "filter"}
                  onClick={() => setFilter(item.value)}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {error && (
            <div role="alert" className="alert board-alert">
              {error}
            </div>
          )}
          {notice && (
            <div role="status" className="notice">
              {notice}
              <button onClick={() => setNotice("")} aria-label="Fechar aviso">
                ×
              </button>
            </div>
          )}

          {visibleTasks.length === 0 ? (
            <div className="empty-state">
              <div className="empty-art">
                <span>✳</span>
                <i />
                <b />
              </div>
              <h3>
                {filter === "ALL"
                  ? "Seu espaço está aberto."
                  : "Nada por aqui ainda."}
              </h3>
              <p>
                {filter === "ALL"
                  ? "Adicione uma tarefa e comece com um pequeno passo."
                  : "Experimente outro filtro ou crie uma nova tarefa."}
              </p>
            </div>
          ) : (
            <div className="task-list">
              {visibleTasks.map((task) => (
                <article
                  className={`task-row ${task.status === "COMPLETED" ? "task-done" : ""}`}
                  key={task.id}
                >
                  <button
                    className={`task-check ${task.status === "COMPLETED" ? "checked" : ""}`}
                    aria-label={`${task.status === "COMPLETED" ? "Reabrir" : "Concluir"} ${task.title}`}
                    onClick={() =>
                      void updateStatus(
                        task,
                        task.status === "COMPLETED" ? "PENDING" : "COMPLETED",
                      )
                    }
                  >
                    {task.status === "COMPLETED" ? "✓" : ""}
                  </button>
                  <div className="task-copy">
                    {editing === task.id ? (
                      <input
                        autoFocus
                        defaultValue={task.title}
                        aria-label="Editar título"
                        onBlur={(e) => void saveTitle(task, e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") e.currentTarget.blur();
                          if (e.key === "Escape") setEditing(null);
                        }}
                      />
                    ) : (
                      <button
                        className="task-title"
                        onClick={() => setEditing(task.id)}
                        title="Clique para editar"
                      >
                        {task.title}
                      </button>
                    )}
                    {task.description && <p>{task.description}</p>}
                  </div>
                  <select
                    aria-label={`Status: ${task.title}`}
                    value={task.status}
                    onChange={(e) =>
                      void updateStatus(task, e.target.value as TaskStatus)
                    }
                  >
                    {Object.entries(statusLabels).map(([value, label]) => (
                      <option value={value} key={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                  <span className="task-date">
                    {formatDate(task.createdAt)}
                  </span>
                  <button
                    className="delete-button"
                    onClick={() => void removeTask(task)}
                    aria-label={`Excluir ${task.title}`}
                    title="Excluir tarefa"
                  >
                    ×
                  </button>
                </article>
              ))}
            </div>
          )}
          <footer className="board-footer">
            <span>
              feito com calma <b>✳</b>
            </span>
            <span>Seu ritmo também é progresso.</span>
          </footer>
        </div>
      </section>
    </main>
  );
}
