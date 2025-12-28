const express = require('express');
const router = express.Router();
const ServiceController = require('../controllers/ServiceController');
const AppointmentController = require('../controllers/AppointmentController');
const multer = require('multer');
const path = require('path');

// Configuracao do Multer para upload de imagens de servicos
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, '../uploads/services'));
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif|webp/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);

    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Apenas imagens sao permitidas'));
    }
  },
});

// ===================================================
// ROTAS DE SERVICOS (Painel Parceiro)
// ===================================================
router.get('/services', ServiceController.listServices);
router.get('/services/:id', ServiceController.getService);
router.post('/services', upload.single('image'), ServiceController.createService);
router.put('/services/:id', upload.single('image'), ServiceController.updateService);
router.delete('/services/:id', ServiceController.deleteService);

// ===================================================
// ROTAS DE CATEGORIAS DE SERVICOS
// ===================================================
router.get('/categories', ServiceController.listCategories);
router.post('/categories', ServiceController.createCategory);
router.put('/categories/:id', ServiceController.updateCategory);
router.delete('/categories/:id', ServiceController.deleteCategory);

// ===================================================
// ROTAS DE AGENDAMENTOS (Painel Parceiro)
// ===================================================
router.get('/appointments', AppointmentController.listAppointments);
router.get('/appointments/:id', AppointmentController.getAppointment);
router.patch('/appointments/:id/status', AppointmentController.updateStatus);

// ===================================================
// ROTAS DE CLIENTES
// ===================================================
router.get('/clients', AppointmentController.listClients);

// ===================================================
// ROTAS DE DISPONIBILIDADE/HORARIOS
// ===================================================
router.get('/availability', AppointmentController.getAvailability);
router.post('/availability', AppointmentController.setAvailability);

// ===================================================
// ROTAS DE DATAS BLOQUEADAS
// ===================================================
router.get('/blocked-dates', AppointmentController.getBlockedDates);
router.post('/blocked-dates', AppointmentController.addBlockedDate);
router.delete('/blocked-dates/:id', AppointmentController.removeBlockedDate);

module.exports = router;
