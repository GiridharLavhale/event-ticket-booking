export type Role = 'USER' | 'ADMIN';

export interface User {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: Role;
  createdAt: Date;
}

export type NewUser = Omit<User, 'id' | 'createdAt'>;

/** A user as exposed over the API (never includes the password hash). */
export type PublicUser = Omit<User, 'passwordHash'>;
