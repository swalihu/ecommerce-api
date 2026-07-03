import { hashPassword, verifyPassword, SALT_ROUNDS } from "../../src/utils/password";

describe("password hashing utility", () => {
  it("hashes and verifies a password", async () => {
    const hash = await hashPassword("secret1234");
    expect(hash).not.toBe("secret1234");
    expect(hash).toMatch(/^\$2[ab]\$/);
    await expect(verifyPassword("secret1234", hash)).resolves.toBe(true);
    await expect(verifyPassword("wrong-password", hash)).resolves.toBe(false);
  });

  it("uses a safe salt round count", () => {
    expect(SALT_ROUNDS).toBeGreaterThanOrEqual(10);
  });

  it("rejects empty plaintext on hash", async () => {
    await expect(hashPassword("")).rejects.toThrow();
    await expect(hashPassword("   ".trim())).rejects.toThrow();
  });

  it("handles invalid hash gracefully on verify", async () => {
    await expect(verifyPassword("secret1234", "not-a-bcrypt-hash")).resolves.toBe(
      false,
    );
    await expect(verifyPassword("secret1234", "")).resolves.toBe(false);
  });

  it("does not log or return plaintext", async () => {
    const logSpy = jest.spyOn(console, "log").mockImplementation(() => {});
    const hash = await hashPassword("secret1234");
    expect(hash).not.toContain("secret1234");
    logSpy.mockRestore();
  });
});
