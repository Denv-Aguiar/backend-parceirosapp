module.exports = (sequelize, DataTypes) => {
  const PharmacyProduct = sequelize.define(
    "PharmacyProduct",
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },

      store_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },

      pharmacy_category_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },

      name: {
        type: DataTypes.STRING,
        allowNull: false,
      },

      description: {
        type: DataTypes.TEXT,
        allowNull: true,
      },

      price: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false,
      },

      image: {
        type: DataTypes.STRING,
        allowNull: true,
      },

      ean_code: {
        type: DataTypes.STRING,
        allowNull: true,
      },

      active_ingredient: {
        type: DataTypes.STRING,
        allowNull: true,
      },

      requires_prescription: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      },

      controlled_medication: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      },

      dosage: {
        type: DataTypes.STRING,
        allowNull: true,
      },

      manufacturer: {
        type: DataTypes.STRING,
        allowNull: true,
      },

      stock_quantity: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },

      is_available: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true,
      },

      is_active: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true,
      },
    },
    {
      tableName: "pharmacy_products",
      timestamps: true,
      underscored: true,
    }
  );

  PharmacyProduct.associate = (models) => {
    PharmacyProduct.belongsTo(models.Store, {
      foreignKey: "store_id",
      as: "store",
    });

    PharmacyProduct.belongsTo(models.PharmacyCategory, {
      foreignKey: "pharmacy_category_id",
      as: "category",
    });
  };

  return PharmacyProduct;
};
