import { expect, test } from "@playwright/test";

test("shows password recovery and submits the password sign-in journey", async ({
  page,
}) => {
  await page.goto("/login");
  await expect(
    page.getByRole("heading", { name: "Welcome back." }),
  ).toBeVisible();

  await expect(
    page.getByRole("link", { name: "Forgot password?" }),
  ).toHaveAttribute("href", "/forgot-password");

  const loginRequest = page.waitForRequest((request) =>
    request.url().endsWith("/api/v1/auth/login"),
  );
  await page.route("**/api/v1/auth/login", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        user: {
          id: "browser-user",
          email: "engineer@example.test",
          fullName: "Browser Engineer",
          permissions: [],
          roles: [],
        },
      }),
    });
  });

  await page.getByLabel("Email address").fill("engineer@example.test");
  await page.getByLabel("Password").fill("valid-password");
  await page.getByRole("button", { name: "Sign in securely" }).click();

  const request = await loginRequest;
  expect(request.postDataJSON()).toEqual({
    email: "engineer@example.test",
    password: "valid-password",
  });
});

test("uses email verification instead of password sign-in for Super Admin", async ({
  page,
}) => {
  let requestedCodeBody: unknown;
  let submittedCodeBody: unknown;
  await page.route("**/api/v1/auth/otp/request", async (route) => {
    requestedCodeBody = route.request().postDataJSON();
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        success: true,
        message: "A sign-in code was sent to your email.",
      }),
    });
  });
  await page.route("**/api/v1/auth/otp/login", async (route) => {
    submittedCodeBody = route.request().postDataJSON();
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        user: {
          id: "browser-admin",
          email: "bikashengineering100@gmail.com",
          fullName: "Browser Administrator",
          permissions: [],
          roles: ["Super Admin"],
        },
      }),
    });
  });

  await page.goto("/login");
  await page.getByLabel("Email address").fill("bikashengineering100@gmail.com");
  await expect(page.getByLabel("Password")).toHaveCount(0);
  await page.getByRole("button", { name: "Email me a sign-in code" }).click();
  await page.getByLabel("6-digit verification code").fill("123456");
  await page.getByRole("button", { name: "Verify and sign in" }).click();

  await expect(page).toHaveURL(/\/dashboard$/);
  expect(requestedCodeBody).toEqual({
    destination: "bikashengineering100@gmail.com",
    type: "EMAIL",
    purpose: "LOGIN",
  });
  expect(submittedCodeBody).toEqual({
    destination: "bikashengineering100@gmail.com",
    otp: "123456",
  });
});
