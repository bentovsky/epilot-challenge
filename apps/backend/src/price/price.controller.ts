import { Controller, Get } from '@nestjs/common';
import { PriceService } from './price.service';

interface PriceResponseDto {
  price: number;
  updatedAt: string;
  isReady: boolean;
}

@Controller('price')
export class PriceController {
  constructor(private readonly priceService: PriceService) {}

  @Get()
  getPrice(): PriceResponseDto {
    const { price, updatedAt, isReady } = this.priceService.getPrice();

    return {
      price,
      updatedAt: updatedAt.toISOString(),
      isReady,
    };
  }
}
