const fs = require("fs");
const path = require("path");
const { buildFileUrl } = require("../utils/fileUrl");
const { Banner } = require("../models");

const bannerDir = path.join(__dirname, "..", "uploads", "banner-promo");

function ensureDir() {
  if (!fs.existsSync(bannerDir)) {
    fs.mkdirSync(bannerDir, { recursive: true });
  }
}

module.exports = {
  async listPromo(_req, res) {
    try {
      ensureDir();
      const banners = await Banner.findAll({
        where: { is_active: true },
        order: [
          ["position", "ASC"],
          ["created_at", "DESC"],
        ],
      });

      const mapped = banners.map((banner) => ({
        id: banner.id,
        title: banner.title,
        link_url: banner.link_url,
        is_active: banner.is_active,
        position: banner.position,
        image_path: banner.image_path,
        url: buildFileUrl(banner.image_path),
        file: path.basename(banner.image_path || ""),
      }));

      return res.json({ ok: true, banners: mapped });
    } catch (err) {
      console.error("Erro ao listar banners promo:", err);
      return res.status(500).json({ ok: false, error: "Erro ao listar banners." });
    }
  },

  async uploadPromo(req, res) {
    try {
      ensureDir();
      if (!req.file) {
        return res.status(400).json({ ok: false, error: "Imagem obrigatoria." });
      }

      const image_path = `/uploads/banner-promo/${req.file.filename}`;

      // calcula proxima posicao
      const last = await Banner.findOne({
        order: [["position", "DESC"]],
      });
      const nextPosition = last ? (last.position || 0) + 1 : 1;

      const banner = await Banner.create({
        image_path,
        title: req.body.title || null,
        link_url: req.body.link_url || null,
        is_active: true,
        position: nextPosition,
      });

      const payload = {
        id: banner.id,
        title: banner.title,
        link_url: banner.link_url,
        is_active: banner.is_active,
        position: banner.position,
        image_path: banner.image_path,
        url: buildFileUrl(banner.image_path),
        file: req.file.filename,
      };

      return res.status(201).json({ ok: true, banner: payload });
    } catch (err) {
      if (err && err.message && err.message.toLowerCase().includes("file too large")) {
        return res.status(400).json({ ok: false, error: "Arquivo muito grande. Limite 10MB." });
      }
      console.error("Erro ao enviar banner promo:", err);
      return res.status(500).json({ ok: false, error: "Erro ao enviar banner." });
    }
  },
};
