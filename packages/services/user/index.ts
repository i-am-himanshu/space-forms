import { db, eq, ne } from '@repo/database';
import { usersTable } from '@repo/database/models/user';
import {randomBytes, createHmac} from 'node:crypto'
import {type createUserWithEmailAndPasswordInputType, createUserWithEmailAndPasswordInput, generateUserTokenPayload, GenerateUserTokenPayloadType, signInUserWithEmailAndPassword, SignInUserWithEmailAndPassword} from './model';
import * as JWT from 'jsonwebtoken'
import { env } from '../env';
import { th } from 'zod/v4/locales/index.js';
import { email } from 'zod';

class UserService {

    private async getUserByEmail(email: string) {
        const result = await db.select().from(usersTable).where(eq(usersTable.email, email));

        if(!result || result.length === 0) return null;
        return result[0];
    }

    private async generateUserToken(payload: GenerateUserTokenPayloadType) {
        const { id } = await generateUserTokenPayload.parseAsync(payload);
        const token = JWT.sign({id}, env.JWT_SECRET);
        return {
            token
        }
    }

    private async generateHash(salt: string, password: string) {
        return createHmac('SHA256', salt).update(password).digest('hex');
    }

    private async verifyUserToken(token: string) : Promise<GenerateUserTokenPayloadType> {
        try {
            const verificationResult = JWT.verify(token, env.JWT_SECRET) as GenerateUserTokenPayloadType;
            return verificationResult;
        } catch (error) {
            throw new Error(`Invalid Token`);
        }   
    }

    private async getUserInfoById(id: string) {
        const userInfo = await db.select({
            id: usersTable.id,
            email: usersTable.email,
            fullName: usersTable.fullName,
            profileImageUrl: usersTable.profileImageUrl
        }).from(usersTable).where(eq(usersTable.id, id));

        if(!userInfo || userInfo.length === 0) throw new Error(`User with id: ${id} does not exist.`);

        return userInfo[0]!;
    }

    public async createUserWithEmailAndPassword(payload: createUserWithEmailAndPasswordInputType) {
        const { fullName, email, password } = await createUserWithEmailAndPasswordInput.parseAsync(payload);

        const existingUser = await this.getUserByEmail(email);
        if(existingUser) throw new Error(`User with email id: ${email} already exists.`);

        const salt = randomBytes(16).toString('hex');
        const hash = await this.generateHash(salt, password);

        const userInsertResult = await db.insert(usersTable).values({
            fullName, email, password: hash, salt
        }).returning({
            id: usersTable.id
        })

        if(!userInsertResult || userInsertResult.length === 0 || !userInsertResult[0]?.id) throw new Error(`Some error occured while creating a new user.`);

        const userID = userInsertResult[0].id;
        const { token } = await this.generateUserToken({id: userID})

        return {
            id: userID,
            token
        }
    }

    public async signInUserWithEmailAndPassword(payload: SignInUserWithEmailAndPassword) {
        const { email, password } = await signInUserWithEmailAndPassword.parseAsync(payload);

        const existingUser = await this.getUserByEmail(email);

        if(!existingUser) throw new Error(`User with email: ${email} does not exist.`);

        if(!existingUser.password ||  !existingUser.salt) throw new Error(`Invalid authentication method.`);

        const hash = await this.generateHash(existingUser.salt, password);

        if(hash !== existingUser.password) throw new Error(`Invalid email or password`);
        
        const { token } = await this.generateUserToken({id: existingUser.id});

        return {
            id: existingUser.id,
            token
        }
    }

    public async verifyAndDecodeUserToken(token: string) {
        const {id} = await this.verifyUserToken(token);
        const userInfo = await this.getUserInfoById(id);
        return {
            ...userInfo
        }
    }
}

export default UserService