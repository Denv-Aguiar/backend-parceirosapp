const multer = require("multer");
const path = require("path");
const fs = require("fs");

// Pastas de upload
const productsDir = path.join(__dirname, "..", "uploads", "products");
const addonsDir = path.join(__dirname, "..", "uploads", "addons");
const deliveriesDir = path.join(__dirname, "..", "uploads", "entregadores");

// Cria diretórios se não existirem
[productsDir, addonsDir, deliveriesDir].forEach((dir) => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
});

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    if (req.baseUrl.includes("products")) {
      return cb(null, productsDir);
    }
    if (req.baseUrl.includes("addons")) {
      return cb(null, addonsDir);
    }
    if (req.baseUrl.includes("delivery")) {
      return cb(null, deliveriesDir);
    }
    return cb(null, productsDir);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname);
    cb(null, uniqueSuffix + ext);
  },
});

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
  limits: { fileSize: 5 * 1024 * 1024 },
});
