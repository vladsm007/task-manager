import { ZodError, z } from "zod";
import { ApiError, errorMiddleware } from "../../src/middleware/error";

describe("error middleware", () => {
  it("formats API errors", () => {
    const json = jest.fn();
    const status = jest.fn(() => ({ json }));
    errorMiddleware(
      new ApiError(404, "NOT_FOUND", "Missing"),
      {} as never,
      { status } as never,
      jest.fn()
    );
    expect(status).toHaveBeenCalledWith(404);
  });
  it("formats Zod errors", () => {
    let zodError: ZodError | undefined;
    try {
      z.string().parse(123);
    } catch (error) {
      zodError = error as ZodError;
    }
    const json = jest.fn();
    const status = jest.fn(() => ({ json }));
    errorMiddleware(zodError, {} as never, { status } as never, jest.fn());
    expect(status).toHaveBeenCalledWith(422);
  });
  it("formats unexpected errors", () => {
    const json = jest.fn();
    const status = jest.fn(() => ({ json }));
    const spy = jest.spyOn(console, "error").mockImplementation();
    errorMiddleware(new Error("boom"), {} as never, { status } as never, jest.fn());
    expect(status).toHaveBeenCalledWith(500);
    spy.mockRestore();
  });
});
