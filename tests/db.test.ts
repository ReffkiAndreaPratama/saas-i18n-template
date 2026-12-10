import { beforeEach, describe, expect, it } from "vitest";
import * as db from "../src/lib/db";

beforeEach(() => {
  db.closeDbForTests();
  process.env.DATABASE_PATH = ":memory:";
});

function createTestUser(email = "person@example.com") {
  return db.createUser({ name: "Test Person", email, passwordHash: "hash" });
}

describe("SQLite persistence", () => {
  it("creates users, strips password hashes, and enforces normalized unique email", () => {
    const user = createTestUser("Person@Example.com");
    expect(user.email).toBe("person@example.com");
    expect(user).not.toHaveProperty("password_hash");
    expect(db.findUserByEmail("PERSON@example.com")?.id).toBe(user.id);
    expect(() => createTestUser("person@example.com")).toThrow();
  });

  it("creates and updates projects only for the owning user", () => {
    const owner = createTestUser();
    const other = createTestUser("other@example.com");
    const project = db.createProject(owner.id, { name: "Original", description: "Before", status: "planned" });

    expect(db.listProjects(owner.id)).toHaveLength(1);
    expect(db.listProjects(other.id)).toHaveLength(0);
    expect(db.findProject(other.id, project.id)).toBeNull();

    expect(db.updateProject(other.id, project.id, { name: "Stolen" })).toBeNull();
    const updated = db.updateProject(owner.id, project.id, { name: "After", status: "completed" });
    expect(updated?.name).toBe("After");
    expect(updated?.status).toBe("completed");
    expect(updated?.description).toBe("Before");
    expect(db.deleteProject(other.id, project.id)).toBe(false);
    expect(db.deleteProject(owner.id, project.id)).toBe(true);
  });

  it("creates, updates, reads, and deletes customers per user", () => {
    const owner = createTestUser();
    const other = createTestUser("other@example.com");
    const customer = db.createCustomer(owner.id, { name: "Acme", email: "acme@example.com", company: "Acme", phone: "123" });

    expect(db.listCustomers(owner.id)).toHaveLength(1);
    expect(db.listCustomers(other.id)).toHaveLength(0);
    expect(db.updateCustomer(other.id, customer.id, { name: "Nope" })).toBeNull();
    expect(db.updateCustomer(owner.id, customer.id, { company: "Acme Corp" })?.company).toBe("Acme Corp");
    expect(db.deleteCustomer(other.id, customer.id)).toBe(false);
    expect(db.deleteCustomer(owner.id, customer.id)).toBe(true);
  });

  it("persists settings and real dashboard data + activity", () => {
    const user = createTestUser();
    db.createProject(user.id, { name: "Active", status: "active" });
    db.createProject(user.id, { name: "Done", status: "completed" });
    db.createProject(user.id, { name: "Plan", status: "planned" });
    db.createCustomer(user.id, { name: "Customer" });
    db.logActivity(user.id, "project.created", "Project created");
    db.updateSettings(user.id, { locale: "id", theme: "dark", notifications: false });

    const dashboard = db.getDashboard(user.id);
    expect(dashboard.stats).toEqual({ projects: 3, customers: 1, activeProjects: 1, completedProjects: 1 });
    expect(dashboard.activity[0]?.message).toBe("Project created");
    expect(db.getSettings(user.id)).toMatchObject({ locale: "id", theme: "dark", notifications: false });
  });

  it("creates single-use unexpired password reset tokens", () => {
    const user = createTestUser();
    const tokenHash = hash("reset-token");
    db.insertPasswordReset({ tokenHash, userId: user.id, expiresAt: Date.now() + 60_000 });
    expect(db.consumePasswordReset(tokenHash)?.id).toBe(user.id);
    expect(db.consumePasswordReset(tokenHash)).toBeNull();
  });

  it("rejects expired reset tokens", () => {
    const user = createTestUser();
    const tokenHash = hash("expired-reset-token");
    db.insertPasswordReset({ tokenHash, userId: user.id, expiresAt: Date.now() - 1 });
    expect(db.consumePasswordReset(tokenHash)).toBeNull();
  });
});

function hash(value: string) {
  // The token hashing itself is tested in auth.test.ts; this just creates a unique stored digest.
  return Buffer.from(value).toString("hex");
}
