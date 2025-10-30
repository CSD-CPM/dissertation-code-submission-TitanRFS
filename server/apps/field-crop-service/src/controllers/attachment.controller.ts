import {
    Controller,
    Get,
    Post,
    Delete,
    Param,
    Request,
    Response,
    UploadedFile,
    UseInterceptors,
    HttpCode,
    HttpStatus,
    ParseUUIDPipe,
    BadRequestException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiParam, ApiConsumes } from '@nestjs/swagger';
import { Response as ExpressResponse } from 'express';
import { AttachmentService, AttachmentResponse } from '../services/attachment.service';

@ApiTags('Attachments')
@ApiBearerAuth()
@Controller('attachments')
export class AttachmentController {
    constructor(private readonly attachmentService: AttachmentService) { }

    @Post('operation/:operationId')
    @UseInterceptors(FileInterceptor('file'))
    @ApiOperation({ summary: 'Upload attachment for an operation' })
    @ApiConsumes('multipart/form-data')
    @ApiParam({ name: 'operationId', description: 'Operation ID' })
    @ApiResponse({ status: 201, description: 'Attachment uploaded successfully' })
    @ApiResponse({ status: 400, description: 'Invalid file or operation not found' })
    @ApiResponse({ status: 404, description: 'Operation not found' })
    async uploadAttachment(
        @Param('operationId', ParseUUIDPipe) operationId: string,
        @UploadedFile() file: Express.Multer.File,
        @Request() req: any,
    ): Promise<AttachmentResponse> {
        if (!file) {
            throw new BadRequestException('No file uploaded');
        }

        return this.attachmentService.createAttachment(
            {
                operationId,
                filename: file.originalname,
                mimeType: file.mimetype,
                data: file.buffer,
                metadata: {
                    uploadedBy: req.user.sub,
                    uploadedAt: new Date().toISOString(),
                },
            },
            req.user.tenantId,
        );
    }

    @Get('operation/:operationId')
    @ApiOperation({ summary: 'Get attachments by operation ID' })
    @ApiParam({ name: 'operationId', description: 'Operation ID' })
    @ApiResponse({ status: 200, description: 'Attachments retrieved successfully' })
    async getAttachmentsByOperation(
        @Param('operationId', ParseUUIDPipe) operationId: string,
        @Request() req: any,
    ): Promise<AttachmentResponse[]> {
        return this.attachmentService.findByOperationId(operationId, req.user.tenantId);
    }

    @Get(':id/metadata')
    @ApiOperation({ summary: 'Get attachment metadata by ID' })
    @ApiParam({ name: 'id', description: 'Attachment ID' })
    @ApiResponse({ status: 200, description: 'Attachment metadata retrieved successfully' })
    @ApiResponse({ status: 404, description: 'Attachment not found' })
    async getAttachmentMetadata(
        @Param('id', ParseUUIDPipe) id: string,
        @Request() req: any,
    ): Promise<AttachmentResponse> {
        const attachment = await this.attachmentService.getAttachmentMetadata(id, req.user.tenantId);
        if (!attachment) {
            throw new Error('Attachment not found');
        }
        return attachment;
    }

    @Get(':id/download')
    @ApiOperation({ summary: 'Download attachment by ID' })
    @ApiParam({ name: 'id', description: 'Attachment ID' })
    @ApiResponse({ status: 200, description: 'Attachment downloaded successfully' })
    @ApiResponse({ status: 404, description: 'Attachment not found' })
    async downloadAttachment(
        @Param('id', ParseUUIDPipe) id: string,
        @Request() req: any,
        @Response() res: ExpressResponse,
    ): Promise<void> {
        const attachment = await this.attachmentService.downloadAttachment(id, req.user.tenantId);

        if (!attachment) {
            res.status(404).json({ error: 'Attachment not found' });
            return;
        }

        res.set({
            'Content-Type': attachment.mimeType,
            'Content-Disposition': `attachment; filename="${attachment.filename}"`,
            'Content-Length': attachment.data.length.toString(),
        });

        res.send(attachment.data);
    }

    @Delete(':id')
    @HttpCode(HttpStatus.NO_CONTENT)
    @ApiOperation({ summary: 'Delete attachment' })
    @ApiParam({ name: 'id', description: 'Attachment ID' })
    @ApiResponse({ status: 204, description: 'Attachment deleted successfully' })
    @ApiResponse({ status: 404, description: 'Attachment not found' })
    async deleteAttachment(
        @Param('id', ParseUUIDPipe) id: string,
        @Request() req: any,
    ): Promise<void> {
        return this.attachmentService.deleteAttachment(id, req.user.tenantId);
    }

    @Get('storage/usage')
    @ApiOperation({ summary: 'Get tenant storage usage statistics' })
    @ApiResponse({ status: 200, description: 'Storage usage retrieved successfully' })
    async getStorageUsage(@Request() req: any): Promise<{
        totalFiles: number;
        totalSize: number;
        averageSize: number;
    }> {
        return this.attachmentService.getTenantStorageUsage(req.user.tenantId);
    }
}