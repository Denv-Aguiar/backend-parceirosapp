const multer = require("multer");
const path = require("path");
const fs = require("fs");

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const slug = req.storeSlug || "store";
    const dest = path.resolve(__dirname, "..", "uploads", "stores", slug);
    console.log("[uploadStoreImages] Criando diretório:", dest);
    fs.mkdirSync(dest, { recursive: true });
    cb(null, dest);
  },
  filename: (req, file, cb) => {
    const unique = Date.now() + "-" + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname) || ".jpg";
    const prefix = file.fieldname || "image";
    const filename = `${prefix}-${unique}${ext}`;
    console.log("[uploadStoreImages] Nome do arquivo:", filename);
    cb(null, filename);
  },
});

const fileFilter = (req, file, cb) => {
  const allowed = ["image/jpeg", "image/png", "image/jpg"];
  const isAllowed = allowed.includes(file.mimetype);
  console.log("[uploadStoreImages] File filter:", {
    fieldname: file.fieldname,
    mimetype: file.mimetype,
    isAllowed: isAllowed,
  });
  cb(null, isAllowed);
};

const uploadStoreImages = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 },
});

module.exports = uploadStoreImages;
