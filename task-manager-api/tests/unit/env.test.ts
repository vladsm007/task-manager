describe("environment configuration", () => {
  it.each(["JWT_ACCESS_SECRET", "JWT_REFRESH_SECRET"])("fails when %s is missing", (secretName) => {
    const previousValue = process.env[secretName];
    delete process.env[secretName];
    try {
      jest.isolateModules(() => {
        expect(() => require("../../src/config/env")).toThrow(`${secretName} must be configured`);
      });
    } finally {
      if (previousValue !== undefined) {
        process.env[secretName] = previousValue;
      }
    }
  });
});
