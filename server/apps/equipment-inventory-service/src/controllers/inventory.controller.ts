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
    ParseBoolPipe,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery, ApiBody, ApiBearerAuth } from '@nestjs/swagger';
import { InventoryService } from '../services/inventory.service';
import { CreateInventoryItem, UpdateInventoryItem } from '../schemas/inventory-item.schema';
import { ItemCategory } from '../entities/inventory-item.entity';

@ApiTags('inventory')
@ApiBearerAuth()
@Controller('inventory')
export class InventoryController {
    constructor(private readonly inventoryService: InventoryService) { }

    @Post()
    @ApiOperation({ summary: 'Create new inventory item' })
    @ApiResponse({ status: 201, description: 'Inventory item created successfully' })
    @ApiResponse({ status: 409, description: 'Item with SKU or barcode already exists' })
    create(@Body() createItemData: CreateInventoryItem) {
        return this.inventoryService.create(createItemData);
    }

    @Get()
    @ApiOperation({ summary: 'Get all inventory items with pagination and filters' })
    @ApiQuery({ name: 'page', required: false, type: Number })
    @ApiQuery({ name: 'limit', required: false, type: Number })
    @ApiQuery({ name: 'category', required: false, enum: ItemCategory })
    @ApiQuery({ name: 'isActive', required: false, type: Boolean })
    @ApiQuery({ name: 'lowStock', required: false, type: Boolean })
    @ApiQuery({ name: 'supplier', required: false, type: String })
    findAll(
        @Query('page', new ParseIntPipe({ optional: true })) page?: number,
        @Query('limit', new ParseIntPipe({ optional: true })) limit?: number,
        @Query('category') category?: ItemCategory,
        @Query('isActive', new ParseBoolPipe({ optional: true })) isActive?: boolean,
        @Query('lowStock', new ParseBoolPipe({ optional: true })) lowStock?: boolean,
        @Query('supplier') supplier?: string,
    ) {
        return this.inventoryService.findAll(page, limit, category, isActive, lowStock, supplier);
    }

    @Get('stats')
    @ApiOperation({ summary: 'Get inventory statistics' })
    getStats() {
        return this.inventoryService.getInventoryStats();
    }

    @Get('low-stock')
    @ApiOperation({ summary: 'Get items with low stock' })
    findLowStock() {
        return this.inventoryService.findLowStock();
    }

    @Get('expiring')
    @ApiOperation({ summary: 'Get items expiring soon' })
    @ApiQuery({ name: 'days', required: false, type: Number })
    findExpiring(@Query('days', new ParseIntPipe({ optional: true })) days?: number) {
        return this.inventoryService.findExpiring(days);
    }

    @Get('category/:category')
    @ApiOperation({ summary: 'Get items by category' })
    findByCategory(@Param('category') category: ItemCategory) {
        return this.inventoryService.findByCategory(category);
    }

    @Get('sku/:sku')
    @ApiOperation({ summary: 'Get item by SKU' })
    @ApiResponse({ status: 200, description: 'Item found' })
    @ApiResponse({ status: 404, description: 'Item not found' })
    findBySku(@Param('sku') sku: string) {
        return this.inventoryService.findBySku(sku);
    }

    @Get('barcode/:barcode')
    @ApiOperation({ summary: 'Get item by barcode' })
    @ApiResponse({ status: 200, description: 'Item found' })
    @ApiResponse({ status: 404, description: 'Item not found' })
    findByBarcode(@Param('barcode') barcode: string) {
        return this.inventoryService.findByBarcode(barcode);
    }

    @Get(':id')
    @ApiOperation({ summary: 'Get inventory item by ID' })
    @ApiResponse({ status: 200, description: 'Item found' })
    @ApiResponse({ status: 404, description: 'Item not found' })
    findOne(@Param('id', ParseUUIDPipe) id: string) {
        return this.inventoryService.findOne(id);
    }

    @Patch(':id')
    @ApiOperation({ summary: 'Update inventory item' })
    @ApiResponse({ status: 200, description: 'Item updated successfully' })
    @ApiResponse({ status: 404, description: 'Item not found' })
    @ApiResponse({ status: 409, description: 'SKU or barcode already exists' })
    update(
        @Param('id', ParseUUIDPipe) id: string,
        @Body() updateItemData: UpdateInventoryItem,
    ) {
        return this.inventoryService.update(id, updateItemData);
    }

    @Delete(':id')
    @ApiOperation({ summary: 'Delete inventory item' })
    @ApiResponse({ status: 200, description: 'Item deleted successfully' })
    @ApiResponse({ status: 404, description: 'Item not found' })
    remove(@Param('id', ParseUUIDPipe) id: string) {
        return this.inventoryService.remove(id);
    }



    @Get('supplier/:supplier')
    @ApiOperation({ summary: 'Get items by supplier' })
    findBySupplier(@Param('supplier') supplier: string) {
        return this.inventoryService.findBySupplier(supplier);
    }

    @Post('bulk-update-prices')
    @ApiOperation({ summary: 'Bulk update prices for supplier items' })
    @ApiBody({
        schema: {
            type: 'object',
            properties: {
                supplier: { type: 'string' },
                priceAdjustment: { type: 'number' },
                adjustmentType: { enum: ['percentage', 'fixed'] },
            },
            required: ['supplier', 'priceAdjustment'],
        },
    })
    @ApiResponse({ status: 200, description: 'Prices updated successfully' })
    bulkUpdatePrices(@Body() body: {
        supplier: string;
        priceAdjustment: number;
        adjustmentType?: 'percentage' | 'fixed';
    }) {
        return this.inventoryService.bulkUpdatePrices(
            body.supplier,
            body.priceAdjustment,
            body.adjustmentType,
        );
    }

    @Get('reorder-report')
    @ApiOperation({ summary: 'Generate reorder report for low stock items' })
    generateReorderReport() {
        return this.inventoryService.generateReorderReport();
    }
}