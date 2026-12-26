import test from "node:test";
import assert from "node:assert/strict";
import { validCode, saveMeetingActivity } from "./services/meeting.service.js";
import { Meeting } from "./models/meeting.model.js";
import { requireAuth } from "./middlewares/auth.middleware.js";
import { presentMeeting } from "./presenters/meeting.presenter.js";
import { register, login, googleLogin } from "./controllers/userController.js";

test("meeting links accept existing and new IDs but reject routes and malformed inputs", () => {
  for (const code of ["XYZabc123", "734d33ad-18bc-401e"])
    assert.equal(validCode(code), true);
  for (const code of [
    "history",
    "home",
    "auth",
    "landing",
    "a/b",
    "",
    null,
    {},
  ])
    assert.equal(validCode(code), false);
});

test("rejoining preserves the host's title and updates only this user's history", async (t) => {
  t.mock.method(Meeting, "findOne", async () => ({
    meetingTitle: "Design review",
    createdByName: "Ali",
    createdByEmail: "ali@example.org",
  }));
  t.mock.method(Meeting, "findOneAndUpdate", async (query, update) => {
    assert.deepEqual(query, { user_id: "bob", meetingCode: "ABC123" });
    assert.deepEqual(Object.keys(update.$set), ["lastJoinedAt"]);
    assert.equal(update.$setOnInsert.meetingTitle, "Design review");
    assert.equal(update.$setOnInsert.createdByName, "Ali");
    assert.ok(
      !JSON.stringify(presentMeeting(update.$setOnInsert)).includes(
        "ali@example.org",
      ),
    );
  });
  await saveMeetingActivity(
    { _id: "bob" },
    { meeting_code: "ABC123", meeting_title: "ABC123" },
  );
});

test("invalid input never reaches the database", async () => {
  const res = {
    status(code) {
      return { json: () => code };
    },
  };
  assert.equal(await login({ body: {} }, res), 400);
  assert.equal(
    await register(
      { body: { email: "hello", name: "Test", password: "123" } },
      res,
    ),
    400,
  );
  assert.equal(
    await requireAuth({ headers: {}, body: { token: {} } }, res),
    401,
  );
  await assert.rejects(saveMeetingActivity({}, { meeting_code: {} }), {
    statusCode: 400,
  });
});

test("malformed Google credentials are rejected before account lookup", async () => {
  const res = { status: (code) => ({ json: () => code }) };
  for (const credential of ["", "invalid", {}, null]) {
    assert.equal(await googleLogin({ body: { credential } }, res), 401);
  }
});
