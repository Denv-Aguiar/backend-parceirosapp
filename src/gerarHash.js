const bcrypt = require("bcryptjs");

async function gerar() {
  const hash = await bcrypt.hash("2025ogumdayo", 10);
  console.log(hash);
}

gerar();
