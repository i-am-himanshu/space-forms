import { db, eq, ne } from '@repo/database';
import { usersTable } from '@repo/database/models/user';
import {randomBytes, createHmac} from 'node:crypto'
import {type createUserWithEmailAndPasswordInputType, createUserWithEmailAndPasswordInput, generateUserTokenPayload, GenerateUserTokenPayloadType} from './model';
import * as JWT from 'jsonwebtoken'
import { env } from '../env';

class UserService {

    private async getUserByEmail(email: string) {
        const result = await db.select().from(usersTable).where(eq(usersTable.email, email));

        if(!result || result.length === 0) return null;
        return result;
    }

    private async generateUserToken(payload: GenerateUserTokenPayloadType) {
        const { id } = await generateUserTokenPayload.parseAsync(payload);
        const token = JWT.sign({id}, env.JWT_SECRET);
        return {
            token
        }
    }

    public async createUserWithEmailAndPassword(payload: createUserWithEmailAndPasswordInputType) {
        const { fullName, email, password } = await createUserWithEmailAndPasswordInput.parseAsync(payload);

        const existingUser = await this.getUserByEmail(email);
        if(existingUser) throw new Error(`User with email id: ${email} already exists.`);

        const salt = randomBytes(16).toString('hex');
        const hash = createHmac('SHA256', salt).update(password).digest('hex');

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
}

export default UserService