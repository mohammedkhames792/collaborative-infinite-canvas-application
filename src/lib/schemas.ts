import { z } from 'zod';

export const emailSchema = z.string().trim().min(1, 'Email is required').email('Enter a valid email address');
export const passwordSchema = z
  .string()
  .min(8, 'Use at least 8 characters')
  .regex(/[A-Za-z]/, 'Include at least one letter')
  .regex(/\d/, 'Include at least one number');

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Password is required'),
  remember: z.boolean(),
});
export type LoginValues = z.infer<typeof loginSchema>;

export const registerSchema = z
  .object({
    name: z.string().trim().min(2, 'Enter your name'),
    email: emailSchema,
    password: passwordSchema,
    confirm: z.string().min(1, 'Confirm your password'),
    terms: z.boolean().refine((v) => v, 'Please accept the terms to continue'),
  })
  .refine((d) => d.password === d.confirm, { message: 'Passwords do not match', path: ['confirm'] });
export type RegisterValues = z.infer<typeof registerSchema>;

export const forgotSchema = z.object({ email: emailSchema });
export type ForgotValues = z.infer<typeof forgotSchema>;

export const resetSchema = z
  .object({
    code: z.string().trim().min(6, 'Enter the 6-digit code'),
    password: passwordSchema,
    confirm: z.string().min(1, 'Confirm your password'),
  })
  .refine((d) => d.password === d.confirm, { message: 'Passwords do not match', path: ['confirm'] });
export type ResetValues = z.infer<typeof resetSchema>;

export const profileSchema = z.object({
  name: z.string().trim().min(2, 'Enter your name'),
  title: z.string().trim().max(60, 'Keep it under 60 characters'),
  bio: z.string().trim().max(240, 'Keep it under 240 characters'),
});
export type ProfileValues = z.infer<typeof profileSchema>;

export const passwordChangeSchema = z
  .object({
    current: z.string().min(1, 'Enter your current password'),
    next: passwordSchema,
    confirm: z.string().min(1, 'Confirm the new password'),
  })
  .refine((d) => d.next === d.confirm, { message: 'Passwords do not match', path: ['confirm'] });
export type PasswordChangeValues = z.infer<typeof passwordChangeSchema>;

export const inviteSchema = z.object({
  email: emailSchema,
  role: z.enum(['editor', 'viewer']),
});
export type InviteValues = z.infer<typeof inviteSchema>;

const coordinate = z.number().finite().min(-5_000_000).max(5_000_000);
const dimension = z.number().finite().min(0).max(50_000);
const elementType = z.enum(['sticky', 'text', 'rect', 'ellipse', 'diamond', 'triangle', 'arrow', 'line', 'image', 'frame']);
const finiteNum = z.number().finite();

/** Structural check for trusted, locally generated data; the infinite canvas has no import-sized coordinate limits. */
export const storedCanvasSchema = z.object({
  data: z.object({
    elements: z.array(z.object({
      id: z.string().min(1),
      type: elementType,
      x: finiteNum,
      y: finiteNum,
      w: finiteNum.nonnegative(),
      h: finiteNum.nonnegative(),
    })),
    connectors: z.array(z.object({ id: z.string().min(1), from: z.string().min(1), to: z.string().min(1) })).optional(),
    comments: z.array(z.unknown()).optional(),
    viewport: z.object({ x: finiteNum, y: finiteNum, zoom: finiteNum.positive() }).nullable().optional(),
  }),
});

export const importSchema = z.object({
  app: z.string().max(64).optional(),
  name: z.string().max(120).optional(),
  data: z.object({
    elements: z.array(
      z.object({
        id: z.string().min(1).max(128),
        type: elementType,
        x: coordinate,
        y: coordinate,
        w: dimension,
        h: dimension,
      }),
    ).max(5_000, 'A canvas can contain at most 5,000 elements'),
    connectors: z.array(z.object({ id: z.string().min(1).max(128), from: z.string().min(1), to: z.string().min(1) })).max(10_000).optional(),
    comments: z.array(z.unknown()).max(10_000).optional(),
    viewport: z.object({ x: coordinate, y: coordinate, zoom: z.number().finite().min(0.05).max(8) }).nullable().optional(),
  }),
});
