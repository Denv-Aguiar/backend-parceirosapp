const express = require('express');
const router = express.Router();
const PublicServiceController = require('../controllers/PublicServiceController');

// Middleware de autenticacao do cliente (opcional em algumas rotas)
const clientAuthMiddleware = require('../middlewares/clientAuthMiddleware');

// ===================================================
// ROTAS PUBLICAS DE SERVICOS (sem autenticacao)
// ===================================================
router.get('/services', PublicServiceController.listPublicServices);
router.get('/services/:id', PublicServiceController.getServiceDetails);

// ===================================================
// ROTAS DE CALENDARIO E HORARIOS (sem autenticacao)
// ===================================================
router.get('/calendar', PublicServiceController.getAvailableCalendar);
router.get('/available-slots', PublicServiceController.getAvailableSlots);

// ===================================================
// ROTAS DE AGENDAMENTOS (cliente autenticado)
// ===================================================
router.post('/appointments', clientAuthMiddleware, PublicServiceController.createAppointment);
router.get('/appointments', clientAuthMiddleware, PublicServiceController.listClientAppointments);
router.patch('/appointments/:id/cancel', clientAuthMiddleware, PublicServiceController.cancelAppointment);

module.exports = router;
