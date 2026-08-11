import {
  describe,
  expect,
  test,
  vi,
} from "vitest";

import Url from "../src/models/Url.js";
import { createShortUrl } from "../src/services/url.service.js";

vi.mock("../src/models/Url.js");

describe("createShortUrl", () => {
  test("should reject an expired expiration date", async () => {
    const expiredDate = new Date(
      Date.now() - 60 * 1000
    ).toISOString();

    await expect(
      createShortUrl(
        "https://example.com",
        "some-user-id",
        expiredDate
      )
    ).rejects.toThrow(
      "Expiration date must be a valid future date"
    );
  });

  test("should return existing active URL instead of creating a new one", async () => {
    const existingUrl = {
      _id: "existing-url-id",
      originalUrl: "https://example.com",
      shortCode: "abc123",
      user: "user123",
      expiresAt: null,
    };

    Url.findOne.mockResolvedValue(existingUrl);

    const result = await createShortUrl(
      "https://example.com",
      "user123"
    );

    expect(result).toEqual(existingUrl);

    expect(Url.findOne).toHaveBeenCalledWith({
      originalUrl: "https://example.com",
      user: "user123",
    });

    expect(Url.create).not.toHaveBeenCalled();
  });
});