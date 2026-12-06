import { Controller, Get, Param } from '@nestjs/common';
import { ApiBadRequestResponse, ApiNotFoundResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { GetProductPort } from '../../../application/ports/in/get-product.port';
import { ListProductsPort } from '../../../application/ports/in/list-products.port';
import { toHttpException } from '../errors/to-http-exception';
import { ProductIdParams } from './product-id.params';
import { ProductResponse } from './product.response';

@ApiTags('products')
@Controller('products')
export class ProductsController {
  constructor(
    private readonly listProducts: ListProductsPort,
    private readonly getProduct: GetProductPort,
  ) {}

  @Get()
  @ApiOkResponse({ type: [ProductResponse] })
  async findAll(): Promise<ProductResponse[]> {
    return (await this.listProducts.execute()).match(
      (products) => products.map((product) => ProductResponse.from(product)),
      (error) => {
        throw toHttpException(error);
      },
    );
  }

  @Get(':productId')
  @ApiOkResponse({ type: ProductResponse })
  @ApiBadRequestResponse({ description: 'Malformed product id' })
  @ApiNotFoundResponse({ description: 'The product does not exist' })
  async findOne(@Param() { productId }: ProductIdParams): Promise<ProductResponse> {
    return (await this.getProduct.execute(productId)).match(
      (product) => ProductResponse.from(product),
      (error) => {
        throw toHttpException(error);
      },
    );
  }
}
