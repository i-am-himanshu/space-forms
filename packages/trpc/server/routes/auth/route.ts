
import { signInUserWithEmailAndPassword } from "@repo/services/user/model";
import { userService } from "../../services";
import { publicProcedure, router } from "../../trpc";
import { getAuthenticationCookie, setAuthenticationCookie } from "../../utils/cookie";
import { generatePath } from "../../utils/path-generator";
import { createUserWithEmailAndPasswordInputModel, createUserWithEmailAndPasswordOutputModel, getLoggenInUserInfoInputModel, getLoggenInUserInfoOutputModel, signInUserWithEmailAndPasswordInputModel, signInUserWithEmailAndPasswordOutputModel } from "./model";


const TAGS = ["Authentication"];
const getPath = generatePath("/authentication");

export const authRouter = router({
  createUserWithEmailAndPassword: publicProcedure.meta({
    openapi: {method: 'POST',
    path: getPath('/createUserWithEmailAndPassword'),
    tags: TAGS}
  }).input(createUserWithEmailAndPasswordInputModel)
  .output(createUserWithEmailAndPasswordOutputModel)
  .mutation(async ({input, ctx}) => {
    const { fullName, email, password } = input;

    const { id, token } =  await userService.createUserWithEmailAndPassword({
      fullName, email, password
    });

    setAuthenticationCookie(ctx, token);

    return {
      id
    }

  }),

  signInUserWithEmailAndPassword: publicProcedure.meta({
    openapi: {
      method: 'POST',
      path: getPath('/signInUserWithEmailAndPassword'),
      tags: TAGS
    }
  })
  .input(signInUserWithEmailAndPasswordInputModel)
  .output(signInUserWithEmailAndPasswordOutputModel)
  .mutation(async ({ input, ctx}) => {
    const {email, password} = input

    const {id, token} = await userService.signInUserWithEmailAndPassword({ email, password });

    setAuthenticationCookie(ctx, token);

    return {
      id
    }
  }),

  getLoggedInUserInfo: publicProcedure.meta({
    openapi: {
      method: 'GET',
      path: getPath('/getLoggedInUserInfo'),
      tags: TAGS
    }
  })
  .input(getLoggenInUserInfoInputModel)
  .output(getLoggenInUserInfoOutputModel)
  .query(async ({ctx}) => {

    const token = getAuthenticationCookie(ctx);

    if(!token) throw new Error(`user is not logged in`);

    const { id, email, fullName, profileImageUrl } = await userService.verifyAndDecodeUserToken(token);

    return {
      id,
      email,
      fullName,
      profileImageUrl
    }
  })
});
