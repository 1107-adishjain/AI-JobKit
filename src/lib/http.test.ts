import { readJson } from "./http";

describe("readJson", () => {
  test("parses JSON", async () => {
    expect(await readJson(new Response('{"a":1}'))).toEqual({ a: 1 });
  });
  test("turns an HTML error page into a friendly error", async () => {
    const out = await readJson(new Response("<!DOCTYPE html><h1>500</h1>", { status: 500 }));
    expect(out.error).toBe("Something went wrong on our side. Please try again in a moment.");
  });
});
