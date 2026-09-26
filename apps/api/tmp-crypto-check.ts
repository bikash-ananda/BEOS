import { PasswordService } from "./src/auth/password.service";

async function main(): Promise<void> {
  console.log("RESOLVED >>>", require.resolve("argon2"));

  const service = new PasswordService();
  const hash = await service.hash("test-password-123");

  console.log("HASH_PREFIX >>>", hash.slice(0, 31));
  console.log(
    "VERIFY_CORRECT >>>",
    await service.verify(hash, "test-password-123"),
  );
  console.log("VERIFY_WRONG >>>", await service.verify(hash, "wrong-password"));
}

void main().catch((error: unknown) => {
  console.error("FAILED >>>", error);
  process.exitCode = 1;
});
