import { Controller, Get, Post, Put, Delete, Body, Param, Query, Headers } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam, ApiQuery, ApiBearerAuth } from '@nestjs/swagger';
import { TransactionService } from '../services/transaction.service';
import { ValidationHelper } from '../utils/validation';
import {
    CreateTransactionRequestSchema,
    UpdateTransactionRequestSchema,
    TransactionQuerySchema,
    PaginatedResponse
} from '../schemas/financial.schemas';
import { PaginationQuerySchema } from '../schemas/common.schemas';
import { Transaction } from '../entities/transaction.entity';

@ApiTags('transactions')
@ApiBearerAuth()
@Controller('transactions')
export class TransactionController {
    constructor(private readonly transactionService: TransactionService) { }

    @Post()
    @ApiOperation({ summary: 'Create a new transaction' })
    @ApiResponse({ status: 201, description: 'Transaction created successfully' })
    @ApiResponse({ status: 400, description: 'Invalid input data' })
    async createTransaction(
        @Body() body: unknown,
        @Headers('x-tenant-id') tenantId: string,
    ): Promise<Transaction> {
        const createTransactionDto = ValidationHelper.validateBody(CreateTransactionRequestSchema, body);
        return this.transactionService.createTransaction(createTransactionDto, tenantId);
    }

    @Get()
    @ApiOperation({ summary: 'Get all transactions' })
    @ApiQuery({ name: 'accountId', required: false, description: 'Filter by account ID' })
    @ApiQuery({ name: 'categoryId', required: false, description: 'Filter by category ID' })
    @ApiQuery({ name: 'type', required: false, description: 'Filter by transaction type' })
    @ApiQuery({ name: 'status', required: false, description: 'Filter by transaction status' })
    @ApiQuery({ name: 'startDate', required: false, description: 'Filter by start date' })
    @ApiQuery({ name: 'endDate', required: false, description: 'Filter by end date' })
    @ApiQuery({ name: 'referenceType', required: false, description: 'Filter by reference type' })
    @ApiQuery({ name: 'referenceId', required: false, description: 'Filter by reference ID' })
    @ApiQuery({ name: 'limit', required: false, description: 'Number of items per page' })
    @ApiQuery({ name: 'offset', required: false, description: 'Number of items to skip' })
    @ApiResponse({ status: 200, description: 'Transactions retrieved successfully' })
    async findAllTransactions(
        @Query() query: unknown,
        @Headers('x-tenant-id') tenantId: string,
    ): Promise<PaginatedResponse<Transaction>> {
        const transactionQuery = ValidationHelper.validateQuery(TransactionQuerySchema, query);
        const paginationQuery = ValidationHelper.validateQuery(PaginationQuerySchema, query);

        return this.transactionService.findAllTransactions(tenantId, transactionQuery, paginationQuery);
    }

    @Get('by-reference/:referenceType/:referenceId')
    @ApiOperation({ summary: 'Get transactions by reference' })
    @ApiParam({ name: 'referenceType', description: 'Reference type' })
    @ApiParam({ name: 'referenceId', description: 'Reference ID' })
    @ApiResponse({ status: 200, description: 'Transactions retrieved successfully' })
    async getTransactionsByReference(
        @Param('referenceType') referenceType: string,
        @Param('referenceId') referenceId: string,
        @Headers('x-tenant-id') tenantId: string,
    ): Promise<Transaction[]> {
        return this.transactionService.getTransactionsByReference(referenceType, referenceId, tenantId);
    }

    @Get(':id')
    @ApiOperation({ summary: 'Get transaction by ID' })
    @ApiParam({ name: 'id', description: 'Transaction ID' })
    @ApiResponse({ status: 200, description: 'Transaction retrieved successfully' })
    @ApiResponse({ status: 404, description: 'Transaction not found' })
    async findTransactionById(
        @Param('id') id: string,
        @Headers('x-tenant-id') tenantId: string,
    ): Promise<Transaction> {
        return this.transactionService.findTransactionById(id, tenantId);
    }

    @Put(':id')
    @ApiOperation({ summary: 'Update transaction' })
    @ApiParam({ name: 'id', description: 'Transaction ID' })
    @ApiResponse({ status: 200, description: 'Transaction updated successfully' })
    @ApiResponse({ status: 404, description: 'Transaction not found' })
    @ApiResponse({ status: 400, description: 'Invalid input data' })
    async updateTransaction(
        @Param('id') id: string,
        @Body() body: unknown,
        @Headers('x-tenant-id') tenantId: string,
    ): Promise<Transaction> {
        const updateTransactionDto = ValidationHelper.validateBody(UpdateTransactionRequestSchema, body);
        return this.transactionService.updateTransaction(id, updateTransactionDto, tenantId);
    }

    @Delete(':id')
    @ApiOperation({ summary: 'Delete transaction' })
    @ApiParam({ name: 'id', description: 'Transaction ID' })
    @ApiResponse({ status: 204, description: 'Transaction deleted successfully' })
    @ApiResponse({ status: 404, description: 'Transaction not found' })
    async deleteTransaction(
        @Param('id') id: string,
        @Headers('x-tenant-id') tenantId: string,
    ): Promise<void> {
        await this.transactionService.deleteTransaction(id, tenantId);
    }
}