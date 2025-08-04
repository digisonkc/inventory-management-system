const { Sequelize, DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

// Import models with lowercase 'a'
const User = require('./user')(sequelize, DataTypes);           // user.js
const Product = require('./product')(sequelize, DataTypes);     // product.js
const Transaction = require('./transaction')(sequelize, DataTypes); // transaction.js
const activityLog = require('./activityLog')(sequelize, DataTypes); // activityLog.js (small 'a')

const db = {
    sequelize,
    Sequelize,
    User,
    Product,
    Transaction,
    activityLog
};

// Define simple associations
User.hasMany(Transaction, { 
    foreignKey: 'userId',
    as: 'transactions'
});
Transaction.belongsTo(User, { 
    foreignKey: 'userId',
    as: 'user'
});

Product.hasMany(Transaction, { 
    foreignKey: 'productId',
    as: 'transactions'
});
Transaction.belongsTo(Product, { 
    foreignKey: 'productId',
    as: 'product'
});

User.hasMany(activityLog, { 
    foreignKey: 'userId',
    as: 'activities'
});
activityLog.belongsTo(User, { 
    foreignKey: 'userId',
    as: 'user'
});

module.exports = db;
