import { z } from "zod";

const createUrlSchema = z.object({
  originalUrl: z
    .string()
    .trim()
    .refine(
      (url) => /^https?:\/\/.+/i.test(url),
      {
        message: "URL must start with http:// or https://",
      }
    )
    .refine(
      (url) => {
        try {
          const parsedUrl = new URL(url);

          return (
            (parsedUrl.protocol === "http:" ||
              parsedUrl.protocol === "https:") &&
            parsedUrl.hostname.length > 0
          );
        } catch {
          return false;
        }
      },
      {
        message: "Please provide a valid HTTP or HTTPS URL",
      }
    ),

  expiresAt: z
    .string()
    .datetime({
      message: "Invalid expiration date",
    })
    .optional()
    .nullable(),
});

export { createUrlSchema };