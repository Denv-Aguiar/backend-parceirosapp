const multer = require("multer");
const path = require("path");
const fs = require("fs");

// Pasta temporária inicial - vamos mover depois
const tempDir = path.join(__dirname, "..", "uploads", "temp-pharmacy");

// Cria diretório temp se não existir
if (!fs.existsSync(tempDir)) {
  fs.mkdirSync(tempDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    // Salva temporariamente - vamos mover no controller
    cb(null, tempDir);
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
    return cb(
      new Error("Formato de imagem inválido! Use JPG, PNG ou WEBP"),
      false
    );
  }
  cb(null, true);
}

module.exports = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
});
