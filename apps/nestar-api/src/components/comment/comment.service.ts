import { BadRequestException, Injectable, InternalServerErrorException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, type ObjectId } from 'mongoose';
import { MemberService } from '../member/member.service';
import { PropertyService } from '../property/property.service';
import { BoardArticleService } from '../board-article/board-article.service';
import { CommentInput, CommentsInquiry } from '../../libs/dto/comment/comment.input';
import { Direction, Message } from '../../libs/enums/common.enum';
import { CommentGroup, CommentStatus } from '../../libs/enums/comment.enum';
import { Comment, Comments } from '../../libs/dto/comment/comment';
import { CommentUpdate } from '../../libs/dto/comment/comment.update';
import { T } from '../../libs/types/common';
import { lookupMember } from '../../libs/config';

@Injectable()
export class CommentService {
	constructor(
		@InjectModel('Comment') private readonly commentModel: Model<Comment>,
		private readonly memberService: MemberService,
		private readonly propertyService: PropertyService,
		private readonly boardArticleService: BoardArticleService,
	) {}

	// createComment
	public async createComment(memberId: ObjectId, input: CommentInput): Promise<Comment> {
		input.memberId = memberId;

		let result: Comment;
		try {
			result = await this.commentModel.create(input);
		} catch (err) {
			console.log('Error, Service.model:', err instanceof Error ? err.message : err);
			throw new BadRequestException(Message.CREATE_FAILED);
		}

		try {
			// increase comments +1 in the target (property, article or member)
			await this.commentStatsEditor(input.commentGroup, input.commentRefId, 1);
		} catch (err) {
			// target not found => remove the created comment, so it does not stay in DB
			await this.commentModel.findByIdAndDelete(result._id).exec();
			throw new BadRequestException(Message.CREATE_FAILED);
		}

		return result;
	}

	// updateComment
	public async updateComment(memberId: ObjectId, input: CommentUpdate): Promise<Comment> {
		const { _id, commentStatus } = input;
		const search: T = { _id: _id, memberId: memberId, commentStatus: CommentStatus.ACTIVE };

		const result: Comment | null = await this.commentModel.findOneAndUpdate(search, input, { new: true }).exec();
		if (!result) throw new InternalServerErrorException(Message.UPDATE_FAILED);

		if (commentStatus === CommentStatus.DELETE) {
			// decrease comments -1 in the target
			await this.decreaseCommentStats(result);
		}

		return result;
	}

	// getComments
	public async getComments(memberId: ObjectId, input: CommentsInquiry): Promise<Comments> {
		const { commentRefId } = input.search;
		const match: T = { commentRefId: commentRefId, commentStatus: CommentStatus.ACTIVE };
		const sort: T = { [input?.sort ?? 'createdAt']: input?.direction ?? Direction.DESC };

		const result: Comments[] = await this.commentModel
			.aggregate([
				{ $match: match },
				{ $sort: sort },
				{
					$facet: {
						list: [
							{ $skip: (input.page - 1) * input.limit },
							{ $limit: input.limit },
							// meLiked
							lookupMember,
							{ $unwind: '$memberData' },
						],
						metaCounter: [{ $count: 'total' }],
					},
				},
			])
			.exec();
		if (!result.length) throw new InternalServerErrorException(Message.NO_DATA_FOUND);

		return result[0];
	}

	/** ADMIN **/

	// removeCommentByAdmin
	public async removeCommentByAdmin(input: ObjectId): Promise<Comment> {
		const result: Comment | null = await this.commentModel.findByIdAndDelete(input).exec();
		if (!result) throw new InternalServerErrorException(Message.REMOVE_FAILED);

		// if the comment was ACTIVE, it was still counted => decrease -1
		if (result.commentStatus === CommentStatus.ACTIVE) await this.decreaseCommentStats(result);

		return result;
	}

	// commentStatsEditor
	private async commentStatsEditor(
		commentGroup: CommentGroup,
		commentRefId: ObjectId,
		modifier: number,
	): Promise<void> {
		switch (commentGroup) {
			case CommentGroup.PROPERTY:
				await this.propertyService.propertyStatsEditor({
					_id: commentRefId,
					targetKey: 'propertyComments',
					modifier: modifier,
				});
				break;
			case CommentGroup.ARTICLE:
				await this.boardArticleService.boardArticleStatsEditor({
					_id: commentRefId,
					targetKey: 'articleComments',
					modifier: modifier,
				});
				break;
			case CommentGroup.MEMBER:
				await this.memberService.memberStatsEditor({
					_id: commentRefId,
					targetKey: 'memberComments',
					modifier: modifier,
				});
				break;
		}
	}

	private async decreaseCommentStats(comment: Comment): Promise<void> {
		try {
			await this.commentStatsEditor(comment.commentGroup, comment.commentRefId, -1);
		} catch (err) {
			// the target may already be removed; the comment itself is already deleted, so only log it
			console.log('Error, commentStatsEditor:', err instanceof Error ? err.message : err);
		}
	}
}
