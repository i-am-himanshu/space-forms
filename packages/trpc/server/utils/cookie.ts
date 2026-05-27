import { CookieOptions, Request, Response} from 'express'
import { TRPCContext } from '../context';

const ONE_MINUTE = 60 * 1000; //Milliseconds
const ONE_HOUR = 60 * ONE_MINUTE;
const ONE_DAY = 24 * ONE_HOUR;
const ONE_MONTH = 30 * ONE_DAY;
const ONE_YEAR = 12 * ONE_MONTH;

const defaultCookieOptions: CookieOptions = {
    secure: false,
    sameSite: "strict",
    maxAge: ONE_YEAR
}

export function createCookieFacoty(res: Response) {
    return function createCookie(
        name: string,
        values: string,
        opts: CookieOptions = defaultCookieOptions
    ) {
        res.cookie(name, values, opts);
    }
}

export function getCookieFactory(req: Request) {
    return function getCookie(name: string) {
        return req.cookies?.[name];
    }
}

export function clearCookieFactory(res: Response) {
    return function clearCookie(name: string) {
        res.clearCookie(name);
    }
}


//authentication cookies

const AUTHENTICATION_COOKIE_NAME = 'authentication-token-cookie';

export function setAuthenticationCookie(ctx: TRPCContext, accessToken: string) {
    ctx.createCookie(AUTHENTICATION_COOKIE_NAME, accessToken);
}

export function clearAuthenticationCookie(ctx: TRPCContext) {
    ctx.clearCookie(AUTHENTICATION_COOKIE_NAME);
}

export function getAuthenticationCookie(ctx: TRPCContext) {
    return ctx.getCookie(AUTHENTICATION_COOKIE_NAME);
}