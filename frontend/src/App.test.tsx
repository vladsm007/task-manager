import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import App from "./App";

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("frontend flow", () => {
  beforeEach(() => {
    cleanup();
    sessionStorage.clear();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("signs in and automatically refreshes an expired access token", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        jsonResponse({
          accessToken: "access-old",
          refreshToken: "refresh-old",
        }),
      )
      .mockResolvedValueOnce(
        jsonResponse({ error: { message: "Expired" } }, 401),
      )
      .mockResolvedValueOnce(
        jsonResponse({
          accessToken: "access-new",
          refreshToken: "refresh-new",
        }),
      )
      .mockResolvedValueOnce(jsonResponse([]));
    vi.stubGlobal("fetch", fetchMock);

    render(<App />);
    fireEvent.change(screen.getByLabelText("E-mail"), {
      target: { value: "demo@example.com" },
    });
    fireEvent.change(screen.getByLabelText("Senha"), {
      target: { value: "password123" },
    });
    fireEvent.click(screen.getByRole("button", { name: /entrar/i }));

    await screen.findByText("Seu dia, no");
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(4));
    expect(fetchMock.mock.calls[2][0]).toBe("/auth/refresh");
    expect(fetchMock.mock.calls[3][1].headers.Authorization).toBe(
      "Bearer access-new",
    );
    expect(sessionStorage.getItem("ritmo.refreshToken")).toBe("refresh-new");
  });

  it("shows a clear authentication error", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValueOnce(
          jsonResponse({ error: { message: "Credenciais inválidas" } }, 401),
        ),
    );
    render(<App />);
    fireEvent.change(screen.getByLabelText("E-mail"), {
      target: { value: "demo@example.com" },
    });
    fireEvent.change(screen.getByLabelText("Senha"), {
      target: { value: "wrongpass" },
    });
    fireEvent.click(screen.getByRole("button", { name: /entrar/i }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Credenciais inválidas",
    );
  });

  it("creates, completes, and deletes tasks through the API", async () => {
    const firstTask = {
      id: "task-1",
      title: "Ler capítulo",
      description: "Antes do almoço",
      status: "PENDING",
      createdAt: "2026-12-11T12:00:00.000Z",
      updatedAt: "2026-12-11T12:00:00.000Z",
    };
    const newTask = { ...firstTask, id: "task-2", title: "Fazer caminhada" };
    const completedTask = { ...firstTask, status: "COMPLETED" };
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        jsonResponse({ accessToken: "access", refreshToken: "refresh" }),
      )
      .mockResolvedValueOnce(jsonResponse([firstTask]))
      .mockResolvedValueOnce(jsonResponse(newTask, 201))
      .mockResolvedValueOnce(jsonResponse([firstTask, newTask]))
      .mockResolvedValueOnce(jsonResponse(completedTask))
      .mockResolvedValueOnce(jsonResponse([completedTask, newTask]))
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
      .mockResolvedValueOnce(jsonResponse([completedTask]));
    vi.stubGlobal("fetch", fetchMock);

    render(<App />);
    fireEvent.change(screen.getByLabelText("E-mail"), {
      target: { value: "demo@example.com" },
    });
    fireEvent.change(screen.getByLabelText("Senha"), {
      target: { value: "password123" },
    });
    fireEvent.click(screen.getByRole("button", { name: /entrar/i }));

    expect(await screen.findByText("Ler capítulo")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Título da tarefa"), {
      target: { value: "Fazer caminhada" },
    });
    fireEvent.click(screen.getByRole("button", { name: /adicionar/i }));
    expect(await screen.findByText("Fazer caminhada")).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: "Concluir Ler capítulo" }),
    );
    await screen.findByRole("button", { name: "Reabrir Ler capítulo" });
    fireEvent.click(
      screen.getByRole("button", { name: "Excluir Fazer caminhada" }),
    );
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(8));

    expect(fetchMock.mock.calls[2][0]).toBe("/tasks");
    expect(fetchMock.mock.calls[4][0]).toBe("/tasks/task-1");
    expect(fetchMock.mock.calls[6][0]).toBe("/tasks/task-2");
  });

  it("keeps the completion progress based on all tasks while filtering the list", async () => {
    const tasks = [
      {
        id: "task-done",
        title: "Feita",
        description: null,
        status: "COMPLETED",
        createdAt: "2026-12-11T12:00:00.000Z",
        updatedAt: "2026-12-11T12:00:00.000Z",
      },
      {
        id: "task-pending",
        title: "A fazer",
        description: null,
        status: "PENDING",
        createdAt: "2026-12-11T12:00:00.000Z",
        updatedAt: "2026-12-11T12:00:00.000Z",
      },
    ];
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValueOnce(
          jsonResponse({ accessToken: "access", refreshToken: "refresh" }),
        )
        .mockResolvedValueOnce(jsonResponse(tasks)),
    );

    render(<App />);
    fireEvent.change(screen.getByLabelText("E-mail"), {
      target: { value: "demo@example.com" },
    });
    fireEvent.change(screen.getByLabelText("Senha"), {
      target: { value: "password123" },
    });
    fireEvent.click(screen.getByRole("button", { name: /entrar/i }));

    expect(await screen.findByText("1 de 2 concluídas")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Concluídas" }));
    expect(
      screen.getByRole("heading", { name: "Suas tarefas 1" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Feita" })).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "A fazer" }),
    ).not.toBeInTheDocument();
    expect(screen.getByText("1 de 2 concluídas")).toBeInTheDocument();
  });

  it("registers an account and revokes its session when signing out", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        jsonResponse({ id: "user-1", email: "new@example.com" }, 201),
      )
      .mockResolvedValueOnce(
        jsonResponse({ accessToken: "access", refreshToken: "refresh" }),
      )
      .mockResolvedValueOnce(jsonResponse([]))
      .mockResolvedValueOnce(new Response(null, { status: 204 }));
    vi.stubGlobal("fetch", fetchMock);

    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "Criar conta" }));
    fireEvent.change(screen.getByLabelText("E-mail"), {
      target: { value: "new@example.com" },
    });
    fireEvent.change(screen.getByLabelText("Senha"), {
      target: { value: "password123" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Criar conta" }));

    await screen.findByText("Seu espaço está aberto.");
    fireEvent.click(screen.getByRole("button", { name: "Sair da conta" }));
    await screen.findByRole("heading", { name: "Entre no seu espaço" });
    expect(fetchMock).toHaveBeenCalledTimes(4);
    expect(sessionStorage.getItem("ritmo.refreshToken")).toBeNull();
  });
});
