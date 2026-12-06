import { CustomerInMemoryRepository } from '../../../test/utils/customer.in-memory-repository';
import { SequentialIdGenerator } from '../../../test/utils/fakes';
import { unwrap, unwrapError } from '../../../test/utils/result';
import { CreateCustomerUseCase } from './create-customer.use-case';

describe('CreateCustomerUseCase', () => {
  const input = { name: 'Ana Perez', email: 'ana@example.com', phone: '3001234567' };
  const build = () => {
    const repository = new CustomerInMemoryRepository();
    return { repository, useCase: new CreateCustomerUseCase(repository, new SequentialIdGenerator()) };
  };

  it('creates and stores the customer with a generated id', async () => {
    const { repository, useCase } = build();

    const customer = unwrap(await useCase.execute(input));

    expect(customer.properties).toEqual({ id: 'id-1', ...input });
    expect(repository.customers.get('id-1')).toBe(customer);
  });

  it('rejects invalid data without storing anything', async () => {
    const { repository, useCase } = build();

    const error = unwrapError(await useCase.execute({ ...input, email: 'not-an-email' }));

    expect(error).toEqual({ type: 'INVALID_CUSTOMER', reason: 'email is not valid' });
    expect(repository.customers.size).toBe(0);
  });
});
