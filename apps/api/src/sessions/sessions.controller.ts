import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Ip, Post, Req, Res } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiTags } from '@nestjs/swagger';
import { type ISessionResponse, MS_PER_SECOND } from '@fleet/contracts';
import type { CookieOptions, Request, Response } from 'express';
import { API_TAGS } from '@api/api-docs/constants/index.js';
import { API_PREFIX } from '@api/common/constants/index.js';
import { getSessionConfig } from './config/session.config.js';
import { SESSION_COOKIE, SESSION_TTL_SECONDS } from './constants/sessions.constants.js';
import { OpenSessionDto } from './dtos/open-session.dto.js';
import { SessionsMapper } from './mappers/sessions.mapper.js';
import { SessionsService } from './sessions.service.js';
import { SessionsSwagger } from './swagger/index.js';
import { readSessionToken } from './utils/sessions.utils.js';

@ApiTags(API_TAGS.Sessions)
@Controller('session')
export class SessionsController {
  private readonly cookieOptions: CookieOptions;

  constructor(
    private readonly sessionsService: SessionsService,
    configService: ConfigService,
  ) {
    this.cookieOptions = {
      httpOnly: true,
      sameSite: 'strict',
      secure: getSessionConfig(configService).isCookieSecure,
      path: `/${API_PREFIX}`,
    };
  }

  @Get()
  @SessionsSwagger.find()
  async find(@Req() request: Request): Promise<ISessionResponse> {
    return SessionsMapper.toResponse(await this.sessionsService.find(readSessionToken(request.headers.cookie)));
  }

  @Post()
  @HttpCode(HttpStatus.OK)
  @SessionsSwagger.open()
  async open(
    @Body() credentials: OpenSessionDto,
    @Ip() client: string,
    @Res({ passthrough: true }) response: Response,
  ): Promise<ISessionResponse> {
    const { token, session } = await this.sessionsService.open(credentials, client);
    response.cookie(SESSION_COOKIE, token, { ...this.cookieOptions, maxAge: SESSION_TTL_SECONDS * MS_PER_SECOND });
    return SessionsMapper.toResponse(session);
  }

  @Delete()
  @HttpCode(HttpStatus.NO_CONTENT)
  @SessionsSwagger.close()
  async close(@Req() request: Request, @Res({ passthrough: true }) response: Response): Promise<void> {
    await this.sessionsService.close(readSessionToken(request.headers.cookie));
    response.clearCookie(SESSION_COOKIE, this.cookieOptions);
  }
}
