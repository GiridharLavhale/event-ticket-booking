import {
  Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Post, Put, Query,
} from '@nestjs/common';
import { Roles } from '../auth/auth.decorators';
import { AddSeatsDto, CreateEventDto, SearchEventsDto, UpdateEventDto } from './dto/event.dto';
import { EventResponse, toEventResponse } from './event.mapper';
import { EventsService } from './events.service';

@Controller('events')
export class EventsController {
  constructor(private readonly events: EventsService) {}

  @Post()
  @Roles('ADMIN')
  async create(@Body() dto: CreateEventDto): Promise<EventResponse> {
    return toEventResponse(await this.events.create(dto));
  }

  @Get()
  async list(): Promise<EventResponse[]> {
    return (await this.events.listUpcoming()).map(toEventResponse);
  }

  // Declared before ':id' so "search" is not captured as an id.
  @Get('search')
  async search(@Query() query: SearchEventsDto): Promise<EventResponse[]> {
    return (await this.events.search(query)).map(toEventResponse);
  }

  @Get(':id')
  async getOne(@Param('id', ParseUUIDPipe) id: string): Promise<EventResponse> {
    return toEventResponse(await this.events.getById(id));
  }

  @Put(':id')
  @Roles('ADMIN')
  async update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateEventDto): Promise<EventResponse> {
    return toEventResponse(await this.events.update(id, dto));
  }

  @Delete(':id')
  @Roles('ADMIN')
  @HttpCode(204)
  async remove(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    await this.events.remove(id);
  }

  @Post(':id/add-seats')
  @Roles('ADMIN')
  @HttpCode(200)
  async addSeats(@Param('id', ParseUUIDPipe) id: string, @Body() dto: AddSeatsDto): Promise<EventResponse> {
    return toEventResponse(await this.events.addSeats(id, dto.seats));
  }
}
