import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { User } from '../../decorators/user.decorator';
import { AccessTokenGuard } from '../../guards/accessToken.guard';
import CreatePost from '../../core/application/usecases/community/create-post/create-post';
import ListPosts from '../../core/application/usecases/community/list-posts/list-posts';
import GetPost from '../../core/application/usecases/community/get-post/get-post';
import DeletePost from '../../core/application/usecases/community/delete-post/delete-post';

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
  ) {}

  @Post()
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

  @Get(':id')
  async detail(@Param('id') id: string) {
    return this.getPost.execute(id);
  }

  @Delete(':id')
  @UseGuards(AccessTokenGuard)
  async remove(@Param('id') id: string, @User() { sub: userId }: any) {
    return this.deletePost.execute(id, userId);
  }
}
