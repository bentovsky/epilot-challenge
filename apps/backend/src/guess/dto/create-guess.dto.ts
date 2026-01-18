import { IsIn, IsNotEmpty } from 'class-validator';

export class CreateGuessDto {
  /**
   * The direction of the guess ('up' or 'down').
   * Note: The definite assignment assertion (!) is used because class-validator
   * decorators validate and transform this field before use in the application.
   */
  @IsNotEmpty()
  @IsIn(['up', 'down'])
  direction!: 'up' | 'down';
}
