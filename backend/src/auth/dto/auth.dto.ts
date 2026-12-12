import { IsEmail, IsNotEmpty, IsString, MaxLength, MinLength } from 'class-validator';

export class RegisterDto {
  @IsString() @IsNotEmpty() @MaxLength(100)
  name!: string;

  @IsEmail() @MaxLength(255)
  email!: string;

  // 72 bytes is bcrypt's input limit.
  @IsString() @MinLength(8, { message: 'password must be at least 8 characters' }) @MaxLength(72)
  password!: string;
}

export class LoginDto {
  @IsEmail()
  email!: string;

  @IsString() @IsNotEmpty()
  password!: string;
}
