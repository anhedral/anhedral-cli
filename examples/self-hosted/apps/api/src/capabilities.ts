import { authRoutes } from './features/auth';
import { storageRoutes } from './features/storage';

export const capabilities = authRoutes.route('/', storageRoutes);
