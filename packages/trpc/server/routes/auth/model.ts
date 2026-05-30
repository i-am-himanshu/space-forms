
import {z} from 'zod'

export const createUserWithEmailAndPasswordInputModel = z.object({
    fullName: z.string().describe('Full name of the user'),
    email: z.email().describe('Email of the user'),
    password: z.string().describe('password of the user')
})

export const createUserWithEmailAndPasswordOutputModel = z.object({
    id: z.string().describe('id of the user')
})

export const signInUserWithEmailAndPasswordInputModel = z.object({
    email: z.email().describe('Email of the user'),
    password: z.string().describe('password of the user')
})

export const signInUserWithEmailAndPasswordOutputModel = z.object({
    id: z.string().describe('id of the user')
})

export const getLoggenInUserInfoInputModel = z.undefined();

export const getLoggenInUserInfoOutputModel = z.object({
    id: z.string().describe('id of the user'),
    email: z.email().describe('Email of the user'),
    fullName: z.string().describe('full name of the user'),
    profileImageUrl: z.string().describe('image of the user').optional().nullable()
})