import { Injectable, NotFoundException, ConflictException, Inject } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Cache } from 'cache-manager';
import { Template, TemplateType, TemplateCategory } from '../entities/template.entity';
import { CreateTemplate, UpdateTemplate } from '../schemas/template.schema';
import * as Handlebars from 'handlebars';

@Injectable()
export class TemplateService {
    constructor(
        @InjectModel(Template.name) private templateModel: Model<Template>,
        @Inject(CACHE_MANAGER) private cacheManager: Cache,
    ) { }

    async create(createTemplateData: CreateTemplate): Promise<Template> {
        // Check if template name already exists
        const existingTemplate = await this.templateModel.findOne({
            name: createTemplateData.name,
        });

        if (existingTemplate) {
            throw new ConflictException('Template with this name already exists');
        }

        const template = new this.templateModel(createTemplateData);
        const savedTemplate = await template.save();

        // Clear cache
        await this.cacheManager.del(`template-${savedTemplate.id}`);
        await this.cacheManager.del('templates-list');

        return savedTemplate;
    }

    async findAll(
        page: number = 1,
        limit: number = 10,
        type?: TemplateType,
        category?: TemplateCategory,
        isActive?: boolean,
        tags?: string[],
        name?: string,
    ): Promise<{ data: Template[]; total: number; page: number; limit: number }> {
        const filter: any = {};

        if (name) {
            filter.name = name;
        }

        if (type) {
            filter.type = type;
        }

        if (category) {
            filter.category = category;
        }

        if (isActive !== undefined) {
            filter.isActive = isActive;
        }

        if (tags && tags.length > 0) {
            filter.tags = { $in: tags };
        }

        const [data, total] = await Promise.all([
            this.templateModel
                .find(filter)
                .sort({ createdAt: -1 })
                .skip((page - 1) * limit)
                .limit(limit)
                .exec(),
            this.templateModel.countDocuments(filter),
        ]);

        return { data, total, page, limit };
    }

    async findOne(id: string): Promise<Template> {
        const cacheKey = `template-${id}`;
        let template = await this.cacheManager.get<Template>(cacheKey);

        if (!template) {
            template = await this.templateModel.findById(id).exec();

            if (!template) {
                throw new NotFoundException(`Template with ID ${id} not found`);
            }

            await this.cacheManager.set(cacheKey, template, 300); // 5 minutes
        }

        return template;
    }

    async findByName(name: string): Promise<Template> {
        const template = await this.templateModel.findOne({ name }).exec();

        if (!template) {
            throw new NotFoundException(`Template with name ${name} not found`);
        }

        return template;
    }

    async getTemplate(id: string): Promise<Template> {
        return this.findOne(id);
    }

    async update(id: string, updateTemplateData: UpdateTemplate): Promise<Template> {
        const template = await this.findOne(id);

        // Check name uniqueness if being updated
        if (updateTemplateData.name && updateTemplateData.name !== template.name) {
            const existingTemplate = await this.templateModel.findOne({
                name: updateTemplateData.name,
                _id: { $ne: id },
            });

            if (existingTemplate) {
                throw new ConflictException('Template with this name already exists');
            }
        }

        // Increment version if content is being updated
        if (updateTemplateData.content || updateTemplateData.subject) {
            updateTemplateData.version = template.version + 1;
        }

        const updatedTemplate = await this.templateModel
            .findByIdAndUpdate(id, updateTemplateData, { new: true })
            .exec();

        // Clear cache
        await this.cacheManager.del(`template-${id}`);
        await this.cacheManager.del('templates-list');

        return updatedTemplate;
    }

    async remove(id: string): Promise<void> {
        const template = await this.findOne(id);
        await this.templateModel.findByIdAndDelete(id).exec();

        // Clear cache
        await this.cacheManager.del(`template-${id}`);
        await this.cacheManager.del('templates-list');
    }

    async findByType(type: TemplateType): Promise<Template[]> {
        return this.templateModel
            .find({ type, isActive: true })
            .sort({ name: 1 })
            .exec();
    }

    async findByCategory(category: TemplateCategory): Promise<Template[]> {
        return this.templateModel
            .find({ category, isActive: true })
            .sort({ name: 1 })
            .exec();
    }

    async renderTemplate(
        templateId: string,
        variables: Record<string, any> = {},
    ): Promise<{ subject?: string; content: string }> {
        const template = await this.findOne(templateId);

        // Compile and render content
        const contentTemplate = Handlebars.compile(template.content);
        const renderedContent = contentTemplate(variables);

        let renderedSubject: string | undefined;
        if (template.subject) {
            const subjectTemplate = Handlebars.compile(template.subject);
            renderedSubject = subjectTemplate(variables);
        }

        return {
            subject: renderedSubject,
            content: renderedContent,
        };
    }

    async validateTemplate(content: string, variables: string[]): Promise<{
        isValid: boolean;
        errors: string[];
        missingVariables: string[];
    }> {
        const errors: string[] = [];
        const missingVariables: string[] = [];

        try {
            // Try to compile the template
            const template = Handlebars.compile(content);

            // Create test variables object
            const testVariables: Record<string, any> = {};
            variables.forEach(variable => {
                testVariables[variable] = `{{${variable}}}`;
            });

            // Try to render with test variables
            template(testVariables);

            // Check for variables in template that aren't in the provided list
            const templateVariableRegex = /\{\{([^}]+)\}\}/g;
            let match;
            const foundVariables = new Set<string>();

            while ((match = templateVariableRegex.exec(content)) !== null) {
                const variable = match[1].trim();
                foundVariables.add(variable);
            }

            foundVariables.forEach(variable => {
                if (!variables.includes(variable)) {
                    missingVariables.push(variable);
                }
            });

        } catch (error) {
            errors.push(`Template compilation error: ${error.message}`);
        }

        return {
            isValid: errors.length === 0,
            errors,
            missingVariables,
        };
    }

    async getTemplateStats(): Promise<{
        totalTemplates: number;
        activeTemplates: number;
        templatesByType: Record<TemplateType, number>;
        templatesByCategory: Record<TemplateCategory, number>;
    }> {
        const [
            totalTemplates,
            activeTemplates,
            typeStats,
            categoryStats,
        ] = await Promise.all([
            this.templateModel.countDocuments(),
            this.templateModel.countDocuments({ isActive: true }),
            this.templateModel.aggregate([
                { $group: { _id: '$type', count: { $sum: 1 } } },
            ]),
            this.templateModel.aggregate([
                { $group: { _id: '$category', count: { $sum: 1 } } },
            ]),
        ]);

        const templatesByType = {} as Record<TemplateType, number>;
        const templatesByCategory = {} as Record<TemplateCategory, number>;

        // Initialize with zeros
        Object.values(TemplateType).forEach(type => {
            templatesByType[type] = 0;
        });
        Object.values(TemplateCategory).forEach(category => {
            templatesByCategory[category] = 0;
        });

        // Fill with actual counts
        typeStats.forEach(stat => {
            templatesByType[stat._id] = stat.count;
        });
        categoryStats.forEach(stat => {
            templatesByCategory[stat._id] = stat.count;
        });

        return {
            totalTemplates,
            activeTemplates,
            templatesByType,
            templatesByCategory,
        };
    }
}