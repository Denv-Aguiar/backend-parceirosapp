const multer = require("multer");
const path = require("path");
const fs = require("fs");

// ===============================
// GARANTIR QUE AS PASTAS EXISTEM
// ===============================
const productsDir = path.join(__dirname, "..", "uploads", "products");
const addonsDir = path.join(__dirname, "..", "uploads", "addons");

// Cria pastas se não existirem
[productsDir, addonsDir].forEach((dir) => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
});

// ===============================
// CONFIGURAÇÃO DO STORAGE
// ===============================
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    // Se a rota for de produtos → salva em /products
    if (req.baseUrl.includes("products")) {
      cb(null, productsDir);
    }
    // Se for de complementos → salva em /addons
    else if (req.baseUrl.includes("addons")) {
      cb(null, addonsDir);
    }
    // Padrão (fallback)
    else {
      cb(null, productsDir);
    }
  },

  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname);
    cb(null, uniqueSuffix + ext);
  },
});

// ===============================
// FILTRO DE TIPOS PERMITIDOS
// ===============================
function fileFilter(req, file, cb) {
  const allowed = ["image/jpeg", "image/png", "image/jpg", "image/webp"];

  if (!allowed.includes(file.mimetype)) {
    return cb(new Error("Formato de imagem inválido!"), false);
  }

  cb(null, true);
}

module.exports = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 }, // Máx 5MB
});
