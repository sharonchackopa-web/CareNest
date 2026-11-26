const { test } = require("node:test");
const assert = require("node:assert/strict");
const { createAppointment } = require("../controllers/appointmentController");
const { protect, requireRole } = require("../middleware/authmiddleware");

process.env.JWT_SECRET = process.env.JWT_SECRET || "test-only-secret";

function createResponse() {
  return {
    statusCode: 200,
    body: undefined,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };
}

test("appointment creation rejects malformed doctor IDs before database access", async () => {
  const response = createResponse();
  await createAppointment({ body: { doctorId: "not-an-id" }, user: { id: "patient-id" } }, response);
  assert.equal(response.statusCode, 400);
  assert.equal(response.body.message, "Choose a valid doctor.");
});

test("appointment creation rejects invalid dates before database access", async () => {
  const response = createResponse();
  await createAppointment({
    body: { doctorId: "507f1f77bcf86cd799439011", date: "2030-02-30", time: "09:00", visitType: "In person" },
    user: { id: "507f1f77bcf86cd799439012" },
  }, response);
  assert.equal(response.statusCode, 400);
  assert.equal(response.body.message, "Choose a valid future appointment date.");
});

test("protected routes reject requests without a bearer token", async () => {
  const response = createResponse();
  let nextCalled = false;
  await protect({ headers: {} }, response, () => { nextCalled = true; });
  assert.equal(response.statusCode, 401);
  assert.equal(nextCalled, false);
});

test("role guard rejects users outside the allowed roles", () => {
  const response = createResponse();
  let nextCalled = false;
  requireRole("doctor")({ user: { role: "patient" } }, response, () => { nextCalled = true; });
  assert.equal(response.statusCode, 403);
  assert.equal(nextCalled, false);
});
