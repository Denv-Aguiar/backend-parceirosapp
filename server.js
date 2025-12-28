require("dotenv").config();
const express = require("express");
const cors = require("cors");
const path = require("path");

// Logs para capturar qualquer erro não tratado
const originalExit = process.exit;
process.exit = (code) => {
  console.error("process.exit chamado com código:", code);
  console.trace();
  return originalExit(code);
};
process.on("unhandledRejection", (reason) => {
  console.error("Unhandled Rejection:", reason);
});
process.on("uncaughtException", (err) => {
  console.error("Uncaught Exception:", err);
});

const app = express();
const http = require("http");
const { Server } = require("socket.io");
const PORT = process.env.PORT || 3334;

// Cria servidor HTTP e Socket.IO
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"],
  },
});

// Exporta io para uso em outros arquivos
global.io = io;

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
const financeRoutes = require("./src/routes/finance");
const promotionRoutes = require("./src/routes/promotions");
const deliveryRoutes = require("./src/routes/delivery");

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
app.use("/uploads", express.static(path.join(__dirname, "src", "uploads")));

/* ======================================
   ROTAS
====================================== */
app.use("/api", mainRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/products", productRoutes);
app.use("/api/addons", addonRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/finance", financeRoutes);
app.use("/api/promotions", promotionRoutes);
app.use("/api/delivery", deliveryRoutes);

/* ======================================
   INICIALIZAÇÃO DO SERVIDOR + DATABASE
====================================== */
sequelize
  .authenticate()
  .then(() => {
    console.log("DATABASE OK - Conexao bem-sucedida!");
    return sequelize.sync(); // mantém estrutura de antes
  })
  .then(() => {
    // Socket.IO - Conexões
    io.on("connection", (socket) => {
      console.log(`[Socket.IO] Cliente conectado: ${socket.id}`);

      // Quando cliente se autentica com token
      socket.on("authenticate", (data) => {
        if (data.token) {
          socket.data.token = data.token;
          console.log(`[Socket.IO] Cliente autenticado: ${socket.id}`);
        }
      });

      // Quando cliente se desconecta
      socket.on("disconnect", () => {
        console.log(`[Socket.IO] Cliente desconectado: ${socket.id}`);
      });
    });

    // Inicia servidor HTTP (não mais app.listen)
    server.listen(PORT, () => {
      console.log(`SERVER ON - Rodando em: http://localhost:${PORT}`);
      console.log(`SOCKET.IO - WebSocket ativo na porta ${PORT}`);
      console.log(`UPLOADS: http://localhost:${PORT}/uploads\n`);
      
      // Inicia job de verificação de horários das lojas
      const { checkAndUpdateStoreHours } = require("./src/jobs/storeHoursJob");
      
      // Executa imediatamente
      checkAndUpdateStoreHours();
      
      // Executa a cada 3 segundos (3000ms) para atualização quase instantânea
      setInterval(() => {
        checkAndUpdateStoreHours();
      }, 3000);
      
      console.log("Job de verificação de horários iniciado (executa a cada 3 segundos)\n");
    });
    
    server.on("close", () => console.log("HTTP server foi fechado"));
    server.on("error", (err) => console.error("HTTP server error:", err));
  })
  .catch((err) => {
    console.error("ERRO AO INICIAR SERVIDOR:", err);
  });

// Mantém loop vivo para depuração, caso algo feche o server inesperadamente
setInterval(() => {}, 1_000_000);
