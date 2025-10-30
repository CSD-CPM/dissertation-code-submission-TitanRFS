import { Controller, Get, Query, BadRequestException } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery } from '@nestjs/swagger';
import { ReportsService } from '../services/reports.service';

@ApiTags('Financial Reports')
@Controller('reports')
export class ReportsController {
    constructor(private readonly reportsService: ReportsService) {}

    @Get('balance-sheet')
    @ApiOperation({ summary: 'Generate balance sheet report' })
    @ApiQuery({ name: 'date', description: 'Date for balance sheet (YYYY-MM-DD)', required: true })
    @ApiResponse({ 
        status: 200, 
        description: 'Balance sheet data',
        schema: {
            type: 'object',
            properties: {
                assets: { type: 'object' },
                liabilities: { type: 'object' },
                equity: { type: 'object' },
                totalAssets: { type: 'number' },
                totalLiabilities: { type: 'number' },
                totalEquity: { type: 'number' }
            }
        }
    })
    async getBalanceSheet(@Query('date') date: string) {
        if (!date) {
            throw new BadRequestException('Date parameter is required');
        }

        if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
            throw new BadRequestException('Date must be in YYYY-MM-DD format');
        }

        return await this.reportsService.generateBalanceSheet(date);
    }

    @Get('income-statement')
    @ApiOperation({ summary: 'Generate income statement report' })
    @ApiQuery({ name: 'startDate', description: 'Start date (YYYY-MM-DD)', required: true })
    @ApiQuery({ name: 'endDate', description: 'End date (YYYY-MM-DD)', required: true })
    @ApiResponse({ 
        status: 200, 
        description: 'Income statement data',
        schema: {
            type: 'object',
            properties: {
                revenue: { type: 'object' },
                expenses: { type: 'object' },
                netIncome: { type: 'number' }
            }
        }
    })
    async getIncomeStatement(@Query('startDate') startDate: string, @Query('endDate') endDate: string) {
        if (!startDate || !endDate) {
            throw new BadRequestException('Both startDate and endDate parameters are required');
        }

        if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate) || !/^\d{4}-\d{2}-\d{2}$/.test(endDate)) {
            throw new BadRequestException('Dates must be in YYYY-MM-DD format');
        }

        return await this.reportsService.generateIncomeStatement(startDate, endDate);
    }

    @Get('cash-flow')
    @ApiOperation({ summary: 'Generate cash flow statement' })
    @ApiQuery({ name: 'startDate', description: 'Start date (YYYY-MM-DD)', required: true })
    @ApiQuery({ name: 'endDate', description: 'End date (YYYY-MM-DD)', required: true })
    @ApiResponse({ 
        status: 200, 
        description: 'Cash flow data',
        schema: {
            type: 'object',
            properties: {
                operating: { type: 'object' },
                investing: { type: 'object' },
                financing: { type: 'object' },
                netCashFlow: { type: 'number' }
            }
        }
    })
    async getCashFlow(@Query('startDate') startDate: string, @Query('endDate') endDate: string) {
        if (!startDate || !endDate) {
            throw new BadRequestException('Both startDate and endDate parameters are required');
        }

        if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate) || !/^\d{4}-\d{2}-\d{2}$/.test(endDate)) {
            throw new BadRequestException('Dates must be in YYYY-MM-DD format');
        }

        return await this.reportsService.generateCashFlow(startDate, endDate);
    }

    @Get('expenses-by-category')
    @ApiOperation({ summary: 'Generate expenses by category report' })
    @ApiQuery({ name: 'startDate', description: 'Start date (YYYY-MM-DD)', required: true })
    @ApiQuery({ name: 'endDate', description: 'End date (YYYY-MM-DD)', required: true })
    @ApiResponse({ 
        status: 200, 
        description: 'Expenses by category data',
        schema: {
            type: 'object',
            additionalProperties: {
                type: 'object',
                properties: {
                    amount: { type: 'number' },
                    percentage: { type: 'number' },
                    transactions: { type: 'number' }
                }
            }
        }
    })
    async getExpensesByCategory(@Query('startDate') startDate: string, @Query('endDate') endDate: string) {
        if (!startDate || !endDate) {
            throw new BadRequestException('Both startDate and endDate parameters are required');
        }

        if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate) || !/^\d{4}-\d{2}-\d{2}$/.test(endDate)) {
            throw new BadRequestException('Dates must be in YYYY-MM-DD format');
        }

        return await this.reportsService.generateExpensesByCategory(startDate, endDate);
    }
}
