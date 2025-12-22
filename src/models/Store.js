module.exports = (sequelize, DataTypes) => {
  const Store = sequelize.define(
    "Store",
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },

      user_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },

      nome_fantasia: {
        type: DataTypes.STRING,
        allowNull: false,
      },

      categoria: {
        type: DataTypes.STRING,
        allowNull: false,
      },

      estado: {
        type: DataTypes.STRING,
        allowNull: false,
      },

      cidade: {
        type: DataTypes.STRING,
        allowNull: false,
      },

      bairro: {
        type: DataTypes.STRING,
        allowNull: false,
      },

      rua: {
        type: DataTypes.STRING,
        allowNull: false,
      },

      numero: {
        type: DataTypes.STRING,
        allowNull: false,
      },

      cep: {
        type: DataTypes.STRING,
        allowNull: true,
        defaultValue: null,
      },

      status: {
        type: DataTypes.ENUM("pendente", "aprovado", "reprovado"),
        allowNull: false,
        defaultValue: "pendente",
      },

      // ===== Campos operacionais / vitrine =====
      is_online: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true,
      },
      logo_url: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      banner_url: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      since_year: {
        type: DataTypes.INTEGER,
        allowNull: true,
        defaultValue: 2024,
      },
      rating: {
        type: DataTypes.FLOAT,
        allowNull: true,
        defaultValue: 4.8,
      },
      avg_prep_time: {
        type: DataTypes.INTEGER,
        allowNull: true,
        defaultValue: 20,
      },
      orders_today: {
        type: DataTypes.INTEGER,
        allowNull: true,
        defaultValue: 0,
      },
      orders_week: {
        type: DataTypes.INTEGER,
        allowNull: true,
        defaultValue: 0,
      },

      // === Perfil visual / descrição ===
      profile_image: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      cover_image: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      description: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
    },
    {
      tableName: "stores",
      timestamps: true,
      createdAt: "created_at",
      updatedAt: "updated_at",
    }
  );

  return Store;
};
