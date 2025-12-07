// =============================================
// Product.js — MODEL CORRIGIDO
// =============================================

module.exports = (sequelize, DataTypes) => {
  const Product = sequelize.define(
    "Product",
    {
      type: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      active: {
        type: DataTypes.BOOLEAN,
        defaultValue: true,
      },
      name: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      description: DataTypes.TEXT,
      price: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false,
      },
      image: DataTypes.STRING,
      stockControl: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
      stockQty: {
        type: DataTypes.INTEGER,
        defaultValue: null,
      },
      featured: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
      serve: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      weight: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: true,
      },
      weightUnit: {
        type: DataTypes.STRING,
        allowNull: true,
        defaultValue: "g",
      },
      tags: {
        type: DataTypes.JSON,
        defaultValue: [],
      },
      drinks: {
        type: DataTypes.JSON,
        defaultValue: [],
      },
    },
    {
      tableName: "products",
      timestamps: true,
    }
  );

  // =============================================
  // RELACIONAMENTOS
  // =============================================
  Product.associate = (models) => {
    // Produto pertence a uma loja
    Product.belongsTo(models.Store, {
      foreignKey: "store_id",
      as: "store",
    });

    // Produto pertence a uma categoria
    Product.belongsTo(models.Category, {
      foreignKey: "category_id",
      as: "category",
    });

    // Produto possui vários grupos de addons
    Product.belongsToMany(models.AddonGroup, {
      through: models.ProductAddonGroup,
      foreignKey: "product_id",
      otherKey: "group_id",
      as: "addonGroups",
    });
  };

  return Product;
};
