import {
    Controller,
    Get,
    Post,
    Body,
    Patch,
    Param,
    Delete,
    Query,
    ParseUUIDPipe,
    ParseIntPipe,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery, ApiBody, ApiBearerAuth } from '@nestjs/swagger';
import { StockService } from '../services/stock.service';
import { CreateStockLevel, UpdateStockLevel } from '../schemas/stock-level.schema';
import { CreateStockMovement } from '../schemas/stock-movement.schema';
import { MovementType } from '../entities/stock-movement.entity';

@ApiTags('stock')
@ApiBearerAuth()
@Controller('stock')
export class StockController {
    constructor(private readonly stockService: StockService) { }

    @Post('levels')
    @ApiOperation({ summary: 'Create stock level' })
    @ApiResponse({ status: 201, description: 'Stock level created successfully' })
    @ApiResponse({ status: 404, description: 'Inventory item not found' })
    createStockLevel(@Body() createStockData: CreateStockLevel) {
        return this.stockService.createStockLevel(createStockData);
    }

    @Get('levels')
    @ApiOperation({ summary: 'Get stock levels with pagination and filters' })
    @ApiQuery({ name: 'page', required: false, type: Number })
    @ApiQuery({ name: 'limit', required: false, type: Number })
    @ApiQuery({ name: 'itemId', required: false, type: String })
    @ApiQuery({ name: 'location', required: false, type: String })
    getStockLevels(
        @Query('page', new ParseIntPipe({ optional: true })) page?: number,
        @Query('limit', new ParseIntPipe({ optional: true })) limit?: number,
        @Query('itemId') itemId?: string,
        @Query('location') location?: string,
    ) {
        return this.stockService.findStockLevels(page, limit, itemId, location);
    }

    @Get('movements')
    @ApiOperation({ summary: 'Get stock movements with pagination and filters' })
    @ApiQuery({ name: 'page', required: false, type: Number })
    @ApiQuery({ name: 'limit', required: false, type: Number })
    @ApiQuery({ name: 'itemId', required: false, type: String })
    @ApiQuery({ name: 'type', required: false, enum: MovementType })
    getMovements(
        @Query('page', new ParseIntPipe({ optional: true })) page?: number,
        @Query('limit', new ParseIntPipe({ optional: true })) limit?: number,
        @Query('itemId') itemId?: string,
        @Query('type') type?: MovementType,
    ) {
        return this.stockService.findMovements(page, limit, itemId, type);
    }

    @Post('movements')
    @ApiOperation({ summary: 'Create stock movement' })
    @ApiResponse({ status: 201, description: 'Stock movement created successfully' })
    @ApiResponse({ status: 404, description: 'Inventory item not found' })
    @ApiResponse({ status: 409, description: 'Insufficient stock available' })
    createMovement(@Body() createMovementData: CreateStockMovement) {
        return this.stockService.createMovement(createMovementData);
    }

    @Get('summary')
    @ApiOperation({ summary: 'Get stock summary statistics' })
    getSummary() {
        return this.stockService.getStockSummary();
    }

    @Post('receive')
    @ApiOperation({ summary: 'Receive stock (inbound movement)' })
    @ApiBody({
        schema: {
            type: 'object',
            properties: {
                itemId: { type: 'string', format: 'uuid' },
                quantity: { type: 'number', minimum: 0.001 },
                unitCost: { type: 'number', minimum: 0 },
                location: { type: 'string' },
                batchNumber: { type: 'string' },
                referenceNumber: { type: 'string' },
                performedBy: { type: 'string', format: 'uuid' },
                notes: { type: 'string' },
            },
            required: ['itemId', 'quantity', 'performedBy'],
        },
    })
    @ApiResponse({ status: 201, description: 'Stock received successfully' })
    receiveStock(@Body() receiveData: {
        itemId: string;
        quantity: number;
        unitCost?: number;
        location?: string;
        batchNumber?: string;
        referenceNumber?: string;
        performedBy: string;
        notes?: string;
    }) {
        const movementData: CreateStockMovement = {
            ...receiveData,
            type: MovementType.IN,
            reason: 'purchase' as any,
            toLocation: receiveData.location,
        };

        return this.stockService.createMovement(movementData);
    }

    @Post('issue')
    @ApiOperation({ summary: 'Issue stock (outbound movement)' })
    @ApiBody({
        schema: {
            type: 'object',
            properties: {
                itemId: { type: 'string', format: 'uuid' },
                quantity: { type: 'number', minimum: 0.001 },
                location: { type: 'string' },
                batchNumber: { type: 'string' },
                referenceNumber: { type: 'string' },
                referenceType: { type: 'string' },
                referenceId: { type: 'string', format: 'uuid' },
                performedBy: { type: 'string', format: 'uuid' },
                notes: { type: 'string' },
            },
            required: ['itemId', 'quantity', 'performedBy'],
        },
    })
    @ApiResponse({ status: 201, description: 'Stock issued successfully' })
    @ApiResponse({ status: 409, description: 'Insufficient stock available' })
    issueStock(@Body() issueData: {
        itemId: string;
        quantity: number;
        location?: string;
        batchNumber?: string;
        referenceNumber?: string;
        referenceType?: string;
        referenceId?: string;
        performedBy: string;
        notes?: string;
    }) {
        const movementData: CreateStockMovement = {
            ...issueData,
            type: MovementType.OUT,
            reason: 'use' as any,
            fromLocation: issueData.location,
        };

        return this.stockService.createMovement(movementData);
    }

    @Post('transfer')
    @ApiOperation({ summary: 'Transfer stock between locations' })
    @ApiBody({
        schema: {
            type: 'object',
            properties: {
                itemId: { type: 'string', format: 'uuid' },
                quantity: { type: 'number', minimum: 0.001 },
                fromLocation: { type: 'string' },
                toLocation: { type: 'string' },
                batchNumber: { type: 'string' },
                referenceNumber: { type: 'string' },
                performedBy: { type: 'string', format: 'uuid' },
                notes: { type: 'string' },
            },
            required: ['itemId', 'quantity', 'fromLocation', 'toLocation', 'performedBy'],
        },
    })
    @ApiResponse({ status: 201, description: 'Stock transferred successfully' })
    @ApiResponse({ status: 409, description: 'Insufficient stock available at source location' })
    transferStock(@Body() transferData: {
        itemId: string;
        quantity: number;
        fromLocation: string;
        toLocation: string;
        batchNumber?: string;
        referenceNumber?: string;
        performedBy: string;
        notes?: string;
    }) {
        const movementData: CreateStockMovement = {
            ...transferData,
            type: MovementType.TRANSFER,
            reason: 'transfer' as any,
        };

        return this.stockService.createMovement(movementData);
    }

    @Post('adjust')
    @ApiOperation({ summary: 'Adjust stock quantity' })
    @ApiBody({
        schema: {
            type: 'object',
            properties: {
                itemId: { type: 'string', format: 'uuid' },
                quantity: { type: 'number' }, // Can be positive or negative
                location: { type: 'string' },
                batchNumber: { type: 'string' },
                referenceNumber: { type: 'string' },
                performedBy: { type: 'string', format: 'uuid' },
                notes: { type: 'string' },
            },
            required: ['itemId', 'quantity', 'performedBy'],
        },
    })
    @ApiResponse({ status: 201, description: 'Stock adjusted successfully' })
    @ApiResponse({ status: 409, description: 'Adjustment would result in negative stock' })
    adjustStock(@Body() adjustData: {
        itemId: string;
        quantity: number;
        location?: string;
        batchNumber?: string;
        referenceNumber?: string;
        performedBy: string;
        notes?: string;
    }) {
        const movementData: CreateStockMovement = {
            ...adjustData,
            quantity: Math.abs(adjustData.quantity),
            type: MovementType.ADJUSTMENT,
            reason: 'adjustment' as any,
            fromLocation: adjustData.location,
            toLocation: adjustData.location,
        };

        return this.stockService.createMovement(movementData);
    }

    @Post('initialize')
    @ApiOperation({ summary: 'Initialize stock levels for items without stock tracking' })
    @ApiResponse({ status: 201, description: 'Stock levels initialized successfully' })
    initializeStockLevels() {
        return this.stockService.initializeStockLevels();
    }

    @Post('add-initial-stock')
    @ApiOperation({ summary: 'Add initial stock to an item' })
    @ApiBody({
        schema: {
            type: 'object',
            properties: {
                itemId: { type: 'string', format: 'uuid' },
                quantity: { type: 'number', minimum: 0.001 },
                unitCost: { type: 'number', minimum: 0 },
                location: { type: 'string' },
                performedBy: { type: 'string', format: 'uuid' },
                notes: { type: 'string' },
            },
            required: ['itemId', 'quantity'],
        },
    })
    @ApiResponse({ status: 201, description: 'Initial stock added successfully' })
    addInitialStock(@Body() stockData: {
        itemId: string;
        quantity: number;
        unitCost?: number;
        location?: string;
        performedBy?: string;
        notes?: string;
    }) {
        return this.stockService.addInitialStock(
            stockData.itemId,
            stockData.quantity,
            stockData.unitCost,
            stockData.location,
            stockData.performedBy || 'system',
            stockData.notes
        );
    }
}