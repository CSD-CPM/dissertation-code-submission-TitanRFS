import {
    Controller,
    Post,
    Body,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { StockService } from '../services/stock.service';
import { CreateStockMovement } from '../schemas/stock-movement.schema';

@ApiTags('stock-movements')
@ApiBearerAuth()
@Controller('stock-movements')
export class StockMovementsController {
    constructor(private readonly stockService: StockService) { }

    @Post()
    @ApiOperation({ summary: 'Create stock movement (API Gateway alias)' })
    @ApiResponse({ status: 201, description: 'Stock movement created successfully' })
    @ApiResponse({ status: 404, description: 'Inventory item not found' })
    @ApiResponse({ status: 409, description: 'Insufficient stock available' })
    createMovement(@Body() createMovementData: CreateStockMovement) {
        return this.stockService.createMovement(createMovementData);
    }
}
