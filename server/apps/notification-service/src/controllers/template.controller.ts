import {
    Controller,
    Get,
    Post,
    Body,
    Patch,
    Param,
    Delete,
    Query,
    ParseIntPipe,
    ParseBoolPipe,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery, ApiBody, ApiBearerAuth } from '@nestjs/swagger';
import { TemplateService } from '../services/template.service';
import { CreateTemplate, UpdateTemplate } from '../schemas/template.schema';
import { TemplateType, TemplateCategory } from '../entities/template.entity';

@ApiTags('templates')
@ApiBearerAuth()
@Controller('templates')
export class TemplateController {
    constructor(private readonly templateService: TemplateService) { }

    @Post()
    @ApiOperation({ summary: 'Create new template' })
    @ApiResponse({ status: 201, description: 'Template created successfully' })
    @ApiResponse({ status: 409, description: 'Template with name already exists' })
    create(@Body() createTemplateData: CreateTemplate) {
        return this.templateService.create(createTemplateData);
    }

    @Get()
    @ApiOperation({ summary: 'Get all templates with pagination and filters' })
    @ApiQuery({ name: 'page', required: false, type: Number })
    @ApiQuery({ name: 'limit', required: false, type: Number })
    @ApiQuery({ name: 'name', required: false, type: String })
    @ApiQuery({ name: 'type', required: false, enum: TemplateType })
    @ApiQuery({ name: 'category', required: false, enum: TemplateCategory })
    @ApiQuery({ name: 'isActive', required: false, type: Boolean })
    @ApiQuery({ name: 'tags', required: false, type: [String] })
    findAll(
        @Query('page', new ParseIntPipe({ optional: true })) page?: number,
        @Query('limit', new ParseIntPipe({ optional: true })) limit?: number,
        @Query('type') type?: TemplateType,
        @Query('category') category?: TemplateCategory,
        @Query('isActive', new ParseBoolPipe({ optional: true })) isActive?: boolean,
        @Query('tags') tags?: string | string[],
        @Query('name') name?: string,
    ) {
        const tagsArray = tags ? (Array.isArray(tags) ? tags : [tags]) : undefined;
        return this.templateService.findAll(page, limit, type, category, isActive, tagsArray, name);
    }

    @Get('stats')
    @ApiOperation({ summary: 'Get template statistics' })
    getStats() {
        return this.templateService.getTemplateStats();
    }

    @Get('type/:type')
    @ApiOperation({ summary: 'Get templates by type' })
    findByType(@Param('type') type: TemplateType) {
        return this.templateService.findByType(type);
    }

    @Get('category/:category')
    @ApiOperation({ summary: 'Get templates by category' })
    findByCategory(@Param('category') category: TemplateCategory) {
        return this.templateService.findByCategory(category);
    }

    @Get('name/:name')
    @ApiOperation({ summary: 'Get template by name' })
    @ApiResponse({ status: 200, description: 'Template found' })
    @ApiResponse({ status: 404, description: 'Template not found' })
    findByName(@Param('name') name: string) {
        return this.templateService.findByName(name);
    }

    @Get(':id')
    @ApiOperation({ summary: 'Get template by ID' })
    @ApiResponse({ status: 200, description: 'Template found' })
    @ApiResponse({ status: 404, description: 'Template not found' })
    findOne(@Param('id') id: string) {
        return this.templateService.findOne(id);
    }

    @Post(':id/render')
    @ApiOperation({ summary: 'Render template with variables' })
    @ApiBody({
        schema: {
            type: 'object',
            properties: {
                variables: { type: 'object' },
            },
        },
    })
    @ApiResponse({ status: 200, description: 'Template rendered successfully' })
    @ApiResponse({ status: 404, description: 'Template not found' })
    renderTemplate(
        @Param('id') id: string,
        @Body() body: { variables?: Record<string, any> },
    ) {
        return this.templateService.renderTemplate(id, body.variables);
    }

    @Post('validate')
    @ApiOperation({ summary: 'Validate template content' })
    @ApiBody({
        schema: {
            type: 'object',
            properties: {
                content: { type: 'string' },
                variables: { type: 'array', items: { type: 'string' } },
            },
            required: ['content', 'variables'],
        },
    })
    validateTemplate(@Body() body: { content: string; variables: string[] }) {
        return this.templateService.validateTemplate(body.content, body.variables);
    }

    @Patch(':id')
    @ApiOperation({ summary: 'Update template' })
    @ApiResponse({ status: 200, description: 'Template updated successfully' })
    @ApiResponse({ status: 404, description: 'Template not found' })
    @ApiResponse({ status: 409, description: 'Template name already exists' })
    update(@Param('id') id: string, @Body() updateTemplateData: UpdateTemplate) {
        return this.templateService.update(id, updateTemplateData);
    }

    @Delete(':id')
    @ApiOperation({ summary: 'Delete template' })
    @ApiResponse({ status: 200, description: 'Template deleted successfully' })
    @ApiResponse({ status: 404, description: 'Template not found' })
    remove(@Param('id') id: string) {
        return this.templateService.remove(id);
    }
}