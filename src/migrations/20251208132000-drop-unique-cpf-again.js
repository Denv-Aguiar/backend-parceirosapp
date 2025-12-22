module.exports = {
  async up(queryInterface) {
    // remove quaisquer índices únicos remanescentes no campo cpf
    for (const idx of ["cpf", "cpf_2", "users_cpf_unique"]) {
      try {
        await queryInterface.removeIndex("users", idx);
      } catch (err) {
        // ignora se não existir
      }
    }
  },

  async down(queryInterface, Sequelize) {
    // recria índice único opcionalmente
    try {
      await queryInterface.addIndex("users", ["cpf"], { unique: true, name: "users_cpf_unique" });
    } catch (err) {
      // ignore em caso de conflito
    }
  },
};
