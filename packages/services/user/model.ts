import { z } from "zod";

export const createUserWithEmailAndPasswordInput = z.object({
    fullName: z.string().describe('Name of the user'),
    email: z.email().describe('email of the user'),
    password: z.string().describe('password hash of the user')
})

export type createUserWithEmailAndPasswordInputType = z.infer<typeof createUserWithEmailAndPasswordInput>;