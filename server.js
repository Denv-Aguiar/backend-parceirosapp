require("dotenv").config();
const express = require("express");
const cors = require("cors");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3333;

/* ======================================
   IMPORTAÇÃO DO BANCO E MODELS
====================================== */
const { sequelize } = require("./src/models");

/* ======================================
   IMPORTAÇÃO DAS ROTAS
====================================== */
const mainRoutes = require("./src/routes"); // auth, me, admin, etc.
const categoryRoutes = require("./src/routes/categories");
const productRoutes = require("./src/routes/products");
const addonRoutes = require("./src/routes/addons");
const orderRoutes = require("./src/routes/orders");

/* ======================================
   MIDDLEWARES PRINCIPAIS
====================================== */
app.use(
  cors({
    origin: "*",
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH"],
  })
);

app.use(express.json({ limit: "20mb" }));
app.use(express.urlencoded({ extended: true }));

/* ======================================
   STATIC FILES (UPLOADS)
====================================== */
// 🔥 CORRIGIDO: pasta uploads REAL está em: /src/uploads
app.use("/uploads", express.static(path.join(__dirname, "src/uploads")));

/* ======================================
   ROTAS
====================================== */
app.use("/api", mainRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/products", productRoutes);
app.use("/api/addons", addonRoutes);
app.use("/api/orders", orderRoutes);

/* ======================================
   INICIALIZAÇÃO DO SERVIDOR + DATABASE
====================================== */
sequelize
  .authenticate()
  .then(() => {
    console.log("💾 DATABASE OK — Conexão bem-sucedida!");

    return sequelize.sync(); // mantém estrutura de antes
  })
  .then(() => {
    app.listen(PORT, () => {
      console.log(`🚀 SERVER ON — Rodando em: http://localhost:${PORT}`);
      console.log(`📂 UPLOADS: http://localhost:${PORT}/uploads\n`);
    });
  })
  .catch((err) => {
    console.error("❌ ERRO AO INICIAR SERVIDOR:", err);
  });
