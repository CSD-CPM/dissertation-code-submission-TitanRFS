import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Attachment } from '../entities/attachment.entity';
import { Operation } from '../entities/operation.entity';
import { logger } from '../utils/logger';

export interface CreateAttachmentRequest {
    operationId: string;
    filename: string;
    mimeType: string;
    data: Buffer;
    metadata?: Record<string, any>;
}

export interface AttachmentResponse {
    id: string;
    operationId: string;
    filename: string;
    mimeType: string;
    size: number;
    metadata?: Record<string, any>;
    createdAt: Date;
    updatedAt: Date;
}

@Injectable()
export class AttachmentService {
    private readonly logger = logger.child({ service: 'AttachmentService' });

    // Maximum file size: 10MB
    private readonly MAX_FILE_SIZE = 10 * 1024 * 1024;

    // Allowed MIME types
    private readonly ALLOWED_MIME_TYPES = [
        'image/jpeg',
        'image/png',
        'image/gif',
        'image/webp',
        'application/pdf',
        'text/plain',
        'text/csv',
        'application/vnd.ms-excel',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    ];

    constructor(
        @InjectRepository(Attachment)
        private readonly attachmentRepository: Repository<Attachment>,
        @InjectRepository(Operation)
        private readonly operationRepository: Repository<Operation>,
    ) { }

    /**
     * Create a new attachment
     */
    async createAttachment(
        createAttachmentDto: CreateAttachmentRequest,
        tenantId: string,
    ): Promise<AttachmentResponse> {
        this.logger.info('Creating new attachment', {
            operationId: createAttachmentDto.operationId,
            filename: createAttachmentDto.filename,
            size: createAttachmentDto.data.length,
            tenantId,
        });

        // Verify operation exists and belongs to tenant
        const operation = await this.operationRepository.findOne({
            where: { id: createAttachmentDto.operationId, tenantId },
        });

        if (!operation) {
            throw new NotFoundException('Operation not found');
        }

        // Validate file size
        if (createAttachmentDto.data.length > this.MAX_FILE_SIZE) {
            throw new BadRequestException(`File size exceeds maximum limit of ${this.MAX_FILE_SIZE / 1024 / 1024}MB`);
        }

        // Validate MIME type
        if (!this.ALLOWED_MIME_TYPES.includes(createAttachmentDto.mimeType)) {
            throw new BadRequestException(`File type ${createAttachmentDto.mimeType} is not allowed`);
        }

        // Validate filename
        if (!this.isValidFilename(createAttachmentDto.filename)) {
            throw new BadRequestException('Invalid filename');
        }

        // Create attachment entity
        const attachment = this.attachmentRepository.create({
            ...createAttachmentDto,
            size: createAttachmentDto.data.length,
        });

        const savedAttachment = await this.attachmentRepository.save(attachment);

        this.logger.info('Attachment created successfully', {
            attachmentId: savedAttachment.id,
            operationId: savedAttachment.operationId,
            filename: savedAttachment.filename,
            size: savedAttachment.size,
            tenantId,
        });

        return this.convertToResponse(savedAttachment);
    }

    /**
     * Find attachment by ID
     */
    async findById(id: string, tenantId: string): Promise<Attachment | null> {
        const attachment = await this.attachmentRepository.findOne({
            where: { id },
            relations: ['operation'],
        });

        if (!attachment || attachment.operation.tenantId !== tenantId) {
            return null;
        }

        return attachment;
    }

    /**
     * Get attachment metadata (without binary data)
     */
    async getAttachmentMetadata(id: string, tenantId: string): Promise<AttachmentResponse | null> {
        const attachment = await this.attachmentRepository.findOne({
            where: { id },
            relations: ['operation'],
            select: ['id', 'operationId', 'filename', 'mimeType', 'size', 'metadata', 'createdAt', 'updatedAt'],
        });

        if (!attachment || attachment.operation.tenantId !== tenantId) {
            return null;
        }

        return this.convertToResponse(attachment);
    }

    /**
     * Get attachments by operation
     */
    async findByOperationId(operationId: string, tenantId: string): Promise<AttachmentResponse[]> {
        const attachments = await this.attachmentRepository
            .createQueryBuilder('attachment')
            .leftJoin('attachment.operation', 'operation')
            .where('attachment.operationId = :operationId', { operationId })
            .andWhere('operation.tenantId = :tenantId', { tenantId })
            .select([
                'attachment.id',
                'attachment.operationId',
                'attachment.filename',
                'attachment.mimeType',
                'attachment.size',
                'attachment.metadata',
                'attachment.createdAt',
                'attachment.updatedAt',
            ])
            .orderBy('attachment.createdAt', 'DESC')
            .getMany();

        return attachments.map(attachment => this.convertToResponse(attachment));
    }

    /**
     * Download attachment (get binary data)
     */
    async downloadAttachment(id: string, tenantId: string): Promise<{
        data: Buffer;
        filename: string;
        mimeType: string;
    } | null> {
        const attachment = await this.attachmentRepository.findOne({
            where: { id },
            relations: ['operation'],
        });

        if (!attachment || attachment.operation.tenantId !== tenantId) {
            return null;
        }

        return {
            data: attachment.data,
            filename: attachment.filename,
            mimeType: attachment.mimeType,
        };
    }

    /**
     * Delete attachment
     */
    async deleteAttachment(id: string, tenantId: string): Promise<void> {
        const attachment = await this.attachmentRepository.findOne({
            where: { id },
            relations: ['operation'],
        });

        if (!attachment || attachment.operation.tenantId !== tenantId) {
            throw new NotFoundException('Attachment not found');
        }

        await this.attachmentRepository.remove(attachment);

        this.logger.info('Attachment deleted successfully', {
            attachmentId: attachment.id,
            operationId: attachment.operationId,
            filename: attachment.filename,
            tenantId,
        });
    }

    /**
     * Get total storage usage for tenant
     */
    async getTenantStorageUsage(tenantId: string): Promise<{
        totalFiles: number;
        totalSize: number;
        averageSize: number;
    }> {
        const result = await this.attachmentRepository
            .createQueryBuilder('attachment')
            .leftJoin('attachment.operation', 'operation')
            .where('operation.tenantId = :tenantId', { tenantId })
            .select([
                'COUNT(attachment.id) as totalFiles',
                'SUM(attachment.size) as totalSize',
                'AVG(attachment.size) as averageSize',
            ])
            .getRawOne();

        return {
            totalFiles: parseInt(result.totalFiles) || 0,
            totalSize: parseInt(result.totalSize) || 0,
            averageSize: parseFloat(result.averageSize) || 0,
        };
    }

    /**
     * Validate filename
     */
    private isValidFilename(filename: string): boolean {
        // Check for basic filename requirements
        if (!filename || filename.length === 0 || filename.length > 255) {
            return false;
        }

        // Check for invalid characters
        const invalidChars = /[<>:"/\\|?*\x00-\x1f]/;
        if (invalidChars.test(filename)) {
            return false;
        }

        // Check for reserved names (Windows)
        const reservedNames = /^(CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])(\.|$)/i;
        if (reservedNames.test(filename)) {
            return false;
        }

        return true;
    }

    /**
     * Convert Attachment entity to response format (without binary data)
     */
    private convertToResponse(attachment: Attachment): AttachmentResponse {
        return {
            id: attachment.id,
            operationId: attachment.operationId,
            filename: attachment.filename,
            mimeType: attachment.mimeType,
            size: attachment.size,
            metadata: attachment.metadata,
            createdAt: attachment.createdAt,
            updatedAt: attachment.updatedAt,
        };
    }
}