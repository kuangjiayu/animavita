import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { JwtPayload } from '../../auth/strategies/accessToken.strategy';
import { User } from '../../decorators/user.decorator';
import { AccessTokenGuard } from '../../guards/accessToken.guard';
import { MemberGuard } from '../../guards/member.guard';
import CreatePost from '../../core/application/usecases/community/create-post/create-post';
import ListPosts from '../../core/application/usecases/community/list-posts/list-posts';
import GetPost from '../../core/application/usecases/community/get-post/get-post';
import DeletePost from '../../core/application/usecases/community/delete-post/delete-post';
import SetPostLike from '../../core/application/usecases/community/set-post-like/set-post-like';
import SetPostFavorite from '../../core/application/usecases/community/set-post-favorite/set-post-favorite';
import GetPostInteractions from '../../core/application/usecases/community/get-post-interactions/get-post-interactions';
import ListLikedPosts from '../../core/application/usecases/community/list-liked-posts/list-liked-posts';
import ListFavoritedPosts from '../../core/application/usecases/community/list-favorited-posts/list-favorited-posts';
import CreateComment from '../../core/application/usecases/community/create-comment/create-comment';
import ListComments from '../../core/application/usecases/community/list-comments/list-comments';
import DeleteComment from '../../core/application/usecases/community/delete-comment/delete-comment';

type CreatePostBody = {
  content: string;
  images?: string[];
};

@Controller('api/v1/posts')
export class PostsController {
  constructor(
    private readonly createPost: CreatePost,
    private readonly listPosts: ListPosts,
    private readonly getPost: GetPost,
    private readonly deletePost: DeletePost,
    private readonly setPostLike: SetPostLike,
    private readonly setPostFavorite: SetPostFavorite,
    private readonly getPostInteractions: GetPostInteractions,
    private readonly listLikedPosts: ListLikedPosts,
    private readonly listFavoritedPosts: ListFavoritedPosts,
    private readonly createComment: CreateComment,
    private readonly listComments: ListComments,
    private readonly deleteComment: DeleteComment,
  ) {}

  @Post()
  @UseGuards(MemberGuard)
  @UseGuards(AccessTokenGuard)
  async create(@Body() body: CreatePostBody, @User() { sub: userId }: any) {
    return this.createPost.execute(
      { content: body.content, images: body.images },
      userId,
    );
  }

  /** 社区是公开可见的，不强制登录也能浏览 */
  @Get()
  async list(@Query('cursor') cursor?: string, @Query('limit') limit?: string) {
    return this.listPosts.execute({ cursor, limit: Number(limit) });
  }

  /** 我点赞过的帖子（必须注册在 :id 之前，否则会被当成 id） */
  @Get('liked')
  @UseGuards(AccessTokenGuard)
  async liked(@User() { sub: userId }: JwtPayload) {
    return this.listLikedPosts.execute(userId);
  }

  @Get('favorited')
  @UseGuards(AccessTokenGuard)
  async favorited(@User() { sub: userId }: JwtPayload) {
    return this.listFavoritedPosts.execute(userId);
  }

  @Get(':id')
  async detail(@Param('id') id: string) {
    return this.getPost.execute(id);
  }

  @Get(':id/interactions')
  @UseGuards(AccessTokenGuard)
  async interactions(@Param('id') id: string, @User() { sub: userId }: any) {
    return this.getPostInteractions.execute(id, userId);
  }

  @Put(':id/like')
  @UseGuards(MemberGuard)
  @UseGuards(AccessTokenGuard)
  async like(@Param('id') id: string, @User() { sub: userId }: any) {
    return this.setPostLike.execute({ postId: id, liked: true }, userId);
  }

  @Delete(':id/like')
  @UseGuards(MemberGuard)
  @UseGuards(AccessTokenGuard)
  async unlike(@Param('id') id: string, @User() { sub: userId }: any) {
    return this.setPostLike.execute({ postId: id, liked: false }, userId);
  }

  @Put(':id/favorite')
  @UseGuards(MemberGuard)
  @UseGuards(AccessTokenGuard)
  async favorite(@Param('id') id: string, @User() { sub: userId }: any) {
    return this.setPostFavorite.execute(
      { postId: id, favorited: true },
      userId,
    );
  }

  @Delete(':id/favorite')
  @UseGuards(MemberGuard)
  @UseGuards(AccessTokenGuard)
  async unfavorite(@Param('id') id: string, @User() { sub: userId }: any) {
    return this.setPostFavorite.execute(
      { postId: id, favorited: false },
      userId,
    );
  }

  @Get(':id/comments')
  async comments(@Param('id') id: string) {
    return this.listComments.execute(id);
  }

  @Post(':id/comments')
  @UseGuards(MemberGuard)
  @UseGuards(AccessTokenGuard)
  async addComment(
    @Param('id') id: string,
    @Body() body: { content: string; parentId?: string },
    @User() { sub: userId }: any,
  ) {
    return this.createComment.execute(
      { postId: id, content: body.content, parentId: body.parentId },
      userId,
    );
  }

  @Delete(':id/comments/:commentId')
  @UseGuards(AccessTokenGuard)
  async removeComment(
    @Param('commentId') commentId: string,
    @User() { sub: userId }: any,
  ) {
    return this.deleteComment.execute(commentId, userId);
  }

  @Delete(':id')
  @UseGuards(AccessTokenGuard)
  async remove(@Param('id') id: string, @User() { sub: userId }: any) {
    return this.deletePost.execute(id, userId);
  }
}
