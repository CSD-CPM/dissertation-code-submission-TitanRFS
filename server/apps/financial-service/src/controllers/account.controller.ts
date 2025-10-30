import { Controller, Get, Post, Put, Delete, Body, Param, Query, Headers } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam, ApiQuery, ApiBearerAuth } from '@nestjs/swagger';
import { AccountService } from '../services/account.service';
import { ValidationHelper } from '../utils/validation';
import {
    CreateAccountRequestSchema,
    UpdateAccountRequestSchema,
    AccountQuerySchema,
    PaginatedResponse
} from '../schemas/financial.schemas';
import { PaginationQuerySchema } from '../schemas/common.schemas';
import { Account } from '../entities/account.entity';

@ApiTags('accounts')
@ApiBearerAuth()
@Controller('accounts')
export class AccountController {
    constructor(private readonly accountService: AccountService) { }

    @Post()
    @ApiOperation({ summary: 'Create a new account' })
    @ApiResponse({ status: 201, description: 'Account created successfully' })
    @ApiResponse({ status: 400, description: 'Invalid input data' })
    async createAccount(
        @Body() body: unknown,
        @Headers('x-tenant-id') tenantId: string,
    ): Promise<Account> {
        const createAccountDto = ValidationHelper.validateBody(CreateAccountRequestSchema, body);
        return this.accountService.createAccount(createAccountDto, tenantId);
    }

    @Get()
    @ApiOperation({ summary: 'Get all accounts' })
    @ApiQuery({ name: 'type', required: false, description: 'Filter by account type' })
    @ApiQuery({ name: 'isActive', required: false, description: 'Filter by active status' })
    @ApiQuery({ name: 'limit', required: false, description: 'Number of items per page' })
    @ApiQuery({ name: 'offset', required: false, description: 'Number of items to skip' })
    @ApiResponse({ status: 200, description: 'Accounts retrieved successfully' })
    async findAllAccounts(
        @Query() query: unknown,
        @Headers('x-tenant-id') tenantId: string,
    ): Promise<PaginatedResponse<Account>> {
        const accountQuery = ValidationHelper.validateQuery(AccountQuerySchema, query);
        const paginationQuery = ValidationHelper.validateQuery(PaginationQuerySchema, query);

        return this.accountService.findAllAccounts(tenantId, accountQuery, paginationQuery);
    }

    @Get(':id')
    @ApiOperation({ summary: 'Get account by ID' })
    @ApiParam({ name: 'id', description: 'Account ID' })
    @ApiResponse({ status: 200, description: 'Account retrieved successfully' })
    @ApiResponse({ status: 404, description: 'Account not found' })
    async findAccountById(
        @Param('id') id: string,
        @Headers('x-tenant-id') tenantId: string,
    ): Promise<Account> {
        return this.accountService.findAccountById(id, tenantId);
    }

    @Put(':id')
    @ApiOperation({ summary: 'Update account' })
    @ApiParam({ name: 'id', description: 'Account ID' })
    @ApiResponse({ status: 200, description: 'Account updated successfully' })
    @ApiResponse({ status: 404, description: 'Account not found' })
    @ApiResponse({ status: 400, description: 'Invalid input data' })
    async updateAccount(
        @Param('id') id: string,
        @Body() body: unknown,
        @Headers('x-tenant-id') tenantId: string,
    ): Promise<Account> {
        const updateAccountDto = ValidationHelper.validateBody(UpdateAccountRequestSchema, body);
        return this.accountService.updateAccount(id, updateAccountDto, tenantId);
    }

    @Delete(':id')
    @ApiOperation({ summary: 'Delete account' })
    @ApiParam({ name: 'id', description: 'Account ID' })
    @ApiResponse({ status: 204, description: 'Account deleted successfully' })
    @ApiResponse({ status: 404, description: 'Account not found' })
    @ApiResponse({ status: 400, description: 'Cannot delete account with transactions' })
    async deleteAccount(
        @Param('id') id: string,
        @Headers('x-tenant-id') tenantId: string,
    ): Promise<void> {
        await this.accountService.deleteAccount(id, tenantId);
    }

    @Get(':id/balance')
    @ApiOperation({ summary: 'Get account balance' })
    @ApiParam({ name: 'id', description: 'Account ID' })
    @ApiResponse({ status: 200, description: 'Account balance retrieved successfully' })
    @ApiResponse({ status: 404, description: 'Account not found' })
    async getAccountBalance(
        @Param('id') id: string,
        @Headers('x-tenant-id') tenantId: string,
    ): Promise<{ balance: number }> {
        const balance = await this.accountService.getAccountBalance(id, tenantId);
        return { balance };
    }
}