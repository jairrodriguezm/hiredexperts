import { Router } from 'express';
import { userController } from '../controllers/userController.js';

const router = Router();

router.get('/health', userController.health);
router.post('/register', userController.register);
router.post('/login', userController.login);
router.post('/logout', userController.logout);
router.get('/users/:id', userController.getUser);
router.put('/users/:id', userController.updateUser);

export default router;
