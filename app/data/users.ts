export type UserRole = 'admin' | 'qa';

export interface User {
  email: string;
  password: string;
  name: string;
  role: UserRole;
  locked: boolean;
}

export const users: User[] = [
  {
    email: 'admin@testflow.ai',
    password: 'Admin@123',
    name: 'Aarav Admin',
    role: 'admin',
    locked: false
  },
  {
    email: 'qa@testflow.ai',
    password: 'Qa@123',
    name: 'Quinn QA',
    role: 'qa',
    locked: false
  },
  {
    email: 'locked@testflow.ai',
    password: 'Locked@123',
    name: 'Lena Locked',
    role: 'qa',
    locked: true
  }
];
