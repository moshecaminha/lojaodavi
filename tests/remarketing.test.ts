import { describe, it, expect, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { dueReminder } from "@/lib/remarketing";

const at = (h: number) => new Date(Date.UTC(2026, 11, 1, 12) - h * 3600_000);
const now = new Date(Date.UTC(2026, 11, 1, 12));

describe("quando mandar o lembrete", () => {
  it("1º lembrete depois de 1 hora", () => {
    expect(dueReminder(at(0.5), 0, now)).toBe(0);
    expect(dueReminder(at(1), 0, now)).toBe(1);
  });
  it("2º lembrete depois de 24 horas, só se o 1º já foi", () => {
    expect(dueReminder(at(5), 1, now)).toBe(0);
    expect(dueReminder(at(24), 1, now)).toBe(2);
    expect(dueReminder(at(30), 0, now)).toBe(1);
  });
  it("no máximo 2 lembretes e nada depois de 7 dias", () => {
    expect(dueReminder(at(48), 2, now)).toBe(0);
    expect(dueReminder(at(24 * 8), 0, now)).toBe(0);
  });
});
