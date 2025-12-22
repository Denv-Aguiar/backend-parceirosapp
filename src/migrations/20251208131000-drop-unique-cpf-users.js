module.exports = {
  async up(queryInterface) {
    try {
      await queryInterface.removeIndex("users", ["cpf"]);
    } catch (err) {
      // ignora se índice não existir
      console.warn("Aviso ao remover índice cpf:", err.message);
    }
  },

  async down(queryInterface, Sequelize) {
    try {
      await queryInterface.addIndex("users", ["cpf"], {
        unique: true,
        name: "users_cpf_unique",
      });
    } catch (err) {
      console.warn("Aviso ao recriar índice cpf:", err.message);
    }
  },
};
