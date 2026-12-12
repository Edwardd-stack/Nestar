import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { Member } from '../../libs/dto/member/member';
import { T } from '../../libs/types/common';
import { shapeIntoMongoObjectId } from '../../libs/config';

@Injectable()
export class AuthService {
	constructor(private jwtService: JwtService) {}

	public async hashPassword(memberPassword: string): Promise<string> {
		const salt = await bcrypt.genSalt();
		return await bcrypt.hash(memberPassword, salt);
	}

	public async comparePasswords(password: string, hashedPassword: string): Promise<boolean> {
		return await bcrypt.compare(password, hashedPassword);
	}

	// MEMBER => TOKEN
	public async createToken(member: Member): Promise<string> {
		const payload: T = {};
		const memberData = member as any;

		Object.keys(memberData['_doc'] ? memberData['_doc'] : memberData).map((ele) => {
			payload[`${ele}`] = memberData[`${ele}`];
		});
		delete payload.memberPassword;

		return await this.jwtService.signAsync(payload);
	}

	// TOKEN => MEMBER
	public async verifyToken(token: string): Promise<Member> {
		const member = await this.jwtService.verifyAsync(token);
		// id: String => Object Id
		member._id = shapeIntoMongoObjectId(member._id);
		return member;
	}
}
