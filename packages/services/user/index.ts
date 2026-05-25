import { db, eq, ne } from '@repo/database';
import { usersTable } from '@repo/database/models/user';
import {randomBytes, createHmac} from 'node:crypto'
import {type createUserWithEmailAndPasswordInputType, createUserWithEmailAndPasswordInput} from './model';
import id from 'zod/v4/locales/id.cjs';

class UserService {

    private async getUserByEmail(email: string) {
        const result = await db.select().from(usersTable).where(eq(usersTable.email, email));

        if(!result || result.length === 0) return null;
        return result;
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

        return {
            id: userInsertResult[0].id
        }
    }
}

export default UserService