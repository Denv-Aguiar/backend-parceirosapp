const { AppSettings } = require("../models");

async function attachAppSettings(req, _res, next) {
  try {
    const settings = (await AppSettings.findOne()) || (await AppSettings.create({ service_fee: 0 }));
    req.appSettings = settings;
  } catch (err) {
    console.error("Erro ao carregar app settings:", err);
  }
  next();
}

module.exports = attachAppSettings;
