import AxeBuilder from "@axe-core/playwright";
import { randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

import { test, expect } from "@playwright/test";

const fixtureScript = fileURLToPath(
  new URL("../../backend/tests/e2e-server.mjs", import.meta.url),
);

function fixtureCommand(command, runId) {
  execFileSync(
    process.execPath,
    [fixtureScript, command, runId],
    { stdio: "inherit" },
  );
}

async function login(page, email, password) {
  await page.goto("/login");

  await page.getByLabel(/^email address/i).fill(email);
  await page.locator('input[name="password"]').pressSequentially(password);

  await page.getByRole("button", {
    name: /^sign in$/i,
  }).click();
}

async function signOut(page) {
  const header = page.getByRole("banner");

  await header.getByRole("button", {
    name: "Account",
    exact: true,
  }).click();

  await header.getByRole("button", {
    name: "Sign out",
    exact: true,
  }).click();

  await expect(page).toHaveURL(/\/login$/);
}

async function auditResponsiveLayout(page, name, testInfo) {
  const original = page.viewportSize();

  const viewports = [
    { width: 320, height: 568 },
    { width: 375, height: 812 },
    { width: 768, height: 1024 },
    { width: 1024, height: 768 },
    { width: 1440, height: 900 },
    { width: 1920, height: 1080 },
  ];

  const results = [];

  try {
    for (const viewport of viewports) {
      await page.setViewportSize(viewport);

      await page.evaluate(async () => {
        await document.fonts.ready;

        await new Promise((resolve) => {
          requestAnimationFrame(() => {
            requestAnimationFrame(resolve);
          });
        });
      });

      const result = await page.evaluate(() => {
        const viewportWidth =
          document.documentElement.clientWidth;

        const documentWidth =
          document.documentElement.scrollWidth;

        return {
          viewportWidth,
          documentWidth,
          overflow: Math.max(
            0,
            documentWidth - viewportWidth,
          ),
        };
      });

      results.push({
        ...viewport,
        ...result,
      });

      console.log(
        `[Responsive] ${name} ${viewport.width}px: ` +
        `${result.overflow}px overflow`,
      );

      expect.soft(
        result.overflow,
        `${name} at ${viewport.width}px has horizontal overflow`,
      ).toBeLessThanOrEqual(1);
    }
  } finally {
    if (original) {
      await page.setViewportSize(original);
    }

    await testInfo.attach(`responsive-${name}.json`, {
      body: JSON.stringify(results, null, 2),
      contentType: "application/json",
    });
  }
}

async function auditAccessibility(page, name, testInfo) {
  await auditResponsiveLayout(page, name, testInfo);
  const results = await new AxeBuilder({ page })
    .withTags([
      "wcag2a",
      "wcag2aa",
      "wcag21a",
      "wcag21aa",
    ])
    .analyze();

  await testInfo.attach(`accessibility-${name}.json`, {
    body: JSON.stringify(results, null, 2),
    contentType: "application/json",
  });

  const violations = results.violations.map((violation) => ({
    id: violation.id,
    impact: violation.impact,
    description: violation.description,
    elements: violation.nodes.map((node) => ({
      target: node.target,
      summary: node.failureSummary,
    })),
  }));

  console.log(
    `[Accessibility] ${name}: ${violations.length} violations`,
  );

  expect.soft(
    violations,
    `Accessibility violations on ${name}`,
  ).toEqual([]);
}

async function expectNoOverflow(page) {
  await expect.poll(async () => {
    return page.evaluate(() =>
      document.documentElement.scrollWidth -
      window.innerWidth,
    );
  }).toBeLessThanOrEqual(1);
}

test("complete administrator and customer booking lifecycle", async ({
  page,
  request,
}, testInfo) => {
  const runId = randomUUID();

  const adminEmail = `e2e-admin-${runId}@example.test`;
  const customerEmail = `e2e-customer-${runId}@example.test`;

  const password = `Ticketly-Test-${runId}`;

  const eventCode = `E2E-${runId.toUpperCase()}`;
  const eventName = `E2E Music ${runId.slice(0, 8)}`;

  const startsAt =
    new Date(Date.now() + 7 * 86400000)
      .toISOString()
      .slice(0, 10) + "T18:00";

  function adminCard() {
    return page.getByRole("article", {
      name: `Manage ${eventName}`,
      exact: true,
    });
  }

  function bookingCard() {
    return page.getByRole("article").filter({
      has: page.getByRole("heading", {
        name: eventName,
        exact: true,
      }),
    });
  }

  try {
    await test.step("Prepare an isolated administrator", async () => {
      const response = await request.post("/api/auth/register", {
        data: {
          name: "E2E Administrator",
          email: adminEmail,
          password,
        },
      });

      expect(response.status()).toBe(201);

      fixtureCommand("promote", runId);
    });

    await test.step("Administrator creates an event", async () => {
      await page.goto("/login");
      await auditAccessibility(page, "login", testInfo);

      await login(page, adminEmail, password);

      await expect(page).toHaveURL(/\/admin$/);

      await expect(page.getByRole("heading", {
        name: "Administrator dashboard",
      })).toBeVisible();

      await page.getByRole("button", {
        name: /^create event$/i,
      }).click();

      await auditAccessibility(page, "event-creation", testInfo);

      await page.getByLabel(/^event code/i).fill(eventCode);
      await page.getByLabel(/^event name/i).fill(eventName);
      await page.getByLabel(/^venue/i).fill("Pune");
      await page.getByLabel(/^category/i).fill("Music");

      await page.getByLabel(/^start date and time/i)
        .fill(startsAt);

      await page.getByLabel(/^ticket price/i).fill("500");
      await page.getByLabel(/^available seats/i).fill("5");

      await page.getByRole("button", {
        name: /^save event$/i,
      }).click();

      await expect(page.getByText(
        "Event created successfully.",
        { exact: true },
      )).toBeVisible();

      await expect(adminCard()).toContainText(
        "5 available seats",
      );

      await expectNoOverflow(page);
      await auditAccessibility(page, "admin-dashboard", testInfo);

      await signOut(page);
    });

    await test.step("Customer registers and discovers the event", async () => {
      await page.goto("/register");
      await auditAccessibility(page, "registration", testInfo);

      await page.getByLabel(/^full name/i)
        .fill("E2E Customer");

      await page.getByLabel(/^email address/i)
        .fill(customerEmail);

      await page.locator('input[name="password"]').pressSequentially(password);

      await page.locator('input[name="confirmPassword"]')
        .pressSequentially(password);

      await page.getByRole("button", {
        name: /^create account$/i,
      }).click();

      await expect(page).toHaveURL(/\/events$/);

      await page.getByLabel(/^event name/i)
        .fill(eventName);

      await page.getByRole("button", {
        name: /^search events$/i,
      }).click();

      await expect(page.getByRole("heading", {
        name: eventName,
        exact: true,
      })).toBeVisible();

      await expectNoOverflow(page);

      await auditAccessibility(page, "event-discovery", testInfo);

      if (testInfo.project.name === "mobile-chromium") {
        await page.getByRole("button", {
          name: "Toggle navigation",
        }).click();

        await expect(page.getByRole("navigation", {
          name: "Primary navigation",
        }).getByRole("link", {
          name: "My bookings",
          exact: true,
        })).toBeVisible();

        await page.getByRole("button", {
          name: "Toggle navigation",
        }).click();
      }
    });

    await test.step("Customer books two tickets", async () => {
      await page.getByRole("button", {
        name: `View event: ${eventName}`,
        exact: true,
      }).click();

      await page.getByLabel(/^ticket quantity/i).fill("2");

      await auditAccessibility(page, "event-details", testInfo);

      await expect(page.getByText("₹1,000", {
        exact: true,
      })).toBeVisible();

      await page.getByRole("button", {
        name: /^book tickets$/i,
      }).click();

      await expect(page.getByRole("heading", {
        name: /booking confirmed/i,
      })).toBeVisible();

      await auditAccessibility(page, "booking-confirmation", testInfo);

      await page.goto("/bookings");

      await expect(bookingCard()).toContainText("₹1,000");

      await auditAccessibility(page, "booking-history", testInfo);

      await page.reload();

      await expect(bookingCard()).toBeVisible();

      await page.goto("/admin");

      await expect(page).toHaveURL(/\/events$/);

      await signOut(page);
    });

    await test.step("Administrator verifies and updates inventory", async () => {
      await login(page, adminEmail, password);

      await expect(adminCard()).toContainText(
        "3 available seats",
      );

      await adminCard().getByRole("button", {
        name: /^add seats$/i,
      }).click();

      await page.getByLabel(/^additional seats/i).fill("10");

      await page.getByRole("button", {
        name: /^confirm seat addition$/i,
      }).click();

      await expect(adminCard()).toContainText(
        "13 available seats",
      );

      await adminCard().getByRole("button", {
        name: /^edit event$/i,
      }).click();

      await page.getByLabel(/^ticket price/i).fill("600");

      await page.getByRole("button", {
        name: /^save event$/i,
      }).click();

      await expect(page.getByText(
        "Event updated successfully.",
        { exact: true },
      )).toBeVisible();

      await expect(adminCard()).toContainText("₹600");

      await signOut(page);
    });

    await test.step("Customer cancels and retains historical pricing", async () => {
      await login(page, customerEmail, password);

      await expect(page).toHaveURL(/\/events$/);

      await page.goto("/bookings");

      await expect(bookingCard()).toContainText("₹1,000");

      await bookingCard().getByRole("button", {
        name: /^cancel booking$/i,
      }).click();

      await page.getByRole("button", {
        name: /^confirm cancellation$/i,
      }).click();

      await expect(page.getByText(
        "Booking cancelled successfully.",
        { exact: true },
      )).toBeVisible();

      await expect(bookingCard()).toContainText("₹1,000");

      await expect(bookingCard().getByRole("button", {
        name: /^cancel booking$/i,
      })).toHaveCount(0);

      await expectNoOverflow(page);

      await signOut(page);
    });

    await test.step("Verify restored inventory and deletion protection", async () => {
      await login(page, adminEmail, password);

      await expect(adminCard()).toContainText(
        "15 available seats",
      );

      await adminCard().getByRole("button", {
        name: /^delete event$/i,
      }).click();

      await page.getByRole("button", {
        name: /^confirm deletion$/i,
      }).click();

      await expect(page.getByRole("alert"))
        .toContainText("Event has existing bookings");

      await expect(adminCard()).toBeVisible();

      await signOut(page);

      await page.goto("/bookings");

      await expect(page).toHaveURL(/\/login$/);
    });
  } finally {
    fixtureCommand("cleanup", runId);
  }
});
