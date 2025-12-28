module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("client_addresses", {
      id: {
        type: Sequelize.INTEGER,
        autoIncrement: true,
        primaryKey: true,
        allowNull: false,
      },
      client_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: "client_users",
          key: "id",
        },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      label: {
        type: Sequelize.STRING,
        allowNull: false,
        comment: "Ex: Casa, Trabalho, Outro",
      },
      street: {
        type: Sequelize.STRING,
        allowNull: false,
        comment: "Rua",
      },
      number: {
        type: Sequelize.STRING,
        allowNull: false,
        comment: "Número",
      },
      complement: {
        type: Sequelize.STRING,
        allowNull: true,
        comment: "Complemento (apto, bloco, etc)",
      },
      neighborhood: {
        type: Sequelize.STRING,
        allowNull: false,
        comment: "Bairro",
      },
      city: {
        type: Sequelize.STRING,
        allowNull: false,
        comment: "Cidade",
      },
      state: {
        type: Sequelize.STRING(2),
        allowNull: false,
        comment: "Estado (UF)",
      },
      zipcode: {
        type: Sequelize.STRING(8),
        allowNull: false,
        comment: "CEP",
      },
      reference: {
        type: Sequelize.TEXT,
        allowNull: true,
        comment: "Ponto de referência",
      },
      is_default: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: false,
        comment: "Endereço padrão",
      },
      created_at: {
        allowNull: false,
        type: Sequelize.DATE,
        defaultValue: Sequelize.fn("NOW"),
      },
      updated_at: {
        allowNull: false,
        type: Sequelize.DATE,
        defaultValue: Sequelize.fn("NOW"),
      },
    });

    // Índices
    await queryInterface.addIndex("client_addresses", ["client_id"]);
    await queryInterface.addIndex("client_addresses", ["client_id", "is_default"]);
  },

  async down(queryInterface) {
    await queryInterface.dropTable("client_addresses");
  },
};




