import { z } from 'zod';

export const messageRequestSchema = z.object({
  sessionId: z.string().uuid('sessionId must be a valid UUID.'),
  message: z
    .string({
      required_error: 'message must be provided as a string.',
      invalid_type_error: 'message must be a string.',
    })
    .max(4000, 'message must not exceed 4000 characters.'),
});

export const solutionRequestSchema = z.object({
  sessionId: z.string().uuid('sessionId must be a valid UUID.'),
});

export function validateBody(schema) {
  return (req, res, next) => {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: parsed.error.issues[0]?.message || 'Invalid request payload.',
          details: parsed.error.issues.map((issue) => ({
            path: issue.path.join('.'),
            message: issue.message,
          })),
        },
      });
    }
    req.validatedBody = parsed.data;
    return next();
  };
}
