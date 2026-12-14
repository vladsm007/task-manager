import { validateBody, validateParams, validateQuery } from "../../src/middleware/validate";
import { z } from "zod";

describe("validation middleware", () => {
  it("rewrites and validates body", () => {
    const schema = z.object({ name: z.string() });
    const req = { body: { name: "test" } } as any;
    const next = jest.fn();
    validateBody(schema)(req, {} as never, next);
    expect(next).toHaveBeenCalled();
  });
  it("rewrites and validates params", () => {
    const schema = z.object({ id: z.string() });
    const req = { params: { id: "1" } } as any;
    const next = jest.fn();
    validateParams(schema)(req, {} as never, next);
    expect(next).toHaveBeenCalled();
  });
  it("rewrites and validates query", () => {
    const schema = z.object({ status: z.string().optional() });
    const req = { query: { status: "PENDING" } } as any;
    const next = jest.fn();
    validateQuery(schema)(req, {} as never, next);
    expect(next).toHaveBeenCalled();
  });
  it("passes Zod errors to Express", () => {
    const req = { body: {} } as any;
    expect(() =>
      validateBody(z.object({ name: z.string() }))(req, {} as never, jest.fn())
    ).toThrow();
  });
});
