module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("deliveries", {
      id: { type: Sequelize.INTEGER, primaryKey: true, autoIncrement: true },
      store_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: "stores", key: "id" },
        onDelete: "CASCADE",
      },
      name: { type: Sequelize.STRING, allowNull: false },
      phone: { type: Sequelize.STRING, allowNull: true },
      document: { type: Sequelize.STRING, allowNull: true },
      avatar: { type: Sequelize.STRING, allowNull: true },
      mode: { type: Sequelize.ENUM("Moto", "Bike", "A pé"), allowNull: false, defaultValue: "Moto" },
      fee: { type: Sequelize.DECIMAL(10, 2), allowNull: true },
      status: {
        type: Sequelize.ENUM("online", "offline", "in_route", "inactive"),
        allowNull: false,
        defaultValue: "inactive",
      },
      completed: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
      rating: { type: Sequelize.DECIMAL(3, 2), allowNull: true, defaultValue: 0 },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.fn("NOW") },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.fn("NOW") },
    });

    await queryInterface.addIndex("deliveries", ["store_id", "status"]);
  },

  async down(queryInterface) {
    await queryInterface.dropTable("deliveries");
  },
};
