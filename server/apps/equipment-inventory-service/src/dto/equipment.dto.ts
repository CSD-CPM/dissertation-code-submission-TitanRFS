import { IsString, IsEnum, IsOptional, IsNumber, IsDateString, IsPositive, Min, Max, MaxLength, MinLength } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { EquipmentStatus, EquipmentType } from '../entities/equipment.entity';

export class CreateEquipmentDto {
    @ApiProperty({ description: 'Equipment name', example: 'John Deere Tractor' })
    @IsString()
    @MinLength(1)
    @MaxLength(200)
    name: string;

    @ApiProperty({ description: 'Equipment type', enum: EquipmentType, example: EquipmentType.TRACTOR })
    @IsEnum(EquipmentType)
    type: EquipmentType;

    @ApiProperty({ description: 'Equipment model', example: '6102' })
    @IsString()
    @MinLength(1)
    @MaxLength(100)
    model: string;

    @ApiProperty({ description: 'Equipment manufacturer/brand', example: 'John Deere' })
    @IsString()
    @MinLength(1)
    @MaxLength(100)
    @Transform(({ obj }) => obj.manufacturer || obj.brand || '') // Handle both manufacturer and brand fields
    manufacturer: string;

    @ApiPropertyOptional({ description: 'Equipment serial number', example: 'DSASD23142' })
    @IsOptional()
    @IsString()
    @MinLength(1)
    @MaxLength(100)
    serialNumber?: string;

    @ApiPropertyOptional({ description: 'Manufacturing year', example: 2020 })
    @IsOptional()
    @IsNumber()
    @Min(1900)
    @Max(new Date().getFullYear() + 1)
    year?: number;

    @ApiPropertyOptional({ description: 'Equipment status', enum: EquipmentStatus, default: EquipmentStatus.ACTIVE })
    @IsOptional()
    @IsEnum(EquipmentStatus)
    status?: EquipmentStatus = EquipmentStatus.ACTIVE;

    @ApiPropertyOptional({ description: 'Purchase date', example: '2025-08-06' })
    @IsOptional()
    @IsDateString()
    purchaseDate?: string;

    @ApiPropertyOptional({ description: 'Purchase price', example: 500000 })
    @IsOptional()
    @IsNumber()
    @IsPositive()
    purchasePrice?: number;

    @ApiPropertyOptional({ description: 'Current value', example: 450000 })
    @IsOptional()
    @IsNumber()
    @IsPositive()
    currentValue?: number;

    @ApiPropertyOptional({ description: 'Equipment location', example: 'Greece' })
    @IsOptional()
    @IsString()
    @MaxLength(200)
    location?: string;

    @ApiPropertyOptional({ description: 'Equipment description' })
    @IsOptional()
    @IsString()
    description?: string;

    @ApiPropertyOptional({ description: 'Operating hours', example: 1500, default: 0 })
    @IsOptional()
    @IsNumber()
    @Min(0)
    operatingHours?: number = 0;

    @ApiPropertyOptional({ description: 'Fuel type', example: 'diesel' })
    @IsOptional()
    @IsString()
    @MaxLength(50)
    fuelType?: string;

    @ApiPropertyOptional({ description: 'Equipment capacity', example: '100HP' })
    @IsOptional()
    @IsString()
    @MaxLength(100)
    capacity?: string;

    @ApiPropertyOptional({ description: 'Warranty expiry date' })
    @IsOptional()
    @IsDateString()
    warrantyExpiry?: string;

    @ApiPropertyOptional({ description: 'Insurance expiry date' })
    @IsOptional()
    @IsDateString()
    insuranceExpiry?: string;

    @ApiPropertyOptional({ description: 'Last service date' })
    @IsOptional()
    @IsDateString()
    lastServiceDate?: string;

    @ApiPropertyOptional({ description: 'Next service due date' })
    @IsOptional()
    @IsDateString()
    nextServiceDue?: string;

    @ApiPropertyOptional({ description: 'Service interval in hours' })
    @IsOptional()
    @IsNumber()
    @IsPositive()
    serviceIntervalHours?: number;

    @ApiPropertyOptional({ description: 'Additional notes' })
    @IsOptional()
    @IsString()
    notes?: string;
}

export class UpdateEquipmentDto {
    @ApiPropertyOptional({ description: 'Equipment name', example: 'John Deere Tractor' })
    @IsOptional()
    @IsString()
    @MinLength(1)
    @MaxLength(200)
    name?: string;

    @ApiPropertyOptional({ description: 'Equipment type', enum: EquipmentType })
    @IsOptional()
    @IsEnum(EquipmentType)
    type?: EquipmentType;

    @ApiPropertyOptional({ description: 'Equipment model', example: '6102' })
    @IsOptional()
    @IsString()
    @MinLength(1)
    @MaxLength(100)
    model?: string;

    @ApiPropertyOptional({ description: 'Equipment manufacturer/brand', example: 'John Deere' })
    @IsOptional()
    @IsString()
    @MinLength(1)
    @MaxLength(100)
    @Transform(({ obj }) => obj.manufacturer || obj.brand || undefined)
    manufacturer?: string;

    @ApiPropertyOptional({ description: 'Equipment serial number', example: 'DSASD23142' })
    @IsOptional()
    @IsString()
    @MinLength(1)
    @MaxLength(100)
    serialNumber?: string;

    @ApiPropertyOptional({ description: 'Manufacturing year', example: 2020 })
    @IsOptional()
    @IsNumber()
    @Min(1900)
    @Max(new Date().getFullYear() + 1)
    year?: number;

    @ApiPropertyOptional({ description: 'Equipment status', enum: EquipmentStatus })
    @IsOptional()
    @IsEnum(EquipmentStatus)
    status?: EquipmentStatus;

    @ApiPropertyOptional({ description: 'Purchase date', example: '2025-08-06' })
    @IsOptional()
    @IsDateString()
    purchaseDate?: string;

    @ApiPropertyOptional({ description: 'Purchase price', example: 500000 })
    @IsOptional()
    @IsNumber()
    @IsPositive()
    purchasePrice?: number;

    @ApiPropertyOptional({ description: 'Current value', example: 450000 })
    @IsOptional()
    @IsNumber()
    @IsPositive()
    currentValue?: number;

    @ApiPropertyOptional({ description: 'Equipment location', example: 'Greece' })
    @IsOptional()
    @IsString()
    @MaxLength(200)
    location?: string;

    @ApiPropertyOptional({ description: 'Equipment description' })
    @IsOptional()
    @IsString()
    description?: string;

    @ApiPropertyOptional({ description: 'Operating hours', example: 1500 })
    @IsOptional()
    @IsNumber()
    @Min(0)
    operatingHours?: number;

    @ApiPropertyOptional({ description: 'Fuel type', example: 'diesel' })
    @IsOptional()
    @IsString()
    @MaxLength(50)
    fuelType?: string;

    @ApiPropertyOptional({ description: 'Equipment capacity', example: '100HP' })
    @IsOptional()
    @IsString()
    @MaxLength(100)
    capacity?: string;

    @ApiPropertyOptional({ description: 'Warranty expiry date' })
    @IsOptional()
    @IsDateString()
    warrantyExpiry?: string;

    @ApiPropertyOptional({ description: 'Insurance expiry date' })
    @IsOptional()
    @IsDateString()
    insuranceExpiry?: string;

    @ApiPropertyOptional({ description: 'Last service date' })
    @IsOptional()
    @IsDateString()
    lastServiceDate?: string;

    @ApiPropertyOptional({ description: 'Next service due date' })
    @IsOptional()
    @IsDateString()
    nextServiceDue?: string;

    @ApiPropertyOptional({ description: 'Service interval in hours' })
    @IsOptional()
    @IsNumber()
    @IsPositive()
    serviceIntervalHours?: number;

    @ApiPropertyOptional({ description: 'Additional notes' })
    @IsOptional()
    @IsString()
    notes?: string;
}

